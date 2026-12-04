import { expect, test } from '@playwright/test'

const ROUTES = ['/', '/architect', '/dbir', '/placement', '/compiler', '/binding', '/optimization', '/connectors', '/governance', '/observability', '/history']

test.describe('mobile layout', () => {
  test('navigates through the drawer', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden()
    await page.getByRole('button', { name: 'Open navigation' }).click()
    await page.getByRole('link', { name: 'Placement Engine' }).click()
    await expect(page).toHaveURL('/placement')
    await expect(page.getByRole('heading', { level: 1, name: 'Placement engine' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Close navigation' })).toHaveCount(0)
  })

  for (const path of ROUTES) {
    test(`${path} has no horizontal page overflow`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await page.waitForTimeout(500)
      const { scroll, client } = await page.evaluate(() => {
        const main = document.querySelector('main')
        return { scroll: main?.scrollWidth ?? 0, client: main?.clientWidth ?? 0 }
      })
      expect(scroll).toBeLessThanOrEqual(client + 1)
    })
  }
})
