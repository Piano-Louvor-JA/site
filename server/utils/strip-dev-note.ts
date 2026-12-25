// strip-dev-note — remove bloco da nota "Validado no PIANO" em produção
// SPEC: PIANO site #248 — nota só em dev, fora de produção
// Usada tanto no hook content:file:beforeParse (HTML/payload) quanto no build do llms-full.txt.

export const DEV_NOTE_MARKER_START = '<!-- piano-dev-note-start -->'
export const DEV_NOTE_MARKER_END = '<!-- piano-dev-note-end -->'

export function stripDevNote(markdown: string, options: { isDev: boolean }): string {
  if (options.isDev) {
    return markdown
  }

  const start = markdown.indexOf(DEV_NOTE_MARKER_START)
  const end = markdown.indexOf(DEV_NOTE_MARKER_END)

  // Sem marcadores — nada a remover
  if (start === -1 || end === -1 || end < start) {
    return markdown
  }

  // Remove do início do marcador start até depois do marcador end
  return markdown.slice(0, start) + markdown.slice(end + DEV_NOTE_MARKER_END.length)
}
