/**
 * Proxy autenticado /api/admin/correcoes/* → API piano (`/v1/custom/edits*`).
 * SPEC editor-catalogo RF-9/RF-11.
 *
 * Identidade: repassa o Bearer (Firebase ID token) do PRÓPRIO GM; a API mapeia
 * para custom_users (firebaseAuth) e grava `decided_by` = GM real. Nunca usa
 * token de serviço. A API revalida is_gm / self-decision (fail-closed).
 * Autoridade = API (`community_roles`, sondada por GET /edits?status=published), NÃO o Firestore: o GM nomeado
 * pela governança (F5 grantRole) só existe no banco da API. `/edits/:id/public` e
 * `/history` são públicos na API, por isso o site exige gm|admin ATIVO antes do detalhe.
 * Falha da API NUNCA vira sucesso: 4xx de negócio preservado, resto → 502.
 */

export const MIN_REASON = 10
const COMMUNITY_TENANT = 'piano'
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
      headers: { Authorization: `Bearer ${bearer}`, 'X-Tenant': COMMUNITY_TENANT },
      body: opts.body as Record<string, unknown> | undefined,
    })
  } catch (err) {
    throw toHttpError(err)
  }
}

/**
 * Gate fail-closed do detalhe: `/edits/:id/public` e `/history` são PÚBLICOS na API, então o
 * site prova o papel antes. A sonda é `GET /edits?status=published` — a mesma rota que a
 * própria API protege com `isConcilioMember` (community_roles: gm|admin ATIVO, tenant piano):
 * 200 = concílio; 403 = sem papel (comum/pausado/revogado); 401 = token ausente/inválido;
 * API fora do ar ou resposta fora do contrato → 502 (nunca concede, nunca devolve vazio).
 * (`/auth/me` NÃO serve: lê só custom_sessions e responde 401 a ID token Firebase.)
 */
export async function requireCommunityStaff(bearer: string, base: string): Promise<void> {
  if (!bearer) throw httpError(401, 'Token ausente')
  let res: { edits?: unknown }
  try {
    res = await $fetch(`${base}/v1/custom/edits?status=published`, {
      headers: { Authorization: `Bearer ${bearer}`, 'X-Tenant': COMMUNITY_TENANT },
    })
  } catch (err) {
    throw toHttpError(err)
  }
  if (!Array.isArray(res?.edits)) throw httpError(502, 'API de correções indisponível')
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
