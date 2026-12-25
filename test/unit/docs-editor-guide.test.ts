// SPEC editor-tour-guia v1.1.0 — RF-19/20/21: guia do Editor nos 15 idiomas.
import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'

const ROOT = resolve(__dirname, '../..')
const LOCALES = [
  'ar',
  'en',
  'es',
  'fr',
  'hi',
  'it',
  'ja',
  'ko',
  'nl',
  'pl',
  'pt-BR',
  'ru',
  'tr',
  'uk',
  'zh',
]
const IMG_DIR = resolve(ROOT, 'public/img/docs-editor')
const read = (l: string) => {
  const f = resolve(ROOT, `content/docs/${l}/lyrics-editor.md`)
  return existsSync(f) ? readFileSync(f, 'utf8') : ''
}

interface Shape {
  headings: number[]
  images: string[]
  tables: Array<{ rows: number; cols: number }>
  listItems: number[]
  quotes: number
  codeFences: number
}

/** Estrutura independente do idioma: títulos, imagens, tabelas, listas, citações. */
function shape(md: string): Shape {
  const body = md.replace(/^---\n[\s\S]*?\n---\n/, '')
  const lines = body.split('\n')
  const headings: number[] = []
  const tables: Shape['tables'] = []
  const listItems: number[] = []
  let quotes = 0
  let inQuote = false
  let curTable: { rows: number; cols: number } | null = null
  let items = 0
  for (const line of lines) {
    const h = /^(#{1,6})\s/.exec(line)
    if (h) {
      headings.push(h[1]!.length)
      listItems.push(items)
      items = 0
    }
    if (/^\s*(?:[-*]|\d+\.)\s/.test(line)) items++
    if (line.startsWith('|')) {
      const cols = line.split('|').length - 2
      if (!curTable) {
        curTable = { rows: 0, cols }
        tables.push(curTable)
      }
      if (!/^\|\s*:?-{2,}/.test(line)) curTable.rows++
    } else curTable = null
    if (line.startsWith('>')) {
      if (!inQuote) quotes++
      inQuote = true
    } else inQuote = false
  }
  listItems.push(items)
  const images = [...body.matchAll(/<img\s[^>]*src="([^"]+)"/g)].map((m) => m[1]!)
  return {
    headings,
    images,
    tables,
    listItems,
    quotes,
    codeFences: (body.match(/```/g) ?? []).length,
  }
}

const frontmatter = (md: string) => /^---\n([\s\S]*?)\n---/.exec(md)?.[1] ?? ''

describe('guia do Editor — 15 idiomas (RF-13b/19)', () => {
  it.each(LOCALES)('%s: lyrics-editor.md existe', (l) => {
    expect(existsSync(resolve(ROOT, `content/docs/${l}/lyrics-editor.md`)), `falta ${l}`).toBe(true)
  })

  const base = shape(read('pt-BR'))
  it.each(LOCALES.filter((l) => l !== 'pt-BR'))('%s: estrutura igual à do pt-BR', (l) => {
    const s = shape(read(l))
    expect(s.headings, `${l}: níveis de título`).toEqual(base.headings)
    expect(s.images, `${l}: sequência de imagens`).toEqual(base.images)
    expect(s.tables, `${l}: linhas/colunas das tabelas (inclui atalhos)`).toEqual(base.tables)
    expect(s.listItems, `${l}: itens de lista por seção`).toEqual(base.listItems)
    expect(s.quotes, `${l}: blocos-citação`).toBe(base.quotes)
    expect(s.codeFences, `${l}: code fences`).toBe(base.codeFences)
  })

  it.each(LOCALES.filter((l) => l !== 'pt-BR'))(
    '%s: texto realmente traduzido (não cópia do pt-BR/en)',
    (l) => {
      const t = read(l)
      expect(t).not.toBe(read('pt-BR'))
      if (l !== 'en') expect(t).not.toBe(read('en'))
    },
  )

  it.each(LOCALES)('%s: frontmatter preservado e com menção a Slides', (l) => {
    const md = read(l)
    const fm = frontmatter(md)
    for (const k of ['nav_order: 7', 'platform: app', 'reviewed_at: 2026-12-24', 'toc: true']) {
      expect(fm, `${l}: ${k}`).toContain(k)
    }
    const pending = /^translation_review: pending-native$/m.test(fm)
    expect(pending, `${l}: translation_review`).toBe(l !== 'pt-BR' && l !== 'en')
  })

  it.each(LOCALES)('%s: tabela de atalhos preserva as teclas literais', (l) => {
    const md = read(l)
    for (const k of [
      '`Ctrl + N`',
      '`Ctrl + L`',
      '`Enter`',
      '`Shift + Enter`',
      '`K`',
      '`J`',
      '`M`',
      '`Backspace`',
    ]) {
      expect(md, `${l}: ${k}`).toContain(k)
    }
  })
})

describe('guia do Editor — glossário travado nas chaves do app (RF-21)', () => {
  const gl = JSON.parse(
    readFileSync(resolve(ROOT, 'scripts/editor-guide/glossary.json'), 'utf8'),
  ) as {
    terms: Record<string, Record<string, string>>
  }
  // termos que o guia cita literalmente (negrito) em todos os idiomas
  const REQUIRED = [
    'create_collection',
    'new_single',
    'add_stanza',
    'paste_lyric',
    'add_audio',
    'mark',
    'save',
    'bg_upload',
    'bg_remove',
    'bg_local',
    'layout',
    'piano',
    'classic',
    'slides',
  ]
  const strip = (v: string) => v.replace(/\s*[({（]\{n\}[)}）]/, '').trim()
  it.each(LOCALES)('%s: layout Slides aparece com o rótulo do app em todos os pontos', (l) => {
    const md = read(l)
    const label = strip(gl.terms[l]!.slides!)
    const lines = md.split('\n')
    const fmEnd = lines.indexOf('---', 1)
    const body = lines.slice(fmEnd + 1)
    const inFm = (key: string) => lines.slice(0, fmEnd).find((x) => x.startsWith(`${key}:`)) ?? ''
    // introdução: 1º parágrafo após o H1
    const h1 = body.findIndex((x) => /^# /.test(x))
    const intro = body.slice(h1 + 1).find((x) => x.trim() && !x.startsWith('>')) ?? ''
    // "Antes de começar": 1º bloco-citação
    const before = body.find((x) => x.startsWith('>')) ?? ''
    // seção 6 (player): último item de lista antes do H2 seguinte; seção 7: título + corpo
    const h2 = body.map((x, i) => (/^## /.test(x) ? i : -1)).filter((i) => i >= 0)
    // seções numeradas ("## 6. …" / "## 7. …"); a última H2 é "Problemas comuns"
    const num = (n: number) => h2.findIndex((i) => body[i]!.startsWith(`## ${n}.`))
    const sec = (k: number) =>
      body.slice(h2[k]!, h2[k + 1] ?? body.length).filter((x) => !x.startsWith('<img'))
    expect(num(6), `${l}: seção 6`).toBeGreaterThan(-1)
    expect(num(7), `${l}: seção 7`).toBeGreaterThan(-1)
    const player = sec(num(6))
      .filter((x) => /^- /.test(x))
      .at(-1)!
    const switchSec = sec(num(7))
    const switchTitle = switchSec[0]!
    const switchBody = switchSec.slice(1).join('\n')
    // "Problemas comuns": última linha da tabela (Layout não muda)
    const problems = sec(h2.length - 1)
      .filter((x) => x.startsWith('|'))
      .at(-1)!
    const points: Record<string, string> = {
      descrição: inFm('description'),
      introdução: intro,
      'antes de começar': before,
      'player (K sem efeito)': player,
      'título Trocar layout': switchTitle,
      'texto Trocar layout': switchBody,
      'problemas comuns': problems,
    }
    for (const [name, text] of Object.entries(points)) {
      expect(text, `${l}: ${name} sem o rótulo "${label}"`).toContain(label)
    }
  })

  it('glossário cobre os 15 idiomas', () => {
    expect(Object.keys(gl.terms).sort()).toEqual([...LOCALES].sort())
  })
  it.each(LOCALES)('%s: usa o valor literal do app', (l) => {
    const md = read(l)
    for (const k of REQUIRED) {
      const v = strip(gl.terms[l]![k]!)
      expect(md, `${l}: termo ${k} = "${v}"`).toContain(v)
    }
  })
})

describe('guia do Editor — imagens (RF-20)', () => {
  const referenced = new Set<string>()
  for (const l of LOCALES) {
    for (const m of read(l).matchAll(/<img\s[^>]*>/g)) {
      const tag = m[0]
      const src = /src="([^"]+)"/.exec(tag)?.[1] ?? ''
      referenced.add(src)
      expect(/alt="[^"]+"/.test(tag), `${l}: img sem alt (${src})`).toBe(true)
      expect(tag, `${l}: loading`).toContain('loading="lazy"')
    }
  }
  it('arquivos existem, ≤ 200 KB e dimensões declaradas = reais', () => {
    for (const src of referenced) {
      expect(src.startsWith('/img/docs-editor/'), src).toBe(true)
      const f = resolve(ROOT, 'public' + src)
      expect(existsSync(f), `falta ${src}`).toBe(true)
      expect(statSync(f).size).toBeLessThanOrEqual(200 * 1024)
      const buf = readFileSync(f)
      const w = buf.readUInt32BE(16)
      const h = buf.readUInt32BE(20)
      for (const l of LOCALES) {
        for (const m of read(l).matchAll(/<img\s[^>]*src="([^"]+)"[^>]*>/g)) {
          if (m[1] !== src) continue
          expect(m[0], `${l}: width de ${src}`).toContain(`width="${w}"`)
          expect(m[0], `${l}: height de ${src}`).toContain(`height="${h}"`)
        }
      }
    }
  })
  it('todo PNG do diretório é referenciado e não há duplicata byte-idêntica', () => {
    const files = readdirSync(IMG_DIR).filter((f) => f.endsWith('.png'))
    const hashes = new Map<string, string>()
    for (const f of files) {
      expect(referenced.has(`/img/docs-editor/${f}`), `órfã: ${f}`).toBe(true)
      const h = createHash('sha256')
        .update(readFileSync(resolve(IMG_DIR, f)))
        .digest('hex')
      expect(hashes.has(h), `duplicata: ${f} = ${hashes.get(h)}`).toBe(false)
      hashes.set(h, f)
    }
  })
})

describe('guia do Editor — i18n do card (docs.guides.cards.editorGuide)', () => {
  const en = JSON.parse(readFileSync(resolve(ROOT, 'i18n/en.json'), 'utf8')).docs.guides.cards
    .editorGuide
  it.each(LOCALES.filter((l) => l !== 'en'))('%s: card traduzido', (l) => {
    const c = JSON.parse(readFileSync(resolve(ROOT, `i18n/${l}.json`), 'utf8')).docs.guides.cards
      .editorGuide
    expect(c.title, `${l}.title`).toBeTruthy()
    expect(c.desc, `${l}.desc`).toBeTruthy()
    if (l !== 'pt-BR') {
      expect(c.title, `${l}.title ainda em inglês`).not.toBe(en.title)
      expect(c.desc, `${l}.desc ainda em inglês`).not.toBe(en.desc)
    }
  })
})
