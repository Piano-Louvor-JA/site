/**
 * SPEC F5 — cliente tipado da moderação (rotas A2/A3 da API). O site é SSG:
 * chama a API direto (padrão useMemberApi), sem server routes.
 * Regra dura: erro da API NUNCA vira sucesso — toda falha rejeita com
 * `ModerationApiError {status, code}`. Validações de RF (motivo ≥10, parecer
 * ≥20, lote ≤50) rodam ANTES da rede; o servidor segue sendo a autoridade.
 */
import { useFirebaseAuth } from './useFirebaseAuth'

/** community_roles e a moderação vivem no tenant `piano` (SPEC F5 §4); `pianolouvorja` é só do roster/membros. */
export const COMMUNITY_TENANT = 'piano'

export type TargetType = 'collection' | 'music' | 'edit'
export type Category = 'spam' | 'outro' | 'doutrina' | 'improprio' | 'copyright'
export type CasePriority = 'grave' | 'tres' | 'leve'
export type CaseStatus =
  'open' | 'aguardando_segundo_parecer' | 'escalado_admin' | 'mantido' | 'removido'

export const MIN_NOTE = 20
export const MIN_MODERATION_REASON = 10
export const MAX_BATCH = 50
export const GRAVE_CATEGORIES: Category[] = ['doutrina', 'improprio', 'copyright']
export const COC_ITEMS = [
  '1.1',
  '1.2',
  '1.3',
  '1.4',
  '1.5',
  '1.6',
  '2.doutrina',
  '2.improprio',
  '2.copyright',
  '2.spam',
  '2.conduta',
] as const

export interface QueueItem {
  id: number
  target_type: TargetType
  target_id: number
  priority: CasePriority
  status: CaseStatus
  hidden: boolean
  opened_at: string
  due_at: string
  overdue: boolean
  reports_count: number
}
export interface QueueResponse {
  items: QueueItem[]
  count: number
  oldest_age_days: number
  next_cursor: string | null
}
export interface CaseReport {
  reporter_id: number
  category: Category
  reason: string | null
  status: string
  created_at: string
}
export interface CaseOpinion {
  gm_user_id: number
  decision: 'mantido' | 'removido'
  coc_item: string
  note: string
  created_at: string
}
export interface CaseDetail {
  id: number
  target: { type: TargetType; id: number; preview: Record<string, unknown> | null }
  priority: CasePriority
  status: CaseStatus
  hidden: boolean
  opened_at: string
  due_at: string
  reports: CaseReport[]
  opinions: CaseOpinion[]
  author_history: { user_id: number | null; strikes: number; removed_items: number }
  suggested_coc_item: string
}
export interface MineItem {
  case_id: number
  my_decision: 'mantido' | 'removido'
  coc_item: string
  note: string
  created_at: string
  final_status: CaseStatus
  target_type: TargetType
  target_id: number
  diverged: boolean
}
export interface ModerationAuditRow {
  id: number
  created_at: string
  actor: string
  action: string
  target: string
  before_json: string | null
  after_json: string | null
}

export class ModerationApiError extends Error {
  status: number
  code: string
  constructor(status: number, code: string) {
    super(code)
    this.name = 'ModerationApiError'
    this.status = status
    this.code = code
  }
}

function apiBase(): string {
  try {
    const fromEnv = useRuntimeConfig()?.public?.pianoApiBase
    if (typeof fromEnv === 'string' && fromEnv) return fromEnv.replace(/\/$/, '')
  } catch {
    // fora do contexto Nuxt → default PROD
  }
  return 'https://api.pianolouvorja.com.br'
}

function toError(e: unknown): ModerationApiError {
  const x = e as {
    status?: number
    statusCode?: number
    data?: { error?: string }
    response?: { status?: number; _data?: { error?: string } }
  }
  const status = x.status ?? x.statusCode ?? x.response?.status ?? 0
  const code = x.data?.error ?? x.response?._data?.error ?? 'request-failed'
  return new ModerationApiError(status, code)
}

export function useModerationApi() {
  const { user } = useFirebaseAuth()

  async function bearer(): Promise<string> {
    const u = user.value as null | { getIdToken?: () => Promise<string> }
    if (!u || typeof u.getIdToken !== 'function') {
      throw new Error('Membro não logado — faça login para usar a moderação')
    }
    return u.getIdToken()
  }

  async function call<R>(
    path: string,
    opts: { method?: string; body?: unknown; responseType?: string } = {},
  ): Promise<R> {
    const token = await bearer()
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      'X-Tenant': COMMUNITY_TENANT,
    }
    const init: Record<string, unknown> = { method: opts.method ?? 'GET', headers }
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json'
      init.body = JSON.stringify(opts.body)
    }
    if (opts.responseType) init.responseType = opts.responseType
    const doFetch = globalThis.$fetch as unknown as <T>(
      url: string,
      o?: Record<string, unknown>,
    ) => Promise<T>
    try {
      return await doFetch<R>(`${apiBase()}${path}`, init)
    } catch (e) {
      throw toError(e)
    }
  }

  function getQueue(
    q: { type?: TargetType; category?: Category; cursor?: string; limit?: number } = {},
  ): Promise<QueueResponse> {
    const p = new URLSearchParams()
    if (q.type) p.set('type', q.type)
    if (q.category) p.set('category', q.category)
    if (q.cursor) p.set('cursor', q.cursor)
    if (q.limit) p.set('limit', String(q.limit))
    return call<QueueResponse>(`/v1/custom/moderation/queue?${p.toString()}`)
  }

  const getCaseDetail = (id: number) => call<CaseDetail>(`/v1/custom/moderation/${id}`)

  async function getMine(): Promise<MineItem[]> {
    const r = await call<{ items?: MineItem[] }>('/v1/custom/moderation/mine')
    return r.items ?? []
  }

  async function decide(
    id: number,
    input: { decision: 'mantido' | 'removido'; note: string; coc_item: string },
  ): Promise<{ ok: boolean; status: CaseStatus }> {
    if (input.note.trim().length < MIN_NOTE) throw new ModerationApiError(0, 'note-too-short')
    return call(`/v1/custom/moderation/${id}/decide`, { method: 'POST', body: input })
  }

  async function setModerationState(input: {
    items: { type: 'collection' | 'music'; id: number }[]
    state: 'ativo' | 'desativado'
    reason: string
  }): Promise<{ ok: boolean; updated: number }> {
    if (input.items.length === 0 || input.items.length > MAX_BATCH) {
      throw new ModerationApiError(0, 'invalid-batch')
    }
    if (input.reason.trim().length < MIN_MODERATION_REASON)
      throw new ModerationApiError(0, 'reason-too-short')
    return call('/v1/custom/admin/content/moderation-state', { method: 'POST', body: input })
  }

  async function getAudit(): Promise<ModerationAuditRow[]> {
    const r = await call<{ items?: ModerationAuditRow[] }>('/v1/custom/admin/content/audit')
    return r.items ?? []
  }

  const exportAuditCsv = () =>
    call<string>('/v1/custom/admin/content/audit?format=csv', { responseType: 'text' })

  async function reportContent(input: {
    target_type: TargetType
    target_id: number
    category: Category
    reason?: string
  }): Promise<{ ok: boolean; duplicate?: boolean }> {
    if (input.category === 'outro' && (input.reason ?? '').trim().length < MIN_MODERATION_REASON) {
      throw new ModerationApiError(0, 'reason-too-short')
    }
    return call('/v1/custom/reports', { method: 'POST', body: input })
  }

  return {
    getQueue,
    getCaseDetail,
    getMine,
    decide,
    setModerationState,
    getAudit,
    exportAuditCsv,
    reportContent,
  }
}
