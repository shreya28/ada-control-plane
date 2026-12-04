import {
  Activity,
  Boxes,
  Gauge,
  History,
  LayoutDashboard,
  Link2,
  Network,
  Plug,
  ShieldCheck,
  Sparkles,
  Workflow,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  path: string
  label: string
  short: string
  icon: LucideIcon
  description: string
}

export const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Engineer',
    items: [
      { path: '/', label: 'Overview', short: 'Overview', icon: LayoutDashboard, description: 'Pipeline and scenario status' },
      { path: '/architect', label: 'AI Database Architect', short: 'Architect', icon: Sparkles, description: 'Requirements to data model' },
      { path: '/dbir', label: 'DBIR Workspace', short: 'DBIR', icon: Network, description: 'Database intermediate representation' },
      { path: '/placement', label: 'Placement Engine', short: 'Placement', icon: Boxes, description: 'Multi-database placement' },
      { path: '/compiler', label: 'Compiler', short: 'Compiler', icon: Workflow, description: 'Requirements-to-deployment pipeline' },
      { path: '/binding', label: 'Dynamic Binding', short: 'Binding', icon: Link2, description: 'Verified logical→physical binding' },
      { path: '/optimization', label: 'Optimization', short: 'Optimization', icon: Gauge, description: 'Closed-loop optimisation' },
    ],
  },
  {
    title: 'Operate',
    items: [
      { path: '/connectors', label: 'Connectors', short: 'Connectors', icon: Plug, description: 'Engine connections' },
      { path: '/governance', label: 'Governance', short: 'Governance', icon: ShieldCheck, description: 'Policies and constraints' },
      { path: '/observability', label: 'Observability', short: 'Observability', icon: Activity, description: 'Health, alerts, traces' },
      { path: '/history', label: 'Architecture History', short: 'History', icon: History, description: 'Versions and lineage' },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items)
