import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

/**
 * Produção não vaza erro cru: `[GET] "http://localhost:3199/v1/custom/members/me": 500 …`
 * nunca aparece para o usuário. Em devmode o texto cru PODE aparecer (diagnóstico).
 */
const RAW = '[GET] "http://localhost:3199/v1/custom/members/me": 500 Internal Server Error'
const route = vi.hoisted(() => ({ query: {} as Record<string, string> }))
const getMe = vi.hoisted(() => vi.fn())

vi.mock('~/composables/useMemberApi', () => ({ useMemberApi: () => ({ getMe }) }))
vi.mock('~/composables/useCommunityRoles', () => ({
  useCommunityRoles: () => ({
    isAdmin: { value: false },
    isModerator: { value: false },
    ensure: vi.fn(async () => undefined),
  }),
}))
vi.mock('~/components/moderation/StrikeBanner.vue', () => ({
  default: { name: 'StrikeBanner', template: '<div />' },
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

const serverError = () => Object.assign(new Error(RAW), { statusCode: 500, status: 500 })

const mountArea = async () => {
  const w = mount(AreaPage, { global: { plugins: [realI18n] } })
  await flushPromises()
  return w
}

beforeEach(() => {
  getMe.mockReset()
  getMe.mockRejectedValue(serverError())
})
afterEach(() => vi.unstubAllEnvs())

describe('Minha área — erro do /members/me', () => {
  it('produção: mostra mensagem amigável, sem URL, porta, status ou "Internal Server Error"', async () => {
    vi.stubEnv('DEV', false)
    const text = (await mountArea()).get('[data-testid="member-area-error"]').text()
    expect(text).toBe(ptJson.errors.server)
    expect(text).not.toMatch(/localhost|http|3199|500|Internal Server Error|\[GET\]/i)
  })

  it('API fora do ar (sem resposta): mensagem de rede, também sem vazar', async () => {
    vi.stubEnv('DEV', false)
    getMe.mockRejectedValue(
      new TypeError('[GET] "https://api.x/v1/custom/members/me": <no response> Failed to fetch'),
    )
    const text = (await mountArea()).get('[data-testid="member-area-error"]').text()
    expect(text).toBe(ptJson.errors.network)
    expect(text).not.toMatch(/https?:|<no response>/i)
  })

  it('devmode: o erro cru aparece (diagnóstico para quem desenvolve)', async () => {
    vi.stubEnv('DEV', true)
    const text = (await mountArea()).get('[data-testid="member-area-error"]').text()
    expect(text).toContain('localhost:3199')
  })
})
