import type { AdaService, ConnectorCheck } from '../contracts'
import type { AuditEvent, LoopStage, Recommendation, ResolutionResult, ResolutionStep } from '@/types/domain'
import { ENGINES } from './engines'
import { DBIR, SCENARIO_REQUIREMENTS } from './scenario'
import { decidePlacement } from './placementModel'
import { extract } from './extraction'
import { ARTIFACTS } from './artifacts'
import {
  ALERTS,
  ARCHITECTURE_HISTORY,
  BINDINGS,
  COMPILER_STAGES,
  CONNECTORS,
  ENGINE_HEALTH,
  INITIAL_AUDIT,
  METRICS,
  OPTIMIZATION_HISTORY,
  POLICIES,
  PRINCIPALS,
  RECOMMENDATIONS,
  TRACE,
} from './fixtures'

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const clone = <T,>(v: T): T => structuredClone(v)

/** Simulated network latency so loading states are exercised. */
async function respond<T>(value: T, ms = 220): Promise<T> {
  await delay(ms)
  return clone(value)
}

export function createDemoService(): AdaService {
  // Session-local mutable state. Resets on reload.
  const audit: AuditEvent[] = clone(INITIAL_AUDIT)
  const recommendations: Recommendation[] = clone(RECOMMENDATIONS)
  let auditSeq = 1007

  const placements = () => DBIR.entities.map((e) => decidePlacement(e))

  return {
    mode: 'demo',

    async getOverview() {
      const p = placements()
      return respond({
        entities: DBIR.entities.length,
        relationships: DBIR.relationships.length,
        engines: ENGINES.length,
        enginesInUse: new Set(p.map((x) => x.engineId)).size,
        artifacts: ARTIFACTS.length,
        bindings: BINDINGS.length,
        openRecommendations: recommendations.filter((r) => r.stage !== 'Verify' && r.stage !== 'Rollback').length,
        policyFindings: POLICIES.filter((x) => x.status !== 'passing').length,
      })
    },
    getDbir: () => respond(DBIR),
    getEngines: () => respond(ENGINES),
    getPlacements: () => respond(placements(), 300),
    getScenarioRequirements: () => respond(SCENARIO_REQUIREMENTS, 80),
    extractRequirements: (text) => respond(extract(text), 400),

    getCompilerRun: () => respond(COMPILER_STAGES),
    getArtifacts: () => respond(ARTIFACTS),

    getBindings: () => respond(BINDINGS),
    getPrincipals: () => respond(PRINCIPALS),
    async resolveBinding({ logical, principalId, operatorId }) {
      const steps: ResolutionStep[] = []
      const deny = (reason: string): ResolutionResult => ({ logical, principalId, outcome: 'denied', reason, steps, at: new Date().toISOString() })
      const finish = (r: ResolutionResult) => {
        audit.unshift({
          id: `a-${auditSeq++}`,
          at: r.at,
          actor: principalId || 'unknown',
          action: 'resolve',
          target: logical || '(empty)',
          outcome: r.outcome === 'resolved' ? 'allow' : 'deny',
          detail: r.outcome === 'resolved' ? `Resolved to ${r.physical}` : r.reason,
        })
        return respond(r, 260)
      }

      const name = logical.trim()
      const binding = BINDINGS.find((b) => b.logical === name)
      steps.push({ check: 'Binding registered', passed: Boolean(binding), detail: binding ? `${binding.logical}@v${binding.version}` : `No binding named "${name || '(empty)'}"` })
      if (!binding) return finish(deny('No binding registered for this logical name. Fail closed: no physical target returned.'))

      const approved = binding.status === 'approved'
      steps.push({ check: 'Binding approved', passed: approved, detail: `Status: ${binding.status}` })
      if (!approved) return finish(deny(`Binding is ${binding.status}. Only approved bindings resolve. Fail closed.`))

      const principal = PRINCIPALS.find((p) => p.id === principalId)
      steps.push({ check: 'Principal authenticated', passed: Boolean(principal), detail: principal ? `${principal.id} (${principal.role})` : 'Unknown principal' })
      if (!principal) return finish(deny('Unknown principal. Fail closed.'))

      const roleOk = binding.allowedRoles.includes(principal.role)
      steps.push({ check: 'Role authorised', passed: roleOk, detail: roleOk ? `${principal.role} is allowed` : `${principal.role} not in [${binding.allowedRoles.join(', ')}]` })
      if (!roleOk) return finish(deny('Principal role is not authorised for this binding.'))

      if (binding.scope === 'operator') {
        const target = operatorId || principal.operatorId
        const scoped = principal.role !== 'operator-app' || (Boolean(target) && target === principal.operatorId)
        steps.push({
          check: 'Operator scope',
          passed: scoped,
          detail: principal.role === 'operator-app' ? `Requested ${target ?? 'none'}, principal belongs to ${principal.operatorId}` : 'Non-operator role: row-level policy applies downstream',
        })
        if (!scoped) return finish(deny('Requested operator scope does not match the principal. Cross-operator access denied.'))
      } else {
        steps.push({ check: 'Operator scope', passed: true, detail: 'Platform-scoped binding' })
      }

      return finish({ logical, principalId, outcome: 'resolved', physical: binding.physical, reason: `Resolved via approved binding v${binding.version}`, steps, at: new Date().toISOString() })
    },
    getAuditEvents: () => respond(audit, 120),

    getRecommendations: () => respond(recommendations),
    async setRecommendationStage(id: string, stage: LoopStage) {
      const rec = recommendations.find((r) => r.id === id)
      if (!rec) throw new Error(`Recommendation ${id} not found`)
      rec.stage = stage
      audit.unshift({ id: `a-${auditSeq++}`, at: new Date().toISOString(), actor: 'demo-user', action: `optimization:${stage.toLowerCase()}`, target: id, outcome: 'info', detail: `${rec.title} → ${stage} (simulated)` })
      return respond(rec, 350)
    },
    getMetrics: () => respond(METRICS),
    getOptimizationHistory: () => respond(OPTIMIZATION_HISTORY),

    getConnectors: () => respond(CONNECTORS),
    async checkConnector(id: string): Promise<ConnectorCheck> {
      const c = CONNECTORS.find((x) => x.id === id)
      const at = new Date().toISOString()
      if (!c) return respond({ connectorId: id, simulated: true, ok: false, message: 'Unknown connector', at })
      const message =
        c.status === 'not-configured'
          ? 'Not configured: no secret reference resolved. No network call was made.'
          : c.status === 'unverified'
            ? 'Simulated check: connector not verified. Real connectivity has not been tested.'
            : 'Simulated check only. No network call was made; this does not confirm the database is reachable.'
      return respond({ connectorId: id, simulated: true, ok: false, message, at }, 700)
    },
    getPolicies: () => respond(POLICIES),
    getEngineHealth: () => respond(ENGINE_HEALTH),
    getAlerts: () => respond(ALERTS),
    getTrace: () => respond(TRACE),
    getArchitectureHistory: () => respond(ARCHITECTURE_HISTORY),
  }
}
