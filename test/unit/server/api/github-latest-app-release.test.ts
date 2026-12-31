import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getLatestRelease = vi.hoisted(() => vi.fn())
vi.mock('@octokit/rest', () => ({
  Octokit: class {
    rest = { repos: { getLatestRelease } }
  },
}))

import handler from '../../../../server/api/github/latest-app-release.get'
import { clearGithubCache } from '../../../../server/utils/github-cache'

const BASE = 'https://github.com/Piano-Louvor-JA/app/releases'
const run = () =>
  (handler as unknown as (e: unknown) => Promise<Record<string, unknown>>)({
    node: { req: {}, res: { setHeader: vi.fn() } },
    res: { headers: new Headers() },
  })

describe('GET /api/github/latest-app-release com a API do GitHub no limite', () => {
  beforeEach(() => {
    clearGithubCache()
    vi.stubEnv('VITEST', '')
    vi.stubGlobal('setHeader', vi.fn())
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    getLatestRelease.mockRejectedValue(new Error('rate limit'))
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('usa a release atual da página pública, não o snapshot', async () => {
    const href = '/Piano-Louvor-JA/app/releases/download/v9.9.9/LouvorJA-PIANO-9.9.9-x64.exe'
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/latest')
          ? { ok: true, status: 200, url: `${BASE}/tag/v9.9.9` }
          : {
              ok: true,
              status: 200,
              text: async () =>
                `<a href="${href}">x</a><a href="/Piano-Louvor-JA/app/archive/refs/tags/v9.9.9.zip">s</a>`,
            },
      ),
    )
    expect(await run()).toEqual({
      tag_name: 'v9.9.9',
      assets: [
        {
          name: 'LouvorJA-PIANO-9.9.9-x64.exe',
          browser_download_url: `${BASE}/download/v9.9.9/LouvorJA-PIANO-9.9.9-x64.exe`,
          size: 0,
        },
      ],
    })
  })

  it('só cai no snapshot quando a página pública também falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    expect(await run()).toMatchObject({ snapshot: true })
  })
})
