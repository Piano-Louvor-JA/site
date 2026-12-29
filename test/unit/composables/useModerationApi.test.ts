import { describe, expect, it, vi, beforeEach } from 'vitest'

/**
 * SPEC F5 — cliente tipado das rotas de moderação (A2/A3 da API). Regras:
 *  - Bearer do Firebase (mesma sessão do /auth/me), X-Tenant fixo;
 *  - parecer propaga decision+note+coc_item; motivo/lote propagam;
 *  - erro da API NUNCA vira sucesso: rejeita preservando status+code;
 *  - validação client-side (motivo ≥10, parecer ≥20, lote ≤50) ANTES da rede.
 */
const fetchMock = vi.fn()
vi.stubGlobal('$fetch', fetchMock)
const userRef = { value: { getIdToken: vi.fn(async () => 'tok-9') } as unknown }
vi.mock('~/composables/useFirebaseAuth', () => ({
  useFirebaseAuth: () => ({ user: userRef }),
}))

const load = async () => (await import('~/composables/useModerationApi')).useModerationApi()
const apiErr = (status: number, error: string) =>
  Object.assign(new Error(error), { status, statusCode: status, data: { error } })

describe('useModerationApi', () => {
  beforeEach(() => {
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { pianoApiBase: 'https://api.test/' } }))
    fetchMock.mockReset()
    userRef.value = { getIdToken: vi.fn(async () => 'tok-9') }
  })

  it('reads details, own decisions and audit including empty responses', async () => {
    const api = await load()
    fetchMock.mockResolvedValueOnce({ id: 12 })
    expect(await api.getCaseDetail(12)).toEqual({ id: 12 })
    expect(fetchMock.mock.calls[0][0]).toContain('/moderation/12')
    for (const read of [api.getMine, api.getAudit]) {
      fetchMock.mockResolvedValueOnce({ items: [{ id: 1 }] })
      expect(await read()).toEqual([{ id: 1 }])
      fetchMock.mockResolvedValueOnce({})
      expect(await read()).toEqual([])
    }
  })

  it.each([
    [{ statusCode: 422, response: { _data: { error: 'invalid' } } }, 422, 'invalid'],
    [{ response: { status: 502 } }, 502, 'request-failed'],
    [new Error('offline'), 0, 'request-failed'],
  ])('preserves errors from alternate fetch response shapes', async (failure, status, code) => {
    fetchMock.mockRejectedValueOnce(failure)
    await expect((await load()).getMine()).rejects.toMatchObject({ status, code })
  })

  it('uses the production base without runtime configuration', async () => {
    const runtime = vi.fn(() => ({ public: { pianoApiBase: '' } }))
    vi.stubGlobal('useRuntimeConfig', runtime)
    fetchMock.mockResolvedValue({ items: [] })
    const api = await load()
    await api.getQueue()
    expect(fetchMock.mock.calls[0][0]).toContain('https://api.pianolouvorja.com.br/')
    runtime.mockImplementation(() => {
      throw new Error('outside Nuxt')
    })
    await api.getQueue()
    expect(fetchMock.mock.calls[1][0]).toContain('https://api.pianolouvorja.com.br/')
  })

  it('rejects a missing token method and reports without a reason', async () => {
    const api = await load()
    userRef.value = {}
    await expect(api.getQueue()).rejects.toThrow(/logado/)
    userRef.value = { getIdToken: async () => 'tok-9' }
    await expect(
      api.reportContent({ target_type: 'music', target_id: 1, category: 'outro' }),
    ).rejects.toMatchObject({ code: 'reason-too-short' })
    fetchMock.mockResolvedValueOnce({ ok: true })
    await expect(
      api.reportContent({ target_type: 'music', target_id: 1, category: 'spam' }),
    ).resolves.toEqual({ ok: true })
  })

  it('getQueue chama GET /moderation/queue com filtros e Bearer', async () => {
    fetchMock.mockResolvedValueOnce({ items: [], count: 0, oldest_age_days: 0, next_cursor: null })
    const api = await load()
    await api.getQueue({ type: 'collection', category: 'doutrina', cursor: 'abc', limit: 25 })
    const [url, opts] = fetchMock.mock.calls[0]
    expect(url).toContain('/v1/custom/moderation/queue?')
    expect(url).toContain('type=collection')
    expect(url).toContain('category=doutrina')
    expect(url).toContain('cursor=abc')
    expect(url).toContain('limit=25')
    expect(opts.headers.Authorization).toBe('Bearer tok-9')
    expect(opts.headers['X-Tenant']).toBe('piano')
  })

  it('decide propaga decision + note + coc_item no corpo', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 'removido' })
    const api = await load()
    const r = await api.decide(12, {
      decision: 'removido',
      note: 'Conteúdo viola o item citado do Código.',
      coc_item: '2.doutrina',
    })
    const [url, opts] = fetchMock.mock.calls[0]
    expect(url).toContain('/v1/custom/moderation/12/decide')
    expect(opts.method).toBe('POST')
    expect(JSON.parse(opts.body)).toEqual({
      decision: 'removido',
      note: 'Conteúdo viola o item citado do Código.',
      coc_item: '2.doutrina',
    })
    expect(r.status).toBe('removido')
  })

  it('decide com note < 20 chars falha ANTES da rede (RF-2.3)', async () => {
    const api = await load()
    await expect(
      api.decide(1, { decision: 'mantido', note: 'curto', coc_item: '1.6' }),
    ).rejects.toMatchObject({ code: 'note-too-short' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('403 conflict-of-interest rejeita com code e status (nunca sucesso)', async () => {
    fetchMock.mockRejectedValueOnce(apiErr(403, 'conflict-of-interest'))
    const api = await load()
    await expect(
      api.decide(1, {
        decision: 'mantido',
        note: 'Justificativa com mais de vinte caracteres.',
        coc_item: '1.6',
      }),
    ).rejects.toMatchObject({ status: 403, code: 'conflict-of-interest' })
  })

  it('erro 500 sem corpo rejeita com code genérico', async () => {
    fetchMock.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 }))
    const api = await load()
    await expect(api.getMine()).rejects.toMatchObject({ status: 500, code: 'request-failed' })
  })

  it('setModerationState propaga items+state+reason', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, updated: 2 })
    const api = await load()
    const r = await api.setModerationState({
      items: [
        { type: 'collection', id: 1 },
        { type: 'music', id: 2 },
      ],
      state: 'desativado',
      reason: 'Motivo com dez ou mais caracteres',
    })
    const [url, opts] = fetchMock.mock.calls[0]
    expect(url).toContain('/v1/custom/admin/content/moderation-state')
    expect(JSON.parse(opts.body)).toEqual({
      items: [
        { type: 'collection', id: 1 },
        { type: 'music', id: 2 },
      ],
      state: 'desativado',
      reason: 'Motivo com dez ou mais caracteres',
    })
    expect(r.updated).toBe(2)
  })

  it('motivo < 10 chars bloqueado antes da rede (RF-3.3)', async () => {
    const api = await load()
    await expect(
      api.setModerationState({
        items: [{ type: 'collection', id: 1 }],
        state: 'desativado',
        reason: 'curto',
      }),
    ).rejects.toMatchObject({ code: 'reason-too-short' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('lote > 50 e lote vazio bloqueados antes da rede (RF-3.5)', async () => {
    const api = await load()
    const many = Array.from({ length: 51 }, (_, i) => ({ type: 'collection' as const, id: i + 1 }))
    await expect(
      api.setModerationState({
        items: many,
        state: 'desativado',
        reason: 'Motivo suficiente aqui',
      }),
    ).rejects.toMatchObject({ code: 'invalid-batch' })
    await expect(
      api.setModerationState({ items: [], state: 'desativado', reason: 'Motivo suficiente aqui' }),
    ).rejects.toMatchObject({ code: 'invalid-batch' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('403 do admin-only (gm tentando desativar) rejeita — AC-8', async () => {
    fetchMock.mockRejectedValueOnce(apiErr(403, 'Sem permissão'))
    const api = await load()
    await expect(
      api.setModerationState({
        items: [{ type: 'collection', id: 1 }],
        state: 'desativado',
        reason: 'Motivo suficiente aqui',
      }),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('exportAuditCsv pede format=csv e devolve o texto', async () => {
    fetchMock.mockResolvedValueOnce('id,created_at\n1,2026')
    const api = await load()
    const csv = await api.exportAuditCsv()
    const [url, opts] = fetchMock.mock.calls[0]
    expect(url).toContain('/v1/custom/admin/content/audit?format=csv')
    expect(opts.responseType).toBe('text')
    expect(csv).toContain('id,created_at')
  })

  it('reportContent envia target_type/target_id/category/reason', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, duplicate: false })
    const api = await load()
    await api.reportContent({
      target_type: 'collection',
      target_id: 5,
      category: 'outro',
      reason: 'Texto com pelo menos dez caracteres',
    })
    const [url, opts] = fetchMock.mock.calls[0]
    expect(url).toContain('/v1/custom/reports')
    expect(JSON.parse(opts.body)).toMatchObject({ target_type: 'collection', target_id: 5 })
  })

  it('reportContent categoria outro sem 10 chars bloqueada (RF-1.2)', async () => {
    const api = await load()
    await expect(
      api.reportContent({ target_type: 'music', target_id: 1, category: 'outro', reason: 'x' }),
    ).rejects.toMatchObject({ code: 'reason-too-short' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sem sessão → rejeita sem chamar a API', async () => {
    userRef.value = null
    const api = await load()
    await expect(api.getQueue({})).rejects.toThrow(/logado/i)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
