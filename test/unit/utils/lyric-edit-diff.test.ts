import { describe, expect, it } from 'vitest'
import { diffStanzas, timeDelta, type Stanza } from '~/utils/lyric-edit-diff'

const s = (lyric: string, time: number, timeEnd?: number): Stanza => ({ lyric, time, timeEnd })

describe('diffStanzas (RF-9: diff por estrofe)', () => {
  it('marca igual quando letra e tempo não mudam', () => {
    const r = diffStanzas([s('a', 0), s('b', 5)], [s('a', 0), s('b', 5)])
    expect(r.map((x) => x.kind)).toEqual(['igual', 'igual'])
  })

  it('marca alterada quando muda letra ou tempo, com Δ de tempo', () => {
    const r = diffStanzas([s('a', 0), s('b', 5)], [s('a', 0), s('b', 6.5)])
    expect(r[1]).toMatchObject({ kind: 'alterada', delta: 1.5 })
    expect(r[0]!.kind).toBe('igual')
    const t = diffStanzas([s('a', 0)], [s('a2', 0)])
    expect(t[0]).toMatchObject({ kind: 'alterada', delta: 0 })
  })

  it('marca dividida: 1 estrofe oficial vira 2+ propostas', () => {
    const r = diffStanzas([s('a b', 0), s('c', 9)], [s('a', 0), s('b', 4), s('c', 9)])
    expect(r.map((x) => x.kind)).toEqual(['dividida', 'dividida', 'igual'])
    expect(r[0]!.official?.lyric).toBe('a b')
    expect(r[1]!.official).toBeUndefined()
  })

  it('marca mesclada: 2+ oficiais viram 1 proposta', () => {
    const r = diffStanzas([s('a', 0), s('b', 4), s('c', 9)], [s('a b', 0), s('c', 9)])
    expect(r.map((x) => x.kind)).toEqual(['mesclada', 'mesclada', 'igual'])
    expect(r[0]!.proposed?.lyric).toBe('a b')
    expect(r[1]!.proposed).toBeUndefined()
  })

  it('listas vazias → vazio', () => {
    expect(diffStanzas([], [])).toEqual([])
  })

  it('resíduo sem par (só oficial ou só proposta) vira alterada isolada', () => {
    const r = diffStanzas([s('a', 0)], [s('a', 0), s('x', 3)])
    expect(r[1]).toMatchObject({ kind: 'alterada' })
    expect(r[1]!.official).toBeUndefined()
    const r2 = diffStanzas([s('a', 0), s('x', 3)], [s('a', 0)])
    expect(r2[1]).toMatchObject({ kind: 'alterada' })
    expect(r2[1]!.proposed).toBeUndefined()
  })
})

describe('timeDelta', () => {
  it('arredonda em ms e é 0 sem par', () => {
    expect(timeDelta(s('a', 1.2), s('a', 1.2000004))).toBe(0)
    expect(timeDelta(s('a', 1), s('a', 2.3456))).toBe(1.346)
    expect(timeDelta(undefined, s('a', 1))).toBe(0)
  })
})
