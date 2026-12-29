import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

/**
 * SPEC F5 RF-3.1..3.6 / AC-7 / AC-8 — Ativar/Desativar no /admin/conteudo.
 * `visibility` (do autor) ≠ `moderation_state` (da moderação): ambos exibidos.
 * Motivo ≥10, lote ≤50, controles desabilitados sem papel admin, erro da API
 * nunca vira sucesso, estado reflete após 200, auditoria visível + CSV.
 */
const api = vi.hoisted(() => ({
  setModerationState: vi.fn(),
  getAudit: vi.fn(),
  exportAuditCsv: vi.fn(),
}))
const pianoApi = vi.hoisted(() => ({
  listAdminCollections: vi.fn(),
  listAdminMusics: vi.fn(),
}))
const roles = vi.hoisted(() => ({ admin: true, onForbidden: vi.fn(async () => undefined) }))

vi.mock('~/composables/useModerationApi', async (orig) => ({
  ...(await orig<typeof import('~/composables/useModerationApi')>()),
  useModerationApi: () => api,
}))
vi.mock('~/composables/usePianoApi', () => ({
  usePianoApi: () => ({ ...pianoApi, isAuthenticated: { value: true } }),
}))
vi.mock('~/composables/useCommunityRoles', () => ({
  useCommunityRoles: () => ({
    isAdmin: {
      get value() {
        return roles.admin
      },
    },
    ensure: vi.fn(async () => undefined),
    onForbidden: roles.onForbidden,
  }),
}))

// stub global de useI18n (test/setup.ts) ignora interpolação: usar vue-i18n real
// com o JSON pt-BR para provar o texto final com {reason}/{n}.
import { createI18n } from 'vue-i18n'
import ptJson from '../../../i18n/pt-BR.json'
const realI18n = createI18n({ legacy: false, locale: 'pt', messages: { pt: ptJson } })
vi.stubGlobal('useI18n', () => realI18n.global)

import ModerationStatePanel from '~/components/admin/ModerationStatePanel.vue'

const colls = [
  { id: 1, name: 'Hinos A', visibility: 'public', moderation_state: 'ativo', authorName: 'Ana' },
  {
    id: 2,
    name: 'Hinos B',
    visibility: 'private',
    moderation_state: 'desativado',
    moderation_reason: 'Violou o item 2.improprio',
    authorName: 'Beto',
  },
]

const mountPanel = async () => {
  const { createI18n } = await import('vue-i18n')
  const pt = (await import('../../../i18n/pt-BR.json')).default
  const i18n = createI18n({ legacy: false, locale: 'pt', messages: { pt } })
  const w = mount(ModerationStatePanel, { global: { plugins: [i18n] } })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  roles.admin = true
  pianoApi.listAdminCollections.mockResolvedValue(colls)
  pianoApi.listAdminMusics.mockResolvedValue([])
  api.getAudit.mockResolvedValue([])
})

describe('ModerationStatePanel — distinção visibilidade × moderação (RF-3.1)', () => {
  it('mostra visibilidade do autor E estado da moderação em colunas distintas', async () => {
    const w = await mountPanel()
    const row2 = w.find('[data-testid="mod-row-collection-2"]')
    expect(row2.find('[data-testid="vis-badge"]').text()).toMatch(/Privada/)
    expect(row2.find('[data-testid="mod-badge"]').text()).toMatch(/Desativad/i)
    expect(row2.text()).toContain('Violou o item 2.improprio')
    const row1 = w.find('[data-testid="mod-row-collection-1"]')
    expect(row1.find('[data-testid="mod-badge"]').text()).toMatch(/Ativ/i)
  })
})

describe('ModerationStatePanel — desativar (AC-7)', () => {
  it('motivo < 10 chars: botão confirmar desabilitado e API não é chamada', async () => {
    const w = await mountPanel()
    await w.find('[data-testid="mod-check-collection-1"]').setValue(true)
    await w.find('[data-testid="mod-open-disable"]').trigger('click')
    await w.find('[data-testid="mod-reason"]').setValue('curto')
    expect((w.find('[data-testid="mod-confirm"]').element as HTMLButtonElement).disabled).toBe(true)
    await w.find('[data-testid="mod-confirm"]').trigger('click')
    expect(api.setModerationState).not.toHaveBeenCalled()
  })

  it('propaga items+state+reason e a linha reflete "desativado" após 200', async () => {
    api.setModerationState.mockResolvedValueOnce({ ok: true, updated: 1 })
    const w = await mountPanel()
    await w.find('[data-testid="mod-check-collection-1"]').setValue(true)
    await w.find('[data-testid="mod-open-disable"]').trigger('click')
    await w.find('[data-testid="mod-reason"]').setValue('Motivo com mais de dez caracteres')
    await w.find('[data-testid="mod-confirm"]').trigger('click')
    await flushPromises()
    expect(api.setModerationState).toHaveBeenCalledWith({
      items: [{ type: 'collection', id: 1 }],
      state: 'desativado',
      reason: 'Motivo com mais de dez caracteres',
    })
    expect(w.find('[data-testid="mod-row-collection-1"] [data-testid="mod-badge"]').text()).toMatch(
      /Desativad/i,
    )
    expect(w.find('[data-testid="mod-feedback"]').attributes('data-ok')).toBe('true')
  })

  it('erro 500 da API NUNCA vira sucesso: estado não muda e erro é exibido', async () => {
    api.setModerationState.mockRejectedValueOnce(
      Object.assign(new Error('x'), { status: 500, code: 'request-failed' }),
    )
    const w = await mountPanel()
    await w.find('[data-testid="mod-check-collection-1"]').setValue(true)
    await w.find('[data-testid="mod-open-disable"]').trigger('click')
    await w.find('[data-testid="mod-reason"]').setValue('Motivo com mais de dez caracteres')
    await w.find('[data-testid="mod-confirm"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="mod-row-collection-1"] [data-testid="mod-badge"]').text()).toMatch(
      /Ativ/i,
    )
    expect(w.find('[data-testid="mod-feedback"]').attributes('data-ok')).toBe('false')
  })

  it('403 da API revalida papéis (onForbidden) e mostra erro', async () => {
    api.setModerationState.mockRejectedValueOnce(
      Object.assign(new Error('x'), { status: 403, code: 'Sem permissão' }),
    )
    const w = await mountPanel()
    await w.find('[data-testid="mod-check-collection-1"]').setValue(true)
    await w.find('[data-testid="mod-open-disable"]').trigger('click')
    await w.find('[data-testid="mod-reason"]').setValue('Motivo com mais de dez caracteres')
    await w.find('[data-testid="mod-confirm"]').trigger('click')
    await flushPromises()
    expect(roles.onForbidden).toHaveBeenCalled()
    expect(w.find('[data-testid="mod-feedback"]').attributes('data-ok')).toBe('false')
  })
})

describe('ModerationStatePanel — reativar e lote', () => {
  it('reativar restaura "ativo" e envia state=ativo', async () => {
    api.setModerationState.mockResolvedValueOnce({ ok: true, updated: 1 })
    const w = await mountPanel()
    await w.find('[data-testid="mod-check-collection-2"]').setValue(true)
    await w.find('[data-testid="mod-open-enable"]').trigger('click')
    await w.find('[data-testid="mod-reason"]').setValue('Reativado após revisão do caso')
    await w.find('[data-testid="mod-confirm"]').trigger('click')
    await flushPromises()
    expect(api.setModerationState).toHaveBeenCalledWith(expect.objectContaining({ state: 'ativo' }))
    expect(w.find('[data-testid="mod-row-collection-2"] [data-testid="mod-badge"]').text()).toMatch(
      /Ativ/i,
    )
  })

  it('lote > 50 selecionados: confirmar bloqueado (RF-3.5)', async () => {
    pianoApi.listAdminCollections.mockResolvedValue(
      Array.from({ length: 51 }, (_, i) => ({
        id: i + 1,
        name: `C${i + 1}`,
        visibility: 'public',
        moderation_state: 'ativo',
      })),
    )
    const w = await mountPanel()
    await w.find('[data-testid="mod-select-all"]').setValue(true)
    await w.find('[data-testid="mod-open-disable"]').trigger('click')
    await w.find('[data-testid="mod-reason"]').setValue('Motivo com mais de dez caracteres')
    expect((w.find('[data-testid="mod-confirm"]').element as HTMLButtonElement).disabled).toBe(true)
    expect(w.find('[data-testid="mod-batch-warning"]').exists()).toBe(true)
  })
})

describe('ModerationStatePanel — sem papel admin (AC-8)', () => {
  it('controles desabilitados e aviso exibido quando não é admin', async () => {
    roles.admin = false
    const w = await mountPanel()
    expect((w.find('[data-testid="mod-open-disable"]').element as HTMLButtonElement).disabled).toBe(
      true,
    )
    expect(
      (w.find('[data-testid="mod-check-collection-1"]').element as HTMLInputElement).disabled,
    ).toBe(true)
    expect(w.find('[data-testid="mod-admin-only"]').exists()).toBe(true)
  })
})

describe('ModerationStatePanel — auditoria (RF-3.6)', () => {
  it('shows audit failures and safe messages for unknown errors', async () => {
    api.getAudit.mockRejectedValueOnce(new Error('offline'))
    const w = await mountPanel()
    expect(w.find('[data-testid="mod-feedback"]').attributes('data-ok')).toBe('false')
    api.exportAuditCsv.mockRejectedValueOnce({ code: 'unrecognized' })
    await w.find('[data-testid="mod-audit-csv"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="mod-feedback"]').text()).not.toContain('unrecognized')
  })

  it('loads music independently and handles missing optional metadata', async () => {
    pianoApi.listAdminCollections.mockResolvedValueOnce([{ id: 1, name: 'Collection' }])
    pianoApi.listAdminMusics.mockResolvedValueOnce([
      {
        id: 3,
        name: 'Active music',
        moderation_state: 'ativo',
        collectionVisibility: 'public',
        moderation_reason: 'reviewed',
        ownerName: 'Ana',
      },
      { id: 4, name: 'Disabled music', moderation_state: 'desativado' },
    ])
    const w = await mountPanel()
    expect(w.find('[data-testid="mod-row-collection-1"]').text()).toContain('—')
    await w.findAll('nav button')[1].trigger('click')
    await flushPromises()
    expect(pianoApi.listAdminMusics).toHaveBeenCalledTimes(1)
    expect(w.find('[data-testid="mod-row-music-3"]').text()).toContain('Ana')
    expect(w.find('[data-testid="mod-row-music-4"]').text()).toContain('—')
    await w.findAll('nav button')[0].trigger('click')
    await flushPromises()
    expect(pianoApi.listAdminCollections).toHaveBeenCalledTimes(2)
  })

  it('reports list failures and supports clearing individual and all selections', async () => {
    pianoApi.listAdminMusics.mockRejectedValueOnce(new Error('offline'))
    const w = await mountPanel()
    await w.find('[data-testid="mod-check-collection-1"]').setValue(true)
    await w.find('[data-testid="mod-check-collection-1"]').setValue(false)
    await w.find('[data-testid="mod-select-all"]').setValue(true)
    await w.find('[data-testid="mod-select-all"]').setValue(false)
    expect((w.find('[data-testid="mod-open-disable"]').element as HTMLButtonElement).disabled).toBe(
      true,
    )
    const vm = w.vm as unknown as {
      openDialog: (kind: string) => void
      confirm: () => Promise<void>
    }
    vm.openDialog('disable')
    await vm.confirm()
    expect(api.setModerationState).not.toHaveBeenCalled()
    await w.findAll('nav button')[1].trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="mod-feedback"]').attributes('data-ok')).toBe('false')
  })

  it('cancels a dialog by Escape and by the cancel control', async () => {
    const w = await mountPanel()
    await w.find('[data-testid="mod-check-collection-1"]').setValue(true)
    await w.find('[data-testid="mod-open-disable"]').trigger('click')
    await w.find('[role="dialog"]').trigger('keydown', { key: 'Escape' })
    expect(w.find('[role="dialog"]').exists()).toBe(false)
    await w.find('[data-testid="mod-open-disable"]').trigger('click')
    await w.findAll('[role="dialog"] button')[1].trigger('click')
    expect(w.find('[role="dialog"]').exists()).toBe(false)
  })
  it('lista auditoria e exporta CSV', async () => {
    api.getAudit.mockResolvedValue([
      {
        id: 9,
        created_at: '2026-12-17T10:00:00Z',
        actor: 'user:1',
        action: 'content.moderation_state',
        target: 'collection:1',
        before_json: '{"state":"ativo"}',
        after_json: '{"state":"desativado","reason":"x"}',
      },
    ])
    api.exportAuditCsv.mockResolvedValue('id,created_at\n9,2026')
    const createUrl = vi.fn(() => 'blob:x')
    URL.createObjectURL = createUrl as unknown as typeof URL.createObjectURL
    URL.revokeObjectURL = vi.fn()
    const w = await mountPanel()
    expect(w.find('[data-testid="mod-audit-row-9"]').text()).toContain('content.moderation_state')
    await w.find('[data-testid="mod-audit-csv"]').trigger('click')
    await flushPromises()
    expect(api.exportAuditCsv).toHaveBeenCalled()
    expect(createUrl).toHaveBeenCalled()
  })

  it('falha ao exportar CSV mostra erro (não sucesso)', async () => {
    api.exportAuditCsv.mockRejectedValueOnce(
      Object.assign(new Error('x'), { status: 500, code: 'request-failed' }),
    )
    const w = await mountPanel()
    await w.find('[data-testid="mod-audit-csv"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="mod-feedback"]').attributes('data-ok')).toBe('false')
  })
})
