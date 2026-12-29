<script setup lang="ts">
  import { useFriendlyError } from '~/composables/useFriendlyError'
  /**
   * SPEC piano-site-area-membro v1.0.0 (frozen) — S1: login de membro.
   * NÃO-PÚBLICO (AC12): sem link na nav pública, noindex/nofollow.
   * Email+senha (A) + Google (C) + "esqueci minha senha" (AC1b).
   */
  import { ref, watchEffect } from 'vue'
  import { useMemberApi } from '~/composables/useMemberApi'

  definePageMeta({ layout: 'default' })

  const { t } = useI18n()
  const friendly = useFriendlyError()

  useHead({
    title: t('memberLogin.title') + ' · Piano Louvor JA',
    meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  })

  const { user, login, googleLogin } = useFirebaseAuth()
  const { requestReset } = useMemberApi()

  const email = ref('')
  const password = ref('')
  const showPassword = ref(false)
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
      errorMsg.value = t('memberLogin.errors.emailRequired')
      return
    }
    try {
      await requestReset(email.value.trim())
      resetSent.value = true
    } catch {
      errorMsg.value = t('memberLogin.errors.resetFailed')
    }
  }

  function traduzErro(msg: string): string {
    if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
      return t('memberLogin.errors.invalid')
    }
    if (msg.includes('too-many-requests')) {
      return t('memberLogin.errors.rate')
    }
    if (msg.includes('popup-closed')) {
      return t('memberLogin.errors.googleCancelled')
    }
    // Não reconhecido: devmode mostra o cru; produção, amigável (cru vai à telemetria).
    return friendly(new Error(msg))
  }

  // Já logado → direto pra área
  watchEffect(() => {
    if (user.value) navigateTo('/minha-area')
  })
</script>

<template>
  <div class="member-login" data-testid="member-login">
    <div class="member-login__card">
      <div class="member-login__header">
        <img src="/brand/logo-louvor-ja.svg" alt="Louvor JA" class="member-login__logo" />
        <h1>{{ $t('memberLogin.title') }}</h1>
        <p class="member-login__hint">
          {{ $t('memberLogin.hint') }}
        </p>
      </div>

      <form v-if="!resetSent" class="member-login__form" @submit.prevent="submitLogin">
        <div class="member-login__field">
          <label for="member-email">{{ $t('memberLogin.email') }}</label>
          <input
            id="member-email"
            v-model="email"
            type="email"
            autocomplete="email"
            :placeholder="$t('memberLogin.emailPlaceholder')"
            required
            data-testid="member-email"
          />
        </div>
        <div class="member-login__field">
          <label for="member-password">{{ $t('memberLogin.password') }}</label>
          <div class="member-login__password">
            <input
              id="member-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="••••••••"
              required
              data-testid="member-password"
            />
            <button
              type="button"
              class="member-login__toggle"
              :aria-label="
                showPassword ? $t('memberLogin.hidePassword') : $t('memberLogin.showPassword')
              "
              :title="
                showPassword ? $t('memberLogin.hidePassword') : $t('memberLogin.showPassword')
              "
              @click="showPassword = !showPassword"
            >
              <i class="ti" :class="showPassword ? 'ti-eye-off' : 'ti-eye'" aria-hidden="true" />
            </button>
          </div>
        </div>
        <button
          type="submit"
          class="member-login__btn"
          :disabled="loading"
          data-testid="member-submit"
        >
          {{ loading ? $t('memberLogin.submitting') : $t('memberLogin.submit') }}
        </button>
        <div class="member-login__divider">
          <span>{{ $t('memberLogin.or') }}</span>
        </div>
        <button
          type="button"
          class="member-login__google"
          :disabled="loading"
          data-testid="member-google"
          @click="submitGoogle"
        >
          <i class="ti ti-brand-google" aria-hidden="true" />
          {{ $t('memberLogin.google') }}
        </button>
        <button
          type="button"
          class="member-login__reset"
          data-testid="member-reset"
          @click="submitReset"
        >
          {{ $t('memberLogin.reset') }}
        </button>
      </form>

      <div v-if="resetSent" class="member-login__sent" data-testid="member-reset-sent">
        <i class="ti ti-mail-check" aria-hidden="true" />
        <p>{{ $t('memberLogin.resetSent') }}</p>
      </div>
      <p v-if="errorMsg" role="alert" data-testid="member-error" class="member-login__error">
        {{ errorMsg }}
      </p>

      <NuxtLink to="/" class="member-login__back">{{ $t('memberLogin.back') }}</NuxtLink>
    </div>
  </div>
</template>

<style scoped>
  .member-login {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem 1rem;
    background: var(--site-bg);
  }
  .member-login__card {
    width: 100%;
    max-width: 420px;
    background: var(--site-surface);
    border: 1px solid var(--site-border);
    border-radius: 12px;
    padding: 2.5rem 2rem;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.35);
  }
  .member-login__header {
    text-align: center;
    margin-bottom: 1.75rem;
  }
  .member-login__logo {
    height: 2.5rem;
    width: auto;
    margin-bottom: 0.75rem;
  }
  .member-login__header h1 {
    font-size: 1.5rem;
    font-weight: 700;
    margin: 0 0 0.25rem;
    color: var(--site-accent);
  }
  .member-login__hint {
    font-size: 0.875rem;
    color: var(--site-text-secondary);
    margin: 0;
  }
  .member-login__form {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }
  .member-login__field {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .member-login__field label {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--site-text);
  }
  .member-login__field input {
    padding: 0.75rem 1rem;
    background: var(--site-card);
    border: 1px solid var(--site-border);
    border-radius: 8px;
    color: var(--site-text);
    font-size: 0.9375rem;
    transition: border-color 0.15s;
  }
  .member-login__field input::placeholder {
    color: var(--site-text-muted);
  }
  .member-login__field input:focus {
    outline: none;
    border-color: var(--site-accent);
  }
  .member-login__field input:disabled {
    opacity: 0.5;
  }
  .member-login__password {
    position: relative;
    display: flex;
    align-items: center;
  }
  .member-login__password input {
    width: 100%;
    padding-right: 2.75rem;
  }
  .member-login__toggle {
    position: absolute;
    right: 0.5rem;
    background: none;
    border: none;
    color: var(--site-text-muted);
    cursor: pointer;
    padding: 0.25rem;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: color 0.15s;
  }
  .member-login__toggle:hover {
    color: var(--site-accent);
  }
  .member-login__toggle i {
    font-size: 1.125rem;
  }
  .member-login__btn {
    padding: 0.75rem 1rem;
    background: var(--site-accent);
    color: var(--site-bg);
    border: none;
    border-radius: 8px;
    font-size: 0.9375rem;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.15s;
  }
  .member-login__btn:hover:not(:disabled) {
    background: var(--site-accent-hover);
  }
  .member-login__btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .member-login__divider {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    color: var(--site-text-muted);
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .member-login__divider::before,
  .member-login__divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--site-border-subtle);
  }
  .member-login__google {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    background: var(--site-card);
    color: var(--site-text);
    border: 1px solid var(--site-border);
    border-radius: 8px;
    font-size: 0.9375rem;
    font-weight: 600;
    cursor: pointer;
    transition:
      border-color 0.15s,
      background 0.15s;
  }
  .member-login__google:hover:not(:disabled) {
    border-color: var(--site-accent);
  }
  .member-login__google:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .member-login__reset {
    display: block;
    text-align: center;
    background: none;
    border: none;
    color: var(--site-text-secondary);
    font-size: 0.8125rem;
    cursor: pointer;
    padding: 0.5rem 0;
    text-decoration: none;
    transition: color 0.15s;
  }
  .member-login__reset:hover {
    color: var(--site-accent);
  }
  .member-login__sent {
    text-align: center;
    padding: 1rem 0;
    color: var(--site-text);
    font-size: 0.9rem;
  }
  .member-login__sent i {
    font-size: 2.25rem;
    color: var(--site-accent);
  }
  .member-login__error {
    background: rgba(239, 68, 68, 0.1);
    border: 1px solid rgba(239, 68, 68, 0.3);
    color: #fca5a5;
    padding: 0.625rem 0.875rem;
    border-radius: 8px;
    font-size: 0.8125rem;
    margin: 0.75rem 0 0;
  }
  .member-login__back {
    display: block;
    text-align: center;
    margin-top: 1.5rem;
    font-size: 0.8125rem;
    color: var(--site-text-secondary);
    text-decoration: none;
    transition: color 0.15s;
  }
  .member-login__back:hover {
    color: var(--site-accent);
  }
</style>
