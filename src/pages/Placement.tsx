import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Background, ReactFlow, Position, type Edge, type Node } from '@xyflow/react'
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Legend, Tooltip as RTooltip } from 'recharts'
import { Ban, CheckCircle2, ShieldAlert, XCircle } from 'lucide-react'
import { ada } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { Badge, Button, Card, CardHeader, DemoBadge, ErrorState, LoadingBlock, PageHeader, Tooltip } from '@/components/ui/primitives'
import { EngineChip } from '@/components/ui/EngineChip'
import { CRITERIA } from '@/lib/criteria'
import { engineColor } from '@/lib/engineStyle'
import { cn } from '@/lib/utils'
import type { DbirEntity, Engine, PlacementDecision } from '@/types/domain'

function FlowDiagram({ entities, engines, placements, selected, onSelect }: { entities: DbirEntity[]; engines: Engine[]; placements: PlacementDecision[]; selected?: string; onSelect: (id: string) => void }) {
  const used = engines.filter((e) => placements.some((p) => p.engineId === e.id))
  const { nodes, edges } = useMemo(() => {
    const rowH = 40
    const nodes: Node[] = [
      ...entities.map((e, i) => ({
        id: `e:${e.id}`,
        position: { x: 0, y: i * rowH },
        data: { label: e.name },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        selected: e.id === selected,
        style: {
          width: 170,
          fontSize: 11.5,
          padding: '6px 10px',
          background: e.id === selected ? 'rgba(139,124,255,0.16)' : '#151c2b',
          border: `1px solid ${e.id === selected ? '#8b7cff' : '#273248'}`,
          color: '#f4f6fc',
          borderRadius: 6,
          textAlign: 'left' as const,
        },
      })),
      ...used.map((g, i) => {
        const offset = ((entities.length - used.length) * rowH) / 2
        return {
          id: `g:${g.id}`,
          position: { x: 420, y: offset + i * rowH },
          data: { label: g.name },
          targetPosition: Position.Left,
          sourcePosition: Position.Right,
          connectable: false,
          style: { width: 140, fontSize: 11.5, padding: '6px 10px', background: `${engineColor(g.id)}18`, border: `1px solid ${engineColor(g.id)}66`, color: engineColor(g.id), borderRadius: 6, fontWeight: 600 },
        }
      }),
    ]
    const edges: Edge[] = placements.map((p) => ({
      id: `${p.entityId}-${p.engineId}`,
      source: `e:${p.entityId}`,
      target: `g:${p.engineId}`,
      animated: p.entityId === selected,
      style: { stroke: p.entityId === selected ? '#8b7cff' : `${engineColor(p.engineId)}66`, strokeWidth: p.entityId === selected ? 2 : 1.2 },
    }))
    return { nodes, edges }
  }, [entities, used, placements, selected])

  return (
    <div className="h-[420px] sm:h-[640px]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodeClick={(_, n) => n.id.startsWith('e:') && onSelect(n.id.slice(2))}
        fitView
        fitViewOptions={{ padding: 0.06 }}
        nodesDraggable={false}
        nodesConnectable={false}
        panOnScroll={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        panOnDrag={false}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#1d2638" gap={24} />
      </ReactFlow>
    </div>
  )
}

export default function Placement() {
  const [params, setParams] = useSearchParams()
  const dbir = useAsync(() => ada.getDbir())
  const engines = useAsync(() => ada.getEngines())
  const placements = useAsync(() => ada.getPlacements())
  const [showAll, setShowAll] = useState(false)

  const engineParam = params.get('engine')
  const selectedId = params.get('entity') ?? 'inspection'
  const select = (id: string) => {
    const next = new URLSearchParams(params)
    next.set('entity', id)
    setParams(next, { replace: true })
  }

  const error = dbir.error ?? engines.error ?? placements.error
  if (error)
    return (
      <Card>
        <ErrorState
          error={error}
          onRetry={() => {
            dbir.reload()
            engines.reload()
            placements.reload()
          }}
        />
      </Card>
    )
  if (!dbir.data || !engines.data || !placements.data)
    return (
      <>
        <PageHeader eyebrow="Pillar 2 · Intelligent multi-database placement" title="Placement engine" />
        <Card>
          <LoadingBlock rows={10} />
        </Card>
      </>
    )

  const entities = dbir.data.entities
  const engineList = engines.data
  const decision = placements.data.find((p) => p.entityId === selectedId) ?? placements.data[0]
  const entity = entities.find((e) => e.id === decision?.entityId)
  if (!decision || !entity) return null
  const eng = (id: string) => engineList.find((e) => e.id === id)
  const chosen = decision.scores.find((s) => s.engineId === decision.engineId)
  const rows = showAll ? decision.scores : decision.scores.slice(0, 7)
  const eligibleAlts = decision.scores.filter((s) => s.eligible && s.engineId !== decision.engineId).slice(0, 2)
  const compare = [chosen, ...eligibleAlts, decision.overriddenBy ? decision.scores.find((s) => s.engineId === decision.overriddenBy?.engineId) : undefined].filter(
    (x, i, arr): x is NonNullable<typeof x> => Boolean(x) && arr.findIndex((y) => y?.engineId === x?.engineId) === i,
  )
  const radarData = CRITERIA.map((c) => {
    const row: Record<string, string | number> = { criterion: c.label }
    for (const s of compare) row[s.engineId] = s.breakdown[c.id]
    return row
  })
  const highlightedEngine = engineParam ? eng(engineParam) : undefined

  return (
    <div>
      <PageHeader
        eyebrow="Pillar 2 · Intelligent multi-database placement"
        title="Placement engine"
        description="Every entity is scored against the engine catalogue with a transparent weighted scorecard. Hard governance and consistency constraints are evaluated separately and override any weighted score."
        actions={<DemoBadge label="Simulated" />}
      />

      {highlightedEngine && (
        <Card className="mb-4 flex flex-wrap items-center gap-3 px-4 py-3">
          <EngineChip id={highlightedEngine.id} name={highlightedEngine.name} />
          <span className="text-[12.5px] text-muted">{highlightedEngine.summary}</span>
          <span className="text-[12.5px] text-ink">
            Placed entities:{' '}
            {placements.data.filter((p) => p.engineId === highlightedEngine.id).map((p) => entities.find((e) => e.id === p.entityId)?.name).join(', ') || 'none in this scenario'}
          </span>
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto"
            onClick={() => {
              const n = new URLSearchParams(params)
              n.delete('engine')
              setParams(n, { replace: true })
            }}
          >
            Clear
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <Card>
          <CardHeader title="Entity → engine flow" subtitle={`${entities.length} entities onto ${new Set(placements.data.map((p) => p.engineId)).size} of ${engineList.length} engines. Select an entity.`} />
          <FlowDiagram entities={entities} engines={engineList} placements={placements.data} selected={entity.id} onSelect={select} />
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  {entity.name} <span className="text-faint">→</span> {eng(decision.engineId) && <EngineChip id={decision.engineId} name={eng(decision.engineId)?.name ?? ''} />}
                </span>
              }
              subtitle={`${entity.workload.pattern} · ${entity.workload.volume}`}
              actions={
                <label className="flex items-center gap-2 text-xs text-muted">
                  <span className="sr-only sm:not-sr-only">Entity</span>
                  <select value={entity.id} onChange={(e) => select(e.target.value)} className="h-7 rounded-md border border-line bg-bg2 px-2 text-[12px] text-ink outline-none">
                    {entities.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </label>
              }
            />
            {decision.overriddenBy && (
              <div className="mx-4 mt-4 flex gap-2.5 rounded-md border border-warning/30 bg-warning/[0.06] px-3 py-2.5 text-[12.5px]">
                <ShieldAlert size={16} className="mt-0.5 shrink-0 text-warning" />
                <div>
                  <span className="font-medium text-ink">{eng(decision.overriddenBy.engineId)?.name}</span>
                  <span className="text-muted"> had the highest weighted score but is excluded by a hard constraint ({decision.overriddenBy.reason}). Constraints override weights.</span>
                </div>
              </div>
            )}
            <div className="overflow-x-auto p-4">
              <table className="w-full min-w-[720px] text-left text-[12px]">
                <thead>
                  <tr className="border-b border-line-soft text-muted">
                    <th className="py-2 pr-2 font-medium">Engine</th>
                    {CRITERIA.map((c) => (
                      <th key={c.id} className="px-1 py-2 text-center font-medium">
                        <Tooltip content={`${c.label}: weight ${entity.weights[c.id] ?? 0}`}>
                          <span className="block max-w-[64px] truncate text-[10.5px] leading-tight">{c.label}</span>
                        </Tooltip>
                        <span className="block font-mono text-[10px] text-faint">×{entity.weights[c.id] ?? 0}</span>
                      </th>
                    ))}
                    <th className="py-2 pl-2 font-medium">Score</th>
                    <th className="py-2 pl-2 font-medium">Constraints</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((s) => {
                    const e = eng(s.engineId)
                    const isChosen = s.engineId === decision.engineId
                    const failed = s.constraints.filter((c) => !c.passed)
                    return (
                      <tr key={s.engineId} className={cn('border-b border-line-soft/60', isChosen && 'bg-accent/[0.07]', !s.eligible && 'opacity-70')}>
                        <td className="py-1.5 pr-2">
                          <div className="flex items-center gap-1.5">
                            {e && <EngineChip id={e.id} name={e.name} />}
                            {isChosen && <Badge tone="accent">selected</Badge>}
                          </div>
                        </td>
                        {CRITERIA.map((c) => {
                          const v = s.breakdown[c.id]
                          const w = entity.weights[c.id] ?? 0
                          return (
                            <td key={c.id} className={cn('px-1 py-1.5 text-center font-mono tabular-nums', w === 0 ? 'text-faint/60' : v >= 8 ? 'text-success' : v >= 5 ? 'text-ink' : 'text-warning')}>
                              {v}
                            </td>
                          )
                        })}
                        <td className="py-1.5 pl-2">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/[0.06]">
                              <div className="h-full rounded-full" style={{ width: `${s.total}%`, background: s.eligible ? engineColor(s.engineId) : '#5d6880' }} />
                            </div>
                            <span className="font-mono tabular-nums text-ink">{s.total}</span>
                          </div>
                        </td>
                        <td className="py-1.5 pl-2">
                          {s.eligible ? (
                            <span className="inline-flex items-center gap-1 text-success">
                              <CheckCircle2 size={13} /> pass
                            </span>
                          ) : (
                            <Tooltip content={failed.map((f) => `${f.id}: ${f.detail}`).join(' · ')}>
                              <span className="inline-flex items-center gap-1 text-danger">
                                <Ban size={13} /> {failed.map((f) => f.id).join(', ')}
                              </span>
                            </Tooltip>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-muted">Ratings are coarse 0–10 judgements for illustration, not benchmark results. Score = Σ(weight × rating) / Σ weight, scaled to 100.</p>
                <Button size="sm" variant="ghost" onClick={() => setShowAll((s) => !s)}>
                  {showAll ? 'Show top 7' : `Show all ${decision.scores.length} engines`}
                </Button>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader title="Hard constraints" subtitle={`Evaluated for ${eng(decision.engineId)?.name}`} />
              <ul className="space-y-2 p-4">
                {chosen?.constraints.map((c) => (
                  <li key={c.id} className="flex gap-2 text-[12.5px]">
                    {c.passed ? <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-success" /> : <XCircle size={14} className="mt-0.5 shrink-0 text-danger" />}
                    <div>
                      <span className="font-mono text-[11px] text-muted">{c.id}</span> <span className="text-ink">{c.rule}</span>
                      <div className="text-[11.5px] text-muted">{c.detail}</div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="border-t border-line-soft p-4">
                <div className="label mb-2">Rationale</div>
                <ul className="space-y-1.5 text-[12px] text-muted">
                  {decision.rationale.map((r) => (
                    <li key={r}>· {r}</li>
                  ))}
                </ul>
              </div>
            </Card>
            <Card>
              <CardHeader title="Alternatives comparison" subtitle="Criterion ratings, selected vs alternatives" />
              <div className="h-[300px] p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData} outerRadius="62%">
                    <PolarGrid stroke="#273248" />
                    <PolarAngleAxis dataKey="criterion" tick={{ fill: '#929db2', fontSize: 10 }} />
                    <PolarRadiusAxis domain={[0, 10]} tick={false} axisLine={false} />
                    {compare.map((s) => (
                      <Radar key={s.engineId} name={eng(s.engineId)?.name} dataKey={s.engineId} stroke={engineColor(s.engineId)} fill={engineColor(s.engineId)} fillOpacity={s.engineId === decision.engineId ? 0.22 : 0.04} strokeDasharray={s.eligible ? undefined : '4 3'} />
                    ))}
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <RTooltip contentStyle={{ background: '#101522', border: '1px solid #273248', borderRadius: 6, fontSize: 12 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <p className="px-4 pb-3 text-[11px] text-muted">Dashed outline: excluded by a hard constraint.</p>
            </Card>
          </div>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader title="Engine catalogue" subtitle={`${engineList.length} engines evaluated for every entity`} />
        <div className="grid gap-px bg-line-soft sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {engineList.map((e) => {
            const count = placements.data?.filter((p) => p.engineId === e.id).length ?? 0
            return (
              <button
                key={e.id}
                type="button"
                onClick={() => {
                  const n = new URLSearchParams(params)
                  n.set('engine', e.id)
                  setParams(n, { replace: true })
                  window.scrollTo({ top: 0 })
                  document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className={cn('bg-panel p-3.5 text-left transition-colors hover:bg-panel2', engineParam === e.id && 'bg-panel2')}
              >
                <div className="flex items-center justify-between gap-2">
                  <EngineChip id={e.id} name={e.name} />
                  <span className="text-[11px] text-muted">{count ? `${count} placed` : '—'}</span>
                </div>
                <div className="mt-2 text-[11px] text-faint">
                  {e.model} · {e.consistency}
                  {e.transactions ? ' · ACID' : ''}
                </div>
              </button>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
