import { requireMiRole } from '../../../../utils/pg018/rbac'
import { buildProjection } from '../../../../utils/pg017/projection'

/**
 * GET /api/admin/oi/views/:categoria
 * Vista MI por categoria do catálogo PG-017 §3 (SPEC-PG018 RF-02: SEM
 * redefinição — projeta o painel tal como a camada PG-017 o constrói).
 * RBAC server-side (EM-1): categoria não autorizada para a função ⇒ 403
 * (chamada direta ao endpoint NÃO contorna a matriz §3.3).
 * RF-16: drilldown = até o nível que a fonte expõe (nunca além).
 */
export default defineEventHandler(async (event) => {
  const categoria = getRouterParam(event, 'categoria') ?? ''
  await requireMiRole(event, categoria)

  setHeader(event, 'cache-control', 'private, max-age=60')

  // Em testes unitários não há rede: fontes vivas degradam para pendente (EM-2)
  // e o painel continua íntegro — degradação é parte do contrato.
  const fetchImpl = process.env.VITEST
    ? () => Promise.reject(new Error('vitest: rede desabilitada em unit tests'))
    : undefined

  const projecao = await buildProjection({ fetchImpl })
  const painel = projecao.paineis.find((p) => p.id === categoria)
  if (!painel) {
    throw createError({ statusCode: 404, statusMessage: 'Categoria inexistente' })
  }

  return {
    ...painel,
    geradoEm: projecao.geradoEm,
    versaoSpec: projecao.versaoSpec,
    specSha256: projecao.specSha256,
  }
})
