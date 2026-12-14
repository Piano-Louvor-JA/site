# PG-021 — Matriz de paridade §4 (RF-09) · células do SITE

> Preenchimento das células do site (frente Nuxt) da matriz §4 da SPEC FROZEN v1.1.0. Legenda: VERIFIED (instrumento) / PARTIAL / N/A (com motivo — EM-6). Regra §7.1: sem evidência = NV, não "parcial". Base: staging `9c5806f`.

## Instrumentos do site (RF-10)

| Instrumento | Evidência | Estado |
|---|---|---|
| Lighthouse CI a11y (accessibility ≥0.9 **error**; color-contrast, html-has-lang, image-alt, link-name, tabindex = error) | `lighthouserc.cjs` (intocado) + job `a11y-lighthouse` em `.github/workflows/ci-main.yml:247`; URLs `/`, `/en`, `/es` | **VERIFIED/ativo** (EM-3 — mantido, não substituído; complementado por axe no web PR #295) |
| Check de sincronização catálogo↔mapping | job `tokens-sync` (`.github/workflows/pg021-tokens.yml`) + `scripts/pg021-tokens-check.mjs` + `test/unit/pg021-tokens-mapping.test.ts` (9 specs) | **VERIFIED** (novo, nesta PR) |

## Células — componentes críticos do site

| Componente | light | dark | RTL | teclado/foco | leitor de tela | contraste AA | Evidência |
|---|---|---|---|---|---|---|---|
| **C1** Shell/nav (TheHeader, footer, nav fixa) | VERIFIED — `html[data-theme='light']` override completo (main.scss:60-87) | VERIFIED — default `:root` Ethereal (main.scss:24-57) | N/A — sem locale RTL no site (6 locales sem ar; EM-6: PG-028/M4) | VERIFIED — Lighthouse `tabindex` error-level nas URLs auditadas | VERIFIED — Lighthouse `link-name`/`html-has-lang`/`valid-lang` error | VERIFIED (dark, auditado) — Lighthouse `color-contrast` error; light: PARTIAL (ver nota) | lighthouserc.cjs + job a11y-lighthouse (CI); main.scss:36-45 |
| **C8** Diálogos/modais (NotifyModal etc.) | VERIFIED — tokens de tema herdados (`--site-overlay` :33/:70) | VERIFIED idem | N/A — idem C1 | PARTIAL — tabindex auditado nas rotas públicas; modais fora das 3 URLs do Lighthouse | PARTIAL — `label` audit error nas 3 URLs; modais não cobertos individualmente | VERIFIED (dark, auditado); light: PARTIAL (nota abaixo) | lighthouserc.cjs (`label` error) |
| **C9** Onboarding/EULA | N/A — o site não tem fluxo de onboarding/EULA (terms/privacy são páginas estáticas); onboarding/EULA é web/app | N/A idem | N/A idem | N/A idem | N/A idem | N/A idem | SPEC §4 C9; `app/pages/terms.vue`/`privacy.vue` |
| **C10** site páginas (home/hero, download, contato/login, admin) | VERIFIED — override light completo + acento AA light `#b45e2f` embutido (main.scss:71-74) | VERIFIED — default dark | N/A — EM-6 (sem locale RTL; tratar em PG-028 se houver ar/he no site) | VERIFIED — Lighthouse `tabindex` error, rotas `/`, `/en`, `/es` | VERIFIED — audits `image-alt`, `link-name`, `html-has-lang` error | VERIFIED (dark, auditado); light: PARTIAL (nota) | lighthouserc.cjs; job CI a11y-lighthouse; mapping-site.md §4 |

## Nota honesta — contraste no light (PARTIAL)

O Lighthouse roda sobre o build servido (tema **dark default**); o tema light não é alternado durante o collect. Estado light:
- O par acento/texto do light tem decisão AA embutida e documentada: `--site-accent-text: #b45e2f` "variação AA para TEXTO laranja em fundo claro" (main.scss:71) — mapeada ao catálogo (`site.accentTextLight`, VERIFIED).
- Não há instrumento automatizado rodando Lighthouse **com o tema light ativo**. Registrar como **PARTIAL** (não VERIFIED) até a extensão do collect (futuro: URL com `?theme=light` ou script que seta `data-theme` antes do collect). Sem evidência = não marcar VERIFIED (§7.1).

## Teclado/foco — estado declarado

`tabindex` audit é error no Lighthouse (VERIFIED nas 3 URLs). `:focus-visible` dedicado por componente não é auditado — PARCIAL global conforme baseline SPEC §2 (células "parcial"). Não houve mudança de comportamento nesta PR (EM-9).

## RF-13 — idioma-alvo por release (insumo PG-028)

| Frente | Idiomas hoje | Idioma-alvo próximo release |
|---|---|---|
| site | pt-BR (default), en, es, fr, ru, uk (6) | manter 6; sem RTL (EM-6) |
