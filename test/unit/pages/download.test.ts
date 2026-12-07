import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import DownloadPage from '~/pages/download.vue'

const releaseWithoutDesktopAssets = {
  tag_name: 'v1.17.5',
  assets: [],
}

function mountDownloadPage() {
  return mount(DownloadPage, {
    global: {
      stubs: {
        ClientOnly: { template: '<slot />' },
        NuxtLink: { template: '<a :href="to"><slot /></a>', props: ['to'] },
      },
    },
  })
}

describe('DownloadPage', () => {
  beforeEach(() => {
    vi.stubGlobal('useSeoMeta', vi.fn())
    vi.stubGlobal('$fetch', vi.fn().mockResolvedValue({ total: null }))
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => releaseWithoutDesktopAssets,
      }),
    )
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('usa URLs diretas dos assets publicados para os downloads disponíveis', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          tag_name: 'v1.17.5',
          assets: [
            {
              name: 'LouvorJA.-.PIANO-1.17.5.AppImage',
              browser_download_url:
                'https://github.com/Piano-Louvor-JA/app/releases/download/v1.17.5/LouvorJA.-.PIANO-1.17.5.AppImage',
              size: 168657109,
            },
            {
              name: 'LouvorJA.-.PIANO.Setup.1.17.5.exe',
              browser_download_url:
                'https://github.com/Piano-Louvor-JA/app/releases/download/v1.17.5/LouvorJA.-.PIANO.Setup.1.17.5.exe',
              size: 127700720,
            },
          ],
        }),
      }),
    )

    const wrapper = mountDownloadPage()
    await flushPromises()

    const downloadControls = wrapper.findAll('.download-cards .download-card__btn')

    const hrefs = downloadControls
      .map((c) => c.attributes('href'))
      .filter((h) => typeof h === 'string' && h.includes('/releases/download/v1.17.5/'))
    expect(hrefs.length).toBeGreaterThanOrEqual(2)
    expect(hrefs[0]).toContain('.AppImage')
    expect(hrefs[1]).toContain('.exe')
  })

  it('não redireciona para o repositório quando não há asset para uma plataforma', async () => {
    const wrapper = mountDownloadPage()
    await flushPromises()

    const downloadControls = wrapper.findAll('.download-cards .download-card__btn')

    expect(downloadControls).toHaveLength(3)
    expect(downloadControls.every((control) => control.attributes('href') === undefined)).toBe(true)
    expect(
      downloadControls.every((control) =>
        control.classes().includes('download-card__btn--disabled'),
      ),
    ).toBe(true)
    expect(wrapper.html()).not.toContain('https://github.com/Piano-Louvor-JA/app/releases')
    expect(wrapper.text()).toContain('Em breve')
  })

  it('não exibe o badge de instalações quando a API retorna null (fallback silencioso)', async () => {
    const wrapper = mountDownloadPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="download-installs-badge"]').exists()).toBe(false)
  })

  it('exibe o badge de instalações formatado quando a API retorna total', async () => {
    vi.stubGlobal('$fetch', vi.fn().mockResolvedValue({ total: 1234 }))

    const wrapper = mountDownloadPage()
    await flushPromises()

    const badge = wrapper.find('[data-testid="download-installs-badge"]')
    expect(badge.exists()).toBe(true)
    expect(badge.text()).toContain('Instalações')
    expect(badge.text()).toContain('1.234')
  })

  it('exibe a seção Mídias com link para /midias', async () => {
    const wrapper = mountDownloadPage()
    await flushPromises()

    const section = wrapper.find('.download-midias')
    expect(section.exists()).toBe(true)
    expect(section.text()).toContain('Mídias do LouvorJA')

    const cta = wrapper.find('.download-midias__cta')
    expect(cta.exists()).toBe(true)
    expect(cta.attributes('href')).toBe('/midias')
    expect(cta.text()).toContain('Abrir Mídias')
  })
})

describe('DownloadPage — Outras formas de instalar (SPEC-download-alternativos v1.1.0)', () => {
  const DL = 'https://github.com/Piano-Louvor-JA/app/releases/download/v1.38.1/'
  const V1381_ASSETS = [
    'LouvorJA-PIANO-1.38.1-x86_64.AppImage',
    'LouvorJA-PIANO-1.38.1-arm64.AppImage',
    'LouvorJA-PIANO-1.38.1-amd64.deb',
    'LouvorJA-PIANO-1.38.1-arm64.deb',
    'LouvorJA-PIANO-1.38.1-x86_64.rpm',
    'LouvorJA-PIANO-1.38.1-aarch64.rpm',
    'LouvorJA-PIANO-1.38.1-x64.pacman',
    'LouvorJA-PIANO-1.38.1-aarch64.pacman',
    'LouvorJA-PIANO-1.38.1-x64.tar.gz',
    'LouvorJA-PIANO-1.38.1-arm64.tar.gz',
    'louvorja-piano_1.38.1_amd64.snap',
    'louvorja-piano.flatpak',
    // Setup ANTES do portable: o matcher deve excluir o portable (RF-03)
    'LouvorJA-PIANO-1.38.1-x64.exe',
    'LouvorJA-PIANO-1.38.1-portable-x64.exe',
    'LouvorJA-PIANO-1.38.1-x64.appx',
    'LouvorJA-PIANO-1.38.1-universal.dmg',
    'LouvorJA-PIANO-1.38.1-universal.zip',
  ].map((name) => ({ name, browser_download_url: `${DL}${name}`, size: 1000 }))

  const ALT_KEYS = [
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
    'win-portable',
    'win-appx',
    'mac-zip',
  ]

  function stubRelease(assets: unknown[]) {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ tag_name: 'v1.38.1', assets }),
      }),
    )
  }

  it('AC-2: renderiza a seção alternativa com links diretos dos 13 assets', async () => {
    stubRelease(V1381_ASSETS)
    const wrapper = mountDownloadPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="download-alt"]').exists()).toBe(true)

    const links = wrapper.findAll('[data-testid^="download-alt-link-"]')
    expect(links).toHaveLength(ALT_KEYS.length)

    for (const key of ALT_KEYS) {
      const link = wrapper.find(`[data-testid="download-alt-link-${key}"]`)
      expect(link.exists(), `link ${key} deve existir`).toBe(true)
      expect(link.attributes('href')).toContain('/releases/download/v1.38.1/')
    }

    // Nenhum item em modo "Em breve" quando todos os assets existem
    expect(wrapper.findAll('[data-testid^="download-alt-soon-"]')).toHaveLength(0)

    // Grupos por plataforma
    expect(wrapper.find('[data-testid="download-alt-group-linux"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="download-alt-group-windows"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="download-alt-group-macos"]').exists()).toBe(true)
  })

  it('AC-2: release sem assets alternativos → todos os itens "Em breve" sem href', async () => {
    stubRelease([])
    const wrapper = mountDownloadPage()
    await flushPromises()

    expect(wrapper.findAll('[data-testid^="download-alt-link-"]')).toHaveLength(0)
    expect(wrapper.findAll('[data-testid^="download-alt-soon-"]')).toHaveLength(ALT_KEYS.length)
  })

  it('AC-3 (v1.1.0): nenhuma loja (MS Store/Flathub/Snapcraft) na página', async () => {
    stubRelease(V1381_ASSETS)
    const wrapper = mountDownloadPage()
    await flushPromises()

    const html = wrapper.html()
    expect(html).not.toContain('apps.microsoft.com')
    expect(html).not.toContain('flathub')
    expect(html).not.toContain('snapcraft')
  })

  it('AC-4 (RF-03): card recomendado do Windows linka o Setup, NÃO o portable', async () => {
    stubRelease(V1381_ASSETS)
    const wrapper = mountDownloadPage()
    await flushPromises()

    const btns = wrapper.findAll('.download-cards .download-card__btn')
    expect(btns).toHaveLength(3)
    const winHref = btns[1]?.attributes('href')
    expect(winHref).toContain('x64.exe')
    expect(winHref).not.toContain('portable')

    // Portable aparece APENAS na seção alternativa
    const portableLink = wrapper.find('[data-testid="download-alt-link-win-portable"]')
    expect(portableLink.attributes('href')).toContain('portable-x64.exe')
  })
})
