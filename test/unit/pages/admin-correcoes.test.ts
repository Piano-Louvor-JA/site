import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

/**
 * Página /admin/correcoes (SPEC RF-9/RF-11): fila, detalhe com diff,
 * aprovar (confirmação) / rejeitar (motivo público >= 10), erro nunca vira sucesso.
 */
vi.stubGlobal('definePageMeta', vi.fn())
vi.stubGlobal('useHead', vi.fn())
const fetchMock = vi.fn()
vi.stubGlobal('$fetch', fetchMock)
vi.stubGlobal('useNuxtApp', () => ({
  $firebaseAuth: { currentUser: { getIdToken: async () => 'tok' } },
}))

const lista = {
  count: 3,
  oldestAgeDays: 7,
  conflicts: [{ musicId: 10, ids: [1, 3] }],
  edits: [
    { id: 1, musicId: 10, displayName: 'Ana', createdAt: '2026-12-10T00:00:00Z', conflict: true },
    { id: 2, musicId: 11, displayName: 'Beto', createdAt: '2026-12-11T00:00:00Z', conflict: false },
    { id: 3, musicId: 10, displayName: 'Caio', createdAt: '2026-12-12T00:00:00Z', conflict: true },
  ],
}
const detalhe = {
  id: 1,
  musicId: 10,
  displayName: 'Ana',
  stale: false,
  official: [
    { lyric: 'Santo', time: 0 },
    { lyric: 'Santo é', time: 5 },
  ],
  proposed: [
    { lyric: 'Santo', time: 0 },
    { lyric: 'Santo é', time: 6.5 },
  ],
  history: [],
}

async function mountPage() {
  const { default: Page } = await import('~/pages/admin/correcoes.vue')
  fetchMock.mockImplementation(async (url: string, opts?: { method?: string }) => {
    if (url === '/api/admin/correcoes') return lista
    if (url === '/api/admin/correcoes/1') return detalhe
    if (url === '/api/admin/correcoes/1/decide' && opts?.method === 'POST') return { ok: true }
    throw new Error('unexpected ' + url)
  })
  const w = mount(Page, { global: { stubs: { NuxtLink: true } } })
  await flushPromises()
  return w
}

describe('/admin/correcoes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('usa o guard de papel de comunidade e o layout default (GM sem Firestore abre a página)', async () => {
    const meta = vi.fn()
    vi.stubGlobal('definePageMeta', meta)
    await mountPage()
    expect(meta).toHaveBeenCalledWith({ layout: 'default', middleware: 'community-role' })
  })

  it('lista com contador, idade da mais antiga e sinal de concorrentes; envia Bearer', async () => {
    const w = await mountPage()
    expect(w.get('[data-testid="correcoes-count"]').attributes('data-count')).toBe('3')
    expect(w.get('[data-testid="correcoes-oldest"]').attributes('data-days')).toBe('7')
    expect(w.findAll('[data-testid="correcao-row"]')).toHaveLength(3)
    expect(w.findAll('[data-testid="correcao-conflict"]')).toHaveLength(2)
    expect(fetchMock.mock.calls[0]![1].headers.Authorization).toBe('Bearer tok')
  })

  it('erro ao carregar mostra alerta e NÃO lista vazia', async () => {
    const { default: Page } = await import('~/pages/admin/correcoes.vue')
    fetchMock.mockRejectedValue({ statusCode: 502 })
    const w = mount(Page, { global: { stubs: { NuxtLink: true } } })
    await flushPromises()
    expect(w.find('[data-testid="correcoes-error"]').exists()).toBe(true)
    expect(w.find('[data-testid="correcoes-empty"]').exists()).toBe(false)
  })

  it('fila vazia mostra estado vazio honesto', async () => {
    const { default: Page } = await import('~/pages/admin/correcoes.vue')
    fetchMock.mockResolvedValue({ count: 0, oldestAgeDays: null, conflicts: [], edits: [] })
    const w = mount(Page, { global: { stubs: { NuxtLink: true } } })
    await flushPromises()
    expect(w.find('[data-testid="correcoes-empty"]').exists()).toBe(true)
  })

  it('abrir detalhe mostra diff por estrofe com Δ de tempo', async () => {
    const w = await mountPage()
    await w.findAll('[data-testid="correcao-row"]')[0]!.trigger('click')
    await flushPromises()
    const rows = w.findAll('[data-testid="diff-row"]')
    expect(rows).toHaveLength(2)
    expect(rows[1]!.attributes('data-kind')).toBe('alterada')
    expect(rows[1]!.text()).toContain('+1.5')
  })

  it('aprovar exige confirmação e propaga decision', async () => {
    const w = await mountPage()
    await w.findAll('[data-testid="correcao-row"]')[0]!.trigger('click')
    await flushPromises()
    await w.get('[data-testid="btn-aprovar"]').trigger('click')
    expect(fetchMock.mock.calls.some((c) => String(c[0]).endsWith('/decide'))).toBe(false)
    await w.get('[data-testid="btn-aprovar-confirmar"]').trigger('click')
    await flushPromises()
    const call = fetchMock.mock.calls.find((c) => String(c[0]).endsWith('/decide'))!
    expect(call[1].body).toEqual({ decision: 'approved' })
    expect(call[1].headers.Authorization).toBe('Bearer tok')
  })

  it('rejeitar com motivo < 10 chars bloqueia o botão e não chama a API', async () => {
    const w = await mountPage()
    await w.findAll('[data-testid="correcao-row"]')[0]!.trigger('click')
    await flushPromises()
    await w.get('[data-testid="reject-reason"]').setValue('curto')
    expect(w.get('[data-testid="btn-rejeitar"]').attributes('disabled')).toBeDefined()
    expect(fetchMock.mock.calls.some((c) => String(c[0]).endsWith('/decide'))).toBe(false)
  })

  it('rejeitar com motivo válido propaga o motivo público', async () => {
    const w = await mountPage()
    await w.findAll('[data-testid="correcao-row"]')[0]!.trigger('click')
    await flushPromises()
    await w.get('[data-testid="reject-reason"]').setValue('Tempo da estrofe 2 está errado')
    await w.get('[data-testid="btn-rejeitar"]').trigger('click')
    await flushPromises()
    const call = fetchMock.mock.calls.find((c) => String(c[0]).endsWith('/decide'))!
    expect(call[1].body).toEqual({ decision: 'rejected', reason: 'Tempo da estrofe 2 está errado' })
  })

  it('erro da decisão (403 self-decision) é exibido e a edição continua na fila', async () => {
    const w = await mountPage()
    await w.findAll('[data-testid="correcao-row"]')[0]!.trigger('click')
    await flushPromises()
    fetchMock.mockImplementation(async (url: string, opts?: { method?: string }) => {
      if (opts?.method === 'POST') throw { statusCode: 403, statusMessage: 'self-decision' }
      return url.endsWith('/1') ? detalhe : lista
    })
    await w.get('[data-testid="btn-aprovar"]').trigger('click')
    await w.get('[data-testid="btn-aprovar-confirmar"]').trigger('click')
    await flushPromises()
    expect(w.get('[data-testid="decision-error"]').text()).toContain('self-decision')
    expect(w.find('[data-testid="decision-ok"]').exists()).toBe(false)
    await w.get('[data-testid="btn-voltar"]').trigger('click')
    expect(w.findAll('[data-testid="correcao-row"]')).toHaveLength(3)
  })

  it('decisão ok remove da fila e recarrega', async () => {
    const w = await mountPage()
    await w.findAll('[data-testid="correcao-row"]')[0]!.trigger('click')
    await flushPromises()
    await w.get('[data-testid="btn-aprovar"]').trigger('click')
    await w.get('[data-testid="btn-aprovar-confirmar"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="decision-ok"]').exists()).toBe(true)
    await w.get('[data-testid="btn-voltar"]').trigger('click')
    expect(w.findAll('[data-testid="correcao-row"]')).toHaveLength(2)
    expect(w.get('[data-testid="correcoes-count"]').attributes('data-count')).toBe('2')
  })
})
