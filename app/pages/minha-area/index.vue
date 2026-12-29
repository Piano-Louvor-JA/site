<script setup lang="ts">
  import { useFriendlyError } from '~/composables/useFriendlyError'
  /**
   * SPEC piano-site-area-membro v1.0.0 (frozen) — S3: home por papel.
   * Cards por role (tester/developer/comum) — SEM acesso admin (F4).
   * noindex (AC12).
   * i18n: rework QA t_8692d917 — strings extraídas p/ memberArea.*
   */
  import { onMounted, ref } from 'vue'
  import { useMemberApi } from '~/composables/useMemberApi'
  import { useCommunityRoles } from '~/composables/useCommunityRoles'
  import StrikeBanner from '~/components/moderation/StrikeBanner.vue'

  definePageMeta({ layout: 'default' })

  const { t } = useI18n()

  useHead({
    title: t('memberArea.title') + ' · Piano Louvor JA',
    meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  })

  const { getMe } = useMemberApi()
  const friendly = useFriendlyError()
  const communityRoles = useCommunityRoles()
  const route = useRoute()
  // F5 RF-0.5: entradas só com papel de comunidade (a barreira real é o 403 da API)
  const canGm = computed(() => communityRoles.isModerator.value)
  const canGovernance = computed(() => communityRoles.isAdmin.value)
  const accessDenied = computed(() => route?.query?.acesso === 'negado')
  const { logout } = useFirebaseAuth()

  const roles = ref<string[]>([])
  const status = ref('')
  const loading = ref(true)
  const errorMsg = ref('')

  onMounted(async () => {
    try {
      void communityRoles.ensure()
      const me = await getMe()
      roles.value = Array.isArray(me.roles) ? (me.roles as string[]) : []
      status.value = String(me.status ?? '')
    } catch (e) {
      errorMsg.value = friendly(e)
    } finally {
      loading.value = false
    }
  })

  const isTester = computed(() => roles.value.includes('tester'))
  const isDeveloper = computed(() => roles.value.includes('dev'))

  const BUILDS = computed(() => [
    { label: t('memberArea.tester.builds.linux'), url: '/download#linux' },
    { label: t('memberArea.tester.builds.windows'), url: '/download#windows' },
    { label: t('memberArea.tester.builds.android'), url: '/download#android' },
  ])
  const REPOS = [
    { label: 'pianolouvorja/app', url: 'https://github.com/Piano-Louvor-JA/app' },
    { label: 'pianolouvorja/site', url: 'https://github.com/Piano-Louvor-JA/site' },
    { label: 'pianolouvorja/api', url: 'https://github.com/Piano-Louvor-JA/api' },
  ]
</script>

<template>
  <div class="member-area" data-testid="member-area">
    <h1>{{ t('memberArea.title') }}</h1>
    <p v-if="accessDenied" role="alert" data-testid="member-area-denied">
      {{ t('moderation.nav.denied') }}
    </p>
    <p v-if="loading">
      {{ t('memberArea.loading') }}
    </p>
    <p v-else-if="errorMsg" role="alert" data-testid="member-area-error">
      {{ errorMsg }}
    </p>

    <template v-else>
      <p v-if="status === 'pendente'" data-testid="member-area-pending">
        {{ t('memberArea.pending') }}
      </p>
      <i18n-t
        v-if="status === 'revisao'"
        keypath="memberArea.revisao"
        tag="p"
        data-testid="member-area-revisao"
      >
        <template #perfil>
          <NuxtLink to="/perfil">{{ t('memberArea.nav.profile') }}</NuxtLink>
        </template>
      </i18n-t>

      <section v-if="isTester" class="member-area__card" data-testid="member-area-tester">
        <h2>{{ t('memberArea.tester.title') }}</h2>
        <ul>
          <li v-for="b in BUILDS" :key="b.url">
            <NuxtLink :to="b.url">{{ b.label }}</NuxtLink>
          </li>
        </ul>
        <NuxtLink to="/testers" class="member-area__cta" data-testid="member-area-report">
          {{ t('memberArea.tester.report') }}
        </NuxtLink>
      </section>

      <section v-if="isDeveloper" class="member-area__card" data-testid="member-area-developer">
        <h2>{{ t('memberArea.developer.title') }}</h2>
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
        <h2>{{ t('memberArea.comum.title') }}</h2>
        <p>{{ t('memberArea.comum.text') }}</p>
      </section>

      <nav class="member-area__nav">
        <NuxtLink to="/perfil" data-testid="member-area-profile-link">
          {{ t('memberArea.nav.profile') }}
        </NuxtLink>
        <button type="button" data-testid="member-area-logout-link" @click="logout('/login')">
          {{ t('memberArea.nav.logout') }}
        </button>
      </nav>
    </template>

    <StrikeBanner />

    <section
      v-if="canGm || canGovernance"
      class="member-area__card"
      data-testid="member-area-moderation"
    >
      <h2>{{ t('moderation.nav.gm') }}</h2>
      <NuxtLink v-if="canGm" to="/minha-area/gm" data-testid="member-area-gm">
        {{ t('moderation.nav.gm') }}
      </NuxtLink>
      <NuxtLink v-if="canGovernance" to="/admin/governanca" data-testid="member-area-governance">
        {{ t('moderation.nav.governance') }}
      </NuxtLink>
    </section>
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
    color: var(--site-text);
  }
  .member-area__card {
    background: var(--site-surface);
    border: 1px solid var(--site-border);
    border-radius: 12px;
    padding: 1.25rem;
  }
  .member-area__card ul {
    list-style: none;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .member-area a {
    color: var(--site-accent-text);
  }
  .member-area a.member-area__cta {
    display: inline-block;
    margin-top: 0.75rem;
    padding: 0.5rem 1.25rem;
    border-radius: 999px;
    background: var(--site-accent);
    color: var(--site-bg);
    font-weight: 700;
    text-decoration: none;
  }
  .member-area__nav {
    display: flex;
    gap: 1rem;
    align-items: center;
  }
  .member-area__nav button {
    padding: 0.5rem 1.25rem;
    border: 1px solid var(--site-border);
    border-radius: 999px;
    background: transparent;
    color: var(--site-text);
    cursor: pointer;
  }
  @media (max-width: 640px) {
    .member-area {
      padding: 1rem 0.75rem;
    }
    .member-area__nav {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
