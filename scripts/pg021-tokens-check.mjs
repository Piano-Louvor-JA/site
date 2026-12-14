#!/usr/bin/env node
/**
 * PG-021 (site) — Verificação de sincronização catálogo canônico ↔ mapping do site.
 *
 * SPEC-PG021 v1.1.0 (FROZEN), Emenda 1:
 *  - EM-1: catálogo JSON é REFERÊNCIA verificada; o site NÃO ganha --ds-* (R-08).
 *  - EM-8: aliases --piano-* = camada legada MAPEADA (depreciação versionada).
 *  - EM-3: Lighthouse a11y error >= 0.9 PERMANECE (não substituído por axe).
 *  - EM-9: zero mudança de valor — o check valida que o mapping DECLARA os valores
 *    reais do main.scss; divergências são PARTIAL/N-A documentadas, nunca corrigidas aqui.
 *
 * Uso (CI): node scripts/pg021-tokens-check.mjs  — exit 1 se houver erro.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const SCSS_PATH = 'app/assets/css/main.scss'
const CATALOG_PATH = '.planning/pg021-design-tokens/catalog/tokens.json'
const MAPPING_PATH = '.planning/pg021-design-tokens/catalog/mapping-site.json'
const LIGHTHOUSERC_PATH = 'lighthouserc.cjs'
const CI_MAIN_PATH = '.github/workflows/ci-main.yml'

/**
 * Extrai as custom properties do main.scss em dois mapas:
 *  - dark: definições de :root (default — Ethereal Lumens)
 *  - light: overrides de html[data-theme='light'] (Luminous Clarity)
 */
export function parseScssCustomProps(scssText) {
  const dark = new Map()
  const light = new Map()
  const propRe = /(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/g
  const lightBlockRe = /&\[data-theme='light'\]\s*\{/
  const lightStart = scssText.search(lightBlockRe)
  // fim do bloco light = brace que fecha o seletor (contagem a partir do '{')
  let lightEnd = -1
  if (lightStart >= 0) {
    const open = scssText.indexOf('{', lightStart)
    let depth = 0
    for (let i = open; i < scssText.length; i++) {
      if (scssText[i] === '{') depth++
      else if (scssText[i] === '}') {
        depth--
        if (depth === 0) {
          lightEnd = i
          break
        }
      }
    }
  }
  let m
  while ((m = propRe.exec(scssText)) !== null) {
    const [, name, raw] = m
    const value = raw.trim()
    const inLight = lightStart >= 0 && m.index > lightStart && lightEnd >= 0 && m.index < lightEnd
    if (inLight) {
      if (!light.has(name)) light.set(name, value)
    } else {
      if (!dark.has(name)) dark.set(name, value)
    }
  }
  return { dark, light }
}

/** Normaliza valores para comparação: minúsculas, sem espaços. */
export function normalizeValue(value) {
  return String(value).toLowerCase().replace(/\s+/g, '')
}

/** Resolve cadeia var(--x) (uma nível por vez) até o valor literal. */
export function resolveVar(value, themeMap, fallbackMap) {
  let current = value.trim()
  let guard = 0
  while (guard++ < 8) {
    const m = /^var\((--[a-zA-Z0-9-]+)\)$/.exec(current)
    if (!m) return current
    const next =
      (themeMap instanceof Map && themeMap.get(m[1])) ||
      (fallbackMap instanceof Map && fallbackMap.get(m[1]))
    if (next === undefined) return null
    current = next.trim()
  }
  return null
}

function lookupSiteVar(siteVar, theme, props) {
  const themeMap = theme === 'light' ? props.light : props.dark
  const primary = themeMap instanceof Map ? themeMap.get(siteVar) : undefined
  if (primary !== undefined) return { value: primary, themeMap }
  // var de tema light que não foi sobreposta resolve pelo root (dark map)
  return { value: props.dark.get(siteVar), themeMap: props.dark }
}

/**
 * RF-02 — cobertura: toda cor canônica do catálogo precisa de linha no mapping
 * (VERIFIED / PARTIAL / N-A com motivo).
 */
export function validateCatalogCoverage(catalog, mapping) {
  const errors = []
  const mapped = new Set(mapping.tokens.map((t) => t.canonical))
  const canonicalLeaves = []
  for (const group of ['brand', 'dark', 'light']) {
    for (const key of Object.keys(catalog.colors[group] ?? {})) {
      canonicalLeaves.push(`colors.${group}.${key}`)
    }
  }
  for (const leaf of canonicalLeaves) {
    if (!mapped.has(leaf)) {
      errors.push(`token canônico sem mapping: ${leaf}`)
    }
  }
  // acentos: default obrigatoriamente mapeado; demais como N/A documentado
  const accentDefault = `accents.${catalog.accentDefault}`
  if (!mapped.has(accentDefault)) {
    errors.push(`acento default (${accentDefault}) sem mapping`)
  }
  for (const accent of catalog.accents ?? []) {
    const leaf = `accents.${accent.id}`
    if (!mapped.has(leaf) && accent.id !== catalog.accentDefault) {
      errors.push(`acento sem declaração N/A no mapping: ${leaf}`)
    }
  }
  for (const key of Object.keys(catalog.site ?? {})) {
    if (key === 'note') continue
    if (typeof catalog.site[key] === 'string') {
      const leaf = `site.${key}`
      if (!mapped.has(leaf)) errors.push(`seção site sem mapping: ${leaf}`)
    }
  }
  return errors
}

function valueMatches(a, b) {
  return normalizeValue(a) === normalizeValue(b)
}

/**
 * Cada linha do mapping precisa ser verdadeira contra o main.scss real:
 *  - VERIFIED: valor resolvido do site == valor canônico
 *  - PARTIAL: valor resolvido == siteValue declarado (divergência documentada, SEM correção)
 *  - N/A: motivo obrigatório
 */
export function validateTokenEntries(mapping, scssText) {
  const errors = []
  const props = parseScssCustomProps(scssText)
  for (const entry of mapping.tokens) {
    if (entry.status === 'N/A') {
      if (!entry.reason || entry.reason.trim().length < 10) {
        errors.push(`${entry.canonical}: N/A exige motivo (SPEC §7.1 — sem evidência = NV)`)
      }
      continue
    }
    if (!entry.siteVar) {
      errors.push(`${entry.canonical}: status ${entry.status} exige siteVar`)
      continue
    }
    const found = lookupSiteVar(entry.siteVar, entry.theme, props)
    if (found.value === undefined) {
      errors.push(`${entry.canonical}: var ${entry.siteVar} não existe em ${SCSS_PATH}`)
      continue
    }
    const resolved = resolveVar(found.value, found.themeMap, props.dark)
    const expected = entry.status === 'PARTIAL' ? entry.siteValue : entry.value
    if (!valueMatches(resolved, expected)) {
      errors.push(
        `${entry.canonical}: ${entry.siteVar} resolve para "${resolved}", esperado "${expected}" (${entry.status})`,
      )
    }
  }
  return errors
}

/** RF-02 — radiusSite (variante simétrica do site) ↔ --piano-radius-*. */
export function validateRadiusSite(catalog, scssText) {
  const errors = []
  const props = parseScssCustomProps(scssText)
  const alias = {
    8: '--piano-radius-sm',
    12: '--piano-radius-md',
    20: '--piano-radius-lg',
    full: '--piano-radius-full',
  }
  for (const [key, expected] of Object.entries(catalog.radiusSite ?? {})) {
    const siteVar = alias[key]
    const actual = siteVar ? props.dark.get(siteVar) : undefined
    if (actual === undefined || !valueMatches(actual, expected)) {
      errors.push(
        `radiusSite.${key}: esperado ${expected} em ${siteVar ?? '(sem var)'}, obtido ${actual}`,
      )
    }
  }
  return errors
}

/** Seção site do catálogo (acento AA do light — decisão de contraste embutida). */
export function validateSiteAccentSection(catalog, scssText) {
  const errors = []
  const props = parseScssCustomProps(scssText)
  const cases = [
    { key: 'accent', varName: '--site-accent', theme: 'dark' },
    { key: 'accentHover', varName: '--site-accent-hover', theme: 'dark' },
    { key: 'accentSoft', varName: '--site-accent-soft', theme: 'dark' },
    { key: 'accentTextLight', varName: '--site-accent-text', theme: 'light' },
  ]
  for (const c of cases) {
    const expected = catalog.site?.[c.key]
    if (expected === undefined) continue
    const found = lookupSiteVar(c.varName, c.theme, props)
    const resolved =
      found.value === undefined ? undefined : resolveVar(found.value, found.themeMap, props.dark)
    if (resolved === undefined || !valueMatches(resolved, expected)) {
      errors.push(
        `site.${c.key}: esperado ${expected} em ${c.varName} (${c.theme}), obtido ${resolved}`,
      )
    }
  }
  return errors
}

/** EM-8 — a camada de aliases resolve: nenhum var(--x) aponta para prop inexistente. */
export function validateAliasLayer(scssText) {
  const errors = []
  const props = parseScssCustomProps(scssText)
  for (const [name, value] of props.dark) {
    if (!name.startsWith('--piano-')) continue
    const m = /^var\((--[a-zA-Z0-9-]+)\)$/.exec(value.trim())
    if (!m) continue
    if (!props.dark.has(m[1])) {
      errors.push(`alias ${name} → ${m[1]}: alvo não definido`)
    }
  }
  return errors
}

/** EM-3 — Lighthouse mantido: a11y error >= 0.9 + job a11y-lighthouse no CI. */
export function validateLighthouseGate(lighthousercText, ciMainText) {
  const errors = []
  if (!/categories:accessibility['"]?\s*:\s*\['error'/.test(lighthousercText)) {
    errors.push('lighthouserc.cjs: categories:accessibility deixou de ser error (EM-3)')
  }
  if (!/minScore:\s*0\.9/.test(lighthousercText)) {
    errors.push('lighthouserc.cjs: accessibility minScore != 0.9 (EM-3)')
  }
  if (!/color-contrast['"]?\s*:\s*\['error'/.test(lighthousercText)) {
    errors.push('lighthouserc.cjs: audit color-contrast deixou de ser error (RF-08)')
  }
  if (!/a11y-lighthouse/.test(ciMainText)) {
    errors.push('ci-main.yml: job a11y-lighthouse ausente (EM-3)')
  }
  return errors
}

/** Conta usos reais de var(--piano-*) em app/ (evidência da camada legada). */
function countAliasUsages(root) {
  const exts = new Set(['.vue', '.scss', '.ts', '.css'])
  const usageRe = /var\(--piano-[a-zA-Z0-9-]+/g
  let usages = 0
  let files = 0
  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      if (entry === 'node_modules' || entry.startsWith('.')) continue
      const full = join(dir, entry)
      const st = statSync(full)
      if (st.isDirectory()) {
        walk(full)
      } else {
        const dot = entry.slice(entry.lastIndexOf('.'))
        if (!exts.has(dot)) continue
        const text = readFileSync(full, 'utf-8')
        const count = (text.match(usageRe) || []).length
        if (count > 0) files += 1
        usages += count
      }
    }
  }
  walk(join(root, 'app'))
  return { usages, files }
}

/** Check completo — usado pelo teste unit e pelo CI (job tokens-sync). */
export function runFullCheck({ root }) {
  const errors = []
  const scssText = readFileSync(join(root, SCSS_PATH), 'utf-8')
  const catalog = JSON.parse(readFileSync(join(root, CATALOG_PATH), 'utf-8'))
  const mapping = JSON.parse(readFileSync(join(root, MAPPING_PATH), 'utf-8'))
  const lighthousercText = readFileSync(join(root, LIGHTHOUSERC_PATH), 'utf-8')
  const ciMainText = readFileSync(join(root, CI_MAIN_PATH), 'utf-8')

  errors.push(...validateCatalogCoverage(catalog, mapping))
  errors.push(...validateTokenEntries(mapping, scssText))
  errors.push(...validateRadiusSite(catalog, scssText))
  errors.push(...validateSiteAccentSection(catalog, scssText))
  errors.push(...validateAliasLayer(scssText))
  errors.push(...validateLighthouseGate(lighthousercText, ciMainText))

  const props = parseScssCustomProps(scssText)
  const aliasUsage = countAliasUsages(root)
  const aliasDefined = [...props.dark.keys()].filter((k) => k.startsWith('--piano-')).length
  return {
    errors,
    summary: {
      catalogVersion: catalog.version,
      mappedTokens: mapping.tokens.length,
      verified: mapping.tokens.filter((t) => t.status === 'VERIFIED').length,
      partial: mapping.tokens.filter((t) => t.status === 'PARTIAL').length,
      notApplicable: mapping.tokens.filter((t) => t.status === 'N/A').length,
      aliasDefined,
      aliasUsages: aliasUsage.usages,
      aliasFiles: aliasUsage.files,
    },
  }
}

// CLI (CI: node scripts/pg021-tokens-check.mjs)
if (process.argv[1] && process.argv[1].endsWith('pg021-tokens-check.mjs')) {
  const result = runFullCheck({ root: process.cwd() })
  const s = result.summary
  console.log(`[pg021-tokens-check] catálogo v${s.catalogVersion} ↔ mapping do site`)
  console.log(
    `  tokens: ${s.mappedTokens} mapeados (${s.verified} VERIFIED, ${s.partial} PARTIAL, ${s.notApplicable} N/A)`,
  )
  console.log(
    `  aliases --piano-*: ${s.aliasDefined} definidos, ${s.aliasUsages} usos em ${s.aliasFiles} arquivos (EM-8: camada legada mapeada)`,
  )
  if (result.errors.length > 0) {
    console.error('  ERROS:')
    for (const err of result.errors) console.error('  - ' + err)
    process.exit(1)
  }
  console.log('  ✓ catálogo ↔ mapping sincronizados; Lighthouse mantido (EM-3)')
}
