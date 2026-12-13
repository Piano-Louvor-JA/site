import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { buildProjection, resetPg017Memory } from '../../../server/utils/pg017/projection'

/** SPEC-PG017 FROZEN v1.1.0 — RF-07/RF-08/RF-09 + Emenda 1 §12 EM-2/EM-3 (bateria da camada de projeção). */

function makeFetch(map: Record<string, unknown>, failures: string[] = []) {
  return vi.fn(async (url: string) => {
    if (failures.some((f) => url.includes(f))) {
      throw new Error('boom fonte')
    }
    for (const key of Object.keys(map)) {
      if (url.includes(key)) return map[key]
    }
    throw new Error(`no fixture for ${url}`)
  })
}

const GITHUB_RUNS = {
  workflow_runs: [
    {
      id: 1,
      status: 'completed',
      conclusion: 'success',
      head_sha: 'abc',
      created_at: '2026-12-10T00:00:00Z',
    },
  ],
  total_count: 1,
}
const GITHUB_PRS = [
  { number: 8, state: 'open', updated_at: '2026-10-01T00:00:00Z', user: { login: 'internal' } },
  { number: 9, state: 'open', updated_at: '2026-12-12T00:00:00Z', user: { login: 'internal' } },
]
const GITHUB_RELEASES = [{ tag_name: 'v1.20.0', published_at: '2026-12-05T00:00:00Z' }]
const MCP_HEALTHZ = { status: 'ok', name: 'piano-context-mcp', uptime_s: 5978, tools: 46 }

describe('projeção OI — contrato por categoria (RF-07/RF-08/RF-09)', () => {
  beforeEach(() => {
    resetPg017Memory()
    vi.useFakeTimers({ now: new Date('2026-12-13T12:00:00Z') })
  })
  afterEach(() => vi.useRealTimers())

  it('cada painel de categoria carrega `as of <ts> · fonte <nome>` (RF-08)', async () => {
    const p = await buildProjection({
      fetchImpl: makeFetch({ 'api.github.com': GITHUB_RUNS, 'sslip.io/healthz': MCP_HEALTHZ }),
    })
    for (const painel of p.paineis) {
      expect(painel.asOf).toBe('2026-12-13T12:00:00.000Z')
      expect(painel.fonteNome.trim()).not.toBe('')
    }
  })

  it('fonte viva MCP projeta valor real com limite de cobertura (RF-09)', async () => {
    const p = await buildProjection({ fetchImpl: makeFetch({ 'sslip.io/healthz': MCP_HEALTHZ }) })
    const mcp = p.paineis
      .find((c) => c.id === 'agentic-engineering')!
      .indicadores.find((i) => i.id.startsWith('mcp-healthz'))
    expect(mcp!.estado).toBe('ok')
    expect(mcp!.valor).toEqual(MCP_HEALTHZ)
    expect(mcp!.limiteCobertura).toContain('boot')
  })

  it('EM-3: fonte GitHub ausente ⇒ pendente com motivo, NUNCA valor default/zero', async () => {
    const p = await buildProjection({
      fetchImpl: makeFetch({ 'sslip.io/healthz': MCP_HEALTHZ }, ['api.github.com']),
    })
    const gh = p.paineis.flatMap((c) => c.indicadores).filter((i) => i.fonteKind === 'github')
    expect(gh.length).toBeGreaterThan(0)
    for (const ind of gh) {
      expect(ind.estado).toBe('pendente')
      expect(ind.valor).toBeUndefined()
      expect(ind.motivo).toContain('pendente de fonte')
    }
  })

  it('EM-3: fontes bloqueadas por design (D6/A4/vault) ficam pendente com motivo da SPEC', async () => {
    const p = await buildProjection({ fetchImpl: makeFetch({}) })
    const flat = p.paineis.flatMap((c) => c.indicadores).filter((i) => i.estado === 'pendente')
    const motivos = flat.map((i) => i.motivo!).join(' | ')
    expect(motivos).toContain('D6')
    expect(motivos).toContain('A4')
  })

  it('latência medida por fonte e documentada (EM-2)', async () => {
    const p = await buildProjection({
      fetchImpl: makeFetch({ 'api.github.com': GITHUB_RUNS, 'sslip.io/healthz': MCP_HEALTHZ }),
    })
    expect(p.latenciasMs.length).toBeGreaterThan(0)
    for (const l of p.latenciasMs) {
      expect(l.fonteNome).toBeTruthy()
      expect(l.ms).toBeGreaterThanOrEqual(0)
    }
    expect(p.geradoEm).toBe('2026-12-13T12:00:00.000Z')
  })
})

describe('projeção OI — bateria EM-2 (timeout, isolamento, degradação)', () => {
  beforeEach(() => {
    resetPg017Memory()
    vi.useFakeTimers({ now: new Date('2026-12-13T12:00:00Z') })
  })
  afterEach(() => vi.useRealTimers())

  it('EM-2: timeout por fonte não derruba a projeção (fonte lenta ⇒ pendente — timeout)', async () => {
    const never: typeof fetch = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () =>
          reject(Object.assign(new Error('aborted'), { name: 'AbortError' })),
        )
      })) as never
    const pending = buildProjection({ fetchImpl: never, timeoutMs: 50 })
    await vi.advanceTimersByTimeAsync(100) // dispara os timeouts de 50ms
    const p = await pending
    expect(p.paineis.length).toBe(10)
    const mcp = p.paineis.find((c) => c.id === 'agentic-engineering')!.indicadores[0]
    expect(mcp.estado).toBe('pendente')
    expect(mcp.motivo).toContain('timeout')
  })

  it('EM-2: falha de UMA fonte não contamina a outra (erros isolados entre fontes)', async () => {
    const impl = makeFetch({ 'sslip.io/healthz': MCP_HEALTHZ }, ['api.github.com'])
    const p = await buildProjection({ fetchImpl: impl })
    const mcp = p.paineis
      .find((c) => c.id === 'agentic-engineering')!
      .indicadores.find((i) => i.id.startsWith('mcp-healthz'))
    const gh = p.paineis.flatMap((c) => c.indicadores).filter((i) => i.fonteKind === 'github')
    expect(mcp!.estado).toBe('ok') // fonte B segue viva
    for (const ind of gh) expect(ind.estado).toBe('pendente') // fonte A degradada por indicador
  })

  it('EM-2: PRs stale >30d contados a partir de updated_at (não zero default)', async () => {
    const impl = makeFetch({
      '/pulls?': GITHUB_PRS,
      '/actions/runs': GITHUB_RUNS,
      '/releases?': GITHUB_RELEASES,
      'sslip.io/healthz': MCP_HEALTHZ,
    })
    const p = await buildProjection({ fetchImpl: impl })
    const stale = p.paineis
      .find((c) => c.id === 'repository-health')!
      .indicadores.find((i) => i.id === 'prs-stale')
    expect(stale!.estado).toBe('ok')
    expect(stale!.valor).toMatchObject({ api: { totalAbertos: 2, stale30d: 1, stale: [8] } })
  })
})
