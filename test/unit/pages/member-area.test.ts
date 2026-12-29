import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { readFileSync } from 'node:fs'

/**
 * SPEC piano-site-area-membro v1.0.0 (frozen) — S1/S2/S3/S4.
 * AC12: /login /perfil /minha-area noindex + robots.txt, sem âncora
 * "Entrar" na nav pública. AC1b: reset via API. AC10: revisao visível.
 * AC6: cards por papel.
 */

const mocks = vi.hoisted(() => ({
  getAvatar: vi.fn(async () => ''),
  getMe: vi.fn(),
  patchMe: vi.fn(),
  uploadAvatar: vi.fn(),
  requestReset: vi.fn(),
}))
const fetchMock = vi.fn()
vi.stubGlobal('$fetch', fetchMock)

// import explícito nas páginas → mock de módulo obrigatório
vi.mock('~/composables/useMemberApi', () => ({
  useMemberApi: () => ({
    getAvatar: mocks.getAvatar,
    getMe: mocks.getMe,
    patchMe: mocks.patchMe,
    uploadAvatar: mocks.uploadAvatar,
    requestReset: mocks.requestReset,
  }),
}))

const loginMock = vi.fn()
const googleMock = vi.fn()
const logoutMock = vi.fn(async (_redirect?: string) => undefined)
const userRef = { value: null as null | { email: string } }

const getMeMock = mocks.getMe
const patchMeMock = mocks.patchMe
const uploadAvatarMock = mocks.uploadAvatar
const requestResetMock = mocks.requestReset

vi.stubGlobal('useFirebaseAuth', () => ({
  user: userRef,
  login: loginMock,
  googleLogin: googleMock,
  logout: logoutMock,
  sendPasswordReset: vi.fn(),
}))
vi.stubGlobal('useMemberApi', () => ({
  getMe: getMeMock,
  patchMe: patchMeMock,
  uploadAvatar: uploadAvatarMock,
  requestReset: requestResetMock,
}))

vi.stubGlobal('definePageMeta', vi.fn())
const headCalls: unknown[] = []
vi.stubGlobal('useHead', (opts: unknown) => headCalls.push(opts))
vi.stubGlobal(
  'navigateTo',
  vi.fn(async (p: string) => p),
)

const mountPage = async (page: unknown) => {
  const { createI18n } = await import('vue-i18n')
  const pt = (await import('../../../i18n/pt-BR.json')).default
  const i18n = createI18n({ legacy: false, locale: 'pt', messages: { pt } })
  return mount(page as never, {
    global: { plugins: [i18n], mocks: { $t: i18n.global.t } },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  headCalls.length = 0
  userRef.value = null
})

describe('S1 /login (AC1b, AC12)', () => {
  it('renderiza email+senha, Google e esqueci minha senha', async () => {
    const { default: LoginPage } = await import('~/pages/login.vue')
    const w = await mountPage(LoginPage)
    expect(w.find('[data-testid="member-email"]').exists()).toBe(true)
    expect(w.find('[data-testid="member-password"]').exists()).toBe(true)
    expect(w.find('[data-testid="member-google"]').exists()).toBe(true)
    expect(w.find('[data-testid="member-reset"]').exists()).toBe(true)
  })

  it('esqueci minha senha chama a API (anti-enumeration server-side)', async () => {
    requestResetMock.mockResolvedValueOnce(undefined)
    const { default: LoginPage } = await import('~/pages/login.vue')
    const w = await mountPage(LoginPage)
    await w.find('[data-testid="member-email"]').setValue('willen@t.com')
    await w.find('[data-testid="member-reset"]').trigger('click')
    expect(requestResetMock).toHaveBeenCalledWith('willen@t.com')
    expect(w.find('[data-testid="member-reset-sent"]').exists()).toBe(true)
  })
})

describe('S2 /perfil (AC10, AC12)', () => {
  it('exibe o blob privado e libera sua URL ao sair da página', async () => {
    getMeMock.mockResolvedValueOnce({
      name: 'Membro',
      status: 'pendente',
      avatar_url: '/custom/7/membros/avatar.png',
    })
    mocks.getAvatar.mockResolvedValueOnce(new Blob(['image']) as never)
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:private-avatar')
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const { default: PerfilPage } = await import('~/pages/perfil.vue')
    const w = await mountPage(PerfilPage)
    await flushPromises()
    expect(mocks.getAvatar).toHaveBeenCalledWith('/custom/7/membros/avatar.png')
    expect(w.find('[data-testid="profile-avatar"]').attributes('src')).toBe('blob:private-avatar')
    w.unmount()
    expect(revoke).toHaveBeenCalledWith('blob:private-avatar')
    create.mockRestore()
    revoke.mockRestore()
  })

  it('exibe erros de gravação mesmo depois de carregar o perfil', async () => {
    getMeMock.mockResolvedValueOnce({ name: 'Membro', status: 'pendente' })
    patchMeMock.mockRejectedValueOnce(new Error('Falha ao salvar'))
    const { default: PerfilPage } = await import('~/pages/perfil.vue')
    const w = await mountPage(PerfilPage)
    await flushPromises()
    await w.find('form').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="profile-error"]').text()).toContain('Falha ao salvar')
    expect(w.find('[data-testid="profile-name"]').exists()).toBe(true)
  })

  it('mostra status revisao + review_note e salva whitelist', async () => {
    getMeMock.mockResolvedValueOnce({
      name: 'Gaviao',
      bio: '',
      github: '',
      instagram: '',
      avatar_url: null,
      status: 'revisao',
      review_note: 'ajuste seu nome',
      roles: ['tester'],
    })
    patchMeMock.mockResolvedValueOnce({ name: 'Nome Ok', status: 'pendente' })
    const { default: PerfilPage } = await import('~/pages/perfil.vue')
    const w = await mountPage(PerfilPage)
    await flushPromises()

    expect(w.find('[data-testid="profile-status"]').attributes('data-status')).toBe('revisao')
    expect(w.find('[data-testid="profile-review-note"]').text()).toContain('ajuste seu nome')

    await w.find('[data-testid="profile-name"]').setValue('Nome Ok')
    await w.find('[data-testid="profile-save"]').trigger('submit')
    await flushPromises()
    expect(patchMeMock).toHaveBeenCalledWith(expect.objectContaining({ name: 'Nome Ok' }))
    // whitelist: patch NUNCA envia roles/status
    const arg = patchMeMock.mock.calls[0][0] as Record<string, unknown>
    expect(arg.roles).toBeUndefined()
    expect(arg.status).toBeUndefined()
  })

  it('card Segurança com alterar senha via reset', async () => {
    getMeMock.mockResolvedValueOnce({ name: 'W', status: 'aprovado', roles: ['tester'] })
    requestResetMock.mockResolvedValueOnce(undefined)
    userRef.value = { email: 'willen@t.com' }
    const { default: PerfilPage } = await import('~/pages/perfil.vue')
    const w = await mountPage(PerfilPage)
    await flushPromises()
    await w.find('[data-testid="profile-change-password"]').trigger('click')
    expect(requestResetMock).toHaveBeenCalledWith('willen@t.com')
    expect(w.find('[data-testid="profile-reset-sent"]').exists()).toBe(true)
  })
})

describe('S3 /minha-area (AC6)', () => {
  it('tester vê card de builds+relato; developer vê repos; comum vê boas-vindas', async () => {
    const { default: AreaPage } = await import('~/pages/minha-area/index.vue')

    getMeMock.mockResolvedValueOnce({ roles: ['tester'], status: 'aprovado' })
    let w = await mountPage(AreaPage)
    await flushPromises()
    expect(w.find('[data-testid="member-area-tester"]').exists()).toBe(true)
    expect(w.find('[data-testid="member-area-report"]').exists()).toBe(true)

    getMeMock.mockResolvedValueOnce({ roles: ['dev'], status: 'aprovado' })
    w = await mountPage(AreaPage)
    await flushPromises()
    expect(w.find('[data-testid="member-area-developer"]').exists()).toBe(true)
    expect(w.find('[data-testid="member-area-tester"]').exists()).toBe(false)

    getMeMock.mockResolvedValueOnce({ roles: [], status: 'aprovado' })
    w = await mountPage(AreaPage)
    await flushPromises()
    expect(w.find('[data-testid="member-area-comum"]').exists()).toBe(true)
  })
})

describe('saída da área de membro', () => {
  it('Sair encerra a sessão e retorna ao login de membro', async () => {
    getMeMock.mockResolvedValueOnce({ roles: [], status: 'aprovado' })
    userRef.value = { email: 'member@example.test' }
    const { default: AreaPage } = await import('~/pages/minha-area/index.vue')
    const wrapper = await mountPage(AreaPage)
    await flushPromises()
    await wrapper.find('[data-testid="member-area-logout-link"]').trigger('click')
    expect(logoutMock).toHaveBeenCalledWith('/login')
  })
})

describe('S4 não-indexação (AC12)', () => {
  it('/login, /perfil e /minha-area declaram robots noindex no useHead', async () => {
    const { default: LoginPage } = await import('~/pages/login.vue')
    const { default: PerfilPage } = await import('~/pages/perfil.vue')
    const { default: AreaPage } = await import('~/pages/minha-area/index.vue')
    getMeMock.mockResolvedValue({ roles: [], status: 'aprovado' })

    await mountPage(LoginPage)
    await mountPage(PerfilPage)
    await mountPage(AreaPage)
    await flushPromises()

    const meta = headCalls.map(
      (c) => (c as { meta?: { content?: string }[] }).meta?.[0]?.content ?? '',
    )
    expect(meta.filter((m) => m === 'noindex, nofollow')).toHaveLength(3)
  })

  it('robots.txt bloqueia /login, /perfil, /minha-area', () => {
    const robots = readFileSync('public/robots.txt', 'utf8')
    expect(robots).toMatch(/Disallow: \/login/)
    expect(robots).toMatch(/Disallow: \/perfil/)
    expect(robots).toMatch(/Disallow: \/minha-area/)
  })

  it('header público não tem âncora "Entrar" para a área de membro', async () => {
    // o header do site é o TheHeader.vue: nenhum link para /login
    const files = ['app/components/AppHeader.vue', 'app/components/TheHeader.vue']
    const { existsSync } = await import('node:fs')
    const existing = files.filter((f) => existsSync(f))
    expect(existing.length, 'pelo menos um componente de header deve existir').toBeGreaterThan(0)
    const found = existing.map((f) => readFileSync(f, 'utf8')).join('')
    expect(found).not.toMatch(/href=["']\/login["']/)
    expect(found).not.toMatch(/to=["']\/login["']/)
    expect(found).not.toMatch(/\/minha-area|\/perfil/)
  })
})
