import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

/**
 * PG-014 F-02 — security headers do painel.
 * O hardening vive em public/.htaccess (SSG em hosting estático Hostinger:
 * Nitro não roda em produção, então o header tem que ser aplicado pelo
 * webserver). Estes specs travam o conteúdo mínimo exigido pelo finding.
 */
const htaccessPath = 'public/.htaccess'

describe('security headers (.htaccess) — PG-014 F-02', () => {
  const content = existsSync(htaccessPath) ? readFileSync(htaccessPath, 'utf8') : ''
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
    expect(content).toMatch(/Cross-Origin-Opener-Policy "same-origin"/)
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
  })

  it('headers dentro de <IfModule mod_headers.c>', () => {
    expect(content).toMatch(/<IfModule mod_headers\.c>/)
    expect(content.match(/Header always set/g)?.length ?? 0).toBeGreaterThanOrEqual(7)
  })
})
