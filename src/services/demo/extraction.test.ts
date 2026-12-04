import { describe, expect, it } from 'vitest'
import { extract } from './extraction'
import { ENTITIES, SCENARIO_REQUIREMENTS } from './scenario'

describe('requirements extraction (rule-based demo)', () => {
  const full = extract(SCENARIO_REQUIREMENTS)

  it('detects every entity of the sample scenario', () => {
    expect(full.entities.map((e) => e.id).sort()).toEqual(ENTITIES.map((e) => e.id).sort())
  })

  it('records which phrase matched each entity', () => {
    for (const e of full.entities) expect(e.matched.length).toBeGreaterThan(0)
  })

  it('extracts workload figures from the brief', () => {
    const values = full.workload.map((w) => w.value)
    expect(values).toContain('10M inspection records')
    expect(values).toContain('35M defect findings')
    expect(values).toContain('< 50 ms')
    expect(values).toContain('99.95%')
  })

  it('extracts non-functional requirements', () => {
    const nfr = full.nonFunctional.join(' | ')
    for (const s of ['Availability 99.95%', 'residency', 'Retention 7 years', 'audit', 'Operator-level', 'Vendor neutrality']) expect(nfr).toContain(s)
  })

  it('marks unconfirmed retention periods with a [CONFIRM] placeholder', () => {
    expect(full.retention.some((r) => r.includes('[CONFIRM'))).toBe(true)
    expect(full.openQuestions.some((q) => q.includes('[CONFIRM'))).toBe(true)
  })

  it('suggests one engine per detected entity, consistent with the placement model', () => {
    expect(full.suggestions).toHaveLength(full.entities.length)
    expect(full.suggestions.find((s) => s.entityId === 'inspection')?.engineId).toBe('cockroachdb')
    expect(full.suggestions.find((s) => s.entityId === 'inspection')?.reason).toMatch(/Spanner excluded/)
  })

  it('only returns relationships between detected entities', () => {
    const r = extract('Each operator owns a vehicle.')
    expect(r.entities.map((e) => e.id).sort()).toEqual(['operator', 'vehicle'])
    expect(r.relationships.map((x) => x.id)).toEqual(['r1'])
  })

  it('reacts to edits of the brief', () => {
    const withoutAudit = extract(SCENARIO_REQUIREMENTS.replace(/tamper-evident audit trail/g, 'log').replace(/audit/gi, 'log'))
    expect(withoutAudit.entities.some((e) => e.id === 'audit_event')).toBe(false)
    expect(withoutAudit.nonFunctional.join(' ')).not.toContain('audit')
  })

  it('returns nothing specific for an unrelated brief', () => {
    const r = extract('A recipe app for sharing desserts.')
    expect(r.entities).toEqual([])
    expect(r.relationships).toEqual([])
    expect(r.workload).toEqual([])
    expect(r.functional).toEqual([])
    // The fail-closed binding rule is always stated
    expect(r.security).toHaveLength(1)
  })
})
