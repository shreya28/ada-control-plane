import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { LoadingBlock } from '@/components/ui/primitives'

const Overview = lazy(() => import('@/pages/Overview'))
const Architect = lazy(() => import('@/pages/Architect'))
const DbirWorkspace = lazy(() => import('@/pages/DbirWorkspace'))
const Placement = lazy(() => import('@/pages/Placement'))
const Compiler = lazy(() => import('@/pages/Compiler'))
const Binding = lazy(() => import('@/pages/Binding'))
const Optimization = lazy(() => import('@/pages/Optimization'))
const Connectors = lazy(() => import('@/pages/Connectors'))
const Governance = lazy(() => import('@/pages/Governance'))
const Observability = lazy(() => import('@/pages/Observability'))
const History = lazy(() => import('@/pages/History'))
const NotFound = lazy(() => import('@/pages/NotFound'))

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          {(
            [
              ['/', Overview],
              ['/architect', Architect],
              ['/dbir', DbirWorkspace],
              ['/placement', Placement],
              ['/compiler', Compiler],
              ['/binding', Binding],
              ['/optimization', Optimization],
              ['/connectors', Connectors],
              ['/governance', Governance],
              ['/observability', Observability],
              ['/history', History],
              ['*', NotFound],
            ] as const
          ).map(([path, Page]) => (
            <Route
              key={path}
              path={path}
              element={
                <Suspense fallback={<LoadingBlock rows={6} label="Loading page" />}>
                  <Page />
                </Suspense>
              }
            />
          ))}
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
