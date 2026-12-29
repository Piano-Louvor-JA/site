import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

/**
 * Recarregar /minha-area/gm ou /admin/correcoes: o Firebase ainda está resolvendo a sessão
 * (loading=true, user=null). O guard tem de ESPERAR antes de ler papéis, senão expulsa GM válido.
 * Fail-closed: sem sessão, usuário comum, papel pausado, API fora ou tempo esgotado negam.
 */
const mockUser = ref<unknown>(null)
const mockLoading = ref(false)
vi.stubGlobal('useFirebaseAuth', () => ({ user: mockUser, loading: mockLoading }))
vi.mock('~/composables/useFirebaseAuth', () => ({
  useFirebaseAuth: () => ({ user: mockUser, loading: mockLoading }),
}))
vi.stubGlobal('defineNuxtRouteMiddleware', <T>(h: T) => h)
const navigateTo = vi.fn((x: unknown) => x)
vi.stubGlobal('navigateTo', navigateTo)
const mockFetch = vi.fn()
vi.stubGlobal('$fetch', mockFetch)
vi.stubGlobal('useRuntimeConfig', () => ({ public: { pianoApiBase: 'https://api.test' } }))

import { __resetCommunityRolesForTests } from '~/composables/useCommunityRoles'
import mw from '~/middleware/community-role'

const run = (path: string) =>
  (mw as unknown as (to: { path: string }) => Promise<unknown>)({ path })
const fakeUser = { uid: 'u1', getIdToken: async () => 'tok' }
const gm = { roles: [{ role: 'gm', status: 'active', term_end: null }], user: { id_user: 7 } }

describe('community-role espera a sessão Firebase', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    __resetCommunityRolesForTests()
    navigateTo.mockClear()
    mockFetch.mockReset()
    mockUser.value = null
    mockLoading.value = false
  })
  afterEach(() => vi.useRealTimers())

  it('sessão que resolve com atraso + GM ativo: entra', async () => {
    mockLoading.value = true
    mockFetch.mockResolvedValue(gm)
    const p = run('/minha-area/gm')
    await vi.advanceTimersByTimeAsync(500)
    mockUser.value = fakeUser
    mockLoading.value = false
    await vi.advanceTimersByTimeAsync(200)
    expect(await p).toBeUndefined()
    expect(navigateTo).not.toHaveBeenCalled()
  })

  it('sem sessão (loading resolve sem user): nega', async () => {
    await run('/admin/correcoes')
    expect(navigateTo).toHaveBeenCalledWith({ path: '/minha-area', query: { acesso: 'negado' } })
  })

  it('usuário comum: nega', async () => {
    mockUser.value = fakeUser
    mockFetch.mockResolvedValue({ roles: [] })
    await run('/minha-area/gm')
    expect(navigateTo).toHaveBeenCalled()
  })

  it('papel pausado: nega', async () => {
    mockUser.value = fakeUser
    mockFetch.mockResolvedValue({ roles: [{ role: 'gm', status: 'paused', term_end: null }] })
    await run('/minha-area/gm')
    expect(navigateTo).toHaveBeenCalled()
  })

  it('API fora do ar: nega', async () => {
    mockUser.value = fakeUser
    mockFetch.mockRejectedValue(new Error('down'))
    await run('/admin/correcoes')
    expect(navigateTo).toHaveBeenCalled()
  })

  it('tempo esgotado (loading nunca resolve): nega', async () => {
    mockLoading.value = true
    const p = run('/minha-area/gm')
    await vi.advanceTimersByTimeAsync(3500)
    await p
    expect(navigateTo).toHaveBeenCalledWith({ path: '/minha-area', query: { acesso: 'negado' } })
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('/admin/governanca: GM (não admin) nega; admin entra', async () => {
    mockUser.value = fakeUser
    mockFetch.mockResolvedValue(gm)
    await run('/admin/governanca')
    expect(navigateTo).toHaveBeenCalledTimes(1)
    __resetCommunityRolesForTests()
    navigateTo.mockClear()
    mockFetch.mockResolvedValue({ roles: [{ role: 'admin', status: 'active', term_end: null }] })
    expect(await run('/admin/governanca')).toBeUndefined()
  })
})
