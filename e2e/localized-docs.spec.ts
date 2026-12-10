import { test, expect } from '@playwright/test'

test('localized article keeps its source and sidebar links after hydration', async ({ page }) => {
  await page.route('https://**', (route) => route.abort())
  await page.goto('/uk/docs/install/windows')
  await page.waitForFunction(() =>
    Object.hasOwn(document.querySelector('#__nuxt') ?? {}, '__vue_app__'),
  )
  // SPEC v1.4 AC7: footer "Editar esta página" → editor leigo do admin
  // (root-absolute, sem prefixo de locale; link interno, sem target).
  await expect(page.locator('.doc-footer__edit')).toHaveAttribute(
    'href',
    '/admin/documentacao?slug=install/windows',
  )
  await expect(page.locator('.doc-footer__edit')).not.toHaveAttribute('target', '_blank')
  await expect(page.locator('.doc-footer__edit')).not.toContainText('GitHub')
  await expect(page.locator('a[href*="/docs/docs/"]')).toHaveCount(0)
  await expect(page.locator('.doc-fallback-note')).toHaveCount(0)
})

test('docs footer edit link points to admin editor for pt-BR (SPEC v1.4 AC7)', async ({ page }) => {
  await page.route('https://**', (route) => route.abort())
  await page.goto('/docs/faq')
  await page.waitForFunction(() =>
    Object.hasOwn(document.querySelector('#__nuxt') ?? {}, '__vue_app__'),
  )
  await expect(page.locator('.doc-footer__edit')).toHaveAttribute(
    'href',
    '/admin/documentacao?slug=faq',
  )
})
