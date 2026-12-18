<script setup lang="ts">
  /**
   * SPEC F5 F5-5 — Governança do admin: 12 cadeiras, conceder/pausar/revogar/
   * renovar (sempre com motivo ≥ 10), alertas e transparência. Autoridade =
   * `community_roles` na API (R1); esta página só é alcançável com sessão admin
   * do site (middleware `auth`) E papel admin da comunidade (community-role).
   * Rotas A5 ainda não publicadas na API ⇒ 404 = "indisponível" (nunca sucesso).
   */
  import { computed, onMounted, ref } from 'vue'
  import {
    MIN_GOVERNANCE_REASON,
    useGovernanceApi,
    type GmSeat,
    type GovernanceOverview,
    type RoleAction,
    type Transparency,
  } from '~/composables/useGovernanceApi'
  import { useCommunityRoles } from '~/composables/useCommunityRoles'

  definePageMeta({ layout: 'admin', middleware: ['auth', 'community-role'] })

  const { t, te } = useI18n()
  useHead({
    title: t('moderation.governance.title') + ' · Piano Louvor JA',
    meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  })

  const api = useGovernanceApi()
  const roles = useCommunityRoles()

  const overview = ref<GovernanceOverview | null>(null)
  const transparency = ref<Transparency | null>(null)
  const unavailable = ref(false)
  const loading = ref(true)
  const feedback = ref<null | { ok: boolean; text: string }>(null)

  const pending = ref<null | { action: RoleAction; gm: GmSeat }>(null)
  const reason = ref('')
  const submitting = ref(false)

  const max = computed(() => overview.value?.seats.max ?? 12)
  const seatSlots = computed(() => {
    const gms = overview.value?.gms.filter((g) => g.status !== 'revoked') ?? []
    return Array.from({ length: max.value }, (_, i) => gms[i] ?? null)
  })
  const reasonOk = computed(() => reason.value.trim().length >= MIN_GOVERNANCE_REASON)
  // R1: aviso diagnóstico — acesso admin do site SEM papel admin na comunidade
  const incoherent = computed(() => !roles.isAdmin.value)

  function errText(e: unknown): string {
    const k = `moderation.errors.${(e as { code?: string })?.code ?? 'request-failed'}`
    return te(k) ? t(k) : t('moderation.errors.request-failed')
  }

  async function load() {
    loading.value = true
    unavailable.value = false
    const [o, tr] = await Promise.allSettled([api.getOverview(), api.getTransparency()])
    if (o.status === 'fulfilled') overview.value = o.value
    else if ((o.reason as { status?: number })?.status === 404) unavailable.value = true
    else if ((o.reason as { status?: number })?.status === 403) await roles.onForbidden()
    else feedback.value = { ok: false, text: errText(o.reason) }
    if (tr.status === 'fulfilled') transparency.value = tr.value
    loading.value = false
  }

  function ask(action: RoleAction, gm: GmSeat) {
    pending.value = { action, gm }
    reason.value = ''
    feedback.value = null
  }

  async function confirm() {
    if (!pending.value || !reasonOk.value || submitting.value) return
    submitting.value = true
    try {
      await api.changeRole({
        user_id: pending.value.gm.user_id,
        role: 'gm',
        action: pending.value.action,
        reason: reason.value.trim(),
      })
      feedback.value = { ok: true, text: t('moderation.common.confirm') }
      pending.value = null
      await load()
    } catch (e) {
      if ((e as { status?: number })?.status === 403) await roles.onForbidden()
      feedback.value = { ok: false, text: errText(e) }
    } finally {
      submitting.value = false
    }
  }

  onMounted(async () => {
    await roles.ensure()
    await load()
  })
</script>

<template>
  <div class="gov" data-testid="gov-page">
    <h1>{{ t('moderation.governance.title') }}</h1>

    <p v-if="incoherent" role="alert" data-testid="gov-coherence">
      {{ t('moderation.governance.coherence') }}
    </p>

    <p
      v-if="feedback"
      role="status"
      aria-live="polite"
      data-testid="gov-feedback"
      :data-ok="String(feedback.ok)"
    >
      {{ feedback.text }}
    </p>

    <p v-if="loading">{{ t('moderation.common.loading') }}</p>
    <p v-else-if="unavailable" data-testid="gov-unavailable">
      {{ t('moderation.governance.unavailable') }}
    </p>

    <template v-else-if="overview">
      <h2>
        {{
          t('moderation.governance.seats', { used: overview.seats.used, max: overview.seats.max })
        }}
      </h2>
      <ol class="gov__seats">
        <li
          v-for="(gm, i) in seatSlots"
          :key="i"
          :data-testid="gm ? `seat-${gm.user_id}` : 'seat-vacant'"
        >
          <template v-if="gm">
            <strong>{{ gm.display_name || gm.email }}</strong>
            · {{ gm.status }} ·
            {{ t('moderation.governance.term', { date: gm.term_end ?? '—' }) }} ·
            {{ t('moderation.governance.decided', { n: gm.decided ?? 0 }) }}
            <button
              type="button"
              :data-testid="`gov-pause-${gm.user_id}`"
              @click="ask('pause', gm)"
            >
              {{ t('moderation.governance.pause') }}
            </button>
            <button
              type="button"
              :data-testid="`gov-revoke-${gm.user_id}`"
              @click="ask('revoke', gm)"
            >
              {{ t('moderation.governance.revoke') }}
            </button>
            <button
              type="button"
              :data-testid="`gov-renew-${gm.user_id}`"
              @click="ask('renew', gm)"
            >
              {{ t('moderation.governance.renew') }}
            </button>
          </template>
          <span v-else>{{ t('moderation.governance.vacant') }}</span>
        </li>
      </ol>

      <form v-if="pending" class="gov__form" @submit.prevent="confirm">
        <label>
          {{ t('moderation.governance.reason') }}
          <textarea v-model="reason" data-testid="gov-reason" rows="3" />
        </label>
        <button type="submit" data-testid="gov-confirm" :disabled="!reasonOk || submitting">
          {{ t('moderation.common.confirm') }}
        </button>
        <button type="button" @click="pending = null">{{ t('moderation.common.cancel') }}</button>
      </form>

      <section data-testid="gov-alerts">
        <h2>{{ t('moderation.governance.alerts') }}</h2>
        <ul>
          <li v-for="a in overview.alerts" :key="a.kind">
            {{ a.kind }}<span v-if="a.n != null"> ({{ a.n }})</span>
          </li>
        </ul>
      </section>
    </template>

    <section v-if="transparency" data-testid="gov-transparency">
      <h2>{{ t('moderation.governance.transparency') }}</h2>
      <p>
        {{ transparency.reports }} · {{ transparency.kept }} · {{ transparency.removed }} ·
        {{ transparency.appeals }}
      </p>
    </section>
  </div>
</template>

<style scoped>
  .gov {
    max-width: 60rem;
    margin: 0 auto;
    padding: 1.5rem;
    color: var(--piano-text-on-dark, #fff);
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
  }
  .gov__seats {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .gov__seats li {
    background: #1e1e1e;
    border: 1px solid #353534;
    border-radius: 8px;
    padding: 0.6rem 0.8rem;
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    align-items: center;
  }
  .gov__form {
    background: #1e1e1e;
    border: 1px solid #353534;
    border-radius: 8px;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .gov button {
    padding: 0.4rem 0.8rem;
    border: 1px solid #353534;
    border-radius: 8px;
    background: #1e1e1e;
    color: inherit;
    cursor: pointer;
  }
  .gov button:focus-visible {
    outline: 2px solid var(--piano-cyan, #00c1e6);
    outline-offset: 2px;
  }
  .gov button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .gov textarea {
    background: #121212;
    color: inherit;
    border: 1px solid #353534;
    border-radius: 8px;
    padding: 0.5rem;
    width: 100%;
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
