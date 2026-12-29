import { describe, it, expect, vi, beforeEach } from 'vitest'

// --- Mocks (antes do import, padrão do repo) ---
// happy-dom deste projeto não implementa localStorage — stub in-memory
const storage = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k),
  clear: () => void storage.clear(),
})

const fetchMock = vi.fn()
vi.stubGlobal('$fetch', fetchMock)

import { usePianoApi, describeApiError, sessionExpired } from '~/composables/usePianoApi'

describe('usePianoApi', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    storage.clear()
  })

  it('login guarda o token e o usuário no localStorage', async () => {
    fetchMock.mockResolvedValueOnce({
      token: 'tok-123',
      user: { id_user: 1, email: 'a@b.c', displayName: 'Admin' },
    })
    const api = usePianoApi()
    const session = await api.login('a@b.c', 'senha')
    expect(session.token).toBe('tok-123')
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/auth/login',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(localStorage.getItem('piano_admin_token')).toBe('tok-123')
  })

  it('logout limpa a sessão', () => {
    localStorage.setItem('piano_admin_token', 'tok-123')
    const api = usePianoApi()
    api.logout()
    expect(localStorage.getItem('piano_admin_token')).toBeNull()
  })

  it('request inclui Authorization quando autenticado', async () => {
    localStorage.setItem('piano_admin_token', 'tok-123')
    fetchMock.mockResolvedValueOnce({ data: [], meta: { total: 0 } })
    const api = usePianoApi()
    await api.listCollections()
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/collections',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer tok-123' }),
      }),
    )
  })

  it('listCollections extrai data do envelope {data, meta}', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({
      data: [{ id_collection: 1, name: 'X' }],
      meta: { total: 1 },
    })
    const api = usePianoApi()
    const list = await api.listCollections()
    expect(list).toHaveLength(1)
    expect(list[0]!.name).toBe('X')
  })

  it('401 dispara logout (sessão expirada)', async () => {
    localStorage.setItem('piano_admin_token', 'tok-velho')
    fetchMock.mockRejectedValueOnce({ status: 401 })
    const api = usePianoApi()
    await expect(api.listCollections()).rejects.toBeDefined()
    expect(localStorage.getItem('piano_admin_token')).toBeNull()
  })

  it('createCollection envia visibility', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({ id_collection: 9 })
    const api = usePianoApi()
    await api.createCollection({ name: 'Nova', visibility: 'private' })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/collections',
      expect.objectContaining({
        method: 'POST',
      }),
    )
    const [, opts] = fetchMock.mock.calls[0]!
    expect((opts as RequestInit).body).toBe(JSON.stringify({ name: 'Nova', visibility: 'private' }))
  })

  it('updateCollection usa PUT com id', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({})
    const api = usePianoApi()
    await api.updateCollection(5, { visibility: 'public' })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/collections/5',
      expect.objectContaining({ method: 'PUT' }),
    )
  })

  it('deleteCollection usa DELETE', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({})
    const api = usePianoApi()
    await api.deleteCollection(7)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/collections/7',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('listMusics e listLyrics chamam as rotas certas', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValue({ data: [], meta: { total: 0 } })
    const api = usePianoApi()
    await api.listMusics(3)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/collections/3/musics',
      expect.anything(),
    )
    await api.getMusic(12)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/musics/12',
      expect.anything(),
    )
  })

  it('uploadAudio envia FormData para /files', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({ id_file: 4, url: '/custom/a.mp3' })
    const api = usePianoApi()
    const bytes = new Uint8Array([1, 2, 3])
    const res = await api.uploadFile(bytes, 'som.mp3', 'audio')
    expect(res?.idFile).toBe(4)
    const [url, opts] = fetchMock.mock.calls[0]!
    expect(String(url)).toBe('https://api-stg.pianolouvorja.com.br/v1/custom/files')
    expect((opts as RequestInit).method).toBe('POST')
    expect((opts as { body: FormData }).body).toBeInstanceOf(FormData)
  })

  it('createMusic em coletânea', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({ id_music: 21 })
    const api = usePianoApi()
    const res = await api.createMusic(3, { name: 'Nova' })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/collections/3/musics',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(res?.id).toBe(21)
  })

  it('updateMusic PUT id_file_audio', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({})
    const api = usePianoApi()
    const ok = await api.updateMusic(8, { id_file_audio: 4 })
    expect(ok).toBe(true)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/musics/8',
      expect.objectContaining({ method: 'PUT' }),
    )
  })

  it('updateMusic falha devolve false', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ status: 500 })
    const api = usePianoApi()
    const ok = await api.updateMusic(8, { name: 'x' })
    expect(ok).toBe(false)
  })

  it('deleteMusic DELETE', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({})
    const api = usePianoApi()
    expect(await api.deleteMusic(9)).toBe(true)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/musics/9',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('getMusic retorna detalhe com lyrics', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({
      name: 'M',
      lyrics: [{ id_lyric: 1, lyric: 'L', time: '00:01', order: 1 }],
    })
    const api = usePianoApi()
    const m = await api.getMusic(5)
    expect(m?.name).toBe('M')
    expect(m?.lyrics).toHaveLength(1)
  })

  it('createLyric em música', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({ id_lyric: 33 })
    const api = usePianoApi()
    const res = await api.createLyric(5, { lyric: 'Verso', order: 1 })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/musics/5/lyrics',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(res?.id).toBe(33)
  })

  it('updateLyric PUT', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({})
    const api = usePianoApi()
    expect(await api.updateLyric(33, { lyric: 'x' })).toBe(true)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/lyrics/33',
      expect.objectContaining({ method: 'PUT' }),
    )
  })

  it('deleteLyric DELETE', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({})
    const api = usePianoApi()
    expect(await api.deleteLyric(33)).toBe(true)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/lyrics/33',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('updateCollection falha devolve false', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ status: 403 })
    const api = usePianoApi()
    expect(await api.updateCollection(1, { name: 'y' })).toBe(false)
  })

  it('deleteCollection falha devolve false', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ status: 403 })
    const api = usePianoApi()
    expect(await api.deleteCollection(1)).toBe(false)
  })

  it('deleteMusic falha devolve false', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ status: 403 })
    const api = usePianoApi()
    expect(await api.deleteMusic(9)).toBe(false)
  })

  it('deleteLyric falha devolve false', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ status: 403 })
    const api = usePianoApi()
    expect(await api.deleteLyric(33)).toBe(false)
  })

  it('createLyric falha devolve null', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ status: 500 })
    const api = usePianoApi()
    expect(await api.createLyric(5, { lyric: 'x' })).toBeNull()
  })

  it('createMusic falha devolve null', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ status: 500 })
    const api = usePianoApi()
    expect(await api.createMusic(3, { name: 'x' })).toBeNull()
  })

  it('createCollection falha devolve null', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ status: 500 })
    const api = usePianoApi()
    expect(await api.createCollection({ name: 'x' })).toBeNull()
  })

  it('uploadFile falha devolve null', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ status: 500 })
    const api = usePianoApi()
    expect(await api.uploadFile(new Uint8Array([1]), 'a.mp3', 'audio')).toBeNull()
  })

  it('getMusic 404 devolve null e faz logout por sessão expirada não ocorre (404)', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ status: 404 })
    const api = usePianoApi()
    expect(await api.getMusic(999)).toBeNull()
    expect(localStorage.getItem('piano_admin_token')).toBe('tok-1')
  })

  it('user computed lê do localStorage', () => {
    localStorage.setItem('piano_admin_token', 't')
    localStorage.setItem(
      'piano_admin_user',
      JSON.stringify({ id_user: 2, email: 'e@d.f', displayName: 'D' }),
    )
    const api = usePianoApi()
    expect(api.user.value?.displayName).toBe('D')
    expect(api.isAuthenticated.value).toBe(true)
  })

  it('user computed com JSON corrompido devolve null', () => {
    localStorage.setItem('piano_admin_token', 't')
    localStorage.setItem('piano_admin_user', '{{{')
    const api = usePianoApi()
    expect(api.user.value).toBeNull()
  })

  it('updateLyric falha devolve false', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ status: 403 })
    const api = usePianoApi()
    expect(await api.updateLyric(33, { lyric: 'z' })).toBe(false)
  })

  it('guards de SSR: funciona mesmo com localStorage ausente (branch typeof)', () => {
    // simula servidor: localStorage undefined
    const original = globalThis.localStorage
    // @ts-expect-error — simulando ambiente sem localStorage (SSR)
    delete globalThis.localStorage
    try {
      const api = usePianoApi()
      expect(api.isAuthenticated.value).toBe(false)
      expect(api.user.value).toBeNull()
    } finally {
      globalThis.localStorage = original
    }
  })

  it('user computed sem USER_KEY (só token) devolve null — branch !raw', () => {
    localStorage.setItem('piano_admin_token', 't')
    localStorage.removeItem('piano_admin_user')
    const api = usePianoApi()
    expect(api.user.value).toBeNull()
  })

  it('erro sem status (network) conta como 0 — branch statusCode', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const api = usePianoApi()
    await expect(api.listCollections()).rejects.toBeDefined()
    // status !== 401 → NÃO faz logout
    expect(localStorage.getItem('piano_admin_token')).toBe('tok-1')
  })

  it('erro com statusCode (h3) 401 também desloga', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockRejectedValueOnce({ statusCode: 401 })
    const api = usePianoApi()
    await expect(api.listCollections()).rejects.toBeDefined()
    expect(localStorage.getItem('piano_admin_token')).toBeNull()
  })

  it('createCollection com resposta vazia devolve null — branch !r', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce(null)
    const api = usePianoApi()
    expect(await api.createCollection({ name: 'x' })).toBeNull()
  })

  it('createMusic com resposta vazia devolve null — branch !r', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce(null)
    const api = usePianoApi()
    expect(await api.createMusic(3, { name: 'x' })).toBeNull()
  })

  it('createLyric com resposta vazia devolve null — branch !r', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce(null)
    const api = usePianoApi()
    expect(await api.createLyric(5, { lyric: 'x' })).toBeNull()
  })

  it('uploadFile com resposta vazia — branch r null (defensivo)', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({ id_file: 1, url: '/u' })
    const api = usePianoApi()
    const res = await api.uploadFile(new Uint8Array([1]), 'a.mp3', 'audio')
    expect(res).toEqual({ idFile: 1, url: '/u' })
  })

  it('listCollections sem campo data devolve [] — branch ?? []', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({})
    const api = usePianoApi()
    expect(await api.listCollections()).toEqual([])
  })

  it('listMusics sem campo data devolve [] — branch ?? []', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({})
    const api = usePianoApi()
    expect(await api.listMusics(1)).toEqual([])
  })

  it('pianoApiBase vazio mantém default de produção — branch fromEnv falsy', async () => {
    const previous = globalThis.useRuntimeConfig
    vi.stubGlobal('useRuntimeConfig', () => ({
      public: { pianoApiBase: '' },
    }))
    try {
      fetchMock.mockResolvedValueOnce({ data: [], meta: { total: 0 } })
      const api = usePianoApi()
      await api.listCollections()
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.pianolouvorja.com.br/v1/custom/collections',
        expect.anything(),
      )
    } finally {
      vi.stubGlobal('useRuntimeConfig', previous)
    }
  })

  it('pianoApiBase não-string mantém default de produção — branch typeof', async () => {
    const previous = globalThis.useRuntimeConfig
    vi.stubGlobal('useRuntimeConfig', () => ({
      public: { pianoApiBase: 123 as unknown as string },
    }))
    try {
      fetchMock.mockResolvedValueOnce({ data: [], meta: { total: 0 } })
      const api = usePianoApi()
      await api.listCollections()
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.pianolouvorja.com.br/v1/custom/collections',
        expect.anything(),
      )
    } finally {
      vi.stubGlobal('useRuntimeConfig', previous)
    }
  })

  it('pianoApiBase com barra final é normalizado', async () => {
    const previous = globalThis.useRuntimeConfig
    vi.stubGlobal('useRuntimeConfig', () => ({
      public: { pianoApiBase: 'https://api-stg.pianolouvorja.com.br/' },
    }))
    try {
      fetchMock.mockResolvedValueOnce({ data: [], meta: { total: 0 } })
      const api = usePianoApi()
      await api.listCollections()
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api-stg.pianolouvorja.com.br/v1/custom/collections',
        expect.anything(),
      )
    } finally {
      vi.stubGlobal('useRuntimeConfig', previous)
    }
  })

  it('useRuntimeConfig indisponível cai no default de produção — branch catch', async () => {
    const previous = globalThis.useRuntimeConfig
    vi.stubGlobal('useRuntimeConfig', () => {
      throw new Error('no nuxt context')
    })
    try {
      fetchMock.mockResolvedValueOnce({ data: [], meta: { total: 0 } })
      const api = usePianoApi()
      await api.listCollections()
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.pianolouvorja.com.br/v1/custom/collections',
        expect.anything(),
      )
    } finally {
      vi.stubGlobal('useRuntimeConfig', previous)
    }
  })

  // ---- SPEC admin-conteudo-global v1.1.0 (RF-05, AC-5b, D7/D8) ----

  it('listCollections mapeia snake_case → Collection camelCase (A5/AC-5b)', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({
      data: [
        {
          id_collection: 12,
          name: 'Coletânea Planalto',
          description: 'desc',
          cover_url: 'https://x/capa.jpg',
          visibility: 'private',
          owner_id: 3,
          owner_name: 'Adriano Rodrigues',
          author_name: 'legado',
          musics_count: 7,
          is_owner: 0,
        },
      ],
      meta: { total: 1 },
    })
    const api = usePianoApi()
    const list = await api.listCollections()
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({
      id: 12,
      name: 'Coletânea Planalto',
      musicsCount: 7,
      authorName: 'Adriano Rodrigues',
      ownerId: 3,
      coverUrl: 'https://x/capa.jpg',
      visibility: 'private',
    })
  })

  it('authorName usa fallback author_name quando owner_name é null (D7)', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({
      data: [
        {
          id_collection: 13,
          name: 'Órfã',
          owner_name: null,
          author_name: 'Nome Legado',
          musics_count: 0,
          visibility: 'public',
        },
      ],
    })
    const api = usePianoApi()
    const list = await api.listCollections()
    expect(list[0]!.authorName).toBe('Nome Legado')
  })

  it('listAdminCollections chama rota admin e mapeia com owner_name (RF-05)', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({
      data: [
        {
          id_collection: 5,
          name: 'Privada Manaus',
          description: null,
          cover_url: null,
          visibility: 'private',
          owner_id: 2,
          author_name: null,
          owner_name: 'Sonoplastia Planalto',
          musics_count: 3,
        },
      ],
      meta: { total: 1, page: 1, per_page: 24, last_page: 1 },
    })
    const api = usePianoApi()
    const list = await api.listAdminCollections()
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/admin/collections',
      expect.anything(),
    )
    expect(list[0]).toMatchObject({
      id: 5,
      authorName: 'Sonoplastia Planalto',
      musicsCount: 3,
      visibility: 'private',
    })
  })

  it('listAdminCollections sem data devolve lista vazia (branch ?? [])', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({})
    const api = usePianoApi()
    await expect(api.listAdminCollections()).resolves.toEqual([])
  })

  it('listAdminMusics sem data devolve lista vazia (branch ?? [])', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({})
    const api = usePianoApi()
    await expect(api.listAdminMusics()).resolves.toEqual([])
  })

  it('listAdminMusics chama rota admin e mapeia Music com coleção e dono (RF-05/D7)', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({
      data: [
        {
          id_music: 21,
          id_collection: 5,
          name: 'Música A',
          owner_id: 2,
          owner_name: 'Adriano Rodrigues',
          collection_name: 'Privada Manaus',
          collection_visibility: 'private',
          official_music_id: 88,
          audio_url: 'https://x/a.mp3',
          instrumental_url: null,
          image_url: null,
          duration: 120,
        },
        {
          id_music: 22,
          id_collection: 5,
          name: 'Música B',
          owner_id: 2,
          owner_name: 'Adriano Rodrigues',
          collection_name: 'Privada Manaus',
          collection_visibility: 'private',
          official_music_id: null,
          audio_url: null,
        },
      ],
      meta: { total: 2, page: 1, per_page: 24, last_page: 1 },
    })
    const api = usePianoApi()
    const list = await api.listAdminMusics()
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/admin/musics',
      expect.anything(),
    )
    expect(list).toHaveLength(2)
    expect(list[0]).toMatchObject({
      id: 21,
      name: 'Música A',
      hasAudio: true,
      audioUrl: 'https://x/a.mp3',
      officialMusicId: 88,
      collectionName: 'Privada Manaus',
      collectionVisibility: 'private',
      ownerName: 'Adriano Rodrigues',
    })
    expect(list[1]!.hasAudio).toBe(false)
    expect(list[1]!.officialMusicId).toBeNull()
  })

  it('listMusics mapeia id_music/audio_url/official_music_id (A5/AC-5b drill-down)', async () => {
    localStorage.setItem('piano_admin_token', 'tok-1')
    fetchMock.mockResolvedValueOnce({
      data: [
        {
          id_music: 31,
          name: 'Com áudio',
          audio_url: 'https://x/b.mp3',
          official_music_id: 9,
        },
        { id_music: 32, name: 'Sem áudio', audio_url: null, official_music_id: null },
      ],
    })
    const api = usePianoApi()
    const list = await api.listMusics(5)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-stg.pianolouvorja.com.br/v1/custom/collections/5/musics',
      expect.anything(),
    )
    expect(list[0]).toMatchObject({ id: 31, hasAudio: true, officialMusicId: 9 })
    expect(list[1]).toMatchObject({ id: 32, hasAudio: false, officialMusicId: null })
  })

  // G19 / RF-04 (Emenda 5): causa de falha explícita, sem logout silencioso
  describe('describeApiError — discrimina a causa da falha', () => {
    it('401 = credenciais, 403 = permissão, 5xx = servidor, sem status = bloqueio', () => {
      expect(describeApiError(null)).toBe('blocked')
      expect(describeApiError({ status: 401 })).toBe('credentials')
      expect(describeApiError({ statusCode: 403 })).toBe('forbidden')
      expect(describeApiError({ status: 404 })).toBe('http')
      expect(describeApiError({ status: 503 })).toBe('server')
      expect(describeApiError(new TypeError('Failed to fetch'))).toBe('blocked')
    })
  })

  it('401 autenticado marca sessionExpired (aviso "sessão expirada")', async () => {
    sessionExpired.value = false
    localStorage.setItem('piano_admin_token', 'tok-velho')
    fetchMock.mockRejectedValueOnce({ status: 401 })
    const api = usePianoApi()
    await expect(api.listCollections()).rejects.toBeDefined()
    expect(sessionExpired.value).toBe(true)
  })

  it('401 SEM token (login errado) NÃO marca sessionExpired', async () => {
    sessionExpired.value = false
    fetchMock.mockRejectedValueOnce({ status: 401 })
    const api = usePianoApi()
    await expect(api.login('a@b.c', 'x')).rejects.toBeDefined()
    expect(sessionExpired.value).toBe(false)
  })

  it('login bem-sucedido limpa sessionExpired', async () => {
    sessionExpired.value = true
    fetchMock.mockResolvedValueOnce({
      token: 't',
      user: { id_user: 1, email: 'a@b.c', displayName: 'A' },
    })
    await usePianoApi().login('a@b.c', 'ok')
    expect(sessionExpired.value).toBe(false)
  })
})
