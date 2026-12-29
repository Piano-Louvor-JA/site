import { describe, expect, it } from 'vitest'
import { friendlyError } from '../../../app/utils/friendly-error'

// Produção NUNCA mostra erro cru ao usuário: URL interna, status HTTP, stack ou JSON da API.
// O helper devolve uma chave i18n estável por categoria; a tela traduz.
// Em DEVMODE (isDev=true) o erro cru passa: é diagnóstico útil para quem desenvolve.
const fetchErr = (msg: string, status?: number, data?: unknown) =>
  Object.assign(new Error(msg), { statusCode: status, status, data })

describe('friendlyError — modo dev (diagnóstico cru permitido)', () => {
  it('devolve a mensagem original, com URL e status', () => {
    const raw = '[GET] "http://localhost:3199/v1/custom/members/me": 500 Internal Server Error'
    expect(friendlyError(fetchErr(raw, 500), { dev: true })).toBe(raw)
  })

  it('erro sem mensagem cai na chave amigável mesmo em dev', () => {
    expect(friendlyError(undefined, { dev: true })).toBe('errors.generic')
    expect(friendlyError(new Error(''), { dev: true })).toBe('errors.generic')
  })

  it('código de domínio conhecido continua amigável em dev (UI trata)', () => {
    expect(friendlyError(fetchErr('x', 403, { error: 'publish-suspended' }), { dev: true })).toBe(
      'errors.publishSuspended',
    )
  })
})

describe('friendlyError — produção (padrão)', () => {
  it('500 do $fetch (o caso real): não vaza URL nem status', () => {
    const e = fetchErr(
      '[GET] "http://localhost:3199/v1/custom/members/me": 500 Internal Server Error',
      500,
    )
    expect(friendlyError(e)).toBe('errors.server')
  })

  it.each([
    [200, 'errors.generic'],
    [399, 'errors.generic'],
    [500, 'errors.server'],
    [502, 'errors.server'],
    [503, 'errors.server'],
    [401, 'errors.unauthorized'],
    [403, 'errors.forbidden'],
    [404, 'errors.notFound'],
    [429, 'errors.rateLimited'],
    [422, 'errors.invalid'],
    [400, 'errors.invalid'],
  ])('status %i → %s', (status, key) => {
    expect(friendlyError(fetchErr('x', status))).toBe(key)
  })

  it('sem resposta (API fora do ar / rede): errors.network', () => {
    expect(
      friendlyError(new TypeError('[GET] "https://api.x/v1": <no response> Failed to fetch')),
    ).toBe('errors.network')
    expect(friendlyError(new Error('NetworkError when attempting to fetch resource.'))).toBe(
      'errors.network',
    )
  })

  it('erro desconhecido cai no genérico, nunca na mensagem original', () => {
    expect(friendlyError(new Error('SQLITE_CONSTRAINT: stack at foo.js:10'))).toBe('errors.generic')
    expect(friendlyError('qualquer coisa')).toBe('errors.generic')
    expect(friendlyError(undefined)).toBe('errors.generic')
    expect(friendlyError(null)).toBe('errors.generic')
  })

  it('usa o status de e.response quando statusCode não existe', () => {
    const e = Object.assign(new Error('x'), { response: { status: 403 } })
    expect(friendlyError(e)).toBe('errors.forbidden')
  })

  it('nunca devolve texto que contenha http, localhost, stack ou número de porta', () => {
    const inputs = [
      fetchErr('[GET] "http://localhost:3199/x": 500 Internal Server Error', 500),
      new Error('at Object.<anonymous> (/srv/app.js:10:5)'),
      new TypeError('Failed to fetch http://10.0.0.5:3000'),
    ]
    for (const i of inputs) {
      expect(friendlyError(i)).toMatch(/^errors\.[a-zA-Z]+$/)
    }
  })

  it('detalhe de domínio explícito da API (data.error conhecido) não é perdido', () => {
    const e = fetchErr('x', 403, { error: 'publish-suspended' })
    expect(friendlyError(e)).toBe('errors.publishSuspended')
    expect(friendlyError(fetchErr('x', 409, { error: 'already-decided' }))).toBe(
      'errors.alreadyDecided',
    )
    expect(friendlyError(fetchErr('x', 403, { error: 'conflict-of-interest' }))).toBe(
      'errors.conflictOfInterest',
    )
  })

  it('código de domínio desconhecido NÃO é ecoado', () => {
    expect(friendlyError(fetchErr('x', 500, { error: 'SELECT * FROM users' }))).toBe(
      'errors.server',
    )
  })
})
