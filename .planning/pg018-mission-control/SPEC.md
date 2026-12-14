---
status: frozen
version: 1.1.0
date: 2026-12-13
emitted: 2026-12-12
card: t_a14c1c8f
pg: PG-018
milestone: M2
approver: Rafael (via card t_c487c097)
amendment: "1 - condicoes do freeze M2 (2026-12-13, secao 11)"
---

# SPEC-PG018 — Mission Control e Drilldown Autorizado (Organization Intelligence no admin existente)

> **FROZEN v1.1.0 (13/12/2026) — freeze humano consolidado M2 aplicado com condições** (gate t_c487c097; veredito APPROVED WITH CONDITIONS; condições incorporadas como Emenda 1, §11 — vinculam o builder). Builders despachados pelo gate. Nada aqui foi implementado, deployado ou aplicado — emissão puramente documental (read-only).
> **Emissão:** perfil `architect`, card t_a14c1c8f, 12/12/2026. **Repo alvo:** site. **Deps:** PG-006 ✓M0 (documentado no M0-BASELINE §2 #8/#9) · **PG-017 — parent t_7cf126fc** ([[SPEC-PG017-METRICS-CONTRACT]], DRAFT v1.0.0).
> **Backlog (05-BACKLOG.csv linha 19):** `PG-018,M2,W04,site,P1,Mission Control e drilldown autorizado,PG-006;PG-017,"Sem regressão mapas/tickets/sync; estados reais",PROPOSED`

---

## 1. Autorização e contexto

- **Mandato:** [[01-MASTER-DIRECTIVE]] W04 (Mission Control) + itens 4–5 da Determinação complementar "Organization-wide Excellence" (aprovada no freeze 1.1.0, 11/12): evoluir o Mission Control com indicadores autorizados de saúde organizacional — **sem métricas inventadas**, alimentação por fontes verificáveis, **sem duplicar ferramentas**. A constituição do programa veda "substituir telemetria existente nem criar comunidade/dashboard paralelos" → este card é **o dashboard EXISTENTE do site evoluído**, nunca um app/rota/host paralelo.
- **SPEC-mãe:** [[SPEC-PG017-METRICS-CONTRACT]] (contrato de métricas, DRAFT v1.0.0 draft-pending-freeze, 12/12) — **fonte do catálogo**: §3 (10 categorias com nome/fonte/freshness/limite/dedup por indicador), §4 (Opção C — projeção em camadas sem persistência), RF-01..RF-15. Este card é **gated no PG-017** porque o Mission Control projeta exatamente esse catálogo. **Se o PG-017 mudar no freeze, esta SPEC ganha EMENDA versionada — nunca reescrita silenciosa e nunca alteração do contrato daqui** (RF-14).
- **Gate do backlog:** sem regressão mapas/tickets/sync; estados reais. Exige mapear os fluxos existentes ANTES de desenhar (feito no §2).
- **W14 (vinculante):** [[11-LEGAL-EXCELLENCE/03-COMPLIANCE-CONTRACT]] §"Mission Control" — subárea Legal & Compliance integrada ao admin "somente acesso por função/escopo"; "indicadores distinguem cobertura, pendência e fonte desconhecida; **nunca percentual de conformidade fabricado**"; "Publicar Trust Center só com claims comprovados"; "Infra e contratos confidenciais não disponíveis ao público/MCP irrestrito". §"UGC e notificações": "**Não expor denúncia ou dados de menores no dashboard**".
- **PG-006 (dependência ✓M0):** o MOC §"M2 — Plano de decomposição" registra PG-006 como satisfeito no M0; a evidência do estado do design system/admin vive no [[M0-BASELINE]] §2 #8/#9 e na [[MATRIZ-MATURIDADE]] (linha `site`). O card formal PG-006 segue PROPOSED no backlog (linha 7) — **nenhuma parte desta SPEC o assume executado**.
- **Papel do documento:** definir O QUE o Mission Control exibe (vistas por categoria), QUEM vê o quê (drilldown autorizado por função/escopo), COMO degrada sem fonte viva (estados reais) e o QUE NÃO PODE REGREDIR (mapas/tickets/sync). Nenhum código é alterado por esta SPEC.

---

## 2. Baseline audit — dashboard admin do site, o que existe HOJE (12/12/2026)

Legenda herdada do PG-017: **VERIFIED** (evidência executada/observada — aqui: código lido nesta data) · **PARTIAL** (existe com lacuna declarada) · **NV** (não verificável nesta coleta).

**Fonte de leitura (read-only, 12/12/2026):** clone local de trabalho `/media/rafaelejosi/Dados/repos/pianolouvorja/site` — arquivos citados com mtime 2026-11-29 a 2026-12-05. **Limitação declarada:** branch/HEAD do clone não conferidos nesta sessão (emissão sem shell); o conteúdo lido confere com o changelog v1.20.0 citado no [[M0-BASELINE]] §2 #8. Runtime do dashboard no hosting não é inspecionável anonimamente (M0 §2 #8 = PARTIAL).

### 2.1 Inventário do admin (13 páginas)

| # | Item | Estado | Fonte (path · mtime) | Limite de cobertura |
|---|---|---|---|---|
| A1 | **Shell/nav admin** — layout `admin` com 10 itens de nav (Dashboard, Infra, Telemetria, Conteúdo, Documentação, Comunidade, Gestão, Sync, Newsletter, Tickets) + brand PIANO Admin; 13 páginas em `app/pages/admin/` (login e reset-password fora da nav; `membros.vue` é stub de 221 bytes) | VERIFIED | `app/layouts/admin.vue` (mtime 2026-12-05) · listagem `app/pages/admin/` (13 arquivos, 12/12) | Nav é o ponto de entrada único — Mission Control entra AQUI (evolução), sem host/domínio novo |
| A2 | **Dashboard (index)** — Firebase Auth (`middleware: 'auth'`); cards Downloads/Newsletter/Visitas + breakdown por app; gráficos 7d/30d/12m (AdminChart/ApexCharts); atividade recente (release/pr/issue); audiência por país (30d); modal de troca de senha provisória (constante hard-coded no fonte — **valor omitido aqui por política de zero-credencial**; pendência pré-existente de segurança, registrar para a lane SEC, fora deste escopo) | VERIFIED | `app/pages/admin/index.vue` (26.865 B, mtime 2026-11-29) | Métricas de **produto/audiência**, não OI; runtime no hosting não inspecionável sem auth (M0 §2 #8) |
| A3 | **Dados do dashboard** — `useDashboardStats` → `GET /api/admin/stats` (Nitro, `requireAuth`, cache HTTP 5 min, polling 5 min; `DashboardStats` = downloads/stars/forks/subscribers/donations/visits/updatedAt); `GET /api/admin/activity`; geo **migrada para a piano API**: `GET {apiBase}/v1/geo/stats?days=30` e `GET {apiBase}/v1/geo/timeseries` (SPEC piano-site-telemetria-v2 RF-S2/A3/S3 — comentários no fonte declaram "o site é SSG — a rota Nitro não existe no hosting") | VERIFIED | `app/composables/useDashboardStats.ts` + `useTimeseries.ts` (mtime 2026-12-05) · `server/api/admin/stats.get.ts` (2026-12-05) · `app/types/dashboard.ts` (2026-12-05) | Fronteira SSG×Node convive no código (ver A8); fontes de dados do MI **não podem presumir** nenhum dos dois modelos |
| A4 | **Mapas (telemetria)** — página com 3 abas: *Agora* (online janela 11 min, polling 30 s, fail-closed sem token, filtros plataforma/UF/distrito/token, grade+lista), *Rankings* (90d, dims igreja/distrito/cidade/UF/país/OS), *Mapa Brasil* (`AdminTelemetryBrazilMap`, pontos cidade/UF, verde=online). Contratos: `GET /v1/telemetry/online`, `GET /v1/telemetry/{history,rankings,map}?days=90` — **telemetria de produto** (device presence) | VERIFIED | `app/pages/admin/telemetria.vue` (26.558 B, 2026-11-29) · `app/composables/useOnlineDevices.ts` (8.947 B) + `useTelemetryHistory.ts` (3.993 B) | Exibe `install_id_short`, igreja/distrito/cidade por dispositivo → **PII de telemetria de produto: FORA do catálogo OI** (PG-017 RF-10) e **intocada** por este PG; "ausência de sinal ≠ offline" |
| A5 | **Tickets** — fila de intake (protocolo, requisitante, status, triagem com `tenant_id`, detalhe com mensagem+diagnóstico), lista de tickets do portal. Contrato `/v1/tickets`: `POST /public/intake` (consent_lgpd), `GET /admin/triage`, `GET /admin/triage/{id}`, `POST /admin/triage/{id}/convert`, `GET /portal/tickets`, `POST /ai/suggest` (resposta sempre `requiresHumanReview: true`), `GET /kb` (público) | VERIFIED | `app/pages/admin/tickets.vue` (10.661 B, 2026-11-29 21:08) · `app/composables/useTicketsApi.ts` (4.060 B, 2026-11-29) | Envolve **dados de titulares** (nome/e-mail/mensagem/diagnóstico) → dado sensível W14; triagem humana é o controle existente |
| A6 | **Sync** — trigger da sincronização do catálogo upstream → API prod: `POST /v1/custom/admin/sync` (409 com `started_by`/`started_at` quando já rodando) + `GET /v1/custom/admin/sync/status` (current+history; polling 5 s com teto 30 min). **Login próprio da API** (e-mail/senha → Bearer persistido em `localStorage` `piano_admin_token`; 401 → logout) | VERIFIED | `app/pages/admin/sync.vue` (13.298 B, 2026-12-05 15:22) · `app/composables/usePianoApi.ts` (12.326 B, 2026-12-05 15:22) | Identidade de auth SEPARADA da Firebase (ver A7); sync é operação de prod — jamais automatizar da SPEC |
| A7 | **Infra** — `GET /api/admin/infra` (Nitro, `requireAuth`, cache 60 s, timeout 10 s, `INFRA_TOKEN`, proxy para `http://100.124.203.116:3020/infra`) → RAM/disco/load1/containers/status de serviços; polling 60 s; links para Grafana :3012, Prometheus :9090, uptime-kuma :3013, n8n :5678 (Tailscale 100.x — "só abre em máquinas da rede") + health público da API | VERIFIED | `app/pages/admin/infra.vue` (8.657 B, 2026-12-05 16:44) · `server/api/admin/infra.get.ts` (1.453 B, 2026-12-05 16:44) | Snapshot pontual, não SLO; infra confidencial (W14); já é uma projeção de operational health viva — o MI **não a substitui** (RF-11) |
| A8 | **Auth/RBAC atual** — `requireAuth` (server/utils/auth.ts): Firebase ID token (`verifyIdToken` com revogação) → doc Firestore `members/{email}` exige `gm === true && tenant_id === 'pianolouvorja'` → 401/403/503 fail-closed. TODAS as rotas `/api/admin/*` sob `requireAuth`. **3 identidades paralelas:** Firebase admin (dashboard/telemetria/tickets/infra), login e-mail+senha da API custom (sync/conteúdo/gestão), área de membro | VERIFIED | `server/utils/auth.ts` (1.776 B, 2026-12-05) · grep `requireAuth` em `server/api/admin/*` (55+ ocorrências, 12/12) | RBAC **binário** (flag `gm` + tenant único `pianolouvorja`) — sem funções/escopos múltiplos; é o embrião sobre o qual o drilldown autorizado evolui (§3.3), sem quebrar o gate atual |
| A9 | **Fronteira SSG × Node no hosting** — o código convive: comentários legados "site é SSG" (geo/timeseries migradas para a piano API) × rotas Nitro `/api/admin/{stats,activity,infra,timeseries,geo,community/*,newsletter/*}` presentes e o padrão da org (skill `pianolouvorja-site-patterns`, "Server routes Nitro: rodam em produção") registra que o hosting atual (Node na Hostinger) **executa** handlers Nitro em runtime | VERIFIED (documentário; conflito declarado) | skill `pianolouvorja-site-patterns` + comentários nos fontes A3/A6 (12/12) | A fronteira REAL precisa de **probe ao vivo pelo builder** (RF-13) — decide onde a camada de projeção do MI vive (server routes com TTL × client-side direto) |
| A10 | **Estado documentado (PG-006/M0)** — "Dashboard dados reais, histórico, mapas e tickets (site#42/186/202/203/227)" = **PARTIAL** (lançado v1.20.0 10/12; runtime não verificado anonimamente); hub/área de membros PARTIAL documentário; matriz maturidade `site`: ARQ L2 · ENG L3 · GH L2 · SEC L3 · DES L2 · DOC L2 · I18N L2* · OPS L2 · LEG L2 · COM L2 · GES L2 · SUS L2 | VERIFIED (documentário) | [[M0-BASELINE]] §2 #8/#9 (11/12) + [[MATRIZ-MATURIDADE]] §2 (12/12) | Documentário ≠ runtime; a matriz é DRAFT v0.1.0 (aguarda aprovação) |
| A11 | **Organization Intelligence HOJE** — **não existe nenhuma superfície OI**: o dashboard atual exibe métricas de produto/audiência (downloads, assinantes, visitas, geo-país, device presence, tickets, sync, infra-snapshot); **nenhuma das 10 categorias do catálogo PG-017 §3 tem projeção em UI** | VERIFIED | leitura §2.1-A7 + [[SPEC-PG017-METRICS-CONTRACT]] §2 (12/12) | É exatamente o gap que este PG preenche — por **projeção**, nunca segunda fonte |
| A12 | **Dependências vivas que condicionam o MI** — D6 (MCP Grafana 401: operational health não legível pelo agente), SEC-01 A4 (PR #338 open: séries da api inexistentes no Prometheus), PG-003/PG-010 (GitHub anônimo, sem Project global), INC-2026-12-12-001 (saúde de backup não-declarável) | VERIFIED | [[SPEC-PG017-METRICS-CONTRACT]] §2.7 L7.1–L7.5 (12/12) | Enquanto abertos → estados "pendente de fonte" (RF-04); NÃO resolver daqui |

### 2.2 Síntese do audit

O admin do site é um **hub vivo de 13 páginas** com três fluxos de produto (mapas=telemetria de presença, tickets=suporte com dado de titular, sync=operação de catálogo), uma base de dashboard de audiência e uma página de infra-snapshot. Tudo sob um gate RBAC binário (`gm`+tenant) com três identidades paralelas. **Zero OI hoje** — e o Mission Control entra como **evolução deste hub**, consumindo o catálogo do PG-017 por projeção, sem tocar nos fluxos existentes (§5) e sem virar segunda fonte (RF-03).

---

## 3. Design proposto — Mission Control (decisões pedidas ao freeze)

### 3.1 O que é (e o que não é)

- **É:** uma vista/hub **dentro do `/admin` existente** (entrada pela nav do `layouts/admin.vue`), que projeta as 10 categorias do catálogo PG-017 §3 com estados reais, e define drilldown autorizado por função/escopo.
- **Não é:** app novo, host/domínio novo, segundo dashboard de SLO (Grafana permanece o painel operacional interno — PG-017 RF-06), fonte de dados (projeção apenas — Opção C do PG-017 §4), nem replicador dos fluxos de produto.

### 3.2 Vistas por categoria do catálogo PG-017 (conteúdo = §3 do contrato, SEM redefinição)

| Categoria | Indicadores (resumo — norma é o PG-017 §3) | Fonte canônica | Estado inicial projetado (12/12) |
|---|---|---|---|
| Repository health | LICENSE por repo, health files, PRs stale >30d, badge quebrada | GitHub (anônimo até PG-003) | VIVO documental — coleta M0 11/12; "pendente de PG-003" p/ autenticado |
| Engineering quality | CI do HEAD por repo, cobertura por release + exceção ADR'd 83% v2.0.0, checks de paridade | GitHub Actions | VIVO documental — M0 11/12; skipped≠passed etiquetado (palco-receiver) |
| Security & compliance | TLS grades (A+/A, SSL Labs 11/12), findings F-*/SEC-* por estado, alertas ativos (10 rules), incidentes abertos | M1-SECURITY-REVALIDATION (docs) + Grafana alerting + INCIDENT-LOG | **MISTO**: documental VERIFIED (11/12) · alertas = **pendente de fonte — D6** · INC-2026-12-12-001 = estado incidente aberto |
| Milestones | PG-*/estados (53 tarefas), dependências bloqueadas (gate de freeze M2) | Obsidian (05-BACKLOG + 06-MILESTONES + MOC) | VIVO documental — "as of" = versão/SHA do doc do vault |
| Releases | tags vs releases, assets sha256, canais updater/Pages, drift tag↔deploy | GitHub Releases | VIVO documental — M0 11/12; drift etiquetado (site bot, MCP D9) |
| Technical debt | D1–D12 por estado, células NV (2) e L0 (6) da matriz | MATRIZ-MATURIDADE + M0-BASELINE | VIVO documental — matriz DRAFT v0.1.0 aguardando aprovação |
| Agentic engineering | healthz/tools/uptime MCP (46 tools), freshness snapshot (FRESHNESS-01), drift main↔prod (D9) | Context MCP | VIVO por consulta (healthz) + snapshot ≤7d |
| Community contributions | issues/PRs de contas externas; feedback de igrejas (M5) | GitHub + pilotos PG-036 | Documental — sem contribuição externa observada no M0; **sem denominador até M5** |
| Global readiness | idiomas lançados por release (VERIFIED×documentário×IMPLEMENTED_NOT_RELEASED), catálogo por território, hardware | Releases/changelogs + PG-028/029/031 | Documental — etiquetas obrigatórias por indicador |
| Operational health | uptime/%5xx vs 1%/p95/volume (Grafana stack); métricas de processo da api (Prometheus pós SEC-01); RPO/RTO/restore-test (PG-015) | Grafana stack + Prometheus + PG-015 | **PENDENTE DE FONTE — D6** (Grafana) · **PENDENTE DE FONTE — SEC-01 A4** (séries api) · restore VERIFIED 11–12/12 com INC aberto (não-declarável verde) |

Cada vista **herda** do PG-017 §3, por indicador: nome · fonte canônica · freshness · limite de cobertura · regra de dedup. **Esta SPEC não redefine nenhum desses campos** — dependência direta (RF-14).

**Drilldown = até o nível que a fonte expõe** (PG-017 RF-14): ex. repository health → repo → PR stale; engineering quality → repo → último run. Nunca além do que a fonte expõe; nunca dado derivado novo.

### 3.3 Drilldown autorizado — RBAC por função/escopo (PROPOSTA — congelar no freeze)

Base factual (A8): o gate atual é `members/{email}.gm === true && tenant_id === 'pianolouvorja'` — binário. Proposta de evolução **aditiva** (o gate atual permanece como mínimo; nada é removido):

| Função proposta | Escopo de vistas autorizadas | Dado sensível |
|---|---|---|
| `owner` (Rafael) | Todas as 10 categorias | Infra confidencial: sim (com autorização) |
| `ops` (Ezequias) | Operational health · Repository health · Engineering quality · Releases | Infra confidencial: sim |
| `dev` | Repository health · Engineering quality · Releases · Technical debt · Agentic engineering | Infra confidencial: não |
| `legal` | Security & compliance (+ futura subárea Legal & Compliance do PG-020/047) | Jurídico conforme escopo W14 |
| `auditor` (leitura) | Todas as agregadas, EXCETO confidenciais de infra/contratos | Não |

Regras vinculantes:
1. **Fail-closed:** sem função mapeada → 403 (o `gm`/tenant atual continua sendo o gate mínimo de entrada; função é camada adicional).
2. **Dado sensível só com autorização** — infra e contratos confidenciais (W14) exigem função explícita; nunca público/MCP irrestrito.
3. **Proibições absolutas (nenhuma função, nem owner):** denúncias, dados de menores, moderação de UGC, ranking individual/pontuação espiritual, PII de telemetria de produto. O detalhe de tickets (mensagem/diagnóstico/titular) **permanece na página `/admin/tickets` existente** com seu gate — jamais vira drilldown do MI.
4. Sem papel novo de "conformidade total": indicadores legais distinguem cobertura/pendência/fonte desconhecida — **nunca percentual de conformidade fabricado** (03-COMPLIANCE-CONTRACT §Mission Control).
5. Implementação futura (builder, pós-freeze): evolução do doc `members` com campo de função/escopo — **sem quebrar** `gm`/`tenant_id` (regressão de auth = bloqueante, §5).

### 3.4 Estados reais (herda RF-07/RF-08/RF-09 do PG-017)

- Indicador sem fonte viva → estado explícito **`pendente de fonte — <motivo>`** + data da última coleta válida (ex.: alertas ativos → "pendente de fonte — D6 (Grafana 401) · última coleta válida: 12/12").
- Todo painel exibe `as of <timestamp> · fonte <nome>`; sinalização visual quando staleness > 2× TTL.
- Limites de cobertura visíveis junto ao valor (bots no tráfego, retention 30d, probe ≠ disponibilidade offline-first, VERIFIED × documentário × IMPLEMENTED_NOT_RELEASED).
- **Nunca valor default/zero/inventado.** Zero PII no MI (RF-09).

### 3.5 Camada de projeção (arquitetura a PROVAR no builder)

Opção C do PG-017 §4: fontes canônicas intactas + camada de projeção no site com cache in-memory TTL, **sem banco**. Onde a camada vive (server routes com TTL × client-side direto às fontes) é decidido por **evidência de probe** da fronteira SSG×Node (A8/RF-13) — o builder prova com curl no host real (401/502 = runtime Nitro vivo; 404 = estático) e registra a decisão em ADR curto na PR. TTLs por categoria herdam o contrato (§3 do PG-017: 24h documental GitHub; ao vivo operational; por evento vault).

---

## 4. Requisitos (RF-01..RF-16 — verificáveis)

- **RF-01 — Evolução do admin existente:** o Mission Control vive sob `/admin` (nav do `layouts/admin.vue`); zero app/rota pública/host/domínio paralelo. *Verificação:* rota nova apenas sob `/admin`; diff da nav; ausência de novo host/domínio/serviço no diff.
- **RF-02 — Catálogo fechado:** o MI exibe APENAS indicadores do PG-017 §3; adição de métrica exige bump versionado do contrato (emenda, RF-14). *Verificação:* diff painel×catálogo = vazio.
- **RF-03 — Projeção sem segunda fonte:** nenhuma tabela/coleção/banco de métricas criado; apenas cache in-memory com TTL declarado; papéis §6.1 da matriz preservados (Obsidian=SPEC · GitHub=entrega · Kanban=execução · MCP=projeção). *Verificação:* zero migrations; inspeção do cache.
- **RF-04 — Estados reais:** indicador sem fonte viva exibe `pendente de fonte — <motivo>` + data da última coleta válida; **nunca** zero/default/inventado. *Verificação:* mapeamento indicador→estado (§3.2) conferido na renderização; zero placeholders não declarados.
- **RF-05 — Freshness explícito:** `as of <ts> · fonte <nome>` por painel; sinalização quando staleness > 2× TTL. *Verificação:* inspeção painel a painel.
- **RF-06 — Limites de cobertura visíveis:** cada indicador carrega seu limite herdado (bots, 30d, probe≠offline, etiquetas de evidência). *Verificação:* inspeção junto ao valor.
- **RF-07 — Drilldown autorizado por função/escopo:** matriz §3.3 implementada como evolução aditiva do gate `members` (`gm`/`tenant_id` permanecem); fail-closed (sem função → 403); dado sensível (infra/contratos) só com função autorizada; **denúncia/dados de menores/UGC jamais em qualquer função**. *Verificação:* testes negativos por função (403 cruzado); zero entidade de denúncia/UGC/menores nas queries do MI.
- **RF-08 — Exclusões herdadas:** proibidos no MI: score agregado único da org, rankings individuais, métricas de adoção global pré-M5, DORA (só sob pedido). *Verificação:* auditoria de UI/queries.
- **RF-09 — Zero PII no MI:** catálogo organizacional agregado apenas; telemetria de produto (heartbeat/online/history/rankings/map, geo-visit, Glitchtip, detalhe de tickets) permanece nas páginas existentes **intocada** com seus gates/kill-switches. *Verificação:* diff nessas áreas = vazio; catálogo sem campo desses.
- **RF-10 — Sem regressão mapas/tickets/sync:** bateria de regressão obrigatória (§5) verde no builder ANTES da PR; fluxos, endpoints e contratos inalterados. *Verificação:* suíte de regressão + diff de contrato.
- **RF-11 — Grafana não replicado:** MI exibe KPIs autorizados, não clones de `slo-api`/`uso-real`; zero alerta/dashboard/ferramenta nova; Grafana permanece o painel operacional interno. *Verificação:* diff de configs/rules Grafana = vazio; contagem de rules inalterada.
- **RF-12 — SEC-01 não duplicado:** MI jamais scrapeia `/metrics` direto; séries da api vêm só do Prometheus pós-deploy (estado pendente até A4). *Verificação:* zero consumer direto de `/metrics` no diff.
- **RF-13 — Fronteira SSG×Node provada primeiro:** o builder executa probe ao vivo (`curl` nas `/api/admin/*` no host real) e registra a decisão (server route × client-side) em ADR curto na PR, ANTES de implementar a camada de projeção. *Verificação:* evidência do probe + ADR na PR do builder.
- **RF-14 — Dependência do PG-017:** implementação sempre contra a versão frozen citada; mudança do contrato no freeze → **emenda versionada desta SPEC** (nunca reescrita, nunca alteração do contrato daqui). *Verificação:* emenda registrada quando aplicável.
- **RF-15 — W14 no MI:** quando a subárea Legal & Compliance entrar (PG-020/047, gated neste), segue 03-COMPLIANCE-CONTRACT: cobertura/pendência/fonte desconhecida, zero % fabricado; Trust Center público FORA do escopo. *Verificação:* catálogo sem campo de conformidade inventado.
- **RF-16 — Auditabilidade por painel:** cada painel declara fonte+data; drilldown documentado até o nível que a fonte expõe (nunca além). *Verificação:* inspeção por painel + contrato de drilldown na PR.

---

## 5. Matriz de impacto — sem regressão (gate do backlog)

**O que NÃO muda por este PG** (fluxos existentes, arquivos e contratos — qualquer toque = regressão bloqueante):

| # | Fluxo | Arquivos (path · mtime) | Contratos/endpoints que seguem intocados | Teste de regressão obrigatório no builder |
|---|---|---|---|---|
| F1 | **Mapas** (telemetria de presença) | `app/pages/admin/telemetria.vue` (2026-11-29) · `app/composables/useOnlineDevices.ts` · `useTelemetryHistory.ts` · `AdminTelemetryBrazilMap` | `GET /v1/telemetry/{online,history,rankings,map}`; janela 11 min; 90d; dims; polling 30 s; fail-closed sem token | Unit dos composables + e2e das 3 abas (Agora/Rankings/Mapa) + contrato dos 4 endpoints |
| F2 | **Tickets** | `app/pages/admin/tickets.vue` (2026-11-29) · `app/composables/useTicketsApi.ts` | `/v1/tickets`: `public/intake` (consent_lgpd), `admin/triage{,/{id},/{id}/convert}`, `portal/tickets`, `ai/suggest`, `kb`; 401→`UnauthorizedError` | Unit do adapter + fluxo triagem/convert + 401 |
| F3 | **Sync** | `app/pages/admin/sync.vue` (2026-12-05) · `app/composables/usePianoApi.ts` | `POST /v1/custom/admin/sync` (409 + started_by) · `GET /v1/custom/admin/sync/status`; polling 5 s/teto 30 min; login localStorage `piano_admin_token` | Unit trigger/status + 409 + logout em 401 |
| F4 | Dashboard base | `app/pages/admin/index.vue` · `useDashboardStats.ts` · `useTimeseries.ts` · `server/api/admin/{stats,activity}.get.ts` | `/api/admin/{stats,activity}`; `{api}/v1/geo/{stats,timeseries}`; cards/gráficos/períodos | Unit existentes + mount do dashboard |
| F5 | Infra | `app/pages/admin/infra.vue` · `server/api/admin/infra.get.ts` | `/api/admin/infra` (INFRA_TOKEN, cache 60 s, timeout 10 s, proxy 100.x:3020) | Unit do handler + 502 fallback |
| F6 | **Auth (gate)** | `server/utils/auth.ts` · middleware `auth` · `/api/auth/verify` | `requireAuth` = token Firebase + `members.gm` + `tenant_id`; evolução do MI é **aditiva** (função é camada extra, `gm` permanece) | Testes negativos: sem token 401; sem doc/sem gm 403; Firestore fora 503; E **regressão do gate = bloqueante** |
| F7 | Demais páginas | `comunidade/membros/conteudo/gestao/newsletter/documentacao/login/reset-password` | Zero toque | grep-audit: diff vazio nessas páginas |

**Bateria de regressão obrigatória do builder (gate da PR, antes de review):**
1. Suíte unit existente do site verde (`pnpm exec vitest run --project unit`).
2. Testes novos de contrato das vistas do MI (fonte/estado/as of por painel).
3. E2E mínimo: 3 abas de telemetria + triagem de ticket + status de sync (F1–F3).
4. grep-audit de não-regressão: `useOnlineDevices/useTelemetryHistory/useTicketsApi/usePianoApi` sem alteração de contrato (assinaturas/rotas).
5. `pnpm build` (SSG) verde + lint/format/typecheck no diff.
6. Zero PII/denúncia/UGC nas queries novas do MI (auditoria do diff).

---

## 6. Fora de escopo (explícito)

1. **Implementação de código** (qualquer repo) — builders só pós-freeze consolidado M2 (t_c487c097).
2. **Deploy/staging/prod** — merge/deploy = humano (Ezequias).
3. **Telemetria viva (SEC-01)** — PR #338/A4, lane M1/W12 ([[W12-SEC01-DEPLOY-RUNBOOK]]); não antecipar, não aplicar snippet.
4. **Alterar o contrato PG-017** — se o PG-017 mudar no freeze, esta SPEC ganha **emenda**; o contrato nunca é editado daqui (dependência registrada, RF-14).
5. **Legal & Compliance Center / Rights Center** — PG-020/PG-047, gated neste e no PG-013.
6. **Trust Center público** — só com claims comprovados; decisão futura (W14).
7. **Redesign dos fluxos existentes** (mapas/tickets/sync/dashboard/infra/comunidade…).
8. **Nova ferramenta de monitoramento/alerta/dashboard de SLO** (anti-mandato; RF-11).
9. **Resolver D6 / INC-2026-12-12-001 / PG-003 / PG-010** — lanes próprias (MOC pendências).
10. **Migrar telemetria de produto/geo/tickets para o MI** — proibido nesta versão (RF-09).

---

## 7. Riscos

| # | Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|---|
| R1 | **D6 persiste** → operational health fica "pendente de fonte" por tempo indeterminado | Alta | Médio | RF-04 estados explícitos; rotação é pendência MOC #3 (sem via paralela) |
| R2 | **SEC-01 atrasa** (PR #338 open; A4) → séries da api ausentes | Média | Médio | Contrato declara dependência; MI inicia com categorias documentais |
| R3 | **Fronteira SSG×Node mal provada** → camada de projeção quebrada em prod | Média | Alto | RF-13: probe ao vivo + ADR ANTES de implementar (lição documentada da skill do site) |
| R4 | **Pressão de escopo**: expor mapas/presença/geo no MI (privacidade) | Média | Alto | RF-09 fixa a fronteira; mudança = nova versão + revisão W14 |
| R5 | **RBAC novo + 3 identidades paralelas** → confusão de "qual token autentica o MI" | Média | Médio | §3.3: evolução aditiva sobre o gate Firebase atual; função = camada extra; ADR da fronteira define a identidade por vista |
| R6 | **INC-2026-12-12-001 aberto** → RPO/RTO/backup não-declaráveis | Alta | Alto | RF-04: estado = incidente aberto, nunca verde |
| R7 | **Regressão dos fluxos existentes** no builder (mapas/tickets/sync) | Média | Alto | Bateria §5 obrigatória + grep-audit de contratos; regressão de auth (F6) = bloqueante |
| R8 | **Catálogo PG-017 muda no freeze** → vistas desalinhadas | Média | Baixo | RF-14 emenda versionada |
| R9 | **N chamadas por render** (GitHub anônimo 60 req/h; latência) | Média | Baixo | TTL in-memory por categoria + degradação graciosa (RF-04) |
| R10 | **W14: exposição acidental de denúncia/menores** via drilldown | Baixa | Alto | RF-07: entidades de denúncia/UGC/menores JAMAIS nas queries do MI; detalhe de tickets permanece na página própria com gate atual |

---

## 8. Decisões pedidas ao freeze (checklist — insumo para o gate t_c487c097)

- [ ] **D1 — Local:** aprovar o Mission Control como vista no `/admin` existente (nav do layout), nunca app/host paralelo?
- [ ] **D2 — Vistas:** aprovar as 10 vistas por categoria (conteúdo = PG-017 §3, sem redefinição; estados iniciais §3.2)?
- [ ] **D3 — RBAC:** aprovar a matriz de funções do drilldown (§3.3: owner/ops/dev/legal/auditor) e a evolução **aditiva** do gate `members` (`gm`/`tenant_id` permanecem)?
- [ ] **D4 — W14:** confirmar proibições absolutas (denúncia/menores/UGC jamais; infra e contratos confidenciais só por função; zero % de conformidade fabricado)?
- [ ] **D5 — Fronteira de produto:** confirmar que telemetria de produto (mapas/presença/geo) e detalhe de tickets ficam FORA do MI nesta versão?
- [ ] **D6 — Regressão:** aprovar a bateria de regressão §5 como gate da PR do builder (incl. regressão de auth bloqueante)?
- [ ] **D7 — Estados + probe:** endossar "pendente de fonte" como fallback oficial e o probe SSG×Node como primeiro passo obrigatório do builder (RF-13)?
- [ ] **D8 — Emenda:** confirmar dependência de emenda vs PG-017 (sem reescrita; contrato editável só pela sua própria lane)?

---

## 9. Gates de aceite desta SPEC (verificação mecânica no freeze)

1. Rastreio reverso: 100% das vistas mapeiam a uma categoria do PG-017 §3 (10/10) — RF-02.
2. Zero indicador exibido fora do catálogo PG-017 (auditoria §3.2 × contrato).
3. Baseline §2 com path+data em 100% dos achados (A1–A12).
4. Mapa de impacto §5 cobre mapas/tickets/sync com arquivos+endpoints+testes por fluxo (F1–F3 + bateria).
5. Fora de escopo §6 cobre os itens exigidos pelo card: implementação · deploy · telemetry viva SEC-01 · alterar o contrato PG-017 (+emenda) · demais.
6. Checklist §8 completo (8 decisões).
7. Zero segredo/valor de credencial neste documento (grep-audit padrão do programa — inclui o valor da senha provisória citada em A2, omitido aqui de propósito).

---

## 10. Trilha de auditoria

- **Emissão:** architect, card `t_a14c1c8f`, 12/12/2026. Zero escrita fora do vault; zero código/PR/deploy/staging. Leitura read-only do clone local do site `/media/rafaelejosi/Dados/repos/pianolouvorja/site` (branch/HEAD não conferidos nesta sessão — emissão sem shell; conteúdo confere com M0 §2 #8 e changelog v1.20.0), docs do programa no vault e SPEC-PG017 (handoff do parent t_7cf126fc, completed 12/12).
- **Insumos (lidos na íntegra ou nas seções citadas, 12/12):** [[SPEC-PG017-METRICS-CONTRACT]] (276 linhas, integral) · [[MATRIZ-MATURIDADE]] §6 (+§1–§4 contexto) · [[MOC]] §"M2 — Plano de decomposição" · [[M0-BASELINE]] §1–§2 · [[01-MASTER-DIRECTIVE]] (integral) · [[11-LEGAL-EXCELLENCE/03-COMPLIANCE-CONTRACT]] (integral) · [[05-BACKLOG]] linha 19 · skill `pianolouvorja-site-patterns`.
- **Contato com código (read-only, 12/12):** `app/layouts/admin.vue` · `app/pages/admin/{index,telemetria,tickets,sync,infra}.vue` · `app/composables/{useTicketsApi,usePianoApi,useDashboardStats,useTimeseries,useOnlineDevices,useTelemetryHistory}.ts` · `app/types/dashboard.ts` · `server/api/admin/{stats,infra}.get.ts` + listagem `server/api/admin/` · `server/utils/auth.ts` (grep `requireAuth`/`ADMIN_EMAILS`/`adminAuth` em `server/`).
- **Push do vault:** delegado ao card mpan-dev (commit -S escopado SÓ a este arquivo; pull --rebase; SHA local == ls-remote verificado e comentado neste card).

---

## 11. EMENDA 1 — Condições do Freeze M2 (2026-12-13)

> Incorporada por determinação do **Rafael** na resposta ao pedido humano único do gate `t_c487c097` (13/12/2026 ~14:20; documento-fonte integral: `~/.hermes/composer-pastes/pasted_content_2026-12-13_14-20-34-007_808896.txt`). Veredito: **APPROVED WITH CONDITIONS**. Emenda versionada (v1.0.0 → v1.1.0): não reabre discussão arquitetural; os itens abaixo têm força de requisito e vinculam o builder. Decisões **D1–D8 (§8) APPROVADAS** conforme propostas, com as condições seguintes. O contrato PG-017 (SPEC-mãe) foi congelado v1.1.0 na mesma data — dependência RF-14 satisfeita, sem necessidade de emenda de dependência (nenhuma condição altera a forma do contrato-mãe; EM-2 da PG-017 apenas endurece a bateria da camada de projeção, que o builder do PG-018 herda por consumi-la).

| ID | Condição (determinação do Rafael) | Efeito vinculante |
|---|---|---|
| **EM-1** | Validar autorização **server-side** (não apenas na interface): acesso direto aos endpoints, escalada de privilégios, segregação de funções e revogação de permissões | O RBAC do drilldown (RF-07) é validado NO SERVIDOR. Bateria adversarial obrigatória do builder: (a) chamada direta ao endpoint sem a função exigida ⇒ 403 (mesmo com `gm` válido); (b) **revogação** — função removida ⇒ acesso cai na requisição seguinte (nenhum cache de autorização que sobreviva à revogação); (c) **segregação** — função A não herda escopo exclusivo de função B; (d) **escalada** — combinações de campos/claims/parâmetros não produzem acesso não previsto. Testes negativos citados nominalmente na PR |
| **EM-2** | Preservar funcionalidades administrativas existentes | Reforça §5/F1–F7: regressão de QUALQUER fluxo admin existente é bloqueante (mapas, tickets, sync, dashboard, infra, auth, demais páginas) |
| **EM-3** | A exclusão da telemetria de produto desta versão NÃO autoriza sua remoção | As páginas de telemetria/mapas/presença existentes permanecem intocadas e funcionais (RF-09 fixa a fronteira do MI; esta emenda fixa a PERMANÊNCIA do que ficou fora) — o MI não as substitui nem as deprecia |
| **EM-4** | Validação operacional definitiva condicionada ao SEC-01 implantado e verificado | Estados "pendente de fonte" (RF-04) permanecem para séries da api até A4 + snippet (lane W12); validação viva do MI só após isso; nota do gate mantida: "estados reais validam só pós SEC-01 A4" |

*Aplicada e verificada pelo gate (perfil architect) em 13/12/2026 — frontmatter bumpado para `frozen` v1.1.0 após esta emenda. Push do vault via card mpan-dev (commit -S escopado).*
