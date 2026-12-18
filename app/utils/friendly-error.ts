/**
 * Erro de $fetch → texto seguro para a tela.
 * Produção: devolve SEMPRE uma chave i18n (`errors.*`); nunca URL interna, status, stack
 * ou JSON da API. Devmode (`dev: true`): devolve a mensagem crua para diagnóstico.
 * A tela faz `t(friendlyError(e, { dev }))` só quando o retorno começa com `errors.`.
 */
const DOMAIN: Record<string, string> = {
  'publish-suspended': 'errors.publishSuspended',
  'already-decided': 'errors.alreadyDecided',
  'conflict-of-interest': 'errors.conflictOfInterest',
}

type Fetchish = {
  statusCode?: number
  status?: number
  response?: { status?: number }
  data?: { error?: unknown }
  message?: unknown
}

const statusOf = (e: Fetchish): number | undefined => e.statusCode ?? e.status ?? e.response?.status

const byStatus = (s: number): string => {
  if (s >= 500) return 'errors.server'
  if (s === 401) return 'errors.unauthorized'
  if (s === 403) return 'errors.forbidden'
  if (s === 404) return 'errors.notFound'
  if (s === 429) return 'errors.rateLimited'
  if (s >= 400) return 'errors.invalid'
  return 'errors.generic'
}

const NETWORK = /failed to fetch|networkerror|<no response>|load failed|network request failed/i

export function friendlyError(err: unknown, opts: { dev?: boolean } = {}): string {
  if (!err || typeof err !== 'object') return 'errors.generic'
  const e = err as Fetchish

  // Código de domínio explícito da API: só os conhecidos viram texto próprio.
  const code = e.data && typeof e.data.error === 'string' ? e.data.error : undefined
  if (code && DOMAIN[code]) return DOMAIN[code]

  // Devmode: erro cru ajuda a depurar. Produção nunca passa daqui.
  const raw = typeof e.message === 'string' ? e.message.trim() : ''
  if (opts.dev && raw) return raw

  const status = statusOf(e)
  if (status) return byStatus(status)
  if (NETWORK.test(raw)) return 'errors.network'
  return 'errors.generic'
}

/** Chave i18n (`errors.*`) ou texto cru de dev? */
export const isErrorKey = (s: string): boolean => /^errors\.[a-zA-Z]+$/.test(s)
