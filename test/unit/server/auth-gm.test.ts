import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { H3Event } from 'h3'

const state = vi.hoisted(() => ({
  header: 'Bearer valid-token',
  member: { gm: true, tenant_id: 'pianolouvorja' } as Record<string, unknown>,
  exists: true,
  verify: vi.fn(),
  get: vi.fn(),
  doc: vi.fn(),
  collection: vi.fn(),
}))
vi.stubGlobal('getHeader', () => state.header)
vi.stubGlobal('createError', (options: Record<string, unknown>) =>
  Object.assign(new Error(String(options.statusMessage)), options),
)
vi.mock('firebase-admin/auth', () => ({ getAuth: () => ({ verifyIdToken: state.verify }) }))
vi.mock('firebase-admin/firestore', () => ({
  getFirestore: () => ({ collection: state.collection }),
}))
vi.mock('@@/server/utils/firebase-admin', () => ({ getFirebaseAdmin: () => ({}) }))

import { requireAuth, verifyAuthToken } from '@@/server/utils/auth'
const event = {} as H3Event

beforeEach(() => {
  vi.clearAllMocks()
  state.header = 'Bearer valid-token'
  state.member = { gm: true, tenant_id: 'pianolouvorja' }
  state.exists = true
  state.verify.mockResolvedValue({ uid: 'uid-gm', email: ' GM@Example.Test ' })
  state.get.mockImplementation(async () => ({ exists: state.exists, data: () => state.member }))
  state.doc.mockReturnValue({ get: state.get })
  state.collection.mockReturnValue({ doc: state.doc })
})

describe('autorização administrativa por GM no Firestore', () => {
  it('rejeita sessão ausente e token inválido antes de consultar membros', async () => {
    state.header = ''
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 401 })
    state.header = 'Bearer invalid-token'
    state.verify.mockRejectedValueOnce(new Error('invalid token'))
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 401 })
    expect(state.get).not.toHaveBeenCalled()
  })

  it('autoriza GM do tenant e normaliza o e-mail verificado pelo Firebase', async () => {
    await expect(requireAuth(event)).resolves.toBe('uid-gm')
    expect(state.verify).toHaveBeenCalledWith('valid-token', true)
    expect(state.collection).toHaveBeenCalledWith('members')
    expect(state.doc).toHaveBeenCalledWith('gm@example.test')
  })

  it.each([false, 'true', 1, undefined])('nega membro comum ou gm inválido: %s', async (gm) => {
    state.member.gm = gm
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 403 })
  })

  it('nega GM de outro tenant e documento inexistente', async () => {
    state.member.tenant_id = 'outro'
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 403 })
    state.exists = false
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 403 })
  })

  it('nega token sem e-mail e não consulta documento com chave vazia', async () => {
    state.verify.mockResolvedValueOnce({ uid: 'uid-sem-email' })
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 403 })
    expect(state.get).not.toHaveBeenCalled()
  })

  it('falha fechada quando o Firestore está indisponível', async () => {
    state.get.mockRejectedValueOnce(new Error('firestore unavailable'))
    await expect(requireAuth(event)).rejects.toMatchObject({ statusCode: 503 })
  })

  it('mantém a verificação genérica do token separada da permissão GM', async () => {
    state.member.gm = false
    await expect(verifyAuthToken(event)).resolves.toBe('uid-gm')
    expect(state.get).not.toHaveBeenCalled()
  })
})
