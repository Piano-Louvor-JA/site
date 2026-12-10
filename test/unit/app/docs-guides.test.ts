import { describe, expect, it } from 'vitest'
import { DOCS_GUIDES, isKnownGuideSlug, resolveAutoSelectSlug } from '~/utils/docs-guides'
import { SLUG_RE } from '~~/server/utils/docs-propose-validation'

describe('DOCS_GUIDES (SPEC v1.4 AC6)', () => {
  it('tem exatamente 14 entradas', () => {
    expect(DOCS_GUIDES).toHaveLength(14)
  })

  it('todo slug da lista casa com SLUG_RE (contrato lista×regex)', () => {
    for (const guide of DOCS_GUIDES) {
      expect(SLUG_RE.test(guide.slug), `slug inválido: ${guide.slug}`).toBe(true)
    }
  })

  it('cobre a árvore: 6 flat + 8 aninhados install/*', () => {
    const flat = DOCS_GUIDES.filter((g) => !g.slug.includes('/'))
    const nested = DOCS_GUIDES.filter((g) => g.slug.startsWith('install/'))
    expect(flat.map((g) => g.slug)).toEqual([
      'manual',
      'getting-started',
      'faq',
      'shortcuts',
      'troubleshooting',
      'palco-multi-device',
    ])
    expect(nested).toHaveLength(8)
  })
})

describe('isKnownGuideSlug', () => {
  it('aceita slug da whitelist', () => {
    expect(isKnownGuideSlug('faq')).toBe(true)
    expect(isKnownGuideSlug('install/windows')).toBe(true)
  })

  it('rejeita slug desconhecido e não-string', () => {
    expect(isKnownGuideSlug('haxao')).toBe(false)
    expect(isKnownGuideSlug(null)).toBe(false)
    expect(isKnownGuideSlug(123)).toBe(false)
    expect(isKnownGuideSlug(undefined)).toBe(false)
  })
})

describe('resolveAutoSelectSlug (SPEC v1.4 AC12)', () => {
  it('devolve o slug quando conhecido', () => {
    expect(resolveAutoSelectSlug({ slug: 'faq' })).toBe('faq')
    expect(resolveAutoSelectSlug({ slug: 'install/windows' })).toBe('install/windows')
  })

  it('devolve null para slug desconhecido, ausente ou query inválida', () => {
    expect(resolveAutoSelectSlug({ slug: 'haxao' })).toBeNull()
    expect(resolveAutoSelectSlug({})).toBeNull()
    expect(resolveAutoSelectSlug(undefined)).toBeNull()
    expect(resolveAutoSelectSlug(null)).toBeNull()
    expect(resolveAutoSelectSlug({ slug: ['faq'] })).toBeNull()
  })
})
