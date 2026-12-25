import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

/**
 * SPEC F5 F5-2 / RF-0.5 / AC-12 — Painel do GM em Minha área.
 * Guard de rota (conforto; barreira real = 403 da API), fila, detalhe, parecer
 * (note+coc_item propagam), 2º parecer, impedimento, Meus pareceres, reportante
 * só dentro do painel, erro da API nunca vira sucesso, teclado.
 */
const state = vi.hoisted(() => ({ gm: true, admin: false, uid: 21 as number | null }))
const api = vi.hoisted(() => ({
  getQueue: vi.fn(),
  getCaseDetail: vi.fn(),
  getMine: vi.fn(),
  decide: vi.fn(),
}))
const roles = vi.hoisted(() => ({
  ensure: vi.fn(async () => undefined),
  onForbidden: vi.fn(async () => undefined),
}))
const nav = vi.hoisted(() => vi.fn((to: unknown) => to))

vi.mock('~/composables/useModerationApi', async (orig) => ({
  ...(await orig<typeof import('~/composables/useModerationApi')>()),
  useModerationApi: () => api,
}))
vi.mock('~/composables/useCommunityRoles', () => ({
  useCommunityRoles: () => ({
    userId: {
      get value() {
        return state.uid
      },
    },
    isModerator: {
      get value() {
        return state.gm || state.admin
      },
    },
    isAdmin: {
      get value() {
        return state.admin
      },
    },
    ensure: roles.ensure,
    onForbidden: roles.onForbidden,
  }),
}))
vi.stubGlobal('definePageMeta', vi.fn())
vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('navigateTo', nav)
vi.stubGlobal('defineNuxtRouteMiddleware', (fn: unknown) => fn)
vi.stubGlobal('useFirebaseAuth', () => ({
  user: { value: { uid: 'u1' } },
  loading: { value: false },
}))

import { createI18n } from 'vue-i18n'
import ptJson from '../../../i18n/pt-BR.json'
const realI18n = createI18n({ legacy: false, locale: 'pt', messages: { pt: ptJson } })
vi.stubGlobal('useI18n', () => realI18n.global)

import GmPage from '~/pages/minha-area/gm.vue'
import guard from '~/middleware/community-role'

const queue = {
  items: [
    {
      id: 11,
      target_type: 'collection',
      target_id: 5,
      priority: 'grave',
      status: 'open',
      hidden: true,
      opened_at: '2026-12-01T00:00:00Z',
      due_at: '2026-12-08T00:00:00Z',
      overdue: true,
      reports_count: 1,
    },
    {
      id: 12,
      target_type: 'music',
      target_id: 9,
      priority: 'leve',
      status: 'aguardando_segundo_parecer',
      hidden: true,
      opened_at: '2026-12-16T00:00:00Z',
      due_at: '2026-12-23T00:00:00Z',
      overdue: false,
      reports_count: 1,
    },
  ],
  count: 2,
  oldest_age_days: 16,
  next_cursor: null,
}
const detail = (over: Record<string, unknown> = {}) => ({
  id: 11,
  target: { type: 'collection', id: 5, preview: { name: 'Hinos A', description: 'desc' } },
  priority: 'grave',
  status: 'open',
  hidden: true,
  opened_at: '2026-12-01T00:00:00Z',
  due_at: '2026-12-08T00:00:00Z',
  reports: [
    {
      reporter_id: 77,
      category: 'doutrina',
      reason: 'texto herético',
      status: 'open',
      created_at: '2026-12-01T00:00:00Z',
    },
  ],
  opinions: [],
  author_history: { user_id: 3, strikes: 0, removed_items: 0 },
  suggested_coc_item: '2.doutrina',
  ...over,
})

const mountPage = () => mount(GmPage, { global: { plugins: [realI18n] } })

beforeEach(() => {
  vi.clearAllMocks()
  state.gm = true
  state.admin = false
  state.uid = 21
  api.getQueue.mockResolvedValue(queue)
  api.getMine.mockResolvedValue([])
  api.getCaseDetail.mockResolvedValue(detail())
})

describe('guard de rota community-role (RF-0.5)', () => {
  const run = async (path: string) =>
    (guard as unknown as (to: { path: string }) => Promise<unknown>)({ path })

  it('sem papel → redireciona para /minha-area (nega rota direta)', async () => {
    state.gm = false
    state.admin = false
    await run('/minha-area/gm')
    expect(nav).toHaveBeenCalledWith(expect.objectContaining({ path: '/minha-area' }))
  })
  it('gm entra em /minha-area/gm', async () => {
    state.gm = true
    const r = await run('/minha-area/gm')
    expect(r).toBeUndefined()
    expect(nav).not.toHaveBeenCalled()
  })
  it('gm NÃO entra em /admin/governanca (admin only)', async () => {
    state.gm = true
    state.admin = false
    await run('/admin/governanca')
    expect(nav).toHaveBeenCalled()
  })
  it('admin entra em /admin/governanca', async () => {
    state.admin = true
    const r = await run('/admin/governanca')
    expect(r).toBeUndefined()
  })
})

describe('Painel do GM — fila', () => {
  it('lista casos com prioridade, contador, idade do mais antigo e vencidos (rótulo, não só cor)', async () => {
    const w = mountPage()
    await flushPromises()
    expect(w.find('[data-testid="gm-count"]').text()).toContain('2')
    expect(w.find('[data-testid="gm-oldest"]').text()).toContain('16')
    const r11 = w.find('[data-testid="gm-case-11"]')
    expect(r11.text()).toContain('Grave')
    expect(r11.text()).toContain('Vencido')
    expect(w.find('[data-testid="gm-case-12"]').text()).toContain('Aguardando 2º parecer')
    expect(w.find('[data-testid="gm-count"]').attributes('aria-live')).toBe('polite')
  })
  it('filtro por tipo/categoria vai na query da API', async () => {
    const w = mountPage()
    await flushPromises()
    await w.find('[data-testid="gm-filter-type"]').setValue('music')
    await flushPromises()
    expect(api.getQueue).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'music' }))
  })
  it('erro ao carregar fila mostra erro (não lista vazia silenciosa)', async () => {
    api.getQueue.mockRejectedValueOnce(
      Object.assign(new Error('x'), { status: 500, code: 'request-failed' }),
    )
    const w = mountPage()
    await flushPromises()
    expect(w.find('[data-testid="gm-error"]').exists()).toBe(true)
    expect(w.find('[data-testid="gm-empty"]').exists()).toBe(false)
  })
  it('403 ao carregar revalida papéis (onForbidden)', async () => {
    api.getQueue.mockRejectedValueOnce(
      Object.assign(new Error('x'), { status: 403, code: 'Sem permissão' }),
    )
    mountPage()
    await flushPromises()
    expect(roles.onForbidden).toHaveBeenCalled()
  })
  it('teclado: ↓/↑ move foco entre casos e Enter abre o detalhe', async () => {
    const w = mountPage()
    await flushPromises()
    const list = w.find('[data-testid="gm-list"]')
    await list.trigger('keydown', { key: 'ArrowDown' })
    await list.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(api.getCaseDetail).toHaveBeenCalledWith(12)
    api.getCaseDetail.mockClear()
    const w2 = mountPage()
    await flushPromises()
    await w2.find('[data-testid="gm-list"]').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(api.getCaseDetail).toHaveBeenCalledWith(11)
  })
})

describe('Painel do GM — detalhe e parecer', () => {
  const open = async () => {
    const w = mountPage()
    await flushPromises()
    await w.find('[data-testid="gm-open-11"]').trigger('click')
    await flushPromises()
    return w
  }
  it('detalhe mostra reportante (só no painel), motivo, histórico e item sugerido', async () => {
    const w = await open()
    expect(w.find('[data-testid="gm-reporter-77"]').exists()).toBe(true)
    expect(w.text()).toContain('texto herético')
    expect(w.text()).toContain('2.doutrina')
  })
  it('parecer propaga decision + note + coc_item e confirma', async () => {
    api.decide.mockResolvedValueOnce({ ok: true, status: 'aguardando_segundo_parecer' })
    const w = await open()
    await w.find('[data-testid="gm-decision-removido"]').setValue(true)
    await w.find('[data-testid="gm-coc"]').setValue('2.doutrina')
    await w.find('[data-testid="gm-note"]').setValue('Viola o item citado do Código de Conduta.')
    await w.find('form.gm__form').trigger('submit')
    await flushPromises()
    expect(api.decide).toHaveBeenCalledWith(11, {
      decision: 'removido',
      note: 'Viola o item citado do Código de Conduta.',
      coc_item: '2.doutrina',
    })
    expect(w.find('[data-testid="gm-feedback"]').attributes('data-ok')).toBe('true')
    expect(w.text()).toContain('Aguardando segundo parecer')
  })
  it('note < 20 chars: enviar desabilitado e API não chamada', async () => {
    const w = await open()
    await w.find('[data-testid="gm-decision-mantido"]').setValue(true)
    await w.find('[data-testid="gm-note"]').setValue('curto')
    expect((w.find('[data-testid="gm-submit"]').element as HTMLButtonElement).disabled).toBe(true)
    expect(api.decide).not.toHaveBeenCalled()
  })
  it('403 conflict-of-interest: mostra mensagem e ESCONDE o formulário (RF-2.5)', async () => {
    api.decide.mockRejectedValueOnce(
      Object.assign(new Error('x'), { status: 403, code: 'conflict-of-interest' }),
    )
    const w = await open()
    await w.find('[data-testid="gm-decision-mantido"]').setValue(true)
    await w.find('[data-testid="gm-note"]').setValue('Justificativa com mais de vinte caracteres.')
    await w.find('form.gm__form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="gm-feedback"]').attributes('data-ok')).toBe('false')
    expect(w.text()).toContain('Você é parte deste caso')
    expect(w.find('[data-testid="gm-submit"]').exists()).toBe(false)
  })
  it('detalhe 403 conflict-of-interest esconde o formulário já na abertura', async () => {
    api.getCaseDetail.mockRejectedValueOnce(
      Object.assign(new Error('x'), { status: 403, code: 'conflict-of-interest' }),
    )
    const w = mountPage()
    await flushPromises()
    await w.find('[data-testid="gm-open-11"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="gm-submit"]').exists()).toBe(false)
    expect(w.find('[data-testid="gm-conflict"]').exists()).toBe(true)
  })
  it('erro 500 no parecer NUNCA vira sucesso', async () => {
    api.decide.mockRejectedValueOnce(
      Object.assign(new Error('x'), { status: 500, code: 'request-failed' }),
    )
    const w = await open()
    await w.find('[data-testid="gm-decision-mantido"]').setValue(true)
    await w.find('[data-testid="gm-note"]').setValue('Justificativa com mais de vinte caracteres.')
    await w.find('form.gm__form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="gm-feedback"]').attributes('data-ok')).toBe('false')
  })
  it('divergência → mostra "escalado ao admin"', async () => {
    api.decide.mockResolvedValueOnce({ ok: true, status: 'escalado_admin' })
    const w = await open()
    await w.find('[data-testid="gm-decision-mantido"]').setValue(true)
    await w.find('[data-testid="gm-note"]').setValue('Justificativa com mais de vinte caracteres.')
    await w.find('form.gm__form').trigger('submit')
    await flushPromises()
    expect(w.text()).toContain('escalado ao admin')
  })
  it('D8: GM que já deu parecer não vê o formulário; vê só o próprio parecer', async () => {
    const op = (gm: number, decision: string) => ({
      gm_user_id: gm,
      decision,
      coc_item: '2.doutrina',
      note: `nota do gm ${gm} com mais de vinte caracteres`,
      created_at: '2026-12-02T00:00:00Z',
    })
    api.getCaseDetail.mockResolvedValueOnce(
      detail({
        status: 'aguardando_segundo_parecer',
        opinions: [op(21, 'removido'), op(22, 'mantido')],
      }),
    )
    const w = await open()
    expect(w.find('[data-testid="gm-submit"]').exists()).toBe(false)
    expect(w.find('[data-testid="gm-already-opined"]').exists()).toBe(true)
    const ops = w.findAll('[data-testid="gm-opinion"]')
    expect(ops.length).toBe(1)
    expect(ops[0]!.text()).toContain('nota do gm 21')
    expect(w.text()).not.toContain('nota do gm 22')
  })
  it('D8: GM comum não vê formulário em caso escalado_admin; admin vê tudo e decide', async () => {
    api.getCaseDetail.mockResolvedValueOnce(detail({ status: 'escalado_admin' }))
    const w = await open()
    expect(w.find('[data-testid="gm-submit"]').exists()).toBe(false)
    expect(w.find('[data-testid="gm-escalated"]').exists()).toBe(true)

    state.admin = true
    api.getCaseDetail.mockResolvedValueOnce(detail({ status: 'escalado_admin' }))
    const a = await open()
    expect(a.find('[data-testid="gm-submit"]').exists()).toBe(true)
  })
  it('D8: 2º GM (ainda sem parecer) vê o formulário em aguardando_segundo_parecer', async () => {
    api.getCaseDetail.mockResolvedValueOnce(
      detail({
        status: 'aguardando_segundo_parecer',
        opinions: [
          {
            gm_user_id: 22,
            decision: 'removido',
            coc_item: '2.doutrina',
            note: 'n'.repeat(25),
            created_at: 'x',
          },
        ],
      }),
    )
    const w = await open()
    expect(w.find('[data-testid="gm-submit"]').exists()).toBe(true)
    expect(w.findAll('[data-testid="gm-opinion"]').length).toBe(0)
  })
  it('D8: server 409 already-opined esconde o formulário', async () => {
    api.decide.mockRejectedValueOnce(
      Object.assign(new Error('x'), { status: 409, code: 'already-opined' }),
    )
    const w = await open()
    await w.find('[data-testid="gm-decision-mantido"]').setValue(true)
    await w.find('[data-testid="gm-note"]').setValue('Justificativa com mais de vinte caracteres.')
    await w.find('form.gm__form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="gm-submit"]').exists()).toBe(false)
    expect(w.find('[data-testid="gm-feedback"]').attributes('data-ok')).toBe('false')
  })
  it('D9: preview legível (nome/autor/estado/descrição), nunca dump "id … moderation_state"', async () => {
    api.getCaseDetail.mockResolvedValueOnce(
      detail({
        target: {
          type: 'collection',
          id: 4,
          preview: {
            id: 4,
            name: 'Hinos A',
            description: 'Coletânea de hinos',
            author_name: 'Ana',
            visibility: 'public',
            moderation_state: 'ativo',
          },
        },
      }),
    )
    const w = await open()
    const p = w.find('[data-testid="gm-preview"]').text()
    expect(p).toContain('Hinos A')
    expect(p).toContain('Ana')
    expect(p).toContain('Coletânea de hinos')
    expect(p).not.toContain('moderation_state')
    expect(p).not.toMatch(/\bid\b/)
    expect(p).not.toContain('ativo') // estado traduzido ("Ativo"), não a chave crua
  })
  it('caso já decidido (mantido/removido) não oferece formulário', async () => {
    api.getCaseDetail.mockResolvedValueOnce(detail({ status: 'removido' }))
    const w = await open()
    expect(w.find('[data-testid="gm-submit"]').exists()).toBe(false)
  })
})

describe('Painel do GM — Meus pareceres e abas', () => {
  it('Meus pareceres lista decisão própria, final e divergência', async () => {
    api.getMine.mockResolvedValueOnce([
      {
        case_id: 4,
        my_decision: 'mantido',
        coc_item: '1.6',
        note: 'n',
        created_at: '2026-12-10T00:00:00Z',
        final_status: 'removido',
        target_type: 'collection',
        target_id: 1,
        diverged: true,
      },
    ])
    const w = mountPage()
    await flushPromises()
    await w.find('[data-testid="gm-tab-mine"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="gm-mine-4"]').text()).toContain('Divergiu')
  })
  it('aba Correções só aparece como link para /admin/correcoes (sem aba vazia)', async () => {
    const w = mountPage()
    await flushPromises()
    const link = w.find('[data-testid="gm-tab-corrections"]')
    expect(link.exists()).toBe(true)
  })
  it('sem papel: nada de dados — mensagem de acesso negado e nenhuma chamada à API', async () => {
    state.gm = false
    state.admin = false
    const w = mountPage()
    await flushPromises()
    expect(w.find('[data-testid="gm-denied"]').exists()).toBe(true)
    expect(api.getQueue).not.toHaveBeenCalled()
    await nextTick()
  })
})
