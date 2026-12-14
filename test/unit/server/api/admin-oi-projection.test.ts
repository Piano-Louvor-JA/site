import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.stubGlobal('defineEventHandler', <T>(handler: T) => handler)
vi.stubGlobal('setHeader', vi.fn())
vi.stubGlobal('createError', (opts: { statusCode: number; statusMessage: string }) => opts)

/** Handler da rota de projeção OI — aut fail-closed (padrão das /api/admin/*). */
describe('server/api/admin/oi/projection.get.ts (handler)', () => {
  beforeEach(() => {
    vi.resetModules()
    process.env.VITEST = 'true'
  })

  it('401 quando requireAuth rejeita (fail-closed)', async () => {
    vi.stubGlobal(
      'requireAuth',
      vi.fn(async () => {
        throw Object.assign(new Error('unauth'), { statusCode: 401 })
      }),
    )
    const { default: handler } = await import('../../../../server/api/admin/oi/projection.get')
    await expect(
      handler({ headers: {}, node: { req: { headers: {} } } } as never),
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('200 com 10 painéis quando autenticado', async () => {
    vi.stubGlobal(
      'requireAuth',
      vi.fn(async () => 'uid'),
    )
    const { default: handler } = await import('../../../../server/api/admin/oi/projection.get')
    const result = await handler({ headers: {}, node: { req: { headers: {} } } } as never)
    expect(result.paineis).toHaveLength(10)
    expect(result.geradoEm).toBeTruthy()
  })
})
