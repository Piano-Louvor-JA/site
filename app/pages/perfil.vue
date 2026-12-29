<script setup lang="ts">
  import { useFriendlyError } from '~/composables/useFriendlyError'
  /**
   * SPEC piano-site-area-membro v1.0.0 (frozen) — S2: perfil editável.
   * noindex (AC12). Edita whitelist (name/bio/github/instagram), avatar
   * (upload → media própria, AC4) e card Segurança (AC1b). Status visível
   * (pendente/aprovado/revisao + review_note, AC10).
   * i18n: rework QA t_8692d917 — strings extraídas p/ memberProfile.*
   */
  import { onMounted, onUnmounted, ref, watch } from 'vue'
  import { useMemberApi } from '~/composables/useMemberApi'

  definePageMeta({ layout: 'default' })

  const { t } = useI18n()

  useHead({
    title: t('memberProfile.title') + ' · Piano Louvor JA',
    meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  })

  const { getMe, patchMe, uploadAvatar, getAvatar, requestReset } = useMemberApi()
  const friendly = useFriendlyError()
  const { user } = useFirebaseAuth()

  const profile = ref<Record<string, unknown> | null>(null)
  const name = ref('')
  const bio = ref('')
  const github = ref('')
  const instagram = ref('')
  const loading = ref(true)
  const saving = ref(false)
  const savedMsg = ref('')
  const errorMsg = ref('')
  const resetSent = ref(false)

  const statusLabel = computed(() =>
    t(`memberProfile.status.${String(profile.value?.status ?? '')}`),
  )

  onMounted(async () => {
    try {
      const me = await getMe()
      profile.value = me as Record<string, unknown>
      name.value = String(me.name ?? '')
      bio.value = String(me.bio ?? '')
      github.value = String(me.github ?? '')
      instagram.value = String(me.instagram ?? '')
    } catch (e) {
      errorMsg.value = friendly(e)
    } finally {
      loading.value = false
    }
  })

  async function save() {
    saving.value = true
    savedMsg.value = ''
    errorMsg.value = ''
    try {
      const me = await patchMe({
        name: name.value,
        bio: bio.value || null,
        github: github.value || null,
        instagram: instagram.value || null,
      })
      profile.value = me as Record<string, unknown>
      savedMsg.value = t('memberProfile.saved')
    } catch (e) {
      errorMsg.value = friendly(e)
    } finally {
      saving.value = false
    }
  }

  async function onAvatarChange(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0]
    if (!file) return
    saving.value = true
    errorMsg.value = ''
    try {
      const { avatar_url } = await uploadAvatar(file)
      if (profile.value) profile.value.avatar_url = avatar_url
      savedMsg.value = t('memberProfile.avatarSaved')
    } catch (e) {
      errorMsg.value = friendly(e)
    } finally {
      saving.value = false
    }
  }

  async function changePassword() {
    resetSent.value = false
    try {
      await requestReset(String(user.value?.email ?? ''))
      resetSent.value = true
    } catch {
      errorMsg.value = t('memberProfile.errors.resetFailed')
    }
  }

  const avatarUrl = ref('')
  let avatarRequest = 0
  let objectUrl = ''
  function releaseAvatar() {
    if (objectUrl) URL.revokeObjectURL(objectUrl)
    objectUrl = ''
  }
  watch(
    () => profile.value?.avatar_url,
    async (value) => {
      const request = ++avatarRequest
      releaseAvatar()
      avatarUrl.value = ''
      if (typeof value !== 'string' || !value) return
      try {
        const source = await getAvatar(value)
        if (request !== avatarRequest) return
        if (typeof source !== 'string') {
          objectUrl = URL.createObjectURL(source)
          avatarUrl.value = objectUrl
        } else {
          avatarUrl.value = source
        }
      } catch {
        if (request === avatarRequest) errorMsg.value = t('memberProfile.errors.avatarLoad')
      }
    },
  )
  onUnmounted(() => {
    avatarRequest++
    releaseAvatar()
  })
</script>

<template>
  <div class="member-profile" data-testid="member-profile">
    <h1>{{ t('memberProfile.title') }}</h1>

    <p v-if="loading">
      {{ t('memberProfile.loading') }}
    </p>
    <p v-else-if="errorMsg && !profile" role="alert" data-testid="profile-error">
      {{ errorMsg }}
    </p>

    <template v-else>
      <p v-if="errorMsg" role="alert" data-testid="profile-error">
        {{ errorMsg }}
      </p>
      <p
        v-if="
          profile?.status &&
          ['pendente', 'aprovado', 'revisao', 'inativo'].includes(String(profile.status))
        "
        class="member-profile__status"
        :data-status="profile?.status"
        data-testid="profile-status"
      >
        {{ statusLabel }}
      </p>
      <p
        v-if="profile?.status === 'revisao' && profile?.review_note"
        class="member-profile__note"
        data-testid="profile-review-note"
      >
        {{ profile.review_note }}
      </p>

      <img
        v-if="avatarUrl"
        :src="avatarUrl"
        :alt="t('memberProfile.avatarAlt')"
        class="member-profile__avatar"
        data-testid="profile-avatar"
      />

      <form class="member-profile__form" @submit.prevent="save">
        <label for="profile-name">{{ t('memberProfile.name') }}</label>
        <input id="profile-name" v-model="name" data-testid="profile-name" />

        <label for="profile-bio">{{ t('memberProfile.bio') }}</label>
        <textarea id="profile-bio" v-model="bio" rows="3" data-testid="profile-bio" />

        <label for="profile-github">{{ t('memberProfile.github') }}</label>
        <input id="profile-github" v-model="github" data-testid="profile-github" />

        <label for="profile-instagram">{{ t('memberProfile.instagram') }}</label>
        <input id="profile-instagram" v-model="instagram" data-testid="profile-instagram" />

        <label for="profile-avatar">{{ t('memberProfile.avatarLabel') }}</label>
        <input
          id="profile-avatar"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          data-testid="profile-avatar-input"
          @change="onAvatarChange"
        />

        <button type="submit" :disabled="saving" data-testid="profile-save">
          {{ t('memberProfile.save') }}
        </button>
        <p v-if="savedMsg" data-testid="profile-saved">
          {{ savedMsg }}
        </p>
      </form>

      <section class="member-profile__security" data-testid="profile-security">
        <h2>{{ t('memberProfile.security') }}</h2>
        <button type="button" data-testid="profile-change-password" @click="changePassword">
          {{ t('memberProfile.changePassword') }}
        </button>
        <p v-if="resetSent" data-testid="profile-reset-sent">
          {{ t('memberProfile.resetSent') }}
        </p>
      </section>
    </template>
  </div>
</template>

<style scoped>
  .member-profile {
    max-width: 560px;
    margin: 0 auto;
    padding: 2rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    color: var(--site-text);
  }
  .member-profile__form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    background: var(--site-surface);
    border: 1px solid var(--site-border);
    border-radius: 12px;
    padding: 1.25rem;
  }
  .member-profile input,
  .member-profile textarea {
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--site-border);
    border-radius: 8px;
    background: var(--site-bg);
    color: var(--site-text);
    font: inherit;
  }
  .member-profile input:focus-visible,
  .member-profile textarea:focus-visible {
    outline: 2px solid var(--site-accent);
    outline-offset: 1px;
  }
  .member-profile button {
    align-self: flex-start;
    padding: 0.5rem 1.25rem;
    border: none;
    border-radius: 999px;
    background: var(--site-accent);
    color: var(--site-bg);
    font-weight: 700;
    cursor: pointer;
  }
  .member-profile button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .member-profile__security {
    background: var(--site-surface);
    border: 1px solid var(--site-border);
    border-radius: 12px;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .member-profile__status {
    align-self: flex-start;
    padding: 0.25rem 0.75rem;
    border-radius: 999px;
    background: var(--site-accent-soft);
    color: var(--site-accent-text);
    font-weight: 600;
  }
  .member-profile__note {
    color: var(--site-text-secondary);
  }
  .member-profile__avatar {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid var(--site-border);
  }
  @media (max-width: 640px) {
    .member-profile {
      padding: 1rem 0.75rem;
    }
    .member-profile button {
      align-self: stretch;
    }
  }
</style>
