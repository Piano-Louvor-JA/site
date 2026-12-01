<script setup lang="ts">
  /**
   * SPEC piano-site-area-membro v1.0.0 (frozen) — S2: perfil editável.
   * noindex (AC12). Edita whitelist (name/bio/github/instagram), avatar
   * (upload → media própria, AC4) e card Segurança (AC1b). Status visível
   * (pendente/aprovado/revisao + review_note, AC10).
   */
  import { onMounted, onUnmounted, ref, watch } from 'vue'
  import { useMemberApi } from '~/composables/useMemberApi'

  definePageMeta({ layout: 'default' })

  useHead({
    title: 'Meu Perfil · Piano Louvor JA',
    meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  })

  const { getMe, patchMe, uploadAvatar, getAvatar, requestReset } = useMemberApi()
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

  const STATUS_LABEL: Record<string, string> = {
    pendente: 'Seu cadastro está pendente de aprovação.',
    aprovado: 'Cadastro aprovado — você aparece no roster da comunidade.',
    revisao: 'Um administrador pediu revisão do seu perfil.',
    inativo: 'Cadastro inativo.',
  }

  const statusLabel = computed(() => STATUS_LABEL[String(profile.value?.status ?? '')] ?? '')

  onMounted(async () => {
    try {
      const me = await getMe()
      profile.value = me as Record<string, unknown>
      name.value = String(me.name ?? '')
      bio.value = String(me.bio ?? '')
      github.value = String(me.github ?? '')
      instagram.value = String(me.instagram ?? '')
    } catch (e) {
      errorMsg.value = (e as Error).message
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
      savedMsg.value = 'Perfil salvo!'
    } catch (e) {
      errorMsg.value = (e as Error).message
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
      savedMsg.value = 'Avatar atualizado!'
    } catch (e) {
      errorMsg.value = (e as Error).message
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
      errorMsg.value = 'Não foi possível enviar o e-mail agora.'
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
        if (request === avatarRequest) errorMsg.value = 'Não foi possível carregar o avatar.'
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
    <h1>Meu Perfil</h1>

    <p v-if="loading">Carregando…</p>
    <p v-else-if="errorMsg && !profile" role="alert" data-testid="profile-error">
      {{ errorMsg }}
    </p>

    <template v-else>
      <p v-if="errorMsg" role="alert" data-testid="profile-error">
        {{ errorMsg }}
      </p>
      <p
        v-if="statusLabel"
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
        alt="Seu avatar"
        class="member-profile__avatar"
        data-testid="profile-avatar"
      />

      <form class="member-profile__form" @submit.prevent="save">
        <label for="profile-name">Nome</label>
        <input id="profile-name" v-model="name" data-testid="profile-name" />

        <label for="profile-bio">Bio</label>
        <textarea id="profile-bio" v-model="bio" rows="3" data-testid="profile-bio" />

        <label for="profile-github">GitHub</label>
        <input id="profile-github" v-model="github" data-testid="profile-github" />

        <label for="profile-instagram">Instagram</label>
        <input id="profile-instagram" v-model="instagram" data-testid="profile-instagram" />

        <label for="profile-avatar">Avatar (JPG/PNG/WebP até 2MB)</label>
        <input
          id="profile-avatar"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          data-testid="profile-avatar-input"
          @change="onAvatarChange"
        />

        <button type="submit" :disabled="saving" data-testid="profile-save">Salvar</button>
        <p v-if="savedMsg" data-testid="profile-saved">
          {{ savedMsg }}
        </p>
      </form>

      <section class="member-profile__security" data-testid="profile-security">
        <h2>Segurança</h2>
        <button type="button" data-testid="profile-change-password" @click="changePassword">
          Alterar senha
        </button>
        <p v-if="resetSent" data-testid="profile-reset-sent">
          Você receberá um e-mail para definir uma nova senha.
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
  }
  .member-profile__form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .member-profile__status[data-status='revisao'] {
    background: #fef3c7;
    padding: 0.5rem;
    border-radius: 6px;
  }
  .member-profile__note {
    color: #92400e;
  }
  .member-profile__avatar {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    object-fit: cover;
  }
</style>
