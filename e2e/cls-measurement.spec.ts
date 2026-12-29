import { test, expect } from '@playwright/test'

test.describe('REG-EVIDENCE-CLS-001: Empirical CLS Measurement', () => {
  test('measures layout shift during comunidade page load with delayed roster', async ({
    page,
  }) => {
    // Inject performance observer to capture layout shifts
    await page.addInitScript(() => {
      ;(window as any).__clsScore = 0
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const entryObj = entry as any
          if (!entryObj.hadRecentInput) {
            ;(window as any).__clsScore += entryObj.value
          }
        }
      })
      observer.observe({ type: 'layout-shift', buffered: true } as any)
    })

    // Mock community API with 800ms delay to test loading skeleton / min-height stability
    await page.route('**/api/v1/community**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 800))
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          sections: [
            {
              id: '1',
              title: 'Equipe',
              members: Array(12).fill({
                name: 'Membro Teste',
                avatar: 'https://via.placeholder.com/150',
              }),
            },
          ],
        }),
      })
    })

    await page.goto('/comunidade')

    // Wait for roster to load
    await page.waitForSelector(".comunidade__section, [data-testid='comunidade-loading']", {
      state: 'attached',
    })

    // Allow time for full render after delay
    await page.waitForTimeout(1200)

    const cls = await page.evaluate(() => (window as any).__clsScore)
    console.log(`[REG-EVIDENCE-CLS-001] Measured CLS: ${cls}`)

    // Enforce strict threshold from spec (<= 0.1)
    expect(cls).toBeLessThanOrEqual(0.1)
  })
})
