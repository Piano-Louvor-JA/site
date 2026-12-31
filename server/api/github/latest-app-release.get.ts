import { Octokit } from '@octokit/rest'
import { githubCached } from '../../utils/github-cache'
import { fetchLatestAppReleaseFromPage, type AppRelease } from '../../utils/github-release-page'
import { LATEST_APP_SNAPSHOT } from '../../utils/github-snapshots'

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN,
})

async function fetchLatestAppRelease(): Promise<AppRelease> {
  try {
    const { data } = await octokit.rest.repos.getLatestRelease({
      owner: 'Piano-Louvor-JA',
      repo: 'app',
    })
    return {
      tag_name: data.tag_name,
      assets: data.assets.map((a) => ({
        name: a.name,
        browser_download_url: a.browser_download_url,
        size: a.size,
      })),
    }
  } catch (error) {
    // API indisponível ou no limite de chamadas: as páginas públicas seguem no ar.
    console.warn(
      '[latest-app-release] API do GitHub falhou, lendo a página pública:',
      error instanceof Error ? error.message : error,
    )
    return fetchLatestAppReleaseFromPage()
  }
}

export default defineEventHandler(async (event) => {
  // During test prerender only, return stub data
  if (process.env.VITEST) {
    return {
      tag_name: 'v1.0.0',
      assets: [],
    }
  }

  try {
    const { value, cache } = await githubCached('latest-app-release', fetchLatestAppRelease)
    const maxAge = cache === 'fresh' ? 300 : 60
    setHeader(event, 'x-cache', cache)
    setHeader(event, 'cache-control', `public, max-age=${maxAge}, s-maxage=${maxAge}`)
    return value
  } catch (error) {
    // FALLBACK: GitHub indisponivel — serve snapshot hardcoded (ultimo release real conhecido).
    // Nunca 502: o botao de download desktop tem que funcionar sempre.
    console.error(
      '[latest-app-release] GitHub falhou, servindo snapshot:',
      error instanceof Error ? error.message : error,
    )
    setHeader(event, 'x-cache', 'snapshot')
    setHeader(event, 'cache-control', 'public, max-age=60, s-maxage=60')
    return {
      tag_name: LATEST_APP_SNAPSHOT.tag_name,
      snapshot: true,
      snapshotDate: LATEST_APP_SNAPSHOT.snapshotDate,
      assets: LATEST_APP_SNAPSHOT.assets.map((a) => ({ ...a })),
    }
  }
})
