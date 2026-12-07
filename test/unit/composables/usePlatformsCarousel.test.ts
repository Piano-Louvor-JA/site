import { describe, it, expect, vi, afterEach } from 'vitest'
import { ref } from 'vue'
const state = vi.hoisted(() => ({
  missingGsap: false,
  mount: undefined as undefined | (() => Promise<void>),
  unmount: undefined as undefined | (() => void),
}))
const animation = vi.hoisted(() => ({ to: vi.fn(), revert: vi.fn(), registerPlugin: vi.fn() }))
vi.mock('vue', async (original) => ({
  ...(await original<typeof import('vue')>()),
  onMounted: (fn: () => Promise<void>) => {
    state.mount = fn
  },
  onUnmounted: (fn: () => void) => {
    state.unmount = fn
  },
}))
vi.mock('gsap', () => ({
  get gsap() {
    return state.missingGsap
      ? undefined
      : {
          to: animation.to,
          registerPlugin: animation.registerPlugin,
          context: (fn: () => void) => {
            fn()
            return { revert: animation.revert }
          },
        }
  },
}))
vi.mock('gsap/ScrollTrigger', () => ({
  ScrollTrigger: { create: vi.fn() },
}))
import { usePlatformsCarousel } from '~/composables/usePlatformsCarousel'

function track(): HTMLElement {
  const el = document.createElement('div')
  el.innerHTML = [0, 1, 2, 3, 4, 5].map(() => '<div class="card"></div>').join('')
  return el
}

afterEach(() => {
  state.missingGsap = false
  state.unmount?.()
  vi.restoreAllMocks()
  vi.clearAllMocks()
  animation.to.mockReset()
})

describe('usePlatformsCarousel', () => {
  it('inicia no card 0 e registra listener de scroll nativo (base)', async () => {
    const el = track()
    const addSpy = vi.spyOn(el, 'addEventListener')
    const { active } = usePlatformsCarousel(ref(el), 6)
    await state.mount!()
    expect(active.value).toBe(0)
    expect(addSpy).toHaveBeenCalledWith('scroll', expect.any(Function), { passive: true })
  })

  it('scroll nativo marca o card ativo a partir do progresso', async () => {
    const el = track()
    const { active } = usePlatformsCarousel(ref(el), 6)
    await state.mount!()
    // max = scrollWidth - clientWidth = 0 no jsdom: simula via definição direta
    Object.defineProperty(el, 'scrollWidth', { value: 600, configurable: true })
    Object.defineProperty(el, 'clientWidth', { value: 100, configurable: true })
    Object.defineProperty(el, 'scrollLeft', { value: 500, configurable: true })
    el.dispatchEvent(new Event('scroll'))
    // progress = 500/500 = 1 → último card
    expect(active.value).toBe(5)
    // mesmo índice: não altera o ativo (branch idx === active)
    el.dispatchEvent(new Event('scroll'))
    expect(active.value).toBe(5)
    // max = 0 (track sem overflow): ignora o evento (branch max <= 0)
    Object.defineProperty(el, 'scrollWidth', { value: 100, configurable: true })
    Object.defineProperty(el, 'scrollLeft', { value: 0, configurable: true })
    el.dispatchEvent(new Event('scroll'))
    expect(active.value).toBe(5)
  })

  it('mobile (matchMedia desktop falso) não carrega GSAP', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false } as MediaQueryList)
    const el = track()
    usePlatformsCarousel(ref(el), 6)
    await state.mount!()
    expect(animation.to).not.toHaveBeenCalled()
  })

  it('reduced motion no desktop não carrega GSAP', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: query.includes('961') ? true : query.includes('prefers-reduced-motion'),
        }) as MediaQueryList,
    )
    const el = track()
    usePlatformsCarousel(ref(el), 6)
    await state.mount!()
    expect(animation.to).not.toHaveBeenCalled()
  })

  it('desktop sem reduced-motion cria animacao GSAP com snap por card', async () => {
    const section = document.createElement('section')
    const el = track()
    section.appendChild(el)
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: query.includes('961') ? true : false }) as MediaQueryList,
    )
    usePlatformsCarousel(ref(el), 6)
    await state.mount!()
    expect(animation.registerPlugin).toHaveBeenCalledWith(expect.any(Object))
    expect(animation.to).toHaveBeenCalledWith(el, {
      x: expect.any(Function),
      ease: 'none',
      scrollTrigger: expect.objectContaining({
        pin: true,
        scrub: 1,
        snap: { snapTo: 0.2, duration: 0.3, ease: 'power1.inOut' },
      }),
    })
  })

  it('GSAP ausente (missingGsap) nao quebra o mount', async () => {
    state.missingGsap = true
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: query.includes('961') ? true : false }) as MediaQueryList,
    )
    const el = track()
    const { active } = usePlatformsCarousel(ref(el), 6)
    await expect(state.mount!()).resolves.toBeUndefined()
    expect(active.value).toBe(0)
  })

  it('goTo rola o track nativamente quando nao esta pinado', async () => {
    const el = track()
    Object.defineProperty(el, 'scrollWidth', { value: 600, configurable: true })
    Object.defineProperty(el, 'clientWidth', { value: 100, configurable: true })
    const scrollSpy = vi
      .spyOn(el, 'scrollTo')
      .mockImplementation(() => undefined as unknown as void)
    const { goTo } = usePlatformsCarousel(ref(el), 6)
    await state.mount!()
    goTo(3)
    expect(scrollSpy).toHaveBeenCalledWith({ left: 300, behavior: 'smooth' })
  })

  it('reduced motion navega sem animação suave', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    const el = track()
    Object.defineProperty(el, 'scrollWidth', { value: 600, configurable: true })
    Object.defineProperty(el, 'clientWidth', { value: 100, configurable: true })
    const scroll = vi.spyOn(el, 'scrollTo')
    const { goTo } = usePlatformsCarousel(ref(el), 6)
    await state.mount!()
    goTo(3)
    expect(scroll).toHaveBeenCalledWith({ left: 300, behavior: 'instant' })
    expect(animation.to).not.toHaveBeenCalled()
  })

  it('unmount durante importação impede criar animação', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: query.includes('961') }) as MediaQueryList,
    )
    usePlatformsCarousel(ref(track()), 6)
    const pending = state.mount!()
    state.unmount!()
    await pending
    expect(animation.to).not.toHaveBeenCalled()
  })

  it('unmount limpa listener e reverte contexto GSAP', async () => {
    const el = track()
    const removeSpy = vi.spyOn(el, 'removeEventListener')
    usePlatformsCarousel(ref(el), 6)
    await state.mount!()
    state.unmount!()
    expect(removeSpy).toHaveBeenCalledWith('scroll', expect.any(Function))
    expect(animation.revert).toHaveBeenCalled()
  })

  it('com menos de 2 cards o composable nao faz nada', async () => {
    const el = track()
    const { active } = usePlatformsCarousel(ref(el), 1)
    await state.mount!()
    expect(active.value).toBe(0)
    expect(animation.to).not.toHaveBeenCalled()
  })

  it('goTo com menos de 2 cards ou track nulo nao rola nada', async () => {
    const el = track()
    const scrollSpy = vi
      .spyOn(el, 'scrollTo')
      .mockImplementation(() => undefined as unknown as void)
    const a = usePlatformsCarousel(ref(el), 1)
    a.goTo(2)
    const b = usePlatformsCarousel(ref(null), 6)
    b.goTo(2)
    expect(scrollSpy).not.toHaveBeenCalled()
  })

  it('server (sem window) sai do mount sem listener', async () => {
    const saved = process.server
    process.server = true
    try {
      const el = track()
      const addSpy = vi.spyOn(el, 'addEventListener')
      usePlatformsCarousel(ref(el), 6)
      await state.mount!()
      expect(addSpy).not.toHaveBeenCalled()
    } finally {
      process.server = saved
    }
  })

  it('desktop: variaveis GSAP executam distancia, end e onUpdate marcando ativo', async () => {
    const section = document.createElement('section')
    const el = track()
    section.appendChild(el)
    Object.defineProperty(el, 'scrollWidth', { value: 600, configurable: true })
    Object.defineProperty(el, 'clientWidth', { value: 100, configurable: true })
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: query.includes('961') ? true : false }) as MediaQueryList,
    )
    const scrollSpy = vi
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => undefined as unknown as void)
    const { active, goTo } = usePlatformsCarousel(ref(el), 6)
    await state.mount!()
    const vars = animation.to.mock.calls[0][1] as {
      x: () => number
      scrollTrigger: {
        end: () => string
        onUpdate: (self: { start: number; end: number; progress: number }) => void
      }
    }
    // distancia = scrollWidth - clientWidth = 500
    expect(vars.x()).toBe(-500)
    expect(vars.scrollTrigger.end()).toBe('+=500')
    // onUpdate guarda limites do pin e marca o card ativo pelo progresso
    vars.scrollTrigger.onUpdate({ start: 1000, end: 2000, progress: 0.5 })
    expect(active.value).toBe(3)
    // goTo com pin ativo move o scroll vertical da pagina
    goTo(2)
    expect(scrollSpy).toHaveBeenCalledWith({ top: 1400, behavior: 'smooth' })
  })
})
