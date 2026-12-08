<script setup lang="ts">
  /**
   * SPEC piano-site-area-membro v1.0.0 (frozen) — S3: home por papel.
   * Cards por role (tester/developer/comum) — SEM acesso admin (F4).
   * noindex (AC12).
   */
  import { onMounted, ref } from 'vue'
  import { useMemberApi } from '~/composables/useMemberApi'

  definePageMeta({ layout: 'default' })

  useHead({
    title: 'Minha Área · Piano Louvor JA',
    meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  })

  const { getMe } = useMemberApi()
  const { logout } = useFirebaseAuth()

  const roles = ref<string[]>([])
  const status = ref('')
  const loading = ref(true)
  const errorMsg = ref('')

  onMounted(async () => {
    try {
      const me = await getMe()
      roles.value = Array.isArray(me.roles) ? (me.roles as string[]) : []
      status.value = String(me.status ?? '')
    } catch (e) {
      errorMsg.value = (e as Error).message
    } finally {
      loading.value = false
    }
  })

  const isTester = computed(() => roles.value.includes('tester'))
  const isDeveloper = computed(() => roles.value.includes('dev'))

  const BUILDS = [
    { label: 'AppImage Linux x64', url: '/download#linux' },
    { label: 'EXE Portable Windows', url: '/download#windows' },
    { label: 'APK Android', url: '/download#android' },
  ]
  const REPOS = [
    { label: 'pianolouvorja/app', url: 'https://github.com/Piano-Louvor-JA/app' },
    { label: 'pianolouvorja/site', url: 'https://github.com/Piano-Louvor-JA/site' },
    { label: 'pianolouvorja/api', url: 'https://github.com/Piano-Louvor-JA/api' },
  ]
</script>

<template>
  <div class="member-area" data-testid="member-area">
    <h1>Minha Área</h1>
    <p v-if="loading">Carregando…</p>
    <p v-else-if="errorMsg" role="alert" data-testid="member-area-error">
      {{ errorMsg }}
    </p>

    <template v-else>
      <p v-if="status === 'pendente'" data-testid="member-area-pending">
        Seu cadastro está pendente de aprovação — os cards completos liberam após a aprovação.
      </p>
      <p v-if="status === 'revisao'" data-testid="member-area-revisao">
        Revise seu <NuxtLink to="/perfil">perfil</NuxtLink> conforme o pedido do administrador.
      </p>

      <section v-if="isTester" class="member-area__card" data-testid="member-area-tester">
        <h2>Testes</h2>
        <ul>
          <li v-for="b in BUILDS" :key="b.url">
            <NuxtLink :to="b.url">{{ b.label }}</NuxtLink>
          </li>
        </ul>
        <NuxtLink to="/testers" class="member-area__cta" data-testid="member-area-report">
          Enviar relato de teste
        </NuxtLink>
      </section>

      <section v-if="isDeveloper" class="member-area__card" data-testid="member-area-developer">
        <h2>Desenvolvimento</h2>
        <ul>
          <li v-for="r in REPOS" :key="r.url">
            <a :href="r.url" target="_blank" rel="noopener">{{ r.label }}</a>
          </li>
        </ul>
      </section>

      <section
        v-if="!isTester && !isDeveloper"
        class="member-area__card"
        data-testid="member-area-comum"
      >
        <h2>Bem-vindo(a)!</h2>
        <p>Explore o site e, se quiser testar builds, candidate-se a testador.</p>
      </section>

      <nav class="member-area__nav">
        <NuxtLink to="/perfil" data-testid="member-area-profile-link">Meu perfil</NuxtLink>
        <button type="button" data-testid="member-area-logout-link" @click="logout('/login')">
          Sair
        </button>
      </nav>
    </template>
  </div>
</template>

<style scoped>
  .member-area {
    max-width: 720px;
    margin: 0 auto;
    padding: 2rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .member-area__card {
    border: 1px solid #e5e7eb;
    border-radius: 10px;
    padding: 1rem;
  }
  .member-area__cta {
    display: inline-block;
    margin-top: 0.5rem;
    font-weight: 600;
  }
</style>
