/**
 * GET /api/admin/correcoes — fila do concilio (edits `published`, mais antigas
 * primeiro, contador, idade da mais antiga, grupos concorrentes por música).
 * Gate GM (fail-closed); proxy com o Bearer do próprio GM (SPEC RF-9/RF-11).
 */
import {
  apiBase,
  bearerOf,
  requireCommunityStaff,
  listCorrecoes,
} from '@@/server/utils/correcoes-proxy'

export default defineEventHandler(async (event) => {
  const bearer = bearerOf(event)
  const base = apiBase()
  await requireCommunityStaff(bearer, base)
  return await listCorrecoes(bearer, base)
})
