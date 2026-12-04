import type { ExtractionResult } from '@/types/domain'
import { ENTITIES, RELATIONSHIPS } from './scenario'
import { decidePlacement } from './placementModel'
import { engineById } from './engines'

/**
 * Rule-based demo extraction. It matches the brief against the sample
 * scenario's vocabulary; it does not call a language model. Editing the
 * brief changes which entities and figures are detected.
 */
export function extract(text: string): ExtractionResult {
  const lower = text.toLowerCase()
  const entities = ENTITIES.map((e) => ({ e, matched: e.keywords.filter((k) => lower.includes(k)) }))
    .filter((x) => x.matched.length > 0)
    .map(({ e, matched }) => ({ id: e.id, name: e.name, domain: e.domain, matched }))
  const ids = new Set(entities.map((e) => e.id))
  const relationships = RELATIONSHIPS.filter((r) => ids.has(r.from) && ids.has(r.to))

  const workload: ExtractionResult['workload'] = []
  const volume = text.match(/(\d+(?:\.\d+)?)\s*(m|million|k|thousand)\b[^.]*?(inspection|record|defect)/i)
  if (volume) workload.push({ label: 'Primary volume', value: `${volume[1]}${volume[2]?.toUpperCase().startsWith('M') ? 'M' : 'k'} ${volume[3]?.toLowerCase()} records`, source: volume[0].trim() })
  const defects = text.match(/(\d+(?:\.\d+)?)\s*m\s+defect/i)
  if (defects) workload.push({ label: 'Child volume', value: `${defects[1]}M defect findings`, source: defects[0] })
  const latency = text.match(/sub-?(\d+)\s*ms/i)
  if (latency) workload.push({ label: 'Status read latency', value: `< ${latency[1]} ms`, source: latency[0] })
  const avail = text.match(/(\d{2}(?:\.\d+)?)\s*%/)
  if (avail) workload.push({ label: 'Availability target', value: `${avail[1]}%`, source: avail[0] })
  if (/real-time/i.test(text)) workload.push({ label: 'Access pattern', value: 'Hot key lookups for current status', source: 'real-time vehicle status' })
  if (/analytic/i.test(text)) workload.push({ label: 'Access pattern', value: 'Aggregations by operator, centre, category, month', source: 'historical analytics' })

  const has = (id: string) => ids.has(id)
  const functional = [
    has('operator') && 'Register transport operators and their fleets',
    has('fleet_lease') && 'Record vehicle leases between operators',
    has('inspection') && 'Schedule and record vehicle inspections at centres',
    has('defect') && 'Capture defect findings with component and severity',
    has('certificate') && 'Issue fitness certificates for passed inspections',
    has('vehicle_status') && 'Expose current vehicle status to dispatch',
    has('inspection_fact') && 'Provide historical analytics to regulators',
    has('defect_search') && 'Search past defect notes',
    has('defect_embedding') && 'Find similar defects',
  ].filter((x): x is string => Boolean(x))

  const nonFunctional: string[] = []
  if (avail) nonFunctional.push(`Availability ${avail[1]}% (NFR-01)`)
  if (/within the country|in-country|residen/i.test(text)) nonFunctional.push('Data residency: in-country (NFR-02)')
  const years = text.match(/(\d+)\s*years/i)
  if (years) nonFunctional.push(`Retention ${years[1]} years (NFR-03)`)
  if (/audit/i.test(text)) nonFunctional.push('Tamper-evident audit trail (NFR-04)')
  if (latency) nonFunctional.push(`Status reads under ${latency[1]} ms (NFR-05)`)
  if (/operator-level|only see their own/i.test(text)) nonFunctional.push('Operator-level data isolation (NFR-06)')
  if (/lock(ed)?[ -]in|vendor/i.test(text)) nonFunctional.push('Vendor neutrality (NFR-07)')

  const consistency: ExtractionResult['consistency'] = []
  if (has('inspection') || has('certificate')) consistency.push({ scope: 'Inspection → Certificate', level: 'strong', reason: 'A certificate must never exist for a failed or pending inspection' })
  if (has('vehicle_status')) consistency.push({ scope: 'VehicleStatus', level: 'eventual', reason: 'Derived projection; seconds of staleness acceptable for dispatch' })
  if (has('inspection_fact')) consistency.push({ scope: 'Analytics facts', level: 'eventual', reason: 'Fed by change data capture; minutes of lag acceptable' })
  if (has('audit_event')) consistency.push({ scope: 'AuditEvent', level: 'strong', reason: 'Every write must be durable and ordered for hash chaining' })

  const security = [
    /operator-level|only see their own/i.test(text) && 'Row-level isolation by operator_id on every operator-scoped store',
    has('inspector') && 'Inspector identity held as IdP reference, not name or phone (data minimisation)',
    has('vehicle') && 'Plate and VIN stored as keyed hashes',
    has('defect_search') && 'Redact free-text notes before search or vector indexing',
    'All data access resolved through approved bindings; unknown or unapproved bindings fail closed',
  ].filter((x): x is string => Boolean(x))

  const retention = [
    years && `Inspection, certificate and findings: ${years[1]} years [CONFIRM: statutory period]`,
    has('status_event') && 'Status history: 2 years hot, then archive',
    has('audit_event') && 'Audit events: 7 years [CONFIRM]',
  ].filter((x): x is string => Boolean(x))

  const suggestions = entities.map((e) => {
    const entity = ENTITIES.find((x) => x.id === e.id)
    if (!entity) return { entityId: e.id, engineId: 'postgresql', reason: '' }
    const d = decidePlacement(entity)
    const eng = engineById(d.engineId)
    return {
      entityId: e.id,
      engineId: d.engineId,
      reason: `${eng?.name ?? d.engineId}: ${entity.workload.pattern.toLowerCase()}; ${entity.consistency} consistency${d.overriddenBy ? `; ${engineById(d.overriddenBy.engineId)?.name} excluded by ${d.overriddenBy.reason.split(':')[0]}` : ''}.`,
    }
  })

  const openQuestions = [
    '[CONFIRM: statutory retention period for inspection records]',
    'Should operators see inspections of vehicles they lease (not own)?',
    'Is certificate revocation required to be visible roadside within seconds?',
  ]

  return { entities, relationships, workload, functional, nonFunctional, consistency, security, retention, suggestions, openQuestions }
}
