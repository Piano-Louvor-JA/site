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

  it.each(LOCALES)('%s: mesma estrutura do pt-BR, frontmatter válido e J/N', (l) => {
    const md = read(l)
    expect(shape(md)).toEqual(shape(read('pt-BR')))
    const description = /^description: ['"](.*)['"]$/m.exec(md)![1]!
    expect(description.length).toBeGreaterThanOrEqual(120)
    expect(description.length).toBeLessThanOrEqual(180)
    expect(md).toMatch(/^platform: windows$/m)
    expect(md).toMatch(/^\| `J` +\|/m)
    expect(md).toMatch(/^\| `N` +\|/m)
    expect(md).not.toMatch(/\{\w+\}/)
  })
})
