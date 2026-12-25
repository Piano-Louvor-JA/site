import { describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

/** SPEC F5 RF-3.1: /admin/conteudo expõe a aba Moderação sem quebrar o CRUD. */
vi.stubGlobal('definePageMeta', vi.fn())
vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal(
  '$fetch',
  vi.fn(async () => ({ data: [], meta: { total: 0 } })),
)
const store: Record<string, string> = {
  piano_admin_token: 't',
  piano_admin_user: '{"id_user":1,"email":"a@b.c","displayName":"A"}',
}
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store[k] ?? null,
  setItem: vi.fn(),
  removeItem: vi.fn(),
})
vi.mock('~/components/admin/ModerationStatePanel.vue', () => ({
  default: { name: 'ModerationStatePanel', template: '<div data-testid="panel-stub" />' },
}))

import Conteudo from '~/pages/admin/conteudo.vue'

describe('/admin/conteudo — aba Moderação', () => {
  it('troca para a aba Moderação e renderiza o painel; CRUD de coletâneas segue disponível', async () => {
    const w = mount(Conteudo)
    await flushPromises()
    expect(w.find('[data-testid="panel-stub"]').exists()).toBe(false)
    await w.find('[data-testid="conteudo-tab-moderation"]').trigger('click')
    expect(w.find('[data-testid="panel-stub"]').exists()).toBe(true)
    expect(w.text()).toContain('Coletâneas')
  })
})
