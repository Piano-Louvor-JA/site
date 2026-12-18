<script setup lang="ts">
  /**
   * SPEC F5 RF-3.1..3.6 — Ativar/Desativar conteúdo (coletâneas e músicas).
   * `visibility` é escolha do AUTOR; `moderation_state` é decisão da MODERAÇÃO:
   * colunas distintas. Só `admin` (community_roles) age; GM decide por parecer.
   * A UI desabilita sem papel (conforto) — a barreira real é o 403 da API.
   * Erro da API NUNCA vira sucesso: o estado só muda após 200.
   */
  import { computed, onMounted, ref } from 'vue'
  import { usePianoApi } from '~/composables/usePianoApi'
  import {
    MAX_BATCH,
    MIN_MODERATION_REASON,
    useModerationApi,
    type ModerationAuditRow,
  } from '~/composables/useModerationApi'
  import { useCommunityRoles } from '~/composables/useCommunityRoles'

  type Kind = 'collection' | 'music'
  interface Row {
    kind: Kind
    id: number
    name: string
    visibility: string | null
    state: 'ativo' | 'desativado'
    reason: string | null
    owner: string | null
  }

  const { t, te } = useI18n()
  const piano = usePianoApi()
  const mod = useModerationApi()
  const roles = useCommunityRoles()

  const kind = ref<Kind>('collection')
  const rows = ref<Row[]>([])
  const loading = ref(false)
  const selected = ref<Set<string>>(new Set())
  const dialog = ref<null | 'disable' | 'enable'>(null)
  const reason = ref('')
  const submitting = ref(false)
  const feedback = ref<null | { ok: boolean; text: string }>(null)
  const audit = ref<ModerationAuditRow[]>([])

  const key = (r: Pick<Row, 'kind' | 'id'>) => `${r.kind}-${r.id}`
  const isAdmin = computed(() => roles.isAdmin.value)
  const selectedRows = computed(() => rows.value.filter((r) => selected.value.has(key(r))))
  const overBatch = computed(() => selectedRows.value.length > MAX_BATCH)
  const reasonOk = computed(() => reason.value.trim().length >= MIN_MODERATION_REASON)
  const canConfirm = computed(
    () =>
      isAdmin.value &&
      !submitting.value &&
      selectedRows.value.length > 0 &&
      !overBatch.value &&
      reasonOk.value,
  )

  function say(ok: boolean, text: string) {
    feedback.value = { ok, text }
  }

  function errText(e: unknown): string {
    const code = (e as { code?: string })?.code ?? 'request-failed'
    const k = `moderation.errors.${code}`
    return te(k) ? t(k) : t('moderation.errors.request-failed')
  }

  async function load() {
    loading.value = true
    try {
      if (kind.value === 'collection') {
        const list = (await piano.listAdminCollections()) as unknown as Array<
          Record<string, unknown>
        >
        rows.value = list.map((c) => ({
          kind: 'collection',
          id: c.id as number,
          name: c.name as string,
          visibility: (c.visibility as string) ?? null,
          state: c.moderation_state === 'desativado' ? 'desativado' : 'ativo',
          reason: (c.moderation_reason as string) ?? null,
          owner: (c.authorName as string) ?? null,
        }))
      } else {
        const list = (await piano.listAdminMusics()) as unknown as Array<Record<string, unknown>>
        rows.value = list.map((m) => ({
          kind: 'music',
          id: m.id as number,
          name: m.name as string,
          visibility: (m.collectionVisibility as string) ?? null,
          state: m.moderation_state === 'desativado' ? 'desativado' : 'ativo',
          reason: (m.moderation_reason as string) ?? null,
          owner: (m.ownerName as string) ?? null,
        }))
      }
      selected.value = new Set()
    } catch {
      say(false, t('moderation.common.error'))
    } finally {
      loading.value = false
    }
  }

  async function loadAudit() {
    if (!isAdmin.value) return
    try {
      audit.value = await mod.getAudit()
    } catch (e) {
      say(false, errText(e))
    }
  }

  function toggle(r: Row, on: boolean) {
    const next = new Set(selected.value)
    if (on) next.add(key(r))
    else next.delete(key(r))
    selected.value = next
  }

  function toggleAll(on: boolean) {
    selected.value = on ? new Set(rows.value.map(key)) : new Set()
  }

  function openDialog(kindOfAction: 'disable' | 'enable') {
    if (!isAdmin.value || selectedRows.value.length === 0) return
    reason.value = ''
    dialog.value = kindOfAction
  }

  async function confirm() {
    if (!canConfirm.value || !dialog.value) return
    const target = dialog.value === 'disable' ? 'desativado' : 'ativo'
    const picked = selectedRows.value
    submitting.value = true
    try {
      await mod.setModerationState({
        items: picked.map((r) => ({ type: r.kind, id: r.id })),
        state: target,
        reason: reason.value.trim(),
      })
      // só reflete APÓS 200 (erro nunca vira sucesso)
      const why = reason.value.trim()
      rows.value = rows.value.map((r) =>
        selected.value.has(key(r))
          ? { ...r, state: target, reason: target === 'desativado' ? why : null }
          : r,
      )
      selected.value = new Set()
      dialog.value = null
      say(
        true,
        t(
          target === 'desativado'
            ? 'moderation.content.disabledOk'
            : 'moderation.content.enabledOk',
        ),
      )
      void loadAudit()
    } catch (e) {
      if ((e as { status?: number })?.status === 403) await roles.onForbidden()
      say(false, errText(e))
    } finally {
      submitting.value = false
    }
  }

  async function exportCsv() {
    try {
      const csv = await mod.exportAuditCsv()
      const blob = new globalThis.Blob([csv], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'moderacao-auditoria.csv'
      a.click()
      URL.revokeObjectURL(url)
      say(true, t('moderation.content.csvOk'))
    } catch (e) {
      say(false, errText(e))
    }
  }

  async function switchKind(k: Kind) {
    kind.value = k
    await load()
  }

  onMounted(async () => {
    await roles.ensure()
    await load()
    await loadAudit()
  })
</script>

<template>
  <section class="mod-panel" data-testid="mod-panel" aria-labelledby="mod-title">
    <h2 id="mod-title">{{ t('moderation.content.title') }}</h2>
    <p class="mod-hint">{{ t('moderation.content.intro') }}</p>
    <p v-if="!isAdmin" class="mod-warn" role="status" data-testid="mod-admin-only">
      {{ t('moderation.content.adminOnly') }}
    </p>

    <div
      v-if="feedback"
      class="mod-feedback"
      role="status"
      aria-live="polite"
      data-testid="mod-feedback"
      :data-ok="String(feedback.ok)"
    >
      {{ feedback.text }}
    </div>

    <nav class="mod-tabs" :aria-label="t('moderation.content.title')">
      <button type="button" :aria-pressed="kind === 'collection'" @click="switchKind('collection')">
        {{ t('moderation.content.collections') }}
      </button>
      <button type="button" :aria-pressed="kind === 'music'" @click="switchKind('music')">
        {{ t('moderation.content.musics') }}
      </button>
    </nav>

    <div class="mod-toolbar">
      <label>
        <input
          type="checkbox"
          data-testid="mod-select-all"
          :disabled="!isAdmin"
          @change="toggleAll(($event.target as HTMLInputElement).checked)"
        />
        {{ t('moderation.content.selectAll') }}
      </label>
      <span class="mod-count" aria-live="polite">{{
        t('moderation.content.selected', { n: selectedRows.length })
      }}</span>
      <button
        type="button"
        class="mod-danger"
        data-testid="mod-open-disable"
        :disabled="!isAdmin || selectedRows.length === 0"
        @click="openDialog('disable')"
      >
        {{ t('moderation.content.disable') }}
      </button>
      <button
        type="button"
        data-testid="mod-open-enable"
        :disabled="!isAdmin || selectedRows.length === 0"
        @click="openDialog('enable')"
      >
        {{ t('moderation.content.enable') }}
      </button>
    </div>

    <p v-if="loading">{{ t('moderation.common.loading') }}</p>
    <table v-else class="mod-table">
      <thead>
        <tr>
          <th scope="col">
            <span class="sr-only">{{ t('moderation.content.selectAll') }}</span>
          </th>
          <th scope="col">{{ t('moderation.content.colName') }}</th>
          <th scope="col">{{ t('moderation.content.colVisibility') }}</th>
          <th scope="col">{{ t('moderation.content.colState') }}</th>
          <th scope="col">{{ t('moderation.content.colOwner') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="key(r)" :data-testid="`mod-row-${key(r)}`">
          <td>
            <input
              type="checkbox"
              :data-testid="`mod-check-${key(r)}`"
              :aria-label="r.name"
              :disabled="!isAdmin"
              :checked="selected.has(key(r))"
              @change="toggle(r, ($event.target as HTMLInputElement).checked)"
            />
          </td>
          <td>{{ r.name }}</td>
          <td>
            <span class="mod-badge" data-testid="vis-badge">
              {{
                r.visibility === 'private'
                  ? t('moderation.content.private')
                  : t('moderation.content.public')
              }}
            </span>
          </td>
          <td>
            <span
              :class="['mod-badge', r.state === 'desativado' ? 'is-off' : 'is-on']"
              data-testid="mod-badge"
            >
              {{
                r.state === 'desativado'
                  ? t('moderation.content.disabled')
                  : t('moderation.content.active')
              }}
            </span>
            <small v-if="r.state === 'desativado' && r.reason" class="mod-reason">
              {{ t('moderation.content.authorSeal', { reason: r.reason }) }}
            </small>
          </td>
          <td>{{ r.owner ?? '—' }}</td>
        </tr>
        <tr v-if="rows.length === 0">
          <td colspan="5">{{ t('moderation.content.empty') }}</td>
        </tr>
      </tbody>
    </table>

    <div
      v-if="dialog"
      class="mod-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mod-dialog-title"
      @keydown.esc="dialog = null"
    >
      <h3 id="mod-dialog-title">
        {{
          dialog === 'disable' ? t('moderation.content.disable') : t('moderation.content.enable')
        }}
        — {{ t('moderation.content.selected', { n: selectedRows.length }) }}
      </h3>
      <label for="mod-reason-input">{{ t('moderation.content.reasonLabel') }}</label>
      <textarea id="mod-reason-input" v-model="reason" data-testid="mod-reason" rows="3" />
      <p v-if="overBatch" class="mod-warn" role="alert" data-testid="mod-batch-warning">
        {{ t('moderation.content.batchWarning') }}
      </p>
      <div class="mod-actions">
        <button
          type="button"
          data-testid="mod-confirm"
          class="mod-danger"
          :disabled="!canConfirm"
          @click="confirm"
        >
          {{ t('moderation.common.confirm') }}
        </button>
        <button type="button" @click="dialog = null">{{ t('moderation.common.cancel') }}</button>
      </div>
    </div>

    <section v-if="isAdmin" class="mod-audit" aria-labelledby="mod-audit-title">
      <h3 id="mod-audit-title">{{ t('moderation.content.auditTitle') }}</h3>
      <button type="button" data-testid="mod-audit-csv" @click="exportCsv">
        {{ t('moderation.content.auditCsv') }}
      </button>
      <p v-if="audit.length === 0">{{ t('moderation.content.auditEmpty') }}</p>
      <ul v-else>
        <li v-for="a in audit" :key="a.id" :data-testid="`mod-audit-row-${a.id}`">
          <time :datetime="a.created_at">{{ a.created_at }}</time>
          · {{ a.actor }} · <code>{{ a.action }}</code> · {{ a.target }}
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
  .mod-panel {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .mod-hint {
    color: var(--piano-gray-300, #cbd5e1);
    font-size: 0.9rem;
    margin: 0;
  }
  .mod-warn {
    border: 1px solid #b45309;
    background: rgba(180, 83, 9, 0.15);
    border-radius: 8px;
    padding: 0.6rem 0.8rem;
    margin: 0;
  }
  .mod-feedback {
    border-radius: 8px;
    padding: 0.6rem 0.8rem;
    border: 1px solid #353534;
  }
  .mod-feedback[data-ok='true'] {
    border-color: #15803d;
  }
  .mod-feedback[data-ok='false'] {
    border-color: #b91c1c;
  }
  .mod-tabs,
  .mod-toolbar,
  .mod-actions {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    align-items: center;
  }
  .mod-tabs button,
  .mod-toolbar button,
  .mod-actions button,
  .mod-audit button {
    padding: 0.45rem 0.9rem;
    border: 1px solid #353534;
    border-radius: 8px;
    background: #1e1e1e;
    color: inherit;
    cursor: pointer;
  }
  .mod-tabs button[aria-pressed='true'] {
    background: var(--piano-accent, #04549b);
    border-color: var(--piano-accent, #04549b);
  }
  .mod-tabs button:focus-visible,
  .mod-toolbar button:focus-visible,
  .mod-actions button:focus-visible {
    outline: 2px solid var(--piano-cyan, #00c1e6);
    outline-offset: 2px;
  }
  button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .mod-danger {
    border-color: #b91c1c !important;
  }
  .mod-table {
    width: 100%;
    border-collapse: collapse;
    background: #1e1e1e;
    border: 1px solid #353534;
    border-radius: 8px;
  }
  .mod-table th,
  .mod-table td {
    text-align: left;
    padding: 0.5rem 0.7rem;
    border-bottom: 1px solid #353534;
  }
  .mod-badge {
    display: inline-block;
    padding: 0.1rem 0.6rem;
    border-radius: 999px;
    border: 1px solid #353534;
    font-size: 0.8rem;
  }
  .mod-badge.is-on {
    border-color: #15803d;
  }
  .mod-badge.is-off {
    border-color: #b91c1c;
  }
  .mod-reason {
    display: block;
    opacity: 0.8;
  }
  .mod-dialog {
    border: 1px solid #353534;
    background: #1e1e1e;
    border-radius: 8px;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .mod-dialog textarea {
    background: #121212;
    color: inherit;
    border: 1px solid #353534;
    border-radius: 8px;
    padding: 0.5rem;
  }
  .mod-audit ul {
    list-style: none;
    padding: 0;
    margin: 0.5rem 0 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.85rem;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
</style>
