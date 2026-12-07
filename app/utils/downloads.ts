export interface AssetInfo {
  url: string
  name: string
  size: number
}

export interface CategoryResult {
  repo: string
  tag: string | null
  assets: Record<string, AssetInfo>
}

export interface AllDownloadsResponse {
  desktop: CategoryResult
  tv: CategoryResult
  mobile: CategoryResult
}

interface AssetMatcher {
  platform: string
  test: (name: string) => boolean
}

export interface RepoConfig {
  name: string
  category: keyof AllDownloadsResponse
  assetMatchers: AssetMatcher[]
  /**
   * Repo publishes one release per platform (per-platform tags like
   * `webos-v0.1.16`, `tizen-v1.0.4`, `androidtv-v0.2.5`). When true, the
   * server aggregates the most recent asset of each platform across recent
   * releases instead of reading only the latest single release.
   */
  aggregatePlatforms?: boolean
}

export const REPO_CONFIGS: RepoConfig[] = [
  {
    name: 'app',
    category: 'desktop',
    assetMatchers: [
      {
        platform: 'linux-arm64',
        test: (n) => /arm64\.appimage$/i.test(n),
      },
      {
        platform: 'linux-x64',
        test: (n) => /\.appimage$/i.test(n) && !/arm64/i.test(n),
      },
      {
        platform: 'windows',
        test: (n) => /\.exe$/i.test(n) && !/\.yml$/i.test(n) && !/\.blockmap$/i.test(n),
      },
      {
        platform: 'macos-arm64',
        test: (n) => /arm64\.dmg$/i.test(n),
      },
      {
        // dmg sem sufixo de arch = build legado único (Intel-era) → x64
        platform: 'macos-x64',
        test: (n) => /\.dmg$/i.test(n) && !/arm64/i.test(n),
      },
    ],
  },
  {
    name: 'palco-receiver',
    category: 'tv',
    assetMatchers: [
      { platform: 'androidtv', test: (n) => /AndroidTV.*\.apk$/i.test(n) },
      { platform: 'webos', test: (n) => /\.ipk$/i.test(n) },
      { platform: 'tizen', test: (n) => /\.wgt$|\.tpk$/i.test(n) },
    ],
    aggregatePlatforms: true,
  },
  {
    name: 'apk',
    category: 'mobile',
    assetMatchers: [
      // RF-04: somente o APK universal é oferecido; per-ABIs não casam.
      // Sem -universal na release, card fica "Em breve" (sem card quebrado).
      { platform: 'android', test: (n) => /^louvorja-piano-.*-universal\.apk$/i.test(n) },
      { platform: 'ios', test: (n) => /ios-unsigned\.ipa$/i.test(n) },
    ],
  },
]

export const ALT_INSTALL_MATCHERS: AssetMatcher[] = [
  /**
   * Matchers dos assets ALTERNATIVOS de instalacao da latest release do app
   * (consumidos client-side pela pagina /download — nao fazem parte de
   * REPO_CONFIGS/all-downloads). Especificacao: SPEC-download-alternativos-v1.0.0.
   */
  { platform: 'deb-x64', test: (n) => /amd64\.deb$/i.test(n) },
  { platform: 'deb-arm64', test: (n) => /arm64\.deb$/i.test(n) },
  { platform: 'rpm-x64', test: (n) => /x86_64\.rpm$/i.test(n) },
  { platform: 'rpm-arm64', test: (n) => /aarch64\.rpm$/i.test(n) },
  { platform: 'pacman-x64', test: (n) => /x64\.pacman$/i.test(n) },
  { platform: 'pacman-arm64', test: (n) => /aarch64\.pacman$/i.test(n) },
  { platform: 'targz-x64', test: (n) => /x64\.tar\.gz$/i.test(n) },
  { platform: 'targz-arm64', test: (n) => /arm64\.tar\.gz$/i.test(n) },
  { platform: 'snap', test: (n) => /\.snap$/i.test(n) },
  { platform: 'flatpak', test: (n) => /\.flatpak$/i.test(n) },
  { platform: 'win-portable', test: (n) => /portable.*\.exe$/i.test(n) },
  { platform: 'win-appx', test: (n) => /\.appx$/i.test(n) },
  { platform: 'mac-zip', test: (n) => /\.zip$/i.test(n) },
]

export interface RawReleaseAsset {
  name: string
  browser_download_url: string
  size: number
}

export function matchAssets(
  assets: RawReleaseAsset[],
  matchers: AssetMatcher[],
): Record<string, AssetInfo> {
  const result: Record<string, AssetInfo> = {}
  for (const asset of assets) {
    for (const matcher of matchers) {
      if (matcher.test(asset.name)) {
        result[matcher.platform] = {
          url: asset.browser_download_url,
          name: asset.name,
          size: asset.size,
        }
      }
    }
  }
  return result
}

export function makeEmptyCategory(repo: string): CategoryResult {
  return { repo, tag: null, assets: {} }
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  const value = bytes / 1024 ** i
  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}
