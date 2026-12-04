import { useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, Check, Loader2, RotateCcw, Undo2 } from 'lucide-react'
import { ada } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { Async, Badge, Button, Card, CardHeader, DemoBadge, KeyValue, PageHeader, type Tone } from '@/components/ui/primitives'
import { EngineChip } from '@/components/ui/EngineChip'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { CodeBlock } from '@/components/ui/CodeBlock'
import { cn } from '@/lib/utils'
import type { LoopStage, Recommendation } from '@/types/domain'

const LOOP: LoopStage[] = ['Observe', 'Diagnose', 'Recommend', 'Simulate', 'Benchmark', 'Approve', 'Deploy', 'Verify', 'Rollback']
const FORWARD: LoopStage[] = ['Observe', 'Diagnose', 'Recommend', 'Simulate', 'Benchmark', 'Approve', 'Deploy', 'Verify']
const riskTone = (r: Recommendation['risk']): Tone => (r === 'low' ? 'success' : r === 'medium' ? 'warning' : 'danger')
const tooltipStyle = { background: '#101522', border: '1px solid #273248', borderRadius: 6, fontSize: 12 }

function MetricChart({ data, dataKey, color, unit, title }: { data: Record<string, unknown>[]; dataKey: string; color: string; unit: string; title: string }) {
  return (
    <Card>
      <CardHeader title={title} subtitle="Last 24 h" actions={<DemoBadge label="Simulated" />} />
      <div className="h-44 px-2 pt-3 pb-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id={`g-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={color} stopOpacity={0.35} />
                <stop offset="1" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#1d2638" vertical={false} />
            <XAxis dataKey="t" tick={{ fill: '#5d6880', fontSize: 10 }} tickLine={false} axisLine={false} interval={5} />
            <YAxis tick={{ fill: '#5d6880', fontSize: 10 }} tickLine={false} axisLine={false} />
            <RTooltip contentStyle={tooltipStyle} formatter={(v) => [`${String(v)} ${unit}`, title]} />
            <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={1.6} fill={`url(#g-${dataKey})`} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

export default function Optimization() {
  const metrics = useAsync(() => ada.getMetrics())
  const recs = useAsync(() => ada.getRecommendations())
  const history = useAsync(() => ada.getOptimizationHistory())
  const [selectedId, setSelectedId] = useState('rec-101')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<LoopStage | undefined>()

  const rec = recs.data?.find((r) => r.id === selectedId) ?? recs.data?.[0]

  const moveTo = async (stage: LoopStage) => {
    if (!rec) return
    setBusy(true)
    try {
      const updated = await ada.setRecommendationStage(rec.id, stage)
      recs.setData((prev) => prev?.map((r) => (r.id === updated.id ? updated : r)))
    } finally {
      setBusy(false)
    }
  }

  const next = rec ? (rec.stage === 'Rollback' ? undefined : FORWARD[FORWARD.indexOf(rec.stage) + 1]) : undefined
  const needsConfirm = (s: LoopStage) => s === 'Approve' || s === 'Deploy' || s === 'Rollback'
  const request = (s: LoopStage) => (needsConfirm(s) ? setConfirm(s) : void moveTo(s))

  const compare = rec
    ? [
        { metric: 'p95 latency (ms)', Before: rec.before.p95Ms, After: rec.after.p95Ms },
        { metric: 'CPU (%)', Before: rec.before.cpuPct, After: rec.after.cpuPct },
        { metric: 'Reads / query', Before: rec.before.readsPerQuery, After: rec.after.readsPerQuery },
      ]
    : []

  return (
    <div>
      <PageHeader
        eyebrow="Pillar 5 · Closed-loop autonomous optimisation"
        title="Optimisation center"
        description="Recommendations carry their evidence, risk and confidence. Each one moves through the loop — simulated and benchmarked before approval, verified after deployment, and rolled back if verification fails. Nothing changes without an explicit approval."
        actions={<DemoBadge label="Simulated" />}
      />

      <Async state={metrics} rows={3}>
        {(m) => (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <MetricChart data={m as unknown as Record<string, unknown>[]} dataKey="p95Ms" color="#8b7cff" unit="ms" title="p95 latency" />
            <MetricChart data={m as unknown as Record<string, unknown>[]} dataKey="throughput" color="#36cfc9" unit="ops/s" title="Throughput" />
            <MetricChart data={m as unknown as Record<string, unknown>[]} dataKey="cpuPct" color="#f4b860" unit="%" title="CPU" />
          </div>
        )}
      </Async>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Recommendations" subtitle={`${recs.data?.length ?? 0} in the loop`} />
          <Async state={recs} rows={6}>
            {(list) => (
              <ul className="divide-y divide-line-soft">
                {list.map((r) => (
                  <li key={r.id}>
                    <button type="button" onClick={() => setSelectedId(r.id)} className={cn('w-full px-4 py-3 text-left transition-colors', rec?.id === r.id ? 'bg-accent/[0.08]' : 'hover:bg-white/[0.02]')}>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[12.5px] font-medium text-ink">{r.title}</span>
                        <Badge tone={riskTone(r.risk)}>{r.risk} risk</Badge>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                        <EngineChip id={r.engineId} name={r.target} />
                        <span>stage: {r.stage}</span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                          <div className="h-full rounded-full bg-accent2" style={{ width: `${r.confidence * 100}%` }} />
                        </div>
                        <span className="font-mono text-[10.5px] text-muted tabular-nums">{Math.round(r.confidence * 100)}% conf.</span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Async>
        </Card>

        {rec && (
          <div className="min-w-0 space-y-4">
            <Card>
              <CardHeader
                title={rec.title}
                subtitle={`${rec.category} · ${rec.id}`}
                actions={
                  <>
                    {(rec.stage === 'Deploy' || rec.stage === 'Verify') && (
                      <Button size="sm" variant="danger" icon={<Undo2 size={13} />} onClick={() => request('Rollback')} disabled={busy}>
                        Roll back…
                      </Button>
                    )}
                    {rec.stage === 'Rollback' && (
                      <Button size="sm" icon={<RotateCcw size={13} />} onClick={() => void moveTo('Observe')} disabled={busy}>
                        Restart loop
                      </Button>
                    )}
                    {next && (
                      <Button size="sm" variant="primary" onClick={() => request(next)} disabled={busy} icon={busy ? <Loader2 size={13} className="animate-spin" /> : undefined}>
                        {next === 'Approve' ? 'Approve…' : next === 'Deploy' ? 'Deploy (simulated)…' : `Advance to ${next}`} {!busy && <ArrowRight size={13} />}
                      </Button>
                    )}
                  </>
                }
              />
              <ol className="flex gap-1 overflow-x-auto px-4 py-3" aria-label="Optimisation loop">
                {LOOP.map((s) => {
                  const idx = FORWARD.indexOf(s)
                  const cur = FORWARD.indexOf(rec.stage)
                  const done = rec.stage === 'Rollback' ? s !== 'Rollback' && idx <= FORWARD.indexOf('Deploy') : idx !== -1 && idx < cur
                  const active = s === rec.stage
                  return (
                    <li key={s} className="flex shrink-0 items-center">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px]',
                          active ? (s === 'Rollback' ? 'border-danger/50 bg-danger/10 text-danger' : 'border-accent/60 bg-accent/12 text-ink') : done ? 'border-success/30 text-success' : 'border-line-soft text-faint',
                        )}
                      >
                        {done && <Check size={11} />}
                        {s}
                      </span>
                      {s !== 'Rollback' && <span className="mx-1 h-px w-3 bg-line" aria-hidden />}
                    </li>
                  )
                })}
              </ol>
              <div className="grid grid-cols-1 gap-5 border-t border-line-soft p-4 lg:grid-cols-2">
                <div>
                  <div className="label mb-2">Evidence</div>
                  <ul className="space-y-1.5">
                    {rec.evidence.map((e) => (
                      <li key={e} className="flex gap-2 text-[12.5px] text-ink">
                        <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-accent" />
                        {e}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <KeyValue
                    items={[
                      { k: 'Risk', v: <Badge tone={riskTone(rec.risk)}>{rec.risk}</Badge> },
                      { k: 'Confidence', v: `${Math.round(rec.confidence * 100)}% (model estimate)` },
                      { k: 'Expected impact', v: rec.expectedImpact },
                      { k: 'Rollback', v: <span className="font-mono text-[11.5px]">{rec.rollback}</span> },
                    ]}
                  />
                </div>
              </div>
              <div className="border-t border-line-soft p-4">
                <div className="label mb-2">Proposed change</div>
                <CodeBlock code={rec.change} language="sql" maxHeight={160} />
              </div>
            </Card>

            <Card>
              <CardHeader title="Before / after" subtitle="Simulated benchmark for this recommendation" actions={<DemoBadge label="Simulated" />} />
              <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3">
                {compare.map((c) => {
                  const delta = c.Before === 0 ? 0 : Math.round(((c.After - c.Before) / c.Before) * 100)
                  return (
                    <div key={c.metric} className="rounded-lg border border-line-soft bg-bg2 p-3">
                      <div className="label">{c.metric}</div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-lg font-semibold text-ink tabular-nums">{c.After.toLocaleString('en-IN')}</span>
                        <span className="text-xs text-faint line-through tabular-nums">{c.Before.toLocaleString('en-IN')}</span>
                        <span className={cn('ml-auto font-mono text-xs', delta <= 0 ? 'text-success' : 'text-warning')}>
                          {delta > 0 ? '+' : ''}
                          {delta}%
                        </span>
                      </div>
                      <div className="mt-2 h-20">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={[c]} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }} barGap={4}>
                            <XAxis type="number" hide />
                            <YAxis type="category" dataKey="metric" hide />
                            <Bar dataKey="Before" fill="#3a4763" radius={3} />
                            <Bar dataKey="After" fill="#8b7cff" radius={3} />
                            <Legend wrapperStyle={{ fontSize: 10 }} iconSize={8} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>
          </div>
        )}
      </div>

      <Card className="mt-4">
        <CardHeader title="Optimisation history" actions={<DemoBadge />} />
        <Async state={history} rows={4}>
          {(items) => (
            <ul className="divide-y divide-line-soft">
              {items.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-[12.5px]">
                  <span className="w-24 text-faint">{h.at}</span>
                  <span className="min-w-0 flex-1 text-ink">{h.title}</span>
                  <Badge tone={h.outcome === 'verified' ? 'success' : h.outcome === 'rolled-back' ? 'warning' : 'neutral'}>{h.outcome}</Badge>
                  <span className="w-full text-[12px] text-muted md:w-auto md:max-w-md">{h.note}</span>
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Card>

      <ConfirmDialog
        open={Boolean(confirm)}
        tone={confirm === 'Approve' ? 'primary' : 'danger'}
        title={confirm === 'Approve' ? 'Approve this recommendation?' : confirm === 'Deploy' ? 'Deploy this change?' : 'Roll back this change?'}
        confirmLabel={confirm === 'Approve' ? 'Approve' : confirm === 'Deploy' ? 'Deploy (simulated)' : 'Roll back (simulated)'}
        description={
          confirm === 'Approve'
            ? `Approving records your decision for "${rec?.title}". Deployment remains a separate, confirmed step.`
            : confirm === 'Deploy'
              ? 'In demo mode the deployment is simulated: no database is changed. In a connected environment this would apply the proposed change through the approved binding.'
              : `Rollback runs: ${rec?.rollback ?? ''} In demo mode this is simulated and no database is changed.`
        }
        onCancel={() => setConfirm(undefined)}
        onConfirm={() => {
          const s = confirm
          setConfirm(undefined)
          if (s) void moveTo(s)
        }}
      />
    </div>
  )
}
