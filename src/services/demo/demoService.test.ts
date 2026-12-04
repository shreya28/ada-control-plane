import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDemoService } from './demoService'
import { CONNECTORS } from './fixtures'
import type { AdaService } from '../contracts'

/** The demo service simulates latency with timers; advance them instead of waiting. */
async function settle<T>(p: Promise<T>): Promise<T> {
  await vi.advanceTimersByTimeAsync(2000)
  return p
}

describe('demo service', () => {
  let ada: AdaService
  beforeEach(() => {
    vi.useFakeTimers()
    ada = createDemoService()
  })
  afterEach(() => vi.useRealTimers())

  it('runs in demo mode', () => {
    expect(ada.mode).toBe('demo')
  })

  it('returns overview counts derived from the scenario', async () => {
    const s = await settle(ada.getOverview())
    expect(s).toMatchObject({ entities: 15, relationships: 17, engines: 15, enginesInUse: 9, bindings: 7 })
  })

  it('returns copies so callers cannot mutate shared demo data', async () => {
    const a = await settle(ada.getDbir())
    a.entities[0]!.name = 'Tampered'
    const b = await settle(ada.getDbir())
    expect(b.entities[0]!.name).not.toBe('Tampered')
  })

  describe('binding resolution fails closed', () => {
    const resolve = (logical: string, principalId: string, operatorId?: string) => settle(ada.resolveBinding({ logical, principalId, operatorId }))

    it('resolves an approved binding for an authorised principal in its own operator scope', async () => {
      const r = await resolve('vehicle.status', 'svc-dispatch-a')
      expect(r.outcome).toBe('resolved')
      expect(r.physical).toBe('redis://vims-status/vs:*')
      expect(r.steps.every((s) => s.passed)).toBe(true)
    })

    it.each([
      ['missing binding', 'inspection.photos', 'svc-dispatch-a', undefined, /No binding registered/],
      ['empty name', '   ', 'svc-dispatch-a', undefined, /No binding registered/],
      ['pending binding', 'analytics.inspection_fact', 'svc-regulator', undefined, /pending/],
      ['revoked binding', 'defects.notes_v1', 'usr-anon-inspector', undefined, /revoked/],
      ['unknown principal', 'vehicle.status', 'attacker', undefined, /Unknown principal/],
      ['unauthorised role', 'audit.events', 'svc-dispatch-b', undefined, /not authorised/],
      ['cross-operator request', 'inspection.records', 'svc-dispatch-a', 'op-21c9', /Cross-operator/],
    ])('denies a %s without returning a physical target', async (_label, logical, principal, operator, reason) => {
      const r = await resolve(logical, principal, operator)
      expect(r.outcome).toBe('denied')
      expect(r.physical).toBeUndefined()
      expect(r.reason).toMatch(reason)
      expect(r.steps.at(-1)?.passed).toBe(false)
    })

    it('stops at the first failed check', async () => {
      const r = await resolve('analytics.inspection_fact', 'svc-dispatch-a')
      expect(r.steps.map((s) => s.check)).toEqual(['Binding registered', 'Binding approved'])
    })

    it('records every resolution, allowed or denied, in the audit log', async () => {
      const before = (await settle(ada.getAuditEvents())).length
      await resolve('vehicle.status', 'svc-dispatch-a')
      await resolve('inspection.photos', 'svc-dispatch-a')
      const events = await settle(ada.getAuditEvents())
      expect(events).toHaveLength(before + 2)
      expect(events[0]).toMatchObject({ target: 'inspection.photos', outcome: 'deny' })
      expect(events[1]).toMatchObject({ target: 'vehicle.status', outcome: 'allow' })
    })
  })

  describe('optimisation loop', () => {
    it('moves a recommendation between stages and audits the change', async () => {
      const rec = await settle(ada.setRecommendationStage('rec-101', 'Simulate'))
      expect(rec.stage).toBe('Simulate')
      const recs = await settle(ada.getRecommendations())
      expect(recs.find((r) => r.id === 'rec-101')?.stage).toBe('Simulate')
      const audit = await settle(ada.getAuditEvents())
      expect(audit[0]).toMatchObject({ action: 'optimization:simulate', target: 'rec-101' })
    })

    it('rejects unknown recommendations', async () => {
      const p = ada.setRecommendationStage('nope', 'Approve')
      const assertion = expect(p).rejects.toThrow(/not found/)
      await vi.advanceTimersByTimeAsync(2000)
      await assertion
    })

    it('counts rolled-back recommendations as no longer open', async () => {
      const before = (await settle(ada.getOverview())).openRecommendations
      await settle(ada.setRecommendationStage('rec-101', 'Rollback'))
      expect((await settle(ada.getOverview())).openRecommendations).toBe(before - 1)
    })
  })

  describe('connectors never claim a real connection', () => {
    it.each(CONNECTORS.map((c) => c.id))('check for %s is simulated and not ok', async (id) => {
      const r = await settle(ada.checkConnector(id))
      expect(r.simulated).toBe(true)
      expect(r.ok).toBe(false)
    })

    it('stores only secret references, never credentials', () => {
      for (const c of CONNECTORS) {
        expect(c.secretRef).toMatch(/^env:ADA_[A-Z0-9_]+$/)
        expect(c.host).not.toMatch(/@|password|:\/\/[^/]*:[^/]*@/i)
      }
    })
  })
})
