/**
 * Carrossel de plataformas — snap por card + drag horizontal.
 *
 * Base (todo dispositivo): track com CSS scroll-snap nativo + listener de
 * scroll que marca o card ativo (borda/acento #E0895A) e dots navegáveis.
 * Desktop (>=961px, sem prefers-reduced-motion): GSAP ScrollTrigger pinado
 * — o scroll vertical da página arrasta o track horizontal com snap por card
 * (único efeito hero da seção, lição 1-efeito-por-página).
 * Mobile/touch/reduced-motion: swipe nativo (scroll-snap), zero GSAP.
 */
import { onMounted, onUnmounted, ref, type Ref } from 'vue'

// Tipos estruturais mínimos — GSAP é importado dinamicamente (client-only)
interface GsapLike {
  registerPlugin: (plugin: unknown) => void
  to: (target: Element | null, vars: Record<string, unknown>) => unknown
  context: (fn: () => void) => { revert: () => void }
}
interface ScrollTriggerSelfLike {
  start: number
  end: number
  progress: number
}
interface ScrollTriggerConfig {
  trigger: Element
  start: string
  end: () => string
  pin: boolean
  scrub: number | boolean
  invalidateOnRefresh: boolean
  snap: { snapTo: number; duration: number; ease: string }
  onUpdate: (self: ScrollTriggerSelfLike) => void
}

export function usePlatformsCarousel(track: Ref<HTMLElement | null>, count: number) {
  const active = ref(0)
  let disposed = false
  let gsapInstance: GsapLike | null = null
  let ctx: { revert: () => void } | null = null
  let stInfo: { start: number; end: number } | null = null
  let disposeScroll: (() => void) | null = null

  const setActiveFromProgress = (progress: number) => {
    const idx = Math.min(count - 1, Math.max(0, Math.round(progress * (count - 1))))
    if (idx !== active.value) active.value = idx
  }

  /** Rola (nativo ou via scroll da página) até o card i. */
  const goTo = (i: number) => {
    const el = track.value
    if (!el || count < 2) return
    const target = Math.min(count - 1, Math.max(0, i))
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? ('instant' as const)
      : ('smooth' as const)
    const progress = target / (count - 1)
    if (stInfo) {
      // Desktop pinado: mover o scroll vertical da página move o track
      const y = stInfo.start + progress * (stInfo.end - stInfo.start)
      window.scrollTo({ top: y, behavior })
    } else {
      const max = el.scrollWidth - el.clientWidth
      el.scrollTo({ left: progress * max, behavior })
    }
  }

  onMounted(async () => {
    if (process.server || typeof window === 'undefined') return
    const el = track.value
    if (!el || count < 2) return

    // Base: scroll-snap nativo marca o card ativo
    const onScroll = () => {
      const max = el.scrollWidth - el.clientWidth
      if (max > 0) setActiveFromProgress(el.scrollLeft / max)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    disposeScroll = () => el.removeEventListener('scroll', onScroll)

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const desktop = window.matchMedia('(min-width: 961px)').matches
    if (!desktop || reduced) return

    const { gsap } = await import('gsap')
    const { ScrollTrigger } = await import('gsap/ScrollTrigger')
    if (disposed) return
    gsapInstance = gsap as unknown as GsapLike
    if (!gsapInstance) return
    gsapInstance.registerPlugin(ScrollTrigger)

    ctx = gsapInstance.context(() => {
      const g = gsapInstance as GsapLike
      const distance = () => el.scrollWidth - el.clientWidth
      g.to(el, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: el.closest('section') ?? el,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          snap: {
            snapTo: 1 / (count - 1),
            duration: 0.3,
            ease: 'power1.inOut',
          },
          onUpdate: (self: ScrollTriggerSelfLike) => {
            stInfo = { start: self.start, end: self.end }
            setActiveFromProgress(self.progress)
          },
        } satisfies ScrollTriggerConfig,
      })
    })
  })

  onUnmounted(() => {
    disposed = true
    disposeScroll?.()
    disposeScroll = null
    ctx?.revert()
    ctx = null
    stInfo = null
    gsapInstance = null
  })

  return { active, goTo }
}
