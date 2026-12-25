/**
 * POST /api/admin/correcoes/:id/decide — aprovar/rejeitar.
 * Body: { decision: 'approved'|'rejected', reason?: string (>=10 em rejected),
 *         othersReason?: string }. Rejeição curta → 422 local, sem chamar a API.
 */
import {
  apiBase,
  bearerOf,
  decideCorrecao,
  parseId,
  requireCommunityStaff,
  validateDecision,
} from '@@/server/utils/correcoes-proxy'

export default defineEventHandler(async (event) => {
  const bearer = bearerOf(event)
  const base = apiBase()
  const id = parseId(getRouterParam(event, 'id'))
  const payload = validateDecision(await readBody(event))
  await requireCommunityStaff(bearer, base)
  return await decideCorrecao(bearer, id, payload, base)
})
