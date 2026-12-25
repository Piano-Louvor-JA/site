/**
 * Relata o erro CRU à telemetria (Glitchtip/Sentry) quando a tela mostra o texto amigável.
 * O erro técnico (URL, status, mensagem) é ótimo para diagnóstico: não se perde, só não
 * vai para o usuário. Sem DSN → no-op. Nunca quebra a tela. Nunca anexa token/headers/body.
 */
type Fetchish = { statusCode?: number; status?: number; response?: { status?: number } }

export async function reportRawError(
  err: unknown,
  opts: { where: string; dsn: string },
): Promise<void> {
  if (!opts.dsn) return
  try {
    const e = err as Fetchish
    const status = e?.statusCode ?? e?.status ?? e?.response?.status
    // Só a mensagem/stack do erro: `options`, `request` e `response` (token, corpo) ficam de fora.
    const original =
      err instanceof Error ? err : new Error(typeof err === 'string' ? err : safeStringify(err))
    const { captureException } = await import('@sentry/browser')
    captureException(original, {
      tags: { where: opts.where, ...(status ? { status: String(status) } : {}) },
    })
  } catch {
    /* telemetria nunca quebra a tela */
  }
}

function safeStringify(v: unknown): string {
  try {
    return JSON.stringify(v)
  } catch {
    return String(v)
  }
}
