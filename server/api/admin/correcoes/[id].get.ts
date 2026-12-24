/**
 * GET /api/admin/correcoes/:id — detalhe: official × proposed (diff) + histórico.
 */
import {
  apiBase,
  bearerOf,
  requireCommunityStaff,
  getCorrecao,
  parseId,
} from '@@/server/utils/correcoes-proxy'

export default defineEventHandler(async (event) => {
  const bearer = bearerOf(event)
  const base = apiBase()
  const id = parseId(getRouterParam(event, 'id'))
  await requireCommunityStaff(bearer, base)
  return await getCorrecao(bearer, id, base)
})
