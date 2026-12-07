import { describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

/**
 * Bug em produção: /admin/documentacao exibia "Não foi possível carregar o
 * guia" porque o $fetch ia SEM o header Authorization → server route
 * (requireAuth) devolvia 401. Garante que o Firebase ID token é enviado.
 */

vi.stubGlobal('definePageMeta', vi.fn())

const getIdTokenMock = vi.fn(async () => 'tok-firebase-123')
vi.stubGlobal(
  'useNuxtApp',
  () =>
    ({
      $firebaseAuth: { currentUser: { getIdToken: getIdTokenMock } },
    }) as never,
)

const fetchMock = vi.fn()
vi.stubGlobal('$fetch', fetchMock)

describe('/admin/documentacao — Authorization header', () => {
  it('envia Bearer token ao carregar o guia (401 sem isso em prod)', async () => {
    fetchMock.mockResolvedValueOnce({
      markdown: '---\ntitle: Guia Teste\n---\n\n## Seção\n\ncorpo',
    })
    const { default: Page } = await import('~~/app/pages/admin/documentacao.vue')
    const w = mount(Page as never)
    // escolhe um guia e dispara o load
    const select = w.find('select')
    expect(select.exists()).toBe(true)
    await (select.element as HTMLSelectElement).constructor // noop
    ;(select.element as HTMLSelectElement).value = (
      select.find('option[value]:not([value=""])').element as HTMLOptionElement
    ).value
    await select.trigger('change')
    await flushPromises()
    expect(fetchMock).toHaveBeenCalled()
    const opts = fetchMock.mock.calls[0][1] as { headers?: Record<string, string> }
    expect(opts.headers?.Authorization).toBe('Bearer tok-firebase-123')
    expect(getIdTokenMock).toHaveBeenCalled()
  })
})
