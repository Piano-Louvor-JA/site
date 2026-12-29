import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'

/**
 * SPEC F5 RF-0.2/0.5 + PLAN R1: papéis vêm de /auth/me (community_roles na API),
 * cache máx. 10 min, refresh ao 403; sem papel = sem poder (fail-closed no UI;
 * a barreira real é o 403 da API).
 */
const fetchMock = vi.fn()
vi.stubGlobal('$fetch', fetchMock)

const userRef = { value: { email: 'gm@t.com', getIdToken: vi.fn(async () => 'tok-1') } as unknown }
vi.mock('~/composables/useFirebaseAuth', () => ({
  useFirebaseAuth: () => ({ user: userRef }),
}))

const me = (roles: unknown[]) => ({ user: { id_user: 7, email: 'gm@t.com' }, roles })

describe('useCommunityRoles', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    fetchMock.mockReset()
    userRef.value = { email: 'gm@t.com', getIdToken: vi.fn(async () => 'tok-1') }
  })
  afterEach(async () => {
    const { __resetCommunityRolesForTests } = await import('~/composables/useCommunityRoles')
    __resetCommunityRolesForTests()
    vi.useRealTimers()
  })

  it('refresh lê roles de GET /v1/custom/auth/me com Bearer', async () => {
    fetchMock.mockResolvedValueOnce(me([{ role: 'gm', status: 'active', term_end: null }]))
    const { useCommunityRoles } = await import('~/composables/useCommunityRoles')
    const r = useCommunityRoles()
    await r.refresh()
    const [url, opts] = fetchMock.mock.calls[0]
    expect(url).toContain('/v1/custom/auth/me')
    expect(opts.headers.Authorization).toBe('Bearer tok-1')
    // community_roles vive no tenant 'piano' (SPEC F5 §4); 'pianolouvorja' devolveria roles vazios
    expect(opts.headers['X-Tenant']).toBe('piano')
    expect(r.hasRole('gm')).toBe(true)
    expect(r.hasRole('admin')).toBe(false)
    expect(r.isModerator.value).toBe(true)
  })

  it('userId vem de /auth/me (user.id_user) e zera sem sessão/erro (UX D8)', async () => {
    fetchMock.mockResolvedValueOnce(me([{ role: 'gm', status: 'active', term_end: null }]))
    const { useCommunityRoles } = await import('~/composables/useCommunityRoles')
    const r = useCommunityRoles()
    await r.refresh()
    expect(r.userId.value).toBe(7)
    fetchMock.mockRejectedValueOnce(new Error('boom'))
    await r.onForbidden()
    expect(r.userId.value).toBeNull()
  })

  it('sem papel (array vazio) → hasRole false e isModerator false', async () => {
    fetchMock.mockResolvedValueOnce(me([]))
    const { useCommunityRoles } = await import('~/composables/useCommunityRoles')
    const r = useCommunityRoles()
    await r.refresh()
    expect(r.hasRole('gm')).toBe(false)
    expect(r.hasRole('admin')).toBe(false)
    expect(r.isModerator.value).toBe(false)
  })

  it('papel pausado NÃO concede poder (só active conta)', async () => {
    fetchMock.mockResolvedValueOnce(me([{ role: 'gm', status: 'paused', term_end: '2026-01-01' }]))
    const { useCommunityRoles } = await import('~/composables/useCommunityRoles')
    const r = useCommunityRoles()
    await r.refresh()
    expect(r.hasRole('gm')).toBe(false)
    expect(r.isModerator.value).toBe(false)
  })

  it('ensure usa cache por 10 min e revalida depois (RF-0.2)', async () => {
    fetchMock.mockResolvedValue(me([{ role: 'gm', status: 'active', term_end: null }]))
    const { useCommunityRoles } = await import('~/composables/useCommunityRoles')
    const r = useCommunityRoles()
    await r.ensure()
    await r.ensure()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(9 * 60_000)
    await r.ensure()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(2 * 60_000)
    await r.ensure()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('revogação é detectada no próximo refresh: papel some', async () => {
    fetchMock
      .mockResolvedValueOnce(me([{ role: 'gm', status: 'active', term_end: null }]))
      .mockResolvedValueOnce(me([]))
    const { useCommunityRoles } = await import('~/composables/useCommunityRoles')
    const r = useCommunityRoles()
    await r.refresh()
    expect(r.hasRole('gm')).toBe(true)
    await r.refresh()
    expect(r.hasRole('gm')).toBe(false)
  })

  it('erro da API → roles vazios e error preenchido (nunca concede por falha)', async () => {
    fetchMock.mockRejectedValueOnce(Object.assign(new Error('boom'), { status: 500 }))
    const { useCommunityRoles } = await import('~/composables/useCommunityRoles')
    const r = useCommunityRoles()
    await r.refresh()
    expect(r.hasRole('admin')).toBe(false)
    expect(r.error.value).toBeTruthy()
  })

  it('sem usuário logado → sem poder e sem chamar a API', async () => {
    userRef.value = null
    const { useCommunityRoles } = await import('~/composables/useCommunityRoles')
    const r = useCommunityRoles()
    await r.refresh()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(r.hasRole('gm')).toBe(false)
  })

  it('troca de conta invalida o cache: roles do usuário anterior NUNCA valem para o novo', async () => {
    fetchMock
      .mockResolvedValueOnce(me([{ role: 'gm', status: 'active', term_end: null }]))
      .mockResolvedValueOnce(me([]))
    const { useCommunityRoles } = await import('~/composables/useCommunityRoles')
    const r = useCommunityRoles()
    await r.ensure()
    expect(r.hasRole('gm')).toBe(true)
    userRef.value = { email: 'outro@t.com', getIdToken: vi.fn(async () => 'tok-2') }
    const r2 = useCommunityRoles()
    await r2.ensure()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(r2.hasRole('gm')).toBe(false)
  })

  it('onForbidden força revalidação ignorando o cache', async () => {
    fetchMock
      .mockResolvedValueOnce(me([{ role: 'gm', status: 'active', term_end: null }]))
      .mockResolvedValueOnce(me([]))
    const { useCommunityRoles } = await import('~/composables/useCommunityRoles')
    const r = useCommunityRoles()
    await r.ensure()
    await r.onForbidden()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(r.hasRole('gm')).toBe(false)
  })
})
