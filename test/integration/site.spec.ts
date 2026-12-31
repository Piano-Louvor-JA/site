import { describe, it, expect } from 'vitest'
import { setup, $fetch } from '@nuxt/test-utils/e2e'

// Um arquivo só: cada arquivo com setup() faz um build completo do Nuxt.
describe('site servido pelo Nuxt', async () => {
  await setup({ rootDir: process.cwd(), setupTimeout: 360_000 })

  describe('contrato HTTP do Nitro', () => {
    it.each(['/api/auth/verify', '/api/admin/community/members'])(
      'mantém 401 sem token em %s',
      async (path) => {
        await expect($fetch(path)).rejects.toMatchObject({ statusCode: 401 })
      },
    )

    it('renderiza o sitemap', async () => {
      expect(await $fetch('/sitemap.xml')).toContain('<urlset')
    })

    it('rota inexistente responde 404', async () => {
      await expect($fetch('/rota-que-nao-existe')).rejects.toMatchObject({ statusCode: 404 })
    })
  })

  describe('idiomas', () => {
    it.each([
      ['/', 'pt-BR', /Funcionalidades/i],
      ['/en', 'en', /Features/i],
      ['/es', 'es', /Características|Cómo Funciona/i],
    ])('%s renderiza em %s', async (path, lang, text) => {
      const html = await $fetch<string>(path)
      expect(html).toMatch(new RegExp(`<html[^>]*lang="${lang}"`, 'i'))
      expect(html).toMatch(text)
      expect(html).toMatch(/rel="canonical"/i)
      for (const alternate of ['pt-BR', 'en', 'es']) {
        expect(html).toMatch(new RegExp(`hreflang="${alternate}"`, 'i'))
      }
    })

    it.each([
      ['/en/docs', /Documentation|Guide/i],
      ['/es/docs', /Documentación|Guía/i],
      ['/en/contact', /Contact/i],
      ['/es/contact', /Contacto|Contáctanos/i],
    ])('traduz %s', async (path, text) => {
      expect(await $fetch<string>(path)).toMatch(text)
    })
  })

  describe('SEO', () => {
    it('home traz Open Graph, Twitter Card, JSON-LD e ícones', async () => {
      const html = await $fetch<string>('/')
      for (const property of ['og:title', 'og:description', 'og:image', 'og:url']) {
        expect(html).toContain(`property="${property}"`)
      }
      for (const name of ['twitter:card', 'twitter:title']) {
        expect(html).toContain(`name="${name}"`)
      }
      expect(html).toContain('application/ld+json')
      expect(html).toMatch(/<link[^>]+rel="icon"[^>]+href="\/favicon\.ico"/)
      expect(html).toMatch(/<link[^>]+rel="manifest"[^>]+href="\/manifest\.json"/)
    })

    it.each([
      ['/', /PIANO LouvorJA/i],
      ['/docs', /Docs|Documenta/i],
      ['/contact', /Contato/i],
      ['/privacy', /Privacidade/i],
      ['/terms', /Termos/i],
    ])('%s tem título próprio', async (path, title) => {
      const html = await $fetch<string>(path)
      expect(html.match(/<title[^>]*>([^<]*)/i)?.[1]).toMatch(title)
    })

    it('abre o guia do Windows, não o índice da documentação', async () => {
      const html = await $fetch<string>('/docs/install/windows')
      expect(html).toContain('TechArticle')
      expect(html).not.toContain('Doc not found')
    })
  })
})
