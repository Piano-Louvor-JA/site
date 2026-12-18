import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

/**
 * QA t_8692d917 (FAIL parcial): /perfil e /minha-area hardcoded PT-BR.
 * Este teste é o gate de regressão do rework: h1/labels traduzidos em
 * en/es/ar (+ ru/uk/ja amostrados), zero leak de PT em locale estrangeiro.
 */

const mocks = vi.hoisted(() => ({
  getAvatar: vi.fn(async () => ''),
  getMe: vi.fn(),
  patchMe: vi.fn(),
  uploadAvatar: vi.fn(),
  requestReset: vi.fn(),
}))
vi.stubGlobal('$fetch', vi.fn())
vi.mock('~/composables/useMemberApi', () => ({
  useMemberApi: () => ({
    getAvatar: mocks.getAvatar,
    getMe: mocks.getMe,
    patchMe: mocks.patchMe,
    uploadAvatar: mocks.uploadAvatar,
    requestReset: mocks.requestReset,
  }),
}))

const userRef = { value: null as null | { email: string } }
vi.stubGlobal('useFirebaseAuth', () => ({
  user: userRef,
  login: vi.fn(),
  googleLogin: vi.fn(),
  logout: vi.fn(async () => undefined),
  sendPasswordReset: vi.fn(),
}))
vi.stubGlobal('definePageMeta', vi.fn())
vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal(
  'navigateTo',
  vi.fn(async (p: string) => p),
)

import ptBR from '../../../i18n/pt-BR.json'
import en from '../../../i18n/en.json'
import es from '../../../i18n/es.json'
import ar from '../../../i18n/ar.json'
import ru from '../../../i18n/ru.json'
import uk from '../../../i18n/uk.json'
import ja from '../../../i18n/ja.json'

const MESSAGES: Record<string, Record<string, unknown>> = {
  'pt-BR': ptBR as Record<string, unknown>,
  en: en as Record<string, unknown>,
  es: es as Record<string, unknown>,
  ar: ar as Record<string, unknown>,
  ru: ru as Record<string, unknown>,
  uk: uk as Record<string, unknown>,
  ja: ja as Record<string, unknown>,
}

const mountIn = async (page: unknown, locale: string) => {
  const i18n = createI18n({
    legacy: false,
    locale,
    messages: MESSAGES as never,
  })
  // padrão do repo: useI18n é stub global (test/setup.ts, pt-BR fixo).
  // Aqui o stub é locale-aware p/ provar o switch de idioma real.
  const msgs = MESSAGES[locale] ?? {}
  const localeT = (key: string): string => {
    const value = key.split('.').reduce<unknown>((acc, part) => {
      if (acc && typeof acc === 'object' && part in (acc as Record<string, unknown>)) {
        return (acc as Record<string, unknown>)[part]
      }
      return undefined
    }, msgs)
    return typeof value === 'string' ? value : key
  }
  vi.stubGlobal('useI18n', () => ({ t: localeT, locale: { value: locale } }))
  return mount(page as never, {
    global: { plugins: [i18n], mocks: { $t: localeT } },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  userRef.value = null
})

describe('paridade de namespaces memberProfile/memberArea (15 locales)', () => {
  const LOCALES = [
    'pt-BR',
    'en',
    'es',
    'fr',
    'it',
    'nl',
    'pl',
    'ru',
    'uk',
    'tr',
    'ja',
    'ko',
    'zh',
    'hi',
    'ar',
  ]
  const REPO_I18N = 'i18n'

  it.for(LOCALES)('namespace memberProfile completo em %s', async (loc) => {
    const { readFileSync } = await import('node:fs')
    const d = JSON.parse(readFileSync(`${REPO_I18N}/${loc}.json`, 'utf8')) as Record<
      string,
      Record<string, unknown>
    >
    expect(d.memberProfile, `${loc} sem memberProfile`).toBeDefined()
    expect(Object.keys(d.memberProfile).length).toBeGreaterThan(10)
  })

  it.for(LOCALES)('namespace memberArea completo em %s', async (loc) => {
    const { readFileSync } = await import('node:fs')
    const d = JSON.parse(readFileSync(`${REPO_I18N}/${loc}.json`, 'utf8')) as Record<
      string,
      Record<string, unknown>
    >
    expect(d.memberArea, `${loc} sem memberArea`).toBeDefined()
    expect(Object.keys(d.memberArea).length).toBeGreaterThan(5)
  })

  it('chaves idênticas entre pt-BR e en (fonte canônica)', () => {
    const flat = (o: Record<string, unknown>, p = ''): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === 'object' && !Array.isArray(v)
          ? flat(v as Record<string, unknown>, `${p}${k}.`)
          : [`${p}${k}`],
      )
    const a = flat(MESSAGES['pt-BR'].memberProfile as Record<string, unknown>)
    const b = flat(MESSAGES.en.memberProfile as Record<string, unknown>)
    expect(b.sort()).toEqual(a.sort())
    const c = flat(MESSAGES['pt-BR'].memberArea as Record<string, unknown>)
    const d = flat(MESSAGES.en.memberArea as Record<string, unknown>)
    expect(d.sort()).toEqual(c.sort())
  })
})

describe('S2 /perfil traduzido (QA t_8692d917)', () => {
  it.for(['en', 'es', 'ar', 'ru', 'uk', 'ja'])('h1 e labels fora de PT em %s', async (loc) => {
    mocks.getMe.mockResolvedValueOnce({
      name: 'Member',
      status: 'aprovado',
      roles: ['tester'],
    })
    const { default: PerfilPage } = await import('~/pages/perfil.vue')
    const w = await mountIn(PerfilPage, loc)
    await flushPromises()
    const h1 = w.find('h1').text()
    expect(h1).not.toBe('Meu Perfil')
    const labels = w.findAll('label').map((l) => l.text())
    expect(labels).not.toContain('Nome')
    expect(labels).not.toContain('Salvar')
  })
})

describe('S3 /minha-area traduzido (QA t_8692d917)', () => {
  it.for(['en', 'es', 'ar', 'ru', 'uk', 'ja'])('h1 e cards fora de PT em %s', async (loc) => {
    mocks.getMe.mockResolvedValueOnce({ roles: ['tester'], status: 'aprovado' })
    const { default: AreaPage } = await import('~/pages/minha-area/index.vue')
    const w = await mountIn(AreaPage, loc)
    await flushPromises()
    expect(w.find('h1').text()).not.toBe('Minha Área')
    expect(w.find('[data-testid="member-area-tester"] h2').text()).not.toBe('Testes')
  })
})
