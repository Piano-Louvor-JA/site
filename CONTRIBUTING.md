# Contributing to PIANO LouvorJA

Obrigado por contribuir! Este documento descreve o processo de desenvolvimento.

## Pré-requisitos

- Node.js >= 24.18.0 (ver `.nvmrc`)
- pnpm >= 11.17.0
- Git

## Setup

```bash
git clone https://github.com/Piano-Louvor-JA/site.git
cd site
pnpm install
```

## Compatibilidade das ferramentas TypeScript

O compilador TypeScript 7 fica no alias `@typescript/native` (`tsc`). Como a versão 7.0
não oferece a API JavaScript usada por ESLint e Vue, o alias `typescript` aponta para
`@typescript/typescript6`, conforme a [migração oficial da Microsoft](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6.0). Isso mantém o
compilador 7 instalado e preserva a checagem Vue e as regras de lint; não remova o
alias de compatibilidade enquanto essas ferramentas dependerem dessa API.

## Compatibilidade da mutação com Vitest 5

O patch versionado em `patches/` alinha os nomes usados pelo runner Stryker 10 ao
separador `>` do Vitest 5. Sem ele, testes cobertos não são selecionados e aparecem
como mutantes sobreviventes sem execução ([bug upstream #6210](https://github.com/stryker-mutator/stryker-js/issues/6210)).
O patch é aplicado pelo pnpm na instalação congelada. Preserve o gate completo e
os limiares de `stryker.config.json`; a verificação direcionada usada no diagnóstico
não substitui a execução completa de `pnpm test:mutation` da promoção.

## Scripts disponíveis

| Script               | Descrição                         |
| -------------------- | --------------------------------- |
| `pnpm dev`           | Servidor de desenvolvimento       |
| `pnpm build`         | Build de produção                 |
| `pnpm generate`      | Geração estática (SSG)            |
| `pnpm test`          | Rodar testes unitários            |
| `pnpm test:coverage` | Testes com relatório de cobertura |
| `pnpm test:e2e`      | Testes E2E (Playwright)           |
| `pnpm test:mutation` | Mutation testing (Stryker)        |
| `pnpm typecheck`     | Verificação de tipos TypeScript   |
| `pnpm lint`          | ESLint                            |
| `pnpm format`        | Prettier format                   |

## Fluxo de Git

```
main (produção) ← staging (homologação) ← feature/* ← chore/*
```

1. **Nunca** commite diretamente em `main` ou `staging`
2. Crie uma branch a partir de `staging`: `git checkout -b feat/minha-feature`
3. Abra um PR para `staging`
4. Após merge e testes, `staging` → `main` via PR

## Conventional Commits

Usamos [Conventional Commits](https://conventionalcommits.org) — enforced pelo commitlint.

### Tipos permitidos

| Tipo       | Descrição               | Gera release?         |
| ---------- | ----------------------- | --------------------- |
| `feat`     | Nova funcionalidade     | minor                 |
| `fix`      | Correção de bug         | patch                 |
| `perf`     | Melhoria de performance | patch                 |
| `refactor` | Refatoração             | patch                 |
| `revert`   | Reverter commit         | patch                 |
| `docs`     | Documentação            | patch (escopo README) |
| `test`     | Testes                  | não                   |
| `style`    | Formatação/estilo       | não                   |
| `build`    | Sistema de build        | não                   |
| `ci`       | CI/CD                   | não                   |
| `chore`    | Manutenção              | não                   |

### Formato

```
type(scope): descrição em minúsculas e imperativa

<opcional corpo explicativo>

<opcional rodapé com BREAKING CHANGE ou closes #123>
```

### Exemplos

```
feat(i18n): adiciona seletor de idioma mobile
fix(seo): corrige meta tags para OpenGraph
docs(readme): atualiza instruções de deploy
test(composables): cobre branch null em useLocaleMessages
chore(deps): atualiza nuxt para 4.5.1
```

### Commits que pulam CI

Adicione `[skip ci]` no corpo do commit:

```
chore(release): v1.2.3 [skip ci]
```

## Qualidade

Mantemos estes padrões:

- **Coverage: 100%** — statements, branches, functions, lines
- **Mutation score: 100%** — Stryker
- **Lint: 0 erros** — warnings apenas para `no-explicit-any`
- **Typecheck: 0 erros**

## Releases

Releases são **automáticas** via [semantic-release](https://semantic-release.gitbook.io):

1. Commits em `staging` geram pré-releases (`vX.Y.Z-beta.N`)
2. Commits em `main` geram releases estáveis (`vX.Y.Z`)
3. CHANGELOG.md é atualizado automaticamente
4. GitHub Release é criado com notas

Não crie tags manualmente.

## Estrutura do projeto

```
app/
  components/    Componentes Vue
  composables/   Composables (lógica reutilizável)
  data/          Dados estáticos (site config, links)
  pages/         Páginas (file-based routing do Nuxt)
assets/
  css/           Estilos globais (SCSS)
  i18n/          Arquivos de tradução JSON
test/
  unit/          Testes unitários (Vitest)
  e2e/           Testes E2E (Playwright)
```

## Reportar bugs

Abra uma [issue](https://github.com/Piano-Louvor-JA/site/issues) com:

- Descrição do problema
- Passos para reproduzir
- Comportamento esperado vs atual
- Screenshots (se aplicável)

## Promoção patch v1.20.1

Esta promoção foi escolhida como patch. As regras de release em `.releaserc.json`
identificam pelos hashes completos os sete commits de funcionalidade desta entrega
para classificá-los como patch. A regra padrão do semantic-release continua
classificando funcionalidades futuras como minor e mudanças incompatíveis como
major. Não reutilize os hashes nem altere tags existentes para preparar outra
versão. O publicador automático atualiza versão, changelog e tag após o merge em
main; alterar o manifest isoladamente não determina a versão publicada.
