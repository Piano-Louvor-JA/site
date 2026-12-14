/**
 * Catálogo PG-017 — Contrato de Métricas e Telemetria Global (Organization Intelligence).
 * SPEC FROZEN v1.1.0 (13/12/2026), §3 + Emenda 1 §12. sha256 do SPEC copiado no worktree:
 * 1c0f4b593a454027417e869a7f1e3718a3e5da42921d98195cc7696015e10105
 *
 * RF-01: catálogo FECHADO — indicador fora desta tabela é proibido em qualquer superfície MI.
 * RF-02: 5 campos obrigatórios por indicador (nome · fonte · freshness · limite · dedup).
 * RF-03: zero métricas inventadas — todo indicador remete ao baseline §2 da SPEC.
 * RF-10/RF-11/RF-12: zero PII, zero W14, zero itens §6.3.
 */

export type FonteKind = 'github' | 'context-mcp' | 'vault' | 'grafana' | 'documental'

export interface CatalogIndicator {
  id: string
  nome: string
  fonte: string
  fonteKind: FonteKind
  freshness: string
  limiteCobertura: string
  dedup: string
  /** Indicadores com estado fixo pendente (fonte bloqueada/por evento) — motivo obrigatório (EM-3). */
  estadoFixo?: 'pendente'
  motivoPendente?: string
  /** Data da última coleta válida conhecida (RF-07) — ISO. */
  lastValidAt?: string
  /** Coletor viva (só para fonteKind vivo). */
  coletor?: 'mcp-healthz' | 'github-ci-head' | 'github-prs-stale' | 'github-releases'
}

export interface CatalogCategory {
  id: string
  nome: string
  /** TTL do cache in-memory (RF-04): 24h documental GitHub; ao vivo operational; null = por evento. */
  ttlMs: number | null
  indicadores: CatalogIndicator[]
}

const GH = 'GitHub (API anônima; autenticado pós PG-003)'
const GH_LIMIT =
  'anônimo 60 req/h; docs privado invisível anônimo; skipped ≠ passed (SPEC §3.1/§3.2)'
const GH_DEDUP = 'GitHub único; kanban = execução, não espelho'
const VAULT = 'Obsidian (vault — SPEC/estado)'
const VAULT_FRESH = 'por evento (commit do vault); as of = versão/SHA do doc'
const VAULT_DEDUP = 'Obsidian = fonte; kanban = execução; sem espelho extra'
const D6 =
  'pendente de fonte — D6: MCP Grafana 401 (GRAFANA_API_KEY stale; rotação = MOC pendência 3)'
const A4 =
  'pendente de fonte — SEC-01 (PR #338) aberto: séries da api só via Prometheus pós-deploy A4 + snippet (RF-05)'

export const PG017_CATALOG: CatalogCategory[] = [
  {
    id: 'repository-health',
    nome: 'Repository health',
    ttlMs: 24 * 60 * 60 * 1000,
    indicadores: [
      {
        id: 'prs-stale',
        nome: 'PRs abertos com >30d sem atualização, por repo',
        fonte: GH,
        fonteKind: 'github',
        freshness: 'por leitura (TTL 24h)',
        limiteCobertura: GH_LIMIT,
        dedup: GH_DEDUP,
        coletor: 'github-prs-stale',
      },
      {
        id: 'license-status',
        nome: 'LICENSE status por repo (D4: app/web NOASSERTION)',
        fonte: GH,
        fonteKind: 'github',
        freshness: 'por leitura; coleta M0 11/12/2026',
        limiteCobertura: GH_LIMIT,
        dedup: 'GitHub único; M0/matriz citam, não copiam',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — coleta documental M0 (11/12/2026); revalidação por leitura agendada pós PG-003',
        lastValidAt: '2026-12-11T00:00:00.000Z',
      },
      {
        id: 'health-files',
        nome: 'Health files herdados (CONTRIBUTING/SECURITY/CoC; profile badges)',
        fonte: GH,
        fonteKind: 'github',
        freshness: 'por leitura; coleta M0 11/12/2026',
        limiteCobertura: GH_LIMIT,
        dedup: 'GitHub único; M0/matriz citam, não copiam',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — coleta documental M0 (11/12/2026); palco-updates 0 runs (badge quebrada)',
        lastValidAt: '2026-12-11T00:00:00.000Z',
      },
    ],
  },
  {
    id: 'engineering-quality',
    nome: 'Engineering quality',
    ttlMs: 24 * 60 * 60 * 1000,
    indicadores: [
      {
        id: 'ci-head',
        nome: 'CI status do HEAD por repo',
        fonte: 'GitHub Actions API',
        fonteKind: 'github',
        freshness: 'por consulta = último run do HEAD (TTL 24h)',
        limiteCobertura: GH_LIMIT + '; palco-receiver sem run de push',
        dedup: 'Actions único; MI projeta o último run, não re-executa',
        coletor: 'github-ci-head',
      },
      {
        id: 'cobertura-release',
        nome: 'Cobertura por release + exceções ADRd (83% v2.0.0 escopada/datada)',
        fonte: 'GitHub (PRs/CI) + ADRs no vault',
        fonteKind: 'github',
        freshness: 'por release',
        limiteCobertura: 'cobertura re-executada só por release; política 50%×100% sem ADR = D5',
        dedup: 'uma exceção = um ADR; sem relatório paralelo de cobertura',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — por release: re-executada no CI da release, não consultável como série',
      },
      {
        id: 'checks-paridade',
        nome: 'Checks de paridade (app↔web, PR #661: 35 checks)',
        fonte: 'GitHub Actions',
        fonteKind: 'github',
        freshness: 'por run',
        limiteCobertura: 'só nos PRs que as rodam',
        dedup: 'Actions único',
        estadoFixo: 'pendente',
        motivoPendente: 'pendente de fonte — por run: existe só nos PRs de paridade, não no HEAD',
      },
    ],
  },
  {
    id: 'security-compliance',
    nome: 'Security & compliance',
    ttlMs: null,
    indicadores: [
      {
        id: 'tls-grades',
        nome: 'TLS grades (A+ api / A stg+site, SSL Labs 11/12)',
        fonte: 'Avaliação M1-SECURITY-REVALIDATION (doc datado, vault)',
        fonteKind: 'documental',
        freshness: 'scan datado 11/12; revalidar por evento ou ≤90d',
        limiteCobertura: 'scan é snapshot; HSTS stg/site ausente (F-02/F-05)',
        dedup: 'uma avaliação datada por rodada; doc vault = registro',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — avaliação documental datada 11/12/2026 (vault); revalidação por evento',
        lastValidAt: '2026-12-11T00:00:00.000Z',
      },
      {
        id: 'findings-estado',
        nome: 'Findings F-*/SEC-* por estado',
        fonte: 'M1-SECURITY-REVALIDATION + cards SEC (vault)',
        fonteKind: 'documental',
        freshness: 'por evento de revalidação',
        limiteCobertura: 'finding só RESOLVED com validação remota aplicável',
        dedup: 'docs = instância única',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — por evento de revalidação (vault; leitura não automatizada nesta versão)',
        lastValidAt: '2026-12-12T00:00:00.000Z',
      },
      {
        id: 'alertas-ativos',
        nome: 'Alertas ativos (10 rules Grafana + Prometheus dual)',
        fonte: 'Grafana alerting (vivo)',
        fonteKind: 'grafana',
        freshness: 'ao vivo',
        limiteCobertura: 'D6 bloqueia leitura pelo agente; 2 exprs não reauditadas',
        dedup: 'Grafana = único painel de alertas',
        estadoFixo: 'pendente',
        motivoPendente: D6,
      },
      {
        id: 'incidentes-abertos',
        nome: 'Incidentes abertos (INC-2026-12-12-001)',
        fonte: 'W12-INCIDENT-SUPABASE + INCIDENT-LOG (vault)',
        fonteKind: 'documental',
        freshness: 'por evento',
        limiteCobertura: 'incidente comunicável ≠ resolvido',
        dedup: 'um incidente = um log',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — por evento (INCIDENT-LOG do vault; leitura não automatizada nesta versão)',
      },
    ],
  },
  {
    id: 'milestones',
    nome: 'Milestones',
    ttlMs: null,
    indicadores: [
      {
        id: 'pg-por-estado',
        nome: 'PG-* por estado (53 tarefas, PROPOSED→…→done)',
        fonte: VAULT,
        fonteKind: 'vault',
        freshness: VAULT_FRESH,
        limiteCobertura: 'Kanban Hermes tem estados vivos de execução (papel distinto)',
        dedup: VAULT_DEDUP,
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — Obsidian é a fonte (por evento/commit do vault); leitura não automatizada nesta versão',
      },
      {
        id: 'dependencias-bloqueadas',
        nome: 'Dependências bloqueadas (gate de freeze M2, D1–D12)',
        fonte: 'MOC fila de decisões (vault)',
        fonteKind: 'vault',
        freshness: 'por evento',
        limiteCobertura: 'estados humanos (aguardando) não são métricas automáticas',
        dedup: VAULT_DEDUP,
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — MOC do vault (por evento); leitura não automatizada nesta versão',
      },
    ],
  },
  {
    id: 'releases',
    nome: 'Releases',
    ttlMs: 24 * 60 * 60 * 1000,
    indicadores: [
      {
        id: 'releases-por-repo',
        nome: 'tags vs releases; assets com sha256; canal updater; drift tag↔deploy',
        fonte: 'GitHub Releases API',
        fonteKind: 'github',
        freshness: 'por leitura (TTL 24h)',
        limiteCobertura:
          'deploy real vive fora do GitHub (Hostinger/VM); drift conhecido (site bot, MCP D9); iOS unsigned',
        dedup: 'GitHub = único registro de release; deploy = fonte separada (não mesclar)',
        coletor: 'github-releases',
      },
    ],
  },
  {
    id: 'technical-debt',
    nome: 'Technical debt',
    ttlMs: null,
    indicadores: [
      {
        id: 'divergencias-d1-d12',
        nome: 'Divergências D1–D12 por estado',
        fonte: 'M0-BASELINE + MATRIZ-MATURIDADE (vault)',
        fonteKind: 'vault',
        freshness: 'por evento de reclassificação',
        limiteCobertura: 'matriz DRAFT v0.1.0 (aguarda aprovação)',
        dedup: 'uma matriz; reclassificação por evento datado',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — matriz DRAFT v0.1.0 no vault (por evento); leitura não automatizada nesta versão',
      },
      {
        id: 'celulas-nv-l0',
        nome: 'Células NV (2) e L0 (6) da matriz',
        fonte: 'MATRIZ-MATURIDADE §2/§4 (vault)',
        fonteKind: 'vault',
        freshness: 'por evento de reclassificação',
        limiteCobertura: 'NV ≠ ausência (§1.2.1)',
        dedup: 'uma matriz; reclassificação por evento datado',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — matriz DRAFT v0.1.0 no vault (por evento); leitura não automatizada nesta versão',
      },
    ],
  },
  {
    id: 'agentic-engineering',
    nome: 'Agentic engineering',
    ttlMs: 60 * 1000,
    indicadores: [
      {
        id: 'mcp-healthz',
        nome: 'healthz/tools/uptime do Context MCP',
        fonte: 'Context MCP (healthz vivo)',
        fonteKind: 'context-mcp',
        freshness: 'ao vivo (por consulta)',
        limiteCobertura: 'uptime = boot do serviço, não SLO; deploy humano',
        dedup: 'healthz = única via viva',
        coletor: 'mcp-healthz',
      },
      {
        id: 'mcp-freshness-snapshot',
        nome: 'Freshness do snapshot (FRESHNESS-01) + drift main↔prod (D9)',
        fonte: 'Context MCP (snapshot com proveniência)',
        fonteKind: 'vault',
        freshness: 'snapshot ≤7d (cron dom. 03:17)',
        limiteCobertura: 'cron na máquina local do Rafael; drift D9',
        dedup: 'MCP = projeção única; evidências vivem fora do Grafana',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — snapshot semanal na máquina local do Rafael (≤7d); não exposto via healthz',
      },
    ],
  },
  {
    id: 'community-contributions',
    nome: 'Community contributions',
    ttlMs: 24 * 60 * 60 * 1000,
    indicadores: [
      {
        id: 'issues-prs-externos',
        nome: 'issues/PRs de contas externas',
        fonte: GH,
        fonteKind: 'github',
        freshness: 'por leitura',
        limiteCobertura: 'sem contribuição externa observada no M0; sem denominador até M5',
        dedup: 'GitHub único',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — sem contribuição externa observada no M0; denominação de autoria exige PG-003 (autenticado)',
      },
      {
        // RF-01 (review t_d0ae7266): linha PLANNED do §3.8 antes omitida
        id: 'feedback-igrejas',
        nome: 'Feedback de igrejas',
        fonte: 'Pilotos PG-036 (M5)',
        fonteKind: 'documental',
        freshness: 'PLANNED — por rodada de piloto (M5)',
        limiteCobertura: 'só pós-M5 com autorização institucional',
        dedup: 'pilotos = evento datado por igreja; sem espelho',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — PLANNED (SPEC §3.8): só pós-M5 com autorização institucional',
      },
    ],
  },
  {
    id: 'global-readiness',
    nome: 'Global readiness',
    ttlMs: 24 * 60 * 60 * 1000,
    indicadores: [
      {
        id: 'idiomas-por-release',
        nome: 'Idiomas lançados por release (app 15 VERIFIED; apk 12+RTL; web 12; site 15; receiver 15 PR #60)',
        fonte: 'Releases/changelogs (GitHub)',
        fonteKind: 'github',
        freshness: 'por release',
        limiteCobertura:
          'VERIFIED × documentário × IMPLEMENTED_NOT_RELEASED sempre marcados; ES/EN catálogo NV (PG-030)',
        dedup: 'release notes = fonte por release; paridade = M4',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — por release (release notes); consolidação de paridade é M4 (matriz futura)',
      },
      {
        // RF-01 (review t_d0ae7266): linha PLANNED do §3.9 antes omitida
        id: 'catalogo-territorio-hardware',
        nome: 'Catálogo por território; hardware validado',
        fonte: 'PG-028/029/031 quando executados',
        fonteKind: 'documental',
        freshness: 'PLANNED (M4) — sem dado até existir',
        limiteCobertura: 'sem dado até PG-028/029/031 existirem',
        dedup: 'catálogo/matriz = instância única por rodada; sem espelho',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — PLANNED (SPEC §3.9, M4): sem dado até PG-028/029/031 serem executados',
      },
    ],
  },
  {
    id: 'operational-health',
    nome: 'Operational health',
    ttlMs: 60 * 1000,
    indicadores: [
      {
        id: 'uptime-5xx-p95-volume',
        nome: 'Uptime; %5xx vs 1%; p95; volume',
        fonte: 'Grafana stack (Loki caddy-access + blackbox + dashboards slo-api/uso-real)',
        fonteKind: 'grafana',
        freshness: 'logs */5min; probes 30s; p95 [5m]',
        limiteCobertura:
          'Loki ≤30d; tráfego inclui bots; probe = health público, não disponibilidade offline-first',
        dedup: 'Grafana/Loki = fonte única; MI = projeção, sem segundo dashboard de SLO',
        estadoFixo: 'pendente',
        motivoPendente: D6,
      },
      {
        id: 'metricas-processo-api',
        nome: 'Métricas de processo da api (volumes/latências/blockers)',
        fonte: 'Prometheus (TSDB) consumindo /metrics autenticado (SEC-01 pós-deploy)',
        fonteKind: 'grafana',
        freshness: 'scrape 30s pós snippet aplicado',
        limiteCobertura: 'não existe hoje (nenhum job coleta /metrics; PR #338 open)',
        dedup: 'Prometheus = único TSDB; MI jamais scrapeia /metrics direto',
        estadoFixo: 'pendente',
        motivoPendente: A4,
      },
      {
        id: 'rpo-rto-restore',
        nome: 'RPO/RTO; restore-test',
        fonte: 'PG-015 (prova de restore: 6s/76 tabelas, 11–12/12) + W12-INCIDENT-SUPABASE',
        fonteKind: 'documental',
        freshness: 'por evento de restore-test',
        limiteCobertura:
          'INC-2026-12-12-001 aberto (D4/D5/D6 sem resposta) → saúde de backup NÃO-declarável verde',
        dedup: 'um restore-test = um evento datado; incidente = log próprio',
        estadoFixo: 'pendente',
        motivoPendente:
          'pendente de fonte — INC-2026-12-12-001 aberto (D4/D5/D6 sem resposta): saúde de backup não-declarável verde (EM-3)',
        lastValidAt: '2026-12-12T00:00:00.000Z',
      },
    ],
  },
]
