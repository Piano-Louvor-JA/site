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
    type GovernanceAlert,
    type GovernanceOverview,
    type RoleAction,
    type Transparency,
  } from '~/composables/useGovernanceApi'
  import { useCommunityRoles } from '~/composables/useCommunityRoles'

  definePageMeta({ layout: 'admin', middleware: ['auth', 'community-role'] })

  const { t, te, locale } = useI18n()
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
  // A API opera papel por e-mail (overview não expõe e-mail de GM): admin informa.
  const email = ref('')
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const submitting = ref(false)

  const max = computed(() => overview.value?.seats.total ?? 12)
  const seatSlots = computed(() => {
    const gms = overview.value?.gms.filter((g) => g.status !== 'revoked') ?? []
    return Array.from({ length: max.value }, (_, i) => gms[i] ?? null)
  })
  const reasonOk = computed(() => reason.value.trim().length >= MIN_GOVERNANCE_REASON)
  const emailOk = computed(() => EMAIL_RE.test(email.value.trim()))
  // R1: aviso diagnóstico — acesso admin do site SEM papel admin na comunidade
  const incoherent = computed(() => !roles.isAdmin.value)

  /** ISO cru → data local legível; valor inválido/ausente cai em "—" (nunca ISO cru). */
  function fmtDate(iso: string | null | undefined): string {
    if (!iso) return '—'
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return '—'
    return new Intl.DateTimeFormat(String(locale?.value ?? 'pt-BR'), {
      dateStyle: 'medium',
    }).format(d)
  }

  const alertKey = (a: GovernanceAlert): string =>
    `${a.code}:${(a.detail as { user_id?: number } | undefined)?.user_id ?? ''}`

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
    email.value = ''
    feedback.value = null
  }

  async function confirm() {
    if (!pending.value || !reasonOk.value || !emailOk.value || submitting.value) return
    submitting.value = true
    try {
      await api.changeRole({
        email: email.value.trim(),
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

    <p v-if="loading">
      {{ t('moderation.common.loading') }}
    </p>
    <p v-else-if="unavailable" data-testid="gov-unavailable">
      {{ t('moderation.governance.unavailable') }}
    </p>

    <template v-else-if="overview">
      <h2>
        {{
          t('moderation.governance.seats', {
            used: overview.seats.occupied,
            max: overview.seats.total,
          })
        }}
      </h2>
      <ol class="gov__seats">
        <li
          v-for="(gm, i) in seatSlots"
          :key="i"
          :data-testid="gm ? `seat-${gm.user_id}` : 'seat-vacant'"
        >
          <template v-if="gm">
            <strong>{{ gm.display_name || `#${gm.user_id}` }}</strong>
            · {{ gm.status }} ·
            {{ t('moderation.governance.term', { date: fmtDate(gm.term_end) }) }} ·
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
          {{ t('moderation.governance.emailLabel') }}
          <input v-model="email" type="email" data-testid="gov-email" autocomplete="off" />
        </label>
        <label>
          {{ t('moderation.governance.reason') }}
          <textarea v-model="reason" data-testid="gov-reason" rows="3" />
        </label>
        <button
          type="submit"
          data-testid="gov-confirm"
          :disabled="!reasonOk || !emailOk || submitting"
        >
          {{ t('moderation.common.confirm') }}
        </button>
        <button type="button" @click="pending = null">
          {{ t('moderation.common.cancel') }}
        </button>
      </form>

      <section data-testid="gov-alerts">
        <h2>{{ t('moderation.governance.alerts') }}</h2>
        <ul>
          <li v-for="a in overview.alerts" :key="alertKey(a)">
            {{ a.code }}
          </li>
        </ul>
      </section>
    </template>

    <section v-if="transparency" data-testid="gov-transparency">
      <h2>{{ t('moderation.governance.transparency') }}</h2>
      <p>
        {{ transparency.reports_total }} · {{ transparency.kept }} · {{ transparency.removed }} ·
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
  .gov input,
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
