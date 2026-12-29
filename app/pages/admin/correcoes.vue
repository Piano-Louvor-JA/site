<script setup lang="ts">
  /**
   * /admin/correcoes — fila do Concílio (SPEC editor-catalogo RF-9/RF-11).
   * Lista `published` (mais antigas primeiro), detalhe com diff por estrofe + Δ tempo,
   * Aprovar (com confirmação) / Rejeitar (motivo público >= 10). Autorização é
   * da API (community_roles: gm|admin ativo, checado no handler Nitro via GET /edits?status=published
   * + 403 da API); o guard `community-role` é só conforto. O client só envia o token Firebase.
   * Falha da API NUNCA vira sucesso nem lista vazia.
   */
  import { computed, onMounted, ref } from 'vue'
  import { diffStanzas, type Stanza } from '~/utils/lyric-edit-diff'

  definePageMeta({ layout: 'default', middleware: 'community-role' })

  const { t } = useI18n()
  useHead({ title: () => `${t('admin.correcoes.title')} · Piano Louvor JA` })

  const MIN_REASON = 10

  interface Item {
    id: number
    musicId: number
    displayName?: string
    createdAt: string
    conflict: boolean
  }
  interface Lista {
    count: number
    oldestAgeDays: number | null
    conflicts: Array<{ musicId: number; ids: number[] }>
    edits: Item[]
  }
  interface Detalhe {
    id: number
    musicId: number
    displayName?: string
    stale?: boolean | null
    official: Stanza[]
    proposed: Stanza[]
  }

  const lista = ref<Lista | null>(null)
  const loading = ref(false)
  const erroCarregar = ref(false)
  const soConcorrentes = ref(false)
  const filtroAutor = ref('')

  const detalhe = ref<Detalhe | null>(null)
  const loadingDetalhe = ref(false)
  const confirmando = ref(false)
  const motivo = ref('')
  const enviando = ref(false)
  const decisionError = ref('')
  const decisionOk = ref('')

  async function headers(): Promise<Record<string, string>> {
    const { $firebaseAuth } = useNuxtApp() as unknown as {
      $firebaseAuth: { currentUser: { getIdToken(): Promise<string> } | null }
    }
    const token = await $firebaseAuth.currentUser?.getIdToken()
    if (!token) throw new Error('não autenticado')
    return { Authorization: `Bearer ${token}` }
  }

  function msgDe(e: unknown): string {
    const x = e as { statusMessage?: string; data?: { statusMessage?: string }; message?: string }
    return x?.statusMessage ?? x?.data?.statusMessage ?? x?.message ?? 'erro'
  }

  async function carregar() {
    loading.value = true
    erroCarregar.value = false
    try {
      lista.value = await $fetch<Lista>('/api/admin/correcoes', { headers: await headers() })
    } catch {
      lista.value = null
      erroCarregar.value = true
    } finally {
      loading.value = false
    }
  }
  onMounted(carregar)

  const visiveis = computed(() => {
    const q = filtroAutor.value.trim().toLowerCase()
    return (lista.value?.edits ?? []).filter(
      (e) =>
        (!soConcorrentes.value || e.conflict) &&
        (!q || (e.displayName ?? '').toLowerCase().includes(q)),
    )
  })

  const diff = computed(() =>
    detalhe.value ? diffStanzas(detalhe.value.official, detalhe.value.proposed) : [],
  )
  const motivoValido = computed(() => motivo.value.trim().length >= MIN_REASON)

  function limparDecisao() {
    confirmando.value = false
    motivo.value = ''
    decisionError.value = ''
    decisionOk.value = ''
  }

  async function abrir(id: number) {
    limparDecisao()
    loadingDetalhe.value = true
    try {
      detalhe.value = await $fetch<Detalhe>(`/api/admin/correcoes/${id}`, {
        headers: await headers(),
      })
    } catch (e) {
      detalhe.value = null
      decisionError.value = msgDe(e)
    } finally {
      loadingDetalhe.value = false
    }
  }

  function fechar() {
    detalhe.value = null
    limparDecisao()
  }

  async function decidir(decision: 'approved' | 'rejected') {
    if (!detalhe.value || enviando.value) return
    if (decision === 'rejected' && !motivoValido.value) return
    enviando.value = true
    decisionError.value = ''
    decisionOk.value = ''
    const id = detalhe.value.id
    const body = decision === 'approved' ? { decision } : { decision, reason: motivo.value.trim() }
    try {
      await $fetch(`/api/admin/correcoes/${id}/decide`, {
        method: 'POST',
        headers: await headers(),
        body,
      })
      decisionOk.value = t(
        decision === 'approved' ? 'admin.correcoes.aprovadoOk' : 'admin.correcoes.rejeitadoOk',
      )
      // só sai da fila depois que a API confirmou; aprovar também zera concorrentes
      if (lista.value) {
        lista.value = {
          ...lista.value,
          count: Math.max(0, lista.value.count - 1),
          edits: lista.value.edits.filter((e) => e.id !== id),
        }
      }
      confirmando.value = false
    } catch (e) {
      decisionError.value = `${t('admin.correcoes.erroDecidir')}: ${msgDe(e)}`
    } finally {
      enviando.value = false
    }
  }

  const fmtDelta = (d: number) => (d > 0 ? `+${d}` : String(d))
</script>

<template>
  <div class="correcoes">
    <header class="correcoes__header">
      <h1><i class="ti ti-edit" aria-hidden="true" /> {{ $t('admin.correcoes.title') }}</h1>
      <p class="correcoes__sub">{{ $t('admin.correcoes.subtitulo') }}</p>
    </header>

    <!-- DETALHE -->
    <section v-if="detalhe || loadingDetalhe" class="correcoes__detalhe">
      <button type="button" class="correcoes__btn" data-testid="btn-voltar" @click="fechar">
        {{ $t('admin.correcoes.voltar') }}
      </button>
      <p v-if="loadingDetalhe" role="status">{{ $t('admin.correcoes.carregando') }}</p>
      <template v-else-if="detalhe">
        <h2>
          {{ $t('admin.correcoes.musica', { id: detalhe.musicId }) }}
          <small>{{ $t('admin.correcoes.autor', { nome: detalhe.displayName ?? '—' }) }}</small>
        </h2>
        <p v-if="detalhe.stale" class="correcoes__aviso" data-testid="stale-warning">
          {{ $t('admin.correcoes.desatualizada') }}
        </p>

        <table class="correcoes__diff">
          <thead>
            <tr>
              <th>{{ $t('admin.correcoes.estrofe') }}</th>
              <th>{{ $t('admin.correcoes.oficial') }}</th>
              <th>{{ $t('admin.correcoes.proposta') }}</th>
              <th>{{ $t('admin.correcoes.delta') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(r, i) in diff"
              :key="i"
              data-testid="diff-row"
              :data-kind="r.kind"
              :class="`--${r.kind}`"
            >
              <td>{{ i + 1 }} · {{ $t(`admin.correcoes.kind.${r.kind}`) }}</td>
              <td>{{ r.official?.lyric ?? '' }}</td>
              <td>{{ r.proposed?.lyric ?? '' }}</td>
              <td>{{ r.official && r.proposed ? fmtDelta(r.delta) : '' }}</td>
            </tr>
          </tbody>
        </table>

        <p class="correcoes__ouvir" data-testid="ouvir-indisponivel">
          {{ $t('admin.correcoes.ouvirIndisp') }}
        </p>

        <div class="correcoes__acoes">
          <button
            v-if="!confirmando"
            type="button"
            class="correcoes__btn --ok"
            data-testid="btn-aprovar"
            :disabled="enviando"
            @click="confirmando = true"
          >
            {{ $t('admin.correcoes.aprovar') }}
          </button>
          <div v-else class="correcoes__confirma">
            <p>{{ $t('admin.correcoes.aprovarAviso') }}</p>
            <button
              type="button"
              class="correcoes__btn --ok"
              data-testid="btn-aprovar-confirmar"
              :disabled="enviando"
              @click="decidir('approved')"
            >
              {{
                enviando ? $t('admin.correcoes.processando') : $t('admin.correcoes.aprovarConfirma')
              }}
            </button>
            <button type="button" class="correcoes__btn" @click="confirmando = false">
              {{ $t('admin.correcoes.cancelar') }}
            </button>
          </div>

          <label class="correcoes__motivo">
            <span>{{ $t('admin.correcoes.motivo', { min: MIN_REASON }) }}</span>
            <textarea v-model="motivo" rows="3" data-testid="reject-reason" />
            <small>{{ $t('admin.correcoes.motivoAjuda') }}</small>
          </label>
          <button
            type="button"
            class="correcoes__btn --no"
            data-testid="btn-rejeitar"
            :disabled="!motivoValido || enviando"
            @click="decidir('rejected')"
          >
            {{ $t('admin.correcoes.rejeitar') }}
          </button>
        </div>

        <p v-if="decisionError" class="correcoes__erro" role="alert" data-testid="decision-error">
          {{ decisionError }}
        </p>
        <p v-if="decisionOk" class="correcoes__ok" role="status" data-testid="decision-ok">
          {{ decisionOk }}
        </p>
      </template>
    </section>

    <!-- FILA -->
    <section v-else>
      <div class="correcoes__toolbar">
        <span data-testid="correcoes-count" :data-count="lista?.count ?? 0">
          {{ $t('admin.correcoes.count', { n: lista?.count ?? 0 }) }}
        </span>
        <span
          v-if="lista?.oldestAgeDays != null"
          data-testid="correcoes-oldest"
          :data-days="lista.oldestAgeDays"
        >
          {{ $t('admin.correcoes.oldest', { n: lista.oldestAgeDays }) }}
        </span>
        <label>
          {{ $t('admin.correcoes.filtroAutor') }}
          <input v-model="filtroAutor" type="search" />
        </label>
        <label>
          <input v-model="soConcorrentes" type="checkbox" />
          {{ $t('admin.correcoes.filtroConcorrentes') }}
        </label>
        <button type="button" class="correcoes__btn" :disabled="loading" @click="carregar">
          {{ loading ? $t('admin.correcoes.carregando') : $t('admin.correcoes.recarregar') }}
        </button>
      </div>

      <p v-if="erroCarregar" class="correcoes__erro" role="alert" data-testid="correcoes-error">
        {{ $t('admin.correcoes.erroCarregar') }}
      </p>
      <p
        v-else-if="!loading && lista && !lista.edits.length"
        role="status"
        data-testid="correcoes-empty"
      >
        {{ $t('admin.correcoes.vazio') }}
      </p>

      <ul v-else class="correcoes__lista">
        <li
          v-for="e in visiveis"
          :key="e.id"
          class="correcoes__item"
          data-testid="correcao-row"
          @click="abrir(e.id)"
        >
          <strong>{{ $t('admin.correcoes.musica', { id: e.musicId }) }}</strong>
          <span>{{ $t('admin.correcoes.autor', { nome: e.displayName ?? '—' }) }}</span>
          <time :datetime="e.createdAt">{{ e.createdAt.slice(0, 10) }}</time>
          <span v-if="e.conflict" class="correcoes__badge" data-testid="correcao-conflict">
            {{ $t('admin.correcoes.concorrente') }}
          </span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped lang="scss">
  .correcoes {
    max-width: 60rem;
    margin: 0 auto;
    padding: 24px 16px;

    &__header h1 {
      display: flex;
      gap: 8px;
      align-items: center;
      margin: 0;
      i {
        color: var(--piano-cyan, #00c1e6);
      }
    }
    &__sub {
      color: var(--color-text-muted, #8a93a1);
    }
    &__toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      margin-bottom: 12px;
    }
    &__lista {
      list-style: none;
      padding: 0;
      display: grid;
      gap: 8px;
    }
    &__item {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      padding: 12px;
      background: #1e1e1e;
      border: 1px solid #353534;
      border-radius: 8px;
      cursor: pointer;
      &:hover {
        border-color: var(--piano-cyan, #00c1e6);
      }
    }
    &__badge {
      padding: 2px 10px;
      border-radius: 999px;
      background: var(--piano-yellow, #fcce02);
      color: #000;
      font-size: 0.75rem;
    }
    &__btn {
      padding: 8px 14px;
      border-radius: 8px;
      border: 1px solid #353534;
      background: transparent;
      color: inherit;
      cursor: pointer;
      &:disabled {
        opacity: 0.5;
        cursor: default;
      }
      &.--ok {
        background: var(--piano-cyan, #00c1e6);
        color: #000;
        border-color: transparent;
      }
      &.--no {
        border-color: #d9534f;
        color: #ff8b87;
      }
    }
    &__diff {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0;
      th,
      td {
        text-align: left;
        padding: 6px 8px;
        border-bottom: 1px solid #353534;
        vertical-align: top;
      }
      .--alterada,
      .--dividida,
      .--mesclada {
        background: rgb(252 206 2 / 12%);
      }
    }
    &__acoes {
      display: grid;
      gap: 12px;
      max-width: 36rem;
    }
    &__motivo {
      display: grid;
      gap: 4px;
      textarea {
        padding: 8px;
        border-radius: 8px;
        border: 1px solid #353534;
        background: #1e1e1e;
        color: inherit;
        &:focus {
          outline: 2px solid var(--piano-cyan, #00c1e6);
        }
      }
    }
    &__erro {
      color: #ff8b87;
    }
    &__ok {
      color: #6fdc8c;
    }
    &__aviso {
      padding: 8px 12px;
      border-radius: 8px;
      background: rgb(252 206 2 / 15%);
    }
  }
</style>
