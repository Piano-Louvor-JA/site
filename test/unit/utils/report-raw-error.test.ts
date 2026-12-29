import { describe, expect, it, vi, beforeEach } from 'vitest'

/**
 * O erro cru é ouro para diagnóstico (dev e relatórios). Produção NÃO o mostra ao usuário,
 * mas ele NUNCA se perde: vai inteiro para a telemetria (Glitchtip), com a tela amigável.
 */
const captured = vi.hoisted(() => [] as unknown[])
const sentryOn = vi.hoisted(() => ({ value: true }))
vi.mock('@sentry/browser', () => ({
  captureException: (e: unknown, ctx?: unknown) => {
    if (!sentryOn.value) throw new Error('sentry off')
    captured.push({ e, ctx })
  },
}))

import { reportRawError } from '../../../app/utils/report-raw-error'

const RAW = '[GET] "http://localhost:3199/v1/custom/members/me": 500 Internal Server Error'
const err = () => Object.assign(new Error(RAW), { statusCode: 500, data: { error: 'boom' } })

beforeEach(() => {
  captured.length = 0
  sentryOn.value = true
})

describe('reportRawError — o erro cru vai para o relatório', () => {
  it('reports a circular error value without breaking the page', async () => {
    const circular: Record<string, unknown> = {}
    circular.self = circular
    await reportRawError(circular, { where: 'test', dsn: 'https://k@g/1' })
    expect(captured).toHaveLength(1)
    expect((captured[0] as { e: Error }).e.message).toBe('[object Object]')
  })
  it('com DSN: captura o erro ORIGINAL (mensagem com URL e status) e a origem', async () => {
    await reportRawError(err(), { where: 'minha-area', dsn: 'https://k@glitchtip/1' })
    expect(captured).toHaveLength(1)
    const c = captured[0] as { e: Error; ctx: { tags: Record<string, string> } }
    expect(c.e.message).toBe(RAW)
    expect(c.ctx.tags.where).toBe('minha-area')
    expect(c.ctx.tags.status).toBe('500')
  })

  it('sem DSN: não faz nada (nenhuma rede, nenhum evento)', async () => {
    await reportRawError(err(), { where: 'x', dsn: '' })
    expect(captured).toHaveLength(0)
  })

  it('telemetria nunca quebra a tela: falha do SDK é engolida', async () => {
    sentryOn.value = false
    await expect(
      reportRawError(err(), { where: 'x', dsn: 'https://k@g/1' }),
    ).resolves.toBeUndefined()
  })

  it('não anexa token, cabeçalhos nem corpo da requisição', async () => {
    const e = Object.assign(new Error(RAW), {
      statusCode: 500,
      request: 'x',
      options: { headers: { Authorization: 'Bearer SEGREDO' }, body: '{"senha":"x"}' },
    })
    await reportRawError(e, { where: 'x', dsn: 'https://k@g/1' })
    const c = captured[0] as { ctx: Record<string, unknown> }
    expect(JSON.stringify(c.ctx)).not.toMatch(/SEGREDO|senha|Authorization/)
  })

  it('erro que não é Error (string/objeto) também é relatado sem estourar', async () => {
    await reportRawError('falhou', { where: 'x', dsn: 'https://k@g/1' })
    await reportRawError({ foo: 1 }, { where: 'x', dsn: 'https://k@g/1' })
    expect(captured).toHaveLength(2)
  })
})
