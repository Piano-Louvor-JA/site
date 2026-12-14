import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.stubGlobal('defineEventHandler', <T>(handler: T) => handler)
vi.stubGlobal('setHeader', vi.fn())
vi.stubGlobal('createError', (opts: { statusCode: number; statusMessage: string }) => opts)

// Import dinâmico frio do módulo (resetModules) pode exceder o default de 5s.
vi.setConfig({ testTimeout: 15_000 })

const g = globalThis as Record<string, unknown>

/** Handler importa requireMiRole EXPLICITAMENTE ⇒ vi.mock do módulo (não stubGlobal). */
vi.mock('../../../../server/utils/pg018/rbac', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../server/utils/pg018/rbac')>()),
  requireMiRole: vi.fn(async () => {
    if (g.__projRole === 'reject401') {
      throw Object.assign(new Error('unauth'), { statusCode: 401 })
    }
    if (!g.__projRole) {
      throw Object.assign(new Error('forbidden'), { statusCode: 403 })
    }
    return { uid: 'uid', role: g.__projRole }
  }),
}))

/** Handler da rota de projeção OI — RBAC MI (EM-1) fail-closed. */
describe('server/api/admin/oi/projection.get.ts (handler)', () => {
  beforeEach(() => {
    vi.resetModules()
    process.env.VITEST = 'true'
    g.__projRole = 'owner'
  })

  it('401 quando o gate rejeita sem token (fail-closed)', async () => {
    g.__projRole = 'reject401'
    const { default: handler } = await import('../../../../server/api/admin/oi/projection.get')
    await expect(
      handler({ headers: {}, node: { req: { headers: {} } } } as never),
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('403 quando gm válido mas sem função MI (EM-1a — gate elevado, sem bypass)', async () => {
    g.__projRole = undefined
    const { default: handler } = await import('../../../../server/api/admin/oi/projection.get')
    await expect(
      handler({ headers: {}, node: { req: { headers: {} } } } as never),
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('200 com 10 painéis quando autorizado por função', async () => {
    const { default: handler } = await import('../../../../server/api/admin/oi/projection.get')
    const result = await handler({ headers: {}, node: { req: { headers: {} } } } as never)
    expect(result.paineis).toHaveLength(10)
    expect(result.geradoEm).toBeTruthy()
  })

  it.each(['owner', 'ops', 'dev', 'legal', 'auditor'] as const)(
    'a projeção bruta só retorna categorias autorizadas para %s',
    async (role) => {
      g.__projRole = role
      const { categoriasParaRole } = await import('../../../../server/utils/pg018/rbac')
      const { default: handler } = await import('../../../../server/api/admin/oi/projection.get')
      const result = await handler({ headers: {}, node: { req: { headers: {} } } } as never)
      expect(result.paineis.map((painel) => painel.id).sort()).toEqual(
        categoriasParaRole(role).sort(),
      )
      expect(setHeader).toHaveBeenCalledWith(
        expect.anything(),
        'cache-control',
        'private, no-store',
      )
    },
  )
})
