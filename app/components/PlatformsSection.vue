<script setup lang="ts">
  import { ref } from 'vue'
  import { siteConfig } from '~/data/site'
  import { usePlatformsCarousel } from '~/composables/usePlatformsCarousel'

  interface PlatformCard {
    id: string
    icon: string
    shot: string | null
    external?: boolean
    href: string
    featureIcons: [string, string, string]
  }

  // 6 ativos do ecossistema PIANO LouvorJA — prints reais em public/img/hero-carrossel
  const platforms: PlatformCard[] = [
    {
      id: 'desktop',
      icon: 'ti-device-desktop',
      shot: '/img/hero-carrossel/desktop.webp',
      href: '#download',
      featureIcons: ['ti-device-tv', 'ti-wifi-off', 'ti-keyboard'],
    },
    {
      id: 'web',
      icon: 'ti-world',
      shot: '/img/hero-carrossel/web.webp',
      external: true,
      href: siteConfig.appUrl,
      featureIcons: ['ti-bolt', 'ti-devices', 'ti-refresh'],
    },
    {
      id: 'mobile',
      icon: 'ti-device-mobile',
      shot: '/img/hero-carrossel/mobile.webp',
      href: '/download',
      featureIcons: ['ti-brand-android', 'ti-device-tv', 'ti-brand-apple'],
    },
    {
      id: 'ios',
      icon: 'ti-brand-apple',
      // App iOS em TestFlight — sem print real ainda: ícone oficial em frame
      shot: null,
      href: '/download',
      featureIcons: ['ti-brand-apple', 'ti-cloud-upload', 'ti-wifi-off'],
    },
    {
      id: 'tv',
      icon: 'ti-device-tv',
      shot: '/img/hero-carrossel/palco-tv.webp',
      href: '/download',
      featureIcons: ['ti-device-tv', 'ti-remote', 'ti-cast'],
    },
    {
      id: 'voidbr',
      icon: 'ti-brand-linux',
      shot: '/img/hero-carrossel/voidbr.webp',
      external: true,
      href: 'https://voidbr.org',
      featureIcons: ['ti-brand-linux', 'ti-device-usb', 'ti-wifi-off'],
    },
  ]

  const track = ref<HTMLElement | null>(null)
  const { active, goTo } = usePlatformsCarousel(track, platforms.length)

  const isActive = (i: number) => active.value === i
</script>

<template>
  <section id="platforms" class="platforms">
    <div class="platforms__container">
      <div class="platforms__header">
        <span class="platforms__eyebrow">{{ $t('platforms.eyebrow') }}</span>
        <h2 class="platforms__title">
          {{ $t('platforms.title') }}
        </h2>
        <p class="platforms__description">
          {{ $t('platforms.description') }}
        </p>
      </div>

      <div ref="track" data-testid="platforms-track" class="platforms__track">
        <div
          v-for="(platform, i) in platforms"
          :key="platform.id"
          data-testid="platform-card"
          class="platforms__card"
          :class="[`platforms__card--${platform.id}`, { 'platforms__card--active': isActive(i) }]"
        >
          <div class="platforms__card-shot">
            <img
              v-if="platform.shot"
              class="platforms__card-img"
              :src="platform.shot"
              :alt="$t(`platforms.${platform.id}.shotAlt`)"
              loading="lazy"
              decoding="async"
            />
            <!-- iOS: sem print real (TestFlight) — ícone oficial em frame de dispositivo -->
            <div v-else class="platforms__card-shot-fallback">
              <img src="/brand/piano-icon.png" alt="" width="96" height="96" />
            </div>
            <div class="platforms__card-header">
              <div class="platforms__card-icon">
                <i :class="`ti ${platform.icon}`" />
              </div>
              <span class="platforms__card-badge">
                {{ $t(`platforms.${platform.id}.badge`) }}
              </span>
            </div>
          </div>

          <h3 class="platforms__card-name">
            {{ $t(`platforms.${platform.id}.title`) }}
          </h3>
          <p class="platforms__card-tagline">
            {{ $t(`platforms.${platform.id}.subtitle`) }}
          </p>
          <p class="platforms__card-desc">
            {{ $t(`platforms.${platform.id}.description`) }}
          </p>

          <ul class="platforms__card-list">
            <li v-for="(icon, n) in platform.featureIcons" :key="n">
              <i :class="`ti ${icon}`" />
              <span>{{ $t(`platforms.${platform.id}.feature${n + 1}`) }}</span>
            </li>
          </ul>

          <a
            :href="platform.href"
            class="platforms__card-cta"
            :class="`platforms__card-cta--${platform.id}`"
            :target="platform.external ? '_blank' : undefined"
            :rel="platform.external ? 'noopener noreferrer' : undefined"
          >
            <span>{{ $t(`platforms.${platform.id}.cta`) }}</span>
            <i class="ti ti-arrow-right" />
          </a>
        </div>
      </div>

      <div class="platforms__dots" role="tablist" :aria-label="$t('platforms.title')">
        <button
          v-for="(platform, i) in platforms"
          :key="platform.id"
          type="button"
          class="platforms__dot"
          :class="{ 'platforms__dot--active': isActive(i) }"
          :aria-label="$t(`platforms.${platform.id}.title`)"
          :aria-current="isActive(i) ? 'true' : undefined"
          @click="goTo(i)"
        />
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
  .platforms {
    padding: 6rem 1.5rem;
    background: var(--piano-bg-primary);
    position: relative;
    overflow: hidden;

    &__container {
      max-width: 1200px;
      margin: 0 auto;
      position: relative;
      z-index: 1;
    }

    &__header {
      text-align: center;
      max-width: 720px;
      margin: 0 auto 3.5rem;
    }

    &__eyebrow {
      display: inline-block;
      color: var(--piano-accent-text);
      font-size: 0.85rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 0.75rem;
    }

    &__title {
      font-size: 2.5rem;
      font-weight: 800;
      color: var(--piano-text-primary);
      margin-bottom: 1rem;
      letter-spacing: -0.02em;
    }

    &__description {
      font-size: 1.1rem;
      color: var(--piano-text-secondary);
      line-height: 1.7;
    }

    // Carrossel: track horizontal com snap por card (base todo dispositivo)
    &__track {
      display: flex;
      gap: 1.75rem;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      padding: 0.5rem 0.25rem 1rem;
      scrollbar-width: thin;

      @media (min-width: 961px) and (prefers-reduced-motion: no-preference) {
        // No desktop pinado o GSAP cuida do movimento (transform x)
        overflow: visible;
      }
    }

    &__card {
      flex: 0 0 min(380px, 85vw);
      display: flex;
      flex-direction: column;
      padding: 1.5rem;
      border-radius: var(--piano-radius-lg);
      border: 1px solid var(--piano-border);
      background: var(--piano-bg-solid);
      scroll-snap-align: center;
      transition:
        border-color 0.3s,
        box-shadow 0.3s;

      // Card ativo: acento do produto — a única cor forte da seção
      &--active {
        border-color: var(--piano-accent);
        box-shadow:
          0 0 0 1px var(--piano-accent),
          0 16px 40px rgba(224, 137, 90, 0.14);
      }

      &-shot {
        position: relative;
        border-radius: var(--piano-radius-md);
        overflow: hidden;
        border: 1px solid var(--piano-border);
        margin-bottom: 1.25rem;
        aspect-ratio: 16 / 10;
        background: var(--piano-surface);
      }

      &-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      &-shot-fallback {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;

        img {
          border-radius: 20%;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
        }
      }

      &-header {
        position: absolute;
        top: 0.75rem;
        left: 0.75rem;
        right: 0.75rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      &-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        border-radius: var(--piano-radius-md);
        background: var(--piano-accent);

        i {
          font-size: 1.4rem;
          color: var(--piano-on-accent);
        }
      }

      &-badge {
        font-size: 0.7rem;
        font-weight: 700;
        padding: 0.3rem 0.7rem;
        border-radius: var(--piano-radius-full);
        text-transform: uppercase;
        letter-spacing: 0.04em;
        background: var(--piano-accent-soft);
        color: var(--piano-accent-text);
        border: 1px solid var(--piano-accent);
      }

      &-name {
        font-size: 1.4rem;
        font-weight: 700;
        color: var(--piano-text-primary);
        margin-bottom: 0.25rem;
      }

      &-tagline {
        font-size: 0.95rem;
        font-weight: 600;
        color: var(--piano-accent-text);
        margin-bottom: 0.75rem;
      }

      &-desc {
        font-size: 0.9rem;
        color: var(--piano-text-muted);
        line-height: 1.6;
        margin-bottom: 1.5rem;
      }

      &-list {
        list-style: none;
        padding: 0;
        margin: 0 0 1.75rem;
        display: flex;
        flex-direction: column;
        gap: 0.625rem;

        li {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.875rem;
          color: var(--piano-text-secondary);

          i {
            font-size: 1.1rem;
            color: var(--piano-accent);
          }
        }
      }

      &-cta {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        padding: 0.7rem 1.25rem;
        border-radius: var(--piano-radius-full);
        font-weight: 600;
        font-size: 0.9rem;
        text-decoration: none;
        margin-top: auto;
        transition:
          transform 0.2s,
          background 0.2s;
        background: var(--piano-accent);
        color: var(--piano-on-accent);

        &:hover {
          background: var(--piano-accent-hover);
          transform: translateY(-2px);
        }

        // CTA secundário: plataformas externas/comunidade
        &--web,
        &--voidbr {
          background: transparent;
          color: var(--piano-accent-text);
          border: 1px solid var(--piano-accent);

          &:hover {
            background: var(--piano-accent-soft);
          }
        }
      }
    }

    &__dots {
      display: flex;
      justify-content: center;
      gap: 0.5rem;
      margin-top: 1.5rem;
    }

    &__dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      padding: 0;
      border: 1px solid var(--piano-accent);
      background: transparent;
      cursor: pointer;
      transition: background 0.2s;

      &--active {
        background: var(--piano-accent);
      }
    }

    @media (max-width: 960px) {
      &__header {
        margin-bottom: 2.5rem;
      }
    }

    @media (max-width: 600px) {
      padding: 4rem 1.25rem;

      &__title {
        font-size: 2rem;
      }

      &__card {
        padding: 1.25rem;
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .platforms__card,
    .platforms__card-cta,
    .platforms__dot {
      transition: none;
    }
  }
</style>
