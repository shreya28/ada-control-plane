import { expect, test } from '@playwright/test'

const ROUTES = [
  { path: '/', nav: 'Overview', heading: 'From business requirements to autonomous database engineering' },
  { path: '/architect', nav: 'AI Database Architect', heading: 'AI Database Architect' },
  { path: '/dbir', nav: 'DBIR Workspace', heading: 'DBIR workspace' },
  { path: '/placement', nav: 'Placement Engine', heading: 'Placement engine' },
  { path: '/compiler', nav: 'Compiler', heading: 'Compiler' },
  { path: '/binding', nav: 'Dynamic Binding', heading: 'Dynamic binding runtime' },
  { path: '/optimization', nav: 'Optimization', heading: 'Optimisation center' },
  { path: '/connectors', nav: 'Connectors', heading: 'Connectors' },
  { path: '/governance', nav: 'Governance', heading: 'Governance' },
  { path: '/observability', nav: 'Observability', heading: 'Observability' },
  { path: '/history', nav: 'Architecture History', heading: 'Architecture history' },
]

test.describe('navigation', () => {
  for (const r of ROUTES) {
    test(`${r.path} renders from the sidebar with a breadcrumb and demo label`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

      await page.goto('/')
      await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: r.nav, exact: true }).click()
      await expect(page).toHaveURL(r.path)
      await expect(page.getByRole('heading', { level: 1, name: r.heading })).toBeVisible()
      await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).locator('[aria-current="page"]')).toHaveText(r.nav)
      // Every page carries a visible simulated-data label.
      await expect(page.getByText(/^(Demo data|Simulated|Demo scenario)$/).first()).toBeVisible()
      await expect(page.getByText('Could not load this view')).toHaveCount(0)
      expect(errors).toEqual([])
    })
  }

  test('unknown routes show a not-found page with a way back', async ({ page }) => {
    await page.goto('/does-not-exist')
    await expect(page.getByText('This page does not exist')).toBeVisible()
    await page.getByRole('button', { name: 'Back to overview' }).click()
    await expect(page).toHaveURL('/')
  })

  test('overview pipeline stages open their workspace', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /Dynamic Binding/ }).click()
    await page.getByRole('button', { name: 'Open Dynamic Binding' }).click()
    await expect(page).toHaveURL('/binding')
  })

  test('Ctrl+K search finds an entity and opens it in the DBIR workspace', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.keyboard.press('Control+k')
    const dialog = page.getByRole('dialog', { name: 'Search' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Search query').fill('certif')
    await expect(dialog.getByRole('option')).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/dbir?entity=certificate')
    await expect(page.getByRole('heading', { level: 2, name: 'Certificate' })).toBeVisible()
  })

  test('sidebar collapses and expands', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Collapse sidebar' }).click()
    await expect(page.getByText('Autonomous Database Architect', { exact: true })).toHaveCount(0)
    await page.getByRole('button', { name: 'Expand sidebar' }).click()
    await expect(page.getByText('Autonomous Database Architect', { exact: true })).toBeVisible()
  })
})

test('no page overflows horizontally at desktop width', async ({ page }) => {
  test.setTimeout(120_000)
  for (const r of ROUTES) {
    await page.goto(r.path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.waitForTimeout(300)
    const { scroll, client } = await page.evaluate(() => {
      const main = document.querySelector('main')
      return { scroll: main?.scrollWidth ?? 0, client: main?.clientWidth ?? 0 }
    })
    expect(scroll, r.path).toBeLessThanOrEqual(client + 1)
  }
})
