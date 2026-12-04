import { expect, test, type Page } from '@playwright/test'

const dialog = (page: Page) => page.getByRole('alertdialog')

test.describe('architect studio', () => {
  test('extracts the sample brief and links to the DBIR workspace', async ({ page }) => {
    await page.goto('/architect')
    await expect(page.getByLabel('Requirements brief')).toHaveValue(/Vehicle Inspection Management System/)
    await page.getByRole('button', { name: 'Analyse requirements' }).first().click()
    await expect(page.getByRole('heading', { name: 'Engine suggestions' })).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText('10M inspection records', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: /Open in DBIR workspace/ }).click()
    await expect(page).toHaveURL('/dbir')
  })
})

test.describe('DBIR workspace', () => {
  test('selects an entity, filters domains, searches and shows JSON', async ({ page }) => {
    await page.goto('/dbir')
    await page.getByTestId('rf__node-inspection').click()
    await expect(page).toHaveURL(/entity=inspection/)
    const inspector = page.getByRole('heading', { level: 2, name: 'Inspection' })
    await expect(inspector).toBeVisible()
    await page.getByRole('tab', { name: 'Indexes & partitions' }).click()
    await expect(page.getByText('Range by month on scheduled_at', { exact: false })).toBeVisible()

    await page.getByRole('button', { name: 'Close inspector' }).click()
    await expect(page).toHaveURL('/dbir')

    const nodes = page.locator('.react-flow__node')
    await expect(nodes).toHaveCount(15)
    await page.getByRole('group', { name: 'Filter by domain' }).getByRole('button', { name: 'Analytics' }).click()
    await expect(nodes).toHaveCount(12)

    await page.getByLabel('Search entities or attributes').fill('certificate')
    await expect(page.getByText(/matching entities/)).toHaveText('1 matching entities')

    await page.getByRole('button', { name: 'JSON', exact: true }).click()
    await expect(page.getByText('"id": "dbir-vims"')).toBeVisible()
  })
})

test.describe('placement engine', () => {
  test('shows the scorecard and that constraints override weights', async ({ page }) => {
    await page.goto('/placement?entity=inspection')
    await expect(page.getByText(/had the highest weighted score but is excluded by a hard constraint/)).toBeVisible()
    await expect(page.getByText(/NFR-07: Vendor neutrality/).first()).toBeVisible()
    await page.getByRole('button', { name: /Show all 15 engines/ }).click()
    await expect(page.locator('table tbody tr')).toHaveCount(15)

    await page.getByRole('combobox').selectOption({ label: 'VehicleStatus' })
    await expect(page).toHaveURL(/entity=vehicle_status/)
    await expect(page.getByText(/had the highest weighted score/)).toHaveCount(0)
  })
})

test.describe('compiler', () => {
  test('re-runs the pipeline and keeps deployment blocked', async ({ page }) => {
    await page.goto('/compiler')
    await page.getByRole('button', { name: 'Re-run compilation' }).click()
    await expect(page.getByRole('button', { name: 'Compiling…' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Re-run compilation' })).toBeVisible({ timeout: 15_000 })

    await page.getByRole('button', { name: /^Deployment/ }).click()
    await expect(page.getByText(/is not verified\. Deployment plan blocked \(fail closed\)/)).toBeVisible()

    await page.getByRole('button', { name: 'Request deployment…' }).click()
    await dialog(page).getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(page.getByText('Nothing was deployed.', { exact: false })).toHaveCount(1) // only the stage output text

    await page.getByRole('button', { name: 'Request deployment…' }).click()
    await dialog(page).getByRole('button', { name: 'Run pre-deployment checks' }).click()
    await expect(page.getByText(/Simulated pre-check result: blocked/)).toBeVisible()
  })

  test('artifact explorer switches between artifact kinds', async ({ page }) => {
    await page.goto('/compiler')
    await page.getByRole('tab', { name: /Migrations/ }).click()
    await page.getByRole('button', { name: /V004__inspection_monthly_partitions/ }).click()
    await expect(page.getByText('migrations/V004__inspection_monthly_partitions.sql')).toBeVisible()
    await page.getByRole('tab', { name: /Event contracts/ }).click()
    await expect(page.getByText('contracts/events/inspection.completed.v1.json')).toBeVisible()
  })
})

test.describe('dynamic binding', () => {
  const cases = [
    { preset: 'Allowed', outcome: 'Resolved', detail: 'redis://vims-status/vs:*' },
    { preset: 'Cross-operator', outcome: 'Denied · fail closed', detail: 'Cross-operator access denied' },
    { preset: 'Pending binding', outcome: 'Denied · fail closed', detail: 'Binding is pending' },
    { preset: 'Revoked binding', outcome: 'Denied · fail closed', detail: 'Binding is revoked' },
    { preset: 'Missing binding', outcome: 'Denied · fail closed', detail: 'No binding registered' },
    { preset: 'Unauthorised role', outcome: 'Denied · fail closed', detail: 'not authorised' },
  ]
  for (const c of cases) {
    test(`${c.preset}: ${c.outcome}`, async ({ page }) => {
      await page.goto('/binding')
      await page.getByRole('button', { name: c.preset, exact: true }).click()
      const result = page.getByRole('status').filter({ hasText: c.outcome })
      await expect(result).toBeVisible()
      await expect(result).toContainText(c.detail)
      if (c.outcome !== 'Resolved') await expect(result).toContainText('No physical address, credentials or fallback target were returned.')
    })
  }

  test('resolutions are written to the audit log', async ({ page }) => {
    await page.goto('/binding')
    await page.getByLabel('Logical name').fill('inspection.photos')
    await page.getByRole('button', { name: 'Resolve', exact: true }).click()
    await expect(page.getByText('Denied · fail closed')).toBeVisible()
    await expect(page.getByText(/No binding registered for this logical name/).last()).toBeVisible()
  })

  test('revoking a binding requires confirmation and does not change the registry', async ({ page }) => {
    await page.goto('/binding')
    await page.getByRole('button', { name: 'Revoke binding…' }).click()
    await expect(dialog(page)).toContainText('registry is not modified')
    await dialog(page).getByRole('button', { name: 'Submit revocation request' }).click()
    await expect(page.getByText(/Awaiting change-board approval; registry unchanged/)).toBeVisible()
  })
})

test.describe('optimisation loop', () => {
  test('advances through approve and deploy with confirmations, then rolls back', async ({ page }) => {
    await page.goto('/optimization')
    const header = page.locator('main')
    await expect(header.getByText('stage: Recommend').first()).toBeVisible()

    await page.getByRole('button', { name: /Advance to Simulate/ }).click()
    await page.getByRole('button', { name: /Advance to Benchmark/ }).click()

    // Cancelling an approval leaves the stage unchanged.
    await page.getByRole('button', { name: /^Approve…/ }).click()
    await dialog(page).getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('button', { name: /^Approve…/ })).toBeVisible()

    await page.getByRole('button', { name: /^Approve…/ }).click()
    await dialog(page).getByRole('button', { name: 'Approve', exact: true }).click()
    await page.getByRole('button', { name: /Deploy \(simulated\)…/ }).click()
    await expect(dialog(page)).toContainText('no database is changed')
    await dialog(page).getByRole('button', { name: 'Deploy (simulated)' }).click()

    await page.getByRole('button', { name: 'Roll back…' }).click()
    await dialog(page).getByRole('button', { name: 'Roll back (simulated)' }).click()
    await expect(page.getByRole('button', { name: 'Restart loop' })).toBeVisible()
  })
})

test.describe('operate pages', () => {
  test('connector checks are simulated and credentials are never shown', async ({ page }) => {
    await page.goto('/connectors')
    await expect(page.locator('input[type="password"]')).toHaveCount(0)
    await expect(page.getByText('env:ADA_PG_CORE_DSN').first()).toBeVisible()
    await page.getByRole('button', { name: 'Run connection check' }).click()
    await expect(page.getByText(/No network call was made/)).toBeVisible()
    await page.getByLabel('Filter connectors').fill('zzz')
    await expect(page.getByText('No connectors match')).toBeVisible()
  })

  test('governance filters policies by category', async ({ page }) => {
    await page.goto('/governance')
    await page.getByRole('group', { name: 'Filter by category' }).getByRole('button', { name: 'Audit' }).click()
    await expect(page.getByText('Tamper-evident audit')).toBeVisible()
    await expect(page.getByText('Operator isolation')).toHaveCount(0)
  })

  test('observability alerts can be acknowledged', async ({ page }) => {
    await page.goto('/observability')
    await expect(page.getByText('4 open')).toBeVisible()
    await page.getByRole('button', { name: 'Acknowledge' }).first().click()
    await expect(page.getByText('3 open')).toBeVisible()
  })

  test('history restore needs confirmation and only creates a simulated plan', async ({ page }) => {
    await page.goto('/history')
    await page.getByRole('button', { name: /^v2/ }).click()
    await page.getByRole('button', { name: 'Restore v2…' }).click()
    await dialog(page).getByRole('button', { name: 'Create restore plan' }).click()
    await expect(page.getByText(/Current architecture unchanged/)).toBeVisible()
  })
})
