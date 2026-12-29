<script setup lang="ts">
  /**
   * SPEC F5 RF-4.5 — banner de transparência para o autor: strikes ativos,
   * motivo, item do CoC e Recorrer. Mostra APENAS dados do próprio usuário.
   * Se a API não tem a rota (404) o banner simplesmente não aparece — sem
   * mensagem de "tudo bem" nem sucesso falso. Texto sempre interpolado.
   */
  import { onMounted, ref } from 'vue'
  import { useGovernanceApi, type StrikeItem } from '~/composables/useGovernanceApi'

  const { t, te } = useI18n()
  const api = useGovernanceApi()

  const strikes = ref<StrikeItem[]>([])
  const appealing = ref<number | null>(null)
  const text = ref('')
  const sending = ref(false)
  const feedback = ref<null | { ok: boolean; text: string }>(null)

  const cocKey = (c: string) => 'c' + c.replace('.', '_')
  const cocLabel = (c: string) => {
    const k = `moderation.gm.coc.${cocKey(c)}`
    return te(k) ? t(k) : c
  }

  function errText(e: unknown): string {
    const x = e as { status?: number; code?: string }
    if (x.status === 429 || x.code === 'rate-limited') return t('moderation.strike.appealLimit')
    const k = `moderation.errors.${x.code ?? 'request-failed'}`
    return te(k) ? t(k) : t('moderation.errors.request-failed')
  }

  async function load() {
    try {
      const r = await api.getStrikes()
      strikes.value = (r.items ?? []).filter(
        (s) => s.status === 'active' || s.status === 'appealed',
      )
    } catch {
      // 404 (rota ainda não publicada) ou falha: sem banner; não é "sucesso"
      strikes.value = []
    }
  }

  function startAppeal(id: number) {
    appealing.value = id
    text.value = ''
    feedback.value = null
  }

  async function sendAppeal() {
    if (appealing.value === null) return
    sending.value = true
    try {
      await api.appeal(appealing.value, text.value.trim())
      feedback.value = { ok: true, text: t('moderation.strike.appealSent') }
      appealing.value = null
      await load()
    } catch (e) {
      feedback.value = { ok: false, text: errText(e) }
    } finally {
      sending.value = false
    }
  }

  onMounted(load)
</script>

<template>
  <section
    v-if="strikes.length > 0 || feedback"
    role="region"
    :aria-label="t('moderation.strike.title')"
    class="strike"
    data-testid="strike-banner"
  >
    <div
      v-if="feedback"
      class="strike__fb"
      role="status"
      aria-live="polite"
      data-testid="strike-feedback"
      :data-ok="String(feedback.ok)"
    >
      {{ feedback.text }}
    </div>
    <article v-for="s in strikes" :key="s.id" :data-testid="`strike-${s.id}`" class="strike__item">
      <h2>
        ⚠ {{ t('moderation.strike.title') }} — {{ t('moderation.strike.level', { n: s.level }) }}
      </h2>
      <p>{{ t('moderation.strike.reason', { reason: s.reason }) }}</p>
      <p>{{ t('moderation.strike.coc', { item: cocLabel(s.coc_item) }) }}</p>
      <p v-if="s.level === 2 && s.expires_at">
        {{ t('moderation.strike.until', { date: s.expires_at }) }}
      </p>
      <p v-if="s.level === 3">{{ t('moderation.strike.banned') }}</p>
      <button
        v-if="s.status === 'active'"
        type="button"
        :data-testid="`strike-appeal-${s.id}`"
        @click="startAppeal(s.id)"
      >
        {{ t('moderation.strike.appeal') }}
      </button>
      <form v-if="appealing === s.id" class="strike__form" @submit.prevent="sendAppeal">
        <label>
          {{ t('moderation.strike.appealText') }}
          <textarea v-model="text" data-testid="strike-appeal-text" rows="3" />
        </label>
        <button
          type="submit"
          data-testid="strike-appeal-send"
          :disabled="sending || text.trim().length < 10"
        >
          {{ t('moderation.strike.appeal') }}
        </button>
      </form>
    </article>
  </section>
</template>

<style scoped>
  .strike {
    border: 2px solid #b45309;
    border-radius: 10px;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .strike__item {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }
  .strike__fb {
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 0.5rem 0.7rem;
  }
  .strike__fb[data-ok='true'] {
    border-color: #15803d;
  }
  .strike__fb[data-ok='false'] {
    border-color: #b91c1c;
  }
  .strike button {
    padding: 0.45rem 0.9rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    cursor: pointer;
    align-self: flex-start;
  }
  .strike button:focus-visible {
    outline: 2px solid var(--piano-cyan, #00c1e6);
    outline-offset: 2px;
  }
  .strike button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .strike textarea {
    width: 100%;
    padding: 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
  }
</style>
