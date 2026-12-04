import { useMemo, useState } from 'react'
import { Background, Controls, MarkerType, Position, ReactFlow, type Edge, type Node } from '@xyflow/react'
import { CheckCircle2, Lock, Play, ShieldX, XCircle } from 'lucide-react'
import { ada } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { Async, Badge, Button, Card, CardHeader, DemoBadge, ErrorState, LoadingBlock, PageHeader, type Tone } from '@/components/ui/primitives'
import { EngineChip } from '@/components/ui/EngineChip'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { engineColor } from '@/lib/engineStyle'
import { cn, formatTime } from '@/lib/utils'
import type { Binding, BindingStatus, ResolutionResult } from '@/types/domain'

const statusTone = (s: BindingStatus): Tone => (s === 'approved' ? 'success' : s === 'pending' ? 'warning' : 'danger')
const statusStroke = (s: BindingStatus) => (s === 'approved' ? '#35c98a' : s === 'pending' ? '#f4b860' : '#ff6b7a')

function BindingGraph({ bindings, selected, onSelect }: { bindings: Binding[]; selected?: string; onSelect: (l: string) => void }) {
  const { nodes, edges } = useMemo(() => {
    const physical = [...new Set(bindings.map((b) => b.physical))]
    const nodes: Node[] = [
      ...bindings.map((b, i) => ({
        id: `l:${b.logical}`,
        position: { x: 0, y: i * 62 },
        data: { label: b.logical },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        style: {
          width: 200,
          fontSize: 11.5,
          fontFamily: 'JetBrains Mono Variable',
          padding: '8px 10px',
          background: b.logical === selected ? 'rgba(139,124,255,0.16)' : '#151c2b',
          border: `1px solid ${b.logical === selected ? '#8b7cff' : '#273248'}`,
          color: '#f4f6fc',
          borderRadius: 6,
        },
      })),
      ...physical.map((p, i) => {
        const b = bindings.find((x) => x.physical === p)
        const c = engineColor(b?.engineId ?? '')
        return {
          id: `p:${p}`,
          position: { x: 380, y: i * 70 + 10 },
          data: { label: p },
          targetPosition: Position.Left,
          sourcePosition: Position.Right,
          style: { width: 280, fontSize: 11, fontFamily: 'JetBrains Mono Variable', padding: '8px 10px', background: `${c}12`, border: `1px solid ${c}55`, color: c, borderRadius: 6 },
        }
      }),
    ]
    const edges: Edge[] = bindings.map((b) => ({
      id: `${b.logical}->${b.physical}`,
      source: `l:${b.logical}`,
      target: `p:${b.physical}`,
      label: `v${b.version} · ${b.status}`,
      animated: b.status === 'approved',
      labelStyle: { fill: statusStroke(b.status), fontSize: 10 },
      labelBgStyle: { fill: '#101522' },
      style: { stroke: statusStroke(b.status), strokeWidth: b.logical === selected ? 2 : 1.2, strokeDasharray: b.status === 'approved' ? undefined : '5 4', opacity: b.status === 'revoked' ? 0.6 : 1 },
      markerEnd: { type: MarkerType.ArrowClosed, color: statusStroke(b.status) },
    }))
    return { nodes, edges }
  }, [bindings, selected])
  return (
    <div className="h-[460px]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodeClick={(_, n) => n.id.startsWith('l:') && onSelect(n.id.slice(2))}
        fitView
        fitViewOptions={{ padding: 0.08 }}
        nodesDraggable={false}
        nodesConnectable={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#1d2638" gap={24} />
        <Controls showInteractive={false} position="bottom-left" />
      </ReactFlow>
    </div>
  )
}

const PRESETS = [
  { label: 'Allowed', logical: 'vehicle.status', principal: 'svc-dispatch-a', operator: '' },
  { label: 'Cross-operator', logical: 'inspection.records', principal: 'svc-dispatch-a', operator: 'op-21c9' },
  { label: 'Pending binding', logical: 'analytics.inspection_fact', principal: 'svc-regulator', operator: '' },
  { label: 'Revoked binding', logical: 'defects.notes_v1', principal: 'usr-anon-inspector', operator: '' },
  { label: 'Missing binding', logical: 'inspection.photos', principal: 'svc-dispatch-a', operator: '' },
  { label: 'Unauthorised role', logical: 'audit.events', principal: 'svc-dispatch-b', operator: '' },
]

export default function BindingPage() {
  const bindings = useAsync(() => ada.getBindings())
  const principals = useAsync(() => ada.getPrincipals())
  const audit = useAsync(() => ada.getAuditEvents())
  const [selected, setSelected] = useState('inspection.records')
  const [logical, setLogical] = useState('inspection.records')
  const [principalId, setPrincipalId] = useState('svc-dispatch-a')
  const [operatorId, setOperatorId] = useState('')
  const [result, setResult] = useState<ResolutionResult | undefined>()
  const [resolving, setResolving] = useState(false)
  const [revokeOpen, setRevokeOpen] = useState(false)
  const [revokeNote, setRevokeNote] = useState<string | undefined>()

  const choose = (l: string) => {
    setSelected(l)
    setRevokeNote(undefined)
  }

  const resolve = async (req?: { logical: string; principal: string; operator: string }) => {
    setResolving(true)
    try {
      const r = await ada.resolveBinding({ logical: req?.logical ?? logical, principalId: req?.principal ?? principalId, operatorId: (req?.operator ?? operatorId) || undefined })
      setResult(r)
      audit.reload()
    } finally {
      setResolving(false)
    }
  }

  const operators = useMemo(() => [...new Set((principals.data ?? []).map((p) => p.operatorId).filter((x): x is string => Boolean(x))), 'op-90de'], [principals.data])
  const current = bindings.data?.find((b) => b.logical === selected)

  if (bindings.error) return <ErrorState error={bindings.error} onRetry={bindings.reload} />

  return (
    <div>
      <PageHeader
        eyebrow="Pillar 4 · Verified dynamic database binding"
        title="Dynamic binding runtime"
        description="Applications address logical data products, never physical databases. Each resolution checks that the binding exists, is approved and pinned to a version, and that the caller is authorised for the role and operator scope. Anything else fails closed."
        actions={<DemoBadge label="Simulated" />}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Logical → physical graph"
            subtitle="Solid: approved · dashed amber: pending · dashed red: revoked"
          />
          {bindings.data ? <BindingGraph bindings={bindings.data} selected={selected} onSelect={choose} /> : <LoadingBlock rows={8} />}
        </Card>

        <Card>
          <CardHeader title="Resolution console" subtitle="Resolve a logical name as a principal" />
          <div className="space-y-3 p-4">
            <div>
              <label htmlFor="logical" className="label mb-1 block">
                Logical name
              </label>
              <input
                id="logical"
                list="logical-names"
                value={logical}
                onChange={(e) => setLogical(e.target.value)}
                className="h-8.5 w-full rounded-md border border-line bg-bg2 px-2.5 font-mono text-[12.5px] text-ink outline-none focus:border-accent/60"
              />
              <datalist id="logical-names">
                {(bindings.data ?? []).map((b) => (
                  <option key={b.logical} value={b.logical} />
                ))}
              </datalist>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="principal" className="label mb-1 block">
                  Principal
                </label>
                <select id="principal" value={principalId} onChange={(e) => setPrincipalId(e.target.value)} className="h-8.5 w-full rounded-md border border-line bg-bg2 px-2 text-[12.5px] text-ink outline-none">
                  {(principals.data ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="operator" className="label mb-1 block">
                  Operator scope
                </label>
                <select id="operator" value={operatorId} onChange={(e) => setOperatorId(e.target.value)} className="h-8.5 w-full rounded-md border border-line bg-bg2 px-2 text-[12.5px] text-ink outline-none">
                  <option value="">Principal&apos;s own</option>
                  {operators.map((o) => (
                    <option key={o} value={o}>
                      {o} (sample)
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" icon={<Play size={13} />} onClick={() => resolve()} disabled={resolving || !principals.data}>
                {resolving ? 'Resolving…' : 'Resolve'}
              </Button>
              <span className="text-[11px] text-faint">Try:</span>
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setLogical(p.logical)
                    setPrincipalId(p.principal)
                    setOperatorId(p.operator)
                    void resolve({ logical: p.logical, principal: p.principal, operator: p.operator })
                  }}
                  className="rounded border border-line px-1.5 py-0.5 text-[11px] text-muted hover:border-accent/50 hover:text-ink"
                >
                  {p.label}
                </button>
              ))}
            </div>

            {result && (
              <div className={cn('rounded-lg border p-3', result.outcome === 'resolved' ? 'border-success/40 bg-success/[0.05]' : 'border-danger/40 bg-danger/[0.05]')} role="status" aria-live="polite">
                <div className="flex items-center gap-2">
                  {result.outcome === 'resolved' ? <CheckCircle2 size={16} className="text-success" /> : <ShieldX size={16} className="text-danger" />}
                  <span className="text-[13px] font-semibold text-ink">{result.outcome === 'resolved' ? 'Resolved' : 'Denied · fail closed'}</span>
                </div>
                <p className="mt-1 text-[12px] text-muted">{result.reason}</p>
                {result.physical && <p className="mt-1.5 font-mono text-[12px] text-success">{result.physical}</p>}
                <ol className="mt-3 space-y-1">
                  {result.steps.map((s) => (
                    <li key={s.check} className="flex items-start gap-2 text-[12px]">
                      {s.passed ? <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-success" /> : <XCircle size={13} className="mt-0.5 shrink-0 text-danger" />}
                      <span className="text-ink">{s.check}</span>
                      <span className="truncate text-muted">— {s.detail}</span>
                    </li>
                  ))}
                </ol>
                {result.outcome === 'denied' && <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted"><Lock size={11} /> No physical address, credentials or fallback target were returned.</p>}
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Binding registry" subtitle={`${bindings.data?.length ?? 0} bindings · registry@v12`} />
          <Async state={bindings} rows={6}>
            {(list) => (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-[12px]">
                  <thead className="text-muted">
                    <tr className="border-b border-line-soft">
                      <th className="px-4 py-2 font-medium">Logical</th>
                      <th className="px-2 py-2 font-medium">Engine</th>
                      <th className="px-2 py-2 font-medium">Version</th>
                      <th className="px-2 py-2 font-medium">Status</th>
                      <th className="px-2 py-2 font-medium">Scope</th>
                      <th className="px-2 py-2 font-medium">Roles</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((b) => (
                      <tr
                        key={b.logical}
                        onClick={() => choose(b.logical)}
                        className={cn('cursor-pointer border-b border-line-soft/60 hover:bg-white/[0.02]', selected === b.logical && 'bg-accent/[0.07]')}
                      >
                        <td className="px-4 py-2 font-mono text-ink">
                          <button type="button" onClick={() => choose(b.logical)} className="text-left hover:text-accent">
                            {b.logical}
                          </button>
                        </td>
                        <td className="px-2 py-2">
                          <EngineChip id={b.engineId} name={b.engineId} />
                        </td>
                        <td className="px-2 py-2 font-mono text-muted">v{b.version}</td>
                        <td className="px-2 py-2">
                          <Badge tone={statusTone(b.status)}>{b.status}</Badge>
                        </td>
                        <td className="px-2 py-2 text-muted">{b.scope}</td>
                        <td className="px-2 py-2 text-muted">{b.allowedRoles.join(', ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Async>
          {current && (
            <div className="border-t border-line-soft p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="text-[13px] font-medium text-ink">
                  Version history · <span className="font-mono">{current.logical}</span>
                </div>
                <Button size="sm" variant="danger" disabled={current.status === 'revoked'} onClick={() => setRevokeOpen(true)}>
                  Revoke binding…
                </Button>
              </div>
              <ol className="relative ml-2 border-l border-line pl-4">
                {[...current.history].reverse().map((h) => (
                  <li key={h.version} className="mb-3">
                    <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full border bg-bg" style={{ borderColor: statusStroke(h.status) }} aria-hidden />
                    <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                      <span className="font-mono text-ink">v{h.version}</span>
                      <Badge tone={statusTone(h.status)}>{h.status}</Badge>
                      <span className="text-faint">
                        {h.at} · {h.approvedBy}
                      </span>
                    </div>
                    <div className="font-mono text-[11.5px] text-muted">{h.physical}</div>
                    <div className="text-[12px] text-muted">{h.note}</div>
                  </li>
                ))}
              </ol>
              {revokeNote && <p className="mt-1 rounded-md border border-line-soft bg-bg2 px-3 py-2 text-[12px] text-muted">{revokeNote}</p>}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Audit events" subtitle="Every resolution is recorded, allowed or denied" actions={<DemoBadge label="Simulated" />} />
          <Async state={audit} rows={6}>
            {(events) => (
              <ul className="max-h-[560px] divide-y divide-line-soft overflow-y-auto">
                {events.map((e) => (
                  <li key={e.id} className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <Badge tone={e.outcome === 'allow' ? 'success' : e.outcome === 'deny' ? 'danger' : 'neutral'}>{e.outcome}</Badge>
                      <span className="font-mono text-[11.5px] text-ink">{e.target}</span>
                      <time className="ml-auto text-[11px] text-faint">{formatTime(e.at)}</time>
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-muted">
                      <span className="font-mono">{e.actor}</span> · {e.action} · {e.detail}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Async>
        </Card>
      </div>

      <ConfirmDialog
        open={revokeOpen}
        title={`Revoke ${current?.logical ?? 'binding'}?`}
        confirmLabel="Submit revocation request"
        description="Revoking stops all new resolutions immediately; callers receive a denial. In demo mode this creates a simulated change request only — the registry is not modified."
        onCancel={() => setRevokeOpen(false)}
        onConfirm={() => {
          setRevokeOpen(false)
          setRevokeNote(`Simulated change request CR-${Math.floor(Date.now() / 1000) % 10000} raised to revoke ${current?.logical}. Awaiting change-board approval; registry unchanged.`)
        }}
      />
    </div>
  )
}
