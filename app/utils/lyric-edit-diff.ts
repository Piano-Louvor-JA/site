/**
 * Diff por estrofe entre a letra oficial e a correção proposta (SPEC RF-9).
 * Sem lib: alinhamento guloso O(n). Classes: igual | alterada | dividida | mesclada.
 * ponytail: guloso não acha o alinhamento ótimo em edições muito embaralhadas
 * (cai em `alterada`); trocar por LCS se o concílio pedir.
 */
export interface Stanza {
  lyric: string
  time: number
  timeEnd?: number
}

export type DiffKind = 'igual' | 'alterada' | 'dividida' | 'mesclada'

export interface DiffRow {
  kind: DiffKind
  official?: Stanza
  proposed?: Stanza
  /** proposed.time - official.time em segundos (0 sem par) */
  delta: number
}

const norm = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim()
const join = (xs: Stanza[]) => norm(xs.map((x) => x.lyric).join(' '))

export function timeDelta(a?: Stanza, b?: Stanza): number {
  if (!a || !b) return 0
  return Math.round((b.time - a.time) * 1000) / 1000
}

/** Menor n≥2 (≤ máx) tal que concat(list[from..from+n]) == alvo, ou 0. */
function groupLen(list: Stanza[], from: number, target: string, max = 8): number {
  for (let n = 2; n <= max && from + n <= list.length; n++) {
    if (join(list.slice(from, from + n)) === target) return n
  }
  return 0
}

export function diffStanzas(official: Stanza[], proposed: Stanza[]): DiffRow[] {
  const rows: DiffRow[] = []
  let i = 0
  let j = 0
  while (i < official.length || j < proposed.length) {
    const o = official[i]
    const p = proposed[j]
    if (o && p) {
      if (norm(o.lyric) === norm(p.lyric)) {
        const delta = timeDelta(o, p)
        const same = delta === 0 && (o.timeEnd ?? null) === (p.timeEnd ?? null)
        rows.push({ kind: same ? 'igual' : 'alterada', official: o, proposed: p, delta })
        i++
        j++
        continue
      }
      const split = groupLen(proposed, j, norm(o.lyric))
      if (split) {
        rows.push({ kind: 'dividida', official: o, proposed: proposed[j]!, delta: timeDelta(o, p) })
        for (let k = 1; k < split; k++) {
          rows.push({ kind: 'dividida', proposed: proposed[j + k]!, delta: 0 })
        }
        i++
        j += split
        continue
      }
      const merge = groupLen(official, i, norm(p.lyric))
      if (merge) {
        rows.push({ kind: 'mesclada', official: o, proposed: p, delta: timeDelta(o, p) })
        for (let k = 1; k < merge; k++) {
          rows.push({ kind: 'mesclada', official: official[i + k]!, delta: 0 })
        }
        i += merge
        j++
        continue
      }
      rows.push({ kind: 'alterada', official: o, proposed: p, delta: timeDelta(o, p) })
      i++
      j++
      continue
    }
    rows.push({ kind: 'alterada', official: o, proposed: p, delta: 0 })
    if (o) i++
    else j++
  }
  return rows
}
