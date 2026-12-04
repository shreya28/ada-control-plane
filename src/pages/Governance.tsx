import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, ShieldAlert, ShieldCheck, TriangleAlert } from 'lucide-react'
import { ada } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { Async, Badge, Card, CardHeader, DemoBadge, EmptyState, PageHeader, Stat, type Tone } from '@/components/ui/primitives'
import { cn } from '@/lib/utils'
import type { Classification, Policy } from '@/types/domain'

const statusTone = (s: Policy['status']): Tone => (s === 'passing' ? 'success' : s === 'warning' ? 'warning' : 'danger')
const CATEGORIES = ['All', 'Classification', 'Residency', 'Retention', 'Access', 'Audit', 'Change control'] as const
const CLASSES: Classification[] = ['public', 'internal', 'confidential', 'personal']

export default function Governance() {
  const policies = useAsync(() => ada.getPolicies())
  const dbir = useAsync(() => ada.getDbir())
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('All')

  const matrix = useMemo(
    () =>
      (dbir.data?.entities ?? []).map((e) => ({
        entity: e,
        counts: CLASSES.map((c) => e.attributes.filter((a) => a.classification === c).length),
      })),
    [dbir.data],
  )

  return (
    <div>
      <PageHeader
        eyebrow="Operate"
        title="Governance"
        description="Policies are evaluated at placement, compile, binding and optimisation time. Hard policies block; advisory ones warn. Policy templates are a starting point and need review by your legal and compliance owners."
        actions={<DemoBadge label="Demo data" />}
      />
      <Async state={policies} rows={6}>
        {(list) => {
          const shown = cat === 'All' ? list : list.filter((p) => p.category === cat)
          return (
            <>
              <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat label="Policies" value={list.length} hint={`${list.filter((p) => p.enforcement === 'hard').length} hard · ${list.filter((p) => p.enforcement === 'advisory').length} advisory`} />
                <Stat label="Passing" value={list.filter((p) => p.status === 'passing').length} accent="success" />
                <Stat label="Warnings" value={list.filter((p) => p.status === 'warning').length} accent="warning" />
                <Stat label="Violations" value={list.filter((p) => p.status === 'violation').length} accent="accent2" />
              </div>
              <Card>
                <CardHeader
                  title="Policies"
                  actions={
                    <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by category">
                      {CATEGORIES.map((c) => (
                        <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={cn('rounded-md border px-2 py-0.5 text-[11.5px]', cat === c ? 'border-accent/50 bg-accent/10 text-ink' : 'border-line-soft text-muted hover:text-ink')}>
                          {c}
                        </button>
                      ))}
                    </div>
                  }
                />
                {shown.length === 0 ? (
                  <EmptyState title={`No ${cat.toLowerCase()} policies`} />
                ) : (
                  <ul className="divide-y divide-line-soft">
                    {shown.map((p) => (
                      <li key={p.id} className="grid grid-cols-1 gap-3 px-4 py-3.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                        <div className="flex gap-3">
                          {p.status === 'passing' ? <ShieldCheck size={17} className="mt-0.5 shrink-0 text-success" /> : p.status === 'warning' ? <TriangleAlert size={17} className="mt-0.5 shrink-0 text-warning" /> : <ShieldAlert size={17} className="mt-0.5 shrink-0 text-danger" />}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] text-muted">{p.id}</span>
                              <span className="text-[13px] font-medium text-ink">{p.name}</span>
                              <Badge tone={p.enforcement === 'hard' ? 'accent' : 'neutral'}>{p.enforcement}</Badge>
                              <Badge>{p.category}</Badge>
                            </div>
                            <p className="mt-1 text-[12px] leading-relaxed text-muted">{p.description}</p>
                            <p className="mt-1 text-[11px] text-faint">Applies to: {p.appliesTo.join(', ')}</p>
                          </div>
                        </div>
                        <div className="rounded-md border border-line-soft bg-bg2 px-3 py-2 text-[12px]">
                          <div className="mb-1 flex items-center gap-2">
                            <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                            <span className="text-faint">latest evaluation</span>
                          </div>
                          <p className="text-ink">{p.finding}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </>
          )
        }}
      </Async>

      <Card className="mt-4">
        <CardHeader title="Classification matrix" subtitle="Attributes per classification level, per entity" />
        <Async state={dbir} rows={8}>
          {() => (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[12px]">
                <thead className="text-muted">
                  <tr className="border-b border-line-soft">
                    <th className="px-4 py-2 font-medium">Entity</th>
                    <th className="px-2 py-2 font-medium">Residency</th>
                    {CLASSES.map((c) => (
                      <th key={c} className="px-2 py-2 text-center font-medium capitalize">
                        {c}
                      </th>
                    ))}
                    <th className="px-2 py-2 font-medium">Entity class</th>
                  </tr>
                </thead>
                <tbody>
                  {matrix.map(({ entity, counts }) => (
                    <tr key={entity.id} className="border-b border-line-soft/60">
                      <td className="px-4 py-1.5">
                        <Link to={`/dbir?entity=${entity.id}`} className="text-ink hover:text-accent">
                          {entity.name}
                        </Link>
                      </td>
                      <td className="px-2 py-1.5 text-muted">{entity.residency}</td>
                      {counts.map((n, i) => (
                        <td key={i} className="px-2 py-1.5 text-center">
                          {n > 0 ? (
                            <span
                              className={cn(
                                'inline-grid min-w-6 place-items-center rounded px-1 font-mono tabular-nums',
                                i === 3 ? 'bg-[#e86b9a]/15 text-[#e86b9a]' : i === 2 ? 'bg-warning/15 text-warning' : 'bg-white/[0.05] text-muted',
                              )}
                            >
                              {n}
                            </span>
                          ) : (
                            <span className="text-faint">·</span>
                          )}
                        </td>
                      ))}
                      <td className="px-2 py-1.5">
                        <Badge tone={entity.classification === 'personal' ? 'danger' : entity.classification === 'confidential' ? 'warning' : 'neutral'}>{entity.classification}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="flex items-center gap-1.5 px-4 py-3 text-[11.5px] text-muted">
                <CheckCircle2 size={12} className="text-success" /> Sample data only. No real personal data is used anywhere in this demo.
              </p>
            </div>
          )}
        </Async>
      </Card>
    </div>
  )
}
