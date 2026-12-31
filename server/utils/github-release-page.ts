import type { RawReleaseAsset } from '~/utils/downloads'

const APP_URL = 'https://github.com/Piano-Louvor-JA/app'
const TIMEOUT_MS = 8000

export interface AppRelease {
  tag_name: string
  assets: RawReleaseAsset[]
}

/** Extrai os assets da release do HTML público de `releases/expanded_assets/<tag>`. */
export function parseReleaseAssets(html: string, tag: string): RawReleaseAsset[] {
  const prefix = `/Piano-Louvor-JA/app/releases/download/${tag}/`
  const names = [...html.matchAll(/href="([^"]+)"/g)]
    .map((m) => m[1]!)
    .filter((href) => href.startsWith(prefix))
    .map((href) => href.slice(prefix.length))
  // O HTML não traz o tamanho em bytes; a página de download não o exibe.
  return [...new Set(names)].map((name) => ({
    name: decodeURIComponent(name),
    browser_download_url: `${APP_URL}/releases/download/${tag}/${name}`,
    size: 0,
  }))
}

/**
 * Última release do app pelas páginas públicas do GitHub, sem usar a API REST
 * (que limita as chamadas anônimas por IP). Usada quando a API falha.
 */
export async function fetchLatestAppReleaseFromPage(): Promise<AppRelease> {
  const latest = await fetch(`${APP_URL}/releases/latest`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  const tag = latest.url.match(/\/releases\/tag\/([^/?#]+)$/)?.[1]
  if (!latest.ok || !tag) throw new Error(`releases/latest: HTTP ${latest.status}`)

  const page = await fetch(`${APP_URL}/releases/expanded_assets/${tag}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!page.ok) throw new Error(`expanded_assets: HTTP ${page.status}`)
  const assets = parseReleaseAssets(await page.text(), tag)
  if (assets.length === 0) throw new Error('expanded_assets: nenhum asset encontrado')

  return { tag_name: decodeURIComponent(tag), assets }
}
