<script setup lang="ts">
  import { useFriendlyError } from '~/composables/useFriendlyError'
  const friendly = useFriendlyError()
  /**
   * Admin de Instituições — SPEC PG-019 §10 (M2).
   * Exibição por public_id/depth apenas (D8/RF-012); hierarquia renderizada
   * dos dados (EM-6: tipos e níveis nunca hardcoded — labels vêm da API);
   * gate server-side adminAuth (ADMIN_EMAILS fail-closed) via Bearer Firebase,
   * igual geo/tickets. Labels pt-BR (D4).
   */
  import { computed, onMounted, ref } from 'vue'
  import {
    useInstitutionsApi,
    type Institution,
    type InstitutionTree,
    type InstitutionTreeNode,
    type InstitutionType,
  } from '~/composables/useInstitutionsApi'

  definePageMeta({ middleware: 'auth' })

  const api = useInstitutionsApi()

  useAppHead({ title: 'Instituições — Admin', path: '/admin/instituicoes' })

  const institutions = ref<Institution[]>([])
  const meta = ref<{ page: number; page_size: number; total: number } | null>(null)
  const types = ref<InstitutionType[]>([])
  const loading = ref(true)
  const error = ref('')

  const filters = ref({ type: '', country: '', status: '', q: '' })
  const page = ref(1)

  const STATUS_LABELS: Record<string, string> = {
    active: 'Ativa',
    inactive: 'Inativa',
    dissolved: 'Dissolvida',
    merged: 'Mesclada',
  }

  const typeOptions = computed(() => types.value.filter((t) => t.active === 1))

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const params: Record<string, string | number> = { page: page.value }
      for (const key of ['type', 'country', 'status', 'q'] as const) {
        if (filters.value[key]) params[key] = filters.value[key]
      }
      const res = await api.listInstitutions(params)
      institutions.value = res.data ?? []
      meta.value = res.meta ?? null
    } catch (e) {
      error.value = friendly(e, 'errors.generic')
    } finally {
      loading.value = false
    }
  }

  function applyFilters() {
    page.value = 1
    void load()
  }

  function goToPage(next: number) {
    if (next < 1 || (meta.value && next > Math.ceil(meta.value.total / meta.value.page_size)))
      return
    page.value = next
    void load()
  }

  // ── Árvore (drawer) — hierarquia derivada de parent_public_id dos dados ──
  const tree = ref<InstitutionTree | null>(null)
  const treeOpen = ref(false)
  const treeLoading = ref(false)
  const treeError = ref('')

  const treeRoot = computed<InstitutionTreeNode | null>(() => {
    if (!tree.value) return null
    const byParent = new Map<string, Institution[]>()
    for (const child of tree.value.children) {
      const key = child.parent_public_id ?? ''
      const list = byParent.get(key) ?? []
      list.push(child)
      byParent.set(key, list)
    }
    const build = (institution: Institution): InstitutionTreeNode => ({
      institution,
      children: (byParent.get(institution.public_id) ?? []).map(build),
    })
    return build(tree.value.root)
  })

  async function openTree(publicId: string) {
    treeOpen.value = true
    treeLoading.value = true
    treeError.value = ''
    tree.value = null
    try {
      tree.value = await api.getTree(publicId, 10)
    } catch (e) {
      treeError.value = friendly(e, 'errors.generic')
    } finally {
      treeLoading.value = false
    }
  }

  function closeTree() {
    treeOpen.value = false
    tree.value = null
  }

  // ── Criação (modal) — contrato POST §7 ──
  const createOpen = ref(false)
  const createError = ref('')
  const creating = ref(false)
  const form = ref({
    type_id: '',
    parent_public_id: '' as string,
    name: '',
    country_code: '',
  })

  function openCreate() {
    createError.value = ''
    form.value = { type_id: '', parent_public_id: '', name: '', country_code: '' }
    createOpen.value = true
  }

  async function submitCreate() {
    createError.value = ''
    creating.value = true
    try {
      await api.createInstitution({
        type_id: form.value.type_id,
        parent_public_id: form.value.parent_public_id.trim() || null,
        name: form.value.name.trim(),
        country_code: form.value.country_code.trim().toUpperCase() || undefined,
      })
      createOpen.value = false
      await load()
    } catch (e) {
      createError.value = friendly(e, 'errors.generic')
    } finally {
      creating.value = false
    }
  }

  onMounted(() => {
    void (async () => {
      try {
        const catalog = await api.listTypes()
        types.value = catalog.types ?? []
      } catch {
        types.value = []
      }
    })()
    void load()
  })
</script>

<template>
  <div class="inst-admin">
    <header class="inst-admin__header">
      <h1><i class="ti ti-building-community" /> Instituições</h1>
      <p>
        Hierarquia organizacional em dados (public_id/depth) — tipos e vínculos vêm da API, sem
        níveis fixos.
      </p>
      <button type="button" class="inst-create-btn" @click="openCreate()">
        <i class="ti ti-plus" /> Nova instituição
      </button>
    </header>

    <div v-if="error" class="inst-admin__msg" role="alert">
      <i class="ti ti-alert-circle" />
      {{ error }}
    </div>

    <form class="inst-filters" @submit.prevent="applyFilters">
      <label>
        Tipo
        <select v-model="filters.type">
          <option value="">Todos</option>
          <option v-for="t in typeOptions" :key="t.id" :value="t.id">
            {{ t.label }}
          </option>
        </select>
      </label>
      <label>
        País
        <input v-model="filters.country" name="country" placeholder="BR" />
      </label>
      <label>
        Status
        <select v-model="filters.status">
          <option value="">Todos</option>
          <option value="active">Ativa</option>
          <option value="inactive">Inativa</option>
          <option value="dissolved">Dissolvida</option>
          <option value="merged">Mesclada</option>
        </select>
      </label>
      <label>
        Busca
        <input v-model="filters.q" name="q" placeholder="Nome…" />
      </label>
      <button type="submit" class="inst-filter-btn"><i class="ti ti-filter" /> Filtrar</button>
    </form>

    <p v-if="loading" class="inst-admin__loading">Carregando…</p>

    <template v-else>
      <p v-if="institutions.length === 0" class="inst-empty">Nenhuma instituição encontrada.</p>
      <ul v-else class="inst-list">
        <li v-for="inst in institutions" :key="inst.public_id" class="inst-row">
          <span class="inst-row__name">{{ inst.name }}</span>
          <span class="inst-row__type">{{ inst.type.label }}</span>
          <span class="inst-row__id" :title="inst.public_id">{{ inst.public_id }}</span>
          <span class="inst-row__depth">Nível {{ inst.path_depth }}</span>
          <span class="inst-row__country">{{ inst.country_code ?? '—' }}</span>
          <span class="inst-badge" :data-status="inst.status">
            {{ STATUS_LABELS[inst.status] ?? inst.status }}
          </span>
          <button type="button" class="inst-tree-btn" @click="openTree(inst.public_id)">
            <i class="ti ti-sitemap" /> Árvore
          </button>
        </li>
      </ul>

      <nav v-if="meta && meta.total > meta.page_size" class="inst-pagination">
        <button type="button" :disabled="page <= 1" @click="goToPage(page - 1)">Anterior</button>
        <span>Página {{ meta.page }} de {{ Math.ceil(meta.total / meta.page_size) }}</span>
        <button
          type="button"
          :disabled="page >= Math.ceil(meta.total / meta.page_size)"
          @click="goToPage(page + 1)"
        >
          Próxima
        </button>
      </nav>
    </template>

    <div v-if="treeOpen" class="inst-tree" role="dialog" aria-label="Árvore de instituições">
      <div class="inst-tree__panel">
        <header>
          <h2><i class="ti ti-sitemap" /> Árvore</h2>
          <button type="button" class="inst-tree__close" @click="closeTree()">Fechar</button>
        </header>
        <p v-if="treeLoading" class="inst-admin__loading">Carregando…</p>
        <p v-else-if="treeError" class="inst-admin__msg" role="alert">
          {{ treeError }}
        </p>
        <template v-else-if="treeRoot">
          <ul>
            <InstitutionsTreeNode :node="treeRoot" />
          </ul>
        </template>
      </div>
    </div>

    <div v-if="createOpen" class="inst-modal" role="dialog" aria-label="Nova instituição">
      <div class="inst-modal__panel">
        <header>
          <h2><i class="ti ti-plus" /> Nova instituição</h2>
          <button type="button" @click="createOpen = false">Fechar</button>
        </header>
        <div v-if="createError" class="inst-admin__msg" role="alert">
          {{ createError }}
        </div>
        <form @submit.prevent="submitCreate">
          <label>
            Nome *
            <input v-model="form.name" name="name" required maxlength="200" />
          </label>
          <label>
            Tipo *
            <select v-model="form.type_id" name="type_id" required>
              <option value="" disabled>Selecione…</option>
              <option v-for="t in typeOptions" :key="t.id" :value="t.id">
                {{ t.label }}
              </option>
            </select>
          </label>
          <label>
            Instituição pai (public_id, opcional)
            <input v-model="form.parent_public_id" name="parent_public_id" />
          </label>
          <label>
            País (código ISO, ex.: BR)
            <input v-model="form.country_code" name="country_code" maxlength="2" />
          </label>
          <button type="submit" :disabled="creating"><i class="ti ti-check" /> Criar</button>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .inst-admin {
    max-width: 60rem;
    margin: 0 auto;
    padding: 2rem 1rem;
    color: #e5e2e1;

    &__header {
      h1 {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: #00c1e6;

        .ti {
          font-size: 1.5rem;
        }
      }

      p {
        color: #8b98ab;
        margin: 0.25rem 0 1rem;
      }
    }

    &__msg {
      display: flex;
      gap: 0.5rem;
      padding: 0.75rem 1rem;
      border: 1px solid #b91c1c;
      border-radius: 8px;
      background: rgba(185, 28, 28, 0.15);
      color: #fca5a5;
      margin-bottom: 1rem;
    }

    &__loading {
      color: #8b98ab;
    }
  }

  .inst-create-btn {
    padding: 0.5rem 1rem;
    border: none;
    border-radius: 8px;
    background: #00c1e6;
    color: #0a1733;
    font-weight: 600;
    cursor: pointer;
  }

  .inst-filters {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-bottom: 1rem;

    label {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      font-size: 0.8rem;
      color: #8b98ab;
    }

    input,
    select {
      background: #1e1e1e;
      border: 1px solid #353534;
      border-radius: 8px;
      color: #e5e2e1;
      padding: 0.5rem 0.625rem;

      &:focus {
        outline: none;
        border-color: #00c1e6;
      }
    }
  }

  .inst-filter-btn {
    align-self: flex-end;
    padding: 0.5rem 1rem;
    border: none;
    border-radius: 8px;
    background: #04549b;
    color: #fff;
    cursor: pointer;
  }

  .inst-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .inst-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
    background: #1e1e1e;
    border: 1px solid #353534;
    border-radius: 8px;

    &__name {
      font-weight: 600;
      flex: 1 1 12rem;
    }

    &__type {
      color: #8b98ab;
    }

    &__id {
      font-family: monospace;
      font-size: 0.75rem;
      color: #64748b;
    }

    &__depth,
    &__country {
      color: #8b98ab;
      font-size: 0.85rem;
    }
  }

  .inst-badge {
    border-radius: 999px;
    padding: 0.15rem 0.6rem;
    font-size: 0.75rem;
    border: 1px solid #353534;

    &[data-status='active'] {
      color: #4ade80;
      border-color: #4ade8055;
    }

    &[data-status='inactive'],
    &[data-status='dissolved'],
    &[data-status='merged'] {
      color: #f87171;
      border-color: #f8717155;
    }
  }

  .inst-tree-btn {
    padding: 0.35rem 0.75rem;
    border: 1px solid #353534;
    border-radius: 8px;
    background: transparent;
    color: #00c1e6;
    cursor: pointer;
  }

  .inst-pagination {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-top: 1rem;
    color: #8b98ab;

    button {
      padding: 0.35rem 0.75rem;
      border: 1px solid #353534;
      border-radius: 8px;
      background: #1e1e1e;
      color: #e5e2e1;
      cursor: pointer;

      &:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
    }
  }

  .inst-tree,
  .inst-modal {
    position: fixed;
    inset: 0;
    background: rgba(10, 23, 51, 0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
    z-index: 50;
  }

  .inst-tree__panel,
  .inst-modal__panel {
    background: #131313;
    border: 1px solid #353534;
    border-radius: 8px;
    padding: 1.5rem;
    max-width: 40rem;
    width: 100%;
    max-height: 80vh;
    overflow: auto;

    header {
      display: flex;
      justify-content: space-between;
      align-items: center;

      h2 {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: #00c1e6;
        font-size: 1.1rem;
      }

      button {
        background: none;
        border: 1px solid #353534;
        border-radius: 8px;
        color: #8b98ab;
        padding: 0.35rem 0.75rem;
        cursor: pointer;
      }
    }

    ul {
      list-style: none;
      margin: 1rem 0 0;
      padding-left: 1.25rem;

      > li {
        position: relative;
        padding: 0.25rem 0;

        &::before {
          content: '└';
          position: absolute;
          left: -1.25rem;
          color: #64748b;
        }
      }
    }

    form {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      margin-top: 1rem;

      label {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        font-size: 0.8rem;
        color: #8b98ab;
      }

      input,
      select {
        background: #1e1e1e;
        border: 1px solid #353534;
        border-radius: 8px;
        color: #e5e2e1;
        padding: 0.5rem 0.625rem;

        &:focus {
          outline: none;
          border-color: #00c1e6;
        }
      }

      button[type='submit'] {
        align-self: flex-start;
        padding: 0.5rem 1rem;
        border: none;
        border-radius: 8px;
        background: #00c1e6;
        color: #0a1733;
        font-weight: 600;
        cursor: pointer;
      }
    }
  }

  .inst-tree__node {
    color: #e5e2e1;

    &::first-letter {
      color: #fcce02;
    }
  }
</style>
