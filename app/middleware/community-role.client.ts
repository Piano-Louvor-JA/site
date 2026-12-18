/**
 * SPEC F5 RF-0.5 / PLAN R1 — guard de rota por papel de comunidade (CONFORTO de UI;
 * a barreira real é o 403 da API em /moderation/* e /governance/*).
 *  - /minha-area/gm      → gm|admin ativo
 *  - /admin/governanca   → admin ativo
 * Sem papel (ou erro de leitura de /auth/me) ⇒ nega e volta para /minha-area.
 * Fail-closed: nunca concede por falha.
 */
import { useCommunityRoles } from '~/composables/useCommunityRoles'

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const roles = useCommunityRoles()
  await roles.ensure()

  const adminOnly = to.path.startsWith('/admin/governanca')
  const allowed = adminOnly ? roles.isAdmin.value : roles.isModerator.value
  if (allowed) return

  return navigateTo({ path: '/minha-area', query: { acesso: 'negado' } })
})
