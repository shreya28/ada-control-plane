import { useEffect, useId, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, FlaskConical, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { isDemo } from '@/services'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { Tooltip } from '@/components/ui/primitives'
import { NAV_GROUPS, NAV_ITEMS } from './nav'
import { CommandPalette } from './CommandPalette'

function Logo({ compact }: { compact?: boolean }) {
  const gid = `ada-g-${useId().replace(/:/g, '')}`
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="ADA home">
      <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8B7CFF" />
            <stop offset="1" stopColor="#36CFC9" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill="#151C2B" stroke="#273248" />
        <path d="M16 6 25 26h-4.2l-1.9-4.5h-5.8L11.2 26H7Zm0 7.2-1.8 4.6h3.6Z" fill={`url(#${gid})`} />
      </svg>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-[14px] font-semibold tracking-tight text-ink">ADA</span>
          <span className="block text-[10.5px] text-muted">Autonomous Database Architect</span>
        </span>
      )}
    </Link>
  )
}

function SidebarNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label="Primary" className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
      {NAV_GROUPS.map((g) => (
        <div key={g.title}>
          {!collapsed && <div className="label mb-1.5 px-2.5 text-[10px] text-faint">{g.title}</div>}
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const Icon = item.icon
              const link = (
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13px] transition-colors',
                      collapsed && 'justify-center px-0',
                      isActive ? 'bg-accent/[0.11] text-ink' : 'text-muted hover:bg-white/[0.035] hover:text-ink',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span aria-hidden className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-full bg-accent" />}
                      <Icon size={16} className={isActive ? 'text-accent' : 'text-faint group-hover:text-muted'} />
                      {collapsed ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
                    </>
                  )}
                </NavLink>
              )
              return (
                <li key={item.path}>
                  {collapsed ? (
                    <Tooltip content={item.label} side="bottom">
                      <div className="w-full">{link}</div>
                    </Tooltip>
                  ) : (
                    link
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function DemoNotice({ collapsed }: { collapsed: boolean }) {
  if (!isDemo) return null
  if (collapsed)
    return (
      <div className="flex justify-center p-3">
        <Tooltip content="Demo mode: all data is simulated" side="top">
          <FlaskConical size={16} className="text-warning" />
        </Tooltip>
      </div>
    )
  return (
    <div className="m-3 rounded-lg border border-warning/25 bg-warning/[0.06] p-3">
      <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-warning">
        <FlaskConical size={13} /> Demo mode
      </div>
      <p className="mt-1 text-[11.5px] leading-snug text-muted">All data, metrics, connections and deployments are simulated. Sample scenario: Vehicle Inspection Management System.</p>
    </div>
  )
}

export function AppShell() {
  const location = useLocation()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    document.querySelector('main')?.scrollTo({ top: 0 })
  }, [location.pathname])

  const current = NAV_ITEMS.find((n) => (n.path === '/' ? location.pathname === '/' : location.pathname.startsWith(n.path)))
  const group = current ? NAV_GROUPS.find((g) => g.items.includes(current))?.title : undefined
  const sideCollapsed = isDesktop && collapsed

  return (
    <div className="flex h-full bg-bg">
      {/* Desktop sidebar */}
      <aside className={cn('hidden shrink-0 flex-col border-r border-line-soft bg-bg2/60 transition-[width] duration-200 lg:flex', sideCollapsed ? 'w-[60px]' : 'w-[248px]')}>
        <div className={cn('flex h-14 items-center border-b border-line-soft', sideCollapsed ? 'justify-center' : 'px-4')}>
          <Logo compact={sideCollapsed} />
        </div>
        <SidebarNav collapsed={sideCollapsed} />
        <DemoNotice collapsed={sideCollapsed} />
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex h-10 items-center justify-center gap-2 border-t border-line-soft text-xs text-muted hover:text-ink"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          {!collapsed && 'Collapse'}
        </button>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && !isDesktop && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} aria-hidden />
            <motion.aside
              className="absolute inset-y-0 left-0 flex w-[272px] flex-col border-r border-line bg-bg2"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'tween', duration: 0.2 }}
              aria-label="Navigation"
            >
              <div className="flex h-14 items-center justify-between border-b border-line-soft px-4">
                <Logo />
                <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation" className="rounded-md p-1.5 text-muted hover:text-ink">
                  <X size={18} />
                </button>
              </div>
              <SidebarNav collapsed={false} onNavigate={() => setMobileOpen(false)} />
              <DemoNotice collapsed={false} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line-soft bg-bg/80 px-4 backdrop-blur sm:px-6">
          <button type="button" onClick={() => setMobileOpen(true)} className="-ml-1 rounded-md p-1.5 text-muted hover:text-ink lg:hidden" aria-label="Open navigation">
            <Menu size={18} />
          </button>
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <Link to="/" className="hidden text-muted hover:text-ink sm:inline">
              ADA
            </Link>
            {group && (
              <>
                <ChevronRight size={13} className="hidden text-faint sm:inline" />
                <span className="hidden text-muted sm:inline">{group}</span>
              </>
            )}
            <ChevronRight size={13} className="hidden text-faint sm:inline" />
            <span className="truncate font-medium text-ink" aria-current="page">
              {current?.label ?? 'Not found'}
            </span>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-md border border-line bg-panel px-2 py-1 text-[11.5px] text-muted md:inline-flex">
              <span className="size-1.5 rounded-full bg-accent2" aria-hidden />
              VIMS · DBIR v4
            </span>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex h-8 items-center gap-2 rounded-md border border-line bg-panel px-2.5 text-[12.5px] text-muted hover:border-[#3a4763] hover:text-ink"
              aria-label="Search (Ctrl+K)"
            >
              <Search size={14} />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden rounded border border-line px-1 font-mono text-[10px] sm:inline">Ctrl K</kbd>
            </button>
          </div>
        </header>
        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </div>
        </main>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
