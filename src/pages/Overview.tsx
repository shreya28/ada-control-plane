import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  Boxes,
  Brain,
  FileText,
  GitBranch,
  Gauge,
  Link2,
  Network,
  Rocket,
  ShieldCheck,
  Sparkles,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import { ada } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { Async, Badge, Button, Card, CardHeader, DemoBadge, PageHeader, Stat, StatusDot, type Tone } from '@/components/ui/primitives'
import { EngineChip } from '@/components/ui/EngineChip'
import { cn, formatTime } from '@/lib/utils'
import type { StageStatus } from '@/types/domain'

interface PipelineStep {
  id: string
  label: string
  icon: LucideIcon
  to: string
  detail: string
  stageId?: string
}

const PIPELINE: PipelineStep[] = [
  { id: 'req', label: 'Requirements', icon: FileText, to: '/architect', detail: 'Natural-language brief captured and segmented into requirements.', stageId: 'requirements' },
  { id: 'dom', label: 'Domain Intelligence', icon: Brain, to: '/architect', detail: 'Entities, relationships, workload and constraints extracted.', stageId: 'domain' },
  { id: 'dbir', label: 'DBIR', icon: Network, to: '/dbir', detail: 'Vendor-neutral intermediate representation with lineage.', stageId: 'dbir' },
  { id: 'pl', label: 'Placement', icon: Boxes, to: '/placement', detail: 'Each entity scored against 15 engines; hard constraints override weights.', stageId: 'placement' },
  { id: 'arch', label: 'Architecture', icon: GitBranch, to: '/compiler', detail: 'Stores, flows, outbox and CDC paths assembled.', stageId: 'architecture' },
  { id: 'val', label: 'Validation', icon: ShieldCheck, to: '/governance', detail: 'Governance policies and consistency rules checked.', stageId: 'validation' },
  { id: 'dep', label: 'Deployment', icon: Rocket, to: '/compiler', detail: 'Dry-run plan only in demo mode. Nothing is deployed.', stageId: 'deployment' },
  { id: 'bind', label: 'Dynamic Binding', icon: Link2, to: '/binding', detail: 'Logical names resolve to approved physical targets, or fail closed.' },
  { id: 'opt', label: 'Optimization', icon: Gauge, to: '/optimization', detail: 'Observe → diagnose → recommend → verify, with rollback.' },
]

const PILLARS: { title: string; body: string; to: string; icon: LucideIcon }[] = [
  { title: 'DBIR', body: 'A database intermediate representation: entities, attributes, keys, cardinality, workload, consistency, classification, residency and lineage in one versioned model.', to: '/dbir', icon: Network },
  { title: 'Intelligent multi-database placement', body: 'Transparent weighted scorecards per entity across relational, distributed SQL, NoSQL, search, vector, OLAP and lakehouse engines.', to: '/placement', icon: Boxes },
  { title: 'Requirements-to-deployment compiler', body: 'Staged compilation from brief to DDL, schemas, migrations, contracts, tests and infrastructure, with warnings and errors surfaced.', to: '/compiler', icon: Workflow },
  { title: 'Verified dynamic binding', body: 'Applications address logical data products. Bindings are versioned, approved and authorised at resolution time, and fail closed.', to: '/binding', icon: Link2 },
  { title: 'Closed-loop optimisation', body: 'Evidence-backed recommendations with risk and confidence, simulated and benchmarked before approval, verified after, rolled back if needed.', to: '/optimization', icon: Gauge },
]

const statusTone = (s: StageStatus | undefined): Tone =>
  s === 'passed' ? 'success' : s === 'warning' ? 'warning' : s === 'failed' || s === 'blocked' ? 'danger' : s === 'running' ? 'accent' : 'accent2'

const statusLabel = (s: StageStatus | undefined) => (s ? s[0]?.toUpperCase() + s.slice(1) : 'Active (simulated)')

export default function Overview() {
  const navigate = useNavigate()
  const stats = useAsync(() => ada.getOverview())
  const stages = useAsync(() => ada.getCompilerRun())
  const placements = useAsync(() => ada.getPlacements())
  const engines = useAsync(() => ada.getEngines())
  const dbir = useAsync(() => ada.getDbir())
  const audit = useAsync(() => ada.getAuditEvents())
  const [hovered, setHovered] = useState<string>('pl')

  const stageStatus = (id?: string) => stages.data?.find((s) => s.id === id)?.status
  const active = PIPELINE.find((p) => p.id === hovered) ?? PIPELINE[0]

  return (
    <div>
      <PageHeader
        eyebrow="Database engineering control plane"
        title="From business requirements to autonomous database engineering"
        description="ADA turns a requirements brief into a vendor-neutral data model, places each entity on the right engine, compiles deployable artifacts, binds applications to data through verified bindings, and keeps optimising in a closed loop."
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/dbir')} icon={<Network size={14} />}>
              View DBIR
            </Button>
            <Button variant="primary" onClick={() => navigate('/architect')} icon={<Sparkles size={14} />}>
              Open Architect studio
            </Button>
          </>
        }
      />

      <div className="mb-3 flex items-center gap-2">
        <span className="label">Scenario · Vehicle Inspection Management System</span>
        <DemoBadge label="Demo scenario" />
      </div>
      <Async state={stats} rows={2}>
        {(s) => (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Stat label="Entities modelled" value={s.entities} hint={`${s.relationships} relationships`} />
            <Stat label="Engines in placement" value={`${s.enginesInUse}/${s.engines}`} hint="catalogue evaluated" accent="accent2" />
            <Stat label="Artifacts generated" value={s.artifacts} hint="DDL, schemas, contracts" />
            <Stat label="Bindings" value={s.bindings} hint="in registry" accent="accent2" />
            <Stat label="Open recommendations" value={s.openRecommendations} hint="in optimisation loop" accent="success" />
            <Stat label="Policy findings" value={s.policyFindings} hint="need attention" accent="warning" />
          </div>
        )}
      </Async>

      <Card className="mt-6 overflow-hidden">
        <CardHeader
          title="Autonomous engineering pipeline"
          subtitle="Select a stage for detail; open it to go to its workspace."
          actions={<DemoBadge label="Simulated" />}
        />
        <div className="relative grid-bg p-4 sm:p-6">
          <div aria-hidden className="pointer-events-none absolute top-[54px] right-10 left-10 hidden h-px bg-line xl:block">
            <motion.div
              className="absolute inset-y-0 w-40 bg-gradient-to-r from-transparent via-accent to-transparent"
              initial={{ x: '-10%' }}
              animate={{ x: ['0%', '900%'] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
              style={{ left: 0 }}
            />
          </div>
          <ol className="relative grid grid-cols-1 gap-2.5 sm:grid-cols-3 xl:grid-cols-9">
            {PIPELINE.map((step, i) => {
              const Icon = step.icon
              const st = stageStatus(step.stageId)
              const isActive = hovered === step.id
              return (
                <motion.li key={step.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <button
                    type="button"
                    onMouseEnter={() => setHovered(step.id)}
                    onFocus={() => setHovered(step.id)}
                    onClick={() => setHovered(step.id)}
                    aria-pressed={isActive}
                    className={cn(
                      'flex h-full w-full flex-row items-center gap-3 rounded-lg border bg-panel/90 p-3 text-left transition-colors xl:flex-col xl:items-start',
                      isActive ? 'border-accent/60 shadow-[0_0_0_1px_rgba(139,124,255,0.25),0_8px_30px_-12px_rgba(139,124,255,0.5)]' : 'border-line hover:border-[#3a4763]',
                    )}
                  >
                    <span className={cn('grid size-9 shrink-0 place-items-center rounded-md border', isActive ? 'border-accent/50 bg-accent/15 text-accent' : 'border-line bg-bg2 text-muted')}>
                      <Icon size={16} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-mono text-[10px] text-faint">{String(i + 1).padStart(2, '0')}</span>
                      <span className="block text-[12.5px] leading-tight font-medium text-ink">{step.label}</span>
                      <span className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
                        <StatusDot tone={statusTone(st)} />
                        {statusLabel(st)}
                      </span>
                    </span>
                  </button>
                </motion.li>
              )
            })}
          </ol>
          {active && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line-soft bg-bg2/80 px-4 py-3">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-ink">{active.label}</div>
                <div className="text-xs text-muted">{active.detail}</div>
              </div>
              <Button size="sm" variant="secondary" onClick={() => navigate(active.to)}>
                Open {active.label} <ArrowRight size={13} />
              </Button>
            </div>
          )}
        </div>
      </Card>

      <h2 className="mt-8 mb-3 text-[13.5px] font-semibold text-ink">Five pillars</h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        {PILLARS.map((p) => {
          const Icon = p.icon
          return (
            <Link key={p.title} to={p.to} className="card group flex flex-col p-4 transition-colors hover:border-accent/40">
              <Icon size={18} className="text-accent2" />
              <div className="mt-3 text-[13.5px] font-semibold text-ink">{p.title}</div>
              <p className="mt-1 flex-1 text-[12.5px] leading-relaxed text-muted">{p.body}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs text-accent group-hover:gap-1.5">
                Open <ArrowRight size={12} />
              </span>
            </Link>
          )
        })}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Current placement" subtitle="Entity → engine, from the placement engine" actions={<Link to="/placement" className="text-xs text-accent hover:underline">Open placement</Link>} />
          {placements.data && engines.data && dbir.data ? (
            <ul className="grid gap-x-6 p-4 sm:grid-cols-2">
              {placements.data.map((p) => {
                const ent = dbir.data?.entities.find((e) => e.id === p.entityId)
                const eng = engines.data?.find((e) => e.id === p.engineId)
                return (
                  <li key={p.entityId} className="flex items-center justify-between gap-3 border-b border-line-soft py-2 text-[12.5px] last:border-0">
                    <Link to={`/placement?entity=${p.entityId}`} className="truncate text-ink hover:text-accent">
                      {ent?.name}
                    </Link>
                    {eng && <EngineChip id={eng.id} name={eng.name} />}
                  </li>
                )
              })}
            </ul>
          ) : (
            <Async state={placements}>{() => null}</Async>
          )}
        </Card>
        <Card>
          <CardHeader title="Recent runtime activity" subtitle="Binding resolutions and approvals" actions={<DemoBadge label="Simulated" />} />
          <Async state={audit}>
            {(events) => (
              <ul className="divide-y divide-line-soft">
                {events.slice(0, 6).map((e) => (
                  <li key={e.id} className="flex items-start gap-3 px-4 py-2.5">
                    <Badge tone={e.outcome === 'allow' ? 'success' : e.outcome === 'deny' ? 'danger' : 'neutral'}>{e.outcome}</Badge>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12.5px] text-ink">
                        <span className="font-mono text-[11.5px] text-muted">{e.actor}</span> {e.action} <span className="font-mono text-[11.5px]">{e.target}</span>
                      </div>
                      <div className="truncate text-[11.5px] text-muted">{e.detail}</div>
                    </div>
                    <time className="shrink-0 text-[11px] text-faint">{formatTime(e.at)}</time>
                  </li>
                ))}
              </ul>
            )}
          </Async>
        </Card>
      </div>
    </div>
  )
}
