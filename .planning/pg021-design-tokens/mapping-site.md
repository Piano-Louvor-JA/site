# PG-021 — Mapping de tokens do site (RF-02) · catálogo canônico v1.0.0

> SPEC-PG021 **FROZEN v1.1.0** (sha256 `4db2e4ed4ce5dea600f91fde20e3e650eae1e951464d18b9dfa1fc8b56fba81` — cópia em `.planning/pg021-design-tokens/SPEC.md`, conferida contra o vault). Emenda 1 vinculante: **EM-1** (catálogo = referência verificada; site NÃO ganha `--ds-*` — R-08), **EM-7** (zero mudança tipográfica), **EM-8** (aliases legados mapeados, depreciação versionada), **EM-9** (zero redesign; divergências são documentadas, NUNCA corrigidas aqui).
>
> Fontes: `app/assets/css/main.scss` (3 camadas: `--brand-*` fixa · `--site-*` tema dark/light · aliases `--piano-*`) + `app/composables/useTheme.ts` (dark default Ethereal Lumens, light Luminous Clarity, `html[data-theme]`, localStorage `piano-theme`, `prefers-color-scheme`).
>
 Catálogo canônico: `pianolouvorja/web` PR #295 (`packages/shared/tokens/tokens.json` v1.0.0) — cópia verificada em `catalog/tokens.json` (sha256 `2d201a7221a8936218c629024b9d95b5548266516d4598037e71f59317ac4d54`).
>
> **Estado base: staging `9c5806f`** (R-07/D-12: baseline da SPEC era o worktree defasado `logo-email-sig`; contagens refeitas aqui).

Legenda (SPEC-PG017): **VERIFIED** = implementado e verificado por instrumento · **PARTIAL** = existe mas diverge do canônico (divergência documentada, sem correção — EM-9) · **N/A** = não aplicável com motivo.

## 1. Cores — marca (Camada 1, fixa nos dois temas)

| Token canônico | Valor | Var site | main.scss | Estado |
|---|---|---|---|---|
| colors.brand.primary | `#2196f3` | `--brand-blue` | :12 | VERIFIED |
| colors.brand.primarySoft | `#9ecaff` | `--brand-blue-soft` | :15 | VERIFIED |
| colors.brand.secondary | `#78d6d2` | `--brand-teal` | :16 | VERIFIED |
| colors.brand.brandYellow | `#F8C800` | `--brand-yellow` | :17 | VERIFIED |
| colors.brand.siteBlueDeep | `#1976d2` | `--brand-blue-deep` | :13 | VERIFIED |
| colors.brand.siteBlueLight | `#64b5f6` | `--brand-blue-light` | :14 | VERIFIED |
| colors.brand.siteYellowDark | `#e0b800` | `--brand-yellow-dark` | :18 | VERIFIED |
| colors.brand.brandBlueAlt | `#0097D7` | — | — | N/A: var do logo (web/apk); site não expõe (EM-9) |

## 2. Cores — tema dark (default, Ethereal Lumens — `:root`)

| Token canônico | Valor | Var site | main.scss | Estado |
|---|---|---|---|---|
| colors.dark.background | `#131313` | `--site-bg` | :24 | VERIFIED |
| colors.dark.surface | `#131313` | `--site-bg` | :24 | VERIFIED (uma var cobre background+surface) |
| colors.dark.surfaceElevated | `#1E1E1E` | `--site-surface` | :25 | VERIFIED |
| colors.dark.surfaceCard | `#242424` | `--site-card` = `#2a2a2a` | :26 | **PARTIAL** — site usa surfaceContainerHigh como card; SEM mudança (EM-9) |
| colors.dark.surfaceContainer | `#201f1f` | `--site-container` | :27 | VERIFIED |
| colors.dark.surfaceContainerHigh | `#2a2a2a` | `--site-card` | :26 | VERIFIED |
| colors.dark.surfaceVariant | `#353534` | `--site-border` | :28 | VERIFIED |
| colors.dark.onSurface | `#e5e2e1` | `--site-text` | :30 | VERIFIED |
| colors.dark.onSurfaceVariant | `#bfc7d4` | `--site-text-secondary` | :31 | VERIFIED |
| colors.dark.onPrimary | `#003258` | — | — | N/A: sem par texto-sobre-primário; contraste via Lighthouse (EM-3) |
| colors.dark.outline | `rgba(255,255,255,0.05)` | — | — | N/A: papéis de outline do site distintos (EM-9) |
| colors.dark.outlineStrong | `rgba(255,255,255,0.10)` | `--site-outline-hover` = `0.12` | :44 | **PARTIAL** — alpha divergente; SEM mudança (EM-9) |

## 3. Cores — tema light (Luminous Clarity — `html[data-theme='light']`)

| Token canônico | Valor | Var site | main.scss | Estado |
|---|---|---|---|---|
| colors.light.background | `#f8f9ff` | `--site-bg` | :61 | VERIFIED |
| colors.light.surface | `#f8f9ff` | `--site-bg` | :61 | VERIFIED |
| colors.light.surfaceElevated | `#ffffff` | `--site-surface` | :62 | VERIFIED |
| colors.light.surfaceCard | `#ffffff` | `--site-card` | :63 | VERIFIED |
| colors.light.surfaceContainer | `#eeeeef` | `--site-container` | :64 | VERIFIED |
| colors.light.surfaceContainerHigh | `#e8e8ea` | — | — | N/A: sem equivalente no light do site (EM-9) |
| colors.light.surfaceVariant | `#dfe3eb` | `--site-border` | :65 | VERIFIED |
| colors.light.onSurface | `#191c20` | `--site-text` | :67 | VERIFIED |
| colors.light.onSurfaceVariant | `#43474e` | `--site-text-secondary` | :68 | VERIFIED |
| colors.light.onPrimary | `#ffffff` | — | — | N/A: sem par texto-sobre-primário (EM-3 cobre) |
| colors.light.outline / outlineStrong | `rgba(0,0,0,0.06/0.10)` | — | — | N/A: site usa `rgba(25,28,32,*)` em chips/outlines (EM-9) |

## 4. Acento (EM-2 — união documentada; site usa acento FIXO default)

| Token canônico | Valor | Var site | main.scss | Estado |
|---|---|---|---|---|
| accents.orange (default) | `#E0895A` | `--site-accent` | :54 | VERIFIED |
| accents.{azure,sky,teal,emerald,apricot,coral,rose,violet,slate} | … | — | — | N/A: site não tem troca de acento — ativar outros = feature futura (EM-2) |
| site.accentHover | `#c9713f` | `--site-accent-hover` | :55 | VERIFIED |
| site.accentSoft | `rgba(224,137,90,0.12)` | `--site-accent-soft` | :56 | VERIFIED |
| site.accentTextLight | `#b45e2f` | `--site-accent-text` (light) | :74 | VERIFIED — variação AA para TEXTO laranja em fundo claro (`--site-accent` light = `#b45e2f`, :72) |

## 5. Raio (variante simétrica do site — `radiusSite` do catálogo)

| Catálogo (radiusSite) | Valor | Var site | main.scss | Estado |
|---|---|---|---|---|
| radiusSite.8 | `8px` | `--piano-radius-sm` | :170 | VERIFIED |
| radiusSite.12 | `12px` | `--piano-radius-md` | :171 | VERIFIED |
| radiusSite.20 | `20px` | `--piano-radius-lg` | :172 | VERIFIED |
| radiusSite.full | `9999px` | `--piano-radius-full` | :173 | VERIFIED |
| radius (assimétrico `8px 0 8px 0`) | — | — | — | N/A: assimetria de marca é web/app/apk; site usa variante simplificada (catálogo `radiusNote`) |

## 6. Camadas não-cor (estado + motivo)

| Camada | Estado | Motivo |
|---|---|---|
| typography | **VERIFIED (documentada)** | EM-7: Plus Jakarta Sans no body (main.scss:191-197) — paridade de fonte nos 4 repos; escala/weights/line-height DOCUMENTADOS no catálogo (`typography.scale = DOCUMENTADO`); **zero mudança tipográfica** |
| spacing | N/A | site não tem camada tokenizada (px hardcoded por componente); migração gradual junto de feature (RF-11) |
| blur / glass | N/A | feature de web/app; site não usa |
| motion | N/A | site sem perfis tokenizados (transições ad-hoc); perfil `none` é extensão local do app (D-05) |
| zIndex | N/A | site sem camada tokenizada; migração gradual (RF-11) |
| breakpoints | N/A | CSS responsivo próprio (catálogo `breakpointsScope.site`) |

## 7. Extensões locais do site (documentadas, sem equivalente canônico)

- `--piano-error/--piano-success/--piano-success-hover` (:147-149) — feedback, extensão local (padrão `customAccent`, EM-2).
- `--piano-pix/--piano-pix-hover/--piano-pix-glow` (:152-154) — cor oficial da marca Pix, inalterável.
- `--site-header* / --site-chip* / --site-nav-* / --site-outline-* / --site-codename-filter` (:36-45) — superfícies de componente do site, mapeadas na camada de aliases.

## 8. Aliases legados `--piano-*` (EM-8 — camada legada MAPEADA)

- **59 aliases definidos** em `main.scss` (:95-173), apontando para `--brand-*`/`--site-*` (verificação automática: nenhum alias aponta para var inexistente).
- **878 usos** de `var(--piano-*)` em **43 arquivos** de `app/` — contagem real executada no staging `9c5806f` (`node scripts/pg021-tokens-check.mjs`). Baseline da SPEC (~465/26, §2.4) era do worktree defasado (D-12).
- **Política de depreciação versionada (EM-8):**
  1. v1.0.0 (esta PR): aliases documentados como camada legada mapeada; **zero substituição**.
  2. Migração gradual: alias → var canônica de tema (`--site-*`/`--brand-*`) **somente quando o componente for tocado por feature** (RF-11); commit de feature carrega a substituição local — **jamais commit reformat-only** (RF-11/EM-9).
  3. Verificação contínua: job CI `tokens-sync` (este repo) + teste unit `test/unit/pg021-tokens-mapping.test.ts` garantem que a camada de aliases continua resolvendo e o mapping segue sincronizado com o catálogo.
  4. Remoção de aliases: só quando contagem de usos chegar a 0 por migração incremental, com SPEC de depreciação explícita — **nunca big bang**.

## 9. Verificação automatizada (EM-1 — CI diff catálogo ↔ mapping)

- `scripts/pg021-tokens-check.mjs` (node, zero deps): parseia `main.scss` (3 camadas), valida cobertura (todo token canônico de cor mapeado ou N/A com motivo), valida cada linha VERIFIED/PARTIAL contra o valor REAL do SCSS, valida `radiusSite`/seção acento, valida resolução da camada de aliases e o gate Lighthouse (EM-3). **exit 1** se qualquer linha divergir.
- Job CI **`tokens-sync`** (`.github/workflows/pg021-tokens.yml`, bloqueante em PR/push → staging).
- Teste unit `test/unit/pg021-tokens-mapping.test.ts` (9 specs) — mesma lógica, gate local.

## 10. Lighthouse mantido (EM-3 — não substituído)

`lighthouserc.cjs` **intocado** nesta PR: `categories:accessibility` **error minScore 0.9** + audits `color-contrast`/`html-has-lang`/`image-alt`/`link-name`/`tabindex` error; job `a11y-lighthouse` em `ci-main.yml:247` permanece. O axe do web (PR #295) **complementa**, não substitui. Verificação automática no check (`validateLighthouseGate`).

## 11. O que esta PR NÃO faz (RF-12/EM-9/R-08)

- **Zero diff** em `app/assets/css/main.scss`, `app/composables/useTheme.ts`, componentes, contratos/protocolos.
- O site **não ganha** `--ds-*` nem consome artefatos gerados em runtime — o catálogo é referência verificada por CI, não dependência (EM-1/R-08).
- Divergências PARTIAL ficam documentadas para um redesign futuro (SPEC nova).
