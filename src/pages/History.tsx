import { useState } from 'react'
import { Minus, Pencil, Plus, RotateCcw } from 'lucide-react'
import { ada } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { Async, Badge, Button, Card, CardHeader, DemoBadge, PageHeader } from '@/components/ui/primitives'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EngineChip } from '@/components/ui/EngineChip'
import { cn, formatDate } from '@/lib/utils'

export default function History() {
  const versions = useAsync(() => ada.getArchitectureHistory())
  const engines = useAsync(() => ada.getEngines())
  const dbir = useAsync(() => ada.getDbir())
  const [selected, setSelected] = useState('v4')
  const [restore, setRestore] = useState(false)
  const [note, setNote] = useState<string | undefined>()

  const name = (id: string) => engines.data?.find((e) => e.id === id)?.name ?? id
  const entityName = (id: string) => dbir.data?.entities.find((e) => e.id === id)?.name ?? id

  return (
    <div>
      <PageHeader
        eyebrow="Operate"
        title="Architecture history"
        description="Every compiled architecture is versioned with what changed, why, and who approved it. Each entity and artifact traces back to the requirements that produced it."
        actions={<DemoBadge />}
      />
      <Async state={versions} rows={6}>
        {(list) => {
          const v = list.find((x) => x.id === selected) ?? list[0]
          if (!v) return null
          return (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
              <Card>
                <CardHeader title="Versions" subtitle="dbir-vims" />
                <ol className="relative p-4">
                  {list.map((x, i) => (
                    <li key={x.id} className="relative pb-4 pl-6 last:pb-0">
                      {i < list.length - 1 && <span aria-hidden className="absolute top-3 bottom-0 left-[5px] w-px bg-line" />}
                      <span aria-hidden className={cn('absolute top-1.5 left-0 size-[11px] rounded-full border-2', x.status === 'current' ? 'border-accent bg-accent/30' : 'border-line bg-bg')} />
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(x.id)
                          setNote(undefined)
                        }}
                        className={cn('w-full rounded-md px-2.5 py-1.5 text-left', selected === x.id ? 'bg-accent/[0.09]' : 'hover:bg-white/[0.03]')}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[12.5px] text-ink">{x.version}</span>
                          {x.status === 'current' && <Badge tone="accent">current</Badge>}
                          <span className="ml-auto text-[11px] text-faint">{formatDate(x.at)}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] text-muted">{x.summary}</p>
                      </button>
                    </li>
                  ))}
                </ol>
              </Card>
              <div className="space-y-4">
                <Card>
                  <CardHeader
                    title={`Version ${v.version}`}
                    subtitle={`${formatDate(v.at)} · ${v.author}`}
                    actions={
                      v.status !== 'current' && (
                        <Button size="sm" variant="danger" icon={<RotateCcw size={13} />} onClick={() => setRestore(true)}>
                          Restore {v.version}…
                        </Button>
                      )
                    }
                  />
                  <div className="p-4">
                    <p className="text-[13px] text-ink">{v.summary}</p>
                    <ul className="mt-4 space-y-2">
                      {v.changes.map((c) => (
                        <li key={c.text} className="flex items-start gap-2.5 text-[12.5px]">
                          <span
                            className={cn(
                              'mt-0.5 grid size-5 shrink-0 place-items-center rounded',
                              c.kind === 'added' ? 'bg-success/15 text-success' : c.kind === 'removed' ? 'bg-danger/15 text-danger' : 'bg-warning/15 text-warning',
                            )}
                            aria-label={c.kind}
                          >
                            {c.kind === 'added' ? <Plus size={12} /> : c.kind === 'removed' ? <Minus size={12} /> : <Pencil size={11} />}
                          </span>
                          <span className="text-ink">{c.text}</span>
                        </li>
                      ))}
                    </ul>
                    {note && <p className="mt-4 rounded-md border border-line-soft bg-bg2 px-3 py-2 text-[12px] text-muted">{note}</p>}
                  </div>
                </Card>
                {Object.keys(v.placements).length > 0 && (
                  <Card>
                    <CardHeader title="Placements recorded in this version" />
                    <ul className="divide-y divide-line-soft">
                      {Object.entries(v.placements).map(([ent, eng]) => (
                        <li key={ent} className="flex items-center justify-between gap-3 px-4 py-2 text-[12.5px]">
                          <span className="text-ink">{entityName(ent)}</span>
                          <EngineChip id={eng} name={name(eng)} />
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
                <Card>
                  <CardHeader title="Lineage" subtitle="Requirements → entities → artifacts" />
                  <Async state={dbir} rows={4}>
                    {(d) => (
                      <ul className="grid gap-x-6 p-4 md:grid-cols-2">
                        {d.entities.slice(0, 10).map((e) => (
                          <li key={e.id} className="border-b border-line-soft py-2 text-[12px] last:border-0">
                            <span className="font-medium text-ink">{e.name}</span>
                            <span className="block text-muted">{e.lineage.join(' · ')}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Async>
                </Card>
              </div>
            </div>
          )
        }}
      </Async>
      <ConfirmDialog
        open={restore}
        title={`Restore architecture ${selected}?`}
        confirmLabel="Create restore plan"
        description="Restoring would generate reverse migrations and re-point bindings to the earlier physical targets. In demo mode ADA only creates a simulated plan; nothing is changed."
        onCancel={() => setRestore(false)}
        onConfirm={() => {
          setRestore(false)
          setNote(`Simulated restore plan for ${selected} created: reverse migrations generated, binding changes queued for change-board approval. Current architecture unchanged.`)
        }}
      />
    </div>
  )
}
