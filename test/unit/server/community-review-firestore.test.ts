import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * SPEC: piano-admin-comunidade-aprovacao v1.0.0 (frozen)
 * AC1: aprovar testador → upsert members/{email} status=aprovado roles arrayUnion(tester) tenant_id
 * AC2: doc existente → since/created_at preservados (idempotente)
 * AC3: rejeitar → status=rejeitado, roles preservados (arrayUnion)
 * AC4: erro Firestore → sheet write aplicado, response warning (nunca ok:true silencioso)
 * AC5: firebase-admin/firestore e sheet mockados; suíte existente verde
 * AC6: relatos fora de escopo (sem upsert)
 */

const globalCreateError = vi.fn(
  (opts: { statusCode?: number; statusMessage?: string; message?: string }) => {
    const err = new Error(opts?.message || opts?.statusMessage || 'erro') as Error & {
      statusCode?: number
      statusMessage?: string
    }
    err.statusCode = opts?.statusCode
    err.statusMessage = opts?.statusMessage
    return err
  },
)

vi.stubGlobal('defineEventHandler', <T>(handler: T) => handler)
vi.stubGlobal('createError', globalCreateError)

const mockSendMail = vi.fn(async () => ({ success: true }))
const mockRender = vi.fn(() => ({ subject: 's', html: '<p>h</p>' }))
vi.stubGlobal('sendMail', mockSendMail)
vi.stubGlobal('renderModeracao', mockRender)

// sheet mock: GET linha + PUT status (com captura de ordem/estado)
const sheetState = vi.hoisted(() => ({
  putOk: true,
  putCalls: [] as Array<{ url: string; body: unknown }>,
  row: [
    'Jeydson',
    'garciajeydson@gmail.com',
    'https://avatar.example/j.png',
    'bio do testador',
    'app-desktop',
    '',
    'jeydson-github',
    '',
    '',
    'FALSE',
    '',
    'pendente',
  ] as string[],
}))

const mockFetch = vi.fn(async (url: string, opts?: { method?: string; body?: unknown }) => {
  if (String(url).includes('oauth2.googleapis.com'))
    return { access_token: 'tok', expires_in: 3600 }
  if (opts?.method === 'PUT') {
    sheetState.putCalls.push({ url, body: opts.body })
    if (!sheetState.putOk) {
      const err = new Error('sheet put failed') as Error & { statusCode?: number }
      err.statusCode = 502
      throw err
    }
    return {}
  }
  return { values: [sheetState.row] }
})
vi.stubGlobal('$fetch', mockFetch)

const bodyState = vi.hoisted(() => ({
  tab: 'testadores' as string,
  row: 2 as number,
  acao: 'aprovar' as string,
}))
vi.stubGlobal(
  'readBody',
  vi.fn(async () => ({ tab: bodyState.tab, row: bodyState.row, acao: bodyState.acao })),
)

vi.stubGlobal(
  'requireAuth',
  vi.fn(async () => 'uid-admin'),
)

process.env.TESTERS_SHEET_ID = 'test-sheet-id'
process.env.GOOGLE_CLIENT_ID = 'client-id'
process.env.GOOGLE_CLIENT_SECRET = 'client-secret'
process.env.GOOGLE_REFRESH_TOKEN = 'refresh-token'
process.env.NUXT_PUBLIC_WHATSAPP_URL = 'https://chat.whatsapp.com/test'

// Firestore mock — handler importa 'firebase-admin/firestore' explicitamente
const fsState = vi.hoisted(() => ({
  docExists: true,
  existingData: { gm: true } as Record<string, unknown>,
  setCalls: [] as Array<{ id: string; data: Record<string, unknown>; opts: unknown }>,
  getThenSet: [] as string[],
  failSet: false,
}))

const mockDocRef: { __id: string; get: ReturnType<typeof vi.fn>; set: ReturnType<typeof vi.fn> } = {
  __id: '',
  get: vi.fn(async () => ({ exists: fsState.docExists, data: () => fsState.existingData })),
  set: vi.fn(async (data: Record<string, unknown>, opts: unknown) => {
    if (fsState.failSet) throw new Error('firestore down')
    fsState.setCalls.push({ id: mockDocRef.__id, data, opts })
    return { updateTime: 'now' }
  }),
}

const mockDb = {
  collection: vi.fn((name: string) => ({
    doc: (id: string) => {
      mockDocRef.__id = `${name}/${id}`
      return mockDocRef
    },
  })),
}

vi.mock('firebase-admin/firestore', () => ({
  getFirestore: () => mockDb,
  FieldValue: {
    arrayUnion: (r: string) => ({ __arrayUnion: r }),
  },
  Timestamp: {
    now: () => ({ __timestamp: 'now' }),
  },
}))

vi.mock('@@/server/utils/firebase-admin', () => ({
  getFirebaseAdmin: () => ({ __app: 'mock' }),
}))

const handler = (await import('@@/server/api/admin/community/review.post.ts')).default as (
  event: unknown,
) => Promise<Record<string, unknown>>

beforeEach(() => {
  vi.clearAllMocks()
  sheetState.putOk = true
  sheetState.putCalls = []
  fsState.docExists = true
  fsState.existingData = { gm: true }
  fsState.setCalls = []
  fsState.getThenSet = []
  fsState.failSet = false
  bodyState.tab = 'testadores'
  bodyState.row = 2
  bodyState.acao = 'aprovar'
})

describe('SPEC piano-admin-comunidade-aprovacao — ponte sheet→Firestore', () => {
  it('AC1: aprovar testador → members/{email} merge set com status/roles/tenant_id', async () => {
    const res = await handler({})
    expect(res.ok).toBe(true)
    expect(fsState.setCalls.length).toBe(1)
    const call = fsState.setCalls[0]!
    expect(call.id).toBe('members/garciajeydson@gmail.com')
    expect(call.data.status).toBe('aprovado')
    expect(call.data.tenant_id).toBe('pianolouvorja')
    expect(call.data).not.toHaveProperty('gm')
    expect(call.data.name).toBe('Jeydson')
    expect(call.data.bio).toBe('bio do testador')
    expect(call.data.avatar_url).toBe('https://avatar.example/j.png')
    expect(call.data.github).toBe('jeydson-github')
    expect(call.data.roles).toEqual({ __arrayUnion: 'tester' })
    expect(call.data.updated_at).toEqual({ __timestamp: 'now' })
    expect(call.opts).toEqual({ merge: true })
  })

  it('AC2: doc existente → payload NÃO contém since/created_at (preservados no merge)', async () => {
    await handler({})
    const data = fsState.setCalls[0]!.data
    expect('since' in data).toBe(false)
    expect('created_at' in data).toBe(false)
  })

  it('AC2b: doc NOVO → payload cria since/created_at', async () => {
    fsState.docExists = false
    await handler({})
    const data = fsState.setCalls[0]!.data
    expect(data.gm).toBe(false)
    expect(data.since).toEqual({ __timestamp: 'now' })
    expect(data.created_at).toEqual({ __timestamp: 'now' })
  })

  it('AC3: rejeitar desenvolvedor → status=rejeitado, role dev, colunas B/C/E', async () => {
    bodyState.tab = 'desenvolvedores'
    bodyState.acao = 'rejeitar'
    sheetState.row = [
      '12/01/2026',
      'Lucas',
      'lucassilvavieira2102@gmail.com',
      'bio dev',
      'lucas-github',
      'portfolio',
      'areas',
      'fds',
      'stack',
      'motivacao',
      'pendente',
    ]
    const res = await handler({})
    expect(res.ok).toBe(true)
    expect(res.status).toBe('rejeitado')
    const call = fsState.setCalls[0]!
    expect(call.id).toBe('members/lucassilvavieira2102@gmail.com')
    expect(call.data.status).toBe('rejeitado')
    expect(call.data.roles).toEqual({ __arrayUnion: 'dev' })
    expect(call.data.name).toBe('Lucas')
    expect(call.data.github).toBe('lucas-github')
  })

  it('AC4: Firestore falha → sheet write aplicado + warning no response (ok:true não silencioso)', async () => {
    fsState.failSet = true
    const res = await handler({})
    expect(res.ok).toBe(true)
    expect(res.status).toBe('aprovado')
    expect(sheetState.putCalls.length).toBeGreaterThanOrEqual(1)
    expect(sheetState.putCalls[0]!.url).toContain('testadores!L2')
    expect(String(res.firestoreWarning)).toContain('firestore down')
  })

  it('AC6: relatos → nenhum upsert Firestore', async () => {
    bodyState.tab = 'relatos'
    bodyState.acao = 'resolver'
    sheetState.row = [
      '12/01',
      'Jeydson',
      'a@b.com',
      'bug',
      '1.0',
      'palco',
      'desc',
      'passos',
      'novo',
    ]
    await handler({})
    expect(mockDb.collection).not.toHaveBeenCalled()
    expect(fsState.setCalls.length).toBe(0)
  })
  it('moderação preserva a permissão GM de um membro existente', async () => {
    fsState.existingData = { gm: true }
    await handler({})
    expect(fsState.setCalls[0]!.data).not.toHaveProperty('gm')
  })
})
