import { createHash } from 'node:crypto'
import { type H3Event } from 'h3'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getFirebaseAdmin } from './firebase-admin'

const ADMIN_TENANT = 'pianolouvorja'

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/** Identidade opaca legada (API members.service memberIdFor). */
function memberIdFor(tenantId: string, email: string): string {
  return createHash('sha256')
    .update(`${tenantId}\0${normalizeEmail(email)}`)
    .digest('hex')
}

function legacyAdminEmails(): Set<string> {
  const raw =
    (useRuntimeConfig().public.adminEmails as string | undefined) || process.env.ADMIN_EMAILS || ''
  return new Set(
    raw
      .split(',')
      .map((e) => normalizeEmail(e))
      .filter(Boolean),
  )
}

/**
 * Resolve members/{email} (SPEC) e, se ausente, members/{hash} (CRUD legado).
 * Espelha findMemberDoc da API (member-area.routes).
 */
async function findMemberForAuth(email: string): Promise<Record<string, unknown> | undefined> {
  const db = getFirestore(getFirebaseAdmin())
  const candidates = [email, memberIdFor(ADMIN_TENANT, email)]
  for (const id of candidates) {
    const snapshot = await db.collection('members').doc(id).get()
    if (!snapshot.exists) continue
    const data = snapshot.data()
    if (!data) continue
    if (data.tenant_id === ADMIN_TENANT && normalizeEmail(String(data.email ?? '')) === email) {
      return data
    }
  }
  return undefined
}

async function verifyAuthIdentity(event: H3Event): Promise<DecodedIdToken | null> {
  const authHeader = getHeader(event, 'authorization')
  if (!authHeader?.startsWith('Bearer ')) return null
  const token = authHeader.substring(7)
  if (!token) return null
  try {
    const admin = getFirebaseAdmin()
    const { getAuth } = await import('firebase-admin/auth')
    return await getAuth(admin).verifyIdToken(token, true)
  } catch {
    return null
  }
}

export async function verifyAuthToken(event: H3Event): Promise<string | null> {
  return (await verifyAuthIdentity(event))?.uid ?? null
}

export interface AuthContext {
  uid: string
  email: string
  member: Record<string, unknown> | undefined
}

/**
 * Gate das rotas administrativas: sessão Firebase e GM do tenant no Firestore.
 *
 * Evolução ADITIVA (SPEC-PG018 §3.3 regra 5): expõe o contexto (email + doc
 * members) para a camada de função/escopo do Mission Control — `gm`/`tenant_id`
 * permanecem o gate mínimo; nada foi removido. Revalida o doc a cada chamada
 * (zero cache de autorização — EM-1(b) da PG-018).
 */
export async function requireAuthContext(event: H3Event): Promise<AuthContext> {
  const identity = await verifyAuthIdentity(event)
  if (!identity) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }
  const email = typeof identity.email === 'string' ? normalizeEmail(identity.email) : ''
  if (!email) throw createError({ statusCode: 403, statusMessage: 'Forbidden' })

  let member: Record<string, unknown> | undefined
  try {
    member = await findMemberForAuth(email)
  } catch {
    // Indisponibilidade do Firestore = fail-closed (sem fallback ADMIN_EMAILS).
    throw createError({ statusCode: 503, statusMessage: 'Unable to verify administrative access' })
  }

  if (member?.gm === true && member.tenant_id === ADMIN_TENANT) {
    return { uid: identity.uid, email, member }
  }

  // Fallback transitório (mesmo contrato da API isGmMember): lookup já foi conclusivo.
  if (legacyAdminEmails().has(email)) {
    return { uid: identity.uid, email, member }
  }

  throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
}

export async function requireAuth(event: H3Event): Promise<string> {
  return (await requireAuthContext(event)).uid
}
