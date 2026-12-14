<script setup lang="ts">
  /**
   * Mission Control — SPEC-PG018 FROZEN v1.1.0 (RF-01/RF-02).
   *
   * Vista dentro do /admin existente (nav do layouts/admin.vue — zero app/rota
   * pública/host paralelo). Projeta as 10 categorias do catálogo PG-017 §3
   * SEM redefinição via /api/admin/oi/views (categorias autorizadas para a
   * função do chamador — §3.3/EM-1 server-side) e /api/admin/oi/views/{cat}.
   *
   * Estados reais (RF-04/05/06): `pendente de fonte — <motivo>` + última
   * coleta válida; `as of <ts> · fonte <nome>` por painel; sinalização quando
   * staleness > 2× TTL; limites de cobertura visíveis. Nunca zero/inventado.
   *
   * TODA chamada à rota própria envia Bearer do Firebase (pitfall do repo:
   * $fetch NÃO anexa o token automaticamente).
   */
  definePageMeta({
    layout: 'admin',
    middleware: 'auth',
  })

  interface VistaIndicador {
    id: string
    nome: string
  }
  interface VistaCategoria {
    id: string
    nome: string
    ttlMs: number | null
    indicadores: VistaIndicador[]
  }
  interface Indicador {
    id: string
    nome: string
    fonteNome: string
    estado: 'ok' | 'pendente'
    valor?: unknown
    motivo?: string
    asOf: string
    lastValidAt: string | null
    freshness: string
    limiteCobertura: string
    dedup: string
    cache: 'fresh' | 'miss' | null
  }
  interface Painel {
    id: string
    nome: string
    ttlMs: number | null
    asOf: string
    fonteNome: string
    indicadores: Indicador[]
    geradoEm?: string
    versaoSpec?: string
  }

  const { getToken } = useFirebaseAuth()

  const role = ref<string | null>(null)
  const categorias = ref<VistaCategoria[]>([])
  const ativa = ref<string | null>(null)
  const painel = ref<Painel | null>(null)
  const carregando = ref(false)
  const erro = ref<string | null>(null)

  async function authHeaders(): Promise<Record<string, string>> {
    const token = await getToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async function carregarVistas() {
    erro.value = null
    try {
      const vistas = (await $fetch('/api/admin/oi/views', {
        headers: await authHeaders(),
      })) as { role: string; categorias: VistaCategoria[] }
      role.value = vistas.role
      categorias.value = vistas.categorias
      ativa.value = vistas.categorias[0]?.id ?? null
      if (ativa.value) await carregarPainel(ativa.value)
    } catch {
      // Fail-closed do servidor (401/403) — sem função não há o que renderizar
      role.value = null
      categorias.value = []
      painel.value = null
      erro.value = 'Sem acesso ao Mission Control para esta função.'
    }
  }

  async function carregarPainel(categoria: string) {
    if (!categoria) return
    carregando.value = true
    erro.value = null
    try {
      painel.value = (await $fetch(`/api/admin/oi/views/${categoria}`, {
        headers: await authHeaders(),
      })) as Painel
    } catch {
      // Degradação por painel: uma categoria falha não derruba as outras (EM-2)
      painel.value = null
      erro.value = 'Não foi possível carregar esta categoria agora.'
    } finally {
      carregando.value = false
    }
  }

  function selecionar(categoria: string) {
    if (ativa.value === categoria) return
    ativa.value = categoria
    painel.value = null
    void carregarPainel(categoria)
  }

  /** Sinalização de staleness: as of mais antigo que 2× TTL (RF-05). */
  function staleness(p: Painel | null): 'fresh' | 'stale' | 'na' {
    if (!p?.ttlMs || !p.asOf) return 'na'
    return Date.now() - new Date(p.asOf).getTime() > 2 * p.ttlMs ? 'stale' : 'fresh'
  }

  function valorResumido(ind: Indicador): string {
    if (ind.estado !== 'ok' || ind.valor === undefined || ind.valor === null) return ''
    try {
      const s = JSON.stringify(ind.valor)
      return s.length > 400 ? `${s.slice(0, 400)}…` : s
    } catch {
      return ''
    }
  }

  function formatarData(iso: string | null): string {
    if (!iso) return '—'
    try {
      return new Date(iso).toLocaleString('pt-BR')
    } catch {
      return iso
    }
  }

  onMounted(() => {
    void carregarVistas()
  })
</script>

<template>
  <div class="admin-page missoes">
    <header class="admin-hero">
      <h1><i class="ti ti-target-arrow" aria-hidden="true" /> Mission Control</h1>
      <p class="missoes__sub">
        Indicadores autorizados de saúde organizacional (Organization Intelligence) — projeção do
        catálogo SPEC-PG017 v1.1.0. Sem métrica inventada; sem segunda fonte; sem segundo Grafana.
      </p>
    </header>

    <p v-if="!carregando && role === null" class="missoes__erro" role="alert">
      {{ erro ?? 'Sem acesso ao Mission Control para esta função.' }}
    </p>

    <template v-if="role">
      <nav v-if="categorias.length" class="missoes__tabs" aria-label="Categorias do catálogo">
        <button
          v-for="cat in categorias"
          :key="cat.id"
          type="button"
          class="missoes__tab"
          :class="{ 'missoes__tab--ativa': ativa === cat.id }"
          :aria-current="ativa === cat.id ? 'true' : undefined"
          @click="selecionar(cat.id)"
        >
          {{ cat.nome }}
        </button>
      </nav>

      <p v-if="erro && painel === null" class="missoes__erro" role="alert">{{ erro }}</p>

      <section v-if="painel" class="missoes__painel" :aria-label="painel.nome">
        <header class="missoes__painel-head">
          <h2>{{ painel.nome }}</h2>
          <div class="missoes__meta">
            <span class="missoes__asof">
              as of {{ formatarData(painel.asOf) }} · fonte {{ painel.fonteNome }}
            </span>
            <span
              v-if="staleness(painel) === 'stale'"
              class="missoes__stale"
              data-testid="staleness"
            >
              dados fora da janela de frescor (&gt; 2× TTL)
            </span>
          </div>
        </header>

        <article v-for="ind in painel.indicadores" :key="ind.id" class="missoes__card">
          <h3 class="missoes__card-titulo">
            {{ ind.nome }}
            <span
              class="missoes__badge"
              :data-estado="ind.estado"
              :data-testid="`estado-${ind.id}`"
            >
              {{ ind.estado === 'ok' ? 'vivo' : 'pendente de fonte' }}
            </span>
          </h3>

          <p v-if="ind.estado === 'pendente'" class="missoes__motivo">
            {{ ind.motivo }} · última coleta válida: {{ formatarData(ind.lastValidAt) }}
          </p>
          <pre v-else class="missoes__valor">{{ valorResumido(ind) }}</pre>

          <dl class="missoes__limites">
            <div>
              <dt>as of</dt>
              <dd>{{ formatarData(ind.asOf) }}</dd>
            </div>
            <div>
              <dt>freshness</dt>
              <dd>{{ ind.freshness }}</dd>
            </div>
            <div>
              <dt>limite de cobertura</dt>
              <dd>{{ ind.limiteCobertura }}</dd>
            </div>
            <div>
              <dt>dedup</dt>
              <dd>{{ ind.dedup }}</dd>
            </div>
          </dl>
        </article>
      </section>

      <p v-else-if="carregando" class="missoes__loading">Carregando categoria…</p>
    </template>
  </div>
</template>

<style scoped lang="scss">
  .missoes {
    max-width: 60rem;
    margin: 0 auto;
    padding: 2rem 1.5rem;

    &__sub {
      color: #8b98ab;
      margin-top: 0.5rem;
      font-size: 0.9rem;
    }

    &__tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin: 1.5rem 0;
    }

    &__tab {
      padding: 0.5rem 0.875rem;
      border-radius: 999px;
      border: 1px solid #353534;
      background: #1e1e1e;
      color: #8b98ab;
      cursor: pointer;
      font-size: 0.875rem;

      &:hover {
        color: #e5e2e1;
      }

      &--ativa {
        color: #fcce02;
        border-color: rgba(252, 206, 2, 0.4);
        background: rgba(252, 206, 2, 0.1);
      }
    }

    &__painel {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    &__painel-head {
      h2 {
        margin: 0;
      }
    }

    &__meta {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
      margin-top: 0.375rem;
      font-size: 0.8rem;
      color: #8b98ab;
    }

    &__stale {
      color: #f0a020;
    }

    &__card {
      background: #1e1e1e;
      border: 1px solid #353534;
      border-radius: 8px;
      padding: 1rem;
    }

    &__card-titulo {
      margin: 0 0 0.5rem;
      font-size: 1rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }

    &__badge {
      border-radius: 999px;
      font-size: 0.7rem;
      padding: 0.125rem 0.625rem;
      border: 1px solid #353534;
      color: #8b98ab;

      &[data-estado='ok'] {
        color: #5dd9f0;
        border-color: rgba(93, 217, 240, 0.4);
      }

      &[data-estado='pendente'] {
        color: #f0a020;
        border-color: rgba(240, 160, 32, 0.4);
      }
    }

    &__motivo {
      color: #f0a020;
      font-size: 0.85rem;
      margin: 0 0 0.5rem;
    }

    &__valor {
      background: #131313;
      border: 1px solid #353534;
      border-radius: 6px;
      padding: 0.5rem;
      font-size: 0.75rem;
      overflow-x: auto;
      margin: 0 0 0.5rem;
      white-space: pre-wrap;
      word-break: break-word;
    }

    &__limites {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
      gap: 0.5rem 1rem;
      margin: 0;
      font-size: 0.75rem;
      color: #8b98ab;

      dt {
        font-weight: 600;
        color: #6f7d91;
      }

      dd {
        margin: 0;
      }
    }

    &__erro {
      color: #f28b82;
    }

    &__loading {
      color: #8b98ab;
    }
  }
</style>
