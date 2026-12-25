import { describe, expect, it } from 'vitest'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/**
 * G20 (Emenda 5) — contrato de design tokens: toda `var(--X)` referenciada
 * em qualquer arquivo .vue de app/ precisa existir declarada
 * em `app/assets/css/main.scss` (fonte única de tokens do site).
 * Pega rename/typo futuro: referência a token inexistente = estilo quebrado
 * silencioso (a propriedade CSS é descartada pelo browser).
 */
const APP_DIR = 'app'
const TOKENS_FILE = 'app/assets/css/main.scss'

function collectVueFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...collectVueFiles(full))
    else if (entry.endsWith('.vue')) out.push(full)
  }
  return out
}

describe('design tokens contract — usados x definidos (G20 Emenda 5)', () => {
  const tokensContent = existsSync(TOKENS_FILE) ? readFileSync(TOKENS_FILE, 'utf8') : ''

  it('arquivo de tokens existe', () => {
    expect(existsSync(TOKENS_FILE), 'app/assets/css/main.scss deve existir').toBe(true)
  })

  it('toda var(--X) usada em .vue de app/ está declarada (main.scss ou local)', () => {
    expect(tokensContent).not.toBe('')
    const declaredScss = new Set(
      [...tokensContent.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1].toLowerCase()),
    )
    expect(declaredScss.size, 'main.scss deve declarar tokens').toBeGreaterThan(20)

    const vueFiles = collectVueFiles(APP_DIR)
    expect(vueFiles.length).toBeGreaterThan(20)

    // declarações locais no próprio SFC (scoped style ou :style inline)
    const localDeclared = (content: string) =>
      new Set(
        [...content.matchAll(/['"]?(--[a-z0-9-]+)['"]?\s*:/gi)].map((m) => m[1].toLowerCase()),
      )

    const missing: string[] = []
    for (const file of vueFiles) {
      const content = readFileSync(file, 'utf8')
      const local = localDeclared(content)
      // var(--x) SEM fallback (com fallback o estilo nunca quebra)
      for (const m of content.matchAll(/var\(\s*(--[a-z0-9-]+)\s*\)/gi)) {
        const token = m[1].toLowerCase()
        if (!declaredScss.has(token) && !local.has(token)) missing.push(`${file}: var(${token})`)
      }
    }
    expect(
      missing.sort(),
      `tokens referenciados mas não declarados (main.scss nem local):\n${missing.join('\n')}`,
    ).toEqual([])
  })

  it('tokens existentes usados em VUE continuam declarados pós-rename (sanidade inversa)', () => {
    // Uma parcela dos tokens declarados deve estar em uso nos .vue — se
    // TODOS sumirem do uso, o rename quebrou as referências em massa.
    const declared = [...tokensContent.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) =>
      m[1].toLowerCase(),
    )
    const used = new Set<string>()
    for (const file of collectVueFiles(APP_DIR)) {
      const content = readFileSync(file, 'utf8')
      const local = new Set(
        [...content.matchAll(/['"]?(--[a-z0-9-]+)['"]?\s*:/gi)].map((m) => m[1].toLowerCase()),
      )
      for (const m of content.matchAll(/var\(\s*(--[a-z0-9-]+)\s*\)/gi)) {
        if (!local.has(m[1].toLowerCase())) used.add(m[1].toLowerCase())
      }
    }
    expect(
      used.size,
      'app/**/*.vue deve consumir tokens (mín. 10 distintos)',
    ).toBeGreaterThanOrEqual(10)
    const stillDeclared = [...used].filter((t) => declared.includes(t))
    expect(
      stillDeclared.length / used.size,
      'proporção de tokens usados que existem em main.scss',
    ).toBe(1)
  })
})
