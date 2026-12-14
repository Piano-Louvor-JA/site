import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import InstitutionsPage from '~/pages/admin/instituicoes.vue'

const listInstitutionsMock = vi.fn()
const listTypesMock = vi.fn()
const getTreeMock = vi.fn()
const createInstitutionMock = vi.fn()

vi.mock('~/composables/useInstitutionsApi', () => ({
  useInstitutionsApi: () => ({
    listInstitutions: listInstitutionsMock,
    listTypes: listTypesMock,
    getTree: getTreeMock,
    createInstitution: createInstitutionMock,
  }),
}))

vi.stubGlobal('definePageMeta', vi.fn())
vi.stubGlobal('useAppHead', vi.fn())

const inst = (over: Record<string, unknown> = {}) => ({
  public_id: 'inst_AAAAAAAAAAAAAAAAAAAAAA',
  name: 'União Central Brasileira',
  type: { id: 'uniao', label: 'União' },
  parent_public_id: 'inst_BBBBBBBBBBBBBBBBBBBBBB',
  path_depth: 2,
  country_code: 'BR',
  status: 'active',
  merged_into_public_id: null,
  created_at: '2026-12-13T00:00:00Z',
  updated_at: '2026-12-13T00:00:00Z',
  ...over,
})

const typesCatalog = {
  types: [
    { id: 'divisao', label: 'Divisão', rank_hint: 1, active: 1 },
    { id: 'uniao', label: 'União', rank_hint: 2, active: 1 },
    { id: 'igreja', label: 'Igreja', rank_hint: 5, active: 1 },
  ],
  links: [
    { parent_type: 'divisao', child_type: 'uniao', max_depth: null, active: 1 },
    { parent_type: 'uniao', child_type: 'igreja', max_depth: null, active: 1 },
  ],
}

const mountPage = async () => {
  const { createI18n } = await import('vue-i18n')
  const pt = (await import('../../../i18n/pt-BR.json')).default
  const i18n = createI18n({ legacy: false, locale: 'pt', messages: { pt } })
  const { default: InstitutionsTreeNode } =
    await import('~/components/admin/InstitutionsTreeNode.vue')
  const wrapper = mount(InstitutionsPage, {
    global: {
      plugins: [i18n],
      mocks: { $t: i18n.global.t },
      components: { InstitutionsTreeNode },
    },
  })
  await flushPromises()
  return wrapper
}

describe('admin/instituicoes.vue (SPEC PG-019 §10 — M2/PG-019)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    listTypesMock.mockResolvedValue(typesCatalog)
    listInstitutionsMock.mockResolvedValue({
      data: [inst()],
      meta: { page: 1, page_size: 20, total: 1 },
    })
  })

  it('renderiza a listagem por public_id/depth — nunca IDs internos', async () => {
    const wrapper = await mountPage()
    expect(listInstitutionsMock).toHaveBeenCalled()
    expect(listTypesMock).toHaveBeenCalled()
    const row = wrapper.find('.inst-row')
    expect(row.text()).toContain('União Central Brasileira')
    expect(row.text()).toContain('inst_AAAAAAAAAAAAAAAAAAAAAA')
    expect(row.text()).toContain('União')
    expect(row.text()).toContain('2')
    // RF-012/N22: nenhum identificador interno serializado na UI
    expect(wrapper.text()).not.toContain('id_institution')
    expect(wrapper.text()).not.toContain('parent_id')
  })

  it('mostra mensagem de erro canônica em 401/403 e não renderiza dados', async () => {
    listInstitutionsMock.mockRejectedValueOnce(new Error('Sem permissão'))
    const wrapper = await mountPage()
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(wrapper.find('[role="alert"]').text()).toContain('Sem permissão')
    expect(wrapper.find('.inst-row').exists()).toBe(false)
  })

  it('abre a árvore (drawer) com hierarquia derivada dos dados — sem hardcode de níveis', async () => {
    const root = inst()
    const child = inst({
      public_id: 'inst_CCCCCCCCCCCCCCCCCCCCCC',
      name: 'Associação Central Paulista',
      type: { id: 'associacao', label: 'Associação' },
      parent_public_id: 'inst_AAAAAAAAAAAAAAAAAAAAAA',
      path_depth: 3,
    })
    const grandchild = inst({
      public_id: 'inst_DDDDDDDDDDDDDDDDDDDDDD',
      name: 'Igreja Nova Jaú',
      type: { id: 'igreja', label: 'Igreja' },
      parent_public_id: 'inst_CCCCCCCCCCCCCCCCCCCCCC',
      path_depth: 4,
    })
    getTreeMock.mockResolvedValueOnce({ root, children: [child, grandchild] })

    const wrapper = await mountPage()
    expect(wrapper.find('.inst-tree').exists()).toBe(false)

    await wrapper.find('.inst-tree-btn').trigger('click')
    await flushPromises()

    expect(getTreeMock).toHaveBeenCalledWith('inst_AAAAAAAAAAAAAAAAAAAAAA', 10)
    expect(wrapper.find('.inst-tree').exists()).toBe(true)
    const treeHtml = wrapper.find('.inst-tree').html()
    // hierarquia EM-6: filhos aninhados sob os pais conforme parent_public_id
    expect(treeHtml.indexOf('União Central Brasileira')).toBeLessThan(
      treeHtml.indexOf('Associação Central Paulista'),
    )
    expect(treeHtml.indexOf('Associação Central Paulista')).toBeLessThan(
      treeHtml.indexOf('Igreja Nova Jaú'),
    )
    expect(wrapper.find('.inst-tree ul ul').exists()).toBe(true)
  })

  it('cria instituição via modal enviando type_id, name e país (contrato §7)', async () => {
    createInstitutionMock.mockResolvedValueOnce(inst({ name: 'União Nova' }))

    const wrapper = await mountPage()
    expect(wrapper.find('.inst-modal').exists()).toBe(false)

    await wrapper.find('.inst-create-btn').trigger('click')
    expect(wrapper.find('.inst-modal').exists()).toBe(true)

    await wrapper.find('.inst-modal input[name="name"]').setValue('União Nova')
    await wrapper.find('.inst-modal select[name="type_id"]').setValue('uniao')
    await wrapper.find('.inst-modal input[name="country_code"]').setValue('BR')
    await wrapper.find('.inst-modal form').trigger('submit.prevent')
    await flushPromises()

    expect(createInstitutionMock).toHaveBeenCalledWith({
      type_id: 'uniao',
      parent_public_id: null,
      name: 'União Nova',
      country_code: 'BR',
    })
  })

  it('exibe filtros de tipo/país/status/busca que recarregam a listagem', async () => {
    const wrapper = await mountPage()
    await wrapper.find('input[name="q"]').setValue('jaú')
    await wrapper.find('form.inst-filters').trigger('submit.prevent')
    await flushPromises()

    const lastCall = listInstitutionsMock.mock.calls.at(-1)?.[0] ?? {}
    expect(lastCall.q).toBe('jaú')
  })
})
