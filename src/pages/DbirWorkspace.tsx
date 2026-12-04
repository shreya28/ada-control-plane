import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Background, Controls, MarkerType, MiniMap, ReactFlow, type Edge } from '@xyflow/react'
import { Braces, Download, Network, Search, X } from 'lucide-react'
import { ada } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { Badge, Button, Card, CardHeader, DemoBadge, EmptyState, ErrorState, KeyValue, LoadingBlock, PageHeader, Tabs } from '@/components/ui/primitives'
import { CodeBlock } from '@/components/ui/CodeBlock'
import { EngineChip } from '@/components/ui/EngineChip'
import { EntityNode, type EntityNodeType } from '@/components/graph/EntityNode'
import { DOMAIN_COLORS } from '@/lib/engineStyle'
import { cn } from '@/lib/utils'
import type { Dbir, DbirEntity, Domain, Engine, PlacementDecision } from '@/types/domain'

const POSITIONS: Record<string, { x: number; y: number }> = {
  operator: { x: 0, y: 0 },
  vehicle: { x: 0, y: 200 },
  fleet_lease: { x: 0, y: 400 },
  center: { x: 300, y: 0 },
  inspector: { x: 300, y: 140 },
  inspection: { x: 300, y: 300 },
  defect: { x: 300, y: 480 },
  audit_event: { x: 600, y: 0 },
  certificate: { x: 600, y: 200 },
  inspection_archive: { x: 600, y: 420 },
  vehicle_status: { x: 900, y: 0 },
  status_event: { x: 900, y: 140 },
  inspection_fact: { x: 900, y: 300 },
  defect_search: { x: 900, y: 460 },
  defect_embedding: { x: 900, y: 610 },
}

const nodeTypes = { entity: EntityNode }
const DOMAINS: Domain[] = ['Fleet', 'Inspection', 'Compliance', 'Telemetry', 'Analytics', 'Identity']
type InspectorTab = 'attributes' | 'workload' | 'physical' | 'lineage' | 'json'

function entityJson(e: DbirEntity, placement?: PlacementDecision) {
  return JSON.stringify(
    {
      id: e.id,
      name: e.name,
      domain: e.domain,
      owner: e.owner,
      classification: e.classification,
      residency: e.residency,
      retention: e.retention,
      consistency: e.consistency,
      transactions: e.requiresTransactions,
      appendOnly: e.appendOnly,
      attributes: e.attributes,
      workload: e.workload,
      placement: placement ? { engine: placement.engineId, score: placement.scores.find((s) => s.engineId === placement.engineId)?.total } : null,
      indexes: e.indexes,
      partitioning: e.partitioning ?? null,
      versions: e.versions,
      lineage: e.lineage,
    },
    null,
    2,
  )
}

function Inspector({ entity, dbir, placement, engines, onClose }: { entity: DbirEntity; dbir: Dbir; placement?: PlacementDecision; engines: Engine[]; onClose: () => void }) {
  const [tab, setTab] = useState<InspectorTab>('attributes')
  const engine = engines.find((x) => x.id === placement?.engineId)
  const rels = dbir.relationships.filter((r) => r.from === entity.id || r.to === entity.id)
  return (
    <Card className="flex min-h-0 flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-line-soft px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-[2px]" style={{ background: DOMAIN_COLORS[entity.domain] }} aria-hidden />
            <h2 className="truncate text-[15px] font-semibold text-ink">{entity.name}</h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">{entity.description}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge>{entity.domain}</Badge>
            <Badge tone={entity.classification === 'personal' ? 'danger' : entity.classification === 'confidential' ? 'warning' : 'neutral'}>{entity.classification}</Badge>
            <Badge tone={entity.consistency === 'strong' ? 'accent' : 'accent2'}>{entity.consistency}</Badge>
            {engine && <EngineChip id={engine.id} name={engine.name} />}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close inspector" className="rounded-md p-1 text-muted hover:text-ink">
          <X size={16} />
        </button>
      </div>
      <Tabs<InspectorTab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'attributes', label: 'Attributes', count: entity.attributes.length },
          { id: 'workload', label: 'Workload & policy' },
          { id: 'physical', label: 'Indexes & partitions' },
          { id: 'lineage', label: 'Versions & lineage' },
          { id: 'json', label: 'JSON' },
        ]}
      />
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === 'attributes' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead className="text-muted">
                <tr className="border-b border-line-soft">
                  <th className="py-1.5 pr-3 font-medium">Name</th>
                  <th className="py-1.5 pr-3 font-medium">Type</th>
                  <th className="py-1.5 pr-3 font-medium">Keys</th>
                  <th className="py-1.5 font-medium">Class</th>
                </tr>
              </thead>
              <tbody>
                {entity.attributes.map((a) => (
                  <tr key={a.name} className="border-b border-line-soft/60 align-top">
                    <td className="py-1.5 pr-3 font-mono text-ink">
                      {a.name}
                      {a.nullable && <span className="text-faint">?</span>}
                      {a.note && <div className="font-sans text-[11px] text-faint">{a.note}</div>}
                    </td>
                    <td className="py-1.5 pr-3 font-mono text-accent2">{a.type}</td>
                    <td className="py-1.5 pr-3">
                      {a.pk && <Badge tone="warning">PK</Badge>} {a.fk && <Badge tone="accent" title={a.fk}>FK → {a.fk.split('.')[0]}</Badge>}
                    </td>
                    <td className="py-1.5 text-muted">{a.classification}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="label mt-5 mb-2">Relationships</div>
            <ul className="space-y-1">
              {rels.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2 font-mono text-[11.5px] text-muted">
                  <span className="text-ink">{r.from}</span>
                  <span className="text-accent">{r.cardinality}</span>
                  <span className="text-ink">{r.to}</span>
                  <span className="font-sans text-faint">
                    {r.label} · {r.enforced}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {tab === 'workload' && (
          <div className="space-y-5">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="label">Workload</span>
                <DemoBadge label="Demo scenario" />
              </div>
              <KeyValue
                items={[
                  { k: 'Volume', v: entity.workload.volume },
                  { k: 'Reads / s', v: entity.workload.readsPerSec },
                  { k: 'Writes / s', v: entity.workload.writesPerSec },
                  { k: 'Pattern', v: entity.workload.pattern },
                  { k: 'Latency target', v: entity.workload.latencyTarget },
                ]}
              />
            </div>
            <div>
              <div className="label mb-2">Ownership and governance</div>
              <KeyValue
                items={[
                  { k: 'Owner', v: entity.owner },
                  { k: 'Consistency', v: `${entity.consistency}${entity.requiresTransactions ? ' · multi-row transactions' : ''}` },
                  { k: 'Append-only', v: entity.appendOnly ? 'Yes (tamper-evident)' : 'No' },
                  { k: 'Classification', v: entity.classification },
                  { k: 'Residency', v: entity.residency },
                  { k: 'Retention', v: entity.retention },
                ]}
              />
            </div>
            <div>
              <div className="label mb-2">Placement</div>
              {placement && engine ? (
                <p className="text-[12.5px] text-muted">
                  <EngineChip id={engine.id} name={engine.name} /> scored {placement.scores.find((s) => s.engineId === engine.id)?.total}/100.{' '}
                  {placement.overriddenBy && <span className="text-warning">Higher-scoring engine excluded by a hard constraint.</span>}
                </p>
              ) : (
                <p className="text-xs text-muted">Not placed.</p>
              )}
            </div>
          </div>
        )}
        {tab === 'physical' && (
          <div className="space-y-4">
            {entity.indexes.length === 0 ? (
              <p className="text-xs text-muted">No secondary indexes. Reference-sized table.</p>
            ) : (
              <ul className="space-y-2">
                {entity.indexes.map((ix) => (
                  <li key={ix.name} className="rounded-md border border-line-soft bg-bg2 px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-[12px] text-ink">{ix.name}</span>
                      <Badge tone="accent2">{ix.kind}</Badge>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-muted">({ix.columns.join(', ')})</div>
                  </li>
                ))}
              </ul>
            )}
            <div>
              <div className="label mb-1.5">Partitioning</div>
              <p className="text-[12.5px] text-ink">{entity.partitioning ?? 'None'}</p>
            </div>
          </div>
        )}
        {tab === 'lineage' && (
          <div className="space-y-5">
            <ol className="relative ml-2 border-l border-line pl-4">
              {entity.versions.map((v) => (
                <li key={v.version} className="mb-3">
                  <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full border border-accent bg-bg" aria-hidden />
                  <div className="text-[12.5px] font-medium text-ink">
                    {v.version} <span className="font-normal text-faint">· {v.date}</span>
                  </div>
                  <div className="text-xs text-muted">{v.change}</div>
                </li>
              ))}
            </ol>
            <div>
              <div className="label mb-2">Traced to</div>
              <ul className="space-y-1 text-[12.5px] text-ink">
                {entity.lineage.map((l) => (
                  <li key={l}>· {l}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
        {tab === 'json' && <CodeBlock code={entityJson(entity, placement)} language="json" maxHeight={460} />}
      </div>
    </Card>
  )
}

export default function DbirWorkspace() {
  const [params, setParams] = useSearchParams()
  const dbir = useAsync(() => ada.getDbir())
  const placements = useAsync(() => ada.getPlacements())
  const engines = useAsync(() => ada.getEngines())
  const [query, setQuery] = useState('')
  const [domains, setDomains] = useState<Set<Domain>>(new Set(DOMAINS))
  const [view, setView] = useState<'graph' | 'json'>('graph')
  const selectedId = params.get('entity')

  const select = useCallback(
    (id: string | null) => {
      const next = new URLSearchParams(params)
      if (id) next.set('entity', id)
      else next.delete('entity')
      setParams(next, { replace: true })
    },
    [params, setParams],
  )

  const q = query.trim().toLowerCase()
  const matches = useCallback(
    (e: DbirEntity) => !q || e.name.toLowerCase().includes(q) || e.id.includes(q) || e.attributes.some((a) => a.name.includes(q)),
    [q],
  )

  const { nodes, edges } = useMemo(() => {
    if (!dbir.data) return { nodes: [] as EntityNodeType[], edges: [] as Edge[] }
    const visible = dbir.data.entities.filter((e) => domains.has(e.domain))
    const visibleIds = new Set(visible.map((e) => e.id))
    const nodes: EntityNodeType[] = visible.map((e) => {
      const p = placements.data?.find((x) => x.entityId === e.id)
      const eng = engines.data?.find((x) => x.id === p?.engineId)
      return {
        id: e.id,
        type: 'entity',
        position: POSITIONS[e.id] ?? { x: 0, y: 0 },
        selected: e.id === selectedId,
        data: {
          name: e.name,
          domain: e.domain,
          attributes: e.attributes.length,
          pk: e.attributes.filter((a) => a.pk).map((a) => a.name).join(', '),
          engineId: eng?.id,
          engineName: eng?.name,
          classification: e.classification,
          dimmed: Boolean(q) && !matches(e),
          highlighted: Boolean(q) && matches(e),
        },
      }
    })
    const edges: Edge[] = dbir.data.relationships
      .filter((r) => visibleIds.has(r.from) && visibleIds.has(r.to))
      .map((r) => {
        const active = selectedId === r.from || selectedId === r.to
        return {
          id: r.id,
          source: r.from,
          target: r.to,
          label: `${r.cardinality} ${r.label}`,
          animated: r.enforced === 'event',
          labelStyle: { fill: active ? '#f4f6fc' : '#929db2', fontSize: 10, fontFamily: 'Inter Variable' },
          labelBgStyle: { fill: '#101522' },
          labelBgPadding: [4, 2] as [number, number],
          style: { stroke: active ? '#8b7cff' : r.enforced === 'event' ? '#2c6f73' : '#3a4763', strokeWidth: active ? 1.6 : 1.1 },
          markerEnd: { type: MarkerType.ArrowClosed, color: active ? '#8b7cff' : '#3a4763', width: 14, height: 14 },
        }
      })
    return { nodes, edges }
  }, [dbir.data, placements.data, engines.data, domains, selectedId, q, matches])

  const toggleDomain = (d: Domain) =>
    setDomains((prev) => {
      const next = new Set(prev)
      if (next.has(d)) next.delete(d)
      else next.add(d)
      return next
    })

  const selected = dbir.data?.entities.find((e) => e.id === selectedId)
  const matchCount = dbir.data ? dbir.data.entities.filter((e) => domains.has(e.domain) && matches(e)).length : 0

  const download = () => {
    if (!dbir.data) return
    const blob = new Blob([JSON.stringify(dbir.data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${dbir.data.id}-${dbir.data.version}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <PageHeader
        eyebrow="Pillar 1 · Database Intermediate Representation"
        title="DBIR workspace"
        description="One vendor-neutral model of the system: entities, attributes and types, keys and cardinality, ownership, workload, consistency, classification, residency, placement, indexes, partitions, versions and lineage."
        actions={
          <>
            <Badge tone="accent">{dbir.data ? `${dbir.data.id}@${dbir.data.version}` : 'Loading…'}</Badge>
            <Button size="sm" icon={<Download size={13} />} onClick={download} disabled={!dbir.data}>
              Export JSON
            </Button>
          </>
        }
      />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-3 p-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search size={14} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search entities or attributes"
              aria-label="Search entities or attributes"
              className="h-8 w-full rounded-md border border-line bg-bg2 pr-7 pl-8 text-[12.5px] text-ink outline-none placeholder:text-faint focus:border-accent/60"
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="absolute top-1/2 right-2 -translate-y-1/2 text-faint hover:text-ink">
                <X size={13} />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by domain">
            {DOMAINS.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={domains.has(d)}
                onClick={() => toggleDomain(d)}
                className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11.5px] transition-colors', domains.has(d) ? 'border-line bg-panel2 text-ink' : 'border-line-soft text-faint line-through')}
              >
                <span className="size-1.5 rounded-[2px]" style={{ background: DOMAIN_COLORS[d] }} aria-hidden />
                {d}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1 rounded-md border border-line bg-bg2 p-0.5" role="group" aria-label="View">
            {(['graph', 'json'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={cn('inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[12px]', view === v ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink')}
              >
                {v === 'graph' ? <Network size={13} /> : <Braces size={13} />}
                {v === 'graph' ? 'Graph' : 'JSON'}
              </button>
            ))}
          </div>
        </div>
        {q && <div className="border-t border-line-soft px-4 py-1.5 text-[11.5px] text-muted">{matchCount} matching entities</div>}
      </Card>

      {dbir.error ? (
        <Card>
          <ErrorState error={dbir.error} onRetry={dbir.reload} />
        </Card>
      ) : !dbir.data ? (
        <Card>
          <LoadingBlock rows={8} />
        </Card>
      ) : view === 'json' ? (
        <Card>
          <CardHeader title="DBIR document" subtitle={`${dbir.data.entities.length} entities · ${dbir.data.relationships.length} relationships`} />
          <div className="p-4">
            <CodeBlock code={JSON.stringify(dbir.data, null, 2)} language="json" maxHeight={640} />
          </div>
        </Card>
      ) : (
        <div className={cn('grid grid-cols-1 gap-4', selected && 'xl:grid-cols-[minmax(0,1fr)_420px]')}>
          <Card className="relative h-[560px] overflow-hidden xl:h-[680px]">
            {nodes.length === 0 ? (
              <EmptyState title="No entities in view" description="All domains are filtered out. Re-enable a domain to see the graph." action={<Button size="sm" onClick={() => setDomains(new Set(DOMAINS))}>Show all domains</Button>} />
            ) : (
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                onNodeClick={(_, n) => select(n.id)}
                onPaneClick={() => select(null)}
                fitView
                fitViewOptions={{ padding: 0.15 }}
                minZoom={0.3}
                maxZoom={1.8}
                nodesConnectable={false}
                proOptions={{ hideAttribution: true }}
              >
                <Background color="#1d2638" gap={24} />
                <Controls showInteractive={false} position="bottom-left" />
                <MiniMap pannable zoomable nodeColor={(n) => DOMAIN_COLORS[(n.data as { domain?: string }).domain ?? ''] ?? '#3a4763'} maskColor="rgba(8,11,18,0.7)" className="!hidden !border !border-line sm:!block" />
              </ReactFlow>
            )}
            <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-2 text-[10.5px] text-muted">
              <span className="rounded border border-line bg-bg2/90 px-1.5 py-0.5">— foreign key / application</span>
              <span className="rounded border border-line bg-bg2/90 px-1.5 py-0.5 text-accent2">⋯ event / CDC (animated)</span>
            </div>
          </Card>
          {selected && dbir.data && engines.data ? (
            <div className="xl:h-[680px]">
              <Inspector
                key={selected.id}
                entity={selected}
                dbir={dbir.data}
                engines={engines.data}
                placement={placements.data?.find((p) => p.entityId === selected.id)}
                onClose={() => select(null)}
              />
            </div>
          ) : null}
        </div>
      )}
      {!selected && view === 'graph' && dbir.data && <p className="mt-3 text-center text-xs text-muted">Select an entity to inspect its attributes, workload, physical design and lineage.</p>}
    </div>
  )
}
