import { reportRawError } from '~/utils/report-raw-error'
/**
 * SPEC F5 RF-0.2/0.5 + PLAN R1 — papéis de comunidade (`community_roles`) lidos
 * de GET /v1/custom/auth/me. Fonte única de poder de moderação é a API; aqui só
 * há conforto de UI (a barreira real é o 403 do servidor). Fail-closed: sem
 * sessão, erro ou papel pausado/revogado ⇒ sem poder.
 *
 * Cache em memória de 10 min (RF-0.2): revoga em ≤ 10 min sem novo login;
 * `onForbidden()` força revalidação imediata ao receber 403.
 */
import { computed, ref } from 'vue'
import { useFirebaseAuth } from './useFirebaseAuth'
import { COMMUNITY_TENANT } from './useModerationApi'

export type CommunityRole = 'admin' | 'gm'
export interface RoleView {
  role: CommunityRole
  status: 'active' | 'paused' | 'revoked'
  term_end: string | null
}

export const ROLES_TTL_MS = 10 * 60_000

const roles = ref<RoleView[]>([])
/** id_user da API (de /auth/me) — usado só para UX (ex.: esconder parecer já dado); o servidor decide. */
const userId = ref<number | null>(null)
const error = ref<string | null>(null)
const fetchedAt = ref(0)
/** Identidade (email) a quem pertencem os papéis em cache — troca de conta invalida (anti-vazamento). */
let cachedFor: string | null = null
let inflight: Promise<void> | null = null

function apiBase(): string {
  try {
    const fromEnv = useRuntimeConfig()?.public?.pianoApiBase
    if (typeof fromEnv === 'string' && fromEnv) return fromEnv.replace(/\/$/, '')
  } catch {
    // fora do contexto Nuxt → default PROD
  }
  return 'https://api.pianolouvorja.com.br'
}

/** Só para testes: zera o cache de módulo. */
export function __resetCommunityRolesForTests(): void {
  roles.value = []
  userId.value = null
  error.value = null
  fetchedAt.value = 0
  cachedFor = null
  inflight = null
}

export function useCommunityRoles() {
  const { user } = useFirebaseAuth()

  const identity = (): string | null =>
    ((user.value as null | { email?: string; uid?: string })?.uid ??
      (user.value as null | { email?: string })?.email ??
      null) as string | null

  /** Papéis em cache só valem para o MESMO usuário; outro (ou nenhum) ⇒ zera (fail-closed). */
  function guardIdentity(): void {
    const id = identity()
    if (cachedFor !== id) {
      roles.value = []
      userId.value = null
      error.value = null
      fetchedAt.value = 0
      cachedFor = id
    }
  }

  async function refresh(): Promise<void> {
    guardIdentity()
    if (inflight) return inflight
    inflight = (async () => {
      const u = user.value as null | { getIdToken?: () => Promise<string> }
      if (!u || typeof u.getIdToken !== 'function') {
        roles.value = []
        userId.value = null
        error.value = null
        fetchedAt.value = 0
        return
      }
      try {
        const token = await u.getIdToken()
        const doFetch = globalThis.$fetch as unknown as <R>(
          url: string,
          opts?: Record<string, unknown>,
        ) => Promise<R>
        const me = await doFetch<{ roles?: RoleView[]; user?: { id_user?: number } }>(
          `${apiBase()}/v1/custom/auth/me`,
          {
            headers: { Authorization: `Bearer ${token}`, 'X-Tenant': COMMUNITY_TENANT },
          },
        )
        roles.value = Array.isArray(me?.roles) ? me.roles : []
        userId.value = typeof me?.user?.id_user === 'number' ? me.user.id_user : null
        error.value = null
        fetchedAt.value = Date.now()
      } catch (e) {
        // fail-closed: falha de rede/API nunca concede poder
        roles.value = []
        userId.value = null
        void reportRawError(e, {
          where: 'community-roles',
          dsn: String(useRuntimeConfig().public.telemetriaDsn ?? ''),
        })
        error.value = 'roles-unavailable'
        fetchedAt.value = 0
      }
    })().finally(() => {
      inflight = null
    })
    return inflight
  }

  /** Usa o cache se ainda válido (< 10 min); senão revalida. */
  async function ensure(): Promise<void> {
    guardIdentity()
    if (fetchedAt.value && Date.now() - fetchedAt.value < ROLES_TTL_MS) return
    await refresh()
  }

  /** 403 da API ⇒ papel pode ter sido revogado: revalida ignorando o cache. */
  async function onForbidden(): Promise<void> {
    fetchedAt.value = 0
    await refresh()
  }

  function hasRole(role: CommunityRole): boolean {
    guardIdentity()
    return roles.value.some((r) => r.role === role && r.status === 'active')
  }

  const isAdmin = computed(() => hasRole('admin'))
  const isModerator = computed(() => hasRole('gm') || hasRole('admin'))

  return { roles, userId, error, refresh, ensure, onForbidden, hasRole, isAdmin, isModerator }
}
