import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const DOCS = resolve(process.cwd(), 'content/docs')
const LOCALES = readdirSync(DOCS)
const read = (l: string) => readFileSync(resolve(DOCS, l, 'liturgy.md'), 'utf8')
const shape = (md: string) => ({
  headings: md.match(/^#+(?= )/gm),
  items: md.match(/^(\d+\.|-) /gm),
  rows: md.match(/^\|.*\|$/gm)?.length,
})

const BEFORE: Record<string, string> = {
  'pt-BR': 'Antes de começar',
  en: 'Before you start',
  es: 'Antes de empezar',
  fr: 'Avant de commencer',
  it: 'Prima di iniziare',
  nl: 'Voordat je begint',
  pl: 'Zanim zaczniesz',
  ru: 'Перед началом',
  uk: 'Перед початком',
  tr: 'Başlamadan önce',
  ar: 'قبل أن تبدأ',
  hi: 'शुरू करने से पहले',
  ja: '始める前に',
  ko: '시작하기 전에',
  zh: '开始之前',
}

describe('guia da Liturgia — 15 idiomas', () => {
  it('cobre 15 locales', () => expect(LOCALES).toHaveLength(15))

  it.each(LOCALES)('%s: mesma estrutura do pt-BR, frontmatter válido e tipos completos', (l) => {
    const md = read(l)
    expect(shape(md)).toEqual(shape(read('pt-BR')))
    const description = /^description: ['"](.*)['"]$/m.exec(md)![1]!
    expect(description.length).toBeGreaterThanOrEqual(120)
    expect(description.length).toBeLessThanOrEqual(180)
    expect(md).toMatch(/^platform: windows$/m)
    expect(md.match(/^\|.*\|$/gm)).toHaveLength(11) // 4 grupos de tipos + 3 atalhos, com cabeçalhos
    expect(md).not.toMatch(/^\| `[JN]` +\|/m) // atalhos J/N não existem no app
    // J/N não existem no app capturado
    expect(md).not.toMatch(/^\| `[JN]` /m)

    // cada print existe no repo e aparece em todos os idiomas
    const imgs = [...md.matchAll(/src="(\/img\/docs-liturgy\/[^"]+)"/g)].map((m) => m[1]!)
    expect(imgs).toHaveLength(12)
    for (const src of imgs)
      expect(existsSync(resolve(process.cwd(), `public${src}`)), src).toBe(true)
    expect(md).not.toMatch(/\{\w+\}/)
    // pré-requisitos abrem o guia, logo após a nota sobre o idioma dos prints
    expect(/^## (.*)$/m.exec(md)![1]).toBe(BEFORE[l])
    expect(md.split(/^## /m)[0]).toMatch(/^> \*\*/m)
    // desktop: a seta abre a janela de controle; projetar e encerrar são feitos nela
    const note = md.split(/^(?=### )/m).find((sec) => sec.includes('liturgy-projetar.png'))!
    expect(note.match(/^\d\. /gm)).toHaveLength(3)
    expect(note).not.toContain('`Esc`')
    // nenhuma seção só com título e print
    const empty = md
      .split(/^(?=#{1,3} )/m)
      .slice(1)
      .filter((sec) => !sec.replace(/^#.*$|<img[^>]*>/gm, '').trim())
    expect(empty).toEqual([])
    // CommonMark: ** entre pontuação e letra não fecha o negrito (sai literal em ja/ko/zh)
    const bolds = md.match(/\*\*[^*\n]+\*\*[\p{L}\p{N}]?/gu) ?? []
    expect(bolds.filter((b) => /\p{P}\*\*[\p{L}\p{N}]$/u.test(b))).toEqual([])
  })
})
