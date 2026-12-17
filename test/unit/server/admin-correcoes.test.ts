import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Fatia C — proxy /api/admin/correcoes/* (SPEC editor-catalogo RF-9/RF-11).
 * Gate: sessão Firebase + GM (requireAuthContext) no site; a API revalida is_gm.
 * O Bearer do próprio GM é repassado (decided_by = GM real, nunca token de serviço).
 */

const state = vi.hoisted(() => ({
  gate: vi.fn(),
  fetch: vi.fn(),
  header: 'Bearer firebase-id-token',
  body: {} as Record<string, unknown>,
  query: {} as Record<string, unknown>,
  params: {} as Record<string, string>,
}))

vi.stubGlobal('defineEventHandler', <T>(h: T) => h)
vi.stubGlobal('createError', (o: Record<string, unknown>) =>
  Object.assign(new Error(String(o.statusMessage)), o),
)
vi.stubGlobal('getHeader', () => state.header)
vi.stubGlobal('readBody', async () => state.body)
vi.stubGlobal('getQuery', () => state.query)
vi.stubGlobal('getRouterParam', (_e: unknown, n: string) => state.params[n])
vi.stubGlobal('useRuntimeConfig', () => ({
  public: { pianoApiBase: 'https://api.test/' },
}))
vi.stubGlobal('$fetch', state.fetch)
vi.mock('@@/server/utils/auth', () => ({ requireAuthContext: state.gate }))

import {
  decideCorrecao,
  getCorrecao,
  listCorrecoes,
  MIN_REASON,
} from '@@/server/utils/correcoes-proxy'
import listHandler from '@@/server/api/admin/correcoes/index.get'
import detailHandler from '@@/server/api/admin/correcoes/[id].get'
import decideHandler from '@@/server/api/admin/correcoes/[id]/decide.post'

const event = {} as never

beforeEach(() => {
  vi.clearAllMocks()
  state.header = 'Bearer firebase-id-token'
  state.body = {}
  state.query = {}
  state.params = { id: '7' }
  state.gate.mockResolvedValue({ uid: 'u1', email: 'gm@x.org', member: { gm: true } })
})

describe('gate (RF-11 fail-closed)', () => {
  it('403 sem role: gate nega e a API nunca é chamada (lista, detalhe e decisão)', async () => {
    state.gate.mockRejectedValue(Object.assign(new Error('Forbidden'), { statusCode: 403 }))
    state.body = { decision: 'approved' }
    await expect(listHandler(event)).rejects.toMatchObject({ statusCode: 403 })
    await expect(detailHandler(event)).rejects.toMatchObject({ statusCode: 403 })
    await expect(decideHandler(event)).rejects.toMatchObject({ statusCode: 403 })
    expect(state.fetch).not.toHaveBeenCalled()
  })

  it('401 sem token propaga e não chama a API', async () => {
    state.gate.mockRejectedValue(Object.assign(new Error('Unauthorized'), { statusCode: 401 }))
    await expect(listHandler(event)).rejects.toMatchObject({ statusCode: 401 })
    expect(state.fetch).not.toHaveBeenCalled()
  })
})

describe('lista (RF-9)', () => {
  it('chama GET /v1/custom/edits?status=published com o Bearer do GM e base sem barra dupla', async () => {
    state.fetch.mockResolvedValue({ edits: [] })
    await listHandler(event)
    const [url, opts] = state.fetch.mock.calls[0]!
    expect(url).toBe('https://api.test/v1/custom/edits?status=published')
    expect(opts.headers.Authorization).toBe('Bearer firebase-id-token')
  })

  it('ordena mais antigas primeiro, calcula contador e idade da mais antiga', async () => {
    const now = Date.parse('2026-12-17T12:00:00Z')
    vi.spyOn(Date, 'now').mockReturnValue(now)
    state.fetch.mockResolvedValue({
      edits: [
        { id: 2, musicId: 10, displayName: 'B', createdAt: '2026-12-16T12:00:00Z' },
        { id: 1, musicId: 11, displayName: 'A', createdAt: '2026-12-10T12:00:00Z' },
      ],
    })
    const res = await listHandler(event)
    expect(res.edits.map((e: { id: number }) => e.id)).toEqual([1, 2])
    expect(res.count).toBe(2)
    expect(res.oldestAgeDays).toBe(7)
    vi.restoreAllMocks()
  })

  it('agrupa concorrentes da mesma música (>=2 published)', async () => {
    state.fetch.mockResolvedValue({
      edits: [
        { id: 1, musicId: 10, createdAt: '2026-12-10T00:00:00Z' },
        { id: 2, musicId: 11, createdAt: '2026-12-11T00:00:00Z' },
        { id: 3, musicId: 10, createdAt: '2026-12-12T00:00:00Z' },
      ],
    })
    const res = await listHandler(event)
    expect(res.conflicts).toEqual([{ musicId: 10, ids: [1, 3] }])
    expect(res.edits.find((e: { id: number }) => e.id === 2).conflict).toBe(false)
    expect(res.edits.find((e: { id: number }) => e.id === 1).conflict).toBe(true)
  })

  it('fila vazia: contador 0 e idade null', async () => {
    state.fetch.mockResolvedValue({ edits: [] })
    const res = await listHandler(event)
    expect(res).toMatchObject({ count: 0, oldestAgeDays: null, conflicts: [] })
  })

  it('erro da API vira erro explícito (nunca lista vazia silenciosa)', async () => {
    state.fetch.mockRejectedValue({ status: 503, data: { error: 'down' } })
    await expect(listHandler(event)).rejects.toMatchObject({ statusCode: 502 })
  })
})

describe('detalhe', () => {
  it('combina /public e /history do mesmo id', async () => {
    state.fetch
      .mockResolvedValueOnce({ id: 7, official: [], proposed: [] })
      .mockResolvedValueOnce({ history: [{ status: 'approved' }] })
    const res = await detailHandler(event)
    expect(state.fetch.mock.calls.map((c) => c[0])).toEqual([
      'https://api.test/v1/custom/edits/7/public',
      'https://api.test/v1/custom/edits/7/history',
    ])
    expect(res.history).toEqual([{ status: 'approved' }])
    expect(res.id).toBe(7)
  })

  it('id não numérico → 400 sem chamar a API', async () => {
    state.params = { id: '../x' }
    await expect(detailHandler(event)).rejects.toMatchObject({ statusCode: 400 })
    expect(state.fetch).not.toHaveBeenCalled()
  })

  it('404 da API é preservado; 5xx vira 502', async () => {
    state.fetch.mockRejectedValueOnce({ status: 404 })
    await expect(detailHandler(event)).rejects.toMatchObject({ statusCode: 404 })
    state.fetch.mockRejectedValueOnce({ status: 500 })
    await expect(detailHandler(event)).rejects.toMatchObject({ statusCode: 502 })
  })
})

describe('decisão (aprovar/rejeitar)', () => {
  it('aprovar propaga decision + othersReason e devolve ok', async () => {
    state.body = { decision: 'approved', othersReason: 'Outra equivalente foi escolhida' }
    state.fetch.mockResolvedValue({ ok: true })
    const res = await decideHandler(event)
    const [url, opts] = state.fetch.mock.calls[0]!
    expect(url).toBe('https://api.test/v1/custom/edits/7/decide')
    expect(opts.method).toBe('POST')
    expect(opts.headers.Authorization).toBe('Bearer firebase-id-token')
    expect(opts.body).toEqual({
      decision: 'approved',
      othersReason: 'Outra equivalente foi escolhida',
    })
    expect(res).toEqual({ ok: true })
  })

  it('rejeitar propaga o motivo público', async () => {
    state.body = { decision: 'rejected', reason: 'Tempo da estrofe 3 está errado' }
    state.fetch.mockResolvedValue({ ok: true })
    await decideHandler(event)
    expect(state.fetch.mock.calls[0]![1].body).toEqual({
      decision: 'rejected',
      reason: 'Tempo da estrofe 3 está errado',
    })
  })

  it(`rejeitar com motivo < ${MIN_REASON} chars → 422 local sem chamar a API`, async () => {
    state.body = { decision: 'rejected', reason: '  curto  ' }
    await expect(decideHandler(event)).rejects.toMatchObject({ statusCode: 422 })
    state.body = { decision: 'rejected' }
    await expect(decideHandler(event)).rejects.toMatchObject({ statusCode: 422 })
    expect(state.fetch).not.toHaveBeenCalled()
  })

  it('decision inválida → 400 sem chamar a API', async () => {
    state.body = { decision: 'maybe' }
    await expect(decideHandler(event)).rejects.toMatchObject({ statusCode: 400 })
    expect(state.fetch).not.toHaveBeenCalled()
  })

  it('erro da API NÃO vira sucesso: 403 self-decision, 404, 422 preservados; 5xx → 502', async () => {
    state.body = { decision: 'approved' }
    state.fetch.mockRejectedValueOnce({ status: 403, data: { error: 'self-decision' } })
    await expect(decideHandler(event)).rejects.toMatchObject({
      statusCode: 403,
      statusMessage: 'self-decision',
    })
    state.fetch.mockRejectedValueOnce({ status: 404, data: { error: 'edit not found' } })
    await expect(decideHandler(event)).rejects.toMatchObject({ statusCode: 404 })
    state.fetch.mockRejectedValueOnce({ status: 422, data: { error: 'reason too short' } })
    await expect(decideHandler(event)).rejects.toMatchObject({ statusCode: 422 })
    state.fetch.mockRejectedValueOnce({ status: 500, data: { error: 'internal error' } })
    await expect(decideHandler(event)).rejects.toMatchObject({ statusCode: 502 })
    state.fetch.mockRejectedValueOnce(new Error('ECONNREFUSED'))
    await expect(decideHandler(event)).rejects.toMatchObject({ statusCode: 502 })
  })

  it('resposta 200 sem ok:true da API → 502 (nunca ok:true silencioso)', async () => {
    state.body = { decision: 'approved' }
    state.fetch.mockResolvedValue({})
    await expect(decideHandler(event)).rejects.toMatchObject({ statusCode: 502 })
  })
})

describe('utilitários puros', () => {
  it('listCorrecoes/getCorrecao/decideCorrecao exigem Bearer', async () => {
    await expect(listCorrecoes('', 'https://api.test')).rejects.toMatchObject({ statusCode: 401 })
    await expect(getCorrecao('', 1, 'https://api.test')).rejects.toMatchObject({ statusCode: 401 })
    await expect(
      decideCorrecao('', 1, { decision: 'approved' }, 'https://api.test'),
    ).rejects.toMatchObject({ statusCode: 401 })
  })
})
