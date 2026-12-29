import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

/**
 * SPEC F5 RF-1.2/1.5 — ReportDialog: categorias leves/graves, texto resumido do
 * CoC, motivo obrigatório (≥10) em "Outro"; 403 account-too-new / 429 / duplicate
 * tratados; erro NUNCA vira sucesso.
 */
const api = vi.hoisted(() => ({ reportContent: vi.fn() }))
vi.mock('~/composables/useModerationApi', async (orig) => ({
  ...(await orig<typeof import('~/composables/useModerationApi')>()),
  useModerationApi: () => api,
}))

import { createI18n } from 'vue-i18n'
import ptJson from '../../../i18n/pt-BR.json'
const realI18n = createI18n({ legacy: false, locale: 'pt', messages: { pt: ptJson } })
vi.stubGlobal('useI18n', () => realI18n.global)

import ReportDialog from '~/components/moderation/ReportDialog.vue'

const mnt = () =>
  mount(ReportDialog, {
    props: { targetType: 'collection', targetId: 5 },
    global: { plugins: [realI18n] },
  })
const err = (status: number, code: string) => Object.assign(new Error(code), { status, code })

beforeEach(() => vi.clearAllMocks())

describe('ReportDialog', () => {
  it('emits cancel from Escape and from the cancel button', async () => {
    const w = mnt()
    await w.find('form').trigger('keydown', { key: 'Escape' })
    await w.find('button[type="button"]').trigger('click')
    expect(w.emitted('cancel')).toHaveLength(2)
  })

  it('blocks invalid form submissions even when submitted without the button', async () => {
    const w = mnt()
    await w.find('[data-testid="report-category"]').setValue('outro')
    await w.find('form').trigger('submit')
    expect(api.reportContent).not.toHaveBeenCalled()
  })

  it.each([new Error('offline'), { code: 'unknown-error' }])(
    'shows a safe fallback for unrecognized API errors',
    async (failure) => {
      api.reportContent.mockRejectedValueOnce(failure)
      const w = mnt()
      await w.find('form').trigger('submit')
      await flushPromises()
      expect(w.find('[data-testid="report-feedback"]').attributes('data-ok')).toBe('false')
      expect(w.text()).not.toContain('unknown-error')
    },
  )
  it('lista as 5 categorias e mostra o resumo do CoC', () => {
    const w = mnt()
    const opts = w
      .findAll('[data-testid="report-category"] option')
      .map((o) => o.attributes('value'))
    expect(opts).toEqual(
      expect.arrayContaining(['spam', 'outro', 'doutrina', 'improprio', 'copyright']),
    )
    expect(w.text()).toContain('ocultam o item até a análise')
  })

  it('"Outro" sem motivo ≥ 10 chars: enviar desabilitado, API não chamada', async () => {
    const w = mnt()
    await w.find('[data-testid="report-category"]').setValue('outro')
    await w.find('[data-testid="report-reason"]').setValue('curto')
    expect((w.find('[data-testid="report-send"]').element as HTMLButtonElement).disabled).toBe(true)
    expect(api.reportContent).not.toHaveBeenCalled()
  })

  it('envia target_type/target_id/category/reason e confirma só após 200', async () => {
    api.reportContent.mockResolvedValueOnce({ ok: true, duplicate: false })
    const w = mnt()
    await w.find('[data-testid="report-category"]').setValue('doutrina')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(api.reportContent).toHaveBeenCalledWith({
      target_type: 'collection',
      target_id: 5,
      category: 'doutrina',
      reason: undefined,
    })
    expect(w.find('[data-testid="report-feedback"]').attributes('data-ok')).toBe('true')
    expect(w.emitted('sent')).toBeTruthy()
  })

  it('duplicate=true informa "já reportou" (não finge novo report)', async () => {
    api.reportContent.mockResolvedValueOnce({ ok: true, duplicate: true })
    const w = mnt()
    await w.find('[data-testid="report-category"]').setValue('spam')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="report-feedback"]').text()).toContain('já reportou')
  })

  it('403 account-too-new e 429 mostram mensagem e NÃO emitem sent', async () => {
    api.reportContent.mockRejectedValueOnce(err(403, 'account-too-new'))
    const w = mnt()
    await w.find('[data-testid="report-category"]').setValue('spam')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="report-feedback"]').attributes('data-ok')).toBe('false')
    expect(w.find('[data-testid="report-feedback"]').text()).toContain('muito recente')
    expect(w.emitted('sent')).toBeFalsy()

    api.reportContent.mockRejectedValueOnce(err(429, 'rate-limited'))
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="report-feedback"]').text()).toContain('Limite diário')
  })

  it('erro 500 nunca vira sucesso', async () => {
    api.reportContent.mockRejectedValueOnce(err(500, 'request-failed'))
    const w = mnt()
    await w.find('[data-testid="report-category"]').setValue('spam')
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="report-feedback"]').attributes('data-ok')).toBe('false')
    expect(w.emitted('sent')).toBeFalsy()
  })
})
