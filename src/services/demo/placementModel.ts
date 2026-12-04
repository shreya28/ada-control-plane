import type { ConstraintResult, Criterion, DbirEntity, Engine, EngineScore, PlacementDecision } from '@/types/domain'
import { ENGINES } from './engines'
import { CRITERIA } from '@/lib/criteria'

export { CRITERIA }

/**
 * Hard constraints. A failed constraint makes an engine ineligible regardless
 * of its weighted score. This is the governance-over-weights rule.
 */
export function evaluateConstraints(entity: DbirEntity, engine: Engine): ConstraintResult[] {
  const results: ConstraintResult[] = []
  if (entity.consistency === 'strong') {
    results.push({
      id: 'C1',
      rule: 'Strong consistency required',
      passed: engine.consistency === 'strong',
      detail: engine.consistency === 'strong' ? 'Engine provides strongly consistent reads and writes' : `Engine default is ${engine.consistency} consistency`,
    })
  }
  if (entity.requiresTransactions) {
    results.push({
      id: 'C2',
      rule: 'Multi-row ACID transactions',
      passed: engine.transactions,
      detail: engine.transactions ? 'Multi-row transactions supported' : 'No multi-row transactions',
    })
  }
  if (entity.classification === 'personal') {
    results.push({
      id: 'GOV-03',
      rule: 'Personal data only in approved engines',
      passed: engine.personalDataApproved,
      detail: engine.personalDataApproved ? 'Engine is on the approved list for personal data' : 'Engine not approved to hold personal data',
    })
  }
  if (entity.appendOnly) {
    results.push({
      id: 'GOV-05',
      rule: 'Append-only, tamper-evident storage',
      passed: engine.appendOnlyAudit,
      detail: engine.appendOnlyAudit ? 'Supports revoke-update/delete + hash chaining' : 'Cannot enforce append-only at the storage layer',
    })
  }
  results.push({
    id: 'NFR-07',
    rule: 'Vendor neutrality (no single-cloud lock-in)',
    passed: engine.portable,
    detail: engine.portable ? 'Self-managed or multi-cloud deployment available' : 'Available as a single-cloud managed service only',
  })
  return results
}

export function scoreEngine(entity: DbirEntity, engine: Engine): EngineScore {
  const breakdown = {} as Record<Criterion, number>
  let weighted = 0
  let totalWeight = 0
  for (const { id } of CRITERIA) {
    const rating = id === 'modelFit' ? (entity.preferredModels[engine.model] ?? 1) : engine.ratings[id]
    breakdown[id] = rating
    const w = entity.weights[id] ?? 0
    weighted += w * rating
    totalWeight += w
  }
  const constraints = evaluateConstraints(entity, engine)
  return {
    engineId: engine.id,
    total: totalWeight === 0 ? 0 : Math.round((weighted / totalWeight) * 10),
    breakdown,
    eligible: constraints.every((c) => c.passed),
    constraints,
  }
}

export function decidePlacement(entity: DbirEntity, engines: Engine[] = ENGINES): PlacementDecision {
  const scores = engines.map((e) => scoreEngine(entity, e)).sort((x, y) => y.total - x.total)
  const eligible = scores.filter((s) => s.eligible)
  const chosen = eligible[0] ?? scores[0]
  if (!chosen) throw new Error('No engines in catalogue')
  const top = scores[0]
  const overriddenBy =
    top && !top.eligible && top.total > chosen.total
      ? {
          engineId: top.engineId,
          reason: top.constraints
            .filter((c) => !c.passed)
            .map((c) => `${c.id}: ${c.rule}`)
            .join('; '),
        }
      : undefined
  const engine = engines.find((e) => e.id === chosen.engineId)
  const rationale = [
    `Highest weighted score among engines that pass every hard constraint (${chosen.total}/100).`,
    `Workload: ${entity.workload.pattern.toLowerCase()} at ${entity.workload.volume}.`,
    `Consistency requirement: ${entity.consistency}${entity.requiresTransactions ? ', multi-row transactions' : ''}.`,
  ]
  if (engine) rationale.push(engine.summary)
  return { entityId: entity.id, engineId: chosen.engineId, scores, rationale, overriddenBy }
}
