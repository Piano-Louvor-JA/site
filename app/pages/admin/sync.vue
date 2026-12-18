<script setup lang="ts">
  import { useFriendlyError } from '~/composables/useFriendlyError'
  const friendly = useFriendlyError()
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
      loginError.value = friendly(e, 'errors.generic')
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
        // não limpar conflictMsg aqui: o caminho 409 recarrega o status
        // (que pode estar running ou não) e o aviso deve permanecer até
        // o próximo trigger explícito (handleSync limpa no início).
      }
    } catch (e: unknown) {
      errorMsg.value = friendly(e, 'errors.generic')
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
        errorMsg.value = friendly(err, 'errors.generic')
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
  <div class="admin-content">
    <header class="admin-content__header">
      <h1><i class="ti ti-refresh" aria-hidden="true" /> Sync do Catálogo</h1>
      <nav class="admin-content__nav">
        <button
          type="button"
          data-testid="sync-trigger"
          :disabled="!isAuthenticated || isRunning || triggering"
          @click="handleSync"
        >
          <i class="ti ti-player-play" aria-hidden="true" />
          <span>{{ isRunning || triggering ? 'Sincronizando…' : 'Sincronizar' }}</span>
        </button>
        <button v-if="isAuthenticated" type="button" :disabled="loadingStatus" @click="loadStatus">
          <i class="ti ti-rotate" aria-hidden="true" />
          <span>Atualizar</span>
        </button>
      </nav>
    </header>

    <p class="hint">
      Dispara a sincronização do catálogo upstream (api.louvorja.com.br) para a API de produção.
    </p>

    <p v-if="conflictMsg" class="admin-content__msg warn" data-testid="sync-conflict">
      {{ conflictMsg }}
    </p>
    <p v-if="errorMsg" class="admin-content__msg" data-testid="sync-error">
      {{ errorMsg }}
    </p>

    <section v-if="!isAuthenticated" class="admin-content__login">
      <h2><i class="ti ti-key" aria-hidden="true" /> Autenticação da API Piano</h2>
      <p class="hint">Entre com sua conta admin da API para gerenciar a sincronização.</p>
      <form @submit.prevent="handleLogin">
        <input v-model="loginEmail" type="email" placeholder="E-mail" required />
        <input v-model="loginPassword" type="password" placeholder="Senha" required />
        <button type="submit" class="submit-btn" :disabled="loginLoading">
          {{ loginLoading ? 'Entrando…' : 'Entrar' }}
        </button>
        <p v-if="loginError" class="error">
          {{ loginError }}
        </p>
      </form>
    </section>

    <template v-else>
      <section class="admin-content__panel" aria-label="Status atual">
        <h2><i class="ti ti-activity" aria-hidden="true" /> Último Run</h2>

        <p v-if="!current" class="hint">Nenhuma sincronização registrada ainda.</p>

        <div v-else class="run" :class="`run--${current.status}`">
          <div class="run__row">
            <strong>#{{ current.run_id }}</strong>
            <span class="run__badge">{{ current.status }}</span>
            <span class="muted">origem: {{ current.trigger }}</span>
            <span class="muted">fase: {{ current.phase ?? '—' }}</span>
            <span class="muted">por: {{ current.started_by ?? '—' }}</span>
            <span class="muted">início: {{ formatDateTime(current.started_at) }}</span>
            <span class="muted">fim: {{ formatDateTime(current.finished_at) }}</span>
          </div>

          <div v-if="current.result" class="run__counters">
            <span>requests: {{ current.result.requests ?? 0 }}</span>
            <span>aplicado: {{ current.result.applied ? 'sim' : 'não (warm)' }}</span>
            <span>mídia ok: {{ current.result.media_downloaded ?? 0 }}</span>
            <span>skip: {{ current.result.media_skip ?? 0 }}</span>
            <span>fail: {{ current.result.media_fail ?? 0 }}</span>
          </div>

          <p v-if="current.error" class="error">
            {{ current.error }}
          </p>
        </div>
      </section>

      <section class="admin-content__panel" aria-label="Histórico">
        <h2><i class="ti ti-history" aria-hidden="true" /> Histórico recente</h2>
        <p v-if="!history.length" class="hint">Sem histórico.</p>
        <table v-else class="run-table">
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
  .admin-content__header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 0.75rem;
  }

  .admin-content__header h1 {
    margin: 0;
    font-size: 1.4rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .admin-content__header h1 i {
    color: var(--piano-cyan);
  }

  .admin-content__nav {
    display: flex;
    gap: 0.5rem;
    margin-left: auto;
    flex-wrap: wrap;
  }

  .admin-content__nav button {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.45rem 0.9rem;
    border: 1px solid #353534;
    border-radius: 8px;
    background: #1e1e1e;
    color: var(--piano-text-on-dark-secondary, rgba(255, 255, 255, 0.85));
    cursor: pointer;
    font-size: 0.85rem;
    transition:
      border-color 0.15s,
      background 0.15s;
  }

  .admin-content__nav button:hover:not(:disabled) {
    border-color: var(--piano-cyan);
  }

  .admin-content__nav button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .hint {
    font-size: 0.85rem;
    color: var(--piano-text-on-dark-muted, rgba(255, 255, 255, 0.7));
    margin: 0 0 1.25rem;
  }

  .admin-content__msg {
    width: 100%;
    padding: 0.55rem 0.85rem;
    border-radius: 8px;
    background: rgba(239, 68, 68, 0.12);
    border: 1px solid rgba(239, 68, 68, 0.4);
    color: #fca5a5;
    font-size: 0.85rem;
    margin-bottom: 1rem;
  }

  .admin-content__msg.warn {
    background: rgba(234, 179, 8, 0.12);
    border-color: rgba(234, 179, 8, 0.4);
    color: #fde68a;
  }

  /* ---------- login ---------- */
  .admin-content__login {
    background: #1e1e1e;
    border: 1px solid #353534;
    border-radius: 12px;
    padding: 2rem;
    max-width: 26rem;
    margin: 3rem auto;
  }

  .admin-content__login h2 {
    margin: 0 0 0.25rem;
    font-size: 1.15rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .admin-content__login h2 i {
    color: var(--piano-cyan);
  }

  .admin-content__login form {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .admin-content__login .error {
    color: #fca5a5;
    font-size: 0.85rem;
  }

  .admin-content__login .submit-btn {
    padding: 0.5rem 1rem;
    border: 1px solid var(--piano-accent);
    border-radius: 8px;
    background: var(--piano-accent);
    color: #fff;
    font-weight: 600;
    cursor: pointer;
  }

  .admin-content__login .submit-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* ---------- inputs ---------- */
  input,
  select,
  textarea {
    background: #131313;
    border: 1px solid #353534;
    border-radius: 8px;
    color: var(--piano-text-on-dark, #fff);
    padding: 0.5rem 0.75rem;
    font: inherit;
    font-size: 0.9rem;
    transition: border-color 0.15s;
  }

  input::placeholder,
  textarea::placeholder {
    color: rgba(255, 255, 255, 0.35);
  }

  input:focus,
  select:focus,
  textarea:focus {
    outline: none;
    border-color: var(--piano-cyan);
  }

  /* ---------- panels ---------- */
  .admin-content__panel {
    background: #1e1e1e;
    border: 1px solid #353534;
    border-radius: 12px;
    padding: 1.5rem;
    margin-bottom: 1.25rem;
  }

  .admin-content__panel h2 {
    margin: 0 0 1rem;
    font-size: 1.05rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .admin-content__panel h2 i {
    color: var(--piano-cyan);
  }

  .run {
    border-left: 3px solid #353534;
    padding: 0.75rem 1rem;
    background: #131313;
    border-radius: 8px;
  }

  .run--completed {
    border-left-color: #22c55e;
  }
  .run--failed {
    border-left-color: #ef4444;
  }
  .run--running {
    border-left-color: var(--piano-cyan);
  }

  .run__row,
  .run__counters {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1.25rem;
    align-items: center;
    font-size: 0.85rem;
    margin-bottom: 0.35rem;
  }

  .run__row strong {
    font-size: 1rem;
  }

  .run__badge {
    padding: 0.15rem 0.6rem;
    border-radius: 999px;
    border: 1px solid currentColor;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .run--completed .run__badge {
    color: #86efac;
  }
  .run--failed .run__badge {
    color: #fca5a5;
  }
  .run--running .run__badge {
    color: var(--piano-cyan);
  }

  .run__counters {
    opacity: 0.85;
  }

  .muted {
    color: var(--piano-text-on-dark-muted, rgba(255, 255, 255, 0.7));
  }

  .error {
    color: #fca5a5;
    font-size: 0.85rem;
    margin: 0.5rem 0 0;
  }

  .run-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.85rem;
  }

  .run-table th,
  .run-table td {
    text-align: left;
    padding: 0.5rem 0.6rem;
    border-bottom: 1px solid #353534;
  }

  .run-table th {
    color: var(--piano-text-on-dark-muted, rgba(255, 255, 255, 0.7));
    font-weight: 600;
    text-transform: uppercase;
    font-size: 0.7rem;
    letter-spacing: 0.05em;
  }

  .run-table tr:last-child td {
    border-bottom: none;
  }
</style>
