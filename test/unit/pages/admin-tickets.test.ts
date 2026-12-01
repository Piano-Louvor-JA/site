import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import TicketsPage from '~/pages/admin/tickets.vue'

const listIntakeMock = vi.fn()
const listTicketsMock = vi.fn()
const getTriageDetailMock = vi.fn()
const triageIntakeMock = vi.fn()

vi.mock('~/composables/useTicketsApi', () => ({
  useTicketsApi: () => ({
    listIntake: listIntakeMock,
    listTickets: listTicketsMock,
    getTriageDetail: getTriageDetailMock,
    triageIntake: triageIntakeMock,
  }),
}))

vi.stubGlobal('definePageMeta', vi.fn())
vi.stubGlobal('useAppHead', vi.fn())

const mountPage = async () => {
  const { createI18n } = await import('vue-i18n')
  const pt = (await import('../../../i18n/pt-BR.json')).default
  const i18n = createI18n({ legacy: false, locale: 'pt', messages: { pt } })
  const wrapper = mount(TicketsPage, {
    global: { plugins: [i18n], mocks: { $t: i18n.global.t } },
  })
  await flushPromises()
  return wrapper
}

describe('admin/tickets.vue (SPEC-B1.2)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    listTicketsMock.mockResolvedValue({ data: [] })
  })

  it('renderiza fila de intake e abre detalhe com diagnóstico colapsável', async () => {
    listIntakeMock.mockResolvedValueOnce({
      data: [
        {
          id: 'tr-1',
          protocol: 'ABC-1234',
          requester_name: 'Maria',
          subject: 'Erro no app',
          status: 'new',
          created_at: '2026-11-28T00:00:00Z',
        },
      ],
    })
    getTriageDetailMock.mockResolvedValueOnce({
      id: 'tr-1',
      protocol: 'ABC-1234',
      requester_name: 'Maria',
      requester_email: 'maria@example.com',
      subject: 'Erro no app',
      message: 'App travou ao abrir',
      status: 'new',
      diagnostics: { meta: { versao: '1.17.0' } },
    })

    const wrapper = await mountPage()
    expect(wrapper.text()).toContain('ABC-1234')
    expect(wrapper.find('.tickets-detail-box').exists()).toBe(false)

    await wrapper.find('.tickets-detail-btn').trigger('click')
    await flushPromises()

    expect(getTriageDetailMock).toHaveBeenCalledWith('tr-1')
    expect(wrapper.find('.tickets-detail-msg').text()).toContain('App travou ao abrir')
    expect(wrapper.find('.tickets-diag pre').text()).toContain('1.17.0')
  })

  it('oculta bloco de diagnóstico quando diagnostics é null', async () => {
    listIntakeMock.mockResolvedValueOnce({
      data: [
        {
          id: 'tr-2',
          protocol: 'XYZ-9999',
          requester_name: 'João',
          subject: 'Dúvida',
          status: 'new',
          created_at: '2026-11-28T00:00:00Z',
        },
      ],
    })
    getTriageDetailMock.mockResolvedValueOnce({
      id: 'tr-2',
      message: 'Sem anexo',
      diagnostics: null,
    })

    const wrapper = await mountPage()
    await wrapper.find('.tickets-detail-btn').trigger('click')
    await flushPromises()

    expect(wrapper.find('.tickets-detail-msg').text()).toContain('Sem anexo')
    expect(wrapper.find('.tickets-diag').exists()).toBe(false)
  })
})
