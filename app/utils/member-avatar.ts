/** Resolve caminhos de mídia da API sem aceitar URLs executáveis. */
export function memberAvatarUrl(value: string, apiBase: string): string {
  if (/^\/?custom\/\d+\/membros\/[^/]+\.(?:jpe?g|png|webp)$/i.test(value)) {
    return `${apiBase.replace(/\/$/, '')}/file/${value.replace(/^\//, '')}`
  }
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}
