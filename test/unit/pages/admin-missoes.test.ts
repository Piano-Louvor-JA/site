import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

/**
 * SPEC-PG018 RF-01/RF-02/RF-04/RF-05: página Mission Control sob /admin —
 * consome /api/admin/oi/views com Bearer do Firebase (pitfall do repo: $fetch
 * NÃO anexa token automaticamente); estados reais `pendente de fonte` + as of
 * por painel; degradação por painel (EM-2) e fail-closed sem função (EM-1).
 */
import MissoesPage from '~/pages/admin/missoes.vue'

const fetchMock = vi.fn()

vi.stubGlobal('$fetch', fetchMock)
vi.stubGlobal('definePageMeta', vi.fn())
vi.stubGlobal('useHead', vi.fn())

const getToken = vi.fn(async () => 'firebase-id-token')
vi.stubGlobal('useFirebaseAuth', () => ({ getToken }))

const mountPage = async () => mount(MissoesPage)

const VISTAS = {
  role: 'owner',
  categorias: [
    {
      id: 'milestones',
      nome: 'Milestones',
      ttlMs: null,
      indicadores: [{ id: 'pg-por-estado', nome: 'PG-* por estado' }],
    },
  ],
}

const PAINEL = {
  id: 'milestones',
  nome: 'Milestones',
  ttlMs: null,
  asOf: '2026-12-13T00:00:00.000Z',
  fonteNome: 'Obsidian/avaliação documental (vault)',
  indicadores: [
    {
      id: 'pg-por-estado',
      nome: 'PG-* por estado',
      fonteNome: 'Obsidian (vault — SPEC/estado)',
      estado: 'pendente',
      motivo: 'pendente de fonte — Obsidian é a fonte (por evento/commit do vault)',
      asOf: '2026-12-13T00:00:00.000Z',
      lastValidAt: null,
      freshness: 'por evento (commit do vault)',
      limiteCobertura: 'Kanban Hermes tem estados vivos de execução',
      dedup: 'Obsidian = fonte',
      cache: null,
    },
    {
      id: 'outro',
      nome: 'Outro',
      fonteNome: 'GitHub API',
      estado: 'ok',
      valor: { total: 2 },
      asOf: '2026-12-13T00:00:00.000Z',
      lastValidAt: '2026-12-13T00:00:00.000Z',
      freshness: 'por leitura',
      limiteCobertura: 'anônimo 60 req/h',
      dedup: 'GitHub único',
      cache: 'miss',
    },
  ],
}

describe('app/pages/admin/missoes.vue (Mission Control)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fetchMock.mockReset()
  })

  it('carrega vistas com Bearer do Firebase em TODA chamada (pitfall do repo)', async () => {
    fetchMock.mockResolvedValueOnce(VISTAS).mockResolvedValueOnce(PAINEL)
    const wrapper = await mountPage()
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    for (const call of fetchMock.mock.calls) {
      const headers = (call[1] as { headers?: Record<string, string> }).headers ?? {}
      expect(headers.Authorization).toBe('Bearer firebase-id-token')
    }
    expect(fetchMock.mock.calls[0][0]).toBe('/api/admin/oi/views')
    expect(fetchMock.mock.calls[1][0]).toBe('/api/admin/oi/views/milestones')
    expect(wrapper.text()).toContain('Milestones')
  })

  it('fail-closed: 403 sem função ⇒ mensagem, zero painéis (EM-1)', async () => {
    fetchMock.mockRejectedValueOnce(Object.assign(new Error('403'), { statusCode: 403 }))
    const wrapper = await mountPage()
    await flushPromises()
    expect(wrapper.text()).toContain('Sem acesso ao Mission Control')
    expect(wrapper.find('.missoes__painel').exists()).toBe(false)
  })

  it('estados reais: pendente de fonte com motivo + última coleta (RF-04)', async () => {
    fetchMock.mockResolvedValueOnce(VISTAS).mockResolvedValueOnce(PAINEL)
    const wrapper = await mountPage()
    await flushPromises()
    const motivo = wrapper.find('.missoes__motivo')
    expect(motivo.exists()).toBe(true)
    expect(motivo.text()).toMatch(/^pendente de fonte/)
    expect(motivo.text()).toContain('última coleta válida')
    expect(wrapper.find('[data-testid="estado-pg-por-estado"]').attributes('data-estado')).toBe(
      'pendente',
    )
    expect(wrapper.find('[data-testid="estado-outro"]').attributes('data-estado')).toBe('ok')
  })

  it('as of + fonte por painel (RF-05/RF-16)', async () => {
    fetchMock.mockResolvedValueOnce(VISTAS).mockResolvedValueOnce(PAINEL)
    const wrapper = await mountPage()
    await flushPromises()
    const asof = wrapper.find('.missoes__asof')
    expect(asof.exists()).toBe(true)
    expect(asof.text()).toContain('as of')
    expect(asof.text()).toContain('Obsidian/avaliação documental')
    // limites de cobertura visíveis (RF-06)
    expect(wrapper.text()).toContain('limite de cobertura')
    expect(wrapper.text()).toContain('Kanban Hermes')
  })

  it('degradação por painel: falha da categoria não derruba a página (EM-2)', async () => {
    fetchMock.mockResolvedValueOnce(VISTAS).mockRejectedValueOnce(new Error('fonte fora'))
    const wrapper = await mountPage()
    await flushPromises()
    expect(wrapper.text()).toContain('Não foi possível carregar esta categoria')
    // categorias continuam navegáveis
    expect(wrapper.findAll('.missoes__tab')).toHaveLength(1)
  })

  it('staleness sinalizado quando as of > 2× TTL (RF-05)', async () => {
    const painelStale = {
      ...PAINEL,
      ttlMs: 60_000,
      asOf: '2026-12-01T00:00:00.000Z',
    }
    fetchMock.mockResolvedValueOnce(VISTAS).mockResolvedValueOnce(painelStale)
    const wrapper = await mountPage()
    await flushPromises()
    expect(wrapper.find('[data-testid="staleness"]').exists()).toBe(true)
  })
})
