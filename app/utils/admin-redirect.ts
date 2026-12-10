/**
 * Sanitizador de return-URL pós-login admin (SPEC v1.4 — RF5/D4).
 * Open-redirect fail-closed: só aceita caminho interno que começa com
 * `/admin`, sem `//` nem `://`; qualquer outra coisa → `/admin`.
 */
export function safeAdminRedirect(value: unknown): string {
  if (typeof value !== 'string' || value.length >= 512) return '/admin'
  if (!value.startsWith('/admin') || value.startsWith('//') || value.includes('://')) {
    return '/admin'
  }
  return value
}
