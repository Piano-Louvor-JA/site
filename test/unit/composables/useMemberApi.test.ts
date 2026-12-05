import { describe, expect, it, vi, beforeEach } from 'vitest'

/**
 * SPEC piano-site-area-membro v1.0.0 (frozen) — S2: cliente da API de
 * membro. GET/PATCH /v1/custom/members/me + POST /me/avatar com Bearer
 * do ID token Firebase do usuário logado (useFirebaseAuth.user).
 */
const fetchMock = vi.fn()

vi.stubGlobal('$fetch', fetchMock)
vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('definePageMeta', vi.fn())

const userRef = { value: { email: 'willen@t.com', getIdToken: vi.fn(async () => 'tok-123') } }

vi.mock('~/composables/useFirebaseAuth', () => ({
  useFirebaseAuth: () => ({ user: userRef }),
}))

describe('useMemberApi (SPEC S2/AC2/AC4)', () => {
  beforeEach(() => {
    fetchMock.mockReset()
  })

  it('getMe chama GET {base}/v1/custom/members/me com Bearer', async () => {
    fetchMock.mockResolvedValueOnce({ id: 'x', email: 'willen@t.com', status: 'aprovado' })
    const { useMemberApi } = await import('~/composables/useMemberApi')
    const api = useMemberApi()
    const me = await api.getMe()
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/v1/custom/members/me'),
      expect.objectContaining({
        headers: { Authorization: 'Bearer tok-123', 'X-Tenant': 'pianolouvorja' },
      }),
    )
    expect(me.status).toBe('aprovado')
  })

  it('patchMe envia whitelist em JSON com Bearer', async () => {
    fetchMock.mockResolvedValueOnce({ id: 'x', name: 'Novo' })
    const { useMemberApi } = await import('~/composables/useMemberApi')
    const api = useMemberApi()
    await api.patchMe({ name: 'Novo' })
    const [url, opts] = fetchMock.mock.calls[0]
    expect(url).toContain('/v1/custom/members/me')
    expect(opts.method).toBe('PATCH')
    expect(JSON.parse(opts.body)).toEqual({ name: 'Novo' })
    expect(opts.headers.Authorization).toBe('Bearer tok-123')
  })

  it('uploadAvatar envia FormData multipart com campo "file" e mapeia url→avatar_url', async () => {
    fetchMock.mockResolvedValueOnce({ url: '/custom/7/membros/avatar_1.png', size: 1024 })
    const { useMemberApi } = await import('~/composables/useMemberApi')
    const api = useMemberApi()
    const blob = new Blob(['x'], { type: 'image/jpeg' })
    const out = await api.uploadAvatar(blob)
    const [url, opts] = fetchMock.mock.calls[0]
    expect(url).toContain('/v1/custom/members/me/avatar')
    expect(opts.body).toBeInstanceOf(FormData)
    // contrato da API (A3): multipart field "file" — não "avatar"
    expect((opts.body as FormData).get('file')).toBeInstanceOf(Blob)
    expect(opts.headers.Authorization).toBe('Bearer tok-123')
    // resposta da API {url,size} → avatar_url para a UI
    expect(out.avatar_url).toBe('/custom/7/membros/avatar_1.png')
  })

  it('sem usuário logado → lança antes de chamar a API', async () => {
    userRef.value = null as never
    const { useMemberApi } = await import('~/composables/useMemberApi')
    const api = useMemberApi()
    await expect(api.getMe()).rejects.toThrow(/logado/i)
    expect(fetchMock).not.toHaveBeenCalled()
    userRef.value = { email: 'willen@t.com', getIdToken: vi.fn(async () => 'tok-123') }
  })

  it('requestReset (AC1b) faz POST /v1/custom/auth/member-reset com email', async () => {
    fetchMock.mockResolvedValueOnce(undefined)
    const { useMemberApi } = await import('~/composables/useMemberApi')
    await useMemberApi().requestReset('esqueci@t.com')
    const [url, opts] = fetchMock.mock.calls[0]
    expect(url).toContain('/v1/custom/auth/member-reset')
    expect(opts.method).toBe('POST')
    expect(JSON.parse(opts.body)).toEqual({ email: 'esqueci@t.com' })
    expect(opts.headers['X-Tenant']).toBe('pianolouvorja')
  })

  it('apiBase sem pianoApiBase configurado usa base PROD default', async () => {
    const saved = (globalThis as Record<string, unknown>).useRuntimeConfig
    ;(globalThis as Record<string, unknown>).useRuntimeConfig = () => ({ public: {} })
    try {
      fetchMock.mockResolvedValueOnce(undefined)
      const { useMemberApi } = await import('~/composables/useMemberApi')
      await useMemberApi().requestReset('y@t.com')
      const [url] = fetchMock.mock.calls[0]
      expect(url).toContain('https://api.pianolouvorja.com.br')
    } finally {
      ;(globalThis as Record<string, unknown>).useRuntimeConfig = saved
    }
  })

  it('fora do contexto Nuxt (apiBase falha) usa base PROD default', async () => {
    const saved = (globalThis as Record<string, unknown>).useRuntimeConfig
    ;(globalThis as Record<string, unknown>).useRuntimeConfig = () => {
      throw new Error('outside nuxt context')
    }
    try {
      fetchMock.mockResolvedValueOnce(undefined)
      const { useMemberApi } = await import('~/composables/useMemberApi')
      await useMemberApi().requestReset('x@t.com')
      const [url] = fetchMock.mock.calls[0]
      expect(url).toContain('https://api.pianolouvorja.com.br')
    } finally {
      ;(globalThis as Record<string, unknown>).useRuntimeConfig = saved
    }
  })
})

describe('avatares privados', () => {
  beforeEach(() => fetchMock.mockReset())

  it('carrega avatar próprio como blob com Bearer na origem da API', async () => {
    const blob = new Blob(['image'], { type: 'image/webp' })
    fetchMock.mockResolvedValueOnce(blob)
    const { useMemberApi } = await import('~/composables/useMemberApi')
    expect(await useMemberApi().getAvatar('/custom/7/membros/avatar.webp')).toBe(blob)
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(
        /^https:\/\/api(?:-stg)?\.pianolouvorja\.com\.br\/file\/custom\/7\/membros\/avatar\.webp$/,
      ),
      expect.objectContaining({
        responseType: 'blob',
        headers: {
          Authorization: 'Bearer tok-123',
          'X-Tenant': 'pianolouvorja',
        },
      }),
    )
  })

  it('não envia token a avatar externo e rejeita URL executável', async () => {
    const { useMemberApi } = await import('~/composables/useMemberApi')
    const api = useMemberApi()
    expect(await api.getAvatar('https://images.example/avatar.png')).toBe(
      'https://images.example/avatar.png',
    )
    expect(await api.getAvatar('javascript:alert(1)')).toBe('')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
