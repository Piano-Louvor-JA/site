/**
 * Camada de projeção OI — Opção C da SPEC-PG017 FROZEN v1.1.0 §4 (RF-13).
 *
 * - Cache IN-MEMORY com TTL por categoria (RF-04: zero banco, zero persistência;
 *   o cache morre com o processo — não é armazenamento).
 * - Timeout por fonte + isolamento entre fontes + degradação por indicador (EM-2).
 * - Ausência/falha de fonte ⇒ `pendente de fonte — <motivo>` + data da última
 *   coleta válida; NUNCA zero/valor default (EM-3).
 * - `as of <ts> · fonte <nome>` por painel (RF-08); limites de cobertura visíveis (RF-09).
 * - Telemetria existente INTOCADA — esta camada apenas LÊ (EM-1); jamais scrapear
 *   `/metrics` (RF-05); zero PII (RF-10/RF-11).
 */

import { PG017_CATALOG, type CatalogIndicator, type FonteKind } from './catalog'

export type FetchLike = (url: string, init?: RequestInit) => Promise<unknown>

export interface LatenciaFonte {
  fonteNome: string
  ms: number
}

export interface IndicadorProjetado {
  id: string
  nome: string
  fonteNome: string
  fonteKind: FonteKind
  estado: 'ok' | 'pendente'
  valor?: unknown
  motivo?: string
  asOf: string
  lastValidAt: string | null
  freshness: string
  limiteCobertura: string
  dedup: string
  cache: 'fresh' | 'miss' | null
}

export interface PainelProjetado {
  id: string
  nome: string
  ttlMs: number | null
  asOf: string
  fonteNome: string
  indicadores: IndicadorProjetado[]
}

export interface Projecao {
  geradoEm: string
  versaoSpec: string
  specSha256: string
  paineis: PainelProjetado[]
  latenciasMs: LatenciaFonte[]
}

interface ProjectionOptions {
  fetchImpl?: FetchLike
  timeoutMs?: number
  now?: () => Date
}

const SPEC_VERSAO = '1.1.0'
const SPEC_SHA256 = '1c0f4b593a454027417e869a7f1e3718a3e5da42921d98195cc7696015e10105'

const GITHUB_API = 'https://api.github.com'
const ORG = 'Piano-Louvor-JA'
const MCP_HEALTHZ_URL = 'https://piano.137.131.142.73.sslip.io/healthz'

/** Repos públicos da org (SPEC §2 L5): docs é privado → invisível anônimo (limite declarado). */
const REPOS = [
  'api',
  'app',
  'web',
  'site',
  'apk',
  'palco-receiver',
  'palco-updates',
  'wiki',
  '.github',
]

const DEFAULT_TIMEOUT = 10_000

/** Cache in-memory TTL por chave (RF-04 — Map em memória, nada além disso). */
interface CacheEntry {
  value: unknown
  asOf: number
}
const cacheStore = new Map<string, CacheEntry>()

/** Última coleta válida por indicador (RF-07) — só em memória, por processo. */
const lastValidStore = new Map<string, number>()

export function resetPg017Memory(): void {
  cacheStore.clear()
  lastValidStore.clear()
}

/** Fetch com timeout por fonte (EM-2). Erro vira exceção normalizada. */
async function fetchWithTimeout(
  url: string,
  fetchImpl: FetchLike,
  timeoutMs: number,
): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetchImpl(url, { signal: controller.signal })
  } catch (error: unknown) {
    const name = (error as { name?: string })?.name ?? ''
    if (name === 'AbortError' || name === 'TimeoutError') {
      throw new Error(`pendente de fonte — timeout (${timeoutMs}ms) na fonte`, { cause: error })
    }
    throw new Error(
      `pendente de fonte — fonte inacessível (${String((error as Error)?.message ?? error)})`,
      { cause: error },
    )
  } finally {
    clearTimeout(timer)
  }
}

interface FonteResultado {
  valor?: unknown
  erro?: string
  asOf?: number
  cache?: 'fresh' | 'miss'
}

/**
 * Executa UMA fonte viva com cache TTL por categoria. Erros nunca propagam —
 * devolvem `erro` para degradação por indicador (EM-2/EM-3).
 */
async function executarFonte(
  key: string,
  ttlMs: number,
  fn: () => Promise<unknown>,
  opts: Required<Pick<ProjectionOptions, 'fetchImpl' | 'timeoutMs' | 'now'>>,
): Promise<FonteResultado> {
  const cached = cacheStore.get(key)
  if (cached && opts.now().getTime() - cached.asOf < ttlMs) {
    return { valor: cached.value, asOf: cached.asOf, cache: 'fresh' }
  }
  try {
    const valor = await fn()
    const asOf = opts.now().getTime()
    cacheStore.set(key, { value: valor, asOf })
    return { valor, asOf, cache: 'miss' }
  } catch (error: unknown) {
    // EM-3: se existe coleta anterior válida, mantém o valor com a data da última
    // coleta válida; sem nunca zerar.
    if (cached) return { valor: cached.value, asOf: cached.asOf, cache: 'fresh' }
    return { erro: (error as Error).message }
  }
}

/** Coletor: healthz do Context MCP (§3.7 — ao vivo). */
async function coletarMcpHealthz(
  opts: Required<Pick<ProjectionOptions, 'fetchImpl' | 'timeoutMs'>>,
): Promise<unknown> {
  return fetchWithTimeout(MCP_HEALTHZ_URL, opts.fetchImpl, opts.timeoutMs)
}

/** Coletor: CI do HEAD por repo (§3.2 — documental GitHub, TTL 24h). */
async function coletarCiHead(
  opts: Required<Pick<ProjectionOptions, 'fetchImpl' | 'timeoutMs'>>,
): Promise<unknown> {
  const saida: Record<string, unknown> = {}
  const resultados = await Promise.allSettled(
    REPOS.map(async (repo) => {
      const data = (await fetchWithTimeout(
        `${GITHUB_API}/repos/${ORG}/${repo}/actions/runs?per_page=1`,
        opts.fetchImpl,
        opts.timeoutMs,
      )) as {
        workflow_runs?: Array<{ status: string; conclusion: string | null; created_at: string }>
      }
      const run = data.workflow_runs?.[0]
      saida[repo] = run
        ? { status: run.status, conclusion: run.conclusion, createdAt: run.created_at }
        : null
    }),
  )
  // repos privados/sem runs ficam null (ausência ≠ zero); falha total sobe
  if (resultados.every((r) => r.status === 'rejected'))
    throw new Error('pendente de fonte — GitHub inacessível')
  return saida
}

/** Coletor: PRs stale >30d por repo (§3.1 — documental GitHub, TTL 24h). */
async function coletarPrsStale(
  opts: Required<Pick<ProjectionOptions, 'fetchImpl' | 'timeoutMs'>> & { now: () => Date },
): Promise<unknown> {
  const corte = opts.now().getTime() - 30 * 24 * 60 * 60 * 1000
  const saida: Record<string, unknown> = {}
  const resultados = await Promise.allSettled(
    REPOS.map(async (repo) => {
      const prs = (await fetchWithTimeout(
        `${GITHUB_API}/repos/${ORG}/${repo}/pulls?state=open&per_page=100`,
        opts.fetchImpl,
        opts.timeoutMs,
      )) as Array<{ number: number; updated_at: string }>
      const stale = prs.filter((p) => new Date(p.updated_at).getTime() < corte)
      saida[repo] = {
        totalAbertos: prs.length,
        stale30d: stale.length,
        stale: stale.map((p) => p.number),
      }
    }),
  )
  if (resultados.every((r) => r.status === 'rejected'))
    throw new Error('pendente de fonte — GitHub inacessível')
  return saida
}

/** Coletor: release mais recente por repo (§3.5 — documental GitHub, TTL 24h). */
async function coletarReleases(
  opts: Required<Pick<ProjectionOptions, 'fetchImpl' | 'timeoutMs'>>,
): Promise<unknown> {
  const saida: Record<string, unknown> = {}
  const resultados = await Promise.allSettled(
    REPOS.map(async (repo) => {
      const rel = (await fetchWithTimeout(
        `${GITHUB_API}/repos/${ORG}/${repo}/releases?per_page=1`,
        opts.fetchImpl,
        opts.timeoutMs,
      )) as Array<{ tag_name: string; published_at: string }>
      saida[repo] = rel?.[0] ? { tag: rel[0].tag_name, publishedAt: rel[0].published_at } : null
    }),
  )
  if (resultados.every((r) => r.status === 'rejected'))
    throw new Error('pendente de fonte — GitHub inacessível')
  return saida
}

const COLETORES: Record<
  NonNullable<CatalogIndicator['coletor']>,
  (
    opts: Required<Pick<ProjectionOptions, 'fetchImpl' | 'timeoutMs'>> & { now: () => Date },
  ) => Promise<unknown>
> = {
  'mcp-healthz': coletarMcpHealthz,
  'github-ci-head': coletarCiHead,
  'github-prs-stale': coletarPrsStale,
  'github-releases': coletarReleases,
}

/** Fonte viva por categoria: uma chave de cache + uma chamada por painel (isola por fonte). */
const FONTE_POR_PAINEL: Record<
  string,
  { fonteNome: string; key: string; coletor: NonNullable<CatalogIndicator['coletor']> }
> = {
  'repository-health': {
    fonteNome: 'GitHub API (anônima)',
    key: 'gh:prs-stale',
    coletor: 'github-prs-stale',
  },
  'engineering-quality': {
    fonteNome: 'GitHub Actions API (anônima)',
    key: 'gh:ci-head',
    coletor: 'github-ci-head',
  },
  releases: {
    fonteNome: 'GitHub Releases API (anônima)',
    key: 'gh:releases',
    coletor: 'github-releases',
  },
  'agentic-engineering': {
    fonteNome: 'Context MCP healthz',
    key: 'mcp:healthz',
    coletor: 'mcp-healthz',
  },
}

/**
 * Constrói a projeção completa (10 painéis). Fontes vivas executam em paralelo
 * com timeout individual; falha de UMA fonte degrada apenas os indicadores dela
 * (EM-2) e vira `pendente de fonte — <motivo>` (EM-3).
 */
export async function buildProjection(options: ProjectionOptions = {}): Promise<Projecao> {
  const opts = {
    fetchImpl: (options.fetchImpl ?? ((url: string) => fetch(url))) as FetchLike,
    timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT,
    now: options.now ?? (() => new Date()),
  }
  const geradoEm = opts.now().toISOString()
  const latencias: LatenciaFonte[] = []

  // Executa cada fonte viva isoladamente (Promise.allSettled: erros não cruzam fontes)
  const fontes = new Map<string, FonteResultado & { fonteNome: string }>()
  const execucoes = Object.entries(FONTE_POR_PAINEL).map(async ([painelId, cfg]) => {
    const categoria = PG017_CATALOG.find((c) => c.id === painelId)!
    const ttl = categoria.ttlMs ?? 60_000
    const inicio = opts.now().getTime()
    const resultado = await executarFonte(cfg.key, ttl, () => COLETORES[cfg.coletor](opts), opts)
    const ms = opts.now().getTime() - inicio
    latencias.push({ fonteNome: cfg.fonteNome, ms })
    fontes.set(painelId, { ...resultado, fonteNome: cfg.fonteNome })
  })
  await Promise.allSettled(execucoes)

  const paineis: PainelProjetado[] = PG017_CATALOG.map((cat) => {
    const fontePainel = FONTE_POR_PAINEL[cat.id]
    const resultado = fontePainel ? fontes.get(cat.id) : undefined
    const asOf = resultado?.asOf ? new Date(resultado.asOf).toISOString() : geradoEm
    const fonteNome = fontePainel?.fonteNome ?? 'Obsidian/avaliação documental (vault)'

    const indicadores: IndicadorProjetado[] = cat.indicadores.map((ind) => {
      const base = {
        id: ind.id,
        nome: ind.nome,
        fonteNome: fontePainel ? fontePainel.fonteNome : ind.fonte,
        fonteKind: ind.fonteKind,
        asOf,
        lastValidAt: ind.lastValidAt ?? null,
        freshness: ind.freshness,
        limiteCobertura: ind.limiteCobertura,
        dedup: ind.dedup,
      }

      if (!ind.coletor) {
        // Indicador documental/por evento: estado fixo pendente com motivo (EM-3)
        return {
          ...base,
          estado: 'pendente' as const,
          motivo: ind.motivoPendente,
          cache: null,
        }
      }

      if (resultado?.erro) {
        // Fonte viva falhou/timeout ⇒ degradação por indicador (EM-2/EM-3)
        return {
          ...base,
          estado: 'pendente' as const,
          motivo: resultado.erro,
          cache: null,
        }
      }

      lastValidStore.set(`${cat.id}/${ind.id}`, resultado!.asOf ?? opts.now().getTime())
      return {
        ...base,
        estado: 'ok' as const,
        valor: resultado!.valor,
        lastValidAt: new Date(lastValidStore.get(`${cat.id}/${ind.id}`)!).toISOString(),
        cache: resultado!.cache ?? null,
      }
    })

    return {
      id: cat.id,
      nome: cat.nome,
      ttlMs: cat.ttlMs,
      asOf,
      fonteNome,
      indicadores,
    }
  })

  return {
    geradoEm,
    versaoSpec: SPEC_VERSAO,
    specSha256: SPEC_SHA256,
    paineis,
    latenciasMs: latencias,
  }
}
