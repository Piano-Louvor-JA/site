import { requireMiRole, categoriasParaRole } from '../../../utils/pg018/rbac'
import { buildProjection } from '../../../utils/pg017/projection'

/**
 * GET /api/admin/oi/projection
 * Camada de projeção Organization Intelligence — Opção C da SPEC-PG017
 * FROZEN v1.1.0 (§4/RF-13): server route com cache in-memory TTL, ZERO banco,
 * ZERO persistência (RF-04). Fontes vivas com timeout e degradação graciosa
 * (EM-2); ausência de fonte ⇒ `pendente de fonte — <motivo>` (EM-3/RF-07).
 *
 * ADR-001 (worktree .planning/pg017-metrics-contract/): runtime Nitro vivo na
 * Hostinger — provado por probe 401 nas /api/admin/* em prod+stg (13/12/2026).
 * Telemetria existente INTOCIDA — esta rota apenas LÊ (EM-1); jamais toca
 * /metrics (RF-05) nem telemetria de produto (RF-10).
 *
 * PG-018 EM-1: gate elevado para função MI (owner/ops/dev/legal/auditor) —
 * gm sem função NÃO acessa a projeção bruta (evita bypass da matriz §3.3
 * pelas vistas do Mission Control).
 */
export default defineEventHandler(async (event) => {
  const { role } = await requireMiRole(event)

  setHeader(event, 'cache-control', 'private, no-store')

  // Em testes unitários não há rede: fontes vivas degradam para pendente (EM-2)
  // e a projeção continua íntegra — degradação é parte do contrato.
  const fetchImpl = process.env.VITEST
    ? () => Promise.reject(new Error('vitest: rede desabilitada em unit tests'))
    : undefined

  const projecao = await buildProjection({ fetchImpl })
  const permitidas = new Set(categoriasParaRole(role))
  return {
    ...projecao,
    paineis: projecao.paineis.filter((painel) => permitidas.has(painel.id)),
  }
})
