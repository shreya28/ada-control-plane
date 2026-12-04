import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts'
import { BellOff, CircleAlert, Info, OctagonAlert, RotateCw } from 'lucide-react'
import { ada } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { Async, Badge, Button, Card, CardHeader, DemoBadge, EmptyState, PageHeader, StatusDot, type Tone } from '@/components/ui/primitives'
import { EngineChip } from '@/components/ui/EngineChip'
import { engineColor } from '@/lib/engineStyle'
import { cn, formatTime } from '@/lib/utils'
import type { Alert, EngineHealth } from '@/types/domain'

const healthTone = (s: EngineHealth['status']): Tone => (s === 'healthy' ? 'success' : s === 'degraded' ? 'warning' : 'neutral')
const sevIcon = (s: Alert['severity']) => (s === 'critical' ? <OctagonAlert size={15} className="text-danger" /> : s === 'warning' ? <CircleAlert size={15} className="text-warning" /> : <Info size={15} className="text-accent2" />)

export default function Observability() {
  const health = useAsync(() => ada.getEngineHealth())
  const engines = useAsync(() => ada.getEngines())
  const alerts = useAsync(() => ada.getAlerts())
  const trace = useAsync(() => ada.getTrace())
  const [acked, setAcked] = useState<Set<string>>(new Set())
  const [showAcked, setShowAcked] = useState(false)

  const name = (id: string) => engines.data?.find((e) => e.id === id)?.name ?? id

  return (
    <div>
      <PageHeader
        eyebrow="Operate"
        title="Observability"
        description="Health of every placed engine, alerts raised by the runtime and governance, and request traces through policy, binding and storage."
        actions={
          <>
            <DemoBadge label="Simulated" />
            <Button
              size="sm"
              icon={<RotateCw size={13} />}
              onClick={() => {
                health.reload()
                alerts.reload()
                trace.reload()
              }}
            >
              Refresh
            </Button>
          </>
        }
      />

      <Async state={health} rows={3}>
        {(list) => (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {list.map((h) => (
              <Card key={h.engineId} className="p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <EngineChip id={h.engineId} name={name(h.engineId)} />
                  <span className="flex items-center gap-1.5 text-[11px] text-muted capitalize">
                    <StatusDot tone={healthTone(h.status)} />
                    {h.status}
                  </span>
                </div>
                {h.status === 'unknown' ? (
                  <p className="mt-3 text-[11.5px] text-muted">No telemetry: connector unverified.</p>
                ) : (
                  <dl className="mt-3 grid grid-cols-2 gap-y-1 text-[11.5px]">
                    <dt className="text-muted">p95</dt>
                    <dd className="text-right font-mono text-ink tabular-nums">{h.p95Ms} ms</dd>
                    <dt className="text-muted">Conns</dt>
                    <dd className="text-right font-mono text-ink tabular-nums">{h.connections}</dd>
                    <dt className="text-muted">Storage</dt>
                    <dd className="text-right font-mono text-ink tabular-nums">{h.storageGb} GB</dd>
                    <dt className="text-muted">Lag</dt>
                    <dd className={cn('text-right font-mono tabular-nums', h.replicationLagMs > 500 ? 'text-warning' : 'text-ink')}>{h.replicationLagMs} ms</dd>
                  </dl>
                )}
              </Card>
            ))}
          </div>
        )}
      </Async>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Alerts"
            subtitle={`${(alerts.data ?? []).filter((a) => !acked.has(a.id)).length} open`}
            actions={
              <Button size="sm" variant="ghost" onClick={() => setShowAcked((s) => !s)}>
                {showAcked ? 'Hide acknowledged' : 'Show acknowledged'}
              </Button>
            }
          />
          <Async state={alerts} rows={4}>
            {(list) => {
              const shown = list.filter((a) => showAcked || !acked.has(a.id))
              if (shown.length === 0) return <EmptyState icon={<BellOff size={18} />} title="No open alerts" description="All alerts are acknowledged." action={<Button size="sm" onClick={() => setShowAcked(true)}>Show acknowledged</Button>} />
              return (
                <ul className="divide-y divide-line-soft">
                  {shown.map((a) => (
                    <li key={a.id} className={cn('flex gap-3 px-4 py-3', acked.has(a.id) && 'opacity-55')}>
                      <span className="mt-0.5">{sevIcon(a.severity)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[12.5px] font-medium text-ink">{a.source}</span>
                          <Badge tone={a.severity === 'critical' ? 'danger' : a.severity === 'warning' ? 'warning' : 'accent2'}>{a.severity}</Badge>
                          <time className="text-[11px] text-faint">{formatTime(a.at)}</time>
                        </div>
                        <p className="mt-0.5 text-[12px] text-muted">{a.message}</p>
                      </div>
                      {!acked.has(a.id) && (
                        <Button size="sm" variant="ghost" onClick={() => setAcked((s) => new Set(s).add(a.id))}>
                          Acknowledge
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )
            }}
          </Async>
        </Card>

        <Card>
          <CardHeader title="Storage by engine" subtitle="GB, simulated" />
          <Async state={health} rows={4}>
            {(list) => (
              <div className="h-64 p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={list.filter((h) => h.status !== 'unknown').map((h) => ({ name: name(h.engineId), id: h.engineId, gb: h.storageGb }))} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                    <CartesianGrid stroke="#1d2638" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#929db2', fontSize: 10 }} tickLine={false} axisLine={false} interval={0} />
                    <YAxis tick={{ fill: '#5d6880', fontSize: 10 }} tickLine={false} axisLine={false} />
                    <RTooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} contentStyle={{ background: '#101522', border: '1px solid #273248', borderRadius: 6, fontSize: 12 }} formatter={(v) => [`${String(v)} GB`, 'Storage']} />
                    <Bar dataKey="gb" radius={[4, 4, 0, 0]}>
                      {list
                        .filter((h) => h.status !== 'unknown')
                        .map((h) => (
                          <Cell key={h.engineId} fill={engineColor(h.engineId)} />
                        ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Async>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Trace · GET /operators/{id}/inspections" subtitle="Request path through policy, binding runtime and storage" actions={<DemoBadge label="Simulated" />} />
        <Async state={trace} rows={5}>
          {(spans) => {
            const total = Math.max(...spans.map((s) => s.startMs + s.durationMs))
            return (
              <div className="space-y-1.5 overflow-x-auto p-4">
                {spans.map((s) => (
                  <div key={s.id} className="grid min-w-[560px] grid-cols-[260px_1fr_60px] items-center gap-3 text-[12px]">
                    <div className="min-w-0">
                      <div className="truncate font-mono text-ink">{s.name}</div>
                      <div className="text-[11px] text-muted">{s.service}</div>
                    </div>
                    <div className="relative h-5 rounded bg-white/[0.03]">
                      <div className={cn('absolute inset-y-0.5 rounded', s.status === 'error' ? 'bg-danger/70' : 'bg-accent/70')} style={{ left: `${(s.startMs / total) * 100}%`, width: `${Math.max((s.durationMs / total) * 100, 1)}%` }} />
                    </div>
                    <div className="text-right font-mono text-muted tabular-nums">{s.durationMs} ms</div>
                  </div>
                ))}
              </div>
            )
          }}
        </Async>
      </Card>
    </div>
  )
}
