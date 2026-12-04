import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { CornerDownLeft, Database, FileText, Search, Table2 } from 'lucide-react'
import { ada } from '@/services'
import { useAsync } from '@/hooks/useAsync'
import { cn } from '@/lib/utils'
import { NAV_ITEMS } from './nav'

interface Result {
  id: string
  label: string
  hint: string
  group: 'Pages' | 'Entities' | 'Engines'
  to: string
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const dbir = useAsync(() => ada.getDbir())
  const engines = useAsync(() => ada.getEngines())

  const all = useMemo<Result[]>(() => {
    const pages: Result[] = NAV_ITEMS.map((n) => ({ id: `p-${n.path}`, label: n.label, hint: n.description, group: 'Pages', to: n.path }))
    const ents: Result[] = (dbir.data?.entities ?? []).map((e) => ({ id: `e-${e.id}`, label: e.name, hint: `${e.domain} · DBIR entity`, group: 'Entities', to: `/dbir?entity=${e.id}` }))
    const engs: Result[] = (engines.data ?? []).map((e) => ({ id: `g-${e.id}`, label: e.name, hint: `${e.model} · placement catalogue`, group: 'Engines', to: `/placement?engine=${e.id}` }))
    return [...pages, ...ents, ...engs]
  }, [dbir.data, engines.data])

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    const r = s ? all.filter((x) => x.label.toLowerCase().includes(s) || x.hint.toLowerCase().includes(s)) : all.filter((x) => x.group === 'Pages')
    return r.slice(0, 14)
  }, [q, all])

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => {
      setQ('')
      setActive(0)
      inputRef.current?.focus()
    }, 10)
    return () => clearTimeout(t)
  }, [open])

  const go = (r: Result | undefined) => {
    if (!r) return
    navigate(r.to)
    onClose()
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') go(results[active])
  }

  const icon = (g: Result['group']) => (g === 'Pages' ? <FileText size={14} /> : g === 'Entities' ? <Table2 size={14} /> : <Database size={14} />)

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-start justify-center p-4 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            className="card relative w-full max-w-xl overflow-hidden shadow-2xl shadow-black/60"
            initial={{ y: -6, scale: 0.985 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: -6, scale: 0.985 }}
            onKeyDown={onKey}
          >
            <div className="flex items-center gap-2.5 border-b border-line-soft px-4">
              <Search size={16} className="text-muted" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setActive(0)
                }}
                placeholder="Search pages, entities, engines…"
                aria-label="Search query"
                className="h-12 w-full bg-transparent text-sm text-ink outline-none placeholder:text-faint"
              />
              <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted">Esc</kbd>
            </div>
            <ul role="listbox" className="max-h-[50vh] overflow-y-auto p-1.5">
              {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">No matches for “{q}”.</li>}
              {results.map((r, i) => (
                <li key={r.id} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(r)}
                    className={cn('flex w-full items-center gap-3 rounded-md px-3 py-2 text-left', i === active ? 'bg-accent/12 text-ink' : 'text-muted')}
                  >
                    <span className={i === active ? 'text-accent' : 'text-faint'}>{icon(r.group)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] text-ink">{r.label}</span>
                      <span className="block truncate text-[11.5px] text-muted">{r.hint}</span>
                    </span>
                    <span className="text-[10.5px] uppercase tracking-wide text-faint">{r.group}</span>
                    {i === active && <CornerDownLeft size={13} className="text-muted" />}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
