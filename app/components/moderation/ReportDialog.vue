<script setup lang="ts">
  /**
   * SPEC F5 RF-1.2/1.5 — diálogo de report (categoria leve/grave + motivo).
   * Reaproveitável em qualquer card da Comunidade: <ReportDialog target-type target-id />.
   * Erro da API NUNCA vira sucesso; `sent` só é emitido após 200.
   */
  import { computed, ref } from 'vue'
  import {
    MIN_MODERATION_REASON,
    useModerationApi,
    type Category,
    type TargetType,
  } from '~/composables/useModerationApi'

  const props = defineProps<{ targetType: TargetType; targetId: number }>()
  const emit = defineEmits<{ (e: 'sent'): void; (e: 'cancel'): void }>()

  const { t, te } = useI18n()
  const api = useModerationApi()

  const CATEGORIES: Category[] = ['spam', 'outro', 'doutrina', 'improprio', 'copyright']
  const category = ref<Category>('spam')
  const reason = ref('')
  const sending = ref(false)
  const feedback = ref<null | { ok: boolean; text: string }>(null)

  const needsReason = computed(() => category.value === 'outro')
  const canSend = computed(
    () =>
      !sending.value && (!needsReason.value || reason.value.trim().length >= MIN_MODERATION_REASON),
  )

  function errText(e: unknown): string {
    const x = e as { status?: number; code?: string }
    if (x.status === 429) return t('moderation.errors.rate-limited')
    const k = `moderation.errors.${x.code ?? 'request-failed'}`
    return te(k) ? t(k) : t('moderation.errors.request-failed')
  }

  async function send() {
    if (!canSend.value) return
    sending.value = true
    try {
      const r = await api.reportContent({
        target_type: props.targetType,
        target_id: props.targetId,
        category: category.value,
        reason: reason.value.trim() || undefined,
      })
      feedback.value = {
        ok: true,
        text: r.duplicate ? t('moderation.report.duplicate') : t('moderation.report.sent'),
      }
      emit('sent')
    } catch (e) {
      feedback.value = { ok: false, text: errText(e) }
    } finally {
      sending.value = false
    }
  }
</script>

<template>
  <form
    class="report"
    role="dialog"
    aria-modal="true"
    :aria-label="t('moderation.report.title')"
    @submit.prevent="send"
    @keydown.esc="emit('cancel')"
  >
    <h2>{{ t('moderation.report.title') }}</h2>
    <p class="report__hint">{{ t('moderation.report.cocHint') }}</p>

    <label>
      {{ t('moderation.report.category') }}
      <select v-model="category" data-testid="report-category">
        <option v-for="c in CATEGORIES" :key="c" :value="c">
          {{ t(`moderation.gm.category.${c}`) }}
        </option>
      </select>
    </label>

    <label>
      {{ needsReason ? t('moderation.report.reasonOutro') : t('moderation.report.reason') }}
      <textarea v-model="reason" data-testid="report-reason" rows="3" maxlength="500" />
    </label>

    <p
      v-if="feedback"
      role="status"
      aria-live="polite"
      data-testid="report-feedback"
      :data-ok="String(feedback.ok)"
    >
      {{ feedback.text }}
    </p>

    <div class="report__actions">
      <button type="submit" data-testid="report-send" :disabled="!canSend">
        {{ t('moderation.report.send') }}
      </button>
      <button type="button" @click="emit('cancel')">{{ t('moderation.common.cancel') }}</button>
    </div>
  </form>
</template>

<style scoped>
  .report {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    padding: 1rem;
  }
  .report__hint {
    font-size: 0.9rem;
    margin: 0;
  }
  .report select,
  .report textarea {
    padding: 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    width: 100%;
  }
  .report__actions {
    display: flex;
    gap: 0.5rem;
  }
  .report button {
    padding: 0.45rem 0.9rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }
  .report button:focus-visible {
    outline: 2px solid var(--piano-cyan, #00c1e6);
    outline-offset: 2px;
  }
  .report button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  [data-ok='true'] {
    border-left: 4px solid #15803d;
    padding-left: 0.5rem;
  }
  [data-ok='false'] {
    border-left: 4px solid #b91c1c;
    padding-left: 0.5rem;
  }
</style>
