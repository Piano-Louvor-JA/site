import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

/**
 * SPEC F5 RF-4.5 / RF-5.x / R1 — banner de strike com Recorrer (Minha área) e
 * Governança do admin (12 cadeiras, conceder/pausar/revogar/renovar com motivo,
 * alertas, transparência, aviso de coerência R1). Contrato A4/A5 do PLAN; a API
 * ainda não publicou essas rotas ⇒ 404 = "indisponível" (NUNCA sucesso falso).
 */
const gov = vi.hoisted(() => ({
  getStrikes: vi.fn(),
  appeal: vi.fn(),
  getOverview: vi.fn(),
  changeRole: vi.fn(),
  getTransparency: vi.fn(),
}))
const state = vi.hoisted(() => ({ admin: true, firebaseAdmin: true }))
vi.mock('~/composables/useGovernanceApi', async (orig) => ({
  ...(await orig<typeof import('~/composables/useGovernanceApi')>()),
  useGovernanceApi: () => gov,
}))
vi.mock('~/composables/useCommunityRoles', () => ({
  useCommunityRoles: () => ({
    isAdmin: {
      get value() {
        return state.admin
      },
    },
    isModerator: { value: true },
    ensure: vi.fn(async () => undefined),
    onForbidden: vi.fn(async () => undefined),
  }),
}))
vi.stubGlobal('definePageMeta', vi.fn())
vi.stubGlobal('useHead', vi.fn())

import { createI18n } from 'vue-i18n'
import ptJson from '../../../i18n/pt-BR.json'
const realI18n = createI18n({ legacy: false, locale: 'pt', messages: { pt: ptJson } })
vi.stubGlobal('useI18n', () => realI18n.global)

import StrikeBanner from '~/components/moderation/StrikeBanner.vue'
import GovernancePage from '~/pages/admin/governanca.vue'

const err = (status: number, code: string) => Object.assign(new Error(code), { status, code })
const mnt = (c: unknown) => mount(c as never, { global: { plugins: [realI18n] } })

beforeEach(() => {
  vi.clearAllMocks()
  state.admin = true
  state.firebaseAdmin = true
})

describe('StrikeBanner (RF-4.5)', () => {
  it('tolerates an empty response and ignores inactive strikes', async () => {
    gov.getStrikes.mockResolvedValueOnce({})
    const empty = mnt(StrikeBanner)
    await flushPromises()
    expect(empty.find('[data-testid="strike-banner"]').exists()).toBe(false)
    gov.getStrikes.mockResolvedValueOnce({
      items: [
        { id: 1, level: 1, reason: 'r', coc_item: 'unknown', status: 'revoked' },
        { id: 2, level: 1, reason: 'r', coc_item: 'unknown', status: 'appealed' },
      ],
    })
    const w = mnt(StrikeBanner)
    await flushPromises()
    expect(w.find('[data-testid="strike-1"]').exists()).toBe(false)
    expect(w.find('[data-testid="strike-2"]').text()).toContain('unknown')
    expect(w.find('[data-testid="strike-appeal-2"]').exists()).toBe(false)
  })

  it.each([
    [{ code: 'rate-limited' }, 'Limite diário'],
    [{ code: 'request-failed' }, ''],
    [{ code: 'unrecognized' }, ''],
    [new Error('offline'), ''],
  ])('keeps failed appeals visible without reporting success', async (failure, text) => {
    gov.getStrikes.mockResolvedValueOnce({
      items: [{ id: 3, level: 1, reason: 'r', coc_item: '1.6', status: 'active' }],
    })
    gov.appeal.mockRejectedValueOnce(failure)
    const w = mnt(StrikeBanner)
    await flushPromises()
    await w.find('[data-testid="strike-appeal-3"]').trigger('click')
    await w.find('[data-testid="strike-appeal-text"]').setValue('Please review this decision')
    await w.find('form').trigger('submit')
    await flushPromises()
    const feedback = w.find('[data-testid="strike-feedback"]')
    expect(feedback.attributes('data-ok')).toBe('false')
    if (text) expect(feedback.text()).toContain(text)
    expect(w.find('[data-testid="strike-appeal-text"]').exists()).toBe(true)
  })

  it('ignores an appeal submitted again after the active form has closed', async () => {
    gov.getStrikes.mockResolvedValue({
      items: [{ id: 3, level: 1, reason: 'r', coc_item: '1.6', status: 'active' }],
    })
    gov.appeal.mockResolvedValueOnce({ ok: true })
    const w = mnt(StrikeBanner)
    await flushPromises()
    await w.find('[data-testid="strike-appeal-3"]').trigger('click')
    await w.find('[data-testid="strike-appeal-text"]').setValue('Please review this decision')
    await w.find('form').trigger('submit')
    await flushPromises()
    // A late submit event from the old form must not send a second appeal.
    await (w.vm as unknown as { sendAppeal: () => Promise<void> }).sendAppeal()
    expect(gov.appeal).toHaveBeenCalledTimes(1)
  })
  it('mostra nível, motivo, item do Código e botão Recorrer', async () => {
    gov.getStrikes.mockResolvedValueOnce({
      items: [
        {
          id: 3,
          level: 2,
          reason: 'Conteúdo impróprio',
          coc_item: '2.improprio',
          status: 'active',
          expires_at: '2026-12-30T00:00:00Z',
        },
      ],
    })
    const w = mnt(StrikeBanner)
    await flushPromises()
    const b = w.find('[data-testid="strike-3"]')
    expect(b.text()).toContain('Strike 2')
    expect(b.text()).toContain('Conteúdo impróprio')
    expect(b.text()).toContain('2 — Conteúdo impróprio')
    expect(b.find('[data-testid="strike-appeal-3"]').exists()).toBe(true)
    expect(w.find('[data-testid="strike-banner"]').attributes('role')).toBe('region')
  })

  it('sem strikes ativos: não renderiza banner nenhum', async () => {
    gov.getStrikes.mockResolvedValueOnce({ items: [] })
    const w = mnt(StrikeBanner)
    await flushPromises()
    expect(w.find('[data-testid="strike-banner"]').exists()).toBe(false)
  })

  it('API sem a rota (404) → não mostra banner nem finge "sem avisos" como sucesso de recurso', async () => {
    gov.getStrikes.mockRejectedValueOnce(err(404, 'not-found'))
    const w = mnt(StrikeBanner)
    await flushPromises()
    expect(w.find('[data-testid="strike-banner"]').exists()).toBe(false)
    expect(w.find('[data-testid="strike-unavailable"]').exists()).toBe(false)
  })

  it('Recorrer envia o texto e confirma só após 200', async () => {
    gov.getStrikes.mockResolvedValueOnce({
      items: [
        { id: 3, level: 1, reason: 'r', coc_item: '1.6', status: 'active', expires_at: null },
      ],
    })
    gov.appeal.mockResolvedValueOnce({ ok: true })
    const w = mnt(StrikeBanner)
    await flushPromises()
    await w.find('[data-testid="strike-appeal-3"]').trigger('click')
    await w
      .find('[data-testid="strike-appeal-text"]')
      .setValue('Peço revisão pois o conteúdo é meu.')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(gov.appeal).toHaveBeenCalledWith(3, 'Peço revisão pois o conteúdo é meu.')
    expect(w.find('[data-testid="strike-feedback"]').attributes('data-ok')).toBe('true')
  })

  it('recurso com 429 mostra limite diário (não sucesso)', async () => {
    gov.getStrikes.mockResolvedValueOnce({
      items: [
        { id: 3, level: 1, reason: 'r', coc_item: '1.6', status: 'active', expires_at: null },
      ],
    })
    gov.appeal.mockRejectedValueOnce(err(429, 'rate-limited'))
    const w = mnt(StrikeBanner)
    await flushPromises()
    await w.find('[data-testid="strike-appeal-3"]').trigger('click')
    await w
      .find('[data-testid="strike-appeal-text"]')
      .setValue('Peço revisão pois o conteúdo é meu.')
    await w.find('form').trigger('submit')
    await flushPromises()
    const f = w.find('[data-testid="strike-feedback"]')
    expect(f.attributes('data-ok')).toBe('false')
    expect(f.text()).toContain('Limite diário de recursos')
  })

  it('banido (nível 3) explica que segue podendo consumir a comunidade', async () => {
    gov.getStrikes.mockResolvedValueOnce({
      items: [
        {
          id: 9,
          level: 3,
          reason: 'r',
          coc_item: '2.doutrina',
          status: 'active',
          expires_at: null,
        },
      ],
    })
    const w = mnt(StrikeBanner)
    await flushPromises()
    expect(w.text()).toContain('sem prazo')
  })
})

describe('Governança (RF-5.1..5.3 / R1)', () => {
  // Payload REAL da API (piano-api feat/f5-moderacao-api: governance.service.ts
  // `overview` / `monthlyTransparency`) — teste de contrato (QA D3). Não "simplificar".
  const overview = {
    seats: { total: 12, occupied: 1, vacant: 11 },
    gms: [
      {
        user_id: 5,
        display_name: 'Ana',
        status: 'active',
        term_end: '2027-12-18T16:18:33.033Z',
        granted_via: 'nomination',
        decided: 4,
        overdue: 0,
        avg_hours: null,
        divergence_rate: null,
      },
      {
        user_id: 6,
        display_name: 'Beto',
        status: 'paused',
        term_end: null,
        granted_via: 'nomination',
        decided: 1,
        overdue: 1,
        avg_hours: null,
        divergence_rate: 0.5,
      },
    ],
    alerts: [
      { code: 'board_below_minimum', detail: { active: 1, minimum: 7 } },
      { code: 'queue_overdue', detail: { overdue: 3 } },
      { code: 'gm_inactive', detail: { user_id: 5 } },
    ],
  }
  const transp = { month: '2026-12', reports_total: 10, kept: 4, removed: 5, appeals: 1 }

  it('contrato real: título "n/12", data legível, alertas por code e transparência com total', async () => {
    gov.getOverview.mockResolvedValueOnce(overview)
    gov.getTransparency.mockResolvedValueOnce(transp)
    const w = mnt(GovernancePage)
    await flushPromises()
    expect(w.find('h2').text()).toBe('Cadeiras de GM (1/12)')
    expect(w.text()).not.toContain('undefined')
    expect(w.text()).not.toContain('(/)')
    const seat = w.find('[data-testid="seat-5"]').text()
    expect(seat).not.toMatch(/\d{4}-\d{2}-\d{2}T/) // D9: nunca ISO cru
    expect(seat).toContain('2027')
    expect(w.find('[data-testid="seat-6"]').text()).toContain('—') // term_end null
    const alerts = w.find('[data-testid="gov-alerts"]').text()
    expect(alerts).toContain('board_below_minimum')
    expect(alerts).toContain('gm_inactive')
    expect(w.find('[data-testid="gov-transparency"] p').text()).toBe('10 · 4 · 5 · 1')
  })

  it('mostra 12 cadeiras: ocupadas e vagas', async () => {
    gov.getOverview.mockResolvedValueOnce(overview)
    gov.getTransparency.mockResolvedValueOnce(transp)
    const w = mnt(GovernancePage)
    await flushPromises()
    expect(w.findAll('[data-testid^="seat-"]').length).toBe(12)
    expect(w.findAll('[data-testid="seat-vacant"]').length).toBe(10)
    expect(w.find('[data-testid="gov-alerts"]').text()).toContain('queue_overdue')
    expect(w.find('[data-testid="gov-transparency"]').text()).toContain('10')
  })

  it('conceder/pausar/revogar/renovar exigem motivo ≥ 10 antes da rede', async () => {
    gov.getOverview.mockResolvedValue(overview)
    gov.getTransparency.mockResolvedValue({
      ...transp,
      reports_total: 0,
      kept: 0,
      removed: 0,
      appeals: 0,
    })
    const w = mnt(GovernancePage)
    await flushPromises()
    await w.find('[data-testid="gov-pause-5"]').trigger('click')
    await w.find('[data-testid="gov-email"]').setValue('ana@x.com')
    await w.find('[data-testid="gov-reason"]').setValue('curto')
    expect((w.find('[data-testid="gov-confirm"]').element as HTMLButtonElement).disabled).toBe(true)
    await w.find('[data-testid="gov-reason"]').setValue('Motivo com mais de dez caracteres')
    await w.find('[data-testid="gov-email"]').setValue('sem-arroba')
    expect((w.find('[data-testid="gov-confirm"]').element as HTMLButtonElement).disabled).toBe(true)
    expect(gov.changeRole).not.toHaveBeenCalled()
  })

  it('revogar propaga user, action e motivo e recarrega; erro da API NÃO vira sucesso', async () => {
    gov.getOverview.mockResolvedValue(overview)
    gov.getTransparency.mockResolvedValue({
      ...transp,
      reports_total: 0,
      kept: 0,
      removed: 0,
      appeals: 0,
    })
    gov.changeRole.mockResolvedValueOnce({ ok: true })
    const w = mnt(GovernancePage)
    await flushPromises()
    await w.find('[data-testid="gov-revoke-5"]').trigger('click')
    await w.find('[data-testid="gov-email"]').setValue('ana@x.com')
    await w.find('[data-testid="gov-reason"]').setValue('Inatividade prolongada de 30 dias')
    await w.find('form.gov__form').trigger('submit')
    await flushPromises()
    expect(gov.changeRole).toHaveBeenCalledWith({
      email: 'ana@x.com',
      role: 'gm',
      action: 'revoke',
      reason: 'Inatividade prolongada de 30 dias',
    })
    gov.changeRole.mockRejectedValueOnce(err(409, 'seat-limit'))
    await w.find('[data-testid="gov-renew-6"]').trigger('click')
    await w.find('[data-testid="gov-email"]').setValue('beto@x.com')
    await w.find('[data-testid="gov-reason"]').setValue('Renovação por mais um ano de serviço')
    await w.find('form.gov__form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="gov-feedback"]').attributes('data-ok')).toBe('false')
  })

  it('API sem governança (404) → mensagem "indisponível" e nenhuma ação', async () => {
    gov.getOverview.mockRejectedValueOnce(err(404, 'not-found'))
    gov.getTransparency.mockRejectedValueOnce(err(404, 'not-found'))
    const w = mnt(GovernancePage)
    await flushPromises()
    expect(w.find('[data-testid="gov-unavailable"]').exists()).toBe(true)
    expect(w.find('[data-testid="gov-confirm"]').exists()).toBe(false)
  })

  it('aviso de coerência R1: claim Firebase admin sem papel admin na comunidade', async () => {
    state.admin = false
    gov.getOverview.mockRejectedValueOnce(err(403, 'forbidden'))
    gov.getTransparency.mockResolvedValueOnce({
      ...transp,
      reports_total: 0,
      kept: 0,
      removed: 0,
      appeals: 0,
    })
    const w = mnt(GovernancePage)
    await flushPromises()
    expect(w.find('[data-testid="gov-coherence"]').exists()).toBe(true)
  })
})
