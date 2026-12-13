/**
 * RBAC do Mission Control — PG-018 SPEC FROZEN v1.1.0 §3.3 (RF-07) + Emenda 1 EM-1.
 *
 * - Evolução ADITIVA do gate `members`: `gm`/`tenant_id` permanecem como mínimo
 *   (o `requireAuthContext` replica o gate atual); a função (`mc_role` no doc
 *   members) é camada EXTRA.
 * - Fail-closed: sem função válida ⇒ 403 (mesmo com gm válido) — EM-1(a).
 * - ZERO cache de autorização: o doc members é relido do Firestore a CADA
 *   requisição ⇒ revogação cai na requisição seguinte — EM-1(b).
 * - Segregação por matriz §3.3 (função A não herda escopo de B) — EM-1(c).
 * - Anti-escalada: role fora da lista canônica, array, ou categoria
 *   inexistente ⇒ 403 — EM-1(d).
 * - Proibições absolutas (§3.3 regra 3): denúncia/dados de menores/UGC/PII de
 *   telemetria NÃO existem como categoria neste MI — o catálogo é fechado
 *   (PG-017 §3) e não há entidade dessas em nenhuma query.
 */

import { requireAuthContext } from '../auth'

export const MI_ROLES = ['owner', 'ops', 'dev', 'legal', 'auditor'] as const
export type MiRole = (typeof MI_ROLES)[number]

/**
 * Matriz de drilldown autorizado — SPEC-PG018 §3.3 (D3 APPROVED, Emenda 1).
 * Dado sensível (infra confidencial W14): operational-health ⇒ owner/ops.
 * Auditor: agregadas, EXCETO confidenciais de infra/contratos.
 */
export const MI_CATEGORY_ROLES: Record<string, MiRole[]> = {
  'repository-health': ['owner', 'ops', 'dev', 'auditor'],
  'engineering-quality': ['owner', 'ops', 'dev', 'auditor'],
  'security-compliance': ['owner', 'legal', 'auditor'],
  milestones: ['owner', 'auditor'],
  releases: ['owner', 'ops', 'dev', 'auditor'],
  'technical-debt': ['owner', 'dev', 'auditor'],
  'agentic-engineering': ['owner', 'dev', 'auditor'],
  'community-contributions': ['owner', 'auditor'],
  'global-readiness': ['owner', 'auditor'],
  'operational-health': ['owner', 'ops'],
}

function roleValido(role: unknown): role is MiRole {
  return typeof role === 'string' && (MI_ROLES as readonly string[]).includes(role)
}

export interface MiAuthContext {
  uid: string
  role: MiRole
}

/**
 * Gate server-side do Mission Control. Sem categoria: exige função válida
 * (qualquer). Com categoria: exige função autorizada na matriz §3.3.
 * Levanta 401 (sem token) / 403 (sem função ou sem escopo) / 503 (Firestore fora).
 */
export async function requireMiRole(
  event: Parameters<typeof requireAuthContext>[0],
  categoriaId?: string,
): Promise<MiAuthContext> {
  // Gate mínimo atual (gm + tenant) — fail-closed, replicado sem alteração.
  const identity = await requireAuthContext(event)

  const role = identity.member?.mc_role
  if (!roleValido(role)) {
    // EM-1(a): sem função (ou função inválida/claim combinado) ⇒ 403, mesmo gm.
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  if (categoriaId !== undefined) {
    const permitidas = MI_CATEGORY_ROLES[categoriaId]
    if (!permitidas || !permitidas.includes(role)) {
      // EM-1(c)/(d): categoria inexistente ou escopo exclusivo de outra função.
      throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
    }
  }

  return { uid: identity.uid, role }
}

/** Categorias autorizadas para a função (ordem do catálogo PG-017). */
export function categoriasParaRole(role: MiRole): string[] {
  return Object.keys(MI_CATEGORY_ROLES).filter((c) => (MI_CATEGORY_ROLES[c] ?? []).includes(role))
}
