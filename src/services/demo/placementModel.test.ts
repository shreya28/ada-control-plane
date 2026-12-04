import { describe, expect, it } from 'vitest'
import { decidePlacement, evaluateConstraints, scoreEngine } from './placementModel'
import { ENGINES, engineById } from './engines'
import { ENTITIES } from './scenario'
import type { DbirEntity } from '@/types/domain'

const entity = (id: string): DbirEntity => {
  const e = ENTITIES.find((x) => x.id === id)
  if (!e) throw new Error(`missing entity ${id}`)
  return e
}
const engine = (id: string) => {
  const e = engineById(id)
  if (!e) throw new Error(`missing engine ${id}`)
  return e
}

describe('placement model', () => {
  it('places every scenario entity on the expected engine', () => {
    const expected: Record<string, string> = {
      operator: 'postgresql',
      vehicle: 'postgresql',
      center: 'postgresql',
      inspector: 'postgresql',
      inspection: 'cockroachdb',
      defect: 'cockroachdb',
      certificate: 'postgresql',
      vehicle_status: 'redis',
      status_event: 'scylladb',
      inspection_fact: 'clickhouse',
      defect_search: 'opensearch',
      defect_embedding: 'qdrant',
      audit_event: 'postgresql',
      inspection_archive: 'iceberg',
      fleet_lease: 'neo4j',
    }
    const actual = Object.fromEntries(ENTITIES.map((e) => [e.id, decidePlacement(e).engineId]))
    expect(actual).toEqual(expected)
  })

  it('never selects an engine that fails a hard constraint', () => {
    for (const e of ENTITIES) {
      const d = decidePlacement(e)
      const chosen = d.scores.find((s) => s.engineId === d.engineId)
      expect(chosen?.eligible, `${e.id} → ${d.engineId}`).toBe(true)
    }
  })

  it('lets hard constraints override a higher weighted score (Spanner excluded by NFR-07)', () => {
    const d = decidePlacement(entity('inspection'))
    const spanner = d.scores.find((s) => s.engineId === 'spanner')
    const chosen = d.scores.find((s) => s.engineId === d.engineId)
    expect(spanner && chosen && spanner.total > chosen.total).toBe(true)
    expect(spanner?.eligible).toBe(false)
    expect(d.overriddenBy?.engineId).toBe('spanner')
    expect(d.overriddenBy?.reason).toContain('NFR-07')
  })

  it('does not report an override when the top scorer is eligible', () => {
    expect(decidePlacement(entity('vehicle_status')).overriddenBy).toBeUndefined()
  })

  it('sorts scores descending and keeps totals within 0–100', () => {
    for (const e of ENTITIES) {
      const { scores } = decidePlacement(e)
      expect(scores).toHaveLength(ENGINES.length)
      for (let i = 1; i < scores.length; i++) expect(scores[i - 1]!.total).toBeGreaterThanOrEqual(scores[i]!.total)
      for (const s of scores) {
        expect(s.total).toBeGreaterThanOrEqual(0)
        expect(s.total).toBeLessThanOrEqual(100)
      }
    }
  })

  it('computes the score as the weighted mean of ratings scaled to 100', () => {
    const e: DbirEntity = { ...entity('operator'), weights: { modelFit: 1, consistency: 1 }, preferredModels: { relational: 6 } }
    // PostgreSQL: modelFit 6, consistency 10 → mean 8 → 80
    expect(scoreEngine(e, engine('postgresql')).total).toBe(80)
    // Unknown model falls back to a fit of 1: Redis consistency 3 → (1+3)/2 → 20
    expect(scoreEngine(e, engine('redis')).total).toBe(20)
  })

  describe('hard constraints', () => {
    const failed = (entityId: string, engineId: string) =>
      evaluateConstraints(entity(entityId), engine(engineId))
        .filter((c) => !c.passed)
        .map((c) => c.id)

    it('C1 rejects non-strong engines for strongly consistent entities', () => {
      expect(failed('inspection', 'cassandra')).toContain('C1')
      expect(failed('inspection', 'cockroachdb')).not.toContain('C1')
    })

    it('C2 rejects engines without multi-row transactions', () => {
      expect(failed('certificate', 'redis')).toContain('C2')
    })

    it('GOV-03 keeps personal data out of non-approved engines', () => {
      expect(failed('inspector', 'qdrant')).toContain('GOV-03')
      expect(failed('inspector', 'opensearch')).toContain('GOV-03')
      expect(failed('inspector', 'postgresql')).not.toContain('GOV-03')
    })

    it('GOV-05 requires append-only storage for audit events', () => {
      expect(failed('audit_event', 'cockroachdb')).toContain('GOV-05')
      expect(failed('audit_event', 'postgresql')).toEqual([])
    })

    it('NFR-07 applies to every entity', () => {
      for (const e of ENTITIES) expect(failed(e.id, 'spanner')).toContain('NFR-07')
    })

    it('only adds constraints the entity actually requires', () => {
      const ids = evaluateConstraints(entity('vehicle_status'), engine('redis')).map((c) => c.id)
      expect(ids).toEqual(['NFR-07'])
    })
  })
})
