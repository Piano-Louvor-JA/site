import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

/**
 * G19 / RF-04 (Emenda 5): /admin/conteudo discrimina a causa da falha.
 * login 401 ≠ 403 ≠ 5xx ≠ bloqueio; 401 autenticado = "sessão expirada" com
 * aviso no form; erro de lista ≠ "Nenhuma coletânea encontrada".
 */
import AdminConteudoPage from '~/pages/admin/conteudo.vue'
import { sessionExpired } from '~/composables/usePianoApi'

const fetchMock = vi.fn()
vi.stubGlobal('$fetch', fetchMock)
vi.stubGlobal('definePageMeta', vi.fn())
vi.stubGlobal('useHead', vi.fn())

const store: Record<string, string> = {}
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => void (store[k] = v),
  removeItem: (k: string) => void delete store[k],
  clear: () => void Object.keys(store).forEach((k) => delete store[k]),
})

const mountPage = async () => {
  const wrapper = mount(AdminConteudoPage)
  await flushPromises()
  return wrapper
}

async function submitLogin(wrapper: Awaited<ReturnType<typeof mountPage>>) {
  await wrapper.find('input[type="email"]').setValue('a@b.c')
  await wrapper.find('input[type="password"]').setValue('x')
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

describe('Admin/Conteúdo — causa de falha explícita (G19)', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    sessionExpired.value = false
    for (const k of Object.keys(store)) delete store[k]
  })

  it.each([
    [{ status: 401 }, 'E-mail ou senha inválidos'],
    [{ status: 403 }, 'Sem permissão'],
    [{ status: 502 }, 'Servidor da API indisponível'],
    [new TypeError('Failed to fetch'), 'Conexão com a API bloqueada'],
  ])('login falho %o mostra a causa específica', async (err, text) => {
    fetchMock.mockRejectedValueOnce(err)
    const wrapper = await mountPage()
    await submitLogin(wrapper)
    expect(wrapper.find('.error').text()).toContain(text)
  })

  it('401 autenticado volta ao form COM aviso "sessão expirada"', async () => {
    store.piano_admin_token = 'tok-velho'
    fetchMock.mockRejectedValue({ status: 401 })
    const wrapper = await mountPage()
    expect(wrapper.find('.admin-content__login').exists()).toBe(true)
    expect(wrapper.text()).toContain('Sessão expirada')
  })

  it('erro ao listar coletâneas mostra estado de erro + retry, não "Nenhuma coletânea"', async () => {
    store.piano_admin_token = 'tok-1'
    fetchMock.mockRejectedValueOnce({ status: 500 })
    const wrapper = await mountPage()
    expect(wrapper.text()).not.toContain('Nenhuma coletânea encontrada')
    expect(wrapper.find('[data-testid="conteudo-list-error"]').exists()).toBe(true)
    fetchMock.mockResolvedValueOnce({ data: [], meta: { total: 0 } })
    await wrapper.find('[data-testid="conteudo-list-retry"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="conteudo-list-error"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Nenhuma coletânea encontrada')
  })
})
