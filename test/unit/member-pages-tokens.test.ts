import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/**
 * G20 / RF-05 (Emenda 5): rotas de membro estilizam via tokens temáticos
 * (--site-*), nunca cores hardcoded de um único tema (quebram no dark).
 */
const style = (file: string) =>
  readFileSync(file, 'utf8').match(/<style[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''

describe.each(['app/pages/minha-area/index.vue', 'app/pages/perfil.vue'])('%s', (file) => {
  const css = style(file)

  it('não usa cor hex hardcoded', () => {
    expect(css.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([])
  })

  it('usa tokens --site-* (surface/border/accent)', () => {
    expect(css).toMatch(/var\(--site-border/)
    expect(css).toMatch(/var\(--site-(surface|accent)/)
  })

  it('tem breakpoint mobile ≤640px', () => {
    expect(css).toMatch(/@media \(max-width: 640px\)/)
  })
})
