/**
 * Cliente da API custom do PIANO (coletâneas/músicas/estrofes) para o
 * painel admin. O site chama a API DIRETAMENTE (client-side) — o hosting
 * do site é SSG/estático e server routes (proxy) não existem em produção.
 * Base configurável por NUXT_PUBLIC_PIANO_API_BASE (SPEC piano-admin-direct-api v1.0.0).
 *
 * Auth: login próprio da API (e-mail/senha), token Bearer persistido em
 * localStorage. 401 em qualquer chamada = sessão expirada → logout local.
 */
import { ref, computed } from 'vue'

const TOKEN_KEY = 'piano_admin_token'

/** G19: true quando uma chamada autenticada tomou 401 (mostrar "sessão expirada") */
export const sessionExpired = ref(false)

export type ApiErrorCause = 'credentials' | 'forbidden' | 'http' | 'server' | 'blocked'

/** Classifica a falha: 401 credenciais ≠ 403 permissão ≠ 4xx ≠ 5xx ≠ bloqueio (CSP/CORS/rede, sem status) */
export function describeApiError(error: unknown): ApiErrorCause {
  const e = (error ?? {}) as { status?: number; statusCode?: number }
  const status = e.status ?? e.statusCode ?? 0
  if (status === 401) return 'credentials'
  if (status === 403) return 'forbidden'
  if (status >= 500) return 'server'
  if (status > 0) return 'http'
  return 'blocked'
}
const USER_KEY = 'piano_admin_user'

export type PianoUser = {
  id_user: number
  email: string
  displayName: string
}

export type PianoSession = { token: string; user: PianoUser }

export type Collection = {
  id: number
  name: string
  description: string | null
  coverUrl?: string | null
  ownerId?: number | null
  authorName?: string | null
  musicsCount: number
  visibility?: 'public' | 'private' | string
  is_owner?: number | boolean
  /** F5-3: estado da MODERAÇÃO (distinto de `visibility`, que é do autor) */
  moderation_state?: 'ativo' | 'desativado' | null
  moderation_reason?: string | null
}

export type Music = {
  id: number
  name: string
  duration?: number | null
  hasAudio?: boolean
  audioUrl?: string | null
  officialMusicId?: number | null
  /** Campos opcionais — visão admin (SPEC admin-conteudo-global D7) */
  collectionName?: string | null
  collectionVisibility?: string | null
  ownerName?: string | null
  moderation_state?: 'ativo' | 'desativado' | null
  moderation_reason?: string | null
}

export type Lyric = {
  id: number
  lyric: string
  time?: string
  order: number
}

function readToken(): string | null {
  if (typeof localStorage === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export interface SyncRunResult {
  requests?: number
  applied?: boolean
  media_checked?: number
  media_downloaded?: number
  media_skip?: number
  media_fail?: number
  media_ok?: boolean
  error?: string
}

export interface SyncRun {
  run_id: number
  trigger: 'manual' | 'cron'
  status: 'running' | 'completed' | 'failed'
  phase: 'catalog' | 'media' | null
  started_by: string | null
  started_at: string
  finished_at?: string | null
  manifest_digest?: string | null
  result?: SyncRunResult | null
  error?: string | null
}

export interface SyncStatusResponse {
  current: SyncRun | null
  history: SyncRun[]
}

export function usePianoApi() {
  const token = ref<string | null>(readToken())

  const user = computed<PianoUser | null>(() => {
    if (typeof localStorage === 'undefined') return null
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as PianoUser
    } catch {
      return null
    }
  })

  const isAuthenticated = computed(() => Boolean(token.value))

  function saveSession(session: PianoSession): void {
    token.value = session.token
    localStorage.setItem(TOKEN_KEY, session.token)
    localStorage.setItem(USER_KEY, JSON.stringify(session.user))
  }

  function logout(): void {
    token.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }

  async function request<T>(
    path: string,
    options: { method?: string; body?: unknown } = {},
  ): Promise<T> {
    const headers: Record<string, string> = {}
    const current = readToken()
    if (current) headers.Authorization = `Bearer ${current}`
    let body = options.body
    if (body !== undefined && !(body instanceof FormData)) {
      headers['content-type'] = 'application/json'
      body = JSON.stringify(body)
    }
    try {
      // $fetch é global do Nuxt — acessar via globalThis p/ testabilidade
      const doFetch = globalThis.$fetch as unknown as <R>(
        url: string,
        opts?: Record<string, unknown>,
      ) => Promise<R>
      // Base da API por ambiente (SPEC piano-admin-direct-api v1.0.0):
      // o site é SSG — server routes/proxy não existem no hosting, então a
      // chamada é client-side direta. Default = produção.
      let base = 'https://api.pianolouvorja.com.br'
      try {
        const cfg = useRuntimeConfig()
        const fromEnv = cfg?.public?.pianoApiBase
        if (typeof fromEnv === 'string' && fromEnv) base = fromEnv.replace(/\/$/, '')
      } catch {
        // useRuntimeConfig indisponível (fora do contexto Nuxt) → default PROD
      }
      return await doFetch<T>(`${base}${path}`, {
        method: options.method ?? 'GET',
        headers,
        body,
      })
    } catch (error) {
      const status =
        (error as { status?: number; statusCode?: number }).status ??
        (error as { statusCode?: number }).statusCode ??
        0
      if (status === 401) {
        // G19: só é "sessão expirada" se havia token (login errado não é expiração)
        if (current) sessionExpired.value = true
        logout()
      }
      throw error
    }
  }

  async function login(email: string, password: string): Promise<PianoSession> {
    const session = await request<PianoSession>('/v1/custom/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    saveSession(session)
    sessionExpired.value = false
    return session
  }

  // ---- Coletâneas ----

  /**
   * Payload cru (snake_case) da API para coletânea — rota pública e admin
   * compartilham o shape (admin soma owner_name; pública ganha owner_name via D6).
   */
  type RawCollection = {
    id_collection: number
    name: string
    description?: string | null
    cover_url?: string | null
    visibility?: string
    owner_id?: number | null
    owner_name?: string | null
    author_name?: string | null
    musics_count?: number
    is_owner?: number | boolean
    moderation_state?: 'ativo' | 'desativado' | null
    moderation_reason?: string | null
  }

  function mapCollection(r: RawCollection): Collection {
    return {
      id: r.id_collection,
      name: r.name,
      description: r.description ?? null,
      coverUrl: r.cover_url ?? null,
      ownerId: r.owner_id ?? null,
      authorName: r.owner_name ?? r.author_name ?? null,
      musicsCount: r.musics_count ?? 0,
      visibility: r.visibility,
      is_owner: r.is_owner,
      moderation_state: r.moderation_state ?? null,
      moderation_reason: r.moderation_reason ?? null,
    }
  }

  /** Payload cru de música — rotas /musics (pública, coleção, admin) */
  type RawMusic = {
    id_music: number
    name: string
    duration?: number | null
    audio_url?: string | null
    official_music_id?: number | null
    collection_name?: string | null
    collection_visibility?: string | null
    owner_name?: string | null
    moderation_state?: 'ativo' | 'desativado' | null
    moderation_reason?: string | null
  }

  function mapMusic(r: RawMusic): Music {
    return {
      id: r.id_music,
      name: r.name,
      duration: r.duration ?? null,
      audioUrl: r.audio_url ?? null,
      hasAudio: r.audio_url != null,
      officialMusicId: r.official_music_id ?? null,
      collectionName: r.collection_name ?? null,
      collectionVisibility: r.collection_visibility ?? null,
      ownerName: r.owner_name ?? null,
      moderation_state: r.moderation_state ?? null,
      moderation_reason: r.moderation_reason ?? null,
    }
  }

  async function listCollections(): Promise<Collection[]> {
    const res = await request<{ data?: RawCollection[] }>('/v1/custom/collections')
    return (res.data ?? []).map(mapCollection)
  }

  /** Visão total (admin): todas as coletâneas, qualquer dono (SPEC admin-conteudo-global RF-05) */
  async function listAdminCollections(): Promise<Collection[]> {
    const res = await request<{ data?: RawCollection[] }>('/v1/custom/admin/collections')
    return (res.data ?? []).map(mapCollection)
  }

  /** Visão total (admin): todas as músicas, com coleção e dono (SPEC admin-conteudo-global RF-05) */
  async function listAdminMusics(): Promise<Music[]> {
    const res = await request<{ data?: RawMusic[] }>('/v1/custom/admin/musics')
    return (res.data ?? []).map(mapMusic)
  }

  async function createCollection(input: {
    name: string
    description?: string
    visibility?: 'public' | 'private'
  }): Promise<{ id: number } | null> {
    try {
      const r = await request<{ id_collection: number } | null>('/v1/custom/collections', {
        method: 'POST',
        body: input,
      })
      return r ? { id: (r as unknown as { id_collection: number }).id_collection } : null
    } catch {
      return null
    }
  }

  async function updateCollection(
    id: number,
    patch: {
      name?: string
      description?: string | null
      visibility?: 'public' | 'private'
    },
  ): Promise<boolean> {
    try {
      await request(`/v1/custom/collections/${id}`, {
        method: 'PUT',
        body: patch,
      })
      return true
    } catch {
      return false
    }
  }

  async function deleteCollection(id: number): Promise<boolean> {
    try {
      await request(`/v1/custom/collections/${id}`, { method: 'DELETE' })
      return true
    } catch {
      return false
    }
  }

  // ---- Músicas ----
  async function listMusics(collectionId: number): Promise<Music[]> {
    const res = await request<{ data?: RawMusic[] }>(
      `/v1/custom/collections/${collectionId}/musics`,
    )
    return (res.data ?? []).map(mapMusic)
  }

  async function getMusic(id: number): Promise<{
    name: string
    audio_url?: string | null
    official_music_id?: number | null
    lyrics?: Array<{
      id_lyric: number
      lyric: string
      time: string
      order?: number
      image_url?: string | null
    }>
  } | null> {
    try {
      return await request('/v1/custom/musics/' + id)
    } catch {
      return null
    }
  }

  async function createMusic(
    collectionId: number,
    input: { name?: string; lyric?: string; official_music_id?: number },
  ): Promise<{ id: number } | null> {
    try {
      const r = await request<{ id_music: number } | null>(
        `/v1/custom/collections/${collectionId}/musics`,
        { method: 'POST', body: input },
      )
      return r ? { id: (r as unknown as { id_music: number }).id_music } : null
    } catch {
      return null
    }
  }

  async function updateMusic(
    id: number,
    patch: {
      name?: string
      lyric?: string
      id_file_audio?: number | null
      id_file_image?: number | null
    },
  ): Promise<boolean> {
    try {
      await request(`/v1/custom/musics/${id}`, { method: 'PUT', body: patch })
      return true
    } catch {
      return false
    }
  }

  async function deleteMusic(id: number): Promise<boolean> {
    try {
      await request(`/v1/custom/musics/${id}`, { method: 'DELETE' })
      return true
    } catch {
      return false
    }
  }

  // ---- Estrofes ----
  async function createLyric(
    musicId: number,
    input: { lyric: string; time?: string; order?: number },
  ): Promise<{ id: number } | null> {
    try {
      const r = await request<{ id_lyric: number } | null>(`/v1/custom/musics/${musicId}/lyrics`, {
        method: 'POST',
        body: input,
      })
      return r ? { id: (r as unknown as { id_lyric: number }).id_lyric } : null
    } catch {
      return null
    }
  }

  async function updateLyric(
    id: number,
    patch: { lyric?: string; time?: string; order?: number },
  ): Promise<boolean> {
    try {
      await request(`/v1/custom/lyrics/${id}`, { method: 'PUT', body: patch })
      return true
    } catch {
      return false
    }
  }

  async function deleteLyric(id: number): Promise<boolean> {
    try {
      await request(`/v1/custom/lyrics/${id}`, { method: 'DELETE' })
      return true
    } catch {
      return false
    }
  }

  // ---- Arquivos (MP3/capas) ----
  async function uploadFile(
    bytes: Uint8Array,
    filename: string,
    kind: 'audio' | 'imagens',
  ): Promise<{ idFile: number; url: string } | null> {
    const form = new FormData()
    form.append('file', new Blob([bytes as BlobPart]), filename)
    form.append('kind', kind)
    try {
      const r = await request<{ id_file: number; url: string }>('/v1/custom/files', {
        method: 'POST',
        body: form,
      })
      return { idFile: r.id_file, url: r.url }
    } catch {
      return null
    }
  }

  async function triggerSync(): Promise<{ run_id: number; status: string; started_at: string }> {
    return request<{ run_id: number; status: string; started_at: string }>(
      '/v1/custom/admin/sync',
      {
        method: 'POST',
      },
    )
  }

  async function getSyncStatus(): Promise<SyncStatusResponse> {
    return request<SyncStatusResponse>('/v1/custom/admin/sync/status')
  }

  return {
    token,
    user,
    isAuthenticated,
    login,
    logout,
    request,
    listCollections,
    listAdminCollections,
    listAdminMusics,
    createCollection,
    updateCollection,
    deleteCollection,
    listMusics,
    getMusic,
    createMusic,
    updateMusic,
    deleteMusic,
    createLyric,
    updateLyric,
    deleteLyric,
    uploadFile,
    triggerSync,
    getSyncStatus,
  }
}
