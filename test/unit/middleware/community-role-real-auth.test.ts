import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { onMounted, ref, type Ref } from 'vue'

/**
 * useFirebaseAuth REAL chamado pelo middleware, sem componente montado (URL direta/reload).
 * Só o firebase/auth é simulado.
 */
const listeners: Array<(u: unknown) => void> = []
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn((_auth: unknown, cb: (u: unknown) => void) => {
    listeners.push(cb)
    return () => {}
  }),
}))

let auth = {}
const state = new Map<string, Ref<unknown>>()

import { useFirebaseAuth } from '~/composables/useFirebaseAuth'
import { __resetCommunityRolesForTests } from '~/composables/useCommunityRoles'

vi.stubGlobal('defineNuxtRouteMiddleware', <T>(h: T) => h)
const { default: mw } = await import('~/middleware/community-role')

const navigateTo = vi.fn((x: unknown) => x)
const mockFetch = vi.fn()
const run = (path: string) =>
  (mw as unknown as (to: { path: string }) => Promise<unknown>)({ path })
const fakeUser = { uid: 'u1', getIdToken: async () => 'tok' }
const role = (status: string) => ({ roles: [{ role: 'gm', status, term_end: null }] })

/** Firebase restaura a sessão depois que o middleware já está esperando. */
async function visit(path: string, restored: unknown) {
  const p = run(path)
  await vi.advanceTimersByTimeAsync(300)
  listeners.forEach((cb) => cb(restored))
  await vi.advanceTimersByTimeAsync(3500)
  return p
}

describe('community-role com useFirebaseAuth real, sem componente', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    auth = {} // Auth novo = listener novo
    listeners.length = 0
    state.clear()
    vi.stubGlobal('useFirebaseAuth', useFirebaseAuth)
    vi.stubGlobal('useFirebaseClient', () => auth)
    vi.stubGlobal('onMounted', onMounted)
    vi.stubGlobal('useState', <T>(key: string, init: () => T) => {
      if (!state.has(key)) state.set(key, ref(init()) as Ref<unknown>)
      return state.get(key) as Ref<T>
    })
    vi.stubGlobal('navigateTo', navigateTo)
    vi.stubGlobal('$fetch', mockFetch)
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { pianoApiBase: 'https://api.test' } }))
    __resetCommunityRolesForTests()
    navigateTo.mockClear()
    mockFetch.mockReset()
  })
  afterEach(() => vi.useRealTimers())

  it.each(['/minha-area/gm', '/admin/correcoes'])('%s: GM ativo entra', async (path) => {
    mockFetch.mockResolvedValue(role('active'))
    expect(await visit(path, fakeUser)).toBeUndefined()
    expect(navigateTo).not.toHaveBeenCalled()
  })

  it.each(['paused', 'revoked'])('papel %s: nega', async (status) => {
    mockFetch.mockResolvedValue(role(status))
    await visit('/minha-area/gm', fakeUser)
    expect(navigateTo).toHaveBeenCalled()
  })

  it('logout/sem sessão: nega sem consultar papéis', async () => {
    await visit('/minha-area/gm', null)
    expect(navigateTo).toHaveBeenCalled()
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('registra um único listener para várias chamadas', () => {
    useFirebaseAuth()
    useFirebaseAuth()
    expect(listeners).toHaveLength(1)
  })
})
