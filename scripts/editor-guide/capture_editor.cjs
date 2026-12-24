const { _electron: electron } = require('playwright')
const path = require('path')
const fs = require('fs')

const OUT = '/media/rafaelejosi/Dados/piano-site/.worktrees/editor-guide/public/docs/editor'
const STEPS = [
  ['abrir-colecao', '[data-testid=onboarding-collection]'],
  ['nova-musica', '[data-testid=onboarding-single]'],
  ['colar-letra', '[data-testid=paste-lyric-btn]'],
  ['editar-estrofe', '[data-testid=editor-preview]'],
  ['marcar-tempo', '[data-testid=editor-player-toggle]'],
  ['fundo', '[data-testid=stanza-bg-upload]'],
  ['previa-player', '[data-testid=editor-player-volume]'],
  ['trocar-layout', '[data-testid=editor-layout-switch]'],
]

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const eapp = await electron.launch({
    args: ['.'],
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: 'http://127.0.0.1:5190',
      PIANO_BUILD_PROFILE: 'development',
      PIANO_CDP_PORT: '9231',
      PIANO_MULTI_INSTANCE: '1',
    },
    cwd: '/home/rafaelejosi/piano-app/.worktrees/editor-tour',
    headless: false,
    ignoreDefaultArgs: ['--ozone-platform=wayland'],
  })
  const page = await eapp.firstWindow()
  page.setDefaultTimeout(30000)
  page.setViewportSize({ width: 1280, height: 800 })
  await page.waitForURL('**/popup.html**')
  await page.waitForSelector('[data-testid=onboarding-collection]', { state: 'visible' })
  for (const [name, sel] of STEPS) {
    try {
      const el = page.locator(sel)
      await el.waitFor({ state: 'visible', timeout: 5000 })
      await el.click({ delay: 100 })
    } catch (e) {
      console.log('skip', name, e.message.slice(0, 80))
    }
    await page.waitForTimeout(700)
    await page.screenshot({ path: path.join(OUT, `editor-${name}-pt.png`), fullPage: false })
  }
  console.log('DONE', fs.readdirSync(OUT).length)
  await eapp.close()
})().catch((e) => {
  console.error('FATAL', e)
  process.exit(1)
})
