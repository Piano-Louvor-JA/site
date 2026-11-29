<script setup lang="ts">
  import { ref, computed, onMounted, onUnmounted } from 'vue'
  import { usePianoApi, type SyncRun } from '~/composables/usePianoApi'

  definePageMeta({
    layout: 'admin',
    middleware: 'auth',
  })

  useHead({
    title: 'Sync do Catálogo · Piano Louvor JA',
  })

  const { isAuthenticated, login, triggerSync, getSyncStatus } = usePianoApi()

  // Login piano (mesmo padrão de gestao.vue/conteudo.vue)
  const loginEmail = ref('')
  const loginPassword = ref('')
  const loginLoading = ref(false)
  const loginError = ref('')

  async function handleLogin() {
    loginLoading.value = true
    loginError.value = ''
    try {
      await login(loginEmail.value, loginPassword.value)
      await loadStatus()
    } catch (e: unknown) {
      loginError.value = e instanceof Error ? e.message : 'Falha no login'
    } finally {
      loginLoading.value = false
    }
  }

  const current = ref<SyncRun | null>(null)
  const history = ref<SyncRun[]>([])
  const loadingStatus = ref(false)
  const triggering = ref(false)
  const conflictMsg = ref('')
  const errorMsg = ref('')

  let pollTimer: ReturnType<typeof setInterval> | null = null
  let pollStartedAt = 0
  const POLL_INTERVAL_MS = 5000
  const POLL_TIMEOUT_MS = 30 * 60 * 1000

  const isRunning = computed(() => current.value?.status === 'running')

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  function startPolling() {
    stopPolling()
    pollStartedAt = Date.now()
    pollTimer = setInterval(async () => {
      if (Date.now() - pollStartedAt > POLL_TIMEOUT_MS) {
        stopPolling()
        errorMsg.value = 'Polling atingiu o limite de 30 minutos.'
        return
      }
      await loadStatus()
    }, POLL_INTERVAL_MS)
  }

  async function loadStatus() {
    loadingStatus.value = true
    try {
      const res = await getSyncStatus()
      current.value = res.current
      history.value = res.history ?? []
      if (res.current?.status === 'running') {
        if (!pollTimer) startPolling()
      } else {
        stopPolling()
        conflictMsg.value = ''
      }
    } catch (e: unknown) {
      errorMsg.value = e instanceof Error ? e.message : 'Erro ao consultar status'
    } finally {
      loadingStatus.value = false
    }
  }

  async function handleSync() {
    triggering.value = true
    conflictMsg.value = ''
    errorMsg.value = ''
    try {
      await triggerSync()
      await loadStatus()
      startPolling()
    } catch (e: unknown) {
      const err = e as {
        status?: number
        statusCode?: number
        data?: { started_by?: string; started_at?: string }
        message?: string
      }
      if (err?.status === 409 || err?.statusCode === 409) {
        const by = err.data?.started_by ?? 'outro admin'
        const at = err.data?.started_at ? formatTime(err.data.started_at) : ''
        conflictMsg.value = `Sync já em andamento, iniciado por ${by}${at ? ` às ${at}` : ''}.`
        await loadStatus()
      } else {
        errorMsg.value = err?.message ?? 'Falha ao iniciar sincronização'
      }
    } finally {
      triggering.value = false
    }
  }

  function formatTime(iso?: string | null): string {
    if (!iso) return '—'
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  }

  function formatDateTime(iso?: string | null): string {
    if (!iso) return '—'
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleString('pt-BR')
  }

  onMounted(() => {
    if (isAuthenticated.value) loadStatus()
  })

  onUnmounted(() => {
    stopPolling()
  })
</script>

<template>
  <div class="admin-sync">
    <header class="admin-sync__header">
      <div>
        <h1>Sincronização do Catálogo</h1>
        <p class="admin-sync__subtitle">
          Dispare manualmente a sincronização do catálogo upstream (api.louvorja.com.br) para a API
          de produção.
        </p>
      </div>
      <button
        v-if="isAuthenticated"
        type="button"
        class="btn-sync"
        :disabled="isRunning || triggering"
        @click="handleSync"
      >
        <i class="ti ti-refresh" :class="{ spin: isRunning || triggering }" aria-hidden="true" />
        <span>{{ isRunning ? 'Sincronizando…' : 'Sincronizar catálogo' }}</span>
      </button>
    </header>

    <section v-if="!isAuthenticated" class="sync-card sync-card--login">
      <h2>Autenticação da API Piano</h2>
      <p>Entre com sua conta admin da API para gerenciar a sincronização.</p>
      <form class="login-form" @submit.prevent="handleLogin">
        <input v-model="loginEmail" type="email" placeholder="E-mail" required />
        <input v-model="loginPassword" type="password" placeholder="Senha" required />
        <button type="submit" :disabled="loginLoading">
          {{ loginLoading ? 'Entrando…' : 'Entrar' }}
        </button>
        <p v-if="loginError" class="msg-error">
          {{ loginError }}
        </p>
      </form>
    </section>

    <template v-else>
      <div v-if="conflictMsg" class="banner banner--warn" role="status">
        {{ conflictMsg }}
      </div>
      <div v-if="errorMsg" class="banner banner--error" role="alert">
        {{ errorMsg }}
      </div>

      <section class="sync-card" aria-label="Status atual">
        <div class="sync-card__top">
          <h2>Último Run</h2>
          <button type="button" class="btn-ghost" :disabled="loadingStatus" @click="loadStatus">
            Atualizar
          </button>
        </div>

        <p v-if="!current" class="muted">Nenhuma sincronização registrada ainda.</p>

        <div v-else class="status-box" :class="`status-box--${current.status}`">
          <div class="status-box__row">
            <strong>#{{ current.run_id }}</strong>
            <span class="badge">{{ current.status }}</span>
            <span v-if="current.phase" class="muted">Fase: {{ current.phase }}</span>
            <span class="muted">Por: {{ current.started_by ?? current.trigger }}</span>
            <span class="muted">Início: {{ formatDateTime(current.started_at) }}</span>
          </div>

          <div v-if="current.result" class="counters">
            <span>Requests: {{ current.result.requests ?? 0 }}</span>
            <span>Aplicado: {{ current.result.applied ? 'Sim' : 'Não (warm)' }}</span>
            <span
              >Mídia: {{ current.result.media_downloaded ?? 0 }} ok /
              {{ current.result.media_skip ?? 0 }} skip /
              {{ current.result.media_fail ?? 0 }} fail</span
            >
          </div>

          <p v-if="current.error" class="msg-error">
            {{ current.error }}
          </p>
        </div>
      </section>

      <section class="sync-card" aria-label="Histórico">
        <h2>Histórico recente</h2>
        <p v-if="!history.length" class="muted">Sem histórico.</p>
        <table v-else class="history-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Origem</th>
              <th>Status</th>
              <th>Por</th>
              <th>Início</th>
              <th>Fim</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="run in history" :key="run.run_id">
              <td>#{{ run.run_id }}</td>
              <td>{{ run.trigger }}</td>
              <td>{{ run.status }}</td>
              <td>{{ run.started_by ?? '—' }}</td>
              <td>{{ formatDateTime(run.started_at) }}</td>
              <td>{{ formatDateTime(run.finished_at) }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>
  </div>
</template>

<style scoped lang="scss">
  .admin-sync {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }
  .admin-sync__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .admin-sync__subtitle {
    opacity: 0.75;
    margin-top: 0.25rem;
  }
  .btn-sync {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.65rem 1.2rem;
    border-radius: 0.5rem;
    border: none;
    background: var(--accent, #2563eb);
    color: #fff;
    font-weight: 600;
    cursor: pointer;
    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }
  .btn-ghost {
    padding: 0.35rem 0.75rem;
    border-radius: 0.375rem;
    border: 1px solid currentColor;
    background: transparent;
    cursor: pointer;
  }
  .sync-card {
    padding: 1.25rem;
    border-radius: 0.75rem;
    border: 1px solid rgba(128, 128, 128, 0.25);
  }
  .sync-card__top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.75rem;
  }
  .login-form {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    max-width: 320px;
    margin-top: 0.75rem;
    input {
      padding: 0.5rem 0.75rem;
      border-radius: 0.375rem;
      border: 1px solid rgba(128, 128, 128, 0.4);
    }
  }
  .banner {
    padding: 0.75rem 1rem;
    border-radius: 0.5rem;
    font-weight: 500;
    &--warn {
      background: rgba(234, 179, 8, 0.15);
      border: 1px solid #eab308;
    }
    &--error {
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid #ef4444;
    }
  }
  .status-box {
    padding: 0.75rem;
    border-radius: 0.5rem;
    border-left: 4px solid currentColor;
    &--completed {
      border-color: #22c55e;
    }
    &--failed {
      border-color: #ef4444;
    }
    &--running {
      border-color: #3b82f6;
    }
  }
  .status-box__row,
  .counters {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
    align-items: center;
  }
  .counters {
    margin-top: 0.5rem;
    font-size: 0.9rem;
  }
  .history-table {
    width: 100%;
    border-collapse: collapse;
    th,
    td {
      text-align: left;
      padding: 0.5rem;
      border-bottom: 1px solid rgba(128, 128, 128, 0.2);
    }
  }
  .muted {
    opacity: 0.7;
  }
  .msg-error {
    color: #ef4444;
    margin-top: 0.5rem;
  }
  .spin {
    animation: spin 1s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
