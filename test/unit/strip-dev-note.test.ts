// Test for strip-dev-note utility
// SPEC: PIANO site #248 — nota "Validado no PIANO" só em dev, fora de produção
import { describe, expect, it } from 'vitest'

import {
  stripDevNote,
  DEV_NOTE_MARKER_START,
  DEV_NOTE_MARKER_END,
} from '../../server/utils/strip-dev-note'

const SAMPLE_CONTENT = `# Layout

| Layout does not change | Click **Layout** in the header and choose **Piano** or **Classic**. |

---

<!-- piano-dev-note-start -->
---

> Validado no PIANO 2.0.0 (commit 3afa58f1; rótulos e atalhos conferidos no código do commit 3afa58f1) em Linux, 24/12/2026. Dados de demonstração sem PII.
<!-- piano-dev-note-end -->

Extra content after note.
`

const SAMPLE_CONTENT_NO_MARKERS = `# Layout

| Layout does not change | Click **Layout** in the header and choose **Piano** or **Classic**. |

---

> Validado no PIANO 2.0.0 (commit 3afa58f1; rótulos e atalhos conferidos no código do commit 3afa58f1) em Linux, 24/12/2026. Dados de demonstração sem PII.
`

const SAMPLE_CONTENT_MULTILINE_NOTE = `# Another Section

Some content.

<!-- piano-dev-note-start -->
---

> Validado no PIANO 2.0.0 (commit 3afa58f1; rótulos e atalhos conferidos no código do commit 3afa58f1) em Linux, 24/12/2026. Dados de demonstração sem PII.
<!-- piano-dev-note-end -->

More content after.
`

describe('stripDevNote', () => {
  it('removes note block with markers in production mode (isDev = false)', () => {
    const result = stripDevNote(SAMPLE_CONTENT, { isDev: false })

    expect(result).not.toContain('Validado no PIANO 2.0.0')
    expect(result).not.toContain('PII')
    expect(result).not.toContain('piano-dev-note')
    expect(result).toContain('Extra content after note')
  })

  it('preserves note block in dev mode (isDev = true)', () => {
    const result = stripDevNote(SAMPLE_CONTENT, { isDev: true })

    expect(result).toContain('Validado no PIANO 2.0.0')
    expect(result).toContain('PII')
    expect(result).toContain('Extra content after note')
  })

  it('handles multiline note content correctly', () => {
    const result = stripDevNote(SAMPLE_CONTENT_MULTILINE_NOTE, { isDev: false })

    expect(result).not.toContain('piano-dev-note')
    expect(result).toContain('Some content')
    expect(result).toContain('More content after')
  })

  it('returns content unchanged if no markers present', () => {
    const cleanContent = '# Just content\n\nNo note here.'
    const result = stripDevNote(cleanContent, { isDev: false })
    expect(result).toBe(cleanContent)
  })

  it('falls back gracefully when markers missing but note text exists', () => {
    const result = stripDevNote(SAMPLE_CONTENT_NO_MARKERS, { isDev: false })
    expect(result).toContain('Layout does not change')
    expect(result).toContain('Validado no PIANO 2.0.0')
  })
})

describe('DEV_NOTE_MARKER_START and DEV_NOTE_MARKER_END', () => {
  it('exports the expected start marker', () => {
    expect(DEV_NOTE_MARKER_START).toBe('<!-- piano-dev-note-start -->')
  })

  it('exports the expected end marker', () => {
    expect(DEV_NOTE_MARKER_END).toBe('<!-- piano-dev-note-end -->')
  })
})
