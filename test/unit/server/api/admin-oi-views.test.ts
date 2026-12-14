import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.stubGlobal('defineEventHandler', <T>(handler: T) => handler)
vi.stubGlobal('setHeader', vi.fn())
vi.stubGlobal('createError', (opts: { statusCode: number; statusMessage: string }) => opts)
vi.stubGlobal(
  'getRouterParam',
  (event: { params: Record<string, string> }, name: string) => event.params?.[name],
)

// Import dinâmico frio do módulo (resetModules) pode exceder o default de 5s.
vi.setConfig({ testTimeout: 15_000 })

const g = globalThis as Record<string, unknown>

/** Handler importa requireMiRole/categoriasParaRole EXPLICITAMENTE ⇒ vi.mock. */
vi.mock('../../../../server/utils/pg018/rbac', async (importOriginal) => {
  const actual = (await importOriginal()) as {
    MI_CATEGORY_ROLES: Record<string, string[]>
    categoriasParaRole: (role: string) => string[]
  }
  return {
    ...actual,
    requireMiRole: vi.fn(async (_event: unknown, categoria?: string) => {
      const role = g.__viewsRole as string | undefined
      if (!role) throw Object.assign(new Error('forbidden'), { statusCode: 403 })
      if (categoria !== undefined && !actual.MI_CATEGORY_ROLES[categoria]?.includes(role)) {
        throw Object.assign(new Error('forbidden'), { statusCode: 403 })
      }
      return { uid: 'uid', role }
    }),
  }
})

/**
 * Contrato das vistas MI (bateria §5 item 2): fonte/estado/as of por painel +
 * RBAC server-side nas rotas (EM-1: chamada direta ⇒ 403 sem a função).
 * A matriz REAL (§3.3 por função) é exercida em pg018-rbac.test.ts.
 */
describe('server/api/admin/oi/views.get.ts (handler)', () => {
  beforeEach(() => {
    vi.resetModules()
    g.__viewsRole = 'owner'
  })

  const event = () => ({ headers: {}, node: { req: { headers: {} } } }) as never

  it('403 quando o gate nega (EM-1a — chamada direta sem função)', async () => {
    g.__viewsRole = undefined
    const { default: handler } = await import('../../../../server/api/admin/oi/views.get')
    await expect(handler(event())).rejects.toMatchObject({ statusCode: 403 })
  })

  it('owner ⇒ 10 categorias com indicadores do catálogo (RF-02: catálogo fechado)', async () => {
    const { default: handler } = await import('../../../../server/api/admin/oi/views.get')
    const result = (await handler(event())) as {
      role: string
      categorias: Array<{ id: string; indicadores: unknown[] }>
    }
    expect(result.role).toBe('owner')
    expect(result.categorias).toHaveLength(10)
    for (const cat of result.categorias) {
      expect(cat.indicadores.length).toBeGreaterThan(0)
    }
  })

  it('ops ⇒ exatamente as 4 categorias do escopo §3.3', async () => {
    g.__viewsRole = 'ops'
    const { default: handler } = await import('../../../../server/api/admin/oi/views.get')
    const result = (await handler(event())) as { categorias: Array<{ id: string }> }
    expect(result.categorias.map((c) => c.id).sort()).toEqual(
      ['engineering-quality', 'operational-health', 'releases', 'repository-health'].sort(),
    )
  })

  it('legal ⇒ apenas security-compliance', async () => {
    g.__viewsRole = 'legal'
    const { default: handler } = await import('../../../../server/api/admin/oi/views.get')
    const result = (await handler(event())) as { categorias: Array<{ id: string }> }
    expect(result.categorias.map((c) => c.id)).toEqual(['security-compliance'])
  })
})

describe('server/api/admin/oi/views/[categoria].get.ts (handler)', () => {
  beforeEach(() => {
    vi.resetModules()
    process.env.VITEST = 'true'
    g.__viewsRole = 'owner'
  })

  const eventOf = (categoria: string) =>
    ({ headers: {}, params: { categoria }, node: { req: { headers: {} } } }) as never

  it('403 quando a categoria não é autorizada para a função (EM-1a/c)', async () => {
    g.__viewsRole = 'dev'
    const { default: handler } =
      await import('../../../../server/api/admin/oi/views/[categoria].get')
    await expect(handler(eventOf('operational-health'))).rejects.toMatchObject({ statusCode: 403 })
  })

  it('403 para categoria fora do catálogo (não bypass — EM-1d)', async () => {
    const { default: handler } =
      await import('../../../../server/api/admin/oi/views/[categoria].get')
    await expect(handler(eventOf('nao-existe'))).rejects.toMatchObject({ statusCode: 403 })
  })

  it('200: painel com fonte/as of por indicador (contrato §5-2: fonte/estado/as of)', async () => {
    const { default: handler } =
      await import('../../../../server/api/admin/oi/views/[categoria].get')
    const result = (await handler(eventOf('milestones'))) as {
      id: string
      nome: string
      asOf: string
      fonteNome: string
      indicadores: Array<{
        estado: string
        motivo?: string
        asOf: string
        fonteNome: string
        freshness: string
        limiteCobertura: string
      }>
      versaoSpec: string
    }
    expect(result.id).toBe('milestones')
    expect(result.versaoSpec).toBe('1.1.0')
    expect(result.asOf).toBeTruthy()
    for (const ind of result.indicadores) {
      // Fontes vivas degradam em vitest (EM-2) — estado pendente com motivo
      expect(['ok', 'pendente']).toContain(ind.estado)
      const motivo: string | undefined = ind.motivo
      if (ind.estado === 'pendente') {
        expect(motivo ?? '').toMatch(/^pendente de fonte/)
      }
      expect(ind.asOf).toBeTruthy()
      expect(ind.fonteNome).toBeTruthy()
      expect(ind.freshness).toBeTruthy()
      expect(ind.limiteCobertura).toBeTruthy()
    }
  })
})
