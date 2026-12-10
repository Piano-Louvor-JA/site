/**
 * Whitelist dos guias de documentação (SPEC v1.4 — RF6/D6).
 * Mesmos slugs/títulos/ordem do content/docs/pt-BR (14 guias — árvore install/*).
 * A query `slug` é input do usuário: o auto-select só dispara para slugs
 * conhecidos (não transforma a query em gatilho de requests arbitrários).
 */
export interface DocsGuide {
  slug: string
  title: string
}

export const DOCS_GUIDES: DocsGuide[] = [
  { slug: 'manual', title: 'Manual do PIANO' },
  { slug: 'getting-started', title: 'Primeiros passos' },
  { slug: 'faq', title: 'Perguntas frequentes' },
  { slug: 'shortcuts', title: 'Atalhos' },
  { slug: 'troubleshooting', title: 'Problemas comuns' },
  { slug: 'palco-multi-device', title: 'Palco multi-tela' },
  { slug: 'install/windows', title: 'Instalar no Windows' },
  { slug: 'install/linux', title: 'Instalar no Linux' },
  { slug: 'install/macos', title: 'Instalar no macOS' },
  { slug: 'install/android-apk', title: 'Instalar no Android (APK)' },
  { slug: 'install/web-pwa', title: 'Instalar (Web/PWA)' },
  { slug: 'install/tv-android', title: 'Instalar na TV (Android)' },
  { slug: 'install/tv-lg-webos', title: 'Instalar na TV (LG webOS)' },
  { slug: 'install/tv-samsung-tizen', title: 'Instalar na TV (Samsung Tizen)' },
]

export function isKnownGuideSlug(slug: unknown): boolean {
  return typeof slug === 'string' && DOCS_GUIDES.some((g) => g.slug === slug)
}

/**
 * Lê `query.slug` (objeto tipo route.query) e devolve o slug se conhecido,
 * senão null. Slug desconhecido/ausente → nenhum fetch (fail-closed).
 */
export function resolveAutoSelectSlug(query: unknown): string | null {
  const slug = (query as Record<string, unknown> | undefined | null)?.slug
  return isKnownGuideSlug(slug) ? (slug as string) : null
}
