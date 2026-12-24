/**
 * GET /api/admin/correcoes/:id — detalhe: official × proposed (diff) + histórico.
 */
import { requireAuthContext } from '@@/server/utils/auth'
import { apiBase, bearerOf, getCorrecao, parseId } from '@@/server/utils/correcoes-proxy'

export default defineEventHandler(async (event) => {
  await requireAuthContext(event)
  const id = parseId(getRouterParam(event, 'id'))
  return await getCorrecao(bearerOf(event), id, apiBase())
})
