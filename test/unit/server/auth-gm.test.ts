import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createHash } from 'node:crypto'
import type { H3Event } from 'h3'

const state = vi.hoisted(() => ({
  header: 'Bearer valid-token',
  member: { gm: true, tenant_id: 'pianolouvorja', email: 'gm@example.test' } as Record<
    string,
    unknown
  >,
  existsById: {} as Record<string, boolean>,
  verify: vi.fn(),
  get: vi.fn(),
  doc: vi.fn(),
  collection: vi.fn(),
  adminEmails: '',
}))
vi.stubGlobal('getHeader', () => state.header)
vi.stubGlobal('createError', (options: Record<string, unknown>) =>
  Object.assign(new Error(String(options.statusMessage)), options),
)
vi.stubGlobal('useRuntimeConfig', () => ({
  public: { adminEmails: state.adminEmails },
}))
vi.mock('firebase-admin/auth', () => ({ getAuth: () => ({ verifyIdToken: state.verify }) }))
vi.mock('firebase-admin/firestore', () => ({
  getFirestore: () => ({ collection: state.collection }),
}))
vi.mock('@@/server/utils/firebase-admin', () => ({ getFirebaseAdmin: () => ({}) }))

import { requireAuth, verifyAuthToken } from '@@/server/utils/auth'
const event = {} as H3Event

function memberHash(email: string): string {
  return createHash('sha256').update(`pianolouvorja\0${email}`).digest('hex')
}

beforeEach(() => {
  vi.clearAllMocks()
  state.header = 'Bearer valid-token'
  state.member = { gm: true, tenant_id: 'pianolouvorja', email: 'gm@example.test' }
  state.existsById = { 'gm@example.test': true }
  state.adminEmails = ''
  state.verify.mockResolvedValue({ uid: 'uid-gm', email: ' GM@Example.Test ' })
  state.doc.mockImplementation((id: string) => ({
    get: async () => {
      const exists = state.existsById[id] === true
      return {
        exists,
        data: () => (exists ? { ...state.member } : undefined),
      }
    },
  }))
  state.collection.mockReturnValue({ doc: state.doc })
})

describe('autorização administrativa por GM no Firestore', () => {
  it('rejeita sessão ausente e token inválido antes de consultar membros', async () => {
    state.header = ''
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 401 })
    state.header = 'Bearer invalid-token'
    state.verify.mockRejectedValueOnce(new Error('invalid token'))
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 401 })
    expect(state.doc).not.toHaveBeenCalled()
  })

  it('autoriza GM do tenant e normaliza o e-mail verificado pelo Firebase', async () => {
    await expect(requireAuth(event)).resolves.toBe('uid-gm')
    expect(state.verify).toHaveBeenCalledWith('valid-token', true)
    expect(state.collection).toHaveBeenCalledWith('members')
    expect(state.doc).toHaveBeenCalledWith('gm@example.test')
  })

  it('autoriza quando o doc só existe na chave hash legada', async () => {
    const email = 'gm@example.test'
    const hash = memberHash(email)
    state.existsById = { [hash]: true }
    state.member = { gm: true, tenant_id: 'pianolouvorja', email }
    await expect(requireAuth(event)).resolves.toBe('uid-gm')
    expect(state.doc).toHaveBeenCalledWith(email)
    expect(state.doc).toHaveBeenCalledWith(hash)
  })

  it.each([false, 'true', 1, undefined])('nega membro comum ou gm inválido: %s', async (gm) => {
    state.member.gm = gm
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 403 })
  })

  it('nega GM de outro tenant e documento inexistente', async () => {
    state.member.tenant_id = 'outro'
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 403 })
    state.existsById = {}
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 403 })
  })

  it('nega token sem e-mail e não consulta documento com chave vazia', async () => {
    state.verify.mockResolvedValueOnce({ uid: 'uid-sem-email' })
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 403 })
    expect(state.doc).not.toHaveBeenCalled()
  })

  it('falha fechada quando o Firestore está indisponível', async () => {
    state.doc.mockImplementation(() => ({
      get: async () => {
        throw new Error('firestore unavailable')
      },
    }))
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 503 })
  })

  it('libera via ADMIN_EMAILS quando o lookup é conclusivo sem gm', async () => {
    state.member.gm = false
    state.adminEmails = 'gm@example.test,outro@test.com'
    await expect(requireAuth(event)).resolves.toBe('uid-gm')
  })

  it('mantém a verificação genérica do token separada da permissão GM', async () => {
    state.member.gm = false
    await expect(verifyAuthToken(event)).resolves.toBe('uid-gm')
    expect(state.doc).not.toHaveBeenCalled()
  })
})
