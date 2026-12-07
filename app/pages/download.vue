<script setup lang="ts">
  import { siteConfig } from '~/data/site'
  import { useInstallsCount } from '~/composables/useInstallsCount'
  import {
    ALT_INSTALL_MATCHERS,
    matchAssets,
    type AllDownloadsResponse,
    type CategoryResult,
    type RawReleaseAsset,
  } from '~/utils/downloads'
  import { detectArch, detectDevice } from '~/utils/device-detection'

  const { t } = useI18n()
  const localePath = useLocalePath()

  useSeoMeta({
    title: () => t('download.metaTitle'),
    description: () => t('download.metaDescription'),
  })

  // Server-side proxy avoids GitHub API rate limits on client
  interface GithubAsset {
    name: string
    browser_download_url: string
    size: number
  }

  interface GithubRelease {
    tag_name: string
    assets: GithubAsset[]
  }

  const latestTag = ref<string | null>(null)
  const downloadUrls = ref<Record<string, string>>({})
  const fetchError = ref(false)

  // Assets brutos da latest release — alimentam os matchers alternativos
  // (SPEC-download-alternativos-v1.1.0, RF-02).
  const releaseAssets = ref<RawReleaseAsset[]>([])

  // Dynamic downloads from all-downloads endpoint
  const allDownloads = ref<AllDownloadsResponse | null>(null)
  const tvData = computed<CategoryResult>(
    () => allDownloads.value?.tv ?? { repo: 'palco-receiver', tag: null, assets: {} },
  )
  const mobileData = computed<CategoryResult>(
    () => allDownloads.value?.mobile ?? { repo: 'apk', tag: null, assets: {} },
  )

  // Detect OS client-side only to avoid hydration mismatch.
  // Uses the shared device-detection util so Android phones (whose UA
  // contains "Linux") are NOT misclassified as desktop Linux.
  const detectedOs = ref<'linux' | 'windows' | 'macos' | null>(null)
  const detectedArch = ref<'arm64' | 'x64'>('x64')
  const detectedMobilePlatform = ref<'android' | 'ios' | null>(null)

  // Instalações em tempo real (GitHub) — fallback silencioso, badge só aparece com total > 0.
  const { installsNum, installsRaw, load: loadInstalls } = useInstallsCount()
  const voidbrIso = ref<VoidbrIsoData | null>(null)

  interface VoidbrIsoData {
    available: boolean
    fileName: string | null
    url: string | null
    sizeBytes: number | null
    builtAt: string | null
  }

  onMounted(async () => {
    const device = detectDevice(navigator.userAgent)
    if (device.category === 'desktop') {
      detectedOs.value =
        device.platform === 'macos'
          ? 'macos'
          : device.platform === 'windows'
            ? 'windows'
            : device.platform === 'linux'
              ? 'linux'
              : null
    } else if (device.category === 'mobile') {
      detectedMobilePlatform.value =
        device.platform === 'android' ? 'android' : device.platform === 'ios' ? 'ios' : null
    }

    // Arquitetura da CPU (arm64 vs x64) — client-only, async via userAgentData.
    // Mac UA não expõe arch real; userAgentData sim (Chromium). Safari/Firefox
    // caem no default x64 com link alternativo sempre visível.
    detectedArch.value = await detectArch()

    // Instalações (total dinâmico do ecossistema)
    loadInstalls()

    // Fetch latest release via server proxy (token-backed, no rate limit)
    try {
      const res = await fetch('/api/github/latest-app-release')
      if (!res.ok) throw new Error('Failed to fetch release')
      const data: GithubRelease = await res.json()
      latestTag.value = data.tag_name
      releaseAssets.value = data.assets

      for (const asset of data.assets) {
        const name = asset.name.toLowerCase()
        if (name.endsWith('.appimage')) {
          if (name.includes('arm64')) {
            downloadUrls.value['linux-arm64'] = asset.browser_download_url
          } else {
            downloadUrls.value['linux-x64'] = asset.browser_download_url
          }
        } else if (name.endsWith('.exe')) {
          // RF-03 (SPEC v1.1.0): excluir o portátil — o card recomendado do
          // Windows linka SOMENTE o instalador (Setup NSIS).
          if (name.includes('portable')) continue
          downloadUrls.value.windows = asset.browser_download_url
        } else if (name.endsWith('.dmg')) {
          if (name.includes('arm64')) {
            downloadUrls.value['macos-arm64'] = asset.browser_download_url
          } else {
            downloadUrls.value['macos-x64'] = asset.browser_download_url
          }
        }
      }
    } catch {
      fetchError.value = true
    }

    // ISO VoidBR (não-bloqueante, independente)
    fetch('/api/github/voidbr-iso')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        voidbrIso.value = d
      })
      .catch(() => {
        voidbrIso.value = null
      })

    // Fetch TV + Mobile downloads (non-blocking, independent)
    fetch('/api/github/all-downloads')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch all downloads')
        return res.json() as Promise<AllDownloadsResponse>
      })
      .then((data) => {
        allDownloads.value = data
      })
      .catch(() => {
        // Silently fall back to empty (components show "coming soon")
      })
  })

  const desktopCards = computed(() => [
    {
      os:
        detectedOs.value === 'linux'
          ? detectedArch.value === 'arm64'
            ? ('linux-arm64' as const)
            : ('linux-x64' as const)
          : ('linux-x64' as const),
      icon: '',
      i18nPrefix: 'download.desktop.linux',
      recommended: detectedOs.value === 'linux',
      requiresDiskSpace: true,
      available: !!downloadUrls.value['linux-x64'] || !!downloadUrls.value['linux-arm64'],
    },
    {
      os: 'windows' as const,
      icon: 'ti-brand-windows',
      i18nPrefix: 'download.desktop.windows',
      recommended: detectedOs.value === 'windows',
      requiresDiskSpace: true,
      available: !!downloadUrls.value.windows,
    },
    {
      os:
        detectedOs.value === 'macos'
          ? detectedArch.value === 'arm64'
            ? ('macos-arm64' as const)
            : ('macos-x64' as const)
          : ('macos-x64' as const),
      icon: 'ti-brand-apple',
      i18nPrefix: 'download.desktop.macos',
      recommended: detectedOs.value === 'macos',
      requiresDiskSpace: true,
      available: !!downloadUrls.value['macos-x64'] || !!downloadUrls.value['macos-arm64'],
    },
  ])

  // Outras formas de instalar (SPEC v1.1.0 RF-01/RF-02):
  // matchers puros sobre os assets da latest release, agrupados por
  // plataforma. Lojas FORA desta iteração (emenda v1.1.0).
  const altDownloads = computed(() => matchAssets(releaseAssets.value, ALT_INSTALL_MATCHERS))

  const ALT_GROUPS: { key: 'linux' | 'windows' | 'macos'; items: string[] }[] = [
    {
      key: 'linux',
      items: [
        'deb-x64',
        'deb-arm64',
        'rpm-x64',
        'rpm-arm64',
        'pacman-x64',
        'pacman-arm64',
        'targz-x64',
        'targz-arm64',
        'snap',
        'flatpak',
      ],
    },
    { key: 'windows', items: ['win-portable', 'win-appx'] },
    { key: 'macos', items: ['mac-zip'] },
  ]
</script>

<template>
  <div class="download-page">
    <!-- Hero -->
    <section class="download-hero">
      <div class="download-hero__container">
        <span class="download-hero__eyebrow">{{ $t('download.heroEyebrow') }}</span>
        <span
          v-if="installsRaw > 0"
          data-testid="download-installs-badge"
          class="download-hero__eyebrow download-hero__eyebrow--installs"
        >
          {{ $t('stats.installs') }}: {{ installsNum }}
        </span>
        <h1 class="download-hero__title">
          {{ $t('download.heroTitle') }}
        </h1>
        <p class="download-hero__subtitle">
          {{ $t('download.heroSubtitle') }}
        </p>
        <div class="download-hero__actions">
          <a :href="siteConfig.appUrl" class="download-hero__btn download-hero__btn--primary">
            <i class="ti ti-world" aria-hidden="true" />
            {{ $t('download.heroWebCta') }}
          </a>
          <a
            href="https://github.com/Piano-Louvor-JA/app"
            class="download-hero__btn download-hero__btn--secondary"
            target="_blank"
            rel="noopener noreferrer"
          >
            <i class="ti ti-brand-github" aria-hidden="true" />
            {{ $t('download.heroGithubCta') }}
          </a>
        </div>
      </div>
    </section>

    <!-- Desktop Native -->
    <section class="download-section">
      <div class="download-section__container">
        <div class="download-section__header">
          <span class="download-section__badge">{{ $t('download.desktop.badge') }}</span>
          <h2 class="download-section__title">
            {{ $t('download.desktop.title') }}
          </h2>
          <p class="download-section__desc">
            {{ $t('download.desktop.description') }}
          </p>
        </div>

        <!-- Platform cards -->
        <div class="download-cards">
          <div
            v-for="card in desktopCards"
            :key="card.os"
            class="download-card"
            :class="{
              'download-card--recommended': card.recommended,
              'download-card--disabled': !card.available,
            }"
          >
            <span v-if="card.recommended && card.available" class="download-card__badge">
              <i class="ti ti-star" aria-hidden="true" />
              {{ $t('download.desktop.badge') }}
            </span>
            <span v-if="!card.available" class="download-card__badge download-card__badge--soon">
              <i class="ti ti-clock" aria-hidden="true" />
              Em breve
            </span>
            <div class="download-card__header">
              <!-- Tux (Linux) via SVG inline - ti-brand-tux nao existe no Tabler -->
              <svg
                v-if="card.os.startsWith('linux')"
                class="download-card__icon download-card__icon--svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12.504 0c-.155 0-.315.008-.48.021-4.226.333-3.105 4.807-3.17 6.298-.076 1.092-.3 1.953-1.05 3.02-.885 1.051-2.127 2.75-2.716 4.521-.278.832-.41 1.684-.287 2.489a.424.424 0 0 0-.11.135c-.26.268-.45.6-.663.839-.199.199-.485.267-.797.4-.313.136-.658.269-.864.68-.09.189-.136.394-.132.602 0 .199.027.4.055.536.058.399.116.728.04.97-.249.68-.28 1.145-.106 1.484.174.334.535.47.94.601.81.2 1.91.135 2.774.6.926.466 1.866.67 2.616.47.526-.116.97-.464 1.208-.946.587-.003 1.23-.269 2.26-.334.699-.058 1.574.267 2.577.2.025.134.063.198.114.333l.003.003c.391.778 1.113 1.132 1.884 1.071.771-.06 1.592-.536 2.257-1.306.631-.765 1.683-1.084 2.378-1.503.348-.199.629-.469.649-.853.023-.4-.2-.811-.714-1.376v-.097l-.003-.003c-.17-.2-.25-.535-.338-.926-.085-.401-.182-.786-.492-1.046h-.003c-.059-.054-.123-.067-.188-.135a.357.357 0 0 0-.19-.064c.431-1.278.264-2.55-.173-3.694-.533-1.41-1.465-2.638-2.175-3.483-.796-1.005-1.576-1.957-1.56-3.368.026-2.152.236-6.133-3.544-6.139zm.529 3.405h.063c.343.001.628.118.861.353.234.235.351.522.353.86v.04c-.002.336-.119.621-.353.856-.234.235-.52.353-.861.353h-.063a1.163 1.163 0 0 1-.839-.353 1.16 1.16 0 0 1-.353-.856v-.04c.002-.337.119-.623.353-.859.233-.234.515-.353.839-.354zm-1.715.396c-.183 0-.332.156-.332.346 0 .19.149.346.332.346.184 0 .332-.156.332-.346 0-.19-.148-.346-.332-.346zm3.735 1.181c.183 0 .332.156.332.346 0 .19-.149.346-.332.346-.184 0-.332-.156-.332-.346 0-.19.148-.346.332-.346zm-2.71.528a.48.48 0 0 1 .482.482.48.48 0 0 1-.482.483.48.48 0 0 1-.482-.483.48.48 0 0 1 .482-.482zm1.477.396c.183 0 .332.156.332.346 0 .19-.149.346-.332.346-.184 0-.332-.156-.332-.346 0-.19.148-.346.332-.346z"
                />
              </svg>
              <i v-else :class="`ti ${card.icon}`" class="download-card__icon" aria-hidden="true" />
              <div>
                <h3 class="download-card__title">
                  {{ $t(`${card.i18nPrefix}.name`) }}
                </h3>
                <p class="download-card__format">
                  {{ $t(`${card.i18nPrefix}.format`) }}
                </p>
              </div>
            </div>
            <p class="download-card__arch">
              {{ $t(`${card.i18nPrefix}.arch`) }}
            </p>
            <p v-if="latestTag" class="download-card__version">
              {{ latestTag }}
            </p>
            <a
              v-if="card.available && downloadUrls[card.os] && !fetchError"
              :href="downloadUrls[card.os]"
              class="download-card__btn"
              :aria-label="$t(`${card.i18nPrefix}.downloadLabel`)"
            >
              <i class="ti ti-download" aria-hidden="true" />
              {{ $t(`${card.i18nPrefix}.downloadLabel`) }}
            </a>
            <a
              v-else-if="!card.available"
              class="download-card__btn download-card__btn--disabled"
              aria-disabled="true"
            >
              <i class="ti ti-clock" aria-hidden="true" />
              Em breve
            </a>
            <button
              v-else
              type="button"
              class="download-card__btn"
              disabled
              :aria-label="$t(`${card.i18nPrefix}.downloadLabel`)"
            >
              <i class="ti ti-download" aria-hidden="true" />
              {{ $t(`${card.i18nPrefix}.downloadLabel`) }}
            </button>
            <p class="download-card__hint">
              {{ $t(`${card.i18nPrefix}.hint`) }}
            </p>
          </div>
        </div>

        <!-- Outras formas de instalar (SPEC v1.1.0) — DEPOIS do grid e da
             cadeia v-if dos botões (pitfall PR #44). Lojas fora (emenda). -->
        <div class="download-alt" data-testid="download-alt">
          <h3 class="download-alt__title">
            <i class="ti ti-package" aria-hidden="true" />
            {{ $t('download.alt.title') }}
          </h3>
          <div
            v-for="group in ALT_GROUPS"
            :key="group.key"
            class="download-alt__group"
            :data-testid="`download-alt-group-${group.key}`"
          >
            <span class="download-alt__group-name">
              {{ $t(`download.alt.groups.${group.key}`) }}
            </span>
            <ul class="download-alt__items">
              <li v-for="item in group.items" :key="item" class="download-alt__item">
                <a
                  v-if="altDownloads[item]?.url"
                  :href="altDownloads[item]?.url"
                  class="download-alt__link"
                  :data-testid="`download-alt-link-${item}`"
                  :aria-label="$t(`download.alt.items.${item}`)"
                >
                  <i class="ti ti-package" aria-hidden="true" />
                  {{ $t(`download.alt.items.${item}`) }}
                  <i class="ti ti-download" aria-hidden="true" />
                </a>
                <span
                  v-else
                  class="download-alt__link download-alt__link--soon"
                  :data-testid="`download-alt-soon-${item}`"
                >
                  <i class="ti ti-clock" aria-hidden="true" />
                  {{ $t(`download.alt.items.${item}`) }}
                  · {{ $t('download.alt.soon') }}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <ul class="download-features">
          <li>
            <i class="ti ti-check" aria-hidden="true" />
            {{ $t('download.desktop.features.multiScreen') }}
          </li>
          <li>
            <i class="ti ti-check" aria-hidden="true" />
            {{ $t('download.desktop.features.offline') }}
          </li>
          <li>
            <i class="ti ti-check" aria-hidden="true" />
            {{ $t('download.desktop.features.shortcuts') }}
          </li>
          <li>
            <i class="ti ti-check" aria-hidden="true" />
            {{ $t('download.desktop.features.autoUpdate') }}
          </li>
          <!-- TODO: add localization for disk space requirement, using hardcoded string for now -->
          <li class="download-features__disk-space">
            <i class="ti ti-database" aria-hidden="true" />
            Requer 15GB de espaço livre para funcionar offline
          </li>
        </ul>

        <div class="download-source">
          <span>{{ $t('download.desktop.buildFromSource') }}</span>
          <a
            href="https://github.com/Piano-Louvor-JA/app#readme"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ $t('download.desktop.buildFromSourceLink') }}
            <i class="ti ti-external-link" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>

    <!-- Web App -->
    <section class="download-section download-section--alt">
      <div class="download-section__container">
        <div class="download-section__header">
          <span class="download-section__badge download-section__badge--accent">
            {{ $t('download.web.badge') }}
          </span>
          <h2 class="download-section__title">
            {{ $t('download.web.title') }}
          </h2>
          <p class="download-section__desc">
            {{ $t('download.web.description') }}
          </p>
          <a :href="siteConfig.appUrl" class="download-card__btn download-card__btn--large">
            <i class="ti ti-world" aria-hidden="true" />
            {{ $t('download.web.cta') }}
          </a>
        </div>

        <ul class="download-features">
          <li>
            <i class="ti ti-check" aria-hidden="true" />
            {{ $t('download.web.features.noInstall') }}
          </li>
          <li>
            <i class="ti ti-check" aria-hidden="true" />
            {{ $t('download.web.features.anyOs') }}
          </li>
          <li>
            <i class="ti ti-check" aria-hidden="true" />
            {{ $t('download.web.features.autoUpdate') }}
          </li>
          <li>
            <i class="ti ti-check" aria-hidden="true" />
            {{ $t('download.web.features.pwa') }}
          </li>
        </ul>
      </div>
    </section>

    <!-- TV e Palco Digital -->
    <VoidbrIsoCard :iso="voidbrIso" />
    <TvDownloadCards :tv-data="tvData" />

    <!-- Mobile -->
    <MobileDownloadCards
      :mobile-data="mobileData"
      :app-url="siteConfig.appUrl"
      :detected-platform="detectedMobilePlatform"
    />

    <!-- Midias (coletaneas/audios via Google Drive) -->
    <section class="download-section">
      <div class="download-section__container download-midias">
        <h2 class="download-section__title download-section__title--small">
          {{ $t('download.midias.title') }}
        </h2>
        <p class="download-midias__description">
          {{ $t('download.midias.description') }}
        </p>
        <NuxtLink :to="localePath('/midias')" class="download-midias__cta">
          <i class="ti ti-download" aria-hidden="true" />
          {{ $t('download.midias.cta') }}
        </NuxtLink>
      </div>
    </section>

    <!-- System Requirements -->
    <section class="download-section download-section--alt">
      <div class="download-section__container download-requirements">
        <h2 class="download-section__title download-section__title--small">
          {{ $t('download.systemRequirements.title') }}
        </h2>
        <ul class="download-requirements__list">
          <li>{{ $t('download.systemRequirements.desktop') }}</li>
          <li>{{ $t('download.systemRequirements.web') }}</li>
        </ul>
      </div>
    </section>
  </div>
</template>

<style scoped lang="scss">
  @use 'sass:color' as sasscolor;

  .download-page {
    --download-radius: var(--piano-radius-md);
    --download-radius-sm: var(--piano-radius-sm);
  }

  /* Hero */
  .download-hero {
    padding: clamp(3rem, 8vw, 6rem) 1.5rem;
    text-align: center;
    background: linear-gradient(180deg, var(--piano-bg-tertiary) 0%, var(--piano-bg-solid) 100%);

    &__container {
      max-width: 42rem;
      margin: 0 auto;
    }

    &__eyebrow {
      display: inline-block;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--piano-accent);
      margin-bottom: 1rem;

      &--installs {
        margin-left: 0.75rem;
      }
    }

    &__title {
      font-size: clamp(2rem, 5vw, 3.25rem);
      font-weight: 800;
      line-height: 1.1;
      margin-bottom: 1rem;
      color: var(--piano-text-primary);
    }

    &__subtitle {
      font-size: 1.125rem;
      line-height: 1.6;
      color: var(--piano-text-secondary);
      margin-bottom: 2rem;
    }

    &__actions {
      display: flex;
      gap: 1rem;
      justify-content: center;
      flex-wrap: wrap;
    }

    &__btn {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.875rem 1.75rem;
      border-radius: var(--download-radius);
      font-weight: 600;
      font-size: 1rem;
      text-decoration: none;
      transition:
        transform 0.15s ease,
        box-shadow 0.15s ease;
      cursor: pointer;
      border: 2px solid transparent;

      i {
        font-size: 1.25rem;
      }

      &--primary {
        background: var(--piano-accent);
        color: var(--piano-text-on-dark);

        &:hover {
          background: var(--piano-accent-hover);
          transform: translateY(-2px);
          box-shadow: var(--piano-shadow-md);
        }
      }

      &--secondary {
        border-color: var(--piano-border);
        color: var(--piano-text-primary);
        background: var(--piano-bg-solid);

        &:hover {
          border-color: var(--piano-accent);
          color: var(--piano-accent);
        }
      }
    }
  }

  /* Sections */
  .download-section {
    padding: clamp(2.5rem, 6vw, 4rem) 1.5rem;

    &--alt {
      background: var(--piano-bg-tertiary);
    }

    &__container {
      max-width: 72rem;
      margin: 0 auto;
    }

    &__header {
      text-align: left;
      max-width: 72rem;
      margin: 0 auto 2.5rem;
    }

    &__badge {
      display: inline-block;
      padding: 0.3rem 0.8rem;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      background: var(--piano-accent-soft);
      color: var(--piano-accent);
      margin-bottom: 0.75rem;
      /* alinhamento consistente entre secoes: ancora a esquerda do container,
         nao centralizada (larguras de texto diferentes deslocavam o centro visual) */
      margin-left: 0;

      &--accent {
        background: rgba(34, 197, 94, 0.12);
        color: #15803d;
      }

      &--muted {
        background: rgba(217, 119, 6, 0.12);
        color: #b45309;
      }

      &--soon {
        background: rgba(148, 163, 184, 0.12);
        color: #64748b;
      }
    }

    &__title {
      font-size: clamp(1.5rem, 3.5vw, 2.25rem);
      font-weight: 700;
      margin-bottom: 0.75rem;
      color: var(--piano-text-primary);

      &--small {
        font-size: 1.25rem;
      }
    }

    &__desc {
      font-size: 1.0625rem;
      line-height: 1.6;
      color: var(--piano-text-secondary);
    }

    &__subtext {
      font-size: 0.875rem;
      color: var(--piano-text-tertiary);
      margin-top: 0.5rem;
    }
  }

  /* Desktop cards */
  .download-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 1.5rem;
    margin-bottom: 2rem;
  }

  .download-alt {
    margin-bottom: 2rem;
    padding: 1.25rem;
    border: 1px solid var(--piano-border);
    border-radius: var(--download-radius);

    &__title {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin: 0 0 1rem;
      font-size: 1rem;
      font-weight: 600;
      color: var(--piano-text-primary);

      .ti {
        color: var(--piano-accent);
      }
    }

    &__group {
      display: flex;
      align-items: baseline;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
      flex-wrap: wrap;

      &:last-child {
        margin-bottom: 0;
      }
    }

    &__group-name {
      min-width: 5.5rem;
      font-size: 0.8rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--piano-text-muted);
    }

    &__items {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    &__link {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.3rem 0.7rem;
      border: 1px solid var(--piano-border);
      border-radius: var(--download-radius-sm);
      font-size: 0.85rem;
      color: var(--piano-text-primary);
      text-decoration: none;
      transition:
        border-color 0.2s ease,
        color 0.2s ease;

      .ti-download {
        font-size: 0.75rem;
        color: var(--piano-accent);
      }

      &:hover {
        border-color: var(--piano-accent);
        color: var(--piano-accent);
      }

      &--soon {
        opacity: 0.55;
        cursor: default;

        .ti-clock {
          font-size: 0.75rem;
        }

        &:hover {
          border-color: var(--piano-border);
          color: var(--piano-text-primary);
        }
      }
    }
  }

  .download-card {
    border: 1px solid var(--piano-border);
    border-radius: var(--download-radius);
    padding: 1.5rem;
    background: var(--piano-bg-solid);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    transition:
      border-color 0.15s ease,
      box-shadow 0.15s ease;

    &:hover {
      border-color: var(--piano-accent);
      box-shadow: var(--piano-shadow-md);
    }

    &--disabled {
      opacity: 0.55;

      &:hover {
        border-color: var(--piano-border);
        box-shadow: none;
      }
    }

    /* Recommended badge */
    &__badge {
      position: absolute;
      top: -0.625rem;
      right: 0.875rem;
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.2rem 0.625rem;
      border-radius: 999px;
      font-size: 0.6875rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      background: var(--piano-accent);
      color: var(--piano-text-on-dark);
      box-shadow: var(--piano-shadow-sm);
    }

    /* Highlight recommended card */
    &--recommended {
      position: relative;
      border-color: var(--piano-accent);
      box-shadow:
        0 0 0 1px var(--piano-accent),
        var(--piano-shadow-md);
    }

    &__header {
      display: flex;
      align-items: center;
      gap: 0.875rem;
      margin-bottom: 0.75rem;
    }

    &__icon {
      font-size: 2rem;
      color: var(--piano-accent);
    }

    &__icon--svg {
      width: 2rem;
      height: 2rem;
      flex-shrink: 0;
    }

    &__title {
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--piano-text-primary);
    }

    &__format {
      font-size: 0.8125rem;
      color: var(--piano-text-secondary);
    }

    &__arch {
      font-size: 0.8125rem;
      color: var(--piano-text-tertiary);
      margin-bottom: 0.25rem;
    }

    &__version {
      font-size: 0.75rem;
      color: var(--piano-accent);
      font-weight: 600;
      margin-bottom: 1rem;
    }

    &__btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      width: 100%;
      padding: 0.75rem 1rem;
      border-radius: var(--download-radius-sm);
      font-weight: 600;
      font-size: 0.9375rem;
      text-decoration: none;
      background: var(--piano-accent);
      color: var(--piano-text-on-dark);
      transition: background 0.15s ease;
      cursor: pointer;
      margin-bottom: 0.5rem;

      &:hover {
        background: var(--piano-accent-hover);
      }

      &--large {
        display: inline-flex;
        width: auto;
        padding: 0.875rem 2rem;
        margin-top: 0.5rem;
      }

      &--disabled {
        background: var(--piano-bg-tertiary);
        color: var(--piano-text-tertiary);
        cursor: not-allowed;
        pointer-events: none;
      }
    }

    &__hint {
      font-size: 0.75rem;
      color: var(--piano-text-tertiary);
      line-height: 1.4;
    }
  }

  /* Feature lists */
  .download-features {
    list-style: none;
    padding: 0;
    margin: 0 0 2rem;
    display: grid;
    gap: 1rem;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));

    li {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      font-size: 0.9375rem;
      color: var(--piano-text-secondary);

      i {
        color: var(--piano-accent);
        font-size: 1.25rem;
      }
    }

    &__disk-space {
      color: #b45309 !important; /* Warning color */

      i {
        color: #b45309 !important;
      }
    }

    &--muted {
      li i {
        color: var(--piano-text-tertiary);
      }
    }
  }
  .download-source {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
    padding-top: 1.5rem;
    border-top: 1px solid var(--piano-border-subtle);
    font-size: 0.875rem;
    color: var(--piano-text-secondary);

    a {
      color: var(--piano-accent);
      text-decoration: none;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;

      &:hover {
        text-decoration: underline;
      }
    }
  }

  /* TV Brands */
  .tv-brands {
    display: flex;
    justify-content: center;
    gap: 1.5rem;
    margin-bottom: 2rem;
    flex-wrap: wrap;
  }

  .tv-brand-card {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1rem 1.5rem;
    border: 1px solid var(--piano-border);
    border-radius: var(--download-radius);
    background: var(--piano-bg-solid);
    transition: border-color 0.15s ease;

    &:hover {
      border-color: var(--piano-accent);
    }

    &__logo {
      height: 40px;
      width: auto;
      max-width: 140px;
      object-fit: contain;
    }

    &__info {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    &__name {
      font-size: 1rem;
      font-weight: 700;
      color: var(--piano-text-primary);
    }

    &__status {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--piano-text-tertiary);

      i {
        font-size: 0.85rem;
        animation: spin 1.5s linear infinite;
      }
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* System Requirements */
  .download-requirements {
    text-align: center;

    &__list {
      list-style: none;
      padding: 0;
      margin: 1rem auto 0;
      max-width: 40rem;

      li {
        font-size: 0.9375rem;
        color: var(--piano-text-secondary);
        padding: 0.5rem 0;
        border-bottom: 1px solid var(--piano-border-subtle);

        &:last-child {
          border-bottom: none;
        }
      }
    }
  }

  @media (max-width: 640px) {
    .download-hero__actions {
      flex-direction: column;
      width: 100%;

      .download-hero__btn {
        width: 100%;
        justify-content: center;
      }
    }
  }
</style>
