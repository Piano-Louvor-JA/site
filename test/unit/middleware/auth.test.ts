import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

// Mock navigateTo (SPEC v1.4: chamado com objeto { path, query })
const mockNavigateTo = vi.fn((to: unknown) => to)
vi.stubGlobal('navigateTo', mockNavigateTo)

// Mock defineNuxtRouteMiddleware — returns the async function directly
vi.stubGlobal('defineNuxtRouteMiddleware', (fn: (to: unknown) => unknown) => fn)

// Mock useFirebaseAuth with controllable user/loading
const mockUser = ref<unknown>(null)
const mockLoading = ref(false)
const mockGetIdToken = vi.fn(async () => 'id-token')
const mockFetch = vi.fn(async () => ({ authenticated: true, uid: '123' }))
vi.stubGlobal('$fetch', mockFetch)

vi.stubGlobal('useFirebaseAuth', () => ({
  user: mockUser,
  loading: mockLoading,
}))

import { default as middleware } from '~/middleware/auth'

describe('auth middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUser.value = null
    mockLoading.value = false
    mockFetch.mockResolvedValue({ authenticated: true, uid: '123' })
    mockGetIdToken.mockResolvedValue('id-token')
  })

  it('redirects to login when user is null and not loading', async () => {
    mockLoading.value = false
    mockUser.value = null

    const result = await middleware({ path: '/admin', fullPath: '/admin' } as never)
    expect(mockNavigateTo).toHaveBeenCalledWith({
      path: '/admin/login',
      query: { redirect: '/admin' },
    })
    expect(result).toEqual({ path: '/admin/login', query: { redirect: '/admin' } })
  })

  // SPEC v1.4 AC9: middleware preserva o destino (return-URL) na query redirect.
  it('preserva fullPath na query redirect (AC9)', async () => {
    mockLoading.value = false
    mockUser.value = null

    const result = await middleware({
      path: '/admin/documentacao',
      fullPath: '/admin/documentacao?slug=faq',
    } as never)
    expect(mockNavigateTo).toHaveBeenCalledWith({
      path: '/admin/login',
      query: { redirect: '/admin/documentacao?slug=faq' },
    })
    expect(result).toEqual({
      path: '/admin/login',
      query: { redirect: '/admin/documentacao?slug=faq' },
    })
  })

  it('does not redirect when user is authenticated', async () => {
    mockUser.value = { uid: '123', email: 'admin@test.com', getIdToken: mockGetIdToken }

    const result = await middleware({ path: '/admin' } as never)
    expect(mockNavigateTo).not.toHaveBeenCalled()
    expect(result).toBeUndefined()
  })

  it('skips login page', async () => {
    const result = await middleware({ path: '/admin/login' } as never)
    expect(mockNavigateTo).not.toHaveBeenCalled()
    expect(result).toBeUndefined()
  })

  it('waits for loading to resolve, then redirects if still no user', async () => {
    mockLoading.value = true

    // Resolve loading after 150ms
    setTimeout(() => {
      mockLoading.value = false
    }, 150)

    const result = await middleware({ path: '/admin', fullPath: '/admin' } as never)
    expect(mockNavigateTo).toHaveBeenCalledWith({
      path: '/admin/login',
      query: { redirect: '/admin' },
    })
    expect(result).toEqual({ path: '/admin/login', query: { redirect: '/admin' } })
  })

  it('waits for loading to resolve, then allows if user appears', async () => {
    mockLoading.value = true

    // Resolve loading + set user after 150ms
    setTimeout(() => {
      mockUser.value = { uid: '123', getIdToken: mockGetIdToken }
      mockLoading.value = false
    }, 150)

    const result = await middleware({ path: '/admin' } as never)
    expect(mockNavigateTo).not.toHaveBeenCalled()
    expect(result).toBeUndefined()
  })
  it('membro autenticado sem GM não entra no painel', async () => {
    mockUser.value = { uid: 'member', getIdToken: mockGetIdToken }
    mockFetch.mockRejectedValueOnce(Object.assign(new Error('Forbidden'), { statusCode: 403 }))
    await middleware({ path: '/admin', fullPath: '/admin' } as never)
    expect(mockNavigateTo).toHaveBeenCalledWith({
      path: '/admin/login',
      query: { redirect: '/admin' },
    })
  })

  it('indisponibilidade da autorização não libera o painel', async () => {
    mockUser.value = { uid: 'member', getIdToken: mockGetIdToken }
    mockFetch.mockRejectedValueOnce(Object.assign(new Error('Unavailable'), { statusCode: 503 }))
    await middleware({ path: '/admin', fullPath: '/admin' } as never)
    expect(mockNavigateTo).toHaveBeenCalledWith({
      path: '/admin/login',
      query: { redirect: '/admin' },
    })
  })
})
