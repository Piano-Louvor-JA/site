import { type H3Event } from 'h3'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getFirebaseAdmin } from './firebase-admin'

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

/** Gate das rotas administrativas: sessão Firebase e GM do tenant no Firestore. */
export async function requireAuth(event: H3Event): Promise<string> {
  const identity = await verifyAuthIdentity(event)
  if (!identity) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }
  const email = typeof identity.email === 'string' ? identity.email.trim().toLowerCase() : ''
  if (!email) throw createError({ statusCode: 403, statusMessage: 'Forbidden' })

  let member: Record<string, unknown> | undefined
  try {
    const snapshot = await getFirestore(getFirebaseAdmin()).collection('members').doc(email).get()
    member = snapshot.exists ? snapshot.data() : undefined
  } catch {
    throw createError({ statusCode: 503, statusMessage: 'Unable to verify administrative access' })
  }
  if (member?.gm !== true || member.tenant_id !== 'pianolouvorja') {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }
  return identity.uid
}
