<script setup lang="ts">
  /**
   * SPEC piano-site-area-membro v1.0.0 (frozen) — S1: login de membro.
   * NÃO-PÚBLICO (AC12): sem link na nav pública, noindex/nofollow.
   * Email+senha (A) + Google (C) + "esqueci minha senha" (AC1b).
   */
  import { ref, watchEffect } from 'vue'
  import { useMemberApi } from '~/composables/useMemberApi'

  definePageMeta({ layout: 'default' })

  useHead({
    title: 'Área de Membro · Piano Louvor JA',
    meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  })

  const { user, login, googleLogin } = useFirebaseAuth()
  const { requestReset } = useMemberApi()

  const email = ref('')
  const password = ref('')
  const loading = ref(false)
  const errorMsg = ref('')
  const resetSent = ref(false)

  async function submitLogin() {
    loading.value = true
    errorMsg.value = ''
    try {
      await login(email.value.trim(), password.value)
      await navigateTo('/minha-area')
    } catch (e) {
      errorMsg.value = traduzErro((e as Error).message)
    } finally {
      loading.value = false
    }
  }

  async function submitGoogle() {
    loading.value = true
    errorMsg.value = ''
    try {
      await googleLogin()
      await navigateTo('/minha-area')
    } catch (e) {
      errorMsg.value = traduzErro((e as Error).message)
    } finally {
      loading.value = false
    }
  }

  async function submitReset() {
    errorMsg.value = ''
    if (!email.value.trim()) {
      errorMsg.value = 'Informe seu e-mail para recuperar a senha.'
      return
    }
    try {
      await requestReset(email.value.trim())
      resetSent.value = true
    } catch {
      errorMsg.value = 'Não foi possível enviar o e-mail agora. Tente mais tarde.'
    }
  }

  function traduzErro(msg: string): string {
    if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
      return 'E-mail ou senha incorretos.'
    }
    if (msg.includes('too-many-requests')) {
      return 'Muitas tentativas. Aguarde alguns minutos.'
    }
    if (msg.includes('popup-closed')) {
      return 'Login com Google cancelado.'
    }
    return msg
  }

  // Já logado → direto pra área
  watchEffect(() => {
    if (user.value) navigateTo('/minha-area')
  })
</script>

<template>
  <div class="member-login" data-testid="member-login">
    <h1>Área de Membro</h1>
    <p class="member-login__hint">Acesso restrito a membros cadastrados da comunidade PIANO.</p>

    <form v-if="!resetSent" class="member-login__form" @submit.prevent="submitLogin">
      <label for="member-email">E-mail</label>
      <input
        id="member-email"
        v-model="email"
        type="email"
        autocomplete="email"
        required
        data-testid="member-email"
      />
      <label for="member-password">Senha</label>
      <input
        id="member-password"
        v-model="password"
        type="password"
        autocomplete="current-password"
        required
        data-testid="member-password"
      />
      <button type="submit" :disabled="loading" data-testid="member-submit">Entrar</button>
      <button
        type="button"
        class="member-login__google"
        :disabled="loading"
        data-testid="member-google"
        @click="submitGoogle"
      >
        Entrar com Google
      </button>
      <button
        type="button"
        class="member-login__reset"
        data-testid="member-reset"
        @click="submitReset"
      >
        Esqueci minha senha
      </button>
    </form>

    <p v-if="resetSent" data-testid="member-reset-sent" class="member-login__sent">
      Se houver conta para este e-mail, você receberá o link para definir a senha.
    </p>
    <p v-if="errorMsg" role="alert" data-testid="member-error" class="member-login__error">
      {{ errorMsg }}
    </p>
  </div>
</template>

<style scoped>
  .member-login {
    max-width: 420px;
    margin: 0 auto;
    padding: 2rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .member-login__form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .member-login__google {
    background: #fff;
    color: #1f2937;
    border: 1px solid #d1d5db;
  }
  .member-login__reset {
    background: none;
    border: none;
    text-decoration: underline;
    cursor: pointer;
  }
  .member-login__error {
    color: #dc2626;
  }
</style>
