/**
 * SPEC F5 F5-4/F5-5 (contrato A4/A5 do PLAN §4) — strikes, recurso e governança.
 * Tipos espelham o payload REAL da API (`seats.total/occupied/vacant`,
 * `alerts[].code`, `reports_total`); `POST /governance/roles` exige `email`.
 * O cliente propaga o erro tal como veio (404 incluso) e a UI trata 404 como
 * "indisponível", nunca como sucesso. Erro da API nunca vira sucesso.
 */
import { useFirebaseAuth } from './useFirebaseAuth'
import { COMMUNITY_TENANT, ModerationApiError } from './useModerationApi'

export const MIN_GOVERNANCE_REASON = 10
export const MIN_APPEAL = 10

export interface StrikeItem {
  id: number
  level: 1 | 2 | 3
  reason: string
  coc_item: string
  status: 'active' | 'appealed' | 'revoked' | 'upheld'
  expires_at: string | null
}
/** Contrato real da API (`governance.service.ts` → `overview`/`monthlyTransparency`). */
export interface GmSeat {
  user_id: number
  display_name: string | null
  status: 'active' | 'paused' | 'revoked'
  term_end: string | null
  granted_via?: string
  decided: number
  overdue: number
  avg_hours?: number | null
  divergence_rate?: number | null
}
export interface GovernanceAlert {
  code: string
  detail?: Record<string, unknown>
}
export interface GovernanceOverview {
  seats: { total: number; occupied: number; vacant: number }
  gms: GmSeat[]
  alerts: GovernanceAlert[]
}
export interface Transparency {
  month: string
  reports_total: number
  kept: number
  removed: number
  appeals: number
}
export type RoleAction = 'grant' | 'pause' | 'revoke' | 'renew'

function apiBase(): string {
  try {
    const fromEnv = useRuntimeConfig()?.public?.pianoApiBase
    if (typeof fromEnv === 'string' && fromEnv) return fromEnv.replace(/\/$/, '')
  } catch {
    // fora do contexto Nuxt → default PROD
  }
  return 'https://api.pianolouvorja.com.br'
}

export function useGovernanceApi() {
  const { user } = useFirebaseAuth()

  async function call<R>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<R> {
    const u = user.value as null | { getIdToken?: () => Promise<string> }
    if (!u || typeof u.getIdToken !== 'function') {
      throw new Error('Membro não logado — faça login')
    }
    const headers: Record<string, string> = {
      Authorization: `Bearer ${await u.getIdToken()}`,
      'X-Tenant': COMMUNITY_TENANT,
    }
    const init: Record<string, unknown> = { method: opts.method ?? 'GET', headers }
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json'
      init.body = JSON.stringify(opts.body)
    }
    const doFetch = globalThis.$fetch as unknown as <T>(
      url: string,
      o?: Record<string, unknown>,
    ) => Promise<T>
    try {
      return await doFetch<R>(`${apiBase()}${path}`, init)
    } catch (e) {
      const x = e as { status?: number; statusCode?: number; data?: { error?: string } }
      throw new ModerationApiError(x.status ?? x.statusCode ?? 0, x.data?.error ?? 'request-failed')
    }
  }

  const getStrikes = () => call<{ items: StrikeItem[] }>('/v1/custom/strikes/mine')

  async function appeal(strikeId: number, text: string): Promise<{ ok: boolean }> {
    if (text.trim().length < MIN_APPEAL) throw new ModerationApiError(0, 'reason-too-short')
    return call(`/v1/custom/strikes/${strikeId}/appeal`, { method: 'POST', body: { text } })
  }

  const getOverview = () => call<GovernanceOverview>('/v1/custom/governance/overview')
  const getTransparency = () => call<Transparency>('/v1/custom/transparency/monthly')

  async function changeRole(input: {
    email: string
    role: 'gm'
    action: RoleAction
    reason: string
  }): Promise<{ ok: boolean }> {
    if (input.reason.trim().length < MIN_GOVERNANCE_REASON)
      throw new ModerationApiError(0, 'reason-too-short')
    return call('/v1/custom/governance/roles', { method: 'POST', body: input })
  }

  return { getStrikes, appeal, getOverview, getTransparency, changeRole }
}
