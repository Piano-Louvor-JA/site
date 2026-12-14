import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  parseScssCustomProps,
  resolveVar,
  validateCatalogCoverage,
  validateTokenEntries,
  validateRadiusSite,
  validateSiteAccentSection,
  validateAliasLayer,
  validateLighthouseGate,
  runFullCheck,
} from '../../scripts/pg021-tokens-check.mjs'

const root = process.cwd()
const scss = readFileSync(join(root, 'app/assets/css/main.scss'), 'utf-8')
const catalog = JSON.parse(
  readFileSync(join(root, '.planning/pg021-design-tokens/catalog/tokens.json'), 'utf-8'),
)
const mapping = JSON.parse(
  readFileSync(join(root, '.planning/pg021-design-tokens/catalog/mapping-site.json'), 'utf-8'),
)
const lighthouserc = readFileSync(join(root, 'lighthouserc.cjs'), 'utf-8')
const ciMain = readFileSync(join(root, '.github/workflows/ci-main.yml'), 'utf-8')

describe('PG-021 · parsing do main.scss', () => {
  it('extrai as 3 camadas (--brand-*, --site-* dark, aliases --piano-*)', () => {
    const props = parseScssCustomProps(scss)
    expect(props.dark.get('--brand-blue')).toBe('#2196f3')
    expect(props.dark.get('--site-bg')).toBe('#131313')
    expect(props.light.get('--site-bg')).toBe('#f8f9ff')
    expect(props.dark.get('--piano-bg-primary')).toBe('var(--site-bg)')
    expect(props.dark.has('--piano-radius-full')).toBe(true)
  })

  it('resolve cadeias var() até o valor final', () => {
    const props = parseScssCustomProps(scss)
    expect(resolveVar('var(--piano-bg-primary)', props.dark, props.dark)).toBe('#131313')
    expect(resolveVar('var(--site-title-accent)', props.dark, props.dark)).toBe('#2196f3')
    expect(resolveVar('var(--site-title-accent)', props.light, props.dark)).toBe('#1976d2')
  })
})

describe('PG-021 · RF-02 mapping catálogo ↔ site', () => {
  it('todas as cores canônicas do catálogo estão mapeadas (ou N/A com motivo)', () => {
    const errors = validateCatalogCoverage(catalog, mapping)
    expect(errors).toEqual([])
  })

  it('cada entrada VERIFIED bate com o valor real do main.scss', () => {
    const errors = validateTokenEntries(mapping, scss)
    expect(errors).toEqual([])
  })

  it('radiusSite do catálogo bate com --piano-radius-*', () => {
    const errors = validateRadiusSite(catalog, scss)
    expect(errors).toEqual([])
  })

  it('seção site (acento AA) bate com o catálogo', () => {
    const errors = validateSiteAccentSection(catalog, scss)
    expect(errors).toEqual([])
  })
})

describe('PG-021 · EM-8 aliases legados --piano-*', () => {
  it('camada de aliases resolve (nenhum var() aponta para prop inexistente)', () => {
    const errors = validateAliasLayer(scss)
    expect(errors).toEqual([])
  })
})

describe('PG-021 · EM-3 Lighthouse mantido', () => {
  it('lighthouserc.cjs mantém accessibility error >= 0.9', () => {
    const errors = validateLighthouseGate(lighthouserc, ciMain)
    expect(errors).toEqual([])
  })
})

describe('PG-021 · check completo (CI diff catálogo ↔ mapping)', () => {
  it('retorna zero erros', () => {
    const result = runFullCheck({ root })
    expect(result.errors).toEqual([])
    expect(result.summary.aliasUsages).toBeGreaterThan(0)
    expect(result.summary.mappedTokens).toBeGreaterThan(0)
  })
})
