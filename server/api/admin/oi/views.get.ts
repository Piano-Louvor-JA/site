import { requireMiRole, categoriasParaRole } from '../../../utils/pg018/rbac'
import { PG017_CATALOG } from '../../../utils/pg017/catalog'

/**
 * GET /api/admin/oi/views
 * Mission Control (SPEC-PG018 FROZEN v1.1.0, RF-01/RF-02): categorias do
 * catálogo PG-017 §3 autorizadas para a função do chamador (§3.3).
 * RBAC server-side (EM-1): sem função válida ⇒ 403, mesmo com gm.
 */
export default defineEventHandler(async (event) => {
  const { role } = await requireMiRole(event)

  setHeader(event, 'cache-control', 'private, no-store')
  const permitidas = new Set(categoriasParaRole(role))
  return {
    role,
    categorias: PG017_CATALOG.filter((c) => permitidas.has(c.id)).map((c) => ({
      id: c.id,
      nome: c.nome,
      ttlMs: c.ttlMs,
      indicadores: c.indicadores.map((i) => ({ id: i.id, nome: i.nome })),
    })),
  }
})
