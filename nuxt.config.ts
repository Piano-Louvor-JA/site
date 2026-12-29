import { readFileSync } from 'node:fs'
import { stripDevNote } from './server/utils/strip-dev-note'

const siteVersion = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
  .version as string

export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devtools: { enabled: true },

  modules: ['@nuxtjs/i18n', 'nuxt-gtag', '@nuxt/content'],

  // Hostinger (glibc < 2.29) não carrega o binário nativo do better-sqlite3.
  // Node >=22.5 (engines do site: >=24.6) já traz node:sqlite — sem addon nativo.
  content: {
    experimental: { sqliteConnector: 'native' },
  },

  gtag: {
    id: process.env.GOOGLE_ANALYTICS_ID || '',
    loadingStrategy: 'async',
  },

  i18n: {
    locales: [
      { code: 'pt-BR', language: 'pt-BR', name: 'Portugues', file: 'pt-BR.json' },
      { code: 'en', language: 'en', name: 'English', file: 'en.json' },
      { code: 'es', language: 'es', name: 'Espanol', file: 'es.json' },
      { code: 'ru', language: 'ru', name: 'Русский', file: 'ru.json' },
      { code: 'uk', language: 'uk', name: 'Українська', file: 'uk.json' },
      { code: 'fr', language: 'fr', name: 'Français', file: 'fr.json' },
      { code: 'ja', language: 'ja', name: '日本語', file: 'ja.json' },
      { code: 'ko', language: 'ko', name: '한국어', file: 'ko.json' },
      { code: 'zh', language: 'zh-Hans', name: '简体中文', file: 'zh.json' },
      { code: 'tr', language: 'tr', name: 'Türkçe', file: 'tr.json' },
      {
        code: 'ar',
        language: 'ar',
        name: 'العربية',
        file: 'ar.json',
        dir: 'rtl',
      },
      { code: 'hi', language: 'hi', name: 'हिन्दी', file: 'hi.json', dir: 'ltr' },
      { code: 'it', language: 'it', name: 'Italiano', file: 'it.json' },
      { code: 'nl', language: 'nl', name: 'Nederlands', file: 'nl.json' },
      { code: 'pl', language: 'pl', name: 'Polski', file: 'pl.json' },
    ],
    defaultLocale: 'pt-BR',
    strategy: 'prefix_except_default',
    langDir: '../i18n',

    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'piano_lang',
      redirectOn: 'root',
      alwaysRedirect: false,
      fallbackLocale: 'pt-BR',
    },
  },

  ssr: true,

  css: ['@tabler/icons-webfont/dist/tabler-icons.min.css', '~/assets/css/main.scss'],

  routeRules: {
    // PG-014 F-02: security headers na camada Nitro — o site roda com SSR
    // dinâmico na Hostinger (hcdn → Passenger/Nitro; /admin responde
    // x-powered-by: Nuxt e set-cookie), então respostas dinâmicas precisam
    // dos headers aqui. Arquivos servidos direto pelo Apache (assets,
    // rotas pré-renderizadas) pegam os mesmos headers via public/.htaccess.
    // CSP idêntica à do .htaccess (fonte única: manter as duas sincronizadas
    // — travado por test/unit/security-headers.test.ts).
    '/**': {
      headers: {
        'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
        'X-Frame-Options': 'SAMEORIGIN',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
        'Content-Security-Policy':
          "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://*.google-analytics.com https://apis.google.com https://accounts.google.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://docs.google.com https://*.googleapis.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com wss://*.firebaseio.com https://api.pianolouvorja.com.br https://traducao2.vlibras.gov.br; frame-src 'self' https://accounts.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests",
      },
    },
    // Admin pages are client-only (Firebase Auth)
    '/admin/**': { ssr: true },
    // pt-BR é defaultLocale (sem prefixo). Evita 404 de URL antiga /pt-BR
    '/pt-BR': { redirect: '/' },
  },

  nitro: {
    prerender: {
      // Ignore admin routes — they're client-only (Firebase Auth)
      ignore: ['/admin', '/admin/**'],
      crawlLinks: false,
      routes: [
        // SPEC piano-site-telemetria-v2 RF-P1: SEO completo — TODAS as rotas
        // públicas x TODOS os locales (pt-BR default sem prefixo; en/es/ru/uk/fr
        // prefixados). Fonte única espelhada no sitemap.xml.ts; crawler não
        // depende mais de render client-side nas páginas localizadas.
        ...[
          '/',
          '/download',
          '/releases',
          '/docs',
          '/comunidade',
          '/contact',
          '/suporte',
          '/privacy',
          '/terms',
          '/institucional',
          '/institucional/press',
        ].flatMap((route) => [
          route,
          ...[
            '/en',
            '/es',
            '/ru',
            '/uk',
            '/fr',
            '/ja',
            '/ko',
            '/zh',
            '/tr',
            '/ar',
            '/hi',
            '/it',
            '/nl',
            '/pl',
          ].map((l) => `${l}${route === '/' ? '' : route}`),
        ]),
        '/conduta',
        '/midias',
        '/ranking',
        '/testers',
        '/200.html',
        '/404.html',
        // llms-full.txt e sitemap.xml viram arquivos estáticos em public/ via hook
        // nitro:build:before (rota Nitro no SSG vira diretório)
        // GitHub API — pré-renderizado como JSON estático (sem servidor Node em produção)
        // Pular durante testes (VITEST) para evitar rate limit da API do GitHub
        ...(!process.env.VITEST ? ['/api/github/contributors', '/api/github/releases'] : []),
        // Pacote de mídias (Drive) — JSON estático para o app desktop
        '/api/media-pack',
      ],
    },
  },

  vite: {
    server: {
      allowedHosts: true,
    },
  },

  app: {
    head: {
      link: [
        { rel: 'icon', href: '/brand/piano-icon.png', type: 'image/png', sizes: '512x512' },
        { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
      // Anti-FOUC: aplica data-theme antes da hidratação (default dark)
      script: [
        {
          innerHTML:
            "try{var t=localStorage.getItem('piano-theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='dark'}",
        },
      ],
    },
  },

  typescript: {
    strict: true,
  },

  // F2.5 — rotas de docs geradas do conteúdo (crawlLinks segue false; enumeramos nós)
  hooks: {
    // Strip dev note from content before parse (removes before HTML rendering)
    'content:file:beforeParse': (ctx) => {
      ctx.file.body = stripDevNote(ctx.file.body, { isDev: process.env.NODE_ENV !== 'production' })
    },
    'nitro:build:before': async (nitro) => {
      try {
        // ESM-safe imports (nuxt.config é ESM)
        const { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } =
          await import('node:fs')
        const { resolve } = await import('node:path')
        const base = resolve('./content/docs/pt-BR')
        const walk = (dir: string): Array<{ slug: string; lastmod: string | null }> => {
          const out: Array<{ slug: string; lastmod: string | null }> = []
          for (const entry of readdirSync(dir, { withFileTypes: true })) {
            if (entry.isDirectory()) out.push(...walk(resolve(dir, entry.name)))
            else if (entry.name.endsWith('.md')) {
              const file = resolve(dir, entry.name)
              const rel = file.slice(base.length + 1).replace(/\.md$/, '')
              const slug = rel.split('/').map(encodeURIComponent).join('/')
              const fm = readFileSync(file, 'utf8').match(/^reviewed_at:\s*(.+)$/m)
              let lastmod: string | null = null
              if (fm) {
                const d = new Date(`${fm[1]!.trim()}T12:00:00Z`)
                if (!Number.isNaN(d.getTime())) lastmod = d.toISOString()
              }
              if (!lastmod) {
                const d = new Date(statSync(file).mtime)
                lastmod = Number.isNaN(d.getTime()) ? null : d.toISOString()
              }
              out.push({ slug, lastmod })
            }
          }
          return out
        }
        const pages = walk(base)
        if (pages.length === 0) return
        // Onda 3: docs pt-BR sem prefixo + 11 locales explicitamente prerenderizadas.
        // Mantém rotas SSG 200 mesmo enquanto um locale cai no fallback pt-BR (SPEC AC2/AC4).
        const docLocales = [
          'en',
          'es',
          'ru',
          'uk',
          'fr',
          'ja',
          'ko',
          'zh',
          'tr',
          'ar',
          'hi',
          'it',
          'nl',
          'pl',
        ]
        const docRoutes = [
          ...pages.map((p) => `/docs/${p.slug}`),
          ...docLocales.flatMap((locale) => pages.map((p) => `/${locale}/docs/${p.slug}`)),
        ]
        nitro.options.prerender.routes.push(...docRoutes)
        // Índice p/ sitemap.xml ler lastmod (runtime Nitro roda fora do repo root às vezes)
        const idxPath = resolve('./content/docs-index.json')
        writeFileSync(idxPath, JSON.stringify(pages))
        // SSG: sitemap.xml + llms-full.txt como ARQUIVOS estáticos em public/
        // (rota Nitro vira diretório/ausente no preset static — public/ é copiado direto)
        const publicDir = resolve('./public')
        mkdirSync(publicDir, { recursive: true })
        const siteUrl = 'https://pianolouvorja.com.br'
        const siteRoutes = [
          ['/', 'weekly', '1.0'],
          ['/download', 'monthly', '0.9'],
          ['/releases', 'weekly', '0.8'],
          ['/docs', 'monthly', '0.7'],
          ['/contact', 'yearly', '0.6'],
          ['/suporte', 'monthly', '0.6'],
          ['/institucional', 'monthly', '0.6'],
          ['/institucional/press', 'monthly', '0.5'],
          ['/privacy', 'yearly', '0.3'],
          ['/terms', 'yearly', '0.3'],
        ] as const
        const locales = [
          '',
          '/en',
          '/es',
          '/ru',
          '/uk',
          '/fr',
          '/ja',
          '/ko',
          '/zh',
          '/tr',
          '/ar',
          '/hi',
          '/it',
          '/nl',
          '/pl',
        ]
        const baseUrls = siteRoutes.flatMap(([path, changefreq, priority]) =>
          locales.map((locale) => {
            const loc = `${siteUrl}${locale}${path === '/' ? (locale ? '' : '/') : path}`
            return `  <url>\n    <loc>${loc}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
          }),
        )
        const docUrls = pages.map(
          (p) =>
            `  <url>\n    <loc>${siteUrl}/docs/${p.slug}</loc>\n    <lastmod>${p.lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
        )
        writeFileSync(
          resolve(publicDir, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...baseUrls, ...docUrls].join('\n')}\n</urlset>`,
        )
        const llmsPages = pages
          .map((p) => {
            const file = resolve(base, `${decodeURIComponent(p.slug)}.md`)
            const raw = readFileSync(file, 'utf8')
            const title = raw.match(/^title:\s*(.+)$/m)?.[1]?.trim() ?? p.slug
            const reviewed = raw.match(/^reviewed_at:\s*(.+)$/m)?.[1]?.trim() ?? '—'
            const body = raw.replace(/^---[\s\S]*?---\n/, '')
            // Strip dev note in production (llms-full.txt is always production output)
            const strippedBody = stripDevNote(body, { isDev: false })
            return `\n---\n\n# ${title}\n\nSource: ${siteUrl}/docs/${p.slug}\n\nReviewed: ${reviewed}\n\n${strippedBody}\n`
          })
          .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        let manual = ''
        try {
          manual = readFileSync(resolve('./content/user-manual/manual-usuario.md'), 'utf8')
        } catch {
          /* manual ausente */
        }
        writeFileSync(
          resolve(publicDir, 'llms-full.txt'),
          `# PIANO LouvorJA — Documentação completa\n\n<${siteUrl}/docs>\n${llmsPages.join('\n')}${manual ? `\n---\n\n# Manual do usuário (integral)\n\n${manual}\n` : ''}`,
        )
      } catch {
        // content/docs ausente no primeiro build — nada a injetar
      }
    },
  },

  runtimeConfig: {
    // Server-only secrets
    firebaseServiceAccount: process.env.FIREBASE_SERVICE_ACCOUNT || '',

    // Geo telemetry salt (LGPD: IP hasheado, nunca em texto claro)
    geoSalt: process.env.GEO_SALT || '',

    // SMTP (Hostinger) — Newsletter manager
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: parseInt(process.env.SMTP_PORT || '465'),
    smtpSecure: process.env.SMTP_SECURE !== 'false',
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
    smtpFromName: process.env.SMTP_FROM_NAME || 'Piano LouvorJA',
    smtpFromEmail: process.env.SMTP_FROM_EMAIL || '',
    buttondownApiKey: process.env.BUTTONDOWN_API_KEY || '',
    llmApiKey: process.env.LLM_API_KEY || '',
    llmModel: process.env.LLM_MODEL || 'glm-4-flash',

    public: {
      siteVersion,
      pianoPartnerKeyStg: process.env.NUXT_PUBLIC_PIANO_PARTNER_KEY_STG || '',
      pianoPartnerKeyProd: process.env.NUXT_PUBLIC_PIANO_PARTNER_KEY_PROD || '',
      // Asaas payment link (created in Asaas dashboard — Pix/boleto/card)
      // Env var: NUXT_PUBLIC_ASAAS_DONATE_URL
      asaasDonateUrl: process.env.NUXT_PUBLIC_ASAAS_DONATE_URL || '',

      // Testers sheet (Google Forms → Sheets gviz CSV público)
      // Env var: NUXT_PUBLIC_TESTERS_SHEET_URL
      testersSheetUrl: process.env.NUXT_PUBLIC_TESTERS_SHEET_URL || '',

      // Downloads de mídias (Google Drive) — SPEC piano-site-drive-midias
      driveMediaUrl: process.env.NUXT_PUBLIC_DRIVE_MEDIA_URL || '',
      // API custom do PIANO (painel admin) — base por ambiente (SPEC piano-admin-direct-api)
      pianoApiBase: process.env.NUXT_PUBLIC_PIANO_API_BASE || 'https://api.pianolouvorja.com.br',

      web3formsKey: process.env.WEB3FORMS_ACCESS_KEY || '',

      // GA4
      googleAnalyticsId: process.env.GOOGLE_ANALYTICS_ID || '',

      // Firebase public config (client-side)
      firebaseApiKey: process.env.FIREBASE_API_KEY || '',
      firebaseAuthDomain: process.env.FIREBASE_AUTH_DOMAIN || '',
      firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
      firebaseStorageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
      firebaseMessagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
      firebaseAppId: process.env.FIREBASE_APP_ID || '',

      // Admin authorization (comma-separated emails)
      adminEmails: process.env.ADMIN_EMAILS || '',

      // Telemetria Glitchtip (client): vazio = desligada
      telemetriaDsn: process.env.NUXT_PUBLIC_TELEMETRIA_DSN || '',
    },
  },
})
