import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Ban, Check, ChevronRight, FileCode2, Loader2, Play, Rocket, XCircle } from 'lucide-react'
import { ada } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { Async, Badge, Button, Card, CardHeader, DemoBadge, EmptyState, KeyValue, PageHeader, StatusDot, Tabs, type Tone } from '@/components/ui/primitives'
import { CodeBlock } from '@/components/ui/CodeBlock'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { cn } from '@/lib/utils'
import type { ArtifactKind, CompilerStage, StageStatus } from '@/types/domain'

const KIND_TABS: { id: ArtifactKind; label: string }[] = [
  { id: 'ddl', label: 'DDL' },
  { id: 'nosql', label: 'NoSQL schemas' },
  { id: 'migration', label: 'Migrations' },
  { id: 'api', label: 'API contracts' },
  { id: 'event', label: 'Event contracts' },
  { id: 'test', label: 'Tests' },
  { id: 'infra', label: 'Infrastructure' },
  { id: 'metadata', label: 'Metadata' },
]

const tone = (s: StageStatus): Tone => (s === 'passed' ? 'success' : s === 'warning' ? 'warning' : s === 'failed' || s === 'blocked' ? 'danger' : s === 'running' ? 'accent' : 'neutral')

function StageIcon({ status }: { status: StageStatus }) {
  const cls = 'size-7 rounded-full border grid place-items-center shrink-0'
  if (status === 'passed') return <span className={cn(cls, 'border-success/50 bg-success/10 text-success')}><Check size={13} /></span>
  if (status === 'warning') return <span className={cn(cls, 'border-warning/50 bg-warning/10 text-warning')}><AlertTriangle size={13} /></span>
  if (status === 'failed') return <span className={cn(cls, 'border-danger/50 bg-danger/10 text-danger')}><XCircle size={13} /></span>
  if (status === 'blocked') return <span className={cn(cls, 'border-danger/50 bg-danger/10 text-danger')}><Ban size={13} /></span>
  if (status === 'running') return <span className={cn(cls, 'border-accent/60 bg-accent/10 text-accent')}><Loader2 size={13} className="animate-spin" /></span>
  return <span className={cn(cls, 'border-line text-faint')}><span className="size-1.5 rounded-full bg-faint" /></span>
}

export default function Compiler() {
  const run = useAsync(() => ada.getCompilerRun())
  const artifacts = useAsync(() => ada.getArtifacts())
  const [stages, setStages] = useState<CompilerStage[] | undefined>()
  const [selected, setSelected] = useState('placement')
  const [kind, setKind] = useState<ArtifactKind>('ddl')
  const [artifactId, setArtifactId] = useState<string | undefined>()
  const [confirmDeploy, setConfirmDeploy] = useState(false)
  const [deployNote, setDeployNote] = useState<string | undefined>()

  const view = stages ?? run.data
  const running = Boolean(stages?.some((s) => s.status === 'running'))

  // Animated re-run: reveal each stage's stored result in sequence.
  useEffect(() => {
    if (!stages || !run.data) return
    const idx = stages.findIndex((s) => s.status === 'running')
    if (idx === -1) return
    const final = run.data[idx]
    const t = setTimeout(() => {
      setStages((prev) => prev?.map((s, i) => (i === idx && final ? final : i === idx + 1 ? { ...s, status: 'running' } : s)))
      if (final) setSelected(final.id)
    }, 450)
    return () => clearTimeout(t)
  }, [stages, run.data])

  const rerun = () => {
    if (!run.data) return
    setDeployNote(undefined)
    setStages(run.data.map((s, i) => ({ ...s, status: i === 0 ? 'running' : 'pending' })))
  }

  const stage = view?.find((s) => s.id === selected)
  const byKind = useMemo(() => (artifacts.data ?? []).filter((a) => a.kind === kind), [artifacts.data, kind])
  const artifact = byKind.find((a) => a.id === artifactId) ?? byKind[0]
  const counts = useMemo(() => {
    const m = new Map<ArtifactKind, number>()
    for (const a of artifacts.data ?? []) m.set(a.kind, (m.get(a.kind) ?? 0) + 1)
    return m
  }, [artifacts.data])

  const totalMs = view?.reduce((a, s) => a + (s.status === 'pending' || s.status === 'running' ? 0 : s.durationMs), 0) ?? 0
  const deployStage = view?.find((s) => s.id === 'deployment')

  return (
    <div>
      <PageHeader
        eyebrow="Pillar 3 · Requirements-to-deployment compiler"
        title="Compiler"
        description="Each stage turns the previous stage's output into the next representation, with its warnings and errors kept visible. Deployment is a dry-run plan in demo mode and is blocked until connectors are verified and changes are approved."
        actions={
          <>
            <DemoBadge label="Simulated" />
            <Button variant="primary" icon={running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />} onClick={rerun} disabled={running || !run.data}>
              {running ? 'Compiling…' : 'Re-run compilation'}
            </Button>
          </>
        }
      />

      <Async state={run} rows={6}>
        {() =>
          view && (
            <>
              <Card className="mb-4">
                <CardHeader
                  title="Pipeline run · dbir-vims@v4"
                  subtitle={`Simulated duration ${(totalMs / 1000).toFixed(2)} s · ${view.filter((s) => s.status === 'passed').length} passed · ${view.reduce((a, s) => a + s.warnings.length, 0)} warnings · ${view.reduce((a, s) => a + s.errors.length, 0)} errors`}
                />
                <ol className="flex gap-1 overflow-x-auto p-3" aria-label="Compiler stages">
                  {view.map((s, i) => (
                    <li key={s.id} className="flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => setSelected(s.id)}
                        aria-pressed={selected === s.id}
                        className={cn('flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors', selected === s.id ? 'border-accent/60 bg-accent/[0.08]' : 'border-transparent hover:bg-white/[0.03]')}
                      >
                        <StageIcon status={s.status} />
                        <span>
                          <span className="block text-[12.5px] font-medium whitespace-nowrap text-ink">{s.name}</span>
                          <span className="block text-[11px] text-muted capitalize">{s.status}</span>
                        </span>
                      </button>
                      {i < view.length - 1 && <ChevronRight size={14} className="mx-0.5 text-faint" />}
                    </li>
                  ))}
                </ol>
              </Card>

              {stage && (
                <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
                  <Card>
                    <CardHeader
                      title={stage.name}
                      subtitle={stage.status === 'pending' || stage.status === 'running' ? 'Waiting for earlier stages' : `Simulated stage time ${stage.durationMs} ms`}
                      actions={<Badge tone={tone(stage.status)}>{stage.status}</Badge>}
                    />
                    <div className="p-4">
                      <KeyValue
                        items={[
                          { k: 'Input', v: stage.input },
                          { k: 'Output', v: stage.output },
                        ]}
                      />
                    </div>
                  </Card>
                  <Card>
                    <CardHeader title="Diagnostics" subtitle={`${stage.warnings.length} warnings · ${stage.errors.length} errors`} />
                    <div className="space-y-2 p-4">
                      {stage.warnings.length === 0 && stage.errors.length === 0 && <p className="text-[12.5px] text-muted">No warnings or errors for this stage.</p>}
                      {stage.errors.map((e) => (
                        <div key={e} className="flex gap-2 rounded-md border border-danger/30 bg-danger/[0.06] px-3 py-2 text-[12.5px] text-ink">
                          <XCircle size={14} className="mt-0.5 shrink-0 text-danger" />
                          {e}
                        </div>
                      ))}
                      {stage.warnings.map((w) => (
                        <div key={w} className="flex gap-2 rounded-md border border-warning/30 bg-warning/[0.06] px-3 py-2 text-[12.5px] text-ink">
                          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-warning" />
                          {w}
                        </div>
                      ))}
                      {stage.id === 'deployment' && (
                        <div className="pt-2">
                          <Button variant="danger" size="sm" icon={<Rocket size={13} />} onClick={() => setConfirmDeploy(true)} disabled={running}>
                            Request deployment…
                          </Button>
                          {deployNote && <p className="mt-2 text-[12px] text-muted">{deployNote}</p>}
                        </div>
                      )}
                    </div>
                  </Card>
                </div>
              )}
            </>
          )
        }
      </Async>

      <Card>
        <CardHeader title="Artifact explorer" subtitle="Generated from the validated architecture. Not executed against any database." actions={<DemoBadge />} />
        <Tabs<ArtifactKind>
          value={kind}
          onChange={(k) => {
            setKind(k)
            setArtifactId(undefined)
          }}
          tabs={KIND_TABS.map((t) => ({ ...t, count: counts.get(t.id) ?? 0 }))}
        />
        <Async state={artifacts} rows={8}>
          {() =>
            byKind.length === 0 ? (
              <EmptyState title="No artifacts of this kind" />
            ) : (
              <div className="grid grid-cols-1 gap-0 md:grid-cols-[260px_1fr]">
                <ul className="border-b border-line-soft p-2 md:border-r md:border-b-0">
                  {byKind.map((a) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => setArtifactId(a.id)}
                        className={cn('flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left', artifact?.id === a.id ? 'bg-accent/[0.1]' : 'hover:bg-white/[0.03]')}
                      >
                        <FileCode2 size={14} className={cn('mt-0.5 shrink-0', artifact?.id === a.id ? 'text-accent' : 'text-faint')} />
                        <span className="min-w-0">
                          <span className="block truncate font-mono text-[11.5px] text-ink">{a.path.split('/').pop()}</span>
                          <span className="block truncate text-[11px] text-muted">{a.target}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {artifact && (
                  <div className="min-w-0 p-4">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] text-muted">{artifact.path}</span>
                      <Badge tone="accent2">{artifact.target}</Badge>
                    </div>
                    <CodeBlock code={artifact.content} language={artifact.language} />
                  </div>
                )}
              </div>
            )
          }
        </Async>
      </Card>

      <ConfirmDialog
        open={confirmDeploy}
        title="Request deployment of dbir-vims@v4?"
        confirmLabel="Run pre-deployment checks"
        description={
          <>
            This would apply DDL and infrastructure changes to {deployStage ? 'the target engines' : 'targets'}. In demo mode ADA only runs simulated pre-checks; nothing is deployed and no database is contacted.
          </>
        }
        onCancel={() => setConfirmDeploy(false)}
        onConfirm={() => {
          setConfirmDeploy(false)
          setSelected('deployment')
          setDeployNote('Simulated pre-check result: blocked. Connector "analytics-clickhouse" is unverified and change-board approval is missing. Nothing was deployed.')
        }}
      >
        <div className="mt-3 flex items-center gap-2 text-[12px] text-muted">
          <StatusDot tone="danger" /> 2 blocking errors on the Deployment stage
        </div>
      </ConfirmDialog>
    </div>
  )
}
