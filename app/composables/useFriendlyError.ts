import { friendlyError, isErrorKey } from '~/utils/friendly-error'
import { reportRawError } from '~/utils/report-raw-error'

/**
 * `friendly(e, fallbackKey?)` → texto seguro para a tela.
 *  - Devmode: a mensagem CRUA (URL, status…), direto na tela — diagnóstico sem rodeio.
 *  - Produção: texto amigável traduzido; o erro CRU vai inteiro para a telemetria
 *    (Glitchtip), com a origem, para os relatórios continuarem entregando o problema.
 */
export function useFriendlyError(where = 'site') {
  const { t } = useI18n()
  const dev = import.meta.dev
  const dsn = (useRuntimeConfig().public.telemetriaDsn as string) ?? ''
  return (e: unknown, fallbackKey?: string): string => {
    if (!dev) void reportRawError(e, { where, dsn })
    const m = friendlyError(e, { dev })
    if (!isErrorKey(m)) return m // só em devmode: texto cru
    return t(m === 'errors.generic' && fallbackKey ? fallbackKey : m)
  }
}
