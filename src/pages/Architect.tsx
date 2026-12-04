import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check, CircleHelp, Loader2, RotateCcw, Sparkles } from 'lucide-react'
import { ada } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { Badge, Button, Card, CardHeader, DemoBadge, EmptyState, ErrorState, PageHeader } from '@/components/ui/primitives'
import { EngineChip } from '@/components/ui/EngineChip'
import { DOMAIN_COLORS } from '@/lib/engineStyle'
import { cn } from '@/lib/utils'
import type { ExtractionResult } from '@/types/domain'

const STAGES = [
  'Parse brief',
  'Entities',
  'Relationships',
  'Workload',
  'Functional & non-functional',
  'Consistency',
  'Security',
  'Retention',
  'Engine suggestions',
] as const

function Section({ title, show, children, count }: { title: string; show: boolean; children: ReactNode; count?: number }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="card">
          <div className="flex items-center justify-between border-b border-line-soft px-4 py-2.5">
            <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
            {count !== undefined && <span className="text-[11px] text-muted tabular-nums">{count}</span>}
          </div>
          <div className="p-4">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Bullets({ items }: { items: string[] }) {
  if (items.length === 0) return <p className="text-xs text-muted">Nothing detected in the brief.</p>
  return (
    <ul className="space-y-1.5">
      {items.map((t) => (
        <li key={t} className="flex gap-2 text-[12.5px] text-ink">
          <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-accent2" />
          {t}
        </li>
      ))}
    </ul>
  )
}

export default function Architect() {
  const navigate = useNavigate()
  const sample = useAsync(() => ada.getScenarioRequirements())
  const engines = useAsync(() => ada.getEngines())
  const [text, setText] = useState<string | undefined>(undefined)
  const [result, setResult] = useState<ExtractionResult | undefined>()
  const [error, setError] = useState<Error | undefined>()
  const [requesting, setRequesting] = useState(false)
  const [revealed, setRevealed] = useState(0)

  const brief = text ?? sample.data ?? ''
  const running = requesting || (Boolean(result) && revealed < STAGES.length)

  const analyze = async () => {
    setRequesting(true)
    setError(undefined)
    setResult(undefined)
    setRevealed(0)
    try {
      const r = await ada.extractRequirements(brief)
      setResult(r)
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)))
    } finally {
      setRequesting(false)
    }
  }

  // Reveal stages one at a time so the staged extraction is visible.
  useEffect(() => {
    if (!result || revealed >= STAGES.length) return
    const t = setTimeout(() => setRevealed((r) => r + 1), 220)
    return () => clearTimeout(t)
  }, [result, revealed])

  const engineName = useMemo(() => new Map((engines.data ?? []).map((e) => [e.id, e.name])), [engines.data])
  const show = (stage: (typeof STAGES)[number]) => Boolean(result) && revealed > STAGES.indexOf(stage)

  return (
    <div>
      <PageHeader
        eyebrow="Requirements → Domain Intelligence"
        title="AI Database Architect"
        description="Describe the system in plain language. The architect extracts entities, relationships, workload, functional and non-functional requirements, consistency, security and retention, then suggests an engine for each entity with its reasons."
        actions={<DemoBadge label="Simulated" />}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Requirements brief"
              subtitle="Sample: Vehicle Inspection Management System"
              actions={
                <Button size="sm" variant="ghost" icon={<RotateCcw size={13} />} onClick={() => setText(undefined)} disabled={text === undefined}>
                  Reset to sample
                </Button>
              }
            />
            <div className="p-4">
              <label htmlFor="brief" className="sr-only">
                Requirements brief
              </label>
              <textarea
                id="brief"
                value={brief}
                onChange={(e) => setText(e.target.value)}
                rows={18}
                className="w-full resize-y rounded-lg border border-line bg-[#0b0f18] p-3.5 text-[13px] leading-relaxed text-ink outline-none placeholder:text-faint focus:border-accent/60"
                placeholder="Describe entities, users, volumes, latency, availability, retention and compliance needs…"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11.5px] text-muted tabular-nums">{brief.length.toLocaleString('en-IN')} characters</span>
                <Button variant="primary" onClick={analyze} disabled={running || brief.trim().length < 20} icon={running ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}>
                  {running ? 'Analysing…' : 'Analyse requirements'}
                </Button>
              </div>
              <p className="mt-3 rounded-md border border-warning/20 bg-warning/[0.05] px-3 py-2 text-[11.5px] leading-snug text-muted">
                Demo mode: extraction is a rule-based simulation that matches the brief against the sample scenario vocabulary. No language model is called and nothing leaves the browser.
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader title="Extraction stages" />
            <ol className="p-3">
              {STAGES.map((s, i) => {
                const done = Boolean(result) && revealed > i
                const current = running && ((!result && i === 0) || (Boolean(result) && revealed === i))
                return (
                  <li key={s} className="flex items-center gap-3 rounded-md px-2 py-1.5 text-[12.5px]">
                    <span
                      className={cn(
                        'grid size-5 place-items-center rounded-full border text-[10px]',
                        done ? 'border-success/50 bg-success/15 text-success' : current ? 'border-accent/60 text-accent' : 'border-line text-faint',
                      )}
                    >
                      {done ? <Check size={11} /> : current ? <Loader2 size={11} className="animate-spin" /> : i + 1}
                    </span>
                    <span className={done ? 'text-ink' : 'text-muted'}>{s}</span>
                  </li>
                )
              })}
            </ol>
          </Card>
        </div>

        <div className="space-y-4">
          {error && (
            <Card>
              <ErrorState error={error} onRetry={analyze} />
            </Card>
          )}
          {!result && !error && (
            <Card>
              <EmptyState
                icon={<Sparkles size={18} />}
                title={running ? 'Analysing the brief…' : 'No analysis yet'}
                description="Run the analysis to extract a domain model from the brief. Edit the text to see detection change."
                action={
                  !running && (
                    <Button variant="primary" size="sm" onClick={analyze} disabled={brief.trim().length < 20}>
                      Analyse requirements
                    </Button>
                  )
                }
              />
            </Card>
          )}
          {result && result.entities.length === 0 && revealed >= 2 && (
            <Card>
              <EmptyState title="No known entities detected" description="The demo extractor only recognises the sample scenario vocabulary (operators, vehicles, inspections, defects, certificates, status, analytics, audit…)." />
            </Card>
          )}

          {result && (
            <>
              <Section title="Entities" show={show('Entities')} count={result.entities.length}>
                <div className="flex flex-wrap gap-2">
                  {result.entities.map((e) => (
                    <span key={e.id} className="inline-flex items-center gap-2 rounded-md border border-line bg-bg2 px-2.5 py-1.5 text-[12.5px]">
                      <span className="size-2 rounded-[2px]" style={{ background: DOMAIN_COLORS[e.domain] }} aria-hidden />
                      <span className="font-medium text-ink">{e.name}</span>
                      <span className="text-[11px] text-muted">{e.domain}</span>
                      <span className="hidden font-mono text-[10.5px] text-faint sm:inline">“{e.matched[0]}”</span>
                    </span>
                  ))}
                </div>
              </Section>
              <Section title="Relationships" show={show('Relationships')} count={result.relationships.length}>
                <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {result.relationships.map((r) => (
                    <li key={r.id} className="flex items-center gap-2 font-mono text-[11.5px] text-muted">
                      <span className="text-ink">{r.from}</span>
                      <span className="text-accent">{r.cardinality}</span>
                      <span className="text-ink">{r.to}</span>
                      <span className="truncate font-sans text-faint">· {r.label}</span>
                    </li>
                  ))}
                </ul>
              </Section>
              <Section title="Workload" show={show('Workload')}>
                {result.workload.length === 0 ? (
                  <p className="text-xs text-muted">No volumes or rates found in the brief.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {result.workload.map((w, i) => (
                      <div key={i} className="rounded-md border border-line-soft bg-bg2 px-3 py-2">
                        <div className="label">{w.label}</div>
                        <div className="mt-0.5 text-[13px] font-medium text-ink">{w.value}</div>
                        <div className="truncate text-[11px] text-faint">from “{w.source}”</div>
                      </div>
                    ))}
                  </div>
                )}
              </Section>
              <Section title="Functional and non-functional requirements" show={show('Functional & non-functional')}>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <div className="label mb-2">Functional</div>
                    <Bullets items={result.functional} />
                  </div>
                  <div>
                    <div className="label mb-2">Non-functional</div>
                    <Bullets items={result.nonFunctional} />
                  </div>
                </div>
              </Section>
              <Section title="Consistency" show={show('Consistency')}>
                <ul className="space-y-2">
                  {result.consistency.map((c) => (
                    <li key={c.scope} className="flex flex-wrap items-center gap-2 text-[12.5px]">
                      <Badge tone={c.level === 'strong' ? 'accent' : 'accent2'}>{c.level}</Badge>
                      <span className="font-medium text-ink">{c.scope}</span>
                      <span className="text-muted">— {c.reason}</span>
                    </li>
                  ))}
                </ul>
              </Section>
              <Section title="Security" show={show('Security')}>
                <Bullets items={result.security} />
              </Section>
              <Section title="Retention" show={show('Retention')}>
                <Bullets items={result.retention} />
              </Section>
              <Section title="Engine suggestions" show={show('Engine suggestions')} count={result.suggestions.length}>
                <ul className="divide-y divide-line-soft">
                  {result.suggestions.map((s) => {
                    const ent = result.entities.find((e) => e.id === s.entityId)
                    return (
                      <li key={s.entityId} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-start sm:gap-4">
                        <div className="flex w-56 shrink-0 items-center gap-2">
                          <span className="text-[12.5px] font-medium text-ink">{ent?.name}</span>
                          <EngineChip id={s.engineId} name={engineName.get(s.engineId) ?? s.engineId} />
                        </div>
                        <p className="text-[12px] leading-relaxed text-muted">{s.reason}</p>
                      </li>
                    )
                  })}
                </ul>
                <div className="mt-4 rounded-md border border-line-soft bg-bg2 p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium text-ink">
                    <CircleHelp size={13} className="text-warning" /> Open questions
                  </div>
                  <Bullets items={result.openQuestions} />
                </div>
                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" onClick={() => navigate('/placement')}>
                    Review placement scorecards
                  </Button>
                  <Button variant="primary" onClick={() => navigate('/dbir')}>
                    Open in DBIR workspace <ArrowRight size={14} />
                  </Button>
                </div>
              </Section>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
