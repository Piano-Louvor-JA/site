import { memberAvatarUrl } from '~/utils/member-avatar'
import { useFirebaseAuth } from './useFirebaseAuth'

/**
 * SPEC piano-site-area-membro v1.0.0 (frozen) — S2: cliente da API de
 * membro (client-side direto, mesmo padrão do usePianoApi — o site é SSG).
 *
 * Bearer = ID token Firebase do usuário logado; X-Tenant fixo
 * pianolouvorja (v1 sem multi-tenant, SPEC §4).
 */

type MemberProfile = {
  id?: string
  email?: string
  name?: string | null
  bio?: string | null
  avatar_url?: string | null
  github?: string | null
  instagram?: string | null
  roles?: string[]
  status?: string
  review_note?: string | null
  [key: string]: unknown
}

export type MemberProfilePatch = Partial<
  Pick<MemberProfile, 'name' | 'bio' | 'avatar_url' | 'github' | 'instagram'>
>

function apiBase(): string {
  try {
    const cfg = useRuntimeConfig()
    const fromEnv = cfg?.public?.pianoApiBase
    if (typeof fromEnv === 'string' && fromEnv) return fromEnv.replace(/\/$/, '')
  } catch {
    // fora do contexto Nuxt → default PROD
  }
  return 'https://api.pianolouvorja.com.br'
}

export function useMemberApi() {
  const { user } = useFirebaseAuth()

  async function bearer(): Promise<string> {
    const u = user.value as null | { getIdToken?: () => Promise<string> }
    if (!u || typeof u.getIdToken !== 'function') {
      throw new Error('Membro não logado — faça login para usar a área de membro')
    }
    return u.getIdToken()
  }

  const doFetch = globalThis.$fetch as unknown as <R>(
    url: string,
    opts?: Record<string, unknown>,
  ) => Promise<R>

  async function getMe(): Promise<MemberProfile> {
    const token = await bearer()
    return doFetch<MemberProfile>(`${apiBase()}/v1/custom/members/me`, {
      headers: { Authorization: `Bearer ${token}`, 'X-Tenant': 'pianolouvorja' },
    })
  }

  async function patchMe(patch: MemberProfilePatch): Promise<MemberProfile> {
    const token = await bearer()
    return doFetch<MemberProfile>(`${apiBase()}/v1/custom/members/me`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Tenant': 'pianolouvorja',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(patch),
    })
  }

  async function uploadAvatar(file: Blob): Promise<{ avatar_url: string }> {
    const token = await bearer()
    const form = new FormData()
    // contrato da API (A3): campo "file" (jpg/png/webp ≤2MB)
    form.append('file', file, (file as File).name ?? 'avatar.png')
    const res = await doFetch<{ url: string; size: number }>(
      `${apiBase()}/v1/custom/members/me/avatar`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'X-Tenant': 'pianolouvorja' },
        body: form,
      },
    )
    // resposta da API é {url,size} — a UI consome avatar_url
    return { avatar_url: res.url }
  }

  async function getAvatar(value: string): Promise<string | Blob> {
    const base = apiBase()
    const url = memberAvatarUrl(value, base)
    if (!url) return ''
    const target = new URL(url)
    // Bearer nunca vai para hosts de terceiros, nem para outras rotas da API.
    if (
      target.origin === new URL(base).origin &&
      /^\/file\/custom\/\d+\/membros\/[^/]+\.(?:jpe?g|png|webp)$/i.test(target.pathname)
    ) {
      return doFetch<Blob>(url, {
        headers: { Authorization: `Bearer ${await bearer()}`, 'X-Tenant': 'pianolouvorja' },
        responseType: 'blob',
      })
    }
    return url
  }

  /** AC1b: "esqueci minha senha" da tela de login (server decide). */
  async function requestReset(email: string): Promise<void> {
    await doFetch(`${apiBase()}/v1/custom/auth/member-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Tenant': 'pianolouvorja' },
      body: JSON.stringify({ email }),
    })
  }

  return { getMe, patchMe, uploadAvatar, getAvatar, requestReset }
}
