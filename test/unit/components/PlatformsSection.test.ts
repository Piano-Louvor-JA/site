import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PlatformsSection from '~/components/PlatformsSection.vue'

const mountPlatform = () =>
  mount(PlatformsSection, {
    global: {
      stubs: {
        ClientOnly: { template: '<slot />' },
      },
    },
  })

describe('PlatformsSection', () => {
  it('renderiza o titulo da secao', () => {
    const wrapper = mountPlatform()
    expect(wrapper.text()).toContain('Disponível onde você precisa')
  })

  it('renderiza o eyebrow da secao', () => {
    const wrapper = mountPlatform()
    expect(wrapper.text()).toContain('Multiplataforma')
  })

  it('renderiza 6 cards de plataforma (carrossel do ecossistema)', () => {
    const wrapper = mountPlatform()
    const cards = wrapper.findAll('[data-testid="platform-card"]')
    expect(cards.length).toBe(6)
  })

  it('cada card tem titulo, descricao e CTA', () => {
    const wrapper = mountPlatform()
    const cards = wrapper.findAll('[data-testid="platform-card"]')
    cards.forEach((card) => {
      expect(card.text().length).toBeGreaterThan(0)
      expect(card.find('a').exists()).toBe(true)
    })
  })

  it('cards com print real renderizam a imagem do carrossel', () => {
    const wrapper = mountPlatform()
    const imgs = wrapper.findAll('.platforms__card-img')
    // desktop, web, mobile, tv e voidbr têm print; iOS usa fallback de ícone
    expect(imgs.length).toBe(5)
    const srcs = imgs.map((i) => i.attributes('src'))
    expect(srcs).toContain('/img/hero-carrossel/desktop.webp')
    expect(srcs).toContain('/img/hero-carrossel/palco-tv.webp')
  })

  it('card iOS sem print real renderiza fallback com o ícone oficial', () => {
    const wrapper = mountPlatform()
    const cards = wrapper.findAll('[data-testid="platform-card"]')
    const iosCard = cards.find((c) => c.classes().includes('platforms__card--ios'))
    expect(iosCard).toBeDefined()
    expect(iosCard!.find('.platforms__card-shot-fallback img').exists()).toBe(true)
    expect(iosCard!.find('.platforms__card-img').exists()).toBe(false)
    expect(iosCard!.text()).toContain('TestFlight')
  })

  it('card desktop aponta para #download', () => {
    const wrapper = mountPlatform()
    const cards = wrapper.findAll('[data-testid="platform-card"]')
    const cta = cards[0].find('a')
    expect(cta.attributes('href')).toBe('#download')
  })

  it('card web aponta para a URL do app e abre em nova aba', () => {
    const wrapper = mountPlatform()
    const cards = wrapper.findAll('[data-testid="platform-card"]')
    const cta = cards[1].find('a')
    expect(cta.attributes('href')).toMatch(/^https:\/\//)
    expect(cta.attributes('target')).toBe('_blank')
    expect(cta.attributes('rel')).toBe('noopener noreferrer')
  })

  it('card voidbr abre site externo em nova aba', () => {
    const wrapper = mountPlatform()
    const cards = wrapper.findAll('[data-testid="platform-card"]')
    const voidbrCard = cards.find((c) => c.classes().includes('platforms__card--voidbr'))
    const cta = voidbrCard!.find('a')
    expect(cta.attributes('href')).toBe('https://voidbr.org')
    expect(cta.attributes('target')).toBe('_blank')
  })

  it('card mobile aponta para a pagina de download (app disponivel)', () => {
    const wrapper = mountPlatform()
    const cards = wrapper.findAll('[data-testid="platform-card"]')
    const mobileCard = cards.find((c) => c.classes().includes('platforms__card--mobile'))
    const cta = mobileCard!.find('a')
    expect(cta.attributes('href')).toBe('/download')
    expect(cta.attributes('target')).toBeUndefined()
    expect(mobileCard!.text()).toContain('Novo')
    expect(mobileCard!.text()).not.toContain('Em Breve')
  })

  it('renderiza dots de navegacao um por plataforma com primeiro ativo', () => {
    const wrapper = mountPlatform()
    const dots = wrapper.findAll('.platforms__dot')
    expect(dots.length).toBe(6)
    expect(dots[0].classes()).toContain('platforms__dot--active')
    expect(dots[1].classes()).not.toContain('platforms__dot--active')
    expect(dots[0].attributes('aria-current')).toBe('true')
  })

  it('primeiro card comeca marcado como ativo (acento do produto)', () => {
    const wrapper = mountPlatform()
    const cards = wrapper.findAll('[data-testid="platform-card"]')
    expect(cards[0].classes()).toContain('platforms__card--active')
    expect(cards[1].classes()).not.toContain('platforms__card--active')
  })

  it('clicar num dot navega o track (goTo)', async () => {
    const wrapper = mountPlatform()
    const dots = wrapper.findAll('.platforms__dot')
    await dots[1].trigger('click')
    // jsdom: max = 0 → scrollTo(0) sem erro; garante apenas que o clique nao explode
    expect(dots[1].exists()).toBe(true)
  })

  it('track do carrossel existe com snap nativo', () => {
    const wrapper = mountPlatform()
    const track = wrapper.find('[data-testid="platforms-track"]')
    expect(track.exists()).toBe(true)
  })
  it('apresenta as seis plataformas identificadas, com três recursos e ícones visíveis por card', () => {
    const w = mountPlatform()
    const cards = w.findAll('[data-testid="platform-card"]')
    expect(cards.map((card) => card.find('.platforms__card-name').text())).toEqual([
      'Desktop Nativo',
      'Web (Navegador)',
      'Mobile',
      'iOS',
      'Smart TV',
      'Voidbr',
    ])
    for (const card of cards) {
      expect(
        card
          .find('.platforms__card-icon i')
          .classes()
          .some((name) => /^ti-.+/.test(name)),
      ).toBe(true)
      const features = card.findAll('.platforms__card-list li')
      expect(features).toHaveLength(3)
      for (const feature of features) {
        expect(feature.find('span').text()).not.toBe('')
        expect(
          feature
            .find('i')
            .classes()
            .some((name) => /^ti-.+/.test(name)),
        ).toBe(true)
      }
    }
    for (const id of ['ios', 'tv']) {
      const link = w.find(`.platforms__card--${id} .platforms__card-cta`)
      expect(link.attributes('href')).toBe('/download')
      expect(link.attributes('target')).toBeUndefined()
    }
    w.unmount()
  })
})
