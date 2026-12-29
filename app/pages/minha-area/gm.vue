<script setup lang="ts">
  /**
   * SPEC F5 F5-2 — Painel do GM em "Minha área" (rota /minha-area/gm).
   * Mesma API e mesmas telas lógicas do app. Autorização real = 403 da API; o
   * guard de rota e o v-if são conforto. Reportante só aparece AQUI (gm|admin).
   * Erro da API nunca vira sucesso. Texto de usuário sempre interpolado (sem v-html).
   */
  import { computed, onMounted, ref } from 'vue'
  import {
    COC_ITEMS,
    MIN_NOTE,
    useModerationApi,
    type CaseDetail,
    type Category,
    type MineItem,
    type QueueItem,
    type TargetType,
  } from '~/composables/useModerationApi'
  import { useCommunityRoles } from '~/composables/useCommunityRoles'

  definePageMeta({ layout: 'default', middleware: 'community-role' })

  const { t, te } = useI18n()
  useHead({
    title: t('moderation.gm.title') + ' · Piano Louvor JA',
    meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  })

  const api = useModerationApi()
  const roles = useCommunityRoles()

  const tab = ref<'queue' | 'mine'>('queue')
  const items = ref<QueueItem[]>([])
  const count = ref(0)
  const oldest = ref(0)
  const nextCursor = ref<string | null>(null)
  const loading = ref(true)
  const loadError = ref('')
  const filterType = ref<'' | TargetType>('')
  const filterCategory = ref<'' | Category>('')
  const focusIdx = ref(0)

  const current = ref<CaseDetail | null>(null)
  const conflict = ref(false)
  const decision = ref<'' | 'mantido' | 'removido'>('')
  const cocItem = ref('')
  const note = ref('')
  const submitting = ref(false)
  const justOpined = ref(false)
  const feedback = ref<null | { ok: boolean; text: string }>(null)
  const mine = ref<MineItem[]>([])

  const allowed = computed(() => roles.isModerator.value)
  const closed = computed(
    () => current.value?.status === 'mantido' || current.value?.status === 'removido',
  )
  const canSubmit = computed(
    () =>
      !submitting.value &&
      !!decision.value &&
      !!cocItem.value &&
      note.value.trim().length >= MIN_NOTE,
  )
  // D8: GM que já opinou OU caso escalado ao admin (só admin decide) não vê o formulário.
  const alreadyOpined = computed(
    () =>
      justOpined.value ||
      (roles.userId.value !== null &&
        !!current.value?.opinions?.some((o) => o.gm_user_id === roles.userId.value)),
  )
  const escalated = computed(() => current.value?.status === 'escalado_admin')
  const showForm = computed(
    () =>
      !!current.value &&
      !closed.value &&
      !conflict.value &&
      !alreadyOpined.value &&
      !(escalated.value && !roles.isAdmin.value),
  )
  // D8 (paridade c/ app): pareceres de outros GMs não aparecem para GM comum
  // (segundo parecer independente, RF-2.4); admin vê todos; GM vê só o próprio.
  const visibleOpinions = computed(() =>
    (current.value?.opinions ?? []).filter(
      (o) => roles.isAdmin.value || o.gm_user_id === roles.userId.value,
    ),
  )
  // D9: preview vira campos legíveis (nunca dump chave/valor do objeto da API).
  const previewInfo = computed(() => {
    const p = current.value?.target?.preview as Record<string, unknown> | null | undefined
    if (!p) return null
    const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '')
    return {
      name: str(p.name) || str(p.title),
      description: str(p.description) || str(p.lyric) || str(p.lyrics),
      author: str(p.author_name),
      state: str(p.moderation_state),
    }
  })

  function errText(e: unknown): string {
    const code = (e as { code?: string })?.code ?? 'request-failed'
    const k = `moderation.errors.${code}`
    return te(k) ? t(k) : t('moderation.errors.request-failed')
  }

  async function loadQueue() {
    loading.value = true
    loadError.value = ''
    try {
      const r = await api.getQueue({
        type: filterType.value || undefined,
        category: filterCategory.value || undefined,
      })
      items.value = r.items
      count.value = r.count
      oldest.value = r.oldest_age_days
      nextCursor.value = r.next_cursor
      focusIdx.value = 0
    } catch (e) {
      if ((e as { status?: number })?.status === 403) await roles.onForbidden()
      loadError.value = errText(e)
    } finally {
      loading.value = false
    }
  }

  async function loadMine() {
    try {
      mine.value = await api.getMine()
    } catch (e) {
      loadError.value = errText(e)
    }
  }

  async function openCase(id: number) {
    feedback.value = null
    conflict.value = false
    justOpined.value = false
    current.value = null
    decision.value = ''
    cocItem.value = ''
    note.value = ''
    try {
      const d = await api.getCaseDetail(id)
      current.value = d
      cocItem.value = d.suggested_coc_item
    } catch (e) {
      if ((e as { code?: string })?.code === 'conflict-of-interest') {
        conflict.value = true
        current.value = { id } as CaseDetail
      } else {
        if ((e as { status?: number })?.status === 403) await roles.onForbidden()
        feedback.value = { ok: false, text: errText(e) }
      }
    }
  }

  function closeCase() {
    current.value = null
    feedback.value = null
    conflict.value = false
  }

  async function submit() {
    if (!current.value || !canSubmit.value) return
    submitting.value = true
    try {
      const r = await api.decide(current.value.id, {
        decision: decision.value as 'mantido' | 'removido',
        note: note.value.trim(),
        coc_item: cocItem.value,
      })
      const extra =
        r.status === 'aguardando_segundo_parecer'
          ? t('moderation.gm.secondOpinion')
          : r.status === 'escalado_admin'
            ? t('moderation.gm.escalated')
            : ''
      feedback.value = {
        ok: true,
        text: [t('moderation.gm.recorded'), extra].filter(Boolean).join(' '),
      }
      justOpined.value = true
      current.value = { ...current.value, status: r.status }
      await loadQueue()
    } catch (e) {
      const code = (e as { code?: string })?.code
      if (code === 'conflict-of-interest') conflict.value = true
      if (code === 'already-opined') justOpined.value = true
      if ((e as { status?: number })?.status === 403 && code !== 'conflict-of-interest') {
        await roles.onForbidden()
      }
      feedback.value = { ok: false, text: errText(e) }
    } finally {
      submitting.value = false
    }
  }

  function onListKey(e: KeyboardEvent) {
    if (items.value.length === 0) return
    if (e.key === 'ArrowDown') {
      focusIdx.value = Math.min(items.value.length - 1, focusIdx.value + 1)
    } else if (e.key === 'ArrowUp') {
      focusIdx.value = Math.max(0, focusIdx.value - 1)
    } else if (e.key === 'Enter') {
      const it = items.value[focusIdx.value]
      if (it) void openCase(it.id)
    }
  }

  async function selectTab(next: 'queue' | 'mine') {
    tab.value = next
    if (next === 'mine') await loadMine()
  }

  /** chaves i18n não usam ponto ("1.1" seria lido como caminho aninhado) */
  const cocKey = (c: string) => 'c' + c.replace('.', '_')

  const CATEGORIES: Category[] = ['spam', 'outro', 'doutrina', 'improprio', 'copyright']
  const TYPES: TargetType[] = ['collection', 'music', 'edit']

  onMounted(async () => {
    await roles.ensure()
    if (!allowed.value) {
      loading.value = false
      return
    }
    await loadQueue()
  })
</script>

<template>
  <div class="gm" data-testid="gm-page">
    <h1>{{ t('moderation.gm.title') }}</h1>

    <p v-if="!allowed" role="alert" data-testid="gm-denied">
      {{ t('moderation.gm.denied') }}
    </p>

    <template v-else>
      <nav class="gm__tabs" :aria-label="t('moderation.gm.title')">
        <button
          type="button"
          data-testid="gm-tab-queue"
          :aria-pressed="tab === 'queue'"
          @click="selectTab('queue')"
        >
          {{ t('moderation.gm.tabReports') }}
        </button>
        <button
          type="button"
          data-testid="gm-tab-mine"
          :aria-pressed="tab === 'mine'"
          @click="selectTab('mine')"
        >
          {{ t('moderation.gm.mine') }}
        </button>
        <NuxtLink to="/admin/correcoes" data-testid="gm-tab-corrections">
          {{ t('moderation.gm.tabCorrections') }}
        </NuxtLink>
      </nav>

      <div
        v-if="feedback"
        class="gm__feedback"
        role="status"
        aria-live="polite"
        data-testid="gm-feedback"
        :data-ok="String(feedback.ok)"
      >
        {{ feedback.text }}
      </div>

      <section v-if="tab === 'queue' && !current">
        <div class="gm__filters">
          <label>
            {{ t('moderation.gm.filterType') }}
            <select v-model="filterType" data-testid="gm-filter-type" @change="loadQueue">
              <option value="">{{ t('moderation.gm.all') }}</option>
              <option v-for="ty in TYPES" :key="ty" :value="ty">
                {{ t(`moderation.gm.type.${ty}`) }}
              </option>
            </select>
          </label>
          <label>
            {{ t('moderation.gm.filterCategory') }}
            <select v-model="filterCategory" data-testid="gm-filter-category" @change="loadQueue">
              <option value="">{{ t('moderation.gm.all') }}</option>
              <option v-for="c in CATEGORIES" :key="c" :value="c">
                {{ t(`moderation.gm.category.${c}`) }}
              </option>
            </select>
          </label>
        </div>

        <p aria-live="polite" data-testid="gm-count">
          {{ t('moderation.gm.count', { n: count }) }}
        </p>
        <p data-testid="gm-oldest">
          {{ t('moderation.gm.oldest', { n: oldest }) }}
        </p>

        <p v-if="loading">
          {{ t('moderation.common.loading') }}
        </p>
        <p v-else-if="loadError" role="alert" data-testid="gm-error">
          {{ loadError }}
        </p>
        <p v-else-if="items.length === 0" data-testid="gm-empty">
          {{ t('moderation.gm.empty') }}
        </p>
        <ul
          v-else
          class="gm__list"
          data-testid="gm-list"
          role="list"
          tabindex="0"
          @keydown="onListKey"
        >
          <li
            v-for="(it, i) in items"
            :key="it.id"
            :data-testid="`gm-case-${it.id}`"
            :class="{ 'is-focus': i === focusIdx }"
          >
            <span class="gm__badge" :data-priority="it.priority">{{
              t(`moderation.gm.priority.${it.priority}`)
            }}</span>
            <span>{{ t(`moderation.gm.type.${it.target_type}`) }} #{{ it.target_id }}</span>
            <span>{{ t(`moderation.gm.caseStatus.${it.status}`) }}</span>
            <span v-if="it.overdue" class="gm__overdue">⚠ {{ t('moderation.gm.overdue') }}</span>
            <button type="button" :data-testid="`gm-open-${it.id}`" @click="openCase(it.id)">
              {{ t('moderation.gm.open') }}
            </button>
          </li>
        </ul>
      </section>

      <section v-else-if="tab === 'queue' && current" class="gm__detail" data-testid="gm-detail">
        <button type="button" @click="closeCase">
          {{ t('moderation.gm.back') }}
        </button>

        <p v-if="conflict" role="alert" data-testid="gm-conflict">
          {{ t('moderation.gm.conflict') }}
        </p>

        <template v-else>
          <p>
            {{ t(`moderation.gm.caseStatus.${current.status}`) }} ·
            {{ current.hidden ? t('moderation.gm.hiddenNow') : t('moderation.gm.visibleNow') }}
          </p>
          <h2>{{ t('moderation.gm.preview') }}</h2>
          <div v-if="previewInfo" data-testid="gm-preview">
            <p v-if="previewInfo.name">
              <strong>{{ previewInfo.name }}</strong>
              <span v-if="previewInfo.author"> · {{ previewInfo.author }}</span>
              <span v-if="previewInfo.state" data-testid="gm-preview-state">
                ·
                {{
                  previewInfo.state === 'desativado'
                    ? t('moderation.content.disabled')
                    : t('moderation.content.active')
                }}
              </span>
            </p>
            <p v-if="previewInfo.description" class="gm__preview-text">
              {{ previewInfo.description }}
            </p>
          </div>

          <h2>{{ t('moderation.gm.reports') }}</h2>
          <ul>
            <li
              v-for="r in current.reports"
              :key="r.reporter_id + r.created_at"
              :data-testid="`gm-reporter-${r.reporter_id}`"
            >
              <strong>{{ t(`moderation.gm.category.${r.category}`) }}</strong>
              · {{ t('moderation.gm.reporter', { id: r.reporter_id }) }}
              <span v-if="r.reason"> — {{ r.reason }}</span>
            </li>
          </ul>

          <h2>{{ t('moderation.gm.opinions') }}</h2>
          <ul>
            <li v-for="o in visibleOpinions" :key="o.gm_user_id" data-testid="gm-opinion">
              {{ o.decision === 'removido' ? t('moderation.gm.removed') : t('moderation.gm.kept') }}
              · {{ o.coc_item }} — {{ o.note }}
            </li>
          </ul>

          <h2>{{ t('moderation.gm.authorHistory') }}</h2>
          <p>
            {{ t('moderation.gm.strikes', { n: current.author_history.strikes }) }} ·
            {{ t('moderation.gm.removedItems', { n: current.author_history.removed_items }) }}
          </p>
          <p>{{ t('moderation.gm.suggested', { item: current.suggested_coc_item }) }}</p>
        </template>

        <form v-if="showForm" class="gm__form" @submit.prevent="submit">
          <h2>{{ t('moderation.gm.decide') }}</h2>
          <fieldset>
            <legend>{{ t('moderation.gm.decision') }}</legend>
            <label>
              <input
                v-model="decision"
                type="radio"
                value="mantido"
                data-testid="gm-decision-mantido"
              />
              {{ t('moderation.gm.kept') }}
            </label>
            <label>
              <input
                v-model="decision"
                type="radio"
                value="removido"
                data-testid="gm-decision-removido"
              />
              {{ t('moderation.gm.removed') }}
            </label>
          </fieldset>
          <label>
            {{ t('moderation.gm.cocItem') }}
            <select v-model="cocItem" data-testid="gm-coc">
              <option v-for="c in COC_ITEMS" :key="c" :value="c">
                {{ t(`moderation.gm.coc.${cocKey(c)}`) }}
              </option>
            </select>
          </label>
          <label>
            {{ t('moderation.gm.note') }}
            <textarea v-model="note" data-testid="gm-note" rows="4" />
          </label>
          <button type="submit" data-testid="gm-submit" :disabled="!canSubmit">
            {{ t('moderation.gm.submit') }}
          </button>
        </form>
        <p v-else-if="closed && !conflict" data-testid="gm-closed">
          {{ t('moderation.gm.closed') }}
        </p>
        <p v-else-if="alreadyOpined && !conflict" data-testid="gm-already-opined">
          {{ t('moderation.gm.alreadyOpined') }}
        </p>
        <p v-else-if="escalated && !conflict" data-testid="gm-escalated">
          {{ t('moderation.gm.escalated') }}
        </p>
      </section>

      <section v-else-if="tab === 'mine'">
        <h2>{{ t('moderation.gm.mineTitle') }}</h2>
        <p v-if="mine.length === 0">
          {{ t('moderation.gm.mineEmpty') }}
        </p>
        <ul v-else>
          <li v-for="m in mine" :key="m.case_id" :data-testid="`gm-mine-${m.case_id}`">
            {{ t('moderation.gm.myDecision') }}: {{ m.my_decision }} ·
            {{ t('moderation.gm.finalStatus') }}:
            {{ t(`moderation.gm.caseStatus.${m.final_status}`) }}
            <strong v-if="m.diverged">· {{ t('moderation.gm.diverged') }}</strong>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
  .gm {
    max-width: 760px;
    margin: 0 auto;
    padding: 2rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .gm__tabs,
  .gm__filters {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    align-items: center;
  }
  .gm__tabs button,
  .gm__tabs a,
  .gm button {
    padding: 0.45rem 0.9rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: transparent;
    cursor: pointer;
    color: inherit;
    text-decoration: none;
  }
  .gm__tabs button[aria-pressed='true'] {
    background: var(--piano-blue, #04549b);
    color: #fff;
    border-color: var(--piano-blue, #04549b);
  }
  .gm button:focus-visible,
  .gm__list:focus-visible,
  .gm a:focus-visible {
    outline: 2px solid var(--piano-cyan, #00c1e6);
    outline-offset: 2px;
  }
  .gm button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .gm__list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .gm__list li {
    display: flex;
    gap: 0.75rem;
    flex-wrap: wrap;
    align-items: center;
    border: 1px solid #e5e7eb;
    border-radius: 10px;
    padding: 0.7rem;
  }
  .gm__list li.is-focus {
    outline: 2px solid var(--piano-cyan, #00c1e6);
  }
  .gm__badge {
    border: 1px solid currentColor;
    border-radius: 999px;
    padding: 0.05rem 0.6rem;
    font-size: 0.8rem;
    font-weight: 600;
  }
  .gm__badge[data-priority='grave'] {
    color: #b91c1c;
  }
  .gm__badge[data-priority='tres'] {
    color: #b45309;
  }
  .gm__overdue {
    font-weight: 600;
  }
  .gm__feedback {
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 0.6rem 0.8rem;
  }
  .gm__feedback[data-ok='true'] {
    border-color: #15803d;
  }
  .gm__feedback[data-ok='false'] {
    border-color: #b91c1c;
  }
  .gm__form {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .gm__form textarea,
  .gm__form select {
    padding: 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    width: 100%;
  }
</style>
