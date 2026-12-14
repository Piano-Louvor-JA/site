/** Client-side adapter for the /v1/institutions API (SPEC PG-019 §7, api#343). */
import { NotAuthenticatedError, UnauthorizedError } from './useTicketsApi'

type GetToken = () => Promise<string | null>

/**
 * RF-012/D8: representação pública — o site nunca lida com ID interno
 * (id_institution/parent_id/path). Hierarquia vem em DADO (public_id/depth).
 */
export type InstitutionType = {
  id: string
  label: string
  rank_hint: number | null
  active: number
}
export type InstitutionTypeLink = {
  parent_type: string
  child_type: string
  max_depth: number | null
  active: number
}
export type InstitutionStatus = 'active' | 'inactive' | 'dissolved' | 'merged'
export type Institution = {
  public_id: string
  name: string
  type: { id: string; label: string }
  parent_public_id: string | null
  path_depth: number
  country_code: string | null
  status: InstitutionStatus
  merged_into_public_id: string | null
  created_at: string
  updated_at: string
}
export type InstitutionDetail = {
  data: Institution
  ancestry: { public_id: string; name: string; type: { id: string; label: string } }[]
}
export type InstitutionTree = { root: Institution; children: Institution[] }
export type InstitutionChange = {
  id: number
  public_id: string
  actor: string | null
  action: string
  before_json: string | null
  after_json: string | null
  created_at: string
}
export type PageMeta = { page: number; page_size: number; total: number }
export type InstitutionListParams = {
  type?: string
  parent?: string
  country?: string
  status?: string
  q?: string
  page?: number
  page_size?: number
}
export type InstitutionCreateInput = {
  type_id: string
  parent_public_id: string | null
  name: string
  country_code?: string | null
}
export type InstitutionUpdateInput = {
  name?: string
  country_code?: string | null
  status?: InstitutionStatus
  merged_into_public_id?: string | null
}
export type InstitutionMoveInput = {
  parent_public_id: string | null
  type_id?: string
}
/** Nó recursivo da árvore renderizada (EM-6 — hierarquia em dados). */
export type InstitutionTreeNode = {
  institution: Institution
  children: InstitutionTreeNode[]
}

export function useInstitutionsApi(opts: { getToken?: GetToken } = {}) {
  const base = String(useRuntimeConfig().public.pianoApiBase).replace(/\/$/, '')
  const getToken = opts.getToken ?? (() => useFirebaseAuth().getToken())
  async function request<T>(
    path: string,
    method = 'GET',
    body?: unknown,
    authenticated = true,
  ): Promise<T> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (authenticated) {
      const token = await getToken()
      if (!token) throw new NotAuthenticatedError()
      headers.Authorization = `Bearer ${token}`
    }
    const res = await fetch(`${base}/v1/institutions${path}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
    if (res.status === 401) throw new UnauthorizedError()
    if (!res.ok) {
      const error = (await res.json().catch(() => ({}))) as { error?: string }
      throw new Error(error.error ?? `API error ${res.status}`)
    }
    return res.json() as Promise<T>
  }
  const idPath = (publicId: string) => `/${encodeURIComponent(publicId)}`
  function listQuery(params: InstitutionListParams): string {
    const query = new URLSearchParams()
    for (const key of ['type', 'parent', 'country', 'status', 'q'] as const) {
      const value = params[key]
      if (value !== undefined && value !== '') query.set(key, value)
    }
    query.set('page', String(params.page ?? 1))
    query.set('page_size', String(params.page_size ?? 20))
    return `?${query.toString()}`
  }
  return {
    listInstitutions: (params: InstitutionListParams = {}) =>
      request<{ data: Institution[]; meta: PageMeta }>(listQuery(params)),
    getInstitution: (publicId: string) => request<InstitutionDetail>(idPath(publicId)),
    getTree: (publicId: string, depth?: number) =>
      request<InstitutionTree>(
        `${idPath(publicId)}/tree${depth === undefined ? '' : `?depth=${depth}`}`,
      ),
    createInstitution: (input: InstitutionCreateInput) => request<Institution>('', 'POST', input),
    updateInstitution: (publicId: string, input: InstitutionUpdateInput) =>
      request<Institution>(idPath(publicId), 'PATCH', input),
    moveInstitution: (publicId: string, input: InstitutionMoveInput) =>
      request<Institution & { moved_subtree: number }>(`${idPath(publicId)}/move`, 'POST', input),
    listTypes: () => request<{ types: InstitutionType[]; links: InstitutionTypeLink[] }>('/types'),
    createType: (input: { id: string; label: string; rank_hint?: number | null }) =>
      request<InstitutionType>('/types', 'POST', input),
    updateType: (id: string, input: { label?: string; active?: number }) =>
      request<InstitutionType>(`/types/${encodeURIComponent(id)}`, 'PATCH', input),
    createTypeLink: (input: {
      parent_type: string
      child_type: string
      max_depth?: number | null
    }) => request<InstitutionTypeLink>('/types/links', 'POST', input),
    getHistory: (publicId: string, page = 1) =>
      request<{ data: InstitutionChange[]; meta: PageMeta }>(
        `${idPath(publicId)}/history?page=${page}`,
      ),
  }
}
