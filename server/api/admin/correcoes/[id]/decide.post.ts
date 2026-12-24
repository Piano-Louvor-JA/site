/**
 * POST /api/admin/correcoes/:id/decide — aprovar/rejeitar.
 * Body: { decision: 'approved'|'rejected', reason?: string (>=10 em rejected),
 *         othersReason?: string }. Rejeição curta → 422 local, sem chamar a API.
 */
import { requireAuthContext } from '@@/server/utils/auth'
import {
  apiBase,
  bearerOf,
  decideCorrecao,
  parseId,
  validateDecision,
} from '@@/server/utils/correcoes-proxy'

export default defineEventHandler(async (event) => {
  await requireAuthContext(event)
  const id = parseId(getRouterParam(event, 'id'))
  const payload = validateDecision(await readBody(event))
  return await decideCorrecao(bearerOf(event), id, payload, apiBase())
})
