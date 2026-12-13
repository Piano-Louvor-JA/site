import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.stubGlobal('defineEventHandler', <T>(handler: T) => handler)
vi.stubGlobal(
  'getHeader',
  (event: { headers: Record<string, string> }, name: string) => event.headers[name.toLowerCase()],
)
vi.stubGlobal('createError', (opts: { statusCode: number; statusMessage: string }) => opts)

/** Firestore fake: docs = { '<docId>': data } resolvidos por e-mail normalizado. */
const g = globalThis as Record<string, unknown>
type Doc = { docId: string; data: Record<string, unknown> | undefined }
const fakeAdmin = {
  collection: () => ({
    doc: (id: string) => ({
      get: async () => {
        const docs = g.__miDocs as Doc[] | undefined
        const hit = docs?.find((d) => d.docId === id)
        return { exists: Boolean(hit), data: () => hit?.data }
      },
    }),
  }),
}

vi.mock('firebase-admin/auth', () => ({
  getAuth: () => ({
    verifyIdToken: async (token: string) =>
      token === 'valid'
        ? { uid: 'uid-1', email: 'rafael@example.org' }
        : Promise.reject(new Error('bad')),
  }),
}))
vi.mock('firebase-admin/firestore', () => ({ getFirestore: (app: unknown) => app }))
vi.mock('../../../server/utils/firebase-admin', () => ({
  getFirebaseAdmin: () => fakeAdmin,
}))

function setEmailDocs(email: string, data: Record<string, unknown>) {
  g.__miDocs = [{ docId: email, data: { email, tenant_id: 'pianolouvorja', ...data } }]
}

/**
 * RBAC PG-018 (RF-07 + §3.3 + EM-1) — bateria adversarial OBRIGATÓRIA.
 * (a) chamada direta sem função ⇒ 403 mesmo com gm válido;
 * (b) revogação: função removida ⇒ 403 na requisição seguinte (sem cache);
 * (c) segregação: função A não herda escopo exclusivo de B;
 * (d) anti-escalada: combinações de claims/parâmetros não abrem acesso.
 */
describe('server/utils/pg018/rbac (EM-1 adversarial)', () => {
  beforeEach(() => {
    vi.resetModules()
    g.__miDocs = []
  })

  const eventOf = () =>
    ({ headers: { authorization: 'Bearer valid' }, node: { req: { headers: {} } } }) as never
  const anonEvent = () => ({ headers: {}, node: { req: { headers: {} } } }) as never

  const load = () => import('../../../server/utils/pg018/rbac')

  it('(EM-1a) sem função ⇒ 403 mesmo com gm=true e tenant válido', async () => {
    setEmailDocs('rafael@example.org', { gm: true })
    const { requireMiRole } = await load()
    await expect(requireMiRole(eventOf())).rejects.toMatchObject({ statusCode: 403 })
  })

  it('(EM-1a) função desconhecida/inválida ⇒ 403 (fail-closed, gm válido)', async () => {
    setEmailDocs('rafael@example.org', { gm: true, mc_role: 'superadmin' })
    const { requireMiRole } = await load()
    await expect(requireMiRole(eventOf())).rejects.toMatchObject({ statusCode: 403 })
  })

  it('(EM-1a) função em array (claim combinado) ⇒ 403, não herda nada', async () => {
    setEmailDocs('rafael@example.org', { gm: true, mc_role: ['owner', 'ops'] })
    const { requireMiRole } = await load()
    await expect(requireMiRole(eventOf())).rejects.toMatchObject({ statusCode: 403 })
  })

  it('sem gm ⇒ 403 (gate mínimo permanece — evolução aditiva, F6)', async () => {
    setEmailDocs('rafael@example.org', { gm: false, mc_role: 'owner' })
    const { requireMiRole } = await load()
    await expect(requireMiRole(eventOf())).rejects.toMatchObject({ statusCode: 403 })
  })

  it('sem token ⇒ 401', async () => {
    setEmailDocs('rafael@example.org', { gm: true, mc_role: 'owner' })
    const { requireMiRole } = await load()
    await expect(requireMiRole(anonEvent())).rejects.toMatchObject({ statusCode: 401 })
  })

  it('owner válido ⇒ uid + role e vê todas as 10 categorias', async () => {
    setEmailDocs('rafael@example.org', { gm: true, mc_role: 'owner' })
    const { requireMiRole, MI_CATEGORY_ROLES } = await load()
    const ctx = await requireMiRole(eventOf())
    expect(ctx.uid).toBe('uid-1')
    expect(ctx.role).toBe('owner')
    expect(Object.keys(MI_CATEGORY_ROLES)).toHaveLength(10)
    for (const cat of Object.keys(MI_CATEGORY_ROLES)) {
      await expect(requireMiRole(eventOf(), cat)).resolves.toBeTruthy()
    }
  })

  it('(EM-1b) revogação: função removida ⇒ 403 na requisição seguinte (sem cache de auth)', async () => {
    setEmailDocs('rafael@example.org', { gm: true, mc_role: 'ops' })
    const { requireMiRole } = await load()
    await expect(requireMiRole(eventOf())).resolves.toMatchObject({ role: 'ops' })
    // Revoga: doc sem mc_role — NENHUM cache de autorização pode sobreviver
    setEmailDocs('rafael@example.org', { gm: true })
    await expect(requireMiRole(eventOf())).rejects.toMatchObject({ statusCode: 403 })
  })

  it('(EM-1c) segregação: dev NÃO herda operational-health (exclusivo owner/ops)', async () => {
    setEmailDocs('rafael@example.org', { gm: true, mc_role: 'dev' })
    const { requireMiRole } = await load()
    await expect(requireMiRole(eventOf(), 'agentic-engineering')).resolves.toBeTruthy()
    await expect(requireMiRole(eventOf(), 'operational-health')).rejects.toMatchObject({
      statusCode: 403,
    })
  })

  it('(EM-1c) segregação: ops NÃO herda security-compliance', async () => {
    setEmailDocs('rafael@example.org', { gm: true, mc_role: 'ops' })
    const { requireMiRole } = await load()
    await expect(requireMiRole(eventOf(), 'releases')).resolves.toBeTruthy()
    await expect(requireMiRole(eventOf(), 'security-compliance')).rejects.toMatchObject({
      statusCode: 403,
    })
  })

  it('(EM-1c) segregação: legal só security-compliance; auditor sem operational-health', async () => {
    setEmailDocs('rafael@example.org', { gm: true, mc_role: 'legal' })
    const { requireMiRole, MI_CATEGORY_ROLES } = await load()
    await expect(requireMiRole(eventOf(), 'security-compliance')).resolves.toBeTruthy()
    await expect(requireMiRole(eventOf(), 'operational-health')).rejects.toMatchObject({
      statusCode: 403,
    })
    await expect(requireMiRole(eventOf(), 'repository-health')).rejects.toMatchObject({
      statusCode: 403,
    })

    setEmailDocs('rafael@example.org', { gm: true, mc_role: 'auditor' })
    const permitidas = Object.keys(MI_CATEGORY_ROLES).filter((c) =>
      (MI_CATEGORY_ROLES as Record<string, string[]>)[c].includes('auditor'),
    )
    expect(permitidas).toHaveLength(9)
    await expect(requireMiRole(eventOf(), 'operational-health')).rejects.toMatchObject({
      statusCode: 403,
    })
  })

  it('(EM-1d) categoria inexistente/parâmetro estranho ⇒ 403, não bypass', async () => {
    setEmailDocs('rafael@example.org', { gm: true, mc_role: 'dev' })
    const { requireMiRole } = await load()
    await expect(requireMiRole(eventOf(), 'nao-existe')).rejects.toMatchObject({ statusCode: 403 })
    await expect(requireMiRole(eventOf(), '')).rejects.toMatchObject({ statusCode: 403 })
  })

  it('(EM-1d) doc de outro tenant + mc_role owner ⇒ 403 (combinação não abre acesso)', async () => {
    g.__miDocs = [
      {
        docId: 'rafael@example.org',
        data: { email: 'rafael@example.org', tenant_id: 'outra-org', gm: true, mc_role: 'owner' },
      },
    ]
    const { requireMiRole } = await load()
    await expect(requireMiRole(eventOf())).rejects.toMatchObject({ statusCode: 403 })
  })

  it('matriz §3.3: escopos por função conforme SPEC (10 categorias)', async () => {
    const { MI_CATEGORY_ROLES } = await load()
    expect(MI_CATEGORY_ROLES).toEqual({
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
    })
  })
})
