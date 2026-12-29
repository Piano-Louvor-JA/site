<script setup lang="ts">
  import { useFriendlyError } from '~/composables/useFriendlyError'
  import { ref, onMounted } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useTicketsApi, type Ticket, type IntakeItem } from '~/composables/useTicketsApi'

  definePageMeta({ middleware: 'auth' })

  const { t } = useI18n()
  const friendly = useFriendlyError()
  const api = useTicketsApi()

  useAppHead({ title: t('tickets.admin.title'), path: '/admin/tickets' })

  const intake = ref<IntakeItem[]>([])
  const tickets = ref<Ticket[]>([])
  const loading = ref(true)
  const error = ref('')
  const triageTenant = ref<Record<string, string>>({})
  const selectedDetail = ref<{
    id: string
    message: string
    diagnostics: Record<string, unknown> | null
  } | null>(null)

  async function openDetail(id: string) {
    if (selectedDetail.value?.id === id) {
      selectedDetail.value = null
      return
    }
    error.value = ''
    try {
      const d = await api.getTriageDetail(id)
      selectedDetail.value = { id: d.id, message: d.message, diagnostics: d.diagnostics }
    } catch (e) {
      error.value = friendly(e, 'tickets.error.api')
    }
  }

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const [i, tk] = await Promise.all([api.listIntake(), api.listTickets()])
      intake.value = i.data ?? []
      tickets.value = tk.data ?? []
    } catch (e) {
      error.value = friendly(e, 'tickets.error.api')
    } finally {
      loading.value = false
    }
  }

  async function triage(id: string) {
    error.value = ''
    try {
      await api.triageIntake(id, { tenant_id: triageTenant.value[id]?.trim() ?? '' })
      await load()
    } catch (e) {
      error.value = friendly(e, 'tickets.error.api')
    }
  }

  onMounted(load)
</script>

<template>
  <div class="tickets-admin">
    <header class="tickets-admin__header">
      <h1><i class="ti ti-lifebuoy" /> {{ $t('tickets.admin.title') }}</h1>
      <p>{{ $t('tickets.admin.description') }}</p>
    </header>

    <div v-if="error" class="tickets-admin__msg" role="alert">
      <i class="ti ti-alert-circle" />
      {{ error }}
    </div>

    <template v-if="loading">
      <p class="tickets-admin__loading">{{ $t('tickets.loading') }}</p>
    </template>

    <template v-else>
      <section class="tickets-section">
        <h2><i class="ti ti-inbox" /> {{ $t('tickets.admin.intakeQueue') }}</h2>
        <p v-if="intake.length === 0" class="tickets-empty">
          {{ $t('tickets.admin.intakeEmpty') }}
        </p>
        <ul v-else class="tickets-list">
          <li v-for="it in intake" :key="it.id" class="tickets-card">
            <div class="tickets-card__head">
              <span class="tickets-ref">{{ it.protocol }}</span>
              <span class="tickets-card__subject"
                >{{ it.subject }}
                <span class="tickets-card__who">· {{ it.requester_name }}</span></span
              >
              <span class="tickets-badge" :data-status="it.status">{{ it.status }}</span>
              <button type="button" class="tickets-detail-btn" @click="openDetail(it.id)">
                {{ selectedDetail?.id === it.id ? 'Fechar' : 'Detalhes' }}
              </button>
            </div>
            <div v-if="selectedDetail?.id === it.id" class="tickets-detail-box">
              <p class="tickets-detail-msg">{{ selectedDetail.message }}</p>
              <details v-if="selectedDetail.diagnostics" class="tickets-diag">
                <summary><i class="ti stethoscope" /> Diagnóstico</summary>
                <pre>{{ JSON.stringify(selectedDetail.diagnostics, null, 2) }}</pre>
              </details>
            </div>
            <form
              v-if="it.status === 'new' || it.status === 'in_review'"
              class="tickets-triage"
              @submit.prevent="triage(it.id)"
            >
              <label
                >{{ $t('tickets.admin.tenant') }}
                <input v-model="triageTenant[it.id]" required />
              </label>
              <button type="submit">
                <i class="ti ti-check" /> {{ $t('tickets.admin.triage') }}
              </button>
            </form>
          </li>
        </ul>
      </section>

      <section class="tickets-section">
        <h2><i class="ti ti-ticket" /> {{ $t('tickets.admin.ticketsTitle') }}</h2>
        <p v-if="tickets.length === 0" class="tickets-empty">
          {{ $t('tickets.portal.empty') }}
        </p>
        <ul v-else class="tickets-list">
          <li v-for="tk in tickets" :key="tk.id" class="tickets-card">
            <div class="tickets-card__head">
              <span class="tickets-ref">{{ tk.id }}</span>
              <span class="tickets-card__subject">{{ tk.subject }}</span>
              <span class="tickets-badge" :data-priority="tk.priority">{{ tk.priority }}</span>
              <span class="tickets-badge" :data-status="tk.status">{{ tk.status }}</span>
            </div>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
  .tickets-admin {
    max-width: 60rem;
    margin: 0 auto;
    padding: 1.5rem;
    color: var(--piano-text-on-dark, #fff);
  }

  /* ---------- header ---------- */
  .tickets-admin__header {
    margin-bottom: 1.25rem;
  }

  .tickets-admin__header h1 {
    margin: 0;
    font-size: 1.4rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .tickets-admin__header h1 i {
    color: var(--piano-cyan);
  }

  .tickets-admin__header p {
    margin: 0.35rem 0 0;
    font-size: 0.85rem;
    color: var(--piano-text-on-dark-secondary, rgba(255, 255, 255, 0.65));
  }

  .tickets-admin__msg {
    padding: 0.55rem 0.85rem;
    border-radius: 8px;
    background: rgba(239, 68, 68, 0.12);
    border: 1px solid rgba(239, 68, 68, 0.4);
    color: #fca5a5;
    font-size: 0.85rem;
    margin-bottom: 1rem;
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }

  .tickets-admin__loading {
    color: var(--piano-text-on-dark-secondary, rgba(255, 255, 255, 0.65));
  }

  /* ---------- sections ---------- */
  .tickets-section {
    margin-bottom: 1.75rem;
  }

  .tickets-section h2 {
    margin: 0 0 0.6rem;
    font-size: 1.05rem;
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }

  .tickets-section h2 i {
    color: var(--piano-cyan);
  }

  .tickets-empty {
    padding: 0.75rem 1rem;
    border-radius: 8px;
    border: 1px dashed #353534;
    color: var(--piano-text-on-dark-secondary, rgba(255, 255, 255, 0.55));
    font-size: 0.85rem;
  }

  /* ---------- cards ---------- */
  .tickets-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .tickets-card {
    padding: 0.8rem 1rem;
    border: 1px solid #353534;
    border-radius: 8px;
    background: #1e1e1e;
  }

  .tickets-card__head {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    flex-wrap: wrap;
  }

  .tickets-card__subject {
    font-size: 0.9rem;
    font-weight: 500;
  }

  .tickets-card__who {
    font-weight: 400;
    color: var(--piano-text-on-dark-secondary, rgba(255, 255, 255, 0.55));
  }

  .tickets-ref {
    font-family: var(--piano-font-mono, monospace);
    font-size: 0.75rem;
    padding: 0.15rem 0.5rem;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid #353534;
    color: var(--piano-cyan);
  }

  .tickets-badge {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    padding: 0.18rem 0.5rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    color: rgba(255, 255, 255, 0.8);
  }

  .tickets-badge[data-status='new'] {
    background: rgba(59, 130, 246, 0.18);
    color: #93c5fd;
  }
  .tickets-badge[data-status='in_review'] {
    background: rgba(245, 158, 11, 0.18);
    color: #fcd34d;
  }
  .tickets-badge[data-status='triaged'],
  .tickets-badge[data-status='closed'] {
    background: rgba(34, 197, 94, 0.16);
    color: #86efac;
  }
  .tickets-badge[data-priority='high'],
  .tickets-badge[data-priority='urgent'] {
    background: rgba(239, 68, 68, 0.16);
    color: #fca5a5;
  }
  .tickets-badge[data-priority='low'] {
    background: rgba(255, 255, 255, 0.06);
    color: rgba(255, 255, 255, 0.6);
  }

  /* ---------- detail / diagnostics ---------- */
  .tickets-detail-btn {
    margin-left: auto;
    padding: 0.3rem 0.75rem;
    font-size: 0.8rem;
    font-weight: 500;
    border-radius: 8px;
    border: 1px solid #353534;
    background: transparent;
    color: var(--piano-text-on-dark-secondary, rgba(255, 255, 255, 0.85));
    cursor: pointer;
    transition:
      background-color 0.15s ease,
      border-color 0.15s ease;
  }
  .tickets-detail-btn:hover {
    border-color: var(--piano-cyan);
    background: rgba(255, 255, 255, 0.06);
  }
  .tickets-detail-box {
    margin-top: 0.75rem;
    padding: 0.75rem 1rem;
    border-radius: 8px;
    border: 1px solid #353534;
    background: rgba(0, 0, 0, 0.25);
  }
  .tickets-detail-msg {
    margin: 0;
    white-space: pre-wrap;
    font-size: 0.9rem;
    line-height: 1.5;
  }
  .tickets-diag {
    margin-top: 0.75rem;
  }
  .tickets-diag summary {
    cursor: pointer;
    font-size: 0.85rem;
    font-weight: 600;
    opacity: 0.85;
    user-select: none;
  }
  .tickets-diag pre {
    margin: 0.5rem 0 0;
    padding: 0.75rem;
    max-height: 20rem;
    overflow: auto;
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.4);
    font-size: 0.78rem;
    line-height: 1.4;
  }

  /* ---------- triage form ---------- */
  .tickets-triage {
    margin-top: 0.75rem;
    display: flex;
    align-items: end;
    gap: 0.6rem;
    flex-wrap: wrap;
  }
  .tickets-triage label {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    font-size: 0.8rem;
    color: var(--piano-text-on-dark-secondary, rgba(255, 255, 255, 0.65));
  }
  .tickets-triage input {
    padding: 0.4rem 0.6rem;
    border-radius: 8px;
    border: 1px solid #353534;
    background: rgba(0, 0, 0, 0.3);
    color: inherit;
    font-size: 0.85rem;
    min-width: 12rem;
  }
  .tickets-triage input:focus {
    outline: none;
    border-color: var(--piano-cyan);
  }
  .tickets-triage button {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.45rem 0.9rem;
    border-radius: 8px;
    border: 1px solid var(--piano-accent);
    background: var(--piano-accent);
    color: #fff;
    font-weight: 600;
    font-size: 0.85rem;
    cursor: pointer;
    transition: filter 0.15s;
  }
  .tickets-triage button:hover {
    filter: brightness(1.1);
  }
</style>
