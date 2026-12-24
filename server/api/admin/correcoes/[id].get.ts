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
  await requireCommunityStaff(bearer, base)
  const id = parseId(getRouterParam(event, 'id'))
  return await getCorrecao(bearer, id, base)
})
