import { setHeader, type H3Event } from 'h3'
import { buildMediaPackPayload } from '../utils/media-pack'

/**
 * GET /api/media-pack — ponteiro estável do pacote de mídias (Drive).
 * Em produção SSG fica pré-renderizado como JSON estático no build
 * (env NUXT_PUBLIC_DRIVE_MEDIA_URL).
 */
export async function handleMediaPack(event: H3Event) {
  setHeader(event, 'cache-control', 'public, max-age=300, s-maxage=300')
  setHeader(event, 'access-control-allow-origin', '*')

  const config = useRuntimeConfig()
  const driveMediaUrl = String(config.public?.driveMediaUrl ?? '')
  return buildMediaPackPayload(driveMediaUrl)
}

export default defineEventHandler(handleMediaPack)
