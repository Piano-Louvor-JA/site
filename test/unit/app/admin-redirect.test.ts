import { describe, expect, it } from 'vitest'
import { safeAdminRedirect } from '~/utils/admin-redirect'

describe('safeAdminRedirect (SPEC v1.4 AC10 — open-redirect fail-closed)', () => {
  it('aceita caminho admin interno com query', () => {
    expect(safeAdminRedirect('/admin/documentacao?slug=faq')).toBe('/admin/documentacao?slug=faq')
  })

  it('aceita /admin puro', () => {
    expect(safeAdminRedirect('/admin')).toBe('/admin')
  })

  it('rejeita URL absoluta, protocol-relative e path externo', () => {
    expect(safeAdminRedirect('https://evil.com')).toBe('/admin')
    expect(safeAdminRedirect('//evil.com')).toBe('/admin')
    expect(safeAdminRedirect('/outra')).toBe('/admin')
  })

  it('rejeita não-string', () => {
    expect(safeAdminRedirect(null)).toBe('/admin')
    expect(safeAdminRedirect(undefined)).toBe('/admin')
    expect(safeAdminRedirect(123)).toBe('/admin')
  })

  it('rejeita string longa demais (>= 512 chars)', () => {
    expect(safeAdminRedirect(`/admin${'a'.repeat(600)}`)).toBe('/admin')
  })
})
