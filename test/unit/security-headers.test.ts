import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

/**
 * PG-014 F-02 — security headers do painel.
 * Duas camadas: public/.htaccess (arquivos servidos pelo Apache no
 * hosting Hostinger) e routeRules '/**' em nuxt.config.ts (respostas
 * dinâmicas do Nitro — o origin roda SSR/Passenger atrás do hcdn).
 * Estes specs travam o conteúdo mínimo exigido pelo finding.
 */
const htaccessPath = 'public/.htaccess'
const htaccessContent = existsSync(htaccessPath) ? readFileSync(htaccessPath, 'utf8') : ''

describe('security headers (.htaccess) — PG-014 F-02', () => {
  const content = htaccessContent
  const csp = content.match(/Content-Security-Policy "([^"]+)"/)?.[1] ?? ''

  it('arquivo public/.htaccess existe', () => {
    expect(existsSync(htaccessPath), 'public/.htaccess deve existir no build estático').toBe(true)
  })

  it('HSTS: max-age 1 ano com includeSubDomains', () => {
    expect(content).toMatch(/Strict-Transport-Security "max-age=31536000; includeSubDomains"/)
  })

  it('X-Frame-Options: SAMEORIGIN (clickjacking no /admin)', () => {
    expect(content).toMatch(/X-Frame-Options "SAMEORIGIN"/)
  })

  it('X-Content-Type-Options: nosniff', () => {
    expect(content).toMatch(/X-Content-Type-Options "nosniff"/)
  })

  it('Referrer-Policy: strict-origin-when-cross-origin', () => {
    expect(content).toMatch(/Referrer-Policy "strict-origin-when-cross-origin"/)
  })

  it('COOP + CORP presentes (finding F-02 lista ambos)', () => {
    // same-origin-allow-popups: preserva window.opener para o popup do
    // signInWithPopup (Google OAuth em /login) mantendo isolamento de iframes.
    expect(content).toMatch(/Cross-Origin-Opener-Policy "same-origin-allow-popups"/)
    expect(content).toMatch(/Cross-Origin-Resource-Policy "same-origin"/)
  })

  it('CSP: diretrizes de fechamento obrigatórias', () => {
    expect(content).toMatch(/object-src 'none'/)
    expect(content).toMatch(/base-uri 'self'/)
    expect(content).toMatch(/frame-ancestors 'self'/)
    expect(content).toMatch(/upgrade-insecure-requests/)
  })

  it('CSP: domínios Firebase Auth permitidos (connect)', () => {
    // Firebase JS SDK: identitytoolkit/securetoken/firebaseinstallations
    // (https://*.googleapis.com) + RTDB realtime (wss://*.firebaseio.com)
    expect(csp).toMatch(/connect-src [^;]*https:\/\/\*\.googleapis\.com/)
    expect(csp).toMatch(/connect-src [^;]*wss:\/\/\*\.firebaseio\.com/)
  })

  it('CSP: sem scheme http: permissivo nem * em script-src/connect-src', () => {
    for (const directive of ['script-src', 'connect-src']) {
      const value = csp.match(new RegExp(`${directive} ([^;]+)`))?.[1] ?? ''
      expect(value, `${directive} não pode conter scheme http: ou *`).not.toMatch(
        /(^|\s)(http:|\*)(\s|$)/,
      )
    }
  })

  it('CSP: GA/gtag permitido (script + connect)', () => {
    expect(csp).toMatch(/script-src [^;]*https:\/\/www\.googletagmanager\.com/)
    expect(csp).toMatch(/script-src [^;]*https:\/\/\*\.google-analytics\.com/)
    // Google Tag Platform guidance: endpoint regional/fallback do GA4
    expect(csp).toMatch(/connect-src [^;]*https:\/\/\*\.analytics\.google\.com/)
  })

  it('CSP: VLibras permitido (connect) — feature de tradução faz fetch client-side', () => {
    expect(csp).toMatch(/connect-src [^;]*https:\/\/traducao2\.vlibras\.gov\.br/)
  })

  it('headers dentro de <IfModule mod_headers.c>', () => {
    expect(content).toMatch(/<IfModule mod_headers\.c>/)
    expect(content.match(/Header always set/g)?.length ?? 0).toBeGreaterThanOrEqual(7)
  })
})

describe('security headers (Nitro routeRules) — PG-014 F-02', () => {
  // O HTML/SSR sai do Nitro na Hostinger (hcdn → Passenger/Nitro):
  // respostas dinâmicas precisam dos headers em nuxt.config.ts.
  const nuxtConfig = existsSync('nuxt.config.ts') ? readFileSync('nuxt.config.ts', 'utf8') : ''

  it("routeRules '/**' define headers de segurança globais", () => {
    expect(nuxtConfig).toMatch(/'\/\*\*':\s*\{\s*headers:\s*\{/)
    for (const header of [
      'Strict-Transport-Security',
      'X-Frame-Options',
      'X-Content-Type-Options',
      'Referrer-Policy',
      'Cross-Origin-Opener-Policy',
      'Cross-Origin-Resource-Policy',
      'Permissions-Policy',
      'Content-Security-Policy',
    ]) {
      expect(nuxtConfig, `${header} deve estar em routeRules headers`).toContain(`'${header}':`)
    }
  })

  it('CSP idêntica nas duas camadas (Nitro e .htaccess)', () => {
    const nitroCsp = nuxtConfig.match(/'Content-Security-Policy':\s*"(.+)",?$/m)?.[1] ?? ''
    const htaccessCsp = htaccessContent.match(/Content-Security-Policy "([^"]+)"/)?.[1] ?? ''
    expect(nitroCsp, 'CSP deve estar definida em nuxt.config.ts').not.toBe('')
    expect(nitroCsp).toBe(htaccessCsp)
  })
})

describe('CSP connect-src — inventário de origens fetch client-side (G18 Emenda 5)', () => {
  // Toda origem consumida por fetch/XHR/beacon client-side DEVE estar na
  // allowlist da CSP nas DUAS camadas — origem esquecida = tela "vazia"
  // silenciosa mascarada por empty-state (incidente P0 16/12, gviz).
  const htaccessCsp = htaccessContent.match(/Content-Security-Policy "([^"]+)"/)?.[1] ?? ''
  const nuxtConfig = existsSync('nuxt.config.ts') ? readFileSync('nuxt.config.ts', 'utf8') : ''
  const nitroCsp = nuxtConfig.match(/'Content-Security-Policy':\s*"(.+)",?$/m)?.[1] ?? ''

  const origins = [
    'https://docs.google.com', // gviz CSV da sheet de testers (useTesters)
    'https://api.pianolouvorja.com.br', // API custom (usePianoApi, useRoster)
    'https://*.googleapis.com', // Firebase Auth (identitytoolkit/securetoken)
    'wss://*.firebaseio.com', // Firebase RTDB
    'https://www.google-analytics.com', // GA4 gtag
    'https://*.analytics.google.com', // GA4 endpoint regional
    'https://traducao2.vlibras.gov.br', // VLibras tradução
  ]

  for (const layer of [
    { name: '.htaccess', csp: htaccessCsp },
    { name: 'nuxt.config routeRules', csp: nitroCsp },
  ]) {
    it(`connect-src inclui TODO o inventário de origens client-side (${layer.name})`, () => {
      expect(layer.csp, 'CSP deve existir na camada').not.toBe('')
      for (const origin of origins) {
        const escaped = origin.replace(/\./g, '\\.').replace(/\*/g, '\\*')
        expect(
          layer.csp.match(new RegExp(`connect-src [^;]*${escaped}`)),
          `connect-src deve permitir ${origin} em ${layer.name}`,
        ).not.toBeNull()
      }
    })
  }

  it('CSP: gviz (docs.google.com) permitido em connect-src nas DUAS camadas (RF-01 G18)', () => {
    expect(htaccessCsp).toMatch(/connect-src [^;]*https:\/\/docs\.google\.com/)
    expect(nitroCsp).toMatch(/connect-src [^;]*https:\/\/docs\.google\.com/)
  })
})
