/**
 * Proxy autenticado /api/admin/correcoes/* → API piano (`/v1/custom/edits*`).
 * SPEC editor-catalogo RF-9/RF-11.
 *
 * Identidade: repassa o Bearer (Firebase ID token) do PRÓPRIO GM; a API mapeia
 * para custom_users (firebaseAuth) e grava `decided_by` = GM real. Nunca usa
 * token de serviço. A API revalida is_gm / self-decision (fail-closed).
 * Autoridade = API (`community_roles` via GET /auth/me), NÃO o Firestore: o GM nomeado
 * pela governança (F5 grantRole) só existe no banco da API. `/edits/:id/public` e
 * `/history` são públicos na API, por isso o site exige gm|admin ATIVO antes do detalhe.
 * Falha da API NUNCA vira sucesso: 4xx de negócio preservado, resto → 502.
 */

export const MIN_REASON = 10
const DAY_MS = 86_400_000

export interface CorrecaoItem {
  id: number
  musicId: number
  displayName?: string
  createdAt: string
  [key: string]: unknown
}

export interface CorrecoesLista {
  edits: Array<CorrecaoItem & { conflict: boolean }>
  count: number
  oldestAgeDays: number | null
  conflicts: Array<{ musicId: number; ids: number[] }>
}

export interface DecidePayload {
  decision: 'approved' | 'rejected'
  reason?: string
  othersReason?: string
}

function httpError(statusCode: number, statusMessage: string) {
  return createError({ statusCode, statusMessage })
}

export function apiBase(): string {
  const raw = useRuntimeConfig().public.pianoApiBase
  const base = typeof raw === 'string' && raw ? raw : 'https://api.pianolouvorja.com.br'
  return base.replace(/\/+$/, '')
}

function toHttpError(err: unknown) {
  const e = err as { status?: number; statusCode?: number; data?: { error?: string } }
  const status = e?.status ?? e?.statusCode ?? 0
  // Erros de negócio da API são preservados; todo o resto é falha do upstream.
  if ([400, 401, 403, 404, 409, 422, 429].includes(status)) {
    return httpError(status, e?.data?.error ?? 'Erro da API')
  }
  return httpError(502, 'API de correções indisponível')
}

async function call<T>(
  bearer: string,
  base: string,
  path: string,
  opts: { method?: 'GET' | 'POST'; body?: unknown } = {},
): Promise<T> {
  if (!bearer) throw httpError(401, 'Token ausente')
  try {
    return await $fetch<T>(`${base}${path}`, {
      method: opts.method ?? 'GET',
      headers: { Authorization: `Bearer ${bearer}` },
      body: opts.body as Record<string, unknown> | undefined,
    })
  } catch (err) {
    throw toHttpError(err)
  }
}

const COMMUNITY_TENANT = 'piano'

/**
 * Gate fail-closed: papel `gm`|`admin` com status `active` em /auth/me (community_roles).
 * Sem token → 401; token inválido (401 da API) → 401; sem papel ativo → 403;
 * API fora do ar/resposta inesperada → 502 (nunca concede, nunca devolve vazio).
 */
export async function requireCommunityStaff(bearer: string, base: string): Promise<void> {
  if (!bearer) throw httpError(401, 'Token ausente')
  let me: { roles?: Array<{ role?: string; status?: string }> }
  try {
    me = await $fetch(`${base}/v1/custom/auth/me`, {
      headers: { Authorization: `Bearer ${bearer}`, 'X-Tenant': COMMUNITY_TENANT },
    })
  } catch (err) {
    throw toHttpError(err)
  }
  const ok =
    Array.isArray(me?.roles) &&
    me.roles.some((r) => (r.role === 'gm' || r.role === 'admin') && r.status === 'active')
  if (!ok) throw httpError(403, 'Acesso restrito a GM ou admin')
}

export function bearerOf(event: Parameters<typeof getHeader>[0]): string {
  const h = getHeader(event, 'authorization')
  return h?.startsWith('Bearer ') ? h.slice(7).trim() : ''
}

export function parseId(raw: string | undefined): number {
  if (!raw || !/^\d{1,12}$/.test(raw)) throw httpError(400, 'id inválido')
  return Number(raw)
}

export async function listCorrecoes(bearer: string, base: string): Promise<CorrecoesLista> {
  const res = await call<{ edits?: CorrecaoItem[] }>(
    bearer,
    base,
    '/v1/custom/edits?status=published',
  )
  const sorted = [...(res.edits ?? [])].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  )
  const byMusic = new Map<number, number[]>()
  for (const e of sorted) byMusic.set(e.musicId, [...(byMusic.get(e.musicId) ?? []), e.id])
  const conflicts = [...byMusic.entries()]
    .filter(([, ids]) => ids.length >= 2)
    .map(([musicId, ids]) => ({ musicId, ids }))
  const conflicted = new Set(conflicts.flatMap((c) => c.ids))
  const oldest = sorted[0]
  return {
    edits: sorted.map((e) => ({ ...e, conflict: conflicted.has(e.id) })),
    count: sorted.length,
    oldestAgeDays: oldest ? Math.floor((Date.now() - Date.parse(oldest.createdAt)) / DAY_MS) : null,
    conflicts,
  }
}

export async function getCorrecao(bearer: string, id: number, base: string) {
  const detail = await call<Record<string, unknown>>(bearer, base, `/v1/custom/edits/${id}/public`)
  const hist = await call<{ history?: unknown[] }>(bearer, base, `/v1/custom/edits/${id}/history`)
  return { ...detail, history: hist.history ?? [] }
}

export async function decideCorrecao(
  bearer: string,
  id: number,
  payload: DecidePayload,
  base: string,
): Promise<{ ok: true }> {
  if (!bearer) throw httpError(401, 'Token ausente')
  const body: DecidePayload = { decision: payload.decision }
  if (payload.reason !== undefined) body.reason = payload.reason
  if (payload.othersReason !== undefined) body.othersReason = payload.othersReason
  const res = await call<{ ok?: boolean }>(bearer, base, `/v1/custom/edits/${id}/decide`, {
    method: 'POST',
    body,
  })
  // Nunca ok:true silencioso: só confirma o que a API confirmou.
  if (res?.ok !== true) throw httpError(502, 'API não confirmou a decisão')
  return { ok: true }
}

/** Validação local antes de chamar a API (422 sem round-trip). */
export function validateDecision(body: Partial<DecidePayload> | undefined): DecidePayload {
  const decision = body?.decision
  if (decision !== 'approved' && decision !== 'rejected') {
    throw httpError(400, 'decision inválida')
  }
  const out: DecidePayload = { decision }
  if (decision === 'rejected') {
    const reason = (body?.reason ?? '').trim()
    if (reason.length < MIN_REASON) {
      throw httpError(422, `Motivo público exige ao menos ${MIN_REASON} caracteres`)
    }
    out.reason = reason
  }
  const others = typeof body?.othersReason === 'string' ? body.othersReason.trim() : ''
  if (decision === 'approved' && others) out.othersReason = others
  return out
}
