import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * /admin/correcoes cai no ramo `isModerator` (gm|admin ativo em community_roles);
 * só /admin/governanca exige admin. Sem papel ⇒ nega (fail-closed).
 */
const state = vi.hoisted(() => ({ admin: false, moderator: false }))
vi.mock('~/composables/useCommunityRoles', () => ({
  useCommunityRoles: () => ({
    ensure: async () => {},
    isAdmin: { value: state.admin },
    isModerator: { value: state.moderator },
  }),
}))
vi.stubGlobal('defineNuxtRouteMiddleware', <T>(h: T) => h)
vi.stubGlobal('useFirebaseAuth', () => ({
  user: { value: { uid: 'u1' } },
  loading: { value: false },
}))
const navigateTo = vi.fn((x: unknown) => x)
vi.stubGlobal('navigateTo', navigateTo)

describe('community-role em /admin/correcoes', () => {
  beforeEach(() => {
    navigateTo.mockClear()
    state.admin = false
    state.moderator = false
  })

  async function run(path: string) {
    const { default: mw } = await import('~/middleware/community-role')
    return (mw as unknown as (to: { path: string }) => Promise<unknown>)({ path })
  }

  it('GM (moderador, não admin) entra', async () => {
    state.moderator = true
    expect(await run('/admin/correcoes')).toBeUndefined()
  })

  it('sem papel é redirecionado para /minha-area', async () => {
    await run('/admin/correcoes')
    expect(navigateTo).toHaveBeenCalledWith({ path: '/minha-area', query: { acesso: 'negado' } })
  })

  it('/admin/governanca continua exclusivo de admin', async () => {
    state.moderator = true
    await run('/admin/governanca')
    expect(navigateTo).toHaveBeenCalled()
  })
})
