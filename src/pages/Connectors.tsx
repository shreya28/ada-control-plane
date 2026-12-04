import { useState } from 'react'
import { KeyRound, Loader2, Plug, PlugZap, Search } from 'lucide-react'
import { ada, type ConnectorCheck } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { Async, Badge, Button, Card, CardHeader, DemoBadge, EmptyState, KeyValue, PageHeader, type Tone } from '@/components/ui/primitives'
import { EngineChip } from '@/components/ui/EngineChip'
import { cn, formatTime } from '@/lib/utils'
import type { Connector } from '@/types/domain'

const statusTone = (s: Connector['status']): Tone => (s === 'simulated' ? 'warning' : s === 'unverified' ? 'danger' : 'neutral')
const statusLabel = (s: Connector['status']) => (s === 'simulated' ? 'Simulated' : s === 'unverified' ? 'Unverified' : 'Not configured')

export default function Connectors() {
  const connectors = useAsync(() => ada.getConnectors())
  const engines = useAsync(() => ada.getEngines())
  const [selected, setSelected] = useState('core-postgresql')
  const [filter, setFilter] = useState('')
  const [checking, setChecking] = useState<string | undefined>()
  const [checks, setChecks] = useState<Record<string, ConnectorCheck>>({})

  const runCheck = async (id: string) => {
    setChecking(id)
    try {
      const r = await ada.checkConnector(id)
      setChecks((c) => ({ ...c, [id]: r }))
    } finally {
      setChecking(undefined)
    }
  }

  const name = (id: string) => engines.data?.find((e) => e.id === id)?.name ?? id

  return (
    <div>
      <PageHeader
        eyebrow="Operate"
        title="Connectors"
        description="Connections from ADA to target engines. Credentials are never stored in ADA or shown here: each connector holds only a reference that is resolved from the secret store at run time."
        actions={<DemoBadge label="Simulated" />}
      />
      <Async state={connectors} rows={8}>
        {(list) => {
          const q = filter.toLowerCase()
          const shown = list.filter((c) => !q || c.name.includes(q) || c.engineId.includes(q) || c.environment.includes(q))
          const cur = list.find((c) => c.id === selected)
          const check = cur ? checks[cur.id] : undefined
          return (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <Card>
                <CardHeader
                  title="Registered connectors"
                  subtitle={`${list.length} connectors · ${list.filter((c) => c.status === 'simulated').length} simulated · none connected to a real system`}
                  actions={
                    <div className="relative">
                      <Search size={13} className="absolute top-1/2 left-2 -translate-y-1/2 text-faint" />
                      <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter" aria-label="Filter connectors" className="h-7 w-36 rounded-md border border-line bg-bg2 pr-2 pl-7 text-[12px] text-ink outline-none focus:border-accent/60" />
                    </div>
                  }
                />
                {shown.length === 0 ? (
                  <EmptyState title="No connectors match" description="Clear the filter to see all connectors." action={<Button size="sm" onClick={() => setFilter('')}>Clear filter</Button>} />
                ) : (
                  <ul className="divide-y divide-line-soft">
                    {shown.map((c) => (
                      <li key={c.id}>
                        <button type="button" onClick={() => setSelected(c.id)} className={cn('flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left', selected === c.id ? 'bg-accent/[0.07]' : 'hover:bg-white/[0.02]')}>
                          <Plug size={15} className="text-faint" />
                          <span className="min-w-0 flex-1">
                            <span className="block font-mono text-[12.5px] text-ink">{c.id}</span>
                            <span className="block text-[11.5px] text-muted">
                              {c.environment} · {c.capabilities.join(', ')}
                            </span>
                          </span>
                          <EngineChip id={c.engineId} name={name(c.engineId)} />
                          <Badge tone={statusTone(c.status)}>{statusLabel(c.status)}</Badge>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              {cur && (
                <Card>
                  <CardHeader title={<span className="font-mono">{cur.id}</span>} subtitle={`${name(cur.engineId)} · ${cur.environment}`} actions={<Badge tone={statusTone(cur.status)}>{statusLabel(cur.status)}</Badge>} />
                  <div className="space-y-5 p-4">
                    <KeyValue
                      items={[
                        { k: 'Name', v: cur.name },
                        { k: 'Host', v: <span className="font-mono text-[12px]">{cur.host}</span> },
                        { k: 'Username', v: <span className="font-mono text-[12px] text-muted">••••••••</span> },
                        { k: 'Password', v: <span className="font-mono text-[12px] text-muted">••••••••••••</span> },
                        {
                          k: 'Secret reference',
                          v: (
                            <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-accent2">
                              <KeyRound size={12} /> {cur.secretRef}
                            </span>
                          ),
                        },
                        { k: 'Capabilities', v: cur.capabilities.join(', ') },
                        { k: 'Last check', v: cur.lastCheck ? `${formatTime(cur.lastCheck)} (simulated)` : 'Never' },
                      ]}
                    />
                    <p className="rounded-md border border-line-soft bg-bg2 px-3 py-2 text-[11.5px] leading-snug text-muted">
                      Values are masked placeholders. ADA reads credentials from environment variables or a secret manager at run time; they are never entered in, stored by, or displayed in this UI.
                    </p>
                    <div>
                      <Button icon={checking === cur.id ? <Loader2 size={13} className="animate-spin" /> : <PlugZap size={13} />} onClick={() => void runCheck(cur.id)} disabled={checking === cur.id}>
                        {checking === cur.id ? 'Checking…' : 'Run connection check'}
                      </Button>
                      {check && (
                        <div className="mt-3 rounded-md border border-warning/30 bg-warning/[0.06] px-3 py-2 text-[12px]" role="status">
                          <div className="flex items-center gap-2">
                            <DemoBadge label="Simulated" />
                            <span className="text-faint">{formatTime(check.at)}</span>
                          </div>
                          <p className="mt-1.5 text-ink">{check.message}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )
        }}
      </Async>
    </div>
  )
}
