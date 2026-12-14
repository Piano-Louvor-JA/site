# ADR — Probe SSG×Node e forma da camada de projeção OI (PG-017, RF-13)

**Status:** aceito (2026-12-13) · **Contexto:** SPEC-PG017 FROZEN v1.1.0 §4 (Opção C) + Emenda 1 §12

## Decisão

A camada de projeção Organization Intelligence é implementada como **server routes Nitro** no site (`/api/admin/oi/*`), não client-side.

## Evidência do probe (executado 13/12/2026, PR-1)

Probe `curl` nas `/api/admin/*` no host real — critério da SPEC-PG018 RF-13 (401/502 = runtime Nitro vivo; 404 = estático):

```
https://pianolouvorja.com.br/api/admin/stats    -> 401
https://pianolouvorja.com.br/api/admin/geo      -> 401
https://pianolouvorja.com.br/api/admin/infra    -> 401
https://stg.pianolouvorja.com.br/api/admin/stats -> 401
https://stg.pianolouvorja.com.br/api/admin/geo   -> 401
https://stg.pianolouvorja.com.br/api/admin/infra -> 401
```

**6/6 respostas 401 (auth fail-closed) em prod E staging** → o hosting (Hostinger) executa handlers Nitro em runtime. Não é o cenário 404/estático.

## Consequências

1. Server routes de projeção rodam server-side em runtime (Opção C da SPEC §4): cache in-memory TTL, zero banco, zero persistência (RF-04).
2. As fontes vivas são alcançáveis a partir do runtime do site (padrão já comprovado pelo `server/api/admin/infra.get.ts`, que alcança a VM Oracle em produção):
   - Context MCP healthz: `https://piano.137.131.142.73.sslip.io/healthz` (verificado vivo 13/12: `{"status":"ok","tools":46}`).
   - GitHub API anônima: `https://api.github.com` (verificado 200 anônimo 13/12; rate limit 60 req/h declarado como limite de cobertura — catálogo §3.1/§5 L5.3).
3. Fontes bloqueadas (Prometheus/Grafana D6, PR #338/A4, vault por evento) projetam estado `pendente de fonte — <motivo>` (RF-07/EM-3) — não são buscadas, não inventam valor.
4. Nenhuma rota de projeção entra no prerender (dinâmicas, como as demais `/api/admin/*`).
