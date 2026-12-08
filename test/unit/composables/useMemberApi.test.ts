import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'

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

describe('contratos de destino, multipart e isolamento do token de membro', () => {
  let savedRuntime: unknown
  afterEach(() => {
    vi.stubGlobal('useRuntimeConfig', savedRuntime)
    vi.restoreAllMocks()
  })
  beforeEach(() => {
    fetchMock.mockReset()
    userRef.value = { email: 'membro@example.com', getIdToken: vi.fn(async () => 'tok-123') }
    savedRuntime = (globalThis as Record<string, unknown>).useRuntimeConfig
    vi.stubGlobal('useRuntimeConfig', () => ({
      public: { pianoApiBase: 'https://api.pianolouvorja.com.br' },
    }))
  })

  it('usa a origem configurada e remove a barra final antes da rota', async () => {
    const saved = (globalThis as Record<string, unknown>).useRuntimeConfig
    vi.stubGlobal('useRuntimeConfig', () => ({
      public: { pianoApiBase: 'https://members.example/' },
    }))
    try {
      fetchMock.mockResolvedValueOnce({ id: 'member-1' })
      const { useMemberApi } = await import('~/composables/useMemberApi')
      await useMemberApi().getMe()
      expect(fetchMock).toHaveBeenCalledWith('https://members.example/v1/custom/members/me', {
        headers: { Authorization: 'Bearer tok-123', 'X-Tenant': 'pianolouvorja' },
      })
    } finally {
      vi.stubGlobal('useRuntimeConfig', saved)
    }
  })

  it('não faz requisição quando o usuário existe mas não oferece credencial Firebase', async () => {
    userRef.value = { email: 'membro@example.com' } as never
    const { useMemberApi } = await import('~/composables/useMemberApi')
    await expect(useMemberApi().getMe()).rejects.toThrow(/não logado/)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('envia atualização de perfil como JSON no tenant correto', async () => {
    fetchMock.mockResolvedValueOnce({ name: 'Ana' })
    const { useMemberApi } = await import('~/composables/useMemberApi')
    await useMemberApi().patchMe({ name: 'Ana', bio: 'Pianista' })
    expect(fetchMock.mock.calls[0][1]).toEqual({
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer tok-123',
        'X-Tenant': 'pianolouvorja',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Ana', bio: 'Pianista' }),
    })
  })

  it.each(['foto.jpeg', undefined])(
    'preserva o nome do avatar ou usa avatar.png para Blob (%s)',
    async (name) => {
      fetchMock.mockResolvedValueOnce({ url: '/custom/17/membros/avatar.jpeg', size: 4 })
      const input = name
        ? new File(['foto'], name, { type: 'image/jpeg' })
        : new Blob(['foto'], { type: 'image/jpeg' })
      // Happy DOM ignora o nome explícito de Blob; confira o contrato multipart enviado ao navegador.
      const append = vi.spyOn(FormData.prototype, 'append')
      const { useMemberApi } = await import('~/composables/useMemberApi')
      await useMemberApi().uploadAvatar(input)
      expect(append).toHaveBeenCalledWith('file', input, name ?? 'avatar.png')
      const options = fetchMock.mock.calls[0][1]
      const file = options.body.get('file') as File
      if (name) expect(file.name).toBe(name)
      expect(await file.text()).toBe('foto')
      expect(options.method).toBe('POST')
      expect(options.headers).toEqual({
        Authorization: 'Bearer tok-123',
        'X-Tenant': 'pianolouvorja',
      })
    },
  )

  it.each([
    'https://images.example/file/custom/17/membros/foto.jpg',
    'https://api.pianolouvorja.com.br/public/foto.png',
    'https://api.pianolouvorja.com.br/prefix/file/custom/17/membros/foto.jpg',
    'https://api.pianolouvorja.com.br/file/custom/17/membros/foto.jpg/extra',
  ])('nunca envia Bearer fora da origem e da rota privada exata: %s', async (url) => {
    const { useMemberApi } = await import('~/composables/useMemberApi')
    expect(await useMemberApi().getAvatar(url)).toBe(url)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('autentica avatar jpg de membro com identificador de múltiplos dígitos', async () => {
    const saved = (globalThis as Record<string, unknown>).useRuntimeConfig
    vi.stubGlobal('useRuntimeConfig', () => ({
      public: { pianoApiBase: 'https://api.pianolouvorja.com.br' },
    }))
    try {
      const data = new Blob(['foto'], { type: 'image/jpeg' })
      fetchMock.mockResolvedValueOnce(data)
      const { useMemberApi } = await import('~/composables/useMemberApi')
      expect(await useMemberApi().getAvatar('/custom/17/membros/foto.jpg')).toBe(data)
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.pianolouvorja.com.br/file/custom/17/membros/foto.jpg',
        {
          headers: { Authorization: 'Bearer tok-123', 'X-Tenant': 'pianolouvorja' },
          responseType: 'blob',
        },
      )
    } finally {
      vi.stubGlobal('useRuntimeConfig', saved)
    }
  })

  it('recuperação de senha é JSON e não requer nem envia Bearer', async () => {
    fetchMock.mockResolvedValueOnce(undefined)
    const { useMemberApi } = await import('~/composables/useMemberApi')
    await useMemberApi().requestReset('membro@example.com')
    expect(fetchMock.mock.calls[0][1]).toEqual({
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Tenant': 'pianolouvorja' },
      body: JSON.stringify({ email: 'membro@example.com' }),
    })
  })
})
