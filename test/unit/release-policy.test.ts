import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const config = JSON.parse(readFileSync('.releaserc.json', 'utf8'))
const options = config.plugins[0][1]
const requireRelease = createRequire(import.meta.resolve('semantic-release'))
const analyzerUrl = pathToFileURL(requireRelease.resolve('@semantic-release/commit-analyzer')).href
const { analyzeCommits } = await import(/* @vite-ignore */ analyzerUrl)
const logger = { log: () => undefined }

function analyze(hash: string, message: string) {
  return analyzeCommits(options, { cwd: process.cwd(), commits: [{ hash, message }], logger })
}

describe('release patch v1.20.1', () => {
  const promotionRules = options.releaseRules.filter((rule: { hash?: string }) => rule.hash)

  it('limita a exceção patch aos sete hashes completos desta promoção', () => {
    expect(promotionRules).toHaveLength(7)
    for (const rule of promotionRules) {
      expect(rule).toMatchObject({ type: 'feat', release: 'patch' })
      expect(rule.hash).toMatch(/^[0-9a-f]{40}$/)
    }
  })

  it.each(promotionRules)('classifica o commit autorizado $hash como patch', async ({ hash }) => {
    expect(await analyze(hash, 'feat(admin): nova funcionalidade desta entrega')).toBe('patch')
  })

  it('preserva minor para uma funcionalidade futura', async () => {
    expect(await analyze('f'.repeat(40), 'feat(admin): funcionalidade futura')).toBe('minor')
  })

  it('preserva major para uma funcionalidade futura incompatível', async () => {
    expect(await analyze('f'.repeat(40), 'feat(api)!: altera o contrato')).toBe('major')
  })

  it('preserva patch para correções futuras', async () => {
    expect(await analyze('f'.repeat(40), 'fix(admin): corrige a navegação')).toBe('patch')
  })
})
