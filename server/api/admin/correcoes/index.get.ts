/**
 * GET /api/admin/correcoes — fila do concilio (edits `published`, mais antigas
 * primeiro, contador, idade da mais antiga, grupos concorrentes por música).
 * Gate GM (fail-closed); proxy com o Bearer do próprio GM (SPEC RF-9/RF-11).
 */
import { requireAuthContext } from '@@/server/utils/auth'
import { apiBase, bearerOf, listCorrecoes } from '@@/server/utils/correcoes-proxy'

export default defineEventHandler(async (event) => {
  await requireAuthContext(event)
  return await listCorrecoes(bearerOf(event), apiBase())
})
