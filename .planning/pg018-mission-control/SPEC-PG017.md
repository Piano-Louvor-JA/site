---
status: frozen
version: 1.1.0
date: 2026-12-13
emitted: 2026-12-12
card: t_7cf126fc
pg: PG-017
milestone: M2
approver: Rafael (via card t_c487c097)
amendment: "1 - condicoes do freeze M2 (2026-12-13, secao 12)"
---

# SPEC-PG017 — Contrato de Métricas e Telemetria Global (Organization Intelligence)

> **FROZEN v1.1.0 (13/12/2026) — freeze humano consolidado M2 aplicado com condições** (gate t_c487c097; veredito APPROVED WITH CONDITIONS; condições incorporadas como Emenda 1, §12 — vinculam o builder). Builders despachados pelo gate. Nada aqui foi implementado, deployado ou aplicado — emissão puramente documental (read-only).
> **Emissão:** perfil `architect`, card t_7cf126fc, 12/12/2026. **Repos alvo:** api, site. **Deps:** PG-007 ✓M0 · PG-014 entregue ([[M1-SECURITY-REVALIDATION]]).
> **Backlog (05-BACKLOG.csv linha 18):** `PG-017,M2,W04,api;site,P1,Contrato métricas e telemetria global,PG-007;PG-014,"Dedup, freshness, limites de privacidade",PROPOSED`

---

## 1. Autorização e contexto

- **Mandato:** [[01-MASTER-DIRECTIVE]] itens 4–5 (Organization Intelligence — indicadores autorizados de saúde organizacional, **sem métricas inventadas**, **fonte canônica por categoria**, **sem duplicação de ferramentas**, "não substituir telemetria existente nem criar comunidade/dashboard paralelos"), conforme citado em [[MATRIZ-MATURIDADE]] §6. Determinação complementar "Organization-wide Excellence" (aprovada no freeze 1.1.0, 11/12).
- **Insumo principal:** [[MATRIZ-MATURIDADE]] §6 (catálogo por categoria §6.2 · regras anti-duplicação §6.1 · exclusões §6.3 · dependências §6.4). A matriz é **DRAFT v0.1.0 aguardando aprovação humana** — esta SPEC herda o catálogo PROPOSTO e o operacionaliza com fontes verificadas no baseline (§2); ajustes da matriz na aprovação propagam por nova versão desta SPEC.
- **Gate do backlog:** dedup · freshness · limites de privacidade (linha 18 do [[05-BACKLOG]]).
- **Metas candidatas aplicáveis ([[07-ACCEPTANCE-GATES]]):** "A medição deve registrar limites de cobertura, inclusive offline"; "bloqueios críticos independentes de nota agregada"; "Maturidade L0–L5 por domínio"; "Não afirmar resultados".
- **Telemetria viva = lane M1/W12 SEC-01, já em curso:** PR #338 (gate `/metrics` com X-Infra-Token fail-closed), deploy = **A4 Ezequias** ([[W12-SEC01-DEPLOY-RUNBOOK]]). Esta SPEC **reutiliza o SEC-01 como fonte e NÃO duplica, NÃO antecipa deploy, NÃO aplica o snippet Prometheus** ([[W12-SEC01-PROMETHEUS-SNIPPET]] permanece PROPOSTA).
- **Papel do documento:** definir O QUE é métrica autorizada, DE ONDE vem, COM QUE frescor/limite, e O QUE JAMAIS é medido — o contrato que [[SPEC-PG018-MISSION-CONTROL|PG-018]] (a criar) consumirá. Nenhum código é alterado por esta SPEC.

---

## 2. Baseline audit — o que JÁ existe (12/12/2026)

Legenda de estado: **VERIFIED** (evidência executada/observada) · **IMPLEMENTED_NOT_RELEASED** (código pronto, não mergeado/deployado) · **PARTIAL** (existe com lacuna declarada) · **PLANNED** (SPEC/proposta existe, sem execução) · **NOT_IMPLEMENTED** · **NV** (não verificável nesta coleta — ausência de evidência ≠ ausência de implementação; regra da matriz §1.2.1).

### 2.1 Camada L1 — Infra/observabilidade (VM Oracle, viva; leitura viva pelo agente bloqueada por D6)

| # | Item | Estado | Fonte (path/URL) | Data | Limite de cobertura |
|---|---|---|---|---|---|
| L1.1 | Prometheus `:9090` — **3 jobs** (`oracle-vm`/`hostinger` node-exporters, `blackbox-http`), `scrape_interval 30s`, retention **30d**, `rule_files` grupo `piano-infra` (`PianoDiskOracleProm`) | VERIFIED (documentário; rules confirmadas vivas) | `W12-SEC01-DEPLOY-RUNBOOK.md` §5.0/§12 (prometheus.yml lido via SSH 06/12; rules 12/12 via M1-PG015-EXEC-EVIDENCE FASE D) + skill `pianolouvorja-infra` | 06–12/12/2026 | **Nenhum job coleta `/metrics` da piano-api** (§5.0). Leitura viva pelo agente = bloqueada (D6, MCP Grafana 401) |
| L1.2 | Loki `:3103` (bind) — pipeline `caddy-access` (prod): import v3 `*/5min` com GeoIP (DBIP City Lite, rotação mensal automática) → promtail → Loki; retention 30d; watchdog heartbeat + alerta `piano-caddy-loki-silent` | VERIFIED (documentário; dashboards com dados) | skill `pianolouvorja-infra` (pipeline, watchdog, geo-rotate.sh) | 14/10–12/12/2026 | Query ≤ ~30d (`now-4w`); `city` só como campo JSON (cardinalidade); tráfego inclui bots (perfil: BR = usuários+probes; US/DE/AU/SG = bots/crawlers) |
| L1.3 | Grafana `:3012` (tailnet, HTTP por design mesh) — dashboards `uso-real` v9 (7/7 painéis: país/estado/cidade) e `slo-api` (disponibilidade 24h, %5xx vs 1%, volume req/5min, p95); **10 alertas** (DOM fora, disco 92%, SSL 14d, 5xx prod/stg, load/RAM, Glitchtip issue, telemetria morta, caddy-loki-silent) com health ok (2 exprs não reauditadas) | **PARTIAL/BLOCKED** — MCP Grafana **401 (D6)** + senha admin **STALE 401** (incidente PG-015) | skill `pianolouvorja-infra` + [[M1-SECURITY-REVALIDATION]] §0.3 | 12/12/2026 | Dashboards/alertas VIVOS, mas não auditáveis pelo agente até D6 resolvido (rotacionar `GRAFANA_API_KEY` — MOC pendência 3) e reset de senha (runbook skill) |
| L1.4 | Tempo `:4318` — traces OTel da piano-api **stg** (service `piano-api-stg`) | VERIFIED (documentário) | skill `pianolouvorja-infra` + [[M1-SECURITY-REVALIDATION]] §2.3 | 11/12/2026 | Só stg hoje (deploy VM); correlação trace↔log |
| L1.5 | Glitchtip `:3025` — error tracking, **6 projetos** (`louvorja-desktop/-apk/-web/-site/-palco-receiver/-api`); canário sintético diário 08:17 provando ingestão | **PARTIAL** — canário provado; **DSNs dos apps reais sem conferência** (gap declarado) | skill `pianolouvorja-infra` (glitchtip-canary.sh, pid↔key) | 12/12/2026 | Erros de app só de clientes com DSN configurado; sem denominador de sessões |
| L1.6 | blackbox-exporter `:9115` — probes `/v1/health` (prod+stg) e domínios (app/site/staging); alerta SSL 14d | VERIFIED (documentário) | skill `pianolouvorja-infra` + runbook §10 | 12/12/2026 | Probe = health público HTTP; **não mede** disponibilidade offline-first dos apps |

### 2.2 Camada L2 — API (Hono/Zod, main = v1.22.1 `7a8d5a2f`, [[M0-BASELINE]] §1.2)

| # | Item | Estado | Fonte | Data | Limite |
|---|---|---|---|---|---|
| L2.1 | `GET /metrics` (prom-client): `http_requests_total{method,route,status}`, `http_request_duration_seconds` (histograma p50/p95/p99), `http_errors_total`, `rate_limit_blocked_total`, `antibot_blocked_total`, `partner_requests_total`, `nodejs_*/process_*`; baixa cardinalidade (`routeTemplate`); coleta post-next try/catch (nunca derruba request) | **IMPLEMENTED e VIVO — SEM AUTH** = **F-01 aberto** (200 anônimo em prod E stg, curl 11/12) | código `src/middleware/metrics.ts` + `src/app.ts` (clone local, leitura 12/12) + [[M1-SECURITY-REVALIDATION]] §4 #22 + PR #338 (evidência pré-fix) | 11–12/12/2026 | Volumes/latências/contadores **agregados por rota** (sem IDs em URL); corpo ~8986 bytes |
| L2.2 | **PR #338** `sec/metrics-gate` (`58e96ff`, head `a2d797ed`): middleware `src/middleware/infraToken.ts` — `X-Infra-Token` vs `INFRA_TOKEN`, `timingSafeEqual` + length-check, fail-closed sem env (403 p/ todos), 401 anônimo/403 inválido/200 válido; 212 arquivos/1533 testes passando; CI 12/12 checks verdes | **IMPLEMENTED_NOT_RELEASED** — GitHub API 12/12: `state: open, merged: false`, reviewer `ezequiasfonseca` pendente; deploy = **A4** | `github.com/Piano-Louvor-JA/api/pull/338` (API REST lida 12/12) + [[W12-SEC01-DEPLOY-RUNBOOK]] §1–§3 | 12/12/2026 | Válido após merge+deploy+INFRA_TOKEN provisionado; rotação 90d com gap de scrape <2min (§4.4) |
| L2.3 | Telemetria log-only por IP/minuto (SEC-6 fase 0, issue api#127): `[telemetry] {"minute","ip","platform","total","routes"}` — NÃO bloqueia, NÃO limita; kill switch `TELEMETRY_DISABLED`; relatório p95/p99 via `scripts/analyze-telemetry.ts` | VIVO (middleware 9 da cadeia global) | código `src/middleware/telemetry.ts` (clone 12/12) + [[M1-SECURITY-REVALIDATION]] §3.1 | 12/12/2026 | Agregado por IP/min; **IP em texto no log** (interna, não exposta); in-memory instância única |
| L2.4 | Device presence (telemetria de produto): `POST /v1/telemetry/heartbeat` — público, 204, corpo `install_id` (UUID) + `platform/app_version/os/locale/timezone/district/church`; kill switch `DEVICE_TELEMETRY_DISABLED`; `GET /v1/telemetry/online` (admin, janela 11min); `GET /v1/telemetry/history\|rankings\|map` (admin, 90d; dims `church/district/city/region/country/platform`) | VIVO (re-audit tenancy/promotion/ranking §8 v1.1) | código `src/v1/telemetry/telemetry.routes.ts` + `src/lib/devicePresence(History).ts` (clone 12/12) | 12/12/2026 | Clients enviam a cada 5min; **ausência de sinal ≠ offline** (offline-first: app offline não heartbeata); rankings = agregados por dim (igreja/distrito), admin-gated |
| L2.5 | Error tracking server: Glitchtip/Sentry `@sentry/node` com `sanitizeEvent` — allowlist de tipos, mensagem redigida ("Unhandled API error (message redacted)"), `dataCollection` todo off, `tracesSampleRate 0`, `beforeSend` | VIVO condicionado a `SENTRY_DSN` | código `src/lib/telemetry.ts` (clone 12/12) | 12/12/2026 | Sem DSN = 100% inativa (by design) |
| L2.6 | OTel traces + logs JSON estruturados (stg) → Tempo/Loki; correlação trace_id | VIVO (stg) | `src/middleware/trace.ts`, `src/lib/otel.ts` + skill infra | 12/12/2026 | Só stg (deploy VM); logs via promtail exigem path do host |
| L2.7 | `GET /v1/health` — público: versão, uptime, tabelas, db size | VIVO (prod 1.22.1/50 tabelas/89,8MB; stg 51) | [[M1-SECURITY-REVALIDATION]] §1 | 11/12/2026 | Probe público; exempt do antiBot para monitores |

### 2.3 Camada L3 — Site (Nuxt v1.20.0, [[M0-BASELINE]] §2 #8)

| # | Item | Estado | Fonte | Data | Limite |
|---|---|---|---|---|---|
| L3.1 | Sentry browser (Glitchtip `louvorja-site`): plugin client-side `app/plugins/telemetry.client.ts` (env dev/prod) | VIVO | clone `piano-site/logo-email-sig/app/plugins/telemetry.client.ts` (leitura 12/12) + changelog site v1.20.0 (M0 §2 #8) | 12/12/2026 | Erros do browser; sem denominador |
| L3.2 | Geo-visit (telemetria de audiência do site): `server/utils/geo-visit.ts` — contador diário por país no Firestore (`geoStats`), IP+UA hasheado SHA-256 **com salt** (`GEO_SALT`; fallback determinístico `piano-unsalted`), `visitorId` efêmero **não persistido**, dedup diária, fire-and-forget; `getGeoStats(days)` → `{totalVisits, countries, telemetryMode}` | VIVO | clone `piano-site/logo-email-sig/server/utils/geo-visit.ts` + `nuxt.config.ts` ("Geo telemetry salt (LGPD: IP hasheado, nunca em texto claro)") + i18n en.ts (declaração de privacidade country-level) | 12/12/2026 | Só país/dia; sem cookies de tracking; `telemetryMode: unsalted` é exibido com warning no admin; runtime NV anônimo (M0 §2 #8) |
| L3.3 | Dashboard admin (login/middleware) consumindo geoStats | **PARTIAL** (lançado v1.20.0; runtime não inspecionável anônimo) | M0 §2 #8 + clone `app/pages/admin/index.vue` | 10–12/12/2026 | Gates de login existentes; sem regressão (gate PG-018) |

### 2.4 Camada L4 — Apps (telemetria de produto, [[MATRIZ-MATURIDADE]] §3.8 OPS)

| # | Item | Estado | Fonte | Data | Limite |
|---|---|---|---|---|---|
| L4.1 | app (Electron): Glitchtip `louvorja-desktop` + electron-updater (manifests `latest*.yml` na v2.0.0) | VERIFIED | [[M0-BASELINE]] §1.2/§1.3 | 11/12/2026 | DSN real a conferir (L1.5) |
| L4.2 | web (PWA): Glitchtip `louvorja-web` + blackbox probe documentada | VERIFIED/PARTIAL (runtime NV na coleta — D6) | [[MATRIZ-MATURIDADE]] §3.8 + skill infra | 11–12/12/2026 | idem |
| L4.3 | apk (Flutter): Glitchtip `louvorja-apk` + canário de ingestão diário provado | VERIFIED | [[MATRIZ-MATURIDADE]] §3.8 + skill infra (canary) | 12/12/2026 | idem |
| L4.4 | Heartbeats de presença: plataformas válidas `site, palco-browser, desktop-*, web, apk-*, palco-*` (`X-Client-Platform` com fallback UA) | VIVO | código `src/middleware/telemetry.ts` (VALID_PLATFORMS) | 12/12/2026 | Só clientes que enviam; offline não heartbeata |

### 2.5 Camada L5 — GitHub (registro de entrega; autenticado só pós PG-003)

| # | Item | Estado | Fonte | Data | Limite |
|---|---|---|---|---|---|
| L5.1 | Actions — CI do HEAD por repo: app 35 checks (PR #661), web CI #718 success, api Auto Merge #469, site CI (Main) #104, apk Auto Merge #441; palco-receiver última run skipped; palco-updates 0 runs | VERIFIED (anônimo) | [[M0-BASELINE]] §1.2 | 11/12/2026 | Skipped ≠ passed; anônimo = rate limit 60 req/h; docs privado 404 |
| L5.2 | Releases/tags por repo com assets sha256 (app v2.0.0 multi-OS; apk v1.3.0 multi-ABI + ipa unsigned; palco-receiver webos-v0.5.0 .ipk; wiki guides-v1.2.0 19 PDFs; site v1.20.0) | VERIFIED (anônimo) | [[M0-BASELINE]] §1.2/§1.3 | 11/12/2026 | Drift tag↔deploy existe (site bot `[skip ci]`; MCP main≠prod D9); iOS unsigned |
| L5.3 | Export autenticado (settings/teams/rulesets/branches; Project global) | **NOT_IMPLEMENTED** (=PG-003 PROPOSED; PG-010 proposta aguarda aprovação) | [[M1-PROJECTS-RECONCILIATION]] + [[MOC]] pendências | 12/12/2026 | Fontes GitHub do catálogo ficam limitadas ao anônimo até PG-003 |

### 2.6 Camada L6 — Context MCP (projeção com proveniência)

| # | Item | Estado | Fonte | Data | Limite |
|---|---|---|---|---|---|
| L6.1 | `healthz` público (status ok, tools 46, uptime ~39,9h na coleta) | VERIFIED (vivo, anônimo) | [[M1-SECURITY-REVALIDATION]] §2.3 + [[M0-BASELINE]] §1.4 | 11/12/2026 | Uptime = boot do serviço, não SLO |
| L6.2 | Snapshot semanal (cron dom. 03:17 **na máquina local do Rafael**) + FRESHNESS-01 (SLO de frescor) + drift main↔prod (D9: prod roda versão anterior à main) | VERIFIED (documentário) | skill `pianolouvorja-infra` ("Evidências que vivem FORA do Grafana") + [[M0-BASELINE]] §1.4 | 12/12/2026 | Snapshot ≤7d; deploy humano por design |
| L6.3 | 12 SPECs + MOC com estados rastreáveis (FROZEN/EXEC/PENDING); PERF-02 e REGRESS-GUARD **execução pendente** | VERIFIED (documentário) | [[M0-BASELINE]] §1.4 | 12/12/2026 | Perf do MCP = stale real (evidência 01/12) até PERF-02 |

### 2.7 Camada L7 — Bloqueios/pendências que condicionam o contrato

| # | Bloqueio | Efeito no contrato | Fonte | Data |
|---|---|---|---|---|
| L7.1 | **D6** — MCP Grafana 401 (`GRAFANA_API_KEY` stale/rotacionada; rotacionar = MOC pendência 3, matriz ação 7) | Leitura VIVA de operational health pelo agente/MI bloqueada → estados "pendente de fonte" (RF-07) | [[M0-BASELINE]] D6 + [[MATRIZ-MATURIDADE]] §4 | 11–12/12/2026 |
| L7.2 | Senha admin Grafana STALE (401) | Reset humano via runbook da skill antes de qualquer auditoria de rules | skill `pianolouvorja-infra` + incidente PG-015 | 12/12/2026 |
| L7.3 | **INC-2026-12-12-001** — DBs Supabase crash-loop + backups PG 0-byte (D1–D3/D7 decididos 12/12 05:13 BRT; **D4/D5/D6 sem resposta**) | "Saúde de backup" (RPO/RTO) **não-declarável verde** enquanto aberto; restore comprovado PG-015 (6s/76 tabelas + SQLite ok) = evidência pré-incidente | [[W12-INCIDENT-SUPABASE]] + [[M1-PG015-BACKUP-RESTORE-SBOM]] | 12/12/2026 |
| L7.4 | PR #338 open (A4 pendente) | Séries da api inexistem no Prometheus até deploy+snippet; `/metrics` segue exposto (F-01) | GitHub API (§2.2 L2.2) | 12/12/2026 |
| L7.5 | Glitchtip DSNs reais sem conferência | Erros por app = cobertura desconhecida (não entra no catálogo; fica pendência da telemetria de produto) | skill `pianolouvorja-infra` | 12/12/2026 |

---

## 3. Catálogo autorizado por categoria (herdado da [[MATRIZ-MATURIDADE]] §6.2, amarrado ao baseline §2)

**Regra de ouro (RF-02):** cada indicador tem **nome · fonte canônica · freshness · limite de cobertura · regra de dedup**. Indicador fora desta tabela = proibido em qualquer superfície Mission Intelligence/Mission Control até nova versão desta SPEC.

### 3.1 Repository health
| Indicador | Fonte canônica | Freshness (proposta) | Limite de cobertura | Dedup |
|---|---|---|---|---|
| LICENSE status por repo (D4: app/web NOASSERTION; palco-updates/wiki/.github sem LICENSE; claim "MIT ©" conflita) | **GitHub** (API/raw; autenticado pós PG-003) | Por leitura; hoje = coleta M0 11/12 | docs privado invisível anônimo; anônimo 60 req/h | GitHub único; M0/matriz citam, não copiam |
| Health files herdados (.github raiz CONTRIBUTING/SECURITY/CoC = 404; profile badges — palco-updates quebrada 0 runs) | **GitHub** (raw + profile) | idem | idem | idem |
| PRs stale >30d (hoje: wiki#8, palco-receiver #59/#60) | **GitHub** (pulls API) | Por leitura (TTL ≤24h pós PG-003) | Anônimo até PG-003 | GitHub único; kanban = execução, não espelho |

### 3.2 Engineering quality
| Indicador | Fonte canônica | Freshness | Limite | Dedup |
|---|---|---|---|---|
| CI status do HEAD por repo (L5.1) | **GitHub Actions API** | Por consulta = último run do HEAD | skipped ≠ passed; palco-receiver sem run de push; palco-updates 0 runs | Actions único; MI projeta o último run, não re-executa |
| Cobertura por release + exceções ADR'd (83% v2.0.0 escopada/datada; política 50%×100% **sem ADR** = D5) | **GitHub** (PRs/CI) + ADRs no vault | Por release | Cobertura re-executada só por release; exceção v2.0.0 é única e datada | Uma exceção = um ADR; sem relatório paralelo de cobertura |
| Checks de paridade (app↔web 35 checks na PR #661) | **GitHub Actions** | Por run | Só nos PRs que as rodam | idem |

### 3.3 Security & compliance
| Indicador | Fonte canônica | Freshness | Limite | Dedup |
|---|---|---|---|---|
| TLS grades (A+ api / A stg+site, SSL Labs) | **Avaliação:** [[M1-SECURITY-REVALIDATION]] (docs datado) | Scan datado 11/12; revalidar por evento ou ≤90d | Scan é snapshot; HSTS stg/site ausente (F-02/F-05) | Uma avaliação datada por rodada; SSL Labs = executor, doc vault = registro |
| Findings F-*/SEC-* por estado (F-01 IMPLEMENTED_NOT_RELEASED etc.) | [[M1-SECURITY-REVALIDATION]] + cards SEC | Por evento de revalidação | Finding só RESOLVED com validação remota aplicável | docs = instância única |
| Alertas ativos (10 rules Grafana + Prometheus dual) | **Grafana alerting** (vivo) | Ao vivo | **D6 bloqueia leitura pelo agente** até rotacionar key; 2 exprs não reauditadas | Grafana = único painel de alertas |
| Incidentes abertos (INC-2026-12-12-001) | [[W12-INCIDENT-SUPABASE]] + INCIDENT-LOG (vault) | Por evento | Incidente comunicadoável ≠ resolvido | Um incidente = um log |

### 3.4 Milestones
| Indicador | Fonte canônica | Freshness | Limite | Dedup |
|---|---|---|---|---|
| PG-* por estado (53 tarefas, PROPOSED→…→done) | **Obsidian** ([[05-BACKLOG]] + [[06-MILESTONES]] + [[MOC]]) | Por evento (commit do vault); "as of" = versão/SHA do doc | Kanban Hermes tem estados vivos de execução (papel distinto); Project global pós PG-010 = espelho único a decidir lá | Obsidian = fonte; kanban = execução; sem espelho extra |
| Dependências bloqueadas (gate de freeze M2, D1–D12) | [[MOC]] fila de decisões | Por evento | Estados humanos (aguardando) não são métricas automáticas | idem |

### 3.5 Releases
| Indicador | Fonte canônica | Freshness | Limite | Dedup |
|---|---|---|---|---|
| tags vs releases; assets com sha256; canal updater/Pages; drift tag↔deploy | **GitHub Releases API** | Por leitura (TTL ≤24h) | Deploy real vive fora do GitHub (Hostinger/VM); drift conhecido (site bot, MCP D9); iOS unsigned | GitHub = único registro de release; deploy = fonte separada (não mesclar) |

### 3.6 Technical debt
| Indicador | Fonte canônica | Freshness | Limite | Dedup |
|---|---|---|---|---|
| Divergências D1–D12 por estado | [[M0-BASELINE]] + [[MATRIZ-MATURIDADE]] | Por evento de reclassificação | Matriz DRAFT v0.1.0 (aguarda aprovação) | Uma matriz; reclassificação por evento datado |
| Células NV (2) e L0 (6) da matriz | [[MATRIZ-MATURIDADE]] §2/§4 | idem | NV ≠ ausência (§1.2.1) | idem |

### 3.7 Agentic engineering
| Indicador | Fonte canônica | Freshness | Limite | Dedup |
|---|---|---|---|---|
| healthz/tools/uptime do MCP (46 tools) | **Context MCP** (healthz vivo) | Ao vivo (por consulta) | Uptime = boot, não SLO; deploy humano | healthz = única via viva |
| Freshness do snapshot (FRESHNESS-01) + drift main↔prod (D9) | **Context MCP** (snapshot c/ proveniência) | Snapshot ≤7d (cron dom. 03:17) | Cron na máquina local do Rafael; drift D9 | MCP = projeção única; evidências vivem fora do Grafana |

### 3.8 Community contributions
| Indicador | Fonte canônica | Freshness | Limite | Dedup |
|---|---|---|---|---|
| issues/PRs de contas externas (hoje: contas ativas = internas; issues desabilitadas no wiki) | **GitHub** | Por leitura | Sem contribuição externa observada no M0; **sem denominador** até M5 | GitHub único |
| Feedback de igrejas | Pilotos PG-036 (M5) | PLANNED | Só pós-M5 com autorização institucional | idem |

### 3.9 Global readiness
| Indicador | Fonte canônica | Freshness | Limite | Dedup |
|---|---|---|---|---|
| Idiomas lançados por release (app 15 VERIFIED; apk 12+RTL VERIFIED; web 12 documentário; site 15 claim; receiver 15 IMPLEMENTED_NOT_RELEASED PR #60) | **Releases/changelogs** (GitHub) + matriz de paridade M4 (futuro) | Por release | VERIFIED × documentário × IMPLEMENTED_NOT_RELEASED sempre marcados; ES/EN catálogo NV (PG-030); hardware PG-031 pendente | Release notes = fonte por release; paridade = M4 |
| Catálogo por território; hardware validado | PG-028/029/031 quando executados | PLANNED (M4) | Sem dado até existir | idem |

### 3.10 Operational health
| Indicador | Fonte canônica | Freshness | Limite | Dedup |
|---|---|---|---|---|
| Uptime; %5xx vs 1%; p95; volume | **Grafana stack** (Loki `caddy-access` + blackbox + dashboards `slo-api`/`uso-real`) | Logs `*/5min`; probes 30s; p95 por janela [5m] | D6 trava leitura viva pelo agente; Loki ≤30d; tráfego inclui bots (BR=real+probes); probe = health público, não disponibilidade dos apps offline | Grafana/Loki = fonte única; MI = projeção, **sem segundo dashboard de SLO** |
| Métricas de processo da api (volumes/latências/blockers) | **Prometheus** (TSDB) consumindo `/metrics` **autenticado** (SEC-01 pós-deploy) | Scrape 30s pós snippet aplicado | **Não existe hoje** (nenhum job coleta /metrics; PR #338 open) → estado "pendente de fonte" até A4+snippet | Prometheus = único TSDB; MI nunca scrapeia `/metrics` direto |
| RPO/RTO; restore-test | **PG-015** (prova de restore: 6s/76 tabelas + SQLite ok, 11–12/12) + [[W12-INCIDENT-SUPABASE]] | Por evento de restore-test | **INC-2026-12-12-001 aberto** (D4/D5/D6 sem resposta) → "saúde de backup" NÃO-declarável verde | Um restore-test = um evento datado; incidente = log próprio |

**Explicitamente fora do catálogo (telemetria de produto existente, intocada):** device presence (heartbeat/online/history/rankings/map — gates admin da api, kill switches próprios), geo-visit do site, error tracking Glitchtip por app, crash-free (meta 07-GATES com denominador a definir). Ver RF-10/RF-15.

---

## 4. Forma de exposição — análise e proposta (decisão pedida ao freeze)

| Opção | Como funciona | Prós | Contras (vinculantes) |
|---|---|---|---|
| **A — Endpoint agregado na api** (`GET /v1/ops/summary` agregando Prometheus+GitHub+vault) | api vira agregador de tudo | Consumidor único; cache único; auth única | **Viola §6.1** (api assumiria papel de fonte de dados que não são dela — GitHub/Obsidian); nova superfície de ataque + credenciais GitHub/vault dentro da api; acoplamento painel↔deploy da api; consultaria o próprio Prometheus (loop) |
| **B — Consulta direta às fontes pelo site** | Cada painel do MI consulta a fonte (GitHub API, healthz MCP, Prometheus HTTP) | Zero duplicação; frescor máximo | **Bloqueio físico real:** Prometheus/Grafana bindam no IP Tailscale `100.124.203.116` e a Hostinger (onde roda o site) NÃO alcança a tailnet (skill infra); exigiria expor Prometheus via nginx OU mover credenciais para o site; N chamadas por render; rate limits GitHub anônimo |
| **C — Projeção em camadas sem persistência (PROPOSTA)** | Fontes canônicas intactas; **camada de projeção** no site (server routes com cache in-memory TTL, **sem banco**) + Context MCP como projeção documental com proveniência/FRESHNESS-01 + operational vivo via Grafana/Prometheus quando D6 resolvido (rotação da `GRAFANA_API_KEY` do MCP **ou** endpoint de infra read-only token-guard já padronizado na skill infra §"Exposição pública") | Zero segunda fonte (cache TTL ≠ armazenamento); sem nova superfície na api; papéis §6.1 preservados; estados "pendente de fonte" naturais; degrada graciosamente | Depende da disponibilidade de cada fonte na renderização (mitigado: TTL + estados RF-07); operational health no MI depende de D6 (aceito: é pendência existente, não nova) |

**Proposta: Opção C.** Racional: A criaria segunda fonte (proibido §6.1.1); B esbarra em bloqueio de rede documentado e concentraria credenciais; C conserva "um dado, uma fonte" e usa caminhos já existentes (MCP já é a projeção do programa; endpoint de infra read-only já é padrão da org). O endpoint agregado fica **rejeitado por design** nesta versão; revisão só com ADR.

---

## 5. Requisitos (RF-01..RF-15 — verificáveis)

- **RF-01 — Catálogo fechado:** Mission Control/qualquer superfície MI exibe APENAS indicadores da tabela §3. *Verificação:* diff painel×catálogo = vazio; adição de métrica exige bump versionado desta SPEC.
- **RF-02 — Cinco campos obrigatórios:** 100% das linhas do catálogo com nome, fonte canônica, freshness, limite de cobertura e regra de dedup preenchidos. *Verificação:* auditoria item a item (contagem 5/5 por linha).
- **RF-03 — Zero métricas inventadas:** todo indicador remete à [[MATRIZ-MATURIDADE]] §6.2 e/ou ao baseline §2 com fonte+data; nenhum indicador sem fonte existente no baseline. *Verificação:* rastreio reverso indicador→fonte 100%.
- **RF-04 — Um dado, uma fonte (dedup §6.1):** nenhuma superfície MI persiste métricas além de cache in-memory com TTL; papéis fixados (Obsidian = SPEC/estado · GitHub = registro de entrega · Kanban = execução · Context MCP = projeção com proveniência). *Verificação:* ausência de tabela/coleção de métricas em qualquer repo do MI; inspeção do cache (TTL declarado).
- **RF-05 — SEC-01 é a única via viva de métricas de processo da api:** séries da api vêm exclusivamente do Prometheus (TSDB) scrapeando `/metrics` autenticado (PR #338 pós-merge, INFRA_TOKEN provisionado, snippet aplicado pela lane W12); **nenhuma** outra via de coleta de `/metrics`; MI jamais scrapeia `/metrics` direto. *Verificação:* prometheus.yml com job `piano-api-*` (pós A4) e zero consumidores diretos adicionais.
- **RF-06 — Não-substituição/anti-paralelismo:** nada da stack existente é alterado por esta SPEC (10 alertas Grafana, dual deploy Prometheus, watchdog Loki, canário Glitchtip, pipelines, dashboards `uso-real`/`slo-api`); nenhum alerta/dashboard/ferramenta nova; Grafana permanece o dashboard operacional interno — MI exibe KPIs autorizados do catálogo, **não** replica painéis slo-api/uso-real. *Verificação:* diff de configs/rules antes↔depois = vazio; contagem de rules inalterada.
- **RF-07 — Estados "pendente de fonte":** enquanto D6/SEC-01(A4)/PG-003/PG-010/INC-2026-12-12-001 abertos, indicador não-verificável exibe estado explícito (`pendente de fonte — <motivo>`) + data da última coleta válida; **nunca** valor default/zero/inventado. *Verificação:* mapeamento indicador→estado atual (§2) → renderização; zero valores placeholder não declarados.
- **RF-08 — Freshness explícito:** toda projeção exibe `as of <timestamp> · fonte <nome>`; TTLs do catálogo respeitados; sinalização visual quando staleness > 2× TTL. *Verificação:* inspeção de cada painel/projeção.
- **RF-09 — Limites de cobertura registrados:** cada indicador carrega seu limite (§3): retention 30d Prometheus/Loki; tráfego com bots; probe ≠ disponibilidade offline-first; **ausência de heartbeat ≠ offline**; VERIFIED × documentário × IMPLEMENTED_NOT_RELEASED sempre etiquetados. *Verificação:* cobertura visível junto ao valor (herda [[07-ACCEPTANCE-GATES]] "inclusive offline").
- **RF-10 — Privacidade, zero PII no MI:** catálogo contém apenas indicadores agregados organizacionais; **jamais** `install_id`, IP, device-level, igreja/distrito por dispositivo, ranking individual. Telemetria de produto existente (heartbeat/online/rankings/map, geo-visit, Glitchtip) fica **fora do catálogo e intocada**, com seus gates (admin allowlist fail-closed, kill switches `DEVICE_TELEMETRY_DISABLED`/`TELEMETRY_DISABLED`, salt de geo-visit, `sanitizeEvent` do Sentry server). *Verificação:* catálogo §3 sem campo desses; diff de código api/site pós-implementação MI = vazio nessas áreas.
- **RF-11 — Dados sensíveis W14 (menores/denúncias/UGC):** nenhuma métrica deriva de dados de menores, denúncias/moderação de UGC ou conteúdo sensível de comunidades (W14 — [[07-ACCEPTANCE-GATES]] extensão W14; 11-LEGAL-EXCELLENCE). *Verificação:* inspeção do catálogo = vazio nesses domínios; nenhuma query MI toca essas entidades.
- **RF-12 — Exclusões herdadas (§6.3):** proibidos em qualquer superfície MI: (a) score agregado único da org; (b) rankings individuais/pontuação espiritual; (c) métricas de adoção global antes do M5 (sem denominador válido); (d) DORA/lead time — só sob pedido explícito. *Verificação:* auditoria de UI/queries.
- **RF-13 — Forma de exposição:** implementar a **Opção C** (§4) — projeção em camadas sem persistência — salvo decisão contrária no freeze. Endpoint agregado na api rejeitado. *Verificação:* arquitetura da implementação conforme §4-C; ausência de persistência de métricas.
- **RF-14 — Mission Control = consumidor único de UI:** PG-018 bebe deste contrato; drilldown só até o nível que a fonte expõe; **sem regressão** de mapas/tickets/sync (gate PG-018); sem segunda fonte. *Verificação:* gates do PG-018 + este contrato.
- **RF-15 — Telemetria de produto fora do MI nesta versão:** crash-free 99,9% (07-GATES) permanece **meta** com denominador a definir — não vira indicador de catálogo até existir denominador válido (pós-M5 para alcance); adoção global idem. *Verificação:* catálogo §3 sem esses itens; metas continuam em [[07-ACCEPTANCE-GATES]].

---

## 6. Matriz de impacto (consumidores)

| Consumidor | O que muda (pós-freeze, na implementação) | O que NÃO muda |
|---|---|---|
| **site/Mission Control (PG-018)** | SPEC-mãe do contrato: server routes de projeção com TTL in-memory, estados "pendente de fonte", `as of` por painel | Sem novo banco de métricas; sem replicar Grafana; mapas/tickets/sync intactos; área admin existente segue |
| **Grafana** | Vira fonte consultável do MI (após D6) | Dashboards, 10 alertas, rules, senha/rotação = pendências existentes, não desta SPEC |
| **Prometheus** | TSDB canônico das séries da api (pós SEC-01) | 3 jobs atuais intactos; job `piano-api-*` = lane SEC-01 (runbook), não daqui |
| **Context MCP** | Papel de projeção documental formalizado (proveniência/freshness) | Drift D9, deploy humano, PERF-02/REGRESS-GUARD seguem suas lanes |
| **api** | NADA por esta SPEC (contrato apenas) | `/metrics` (SEC-01), heartbeat/online/rankings/map, telemetry log-only, Glitchtip, OTel — intocados |
| **app/web/apk/palco** | Zero | Heartbeats, DSNs, geo-visit, updater seguem |
| **Kanban Hermes** | Zero | Execução de sprint; sem espelho de métricas |
| **Rafael/Ezequias (humanos)** | Checklist de decisões §8 (freeze consolidado) | Merge/deploy/A4 continuam humanos |

---

## 7. Fora de escopo (explícito)

1. **Deploy do SEC-01** (PR #338) — A4 Ezequias (lane M1/W12, [[W12-SEC01-DEPLOY-RUNBOOK]]).
2. **Aplicação do snippet Prometheus** ([[W12-SEC01-PROMETHEUS-SNIPPET]]) — A3/A4 da mesma lane.
3. **Qualquer mudança em staging/prod** (deploy, env, Caddy, compose, .env).
4. **Implementação de código** (qualquer repo) — builders só pós-freeze.
5. **Redesign do dashboard / Mission Control UI** — PG-018.
6. Alterar alertas/dashboards/pipelines existentes (RF-06).
7. Nova ferramenta de métricas/monitoramento (anti-mandato).
8. Resolver D6/INC-2026-12-12-001/PG-003/PG-010 — pendências existentes com donos próprios (MOC).

---

## 8. Riscos

| # | Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|---|
| R1 | **D6 persiste** (Grafana 401 não rotacionado) → operational health fica "pendente de fonte" no MI por tempo indeterminado | Alta | Médio | RF-07 estados explícitos; a rotação é pendência MOC #3 (não criar via paralela) |
| R2 | **SEC-01 atrasa** (PR #338 open; A4) → métricas de processo da api seguem inexistentes no Prometheus | Média | Médio | Contrato declara dependência sem antecipar deploy; MI inicia com categorias documentais |
| R3 | **INC-2026-12-12-001** aberto (D4/D5/D6 sem resposta) → RPO/RTO/backup health não-declaráveis | Alta | Alto | RF-07 + §3.10 (estado = incidente aberto, nunca verde) |
| R4 | **Matriz §6 é DRAFT v0.1.0** — aprovação humana pode ajustar o catálogo | Média | Baixo | SPEC versionada; mudanças = nova versão no freeze consolidado |
| R5 | PG-003/PG-010 pendentes → fontes GitHub anônimas (rate limit, docs invisível) | Alta | Baixo | Limites declarados no catálogo; freshness cai para "última coleta/snapshot" |
| R6 | Glitchtip DSNs reais não conferidos → cobertura de erros por app desconhecida | Média | Baixo | Fora do catálogo (telemetria de produto); pendência registrada L7.5 |
| R7 | N consultas por render no site (Opção C) → latência | Média | Baixo | TTL cache in-memory; degradação graciosa (RF-07) |
| R8 | Agregações de heartbeat/geo serem requisitadas no MI (pressão de escopo) | Média | Alto (privacidade) | RF-10/RF-12 fixam fronteira; mudança = nova versão + revisão W14 |

---

## 9. Decisões pedidas ao freeze (checklist — insumo para o gate t_c487c097)

- [ ] **D1 — Catálogo §3:** aprovar as 10 categorias e os indicadores listados (nome/fonte/freshness/limite/dedup)? Ajustes?
- [ ] **D2 — Exposição:** aprovar a Opção C (projeção em camadas sem persistência) e a rejeição do endpoint agregado na api?
- [ ] **D3 — Freshness/TTL:** aprovar os TTLs propostos por categoria (24h documental GitHub; ao vivo operational; por evento vault/matriz)?
- [ ] **D4 — Exclusões:** confirmar §6.3 herdado + RF-12 (score único, rankings individuais, adoção pré-M5, DORA sob pedido)?
- [ ] **D5 — Privacidade:** confirmar RF-10/RF-11 (zero PII; telemetria de produto fora do MI; menores/denúncias jamais)?
- [ ] **D6 — Estados pendentes:** endossar RF-07 ("pendente de fonte" como fallback oficial até D6/SEC-01/PG-003/PG-010/INC)?
- [ ] **D7 — Dependências externas:** confirmar que SEC-01/D6/PG-003/PG-010 seguem suas lanes (não bloqueiam o freeze desta SPEC, só o conteúdo vivo do MI)?

---

## 10. Gates de aceite desta SPEC (verificação mecânica no freeze)

1. 100% das linhas do catálogo §3 com os 5 campos (RF-02) — contagem item a item.
2. Rastreio reverso indicador→fonte do baseline §2 = 100% (RF-03).
3. Zero item do baseline §2 sem fonte+data (auditoria de tabela).
4. Fora de escopo §7 cobre: deploy SEC-01, snippet, staging/prod, código, dashboard/PG-018 (5 itens exigidos pelo card).
5. Checklist §9 completo (7 decisões).
6. Zero segredo/valor de credencial neste documento (grep-audit padrão do programa).

---

## 11. Trilha de auditoria

- **Emissão:** architect, card `t_7cf126fc`, 12/12/2026. Zero escrita fora do vault; leitura read-only de código (clones locais `/media/rafaelejosi/Dados/repos/piano-api` [branch `fix/custom-lyric-bg-unset`, `src/` equivalente a main para os arquivos citados] e `piano-site`), GitHub API pública (PR #338 state open/merged false, 12/12) e docs do programa.
- **Insumos (lidos na íntegra ou nas seções citadas):** [[MOC]] §"M2 — Plano de decomposição" · [[MATRIZ-MATURIDADE]] §6 (e §1–§4 para contexto) · [[07-ACCEPTANCE-GATES]] · [[W12-SEC01-DEPLOY-RUNBOOK]] (404 linhas) · [[W12-SEC01-PROMETHEUS-SNIPPET]] · [[M1-SECURITY-REVALIDATION]] §0–§4 · [[M0-BASELINE]] §1–§2 · [[05-BACKLOG]] linha 18 · skill `pianolouvorja-infra` (stack, pipelines, alertas, incidente).
- **Contato com código (read-only, 12/12):** `src/middleware/metrics.ts` · `src/middleware/telemetry.ts` · `src/v1/telemetry/telemetry.routes.ts` · `src/lib/telemetry.ts` · `src/lib/devicePresenceHistory.ts` (buscas) · `src/app.ts` (mounts) · `piano-site/logo-email-sig/{app/plugins/telemetry.client.ts, server/utils/geo-visit.ts, server/utils/dashboard-stats.ts, nuxt.config.ts, app/types/dashboard.ts}`.
- **Precedente de honestidade:** PR #338 conferido ao vivo (state **open**, reviewer pendente) — divergência com qualquer narrativa de "resolvido" seria detectável aqui.

---

## 12. EMENDA 1 — Condições do Freeze M2 (2026-12-13)

> Incorporada por determinação do **Rafael** na resposta ao pedido humano único do gate `t_c487c097` (13/12/2026 ~14:20; documento-fonte integral: `~/.hermes/composer-pastes/pasted_content_2026-12-13_14-20-34-007_808896.txt`). Veredito: **APPROVED WITH CONDITIONS**. Emenda versionada (v1.0.0 → v1.1.0): **não reabre discussão arquitetural**; os itens abaixo têm força de requisito e vinculam o builder. As decisões **D1–D7 (§9) ficam APPROVADAS** conforme propostas, com as condições seguintes.

| ID | Condição (determinação do Rafael) | Efeito vinculante |
|---|---|---|
| **EM-1** | Preservar integralmente a telemetria existente (do Ezequias) e as séries históricas disponíveis | Reforça RF-06: pipeline Prometheus/Loki/Grafana, dashboards `uso-real`/`slo-api`, geoStats do site, telemetria de produto e TODAS as séries históricas permanecem intocados; a camada de projeção do MI apenas LÊ; nenhuma coleta, alerta, dashboard ou série existente é removida, alterada ou "migrada" |
| **EM-2** | Validar desempenho, disponibilidade, timeout, isolamento de fontes e tratamento de falhas parciais | Bateria obrigatória do builder da camada de projeção (site): timeout por fonte; falha de UMA fonte não derruba painel/projeção (degradação por indicador — RF-07); erros isolados entre fontes (fonte A falhando não contamina fonte B); latência medida e documentada na PR (evidence first) |
| **EM-3** | Não transformar ausência de dados em zero | Endossa RF-07 como regra absoluta: ausência/indisponibilidade de fonte ⇒ estado `pendente de fonte — <motivo>` + data da última coleta válida; valor numérico `0` só quando a própria fonte o declarar |
| **EM-4** | Não criar persistência duplicada nem substituir mecanismos existentes sem ADR aprovado | Reforça RF-04 (só cache in-memory com TTL) e RF-06: qualquer substituição de mecanismo de coleta/exporter/pipeline exige ADR + aprovação humana PRÉVIA; endpoint agregado na api permanece rejeitado (Opção C congelada) |

*Aplicada e verificada pelo gate (perfil architect) em 13/12/2026 — frontmatter bumpado para `frozen` v1.1.0 após esta emenda. Push do vault via card mpan-dev (commit -S escopado).*
