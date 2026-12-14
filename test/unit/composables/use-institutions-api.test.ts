import { describe, expect, it, vi, beforeEach } from 'vitest'
import { useInstitutionsApi } from '~/composables/useInstitutionsApi'
import { NotAuthenticatedError, UnauthorizedError } from '~/composables/useTicketsApi'

const defaultGetToken = vi.fn(async () => 'default-token')
vi.stubGlobal('useFirebaseAuth', () => ({ getToken: defaultGetToken }))
const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)
vi.stubGlobal('useRuntimeConfig', () => ({ public: { pianoApiBase: 'https://api.test.local/' } }))
const response = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
})

const inst = (over: Record<string, unknown> = {}) => ({
  public_id: 'inst_AAAAAAAAAAAAAAAAAAAAAA',
  name: 'União Central Brasileira',
  type: { id: 'uniao', label: 'União' },
  parent_public_id: 'inst_BBBBBBBBBBBBBBBBBBBBBB',
  path_depth: 3,
  country_code: 'BR',
  status: 'active',
  merged_into_public_id: null,
  created_at: '2026-12-13T00:00:00Z',
  updated_at: '2026-12-13T00:00:00Z',
  ...over,
})

describe('institutions API contract (SPEC PG-019 §7, api#343)', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    defaultGetToken.mockClear()
  })
  const api = () => useInstitutionsApi({ getToken: async () => 'id-token' })

  it('list sends filters as query params with a Bearer token', async () => {
    const result = {
      data: [inst()],
      meta: { page: 1, page_size: 20, total: 1 },
    }
    fetchMock.mockResolvedValue(response(result))
    expect(await api().listInstitutions({ type: 'uniao', status: 'active', page: 2 })).toEqual(
      result,
    )
    const [url] = fetchMock.mock.calls[0]
    expect(url.startsWith('https://api.test.local/v1/institutions?')).toBe(true)
    expect(url).toContain('type=uniao')
    expect(url).toContain('status=active')
    expect(url).toContain('page=2')
    expect(url).toContain('page_size=20')
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer id-token')
  })

  it('list omits empty filters and never serializes them as blanks', async () => {
    fetchMock.mockResolvedValue(response({ data: [], meta: { page: 1, page_size: 20, total: 0 } }))
    await api().listInstitutions({ q: 'jaú', country: 'BR' })
    const url = String(fetchMock.mock.calls[0][0])
    expect(url).toContain('q=ja')
    expect(url).toContain('country=BR')
    expect(url).not.toContain('type=')
    expect(url).not.toContain('status=')
  })

  it('detail returns the data envelope with ancestry', async () => {
    const result = {
      data: inst(),
      ancestry: [
        {
          public_id: 'inst_BBBBBBBBBBBBBBBBBBBBBB',
          name: 'Divisão Sul-Americana',
          type: { id: 'divisao', label: 'Divisão' },
        },
      ],
    }
    fetchMock.mockResolvedValue(response(result))
    expect(await api().getInstitution('inst_AAAAAAAAAAAAAAAAAAAAAA')).toEqual(result)
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.test.local/v1/institutions/inst_AAAAAAAAAAAAAAAAAAAAAA',
    )
  })

  it('tree sends depth and returns root + children (hierarchy in data)', async () => {
    const result = { root: inst(), children: [inst({ name: 'Associação Central' })] }
    fetchMock.mockResolvedValue(response(result))
    expect(await api().getTree('inst_AAAAAAAAAAAAAAAAAAAAAA', 3)).toEqual(result)
    const url = String(fetchMock.mock.calls[0][0])
    expect(url).toContain('/inst_AAAAAAAAAAAAAAAAAAAAAA/tree')
    expect(url).toContain('depth=3')
  })

  it('tree omits depth when undefined (server default 1)', async () => {
    fetchMock.mockResolvedValue(response({ root: inst(), children: [] }))
    await api().getTree('inst_AAAAAAAAAAAAAAAAAAAAAA')
    expect(String(fetchMock.mock.calls[0][0])).not.toContain('depth')
  })

  it('create sends type_id/parent/name/country and accepts Institution 201', async () => {
    const created = inst({ parent_public_id: null, path_depth: 1 })
    fetchMock.mockResolvedValue(response(created, 201))
    const input = {
      type_id: 'uniao',
      parent_public_id: 'inst_BBBBBBBBBBBBBBBBBBBBBB',
      name: 'União Nova',
      country_code: 'BR',
    }
    expect(await api().createInstitution(input)).toEqual(created)
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test.local/v1/institutions')
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(input)
  })

  it('patch sends only the provided fields', async () => {
    fetchMock.mockResolvedValue(response(inst({ name: 'Renomeada' })))
    expect(
      await api().updateInstitution('inst_AAAAAAAAAAAAAAAAAAAAAA', { name: 'Renomeada' }),
    ).toEqual(inst({ name: 'Renomeada' }))
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.test.local/v1/institutions/inst_AAAAAAAAAAAAAAAAAAAAAA',
    )
    expect(fetchMock.mock.calls[0][1].method).toBe('PATCH')
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ name: 'Renomeada' })
  })

  it('move posts parent/type and accepts moved_subtree', async () => {
    fetchMock.mockResolvedValue(response({ ...inst({ parent_public_id: null }), moved_subtree: 4 }))
    expect(
      await api().moveInstitution('inst_AAAAAAAAAAAAAAAAAAAAAA', {
        parent_public_id: null,
        type_id: 'igreja',
      }),
    ).toEqual({ ...inst({ parent_public_id: null }), moved_subtree: 4 })
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.test.local/v1/institutions/inst_AAAAAAAAAAAAAAAAAAAAAA/move',
    )
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      parent_public_id: null,
      type_id: 'igreja',
    })
  })

  it('types catalog returns types and links', async () => {
    const result = {
      types: [{ id: 'uniao', label: 'União', rank_hint: 2, active: 1 }],
      links: [{ parent_type: 'divisao', child_type: 'uniao', max_depth: null, active: 1 }],
    }
    fetchMock.mockResolvedValue(response(result))
    expect(await api().listTypes()).toEqual(result)
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test.local/v1/institutions/types')
  })

  it('type creation and patch hit the types routes', async () => {
    fetchMock.mockResolvedValue(
      response({ id: 'missao', label: 'Missão', rank_hint: null, active: 1 }, 201),
    )
    await api().createType({ id: 'missao', label: 'Missão' })
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test.local/v1/institutions/types')
    fetchMock.mockResolvedValue(
      response({ id: 'missao', label: 'Missão', rank_hint: null, active: 0 }),
    )
    await api().updateType('missao', { active: 0 })
    expect(fetchMock.mock.calls[1][0]).toBe('https://api.test.local/v1/institutions/types/missao')
    expect(fetchMock.mock.calls[1][1].method).toBe('PATCH')
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ active: 0 })
  })

  it('history is paginated under the public id', async () => {
    const result = {
      data: [
        {
          id: 1,
          public_id: 'inst_AAAAAAAAAAAAAAAAAAAAAA',
          actor: 'admin@pianolouvorja.com.br',
          action: 'created',
          before_json: null,
          after_json: '{"name":"União"}',
          created_at: '2026-12-13T00:00:00Z',
        },
      ],
      meta: { page: 1, page_size: 20, total: 1 },
    }
    fetchMock.mockResolvedValue(response(result))
    expect(await api().getHistory('inst_AAAAAAAAAAAAAAAAAAAAAA', 2)).toEqual(result)
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      '/inst_AAAAAAAAAAAAAAAAAAAAAA/history?page=2',
    )
  })

  it('401 raises UnauthorizedError (session expired)', async () => {
    fetchMock.mockResolvedValue(response({ error: 'Não autenticado' }, 401))
    await expect(api().listInstitutions({})).rejects.toBeInstanceOf(UnauthorizedError)
  })

  it('403 surfaces the canonical "Sem permissão" message', async () => {
    fetchMock.mockResolvedValue(response({ error: 'Sem permissão' }, 403))
    await expect(api().listInstitutions({})).rejects.toThrow('Sem permissão')
  })

  it('404 surfaces the uniform Not Found body', async () => {
    fetchMock.mockResolvedValue(response({ error: 'Not Found' }, 404))
    await expect(api().getInstitution('inst_CCCCCCCCCCCCCCCCCCCCCC')).rejects.toThrow('Not Found')
  })

  it('missing token raises NotAuthenticatedError before any fetch', async () => {
    await expect(
      useInstitutionsApi({ getToken: async () => null }).listInstitutions({}),
    ).rejects.toBeInstanceOf(NotAuthenticatedError)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('uses Firebase authentication and default pagination when no options are provided', async () => {
    const result = { data: [], meta: { page: 1, page_size: 20, total: 0 } }
    fetchMock.mockResolvedValue(response(result))
    expect(await useInstitutionsApi().listInstitutions()).toEqual(result)
    expect(defaultGetToken).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test.local/v1/institutions?page=1&page_size=20',
      expect.objectContaining({
        method: 'GET',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer default-token' },
      }),
    )
  })

  it('omits explicitly empty filters and honors a custom page size', async () => {
    fetchMock.mockResolvedValue(response({ data: [], meta: { page: 1, page_size: 50, total: 0 } }))
    await api().listInstitutions({
      type: '',
      parent: '',
      country: '',
      status: '',
      q: '',
      page_size: 50,
    })
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.test.local/v1/institutions?page=1&page_size=50',
    )
  })

  it('reports the HTTP status when an upstream error response is not JSON', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => {
        throw new SyntaxError('invalid JSON')
      },
    })
    await expect(api().listInstitutions()).rejects.toThrow('API error 502')
  })

  it('creates a hierarchy link with authentication and the canonical payload', async () => {
    const link = { parent_type: 'divisao', child_type: 'uniao', max_depth: 1 }
    fetchMock.mockResolvedValue(response({ ...link, active: 1 }, 201))
    expect(await api().createTypeLink(link)).toEqual({ ...link, active: 1 })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test.local/v1/institutions/types/links',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer id-token' },
        body: JSON.stringify(link),
      }),
    )
  })

  it('loads the first history page when no page is provided', async () => {
    const result = { data: [], meta: { page: 1, page_size: 20, total: 0 } }
    fetchMock.mockResolvedValue(response(result))
    expect(await api().getHistory('inst_AAAAAAAAAAAAAAAAAAAAAA')).toEqual(result)
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.test.local/v1/institutions/inst_AAAAAAAAAAAAAAAAAAAAAA/history?page=1',
    )
  })
})
