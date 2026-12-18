import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

/**
 * SPEC F5 RF-0.5 / RF-4.5 / AC-12 — Minha área: cartão "Painel do GM" só com
 * gm|admin (Governança só com admin); sem papel NÃO há entrada; banner de strike
 * do próprio usuário; aviso quando a rota direta foi negada.
 */
const state = vi.hoisted(() => ({ gm: false, admin: false }))
const route = vi.hoisted(() => ({ query: {} as Record<string, string> }))
const getMe = vi.hoisted(() => vi.fn())

vi.mock('~/composables/useMemberApi', () => ({ useMemberApi: () => ({ getMe }) }))
vi.mock('~/composables/useCommunityRoles', () => ({
  useCommunityRoles: () => ({
    isAdmin: {
      get value() {
        return state.admin
      },
    },
    isModerator: {
      get value() {
        return state.gm || state.admin
      },
    },
    ensure: vi.fn(async () => undefined),
  }),
}))
vi.mock('~/components/moderation/StrikeBanner.vue', () => ({
  default: { name: 'StrikeBanner', template: '<div data-testid="strike-stub" />' },
}))
vi.stubGlobal('useFirebaseAuth', () => ({ logout: vi.fn() }))
vi.stubGlobal('definePageMeta', vi.fn())
vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('useRuntimeConfig', () => ({ public: { telemetriaDsn: '' } }))
vi.stubGlobal('useRoute', () => route)

import { createI18n } from 'vue-i18n'
import ptJson from '../../../i18n/pt-BR.json'
const realI18n = createI18n({ legacy: false, locale: 'pt', messages: { pt: ptJson } })
vi.stubGlobal('useI18n', () => realI18n.global)

import AreaPage from '~/pages/minha-area/index.vue'

const mountArea = async () => {
  const w = mount(AreaPage, { global: { plugins: [realI18n] } })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  state.gm = false
  state.admin = false
  route.query = {}
  getMe.mockResolvedValue({ roles: [], status: 'aprovado' })
})

describe('Minha área — entrada do Painel do GM e Governança', () => {
  it('sem papel: nenhuma entrada de moderação', async () => {
    const w = await mountArea()
    expect(w.find('[data-testid="member-area-gm"]').exists()).toBe(false)
    expect(w.find('[data-testid="member-area-governance"]').exists()).toBe(false)
  })
  it('gm vê só "Painel do GM" apontando para /minha-area/gm', async () => {
    state.gm = true
    const w = await mountArea()
    const link = w.find('[data-testid="member-area-gm"]')
    expect(link.exists()).toBe(true)
    expect(w.find('[data-testid="member-area-governance"]').exists()).toBe(false)
  })
  it('admin vê Painel do GM e Governança', async () => {
    state.admin = true
    const w = await mountArea()
    expect(w.find('[data-testid="member-area-gm"]').exists()).toBe(true)
    expect(w.find('[data-testid="member-area-governance"]').exists()).toBe(true)
  })
  it('renderiza o banner de strike do próprio usuário', async () => {
    const w = await mountArea()
    expect(w.find('[data-testid="strike-stub"]').exists()).toBe(true)
  })
  it('falha do perfil (/members/me) NÃO esconde a entrada do Painel do GM (moderação independe do perfil)', async () => {
    state.gm = true
    getMe.mockRejectedValueOnce(new Error('500 Internal Server Error'))
    const w = await mountArea()
    expect(w.find('[data-testid="member-area-error"]').exists()).toBe(true)
    expect(w.find('[data-testid="member-area-gm"]').exists()).toBe(true)
  })

  it('?acesso=negado mostra aviso acessível (rota direta sem papel)', async () => {
    route.query = { acesso: 'negado' }
    const w = await mountArea()
    const n = w.find('[data-testid="member-area-denied"]')
    expect(n.exists()).toBe(true)
    expect(n.attributes('role')).toBe('alert')
  })
})
