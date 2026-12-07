/**
 * Contrato público do pacote de mídias (Google Drive / URL direta).
 * Usado por GET /api/media-pack e pelo app desktop.
 */

const DRIVE_FILE_RE =
  /(?:drive\.google\.com\/file\/d\/|drive\.google\.com\/open\?id=|docs\.google\.com\/.*?[?&]id=)([a-zA-Z0-9_-]+)/i

const DEFAULT_FILE_NAME = 'LouvorJA-PIANO.tar.gz'

export type MediaPackPayload = {
  available: boolean
  url: string
  downloadUrl: string
  fileName: string
}

/** Extrai o id de um link de arquivo do Google Drive (view/open/share). */
export function driveFileIdFromUrl(url: string): string | null {
  const match = String(url || '').match(DRIVE_FILE_RE)
  return match?.[1] ?? null
}

/**
 * Converte link de visualização do Drive em URL de download direto.
 * Se não for Drive, devolve a URL original.
 */
export function toDriveDownloadUrl(url: string): string {
  const trimmed = String(url || '').trim()
  if (!trimmed) return ''
  const id = driveFileIdFromUrl(trimmed)
  if (!id) return trimmed
  return `https://drive.google.com/uc?export=download&id=${id}`
}

/** Nome sugerido para salvar o pacote (extensão do path, se houver). */
export function suggestedMediaPackFileName(url: string): string {
  try {
    const pathname = new URL(url).pathname
    const base = pathname.split('/').filter(Boolean).pop() || ''
    if (/\.(tar\.gz|tgz|tar|zip|rar)$/i.test(base)) return base
  } catch {
    /* ignore */
  }
  return DEFAULT_FILE_NAME
}

export function buildMediaPackPayload(driveMediaUrl: string): MediaPackPayload {
  const url = String(driveMediaUrl || '').trim()
  if (!url) {
    return {
      available: false,
      url: '',
      downloadUrl: '',
      fileName: DEFAULT_FILE_NAME,
    }
  }
  const downloadUrl = toDriveDownloadUrl(url)
  return {
    available: true,
    url,
    downloadUrl,
    fileName: suggestedMediaPackFileName(url),
  }
}
