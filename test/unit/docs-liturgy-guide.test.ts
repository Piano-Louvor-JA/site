import { readFileSync, readdirSync } from 'node:fs'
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

describe('guia da Liturgia — 15 idiomas', () => {
  it('cobre 15 locales', () => expect(LOCALES).toHaveLength(15))

  it.each(LOCALES)('%s: mesma estrutura do pt-BR, frontmatter válido e tipos completos', (l) => {
    const md = read(l)
    expect(shape(md)).toEqual(shape(read('pt-BR')))
    const description = /^description: ['"](.*)['"]$/m.exec(md)![1]!
    expect(description.length).toBeGreaterThanOrEqual(120)
    expect(description.length).toBeLessThanOrEqual(180)
    expect(md).toMatch(/^platform: windows$/m)
    expect(md.match(/^\|.*\|$/gm)).toHaveLength(6) // cabeçalho, separador e 4 grupos de tipos
    expect(md).not.toMatch(/^\| `[JN]` +\|/m) // atalhos J/N não existem no app
    // nem no texto nem na description (SEO)
    expect(md).not.toMatch(
      /atalho|shortcut|atajo|raccourci|scorciatoi|sneltoets|skrót|клавиш|клавіш|kısayol|اختصار|शॉर्टकट|ショートカット|キー操作|단축키|快捷键/i,
    )
    expect(md).not.toMatch(/\{\w+\}/)
    // CommonMark: ** entre pontuação e letra não fecha o negrito (sai literal em ja/ko/zh)
    const bolds = md.match(/\*\*[^*\n]+\*\*[\p{L}\p{N}]?/gu) ?? []
    expect(bolds.filter((b) => /\p{P}\*\*[\p{L}\p{N}]$/u.test(b))).toEqual([])
  })
})
