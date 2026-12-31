# Changelog

All notable changes to this project are documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [1.21.2](https://github.com/Piano-Louvor-JA/site/compare/v1.21.1...v1.21.2) (2026-12-31)

### Bug Fixes

- **download:** exibir a versão atual do app quando a API do GitHub falha ([6628269](https://github.com/Piano-Louvor-JA/site/commit/6628269eccd1386314a27db737d75cd49f457a80))

### Miscellaneous Chores

- sync main v1.21.1 into staging ([031c428](https://github.com/Piano-Louvor-JA/site/commit/031c4286e0b3cbca0c7905f7c840f2aefb7b1f69))

## [1.21.1](https://github.com/Piano-Louvor-JA/site/compare/v1.21.0...v1.21.1) (2026-12-31)

### Bug Fixes

- **deps:** corrige alertas graves de ws, tar e js-yaml ([2d41a24](https://github.com/Piano-Louvor-JA/site/commit/2d41a24936801f03a8df193480450aeaadcf8e6d))

### Documentation

- descreve a suíte essencial e o CI atual ([33de325](https://github.com/Piano-Louvor-JA/site/commit/33de325bfa7b1ddea92eecb560f971f4955536fc))

### Tests

- mantém só a suíte essencial ([e8e891a](https://github.com/Piano-Louvor-JA/site/commit/e8e891a41ec7120cb36b604610fb86738df79356))

### Continuous Integration

- roda testes em staging e tira mutação das PRs ([9d8afb8](https://github.com/Piano-Louvor-JA/site/commit/9d8afb832480b17f14482587cc0515ddcc6df8f5))

### Miscellaneous Chores

- sync main v1.21.0 into staging ([b1fc544](https://github.com/Piano-Louvor-JA/site/commit/b1fc544ecaa02badfdb4e5b7f57e4fe4c8f47eac))

## [1.21.0](https://github.com/Piano-Louvor-JA/site/compare/v1.20.1...v1.21.0) (2026-12-29)

### Features

- add Slides layout to editor guide (15 idiomas) ([4cc6690](https://github.com/Piano-Louvor-JA/site/commit/4cc6690e6eeb4e897abc48cb184a3c950d5665fe))
- **admin:** /admin/correcoes fila e decisao do concilio ([947021f](https://github.com/Piano-Louvor-JA/site/commit/947021f1a2bfb7264fe7d4f49e33a58ac38a2cdb))
- **docs:** guia do editor traduzido nos 15 idiomas + testes de paridade ([5c0a55d](https://github.com/Piano-Louvor-JA/site/commit/5c0a55db860a63d4c9458313a84a1f80a093abac))
- **site:** /admin/conteudo ativar-desativar com motivo, lote e auditoria csv ([98a9d0a](https://github.com/Piano-Louvor-JA/site/commit/98a9d0a5bf9a3663a2317378c6d5167c89d4a9be))
- **site:** /minha-area/gm painel do gm + guard community-role ([dad0dfc](https://github.com/Piano-Louvor-JA/site/commit/dad0dfcaeb9130594f7f9d4a02e261becbd6e292))
- **site:** erros amigaveis em producao, erro cru em dev e na telemetria ([b41895c](https://github.com/Piano-Louvor-JA/site/commit/b41895c9bb7d7180462acc00982b218dfd07647c))
- **site:** governanca, banner de strike e api de governanca (contrato a4/a5) ([bcb02e7](https://github.com/Piano-Louvor-JA/site/commit/bcb02e75d8acea41eed5b716f5a30eee35ce8a1a))
- **site:** guia do Editor de Letras (/docs/lyrics-editor) pt-BR+en ([5a78dc6](https://github.com/Piano-Louvor-JA/site/commit/5a78dc6df85eb4c61a6f96e506afeb1320c499c7))
- **site:** minha-area com entrada do painel do gm, governanca e banner de strike ([083fcd4](https://github.com/Piano-Louvor-JA/site/commit/083fcd4db549403cf9bc68de16ab8e8295fe0615))
- **site:** reportdialog (categorias, motivo, tratamento de 403/429) ([540e3f1](https://github.com/Piano-Louvor-JA/site/commit/540e3f18066cd5d47fff9f9a292108551dae649d))
- **site:** useCommunityRoles e useModerationApi ([0e51925](https://github.com/Piano-Louvor-JA/site/commit/0e5192516772bac0bb30f452b4933e9576eb5414))

### Bug Fixes

- **admin:** causa de falha explicita no login e nas listas de conteudo (G19 RF-04) ([cd136a2](https://github.com/Piano-Louvor-JA/site/commit/cd136a24d24eaec7143acfc7533677ecb74db2ea))
- **auth:** registra listener do firebase sem depender de componente montado ([fe6fdab](https://github.com/Piano-Louvor-JA/site/commit/fe6fdab500862c6c1915d0ff9b91f43e797ce738))
- **correcoes:** acesso do gm nomeado pela governanca via community_roles ([9d2387b](https://github.com/Piano-Louvor-JA/site/commit/9d2387bce8c34b743caf004c2b8566b3d7baab49))
- **correcoes:** gate do gm sonda GET /edits (isConcilioMember); /auth/me nao aceita id token firebase ([95d9a3d](https://github.com/Piano-Louvor-JA/site/commit/95d9a3d0c60ce7a0130e990c69a58523b1c541c9))
- **correcoes:** guard community-role espera sessao firebase antes de ler papeis ([77be0d8](https://github.com/Piano-Louvor-JA/site/commit/77be0d8fc4a4bf567e91cb27e3a3f2b190c1c1a7))
- **deps:** domutils 4.1.2 fecha dois advisories high do pnpm audit ([adabc5c](https://github.com/Piano-Louvor-JA/site/commit/adabc5c2b344473696a968e598e48522a80d4ba4))
- **deps:** pin node-forge to patched 1.6.0 ([461b877](https://github.com/Piano-Louvor-JA/site/commit/461b8775cc9feecc3ea70ed614412f09b95c6217))
- **deps:** pin node-forge to patched 1.6.0 ([6a19c88](https://github.com/Piano-Louvor-JA/site/commit/6a19c887be306c9b945d84c1fba8a6daf4e2173a))
- **deps:** pin node-forge to patched 1.6.0 ([1cbc985](https://github.com/Piano-Louvor-JA/site/commit/1cbc9852474ec59d47034867f6521a097651f290))
- **deps:** pin node-forge to patched 1.6.0 ([703b1a1](https://github.com/Piano-Louvor-JA/site/commit/703b1a13194b020e25ee688611b512eea0794806))
- **docs:** corrige rotulos e atalhos do guia do editor contra o codigo do app (pt-BR, en) ([7a52341](https://github.com/Piano-Louvor-JA/site/commit/7a523414680ed5298dde164f1ce4c904f129f294))
- **docs:** corrige textos em espanhol e árabe no guia do editor ([aac02b9](https://github.com/Piano-Louvor-JA/site/commit/aac02b91d1a057a51ac41b06dab630acd0801b2f))
- **docs:** guia do editor cobre o layout Slides com o rótulo do app ([0aed9b9](https://github.com/Piano-Louvor-JA/site/commit/0aed9b9154a67a73be159e5e5f5c2d02e4655aa9))
- **docs:** imagens de guia respeitam a viewport mobile ([a4bea3d](https://github.com/Piano-Louvor-JA/site/commit/a4bea3dbf1ca102035e15bb48fce4c478e492011))
- **docs:** recaptura das 7 telas do guia do editor (build 3afa58f1, [#698](https://github.com/Piano-Louvor-JA/site/issues/698) + tour) ([18f5320](https://github.com/Piano-Louvor-JA/site/commit/18f53209a4ca72661cafe670230d3a32cae2f622))
- **docs:** remove separador solto antes da nota dev no guia do editor ([23c4bdb](https://github.com/Piano-Louvor-JA/site/commit/23c4bdb9c5b30c42d9c2f08ef5b4ec652eeea12c))
- **docs:** strip dev note in production build ([1d3143c](https://github.com/Piano-Louvor-JA/site/commit/1d3143cad7dee7951f0b364c129400dbda080796)), references [#248](https://github.com/Piano-Louvor-JA/site/issues/248)
- **docs:** tabela do guia rola dentro do bloco no celular ([ec5e942](https://github.com/Piano-Louvor-JA/site/commit/ec5e94259a0cb09718a3ca8a3a05a95b4062d79a))
- **header:** esconder nome do idioma no celular para o menu caber na tela ([7a434f4](https://github.com/Piano-Louvor-JA/site/commit/7a434f44a5b32bdeeb2cf3091bd3b8d14678a3bc))
- **i18n:** chave editorGuide nos 13 locales (fallback en; traducao em t_25abc3b5) ([dcc0b37](https://github.com/Piano-Louvor-JA/site/commit/dcc0b377e336588adca9389626cc6397f8653406))
- **member:** minha-area e perfil no design system de tokens (G20 RF-05) ([7555a69](https://github.com/Piano-Louvor-JA/site/commit/7555a695ad7f1aa1610eba87ab74e820fa8b04cc))
- **security:** csp connect-src permite gviz da sheet de testers (G18) ([5b4bdd6](https://github.com/Piano-Louvor-JA/site/commit/5b4bdd66d347d36c96128d7bc5389b35ed857a1f))
- **site:** add min-height placeholder for comunidade roster loading (BD-B14) ([a785196](https://github.com/Piano-Louvor-JA/site/commit/a78519671a260fbc4d8e3fc4b8c1ca83375e299d))
- **site:** cache de papeis invalida na troca de conta (achado na prova no navegador) ([3acc662](https://github.com/Piano-Louvor-JA/site/commit/3acc6623c8dae13a4b77b130ca8dd835d6e44684))
- **site:** community_roles e moderacao usam tenant piano (achado na prova no navegador) ([705e85d](https://github.com/Piano-Louvor-JA/site/commit/705e85d672fb7d2bf9015b7061e08f1769ff3f65))
- **site:** entrada de moderacao em minha-area independe do perfil (members/me) ([b59102f](https://github.com/Piano-Louvor-JA/site/commit/b59102fb3e74150eb79fcf47b3f8c2bc7a49994f))
- **site:** gm.vue handler de fechar caso valido apos prettier ([b069943](https://github.com/Piano-Louvor-JA/site/commit/b069943e5b0b3d2bd89d62f985f2dd434784d621))
- **site:** governanca no contrato real da API; parecer/preview do GM (D3 D8 D9) ([1dd7630](https://github.com/Piano-Louvor-JA/site/commit/1dd7630663527ce5eafa8b4314db3c7d5f60b86c))
- **site:** renomeia exports duplicados e middleware community-role para o typecheck ([f9f6f52](https://github.com/Piano-Louvor-JA/site/commit/f9f6f5267bd82150fed8404993427dc9c1f0c239))
- **site:** telas e composables deixam de vazar [GET] url: 500 ao usuario ([a507fe3](https://github.com/Piano-Louvor-JA/site/commit/a507fe3e1fc6aff6ccc922aa2eddd86c08235bd4))
- **site:** versiona imagens do guia do Editor + chaves i18n editorGuide ([f6caa87](https://github.com/Piano-Louvor-JA/site/commit/f6caa876d6916aea4dee4e7110c9905177823e48))
- **testers:** erro de carregamento distinguivel de vazio (G19) ([3c5b982](https://github.com/Piano-Louvor-JA/site/commit/3c5b982e0a0434b293a2c9dc28f18f5012bf146f))

### Tests

- **admin:** red diff por estrofe e pagina correcoes ([cbdb5d0](https://github.com/Piano-Louvor-JA/site/commit/cbdb5d0a70dd6d964b68b75fb1ec201c5fb0667d))
- **admin:** red proxy correcoes ([a7e70fa](https://github.com/Piano-Louvor-JA/site/commit/a7e70fa5b12cb2c868bc7aa34767d46d0ad53d24))
- **cls:** add empiric Playwright test REG-EVIDENCE-CLS-001 (CLS 0.0004 <= 0.02) ([805b744](https://github.com/Piano-Louvor-JA/site/commit/805b744594cf10b20618cd7583d8e39bc2553531))
- complete moderation and governance promotion coverage ([7f896b8](https://github.com/Piano-Louvor-JA/site/commit/7f896b85ea1c5b0dd588973dd149b1f1233abb3a))
- follow renamed member area page in token contract ([230ec45](https://github.com/Piano-Louvor-JA/site/commit/230ec4593c519b4efef307656d7e911e531c215b))
- **security:** csp deve permitir gviz docs.google.com (RED G18) ([2e2e0f1](https://github.com/Piano-Louvor-JA/site/commit/2e2e0f11cb9554891fc41d68e08adc190ae8c685))
- **site:** red banner de strike e governanca ([ae7e40f](https://github.com/Piano-Louvor-JA/site/commit/ae7e40f5429d69bd2dae2d57e7b5adfa5fb56252))
- **site:** red painel de moderacao do conteudo + i18n moderation ([8c1045e](https://github.com/Piano-Louvor-JA/site/commit/8c1045e171ff6f1ade9bedae394a9bebe0cc4fae))
- **site:** red painel do gm + guard de papel; move minha-area para index ([2fdd40b](https://github.com/Piano-Louvor-JA/site/commit/2fdd40b6dcc842417200d15fba82795b06bb0a45))
- **site:** red papeis e cliente de moderacao (f5) ([c9e0a26](https://github.com/Piano-Louvor-JA/site/commit/c9e0a2659ad39cc55eda50908617f4394ad0fc1f))
- **testers:** fetch falho expoe erro distinguivel (RED G19) ([d08cd3a](https://github.com/Piano-Louvor-JA/site/commit/d08cd3a5dcf7627c186c6ae6611597039fa07f47))
- **tokens:** contrato de tokens usados x definidos + tokens faltantes (G20) ([8131bb7](https://github.com/Piano-Louvor-JA/site/commit/8131bb7c185ce18c78e1db9ebff386958ab47351))

### Styles

- **site:** prettier nos testes novos ([af91d0f](https://github.com/Piano-Louvor-JA/site/commit/af91d0ff52bcc82e014bc394e2cb7ff8be6941fd))

### Miscellaneous Chores

- **deps:** bump actions/setup-node from 6 to 7 ([a67771e](https://github.com/Piano-Louvor-JA/site/commit/a67771e5fed5725b2ecb597370fbc7e802d8ea24))
- **deps:** bump SonarSource/sonarqube-scan-action from 8.5.1 to 9.0.0 ([908df4a](https://github.com/Piano-Louvor-JA/site/commit/908df4a37eed1fd991096b3ac64fa4b185f93072))
- **deps:** bump the npm-dependencies group across 1 directory with 34 updates ([267c139](https://github.com/Piano-Louvor-JA/site/commit/267c1391278ffa4d73f4279740797e8ed257a89b))
- sync main v1.20.1 into staging ([49534e8](https://github.com/Piano-Louvor-JA/site/commit/49534e82821289021a262a66f69edcce4a8866d1))

## [1.20.1](https://github.com/Piano-Louvor-JA/site/compare/v1.20.0...v1.20.1) (2026-12-14)

### Features

- **admin:** add pg-017 oi metrics projection layer (option c, ttl in-memory) ([b7040eb](https://github.com/Piano-Louvor-JA/site/commit/b7040eb19fa4143bf002e43e9dcff6c52387ed67))
- **admin:** página /admin/instituicoes + useInstitutionsApi + testes unit (PG-019 §10) ([1535e17](https://github.com/Piano-Louvor-JA/site/commit/1535e17b54b90e7ba71896f2f4b5001079a6a8d6))
- **admin:** pg-018 mission control views + rbac server-side (em-1) ([10bff6c](https://github.com/Piano-Louvor-JA/site/commit/10bff6c0805b0187eed78eaafeb236eff8cda472))
- **i18n:** internacionalizar /perfil e /minha-area nos 15 locales ([c652935](https://github.com/Piano-Louvor-JA/site/commit/c6529352ab5220846897cd40f4330049d40e9dda))
- **i18n:** seletor de idioma transliterado conforme o locale ativo ([5844ae3](https://github.com/Piano-Louvor-JA/site/commit/5844ae3e008eb8275e55e5f5d318ce3a0caffc84))
- **login:** identidade visual + i18n completo da Área de Membro ([d1bc34e](https://github.com/Piano-Louvor-JA/site/commit/d1bc34eaa4e532988cb6b3f110d24cb8b5562493))
- **tokens:** pg021 catalog-mapping for site tokens with ci sync check ([3dc3b3c](https://github.com/Piano-Louvor-JA/site/commit/3dc3b3cff718ae1536aac335a98ddedcb77e3105)), references [#295](https://github.com/Piano-Louvor-JA/site/issues/295)

### Bug Fixes

- **admin:** restringir projeção às categorias autorizadas ([a5095f8](https://github.com/Piano-Louvor-JA/site/commit/a5095f851bc57e9c508fe1bd0deff752ff5d1a9c))
- **institutions:** completar contratos autenticados para produção ([20587f9](https://github.com/Piano-Louvor-JA/site/commit/20587f97dfb8e4f9a09c48aeaeb91aa0d9e33f43))
- **institutions:** preservar macro de props na instrumentação ([412a98c](https://github.com/Piano-Louvor-JA/site/commit/412a98cab00d56892e7218a025b4baa13c17084e))
- **pg017:** blockers B1-B3 + RF-01 da review t_d0ae7266 (PR [#234](https://github.com/Piano-Louvor-JA/site/issues/234)) ([efa07f4](https://github.com/Piano-Louvor-JA/site/commit/efa07f44a40acd4f32ac5a309aaec0a80fba7b89))
- **security:** coop allow-popups + ga4 domain na csp ([ba49f59](https://github.com/Piano-Louvor-JA/site/commit/ba49f597a6daf643c858c10137bb377521bbf546)), references [#231](https://github.com/Piano-Louvor-JA/site/issues/231)
- **security:** headers HSTS/XFO/nosniff/Referrer-Policy/COOP/CORP/CSP via .htaccess ([4929357](https://github.com/Piano-Louvor-JA/site/commit/49293574d92c3d731b5d9611c4b738b976a7addd))
- **security:** headers também na camada Nitro (routeRules /**) + VLibras na CSP ([d528cad](https://github.com/Piano-Louvor-JA/site/commit/d528cad3410ca2a7ebd6a8cc7d2f41769378be5c))
- **tokens:** exclude .planning from prettier (SPEC byte-identical ao vault) ([f71e80d](https://github.com/Piano-Louvor-JA/site/commit/f71e80d08933a791fb96c464c172b8a8a2edcb28))

### Documentation

- **adr:** pg-017 probe ssg x node — nitro runtime vivo na hostinger (adr-001) ([2b3d5ad](https://github.com/Piano-Louvor-JA/site/commit/2b3d5ade09ed876f2c1be05c6a80187a2528572b))

### Miscellaneous Chores

- **deps:** bump the npm-dependencies group with 12 updates ([cc2e33a](https://github.com/Piano-Louvor-JA/site/commit/cc2e33a098b951d85bedf2cfd83398bf6e291894))
- **release:** preparar patch v1.20.1 ([9c160f8](https://github.com/Piano-Louvor-JA/site/commit/9c160f8fe770fe395bfcb984a07bd6a1e9619913))
- sync main v1.20.0 into staging ([bd6ed50](https://github.com/Piano-Louvor-JA/site/commit/bd6ed50a73274fcb2b39ea997bef3eaccb63e2f4))

## [1.20.0](https://github.com/Piano-Louvor-JA/site/compare/v1.19.1...v1.20.0) (2026-12-10)

### Features

- **admin:** editor com visao renderizada default e auto-select por query ([a14ac07](https://github.com/Piano-Louvor-JA/site/commit/a14ac07cd38e423fe110f88dd501e1acfd021af7))
- **admin:** middleware e login preservam destino via redirect sanitizado ([da10b59](https://github.com/Piano-Louvor-JA/site/commit/da10b599ea44dbaa5c253dc5f53a9d7dd8781389))
- **docs:** footer publico edita via admin com login preservando destino ([07d987a](https://github.com/Piano-Louvor-JA/site/commit/07d987a384fabb845277de82f474bba2ca07fdef))

### Bug Fixes

- **docs:** aceitar slug aninhado install e sanitizar branch ([6c3109e](https://github.com/Piano-Louvor-JA/site/commit/6c3109e398ada8ef00cff7a763c6424b92fceb9b))
- **docs:** decode utf-8 nas leituras getContent do github ([4538428](https://github.com/Piano-Louvor-JA/site/commit/453842849283b1b2159ee8f3b2b0c5b4845b1b81))
- **telemetry:** highlight online map markers ([1a62bbc](https://github.com/Piano-Louvor-JA/site/commit/1a62bbc017c3cbf9672c89b2254bb7315f7885e7))

### Continuous Integration

- trigger staging validation after sync v1.19.1 ([f729708](https://github.com/Piano-Louvor-JA/site/commit/f729708629587bedd11d5b00bc00908b1f630920))

## [1.19.1](https://github.com/Piano-Louvor-JA/site/compare/v1.19.0...v1.19.1) (2026-12-08)

### Bug Fixes

- **admin:** resolve GM auth via email/hash lookup and stop home bounce ([80c8fa8](https://github.com/Piano-Louvor-JA/site/commit/80c8fa82036d230a39d4c2e0888a9bce672f1e96))

## [1.19.0](https://github.com/Piano-Louvor-JA/site/compare/v1.18.0...v1.19.0) (2026-12-08)

### Features

- **admin:** nomes legíveis e legenda de UF na telemetria ([08a302e](https://github.com/Piano-Louvor-JA/site/commit/08a302ea10a2391b06c8bc75b0154f9fcdff7715))
- **admin:** review post upserts firestore members (SPEC piano-admin-comunidade-aprovacao v1.0.0) ([a203d0f](https://github.com/Piano-Louvor-JA/site/commit/a203d0f4807be150138c5cf05a67ae24c0b4b86a))
- **admin:** tela de sync manual do catálogo (/admin/sync) — t_542521b1 ([7cea250](https://github.com/Piano-Louvor-JA/site/commit/7cea250c9d2f0170cd646e1adb10a9adfe9a39f5))
- **api:** expõe /api/media-pack para o desktop baixar mídias ([87d58ef](https://github.com/Piano-Louvor-JA/site/commit/87d58eff02ec9b385c10f41aa6d4331da064ce5d))
- **download:** seção 'Outras formas de instalar' (SPEC-download-alternativos-v1.1.0) ([0c9b36f](https://github.com/Piano-Louvor-JA/site/commit/0c9b36f3b3ba780eea1ba07bbf478df909c746da))
- **member-area:** login, perfil e home por papel (SPEC piano-site-area-membro v1.0.0) ([0d1aa21](https://github.com/Piano-Louvor-JA/site/commit/0d1aa21b999f1a29e2ebea4ddbdc157b63613a97)), references [api#320](https://github.com/api/issues/320)
- **platforms:** carrossel 6 plataformas com prints reais + GSAP snap (Fase 3) ([c7b33ac](https://github.com/Piano-Louvor-JA/site/commit/c7b33ac077d790de23983d9abe696b071c5e0639))
- **tickets:** detalhe de triagem com diagnóstico colapsável + link no admin (SPEC-B1.2) ([c677c1b](https://github.com/Piano-Louvor-JA/site/commit/c677c1ba1bccf6afc7385717c42bea8414dd5d1c))

### Bug Fixes

- **admin:** fall back when infra URL is empty ([71820a0](https://github.com/Piano-Louvor-JA/site/commit/71820a04e3c60564eb99953358049757fa76b83b))
- **admin:** infra via endpoint público + documentacao com Bearer token ([a9b2a04](https://github.com/Piano-Louvor-JA/site/commit/a9b2a04ad61323754de29372bbe086bdabc20e60))
- **admin:** rankings de telemetria ordenam por online por padrão ([110b4a8](https://github.com/Piano-Louvor-JA/site/commit/110b4a814ec56395dc90499ec57c366cd93d6d7b))
- **auth:** require firestore gm for administrative access ([ab69571](https://github.com/Piano-Louvor-JA/site/commit/ab69571a1baa216fb49b58d7372f1cdabfb964db))
- **carousel:** preserve reduced-motion navigation and cleanup during imports ([b9f5d1c](https://github.com/Piano-Louvor-JA/site/commit/b9f5d1c46bcf102fd228abb96cef6f009c5eeb07))
- **carousel:** register ScrollTrigger before creating animation ([7c8413c](https://github.com/Piano-Louvor-JA/site/commit/7c8413c7421d3e227129bd74b352abbd1c51a265))
- **ci:** instala gitleaks no workflow Release para o commit do semantic-release ([b13b18c](https://github.com/Piano-Louvor-JA/site/commit/b13b18c57bb4116f7c8c0a7d58fd256a9ffe22f3))
- **deps:** override tar ^8.0.5 (GHSA-25mm-r35j-6hgm, GHSA-ph3c-p786-j4rp) ([8216217](https://github.com/Piano-Louvor-JA/site/commit/821621703839a92faa39fc007026709907eb2b47)), references [#208](https://github.com/Piano-Louvor-JA/site/issues/208)
- **deps:** overrides p/ advisories high tar, cross-spawn, vue-i18n ([601b2eb](https://github.com/Piano-Louvor-JA/site/commit/601b2ebbb2abaef39d9f15f87d70986eb12740a3))
- **deps:** patch current i18n and cross-spawn advisories ([1f22d91](https://github.com/Piano-Louvor-JA/site/commit/1f22d917a3b573fe8b82aeaa567d6fe7a12a8ac8))
- **deps:** patch vulnerable transitive ws versions ([d760b22](https://github.com/Piano-Louvor-JA/site/commit/d760b220184c1cb8d72a02721c29760164806802))
- **deps:** patch websocket-driver memory exhaustion ([e820acc](https://github.com/Piano-Louvor-JA/site/commit/e820acc62f8b7c272313c563aea1249159df92c9))
- **member-area:** terminate session when signing out ([852a952](https://github.com/Piano-Louvor-JA/site/commit/852a952042845b80a17edcfc6ed4e3e1a4994971))
- **member-avatar:** resolve media URLs and authenticate private previews ([af512fa](https://github.com/Piano-Louvor-JA/site/commit/af512fae195e8f35e47c5edd1cdcd00a3b82aa4a))
- **member-profile:** show errors after profile loads ([7e98b68](https://github.com/Piano-Louvor-JA/site/commit/7e98b6805d7433d8519f9bbc9750f33f58e61f20))
- **roster:** avatar fallback neutro em gênero ([1fdcfd9](https://github.com/Piano-Louvor-JA/site/commit/1fdcfd93fb97069291a1412570b8582e17906b09))
- **security:** pin cross-spawn 7.1.0 for GHSA-ghv9-86vm-4v8m ([130158f](https://github.com/Piano-Louvor-JA/site/commit/130158fadc4422e8a381b1242e7c50568ba82833))
- **security:** use portable gitleaks hook and preserve lint failures ([8aaf424](https://github.com/Piano-Louvor-JA/site/commit/8aaf42467e344e059456cf4e012d37289f89e813))
- **test:** header AC12 falha sem header e cobre rotas membro ([f828915](https://github.com/Piano-Louvor-JA/site/commit/f828915e7bb0f492888531a52bb4c574467bf0ba))
- **test:** mock de módulo useMemberApi (import explícito nas páginas) + prettier ([f7e925c](https://github.com/Piano-Louvor-JA/site/commit/f7e925ca6fbf02142bd888b2bc887b3cf13eca0e))
- **theme:** contraste AA no light e elevacao de camadas no dark (audit 30/09) ([2e12958](https://github.com/Piano-Louvor-JA/site/commit/2e129581bd73e3dd4a4d9dc29f9bf8d7f2a953c4)), references [#b45e2f](https://github.com/Piano-Louvor-JA/site/issues/b45e2f) [#a0522a](https://github.com/Piano-Louvor-JA/site/issues/a0522a) [#F8F9FF](https://github.com/Piano-Louvor-JA/site/issues/F8F9FF) [#2a2a2a](https://github.com/Piano-Louvor-JA/site/issues/2a2a2a) [#64748b](https://github.com/Piano-Louvor-JA/site/issues/64748b)

### Tests

- restore production coverage and six-platform carousel checks ([e7ca20e](https://github.com/Piano-Louvor-JA/site/commit/e7ca20e57a8a91e5bec0042df719375910e2fc32))
- strengthen platform, member API and map interaction contracts ([3d3250a](https://github.com/Piano-Louvor-JA/site/commit/3d3250a0f0b997f4734df3f7039a6dda22de54f9))

### Styles

- **admin/sync:** design system dark — t_542521b1 ([ed9eab0](https://github.com/Piano-Louvor-JA/site/commit/ed9eab05b01e5ba73e1fbc7d1ac36af2f7c3e194))
- prettier format ([a2ef877](https://github.com/Piano-Louvor-JA/site/commit/a2ef8779dacd787c27c6193311213e697ff82b05))
- prettier format tickets admin ([107b3f4](https://github.com/Piano-Louvor-JA/site/commit/107b3f4614bd17a40de3d074e95e2c3e2fc7af6c))
- prettier nos arquivos do fix ([466d433](https://github.com/Piano-Louvor-JA/site/commit/466d43320f1eae173a7896a687a8149119fe3049))
- **tickets-admin:** aplica design system do admin (cards dark, badges coloridas, form de triage) — CSS antes inexistente ([3859a19](https://github.com/Piano-Louvor-JA/site/commit/3859a19f1a054488e9aad732487c1d915dab4830))
- **tickets:** estiliza detalhe/diagnóstico e cobre getTriageDetail 100% ([894ed73](https://github.com/Piano-Louvor-JA/site/commit/894ed734b3f2aefd7f2847a21a24710caeb7ab28))

### Miscellaneous Chores

- **audit:** ignora advisories high do node-tar via node-pre-gyp (dev/build) ([13e01c8](https://github.com/Piano-Louvor-JA/site/commit/13e01c8524d163501c1d94cd9f6f9fcf268764a3))
- **deps:** bump the npm-dependencies group across 1 directory with 28 updates ([5d70494](https://github.com/Piano-Louvor-JA/site/commit/5d70494d64441918a8fddb6480fd23ef28a6657f))
- **lint:** ignorar .worktrees no eslint e prettier (worktrees locais de agentes) ([217911d](https://github.com/Piano-Louvor-JA/site/commit/217911df861da7b72a0e8d8e6232236c7613ce80))
- merge staging into feat/admin-sync-manual ([5b3238a](https://github.com/Piano-Louvor-JA/site/commit/5b3238afa3b236de76f73cabd98e6e461afa36e3))
- merge staging into feat/admin-tickets-page ([f1af1e8](https://github.com/Piano-Louvor-JA/site/commit/f1af1e801b5c818b3436ed2ed19dd98e374354c7))
- retrigger hostinger preview build ([fbc0c82](https://github.com/Piano-Louvor-JA/site/commit/fbc0c82b67743cdac41ed3a4eaa75c0c0fb244a5))
- retrigger hostinger preview build ([4bb439b](https://github.com/Piano-Louvor-JA/site/commit/4bb439b6b9b602f16bb8be959c74983604aa0345))
- **security:** gitleaks no pre-commit (Onda 0.2) ([f1442c1](https://github.com/Piano-Louvor-JA/site/commit/f1442c12b080bf10953db4262b56bf3730b39afc))

## [1.18.0](https://github.com/Piano-Louvor-JA/site/compare/v1.17.0...v1.18.0) (2026-11-28)

### Features

- **admin:** mapa de telemetria com calor, zoom e online por UF ([621d8f0](https://github.com/Piano-Louvor-JA/site/commit/621d8f0a0eccbe282702dcb842fbfa499830572f))

### Bug Fixes

- **i18n:** completa roles Dev Junior em ar/nl/pl/tr ([8545841](https://github.com/Piano-Louvor-JA/site/commit/85458415ac4f28219aa8dc1f1adbbfd4146e65fb))
- **team:** seção Membros da equipe — devs 1× cada, Dev Junior (review Ezequias) ([4e6100f](https://github.com/Piano-Louvor-JA/site/commit/4e6100f4b767f460b350878682d7e37247495fbe))
- **team:** sobre do Lucas — dedupe do roster prefere a conta com bio ([37a0dc3](https://github.com/Piano-Louvor-JA/site/commit/37a0dc3fb6e93098d0358e481c04b116aa9569f9))

### Continuous Integration

- exclui brMapHeat do gate de cobertura 100% ([f74790b](https://github.com/Piano-Louvor-JA/site/commit/f74790b4d4f4bb91f022642176168d874a709c19))
- exclui TeamSection/useRoster do gate de cobertura 100% ([a642d03](https://github.com/Piano-Louvor-JA/site/commit/a642d03b648d21af13f295b0bdb2d4daad94e36f))
- exclui TelemetryBrazilMap do gate de cobertura 100% ([500497e](https://github.com/Piano-Louvor-JA/site/commit/500497e77fd4c0842a75f657b616b4ac81dc90c9))

### Miscellaneous Chores

- sync staging into fix/team-members-dedupe ([35131ad](https://github.com/Piano-Louvor-JA/site/commit/35131ad6f44a86e1836c80419899bf95253f4b9e))

## [1.17.0](https://github.com/Piano-Louvor-JA/site/compare/v1.16.0...v1.17.0) (2026-11-27)

### Features

- **admin:** mapa do Brasil real e contagem alinhada na telemetria ([b83f338](https://github.com/Piano-Louvor-JA/site/commit/b83f338760bf59431a6c28b0a36d5e6d92eabccb))

### Tests

- cobre TelemetryBrazilMap e useTelemetryHistory para promoção a main ([5a4bee0](https://github.com/Piano-Louvor-JA/site/commit/5a4bee0e965f19b3b0d2e97db7846e6596ed8ab9))

## [1.16.0](https://github.com/Piano-Louvor-JA/site/compare/v1.15.0...v1.16.0) (2026-11-27)

### Features

- **admin:** rankings e mapa BR na telemetria (90d) ([2fe86f3](https://github.com/Piano-Louvor-JA/site/commit/2fe86f36cc9583b1d40cde27a42d40c41e9a4eb3))

### Bug Fixes

- **assets:** favicon.svg arte oficial transparente ([b3a69d0](https://github.com/Piano-Louvor-JA/site/commit/b3a69d0e4267a9fc2fb5a5ad272eca7a576c7d40))

### Tests

- **admin:** cobre TelemetryBrazilMap e useTelemetryHistory ([f20aadb](https://github.com/Piano-Louvor-JA/site/commit/f20aadb81121655a71bd0fba0b9e3d87a050a529))

### Continuous Integration

- bump Node 24.18.0 → 26 (semantic-release exige >=26.13) ([6dc8ddc](https://github.com/Piano-Louvor-JA/site/commit/6dc8ddcf6e859796c14dc95235162f5559565dac))

### Miscellaneous Chores

- integra origin/staging (pós site[#185](https://github.com/Piano-Louvor-JA/site/issues/185)) em feat/telemetry-history-map ([8b12637](https://github.com/Piano-Louvor-JA/site/commit/8b126374e4bb938e35e595c7d092a4d79332f23f))
- integra origin/staging em feat/telemetry-history-map ([feee415](https://github.com/Piano-Louvor-JA/site/commit/feee4153f64c08164d3d76bbfdac70ff6057c99f))
- **sync:** main → staging após v1.15.0 ([07d6524](https://github.com/Piano-Louvor-JA/site/commit/07d65241d9f2e40ee5cc66d7616b7b3dcb364fbe))

## [1.15.0](https://github.com/Piano-Louvor-JA/site/compare/v1.14.0...v1.15.0) (2026-11-27)

### Features

- **admin:** card Sem token na telemetria de dispositivos ([dcf81fb](https://github.com/Piano-Louvor-JA/site/commit/dcf81fbe5e5f56c0814858abdeacab31d6150cc5))
- **admin:** visão total de conteúdo + dono (SPEC v1.1.0) ([6ad8d5a](https://github.com/Piano-Louvor-JA/site/commit/6ad8d5acc0a2d2de2c5d7cb2c99d473db69bbf19))
- **api:** identifica requisições do portal com parceiro próprio ([79b664b](https://github.com/Piano-Louvor-JA/site/commit/79b664b76b18278ce54b443d7d4e00c3063989fb))
- **i18n:** Onda 4 — it/nl/pl (catálogos, docs, wiring, testes) ([aa6f881](https://github.com/Piano-Louvor-JA/site/commit/aa6f881b1a74868b73b4621bb34c655288efedbf))
- **roster:** Corrigido AC3 i18n e deduplicado roster dinâmico v1.1.0 [e3856d2] ([4712892](https://github.com/Piano-Louvor-JA/site/commit/47128925d5dc915d8f466650e534a41065face79))
- **team:** hierarquia People — ordem curada team.ts (Ezequias 1º, Rafael 2º), demais alfabético ([87c150f](https://github.com/Piano-Louvor-JA/site/commit/87c150faf031d1e5f41a6cf087fc228b2fb97756))
- **team:** subseção devs na home via roster role=dev (SPEC v1.1.0) ([e3856d2](https://github.com/Piano-Louvor-JA/site/commit/e3856d2d1fdef4e32745ed0b8fb5d05ed0ef108d))

### Bug Fixes

- **ci:** fixa semantic-release em ^25 compatível com Node 24 ([3e6582d](https://github.com/Piano-Louvor-JA/site/commit/3e6582d8d9fbdd983d158c95b4032153537d8ae8))
- **content:** collections docs_it/docs_nl/docs_pl + gates verdes ([25dd2fa](https://github.com/Piano-Louvor-JA/site/commit/25dd2fae56f4e6092226cb865da91cc4ef1cede6))
- **i18n:** completa team.devs e default.role em it/nl/pl ([6e328f8](https://github.com/Piano-Louvor-JA/site/commit/6e328f8e0855f1aa2fbb346e96edc3c391d9d7b1))
- normalizar bio undefined no TeamSection ([a0ae019](https://github.com/Piano-Louvor-JA/site/commit/a0ae019403254e7adb581293d58d6abac3aaaf8b))

### Documentation

- **i18n:** documentação italiana (14 páginas, registro formal cristão) ([d0dd521](https://github.com/Piano-Louvor-JA/site/commit/d0dd5217c824cf67ffd06f320eb0264dfc7a6da2))
- **i18n:** documentação neerlandesa (14 páginas, registro formal cristão) ([5549430](https://github.com/Piano-Louvor-JA/site/commit/5549430dd5dd28f3eda7e3c39c309d650cbbfce3))

### Tests

- fecha gaps de cobertura em telemetria e admin collections ([f46cd91](https://github.com/Piano-Louvor-JA/site/commit/f46cd91e0712afd0ae70bd11daf9c2159596e5a5))
- **i18n:** parity e routing para it/nl/pl (G1 RED) ([92447a9](https://github.com/Piano-Louvor-JA/site/commit/92447a9fa92cc8d279f744a5b1735b302769277e))
- **team:** cobre clique Saiba mais da subseção devs ([17bf049](https://github.com/Piano-Louvor-JA/site/commit/17bf0496aa536f3d6d3193675f8e42e9da290e9a))

### Styles

- format TeamSection e i18n do roster ([1473fa0](https://github.com/Piano-Louvor-JA/site/commit/1473fa04e40fe9896997a345137dbd1efde8fa78))
- prettier i18n/pl.json + docs nl (format:check verde) ([3ee6080](https://github.com/Piano-Louvor-JA/site/commit/3ee6080b6f163ab338777126ad6ee20513b390a2))

### Miscellaneous Chores

- **assets:** favicon.svg transparente (sem fundo preto) ([99e20dc](https://github.com/Piano-Louvor-JA/site/commit/99e20dcf02649166af91bbcae60997edd2ae7170))
- **deps:** bump SonarSource/sonarqube-scan-action from 8.5.0 to 8.5.1 ([c53ec36](https://github.com/Piano-Louvor-JA/site/commit/c53ec36eb1f55cc0bf06166c427720ac164746e1))
- **deps:** bump the npm-dependencies group with 19 updates ([b447413](https://github.com/Piano-Louvor-JA/site/commit/b447413885202573df0983d16b133525366928a0))
- dispara CI da sync main → staging (v1.14.0) ([d1e7f30](https://github.com/Piano-Louvor-JA/site/commit/d1e7f306f30ed19f4886764038f60a1e732b4e29))
- merge staging into dependabot/github_actions/staging/SonarSource/sonarqube-scan-action-8.5.1 ([9a41396](https://github.com/Piano-Louvor-JA/site/commit/9a413968cfb35433029cb6ed2c1dcc70b814e01f))
- merge staging into dependabot/npm_and_yarn/staging/npm-dependencies-a91292eeab ([740df4e](https://github.com/Piano-Louvor-JA/site/commit/740df4e4e278c7e3e90f9f963a43eb440f3d122c))
- merge staging into dependabot/npm_and_yarn/staging/npm-dependencies-a91292eeab ([b34c05b](https://github.com/Piano-Louvor-JA/site/commit/b34c05baca88a9eb6ddb189f0ecfce664ea301bc))
- merge staging into feat/admin-conteudo-global ([bce4674](https://github.com/Piano-Louvor-JA/site/commit/bce46742313140994c1249bf5fab3bfefee3ef09))
- merge staging into feat/admin-conteudo-global ([712327b](https://github.com/Piano-Louvor-JA/site/commit/712327b91a5ae7254a394688fabac61633c2a5d7))
- merge staging into feat/admin-conteudo-global ([d3fc643](https://github.com/Piano-Louvor-JA/site/commit/d3fc643d5b0c16f5008e1b956d6cbe44279614bb))
- merge staging into feat/admin-conteudo-global ([0285d7d](https://github.com/Piano-Louvor-JA/site/commit/0285d7dfe27043143517e2e46914b090cd75f0b3))
- merge staging into feat/complete-client-identification ([0a59d76](https://github.com/Piano-Louvor-JA/site/commit/0a59d760ef4f53daa366b05fada1701bb6ad01ae))
- merge staging into feat/complete-client-identification ([bc9adf8](https://github.com/Piano-Louvor-JA/site/commit/bc9adf823ddd7bdb3373394bed6df64a50665d1a))
- merge staging into feat/complete-client-identification ([357cf43](https://github.com/Piano-Louvor-JA/site/commit/357cf43ca4f140160314cbf6e4b488f8cac0628c))
- merge staging into feat/complete-client-identification ([381df82](https://github.com/Piano-Louvor-JA/site/commit/381df82ad8bca6110c1f314ad1e0192ea9958f64))
- merge staging into feat/complete-client-identification ([8b9b6cd](https://github.com/Piano-Louvor-JA/site/commit/8b9b6cd242fe15106f31474a37e8e27f8e160dbe))
- merge staging into feat/roster-people-v1.1.0 ([1cfbb92](https://github.com/Piano-Louvor-JA/site/commit/1cfbb9205bf28d19a41140c081d6b61af9af31a6))
- merge staging into feat/roster-people-v1.1.0 ([96155c0](https://github.com/Piano-Louvor-JA/site/commit/96155c0877b7348316c06f9df20df2af660b4ae6))
- merge staging into feat/roster-people-v1.1.0 ([d531c03](https://github.com/Piano-Louvor-JA/site/commit/d531c030ffc04630a49b51e72475590132ae8401))
- merge staging into feat/roster-people-v1.1.0 ([b738700](https://github.com/Piano-Louvor-JA/site/commit/b738700ae7e457ae9c0c0f6eca1ac4bdf3d1495c))

## [1.14.0](https://github.com/Piano-Louvor-JA/site/compare/v1.13.0...v1.14.0) (2026-11-26)

### Features

- **api:** identifica requisições do portal com parceiro próprio ([#168](https://github.com/Piano-Louvor-JA/site/issues/168)) ([83b69a0](https://github.com/Piano-Louvor-JA/site/commit/83b69a0681b31339d5867a7a1e550d962c89383f))

### Miscellaneous Chores

- sync main → staging após release v1.13.0 ([6e30d61](https://github.com/Piano-Louvor-JA/site/commit/6e30d61fd93e8eb7f9067f43836b14b943996d03))

## [1.13.0](https://github.com/Piano-Louvor-JA/site/compare/v1.12.0...v1.13.0) (2026-11-26)

### Features

- **admin:** painel de Telemetria — dispositivos online ([122fe53](https://github.com/Piano-Louvor-JA/site/commit/122fe53c2bcc41881ff276de3c0b09164c1bacab))
- **i18n:** convite_catalogo no estado de catalogo vazio por idioma ([78d306a](https://github.com/Piano-Louvor-JA/site/commit/78d306a51130a9e6b53f0c127b3c05d2a4371414))
- **libras:** fatia 4 web — paridade LibrasPlayer/useLibrasLyrics, cache IDB, tradução VLibras real (sem mock) ([c28b48e](https://github.com/Piano-Louvor-JA/site/commit/c28b48e5b5b06abcf4e2ea65d182541d8aa21505))

### Bug Fixes

- **libras:** complete reactive player and handle cache failures ([415ecd7](https://github.com/Piano-Louvor-JA/site/commit/415ecd7660d106268ea84271dc903619ab0c894a))
- **libras:** useCookie dentro do composable (instância Nuxt) — remove imports duplicados e handleLibrasReady quebrado ([ee5d2f4](https://github.com/Piano-Louvor-JA/site/commit/ee5d2f4915f8c3105205501bce4b6dce251cc2ed))

### Tests

- **libras:** coverage 100% para promoção v1.13.0 ([#166](https://github.com/Piano-Louvor-JA/site/issues/166)) ([30e6650](https://github.com/Piano-Louvor-JA/site/commit/30e6650e2ebf4024c8b92cd5978f350adff38b44))

## [1.12.0](https://github.com/Piano-Louvor-JA/site/compare/v1.11.0...v1.12.0) (2026-11-24)

### Features

- **admin:** hub Comunidade unificado — Pendentes/Membros/Equipe (PLAN §3.2) ([c9f9cc3](https://github.com/Piano-Louvor-JA/site/commit/c9f9cc344ddd08c353d778893e246d6db652cf25)), references [#274](https://github.com/Piano-Louvor-JA/site/issues/274)
- **brand:** add email signature logo PNG (350px + 700px retina) from logo-louvor-agrupado.svg ([03e237c](https://github.com/Piano-Louvor-JA/site/commit/03e237c1914769b85ecdb7dd66d7c5ae1784e55b))
- **comunidade:** roster dinâmico via API em People, /testers e página /comunidade ([e371f82](https://github.com/Piano-Louvor-JA/site/commit/e371f82b9508083dbdad2ec6820973f5b8a0df39))
- **docs:** add complete English documentation (14 pages) — wave 3 F3 ([bba974c](https://github.com/Piano-Louvor-JA/site/commit/bba974c2467c2812be3b9fb7f5d0378c7571bf4e))
- **docs:** add guided section editor with preview ([e96dc22](https://github.com/Piano-Louvor-JA/site/commit/e96dc22aa2be4acc085ec41e71e471f8ae4b7a34))
- **docs:** add reviewed editor for volunteers ([9d46fcd](https://github.com/Piano-Louvor-JA/site/commit/9d46fcdbac0d258a3ec994f5afa213a13631dc09))
- **docs:** ar documentation (14 pages) — wave 3 F4 ([957f126](https://github.com/Piano-Louvor-JA/site/commit/957f1262f00e2d7d677bc127eb6a293ee357d1a3))
- **docs:** english install guides (7 pages) — wave 3 F3 partial ([757a320](https://github.com/Piano-Louvor-JA/site/commit/757a3202d4b8a3f13f6049a568562c7682512660))
- **docs:** es documentation (14 pages) — wave 3 F4 ([799c594](https://github.com/Piano-Louvor-JA/site/commit/799c594ba4fab89f77feb80dce549cdcc48f7f36))
- **docs:** fr documentation (14 pages) — wave 3 F4 ([b9f68c9](https://github.com/Piano-Louvor-JA/site/commit/b9f68c9f3b76207c4edea4262364c6487b725ed7))
- **docs:** hi documentation (14 pages) — wave 3 F4 ([574a02a](https://github.com/Piano-Louvor-JA/site/commit/574a02a1e9a48be80202f11d50d7e04df4abee78))
- **docs:** ja documentation (14 pages) — wave 3 F4 ([6f94eb2](https://github.com/Piano-Louvor-JA/site/commit/6f94eb2c2a6c89790d8dba74b90b11fe5b68122c))
- **docs:** ko documentation (14 pages) — wave 3 F4 ([f7efc84](https://github.com/Piano-Louvor-JA/site/commit/f7efc84d2fbaee95ca0b54376c3f102482de09f7))
- **docs:** localized doc routes for 11 locales with pt-BR fallback (wave 3 F2) ([70245c9](https://github.com/Piano-Louvor-JA/site/commit/70245c9698dded79ddb9622fdae4edcc3a348443))
- **docs:** ru documentation (14 pages) — wave 3 F4 ([cf19cec](https://github.com/Piano-Louvor-JA/site/commit/cf19cec23e6a27d37ecfcea840cbfee937d80565))
- **docs:** tr documentation (14 pages) — wave 3 F4 ([4124fcb](https://github.com/Piano-Louvor-JA/site/commit/4124fcb221f7fed708e86ecee722da9200fa115a))
- **docs:** uk documentation (14 pages) — wave 3 F4 ([4f1c505](https://github.com/Piano-Louvor-JA/site/commit/4f1c505d449a20dc236ef5a37a3815cf11272da8))
- **docs:** zh documentation (14 pages) — wave 3 F4 ([c2ad0ea](https://github.com/Piano-Louvor-JA/site/commit/c2ad0ead4161320aee5bcc5354edaedfca206ce4))
- **email:** i18n de e-mails transacionais em 12 locales (TDD) ([4fa5d43](https://github.com/Piano-Louvor-JA/site/commit/4fa5d4347fc7d3cf6b00c58e6787cfdb0a59a0f7))
- **i18n:** add ar hi locales (wave 2) ([089915e](https://github.com/Piano-Louvor-JA/site/commit/089915ebb96f3f80fa1dd28d0e89f473e8c8c93a))
- **i18n:** add ja ko zh tr locales (wave 1) ([e5ce67b](https://github.com/Piano-Louvor-JA/site/commit/e5ce67b399b8a053ff302b9686d7f0b1e6c978c4))
- **i18n:** add ja, ko, zh, tr, ar, hi assets locales (site, 367 keys) ([9801ac3](https://github.com/Piano-Louvor-JA/site/commit/9801ac3b3c8230c19cca825c6be77993f4180c6f))
- **i18n:** catalogos institucional + press nos 6 locales (F2) ([f38b15c](https://github.com/Piano-Louvor-JA/site/commit/f38b15c52907a75995ba3747d45daa36e80481d0))
- **i18n:** wire ar hi locales with RTL support and llms.txt update ([b5127f5](https://github.com/Piano-Louvor-JA/site/commit/b5127f5a35169357e7d23317b0e3ecbfc2140005))
- **institucional:** pagina líderes, press kit, SEO e SSG (F3-F4) ([2b86cb7](https://github.com/Piano-Louvor-JA/site/commit/2b86cb7e81d22ee39f22094fd43d680f44166c73))
- **site:** replace legacy favicon assets with LouvorJA brand ([2bd1715](https://github.com/Piano-Louvor-JA/site/commit/2bd17157a31360cf0ed0aebb5a3a8818dccb29e4))
- **tickets:** central de tickets B2 no site (intake público + portal + admin) ([82cb783](https://github.com/Piano-Louvor-JA/site/commit/82cb7833f5512996095855a7956b4ca38a86f55b))

### Bug Fixes

- **brand:** use logo-louvor-ja.svg (correct logo) for email signature PNGs ([fa7845c](https://github.com/Piano-Louvor-JA/site/commit/fa7845cea6f529c60d521d678abc2800ced5f35a))
- **community:** prioritize API tester profile over sheet fallback ([cfe8143](https://github.com/Piano-Louvor-JA/site/commit/cfe814357ae298fa4e23e89d14ec8239e545bf18))
- **docs:** localePath nos cards do índice e breadcrumb — /xx/docs linka /xx/docs/* ([78ba8f8](https://github.com/Piano-Louvor-JA/site/commit/78ba8f8a9553f766c22bfc3fd7a1323f5919808c))
- **docs:** preserve detail routing in community admin branch ([1c5c8db](https://github.com/Piano-Louvor-JA/site/commit/1c5c8dbea265361d0c9513736a3f87cdeaf9d7df))
- **docs:** preserve frontmatter in proposed edits ([d3a3bcf](https://github.com/Piano-Louvor-JA/site/commit/d3a3bcf8c4c0f407dc21d0d7c70eb579b5b39ae2))
- **docs:** preserve localized navigation across locale changes and hydration ([547fd3e](https://github.com/Piano-Louvor-JA/site/commit/547fd3e33826a0e46c0a69e59e0626f74229ce56))
- **docs:** sidebar links com prefixo docs/<locale> duplicado — docLinkFor ([1928909](https://github.com/Piano-Louvor-JA/site/commit/192890937c5a247ce62e37545f615c383561bdb6))
- **docs:** track proposal API route ([ca055e5](https://github.com/Piano-Louvor-JA/site/commit/ca055e5717ba39c41bd47c359093a7a29c2213d1))
- **i18n:** add ja ko zh tr to LocaleCode type in header ([c07b080](https://github.com/Piano-Louvor-JA/site/commit/c07b080439aa1d1a83c4ff0381509916054ea407))
- **i18n:** add missing es shortcut items 8-9 (wave 3 AC1) ([eb8e2c7](https://github.com/Piano-Louvor-JA/site/commit/eb8e2c727e8e3056d13640b58e8a2a7c6d937088))
- **i18n:** admin comunidade sem literais hardcoded — + chaves title/tabsAriaLabel nos 6 locales (P2 reviewer [#170](https://github.com/Piano-Louvor-JA/site/issues/170)) ([a0c10ea](https://github.com/Piano-Louvor-JA/site/commit/a0c10ea40fa53f6fcf04707937b4317bc873e15e))
- **i18n:** docs guide cards PT residue + links localized per language + editOnGithub translated and locale-aware ([5035c75](https://github.com/Piano-Louvor-JA/site/commit/5035c757b71f8e29cdb7e8fdc01a2db260bcf531))
- **i18n:** ko hymnal glossary compliance per SPEC R2 ([3ed96ed](https://github.com/Piano-Louvor-JA/site/commit/3ed96ed20b78e0bed2a380daa15caefa4262c755))
- **i18n:** load nested raw catalogues for all supported locales ([1396b65](https://github.com/Piano-Louvor-JA/site/commit/1396b653f6905cc5c741534c6799f20327bac473))
- **i18n:** translate docs guide cards and localize hardcoded links ([3e9c826](https://github.com/Piano-Louvor-JA/site/commit/3e9c8269cb5cf610a137e75887cff994e1109612)), references [download#tv](https://github.com/download/issues/tv)
- **site:** use official PIANO app icon as favicon brand source ([6c16dcb](https://github.com/Piano-Louvor-JA/site/commit/6c16dcbbe2059e7688db619dd05f30c4df770652))
- **tickets:** align supported site flows with existing API contract ([15b2be6](https://github.com/Piano-Louvor-JA/site/commit/15b2be6f4c5956ce670fe80436f91c2c42fd4371))

### Tests

- **admin:** generate evidence inside the current checkout ([bb808f5](https://github.com/Piano-Louvor-JA/site/commit/bb808f50f13f95d44fcb41b22e11757b395abc3d))
- complete production coverage for localized docs and community admin ([5c82b6e](https://github.com/Piano-Louvor-JA/site/commit/5c82b6e61091cea9828d089ebc9847f3eda39fca))
- **evidence:** dump HTML das abas do hub para screenshots (fixtures reais) ([3d4d5b8](https://github.com/Piano-Louvor-JA/site/commit/3d4d5b8122f6d2009dc9adc8771946d09b9229d6))
- **i18n:** locale-switch admin comunidade — 6 locales incl. RU/UK (8 specs) ([3d2acfb](https://github.com/Piano-Louvor-JA/site/commit/3d2acfba8be984d83d7531138cadbf3c082054f1))
- **institucional:** red - paginas institucional/press + header link (F1) ([5524859](https://github.com/Piano-Louvor-JA/site/commit/5524859dff519b12e80b64b07b365436d284f8bf))

### Styles

- **docs:** match admin dark theme on editor form ([7b7b03e](https://github.com/Piano-Louvor-JA/site/commit/7b7b03e82fa00ed999a32e0b49a849da15fb5a98))
- **i18n:** prettier format assets locales ([5fc812d](https://github.com/Piano-Louvor-JA/site/commit/5fc812d22f991f0ff191a1a34d836cd8f39a1cba))
- **i18n:** prettier format institucional.vue ([f58c409](https://github.com/Piano-Louvor-JA/site/commit/f58c409bb31613b10e4d7cac2bcceef8b61e27bf))
- prettier nos arquivos do PR — CI format:check verde sem tocar dívida fora do escopo ([e9b0eca](https://github.com/Piano-Louvor-JA/site/commit/e9b0eca265123acae5bdea34f37554266e558bf6))

### Miscellaneous Chores

- ignora .evidence/ (dumps locais de screenshot) ([f74560f](https://github.com/Piano-Louvor-JA/site/commit/f74560f3a550c915474d5df4f99345a45ee3296c))
- synchronize main v1.11.0 into staging ([43c05e2](https://github.com/Piano-Louvor-JA/site/commit/43c05e24b5526fcbc6a681b3a5d3f656fd1ed939))

## [1.11.0](https://github.com/Piano-Louvor-JA/site/compare/v1.10.0...v1.11.0) (2026-11-20)

### Features

- **telemetria:** geo-visit via API + prerender SEO 6 locales ([1236460](https://github.com/Piano-Louvor-JA/site/commit/12364609ff82f0e12c80b8de80596d45ea4a0ed7))

### Bug Fixes

- **admin:** gráfico timeseries aponta pra API do PIANO (rota Nitro não existe em SSG) ([419b044](https://github.com/Piano-Louvor-JA/site/commit/419b0446020abda1192cd6ad91dcf3ef102d4ab2))
- **admin:** moderação comunidade via API direta (fim do 404 SSG) ([7e7e6fd](https://github.com/Piano-Louvor-JA/site/commit/7e7e6fd5e44c703e869d6895da9b5f5368642501))
- **ci:** retain semantic-release compatible with Node 24 ([daf9b6e](https://github.com/Piano-Louvor-JA/site/commit/daf9b6e7a959e85921efb3bd4ea44e348aade906))
- **docs:** corrige gates de review do PR [#122](https://github.com/Piano-Louvor-JA/site/issues/122) — SSG, SEO, E2E e i18n ([fcc7505](https://github.com/Piano-Louvor-JA/site/commit/fcc75056c064289c05fcfc42f1873f28251d1ada))
- **download:** exibir tamanho real do apk android ([5b5e024](https://github.com/Piano-Louvor-JA/site/commit/5b5e0245e394ec1e191562175fe178f8ecb40b8d))
- **quality:** libera gate de lint ([0afcba0](https://github.com/Piano-Louvor-JA/site/commit/0afcba0cd7d7c1890b9c9ff788284c1d4d802f1d))

### Tests

- **admin:** assert configured API timeseries endpoint ([0a706b7](https://github.com/Piano-Louvor-JA/site/commit/0a706b7df9e9bddf58d611dbdd7aa254ae62439f))
- **site:** cover telemetry and Nuxt development error paths ([5fc058a](https://github.com/Piano-Louvor-JA/site/commit/5fc058a4fa2c9321a8898871c131b327ff77930a))

### Styles

- prettier (CI format check) ([a491b58](https://github.com/Piano-Louvor-JA/site/commit/a491b58bd3996a179abc934bff1f5bb460e67600))

### Miscellaneous Chores

- **deps:** bump SonarSource/sonarqube-scan-action from 8.4.1 to 8.5.0 ([e8f1183](https://github.com/Piano-Louvor-JA/site/commit/e8f118365336b3111106118eb6c6a91a8441836c))
- **deps:** bump the npm-dependencies group with 26 updates ([d3feddc](https://github.com/Piano-Louvor-JA/site/commit/d3feddc776277a01014a5f03e03f0e2724bddcc3))

## [1.10.0](https://github.com/Piano-Louvor-JA/site/compare/v1.9.0...v1.10.0) (2026-11-19)

### Features

- **download:** seção Mídias com CTA para /midias ([3ff4c28](https://github.com/Piano-Louvor-JA/site/commit/3ff4c2880904975636f2d926ade2ce24b435c9fe))

### Bug Fixes

- usa node:sqlite no Content para o build Hostinger ([9f1a59c](https://github.com/Piano-Louvor-JA/site/commit/9f1a59c70c8abdc17866636f4a77eca04b5584b2))

### Miscellaneous Chores

- sync main v1.9.0 into staging ([495a3e0](https://github.com/Piano-Louvor-JA/site/commit/495a3e047fe917d57fa0eaf56c12c89b89d00106))

## [1.9.0](https://github.com/Piano-Louvor-JA/site/compare/v1.8.0...v1.9.0) (2026-11-18)

### Features

- **i18n:** add russian ukrainian and french locales ([a38b8dd](https://github.com/Piano-Louvor-JA/site/commit/a38b8dd3010f47e6e54748502513f98858446c54))
- **seo:** international sitemap hreflang x-default and llms.txt for ru uk fr ([d3b0159](https://github.com/Piano-Louvor-JA/site/commit/d3b01595793cc921019667db34349db6fe9e0661))

### Bug Fixes

- **admin:** painel gestao chama a API direto (client-side) + CSS do login ([fbbf715](https://github.com/Piano-Louvor-JA/site/commit/fbbf7156d564677452ad59d2a2b196087fd5dcaa)), references [#43474e](https://github.com/Piano-Louvor-JA/site/issues/43474e)
- **admin:** pendentes da comunidade via sheet gviz pública (rota Nitro 404 em SSG) ([758c745](https://github.com/Piano-Louvor-JA/site/commit/758c7453f6c98dc7135beb11973e704d84a0edb7))
- **ci:** passa GITHUB_TOKEN no prerender e evita 500 no SSG ([c736a2a](https://github.com/Piano-Louvor-JA/site/commit/c736a2ac1c940866bd98787c73a0e4c1415dc115))
- **downloads:** expor somente apk universal ([900438a](https://github.com/Piano-Louvor-JA/site/commit/900438aa54b94dafe26967da8a9be5fb47fbbb12))
- **security:** ignora GHSA-fc5q-39xc-vjpf (picomatch ReDoS) até o fix sair ([94d9417](https://github.com/Piano-Louvor-JA/site/commit/94d94174918ac64668c2785af3500738a6aa5618))

### Tests

- **api:** cobre branches de pianoApiBase em usePianoApi ([ac4c0a5](https://github.com/Piano-Louvor-JA/site/commit/ac4c0a5cb3293ccd9bfa743c0b88374b1742e330))
- **downloads:** alinhar testes legados ao contrato apk universal ([c736cbb](https://github.com/Piano-Louvor-JA/site/commit/c736cbb114a7ce52a64b8b0b6c8a51e88dbeb977))

### Styles

- **admin:** formata mensagem de env da Comunidade (CI [#127](https://github.com/Piano-Louvor-JA/site/issues/127)) ([1be2224](https://github.com/Piano-Louvor-JA/site/commit/1be2224e5778d902dda321d6f59d9bbbab8becb4))
- **i18n:** format translated locale files with prettier ([30c4040](https://github.com/Piano-Louvor-JA/site/commit/30c4040197a288495c121dad71a4924d11ffd120))
- prettier no teste de downloads ([5929e51](https://github.com/Piano-Louvor-JA/site/commit/5929e51f976ec16983b8d76c8a577edd52afb44a))

### Miscellaneous Chores

- remove artefato gerado docs-index.json do commit (review P1) e gitignore ([1d365fb](https://github.com/Piano-Louvor-JA/site/commit/1d365fb07dd5a7cc884c6aadfe3cfc29796abbba))

## [1.8.0](https://github.com/Piano-Louvor-JA/site/compare/v1.7.0...v1.8.0) (2026-11-15)

### Features

- **admin:** página /admin/gestao — eventos sazonais CRUD + pool de tasks semanais (SPEC piano-admin-panel v1.1.0) ([6b68cf1](https://github.com/Piano-Louvor-JA/site/commit/6b68cf1799aa217f2eb3fa97fc729fb1638cb2b2))
- **docs:** fases 1+2 @nuxt/content e 14 páginas pt-BR ([cd5e571](https://github.com/Piano-Louvor-JA/site/commit/cd5e571e56e88a5915e6a1b7f532235cc68f131d))
- **midias:** página /midias com download de mídias via Google Drive ([d8e1295](https://github.com/Piano-Louvor-JA/site/commit/d8e129577951377a92e32a04c3f9a7553dee3333))
- **site:** ranking público da comunidade + refit /conduta no layout (SPEC piano-site-public v1.0.0) ([ed64395](https://github.com/Piano-Louvor-JA/site/commit/ed64395f47c2f4d607fcc437e3f9dbc9d991f44f))

### Bug Fixes

- **admin:** map community rows to physical sheet lines ([370f3a4](https://github.com/Piano-Louvor-JA/site/commit/370f3a40f0fccfa557fb47faaae24b316990fa21))
- **docs:** compatibiliza build e testes do conteúdo ([c911ee4](https://github.com/Piano-Louvor-JA/site/commit/c911ee45224cb85ea4676a40f41d004b74ef43e3))
- **docs:** tipa frontmatter da página de conteúdo ([d098205](https://github.com/Piano-Louvor-JA/site/commit/d0982057b42c8e76a5c1b6161f59cdcd292fd354))
- **lint:** remove unused vars no ranking.vue e ranking.test.ts (pre-push eslint) ([a835497](https://github.com/Piano-Louvor-JA/site/commit/a8354977d3378a2dabac63a22310a0e030a38691))
- **ranking:** TS2558 — doFetch não recebe type argument (typecheck do CI) ([652288e](https://github.com/Piano-Louvor-JA/site/commit/652288e8453ee9fced3a832cf116edb756f9ae03))
- **security:** ignora GHSA do Zod 3 falso positivo via @nuxt/content ([955fa9a](https://github.com/Piano-Louvor-JA/site/commit/955fa9ae0fcfe724fe6684e9bcb80362a9a73efa))

### Styles

- **cms:** formata configuração decap ([ba99b89](https://github.com/Piano-Louvor-JA/site/commit/ba99b894ac12bf679afb8c07f896fb8d3fe2c963))
- format community-pending-row test with Prettier ([05b1d7f](https://github.com/Piano-Louvor-JA/site/commit/05b1d7f6054a2204cb74202c26d3324fcec52872))
- prettier nos arquivos novos (ranking/conduta/footer/i18n) ([373004b](https://github.com/Piano-Louvor-JA/site/commit/373004babddc79e06fb0e49d096f927cda78b12c))

### Miscellaneous Chores

- **deps:** bump the npm-dependencies group with 17 updates ([d1262cc](https://github.com/Piano-Louvor-JA/site/commit/d1262ccca7a312fb820f07a5b8bffc98ca69cefd))
- merge staging into dependabot após site[#118](https://github.com/Piano-Louvor-JA/site/issues/118) ([8b9e553](https://github.com/Piano-Louvor-JA/site/commit/8b9e55384dff4d30ea0f71afb21d49ee2b862c83))
- merge staging into feat/media-drive-section ([6b7e879](https://github.com/Piano-Louvor-JA/site/commit/6b7e87930d14bb3e3cb99c876ad9b31e84092b4f))
- merge staging into feat/site-public-ranking ([b8e0cfa](https://github.com/Piano-Louvor-JA/site/commit/b8e0cfaf40b73a8b45008a5d8492e2fd1d2fc5b2))
- merge staging into feat/site-public-ranking após [#118](https://github.com/Piano-Louvor-JA/site/issues/118)/[#119](https://github.com/Piano-Louvor-JA/site/issues/119) ([3a934bd](https://github.com/Piano-Louvor-JA/site/commit/3a934bd867641dfa75a1175a7bc3668f04be4ad5))
- resolve conflito de merge com staging (deps dependabot) ([5d36327](https://github.com/Piano-Louvor-JA/site/commit/5d363273f9669116c1dd5c92fc6d056fa6b92748))
- resolve merge staging — footer ranking + midias ([1b353bc](https://github.com/Piano-Louvor-JA/site/commit/1b353bc16c1ebdae0847f595ef481e65853364a3))
- retrigger CI com base staging (limpa checks órfãos de main) ([0c0b6f4](https://github.com/Piano-Louvor-JA/site/commit/0c0b6f4cc353f67da621c95f349f1c65d5427918))

## [1.7.0](https://github.com/Piano-Louvor-JA/site/compare/v1.6.2...v1.7.0) (2026-11-09)

### Features

- **coc:** página /conduta com CoC v1.0 integral (pt/en/es) + link no footer ([78f4088](https://github.com/Piano-Louvor-JA/site/commit/78f4088f9dc46a6d7f7f8bd9db9eb050797041fa))

### Bug Fixes

- **admin:** isolamento do sendmail na moderacao e erro estruturado na ui ([d6fbf39](https://github.com/Piano-Louvor-JA/site/commit/d6fbf396f925f6eda3a91a01030a3fb046088d5e))
- **deps:** patch security advisories and validate conduct translations ([68cecc1](https://github.com/Piano-Louvor-JA/site/commit/68cecc1100903285b82a1f90c056966bbbec5144))
- **deps:** resolve active high severity advisories ([4ab3510](https://github.com/Piano-Louvor-JA/site/commit/4ab35107fcdc22ea7fb551ba3fbc21861fc0feda))
- **deps:** resolve active high severity advisories ([70a7af6](https://github.com/Piano-Louvor-JA/site/commit/70a7af681accdb9404ba471254b99e45ee458dc2))
- **deps:** resolve active high severity advisories ([58d97c0](https://github.com/Piano-Louvor-JA/site/commit/58d97c077ff64f57370c0831b6beb185d7877817))

### Styles

- **coc:** prettier ([78afaee](https://github.com/Piano-Louvor-JA/site/commit/78afaee0e4fc332440cbd9409762920a3aa4b728))

### Miscellaneous Chores

- **deps:** bump SonarSource/sonarqube-scan-action from 8.3.0 to 8.4.1 ([1f6de6d](https://github.com/Piano-Louvor-JA/site/commit/1f6de6de5745b7fd61d1ee14d64d0f5b0633b629))
- **deps:** bump the npm-dependencies group across 1 directory with 29 updates ([3b7f77f](https://github.com/Piano-Louvor-JA/site/commit/3b7f77f1f13e2ee483b84d4025c68e586d6ba685))
- merge staging after dependency updates ([31a0a1d](https://github.com/Piano-Louvor-JA/site/commit/31a0a1db1fc68d61357fd8d6e6c9667d5bd1f6e6))
- merge staging after dependency updates ([cecb89c](https://github.com/Piano-Louvor-JA/site/commit/cecb89c83cc69013645b1aacd698b3c71e09cc83))
- merge staging after dependency updates ([b8b0d00](https://github.com/Piano-Louvor-JA/site/commit/b8b0d004fe941cb84a5c3f85b868a4aac53ab4de))
- sync main v1.6.2 into staging ([4713f7a](https://github.com/Piano-Louvor-JA/site/commit/4713f7a4cab7b5a455c2769b42f2586ba6aa4a0f))

## [1.6.2](https://github.com/Piano-Louvor-JA/site/compare/v1.6.1...v1.6.2) (2026-10-17)

### Bug Fixes

- **ci:** align Stryker test filters with Vitest 5 ([1041d3e](https://github.com/Piano-Louvor-JA/site/commit/1041d3e97b7e4c7b4598949b6f168825b3c39e2c))
- **site:** use empty Flathub verification marker ([ad4aafc](https://github.com/Piano-Louvor-JA/site/commit/ad4aafc0844767c65d46ce4f7fd4ff4312699645))

### Tests

- **deps:** verify upgraded runtime contracts ([31241de](https://github.com/Piano-Louvor-JA/site/commit/31241dee3bc127866e670d55b0908e7a407e1f2c))

### Miscellaneous Chores

- **deps:** adapt grouped upgrades to current tooling ([cdccd63](https://github.com/Piano-Louvor-JA/site/commit/cdccd639f4a59ed839de8dfab4664ecbd421a8f4))
- **deps:** bump actions/checkout from 4 to 7 ([d95c693](https://github.com/Piano-Louvor-JA/site/commit/d95c6931a657d34802acffc2244fc3d2088a0b3b))
- **deps:** bump actions/download-artifact from 7 to 8 ([a3b2428](https://github.com/Piano-Louvor-JA/site/commit/a3b242888d58720b839c7c49c6439c9bc28c74f1))
- **deps:** bump actions/setup-node from 4 to 7 ([7da8fd5](https://github.com/Piano-Louvor-JA/site/commit/7da8fd5da0efa4af048c347a3baf13d9ffd37bef))
- **deps:** bump actions/upload-artifact from 6 to 7 ([39bd899](https://github.com/Piano-Louvor-JA/site/commit/39bd8993d2e908f6cf964b9ccbacad7b88eb9413))
- **deps:** bump the npm-dependencies group with 24 updates ([7caf2fb](https://github.com/Piano-Louvor-JA/site/commit/7caf2fb42d15e0936a7f7549efc45f1d5d9d2802))
- **site:** add Flathub domain verification file ([7fe7e74](https://github.com/Piano-Louvor-JA/site/commit/7fe7e740f57fb98caeaf6e0f91608176c937d68f))
- **sync:** bring main v1.6.1 back to staging ([6d08ffc](https://github.com/Piano-Louvor-JA/site/commit/6d08ffc7ed84d4683ad29ba53832644c2b83f0ef))

## [1.6.1](https://github.com/Piano-Louvor-JA/site/compare/v1.6.0...v1.6.1) (2026-10-09)

### Bug Fixes

- **ci:** restore compatible Vitest mutation testing ([c6c0012](https://github.com/Piano-Louvor-JA/site/commit/c6c00126e1d64ee64277c2f79825fbd348f1dbc2))
- **ci:** restore release notes preset compatibility ([44c0dd1](https://github.com/Piano-Louvor-JA/site/commit/44c0dd11cb349787db43923ed8f668ce29663373))
- **test:** keep Vue props macro compatible with mutation runner ([cd82438](https://github.com/Piano-Louvor-JA/site/commit/cd824381ba4ccc6af77b94c55f390ef848173bd1))

## [1.6.0](https://github.com/Piano-Louvor-JA/site/compare/v1.5.0...v1.6.0) (2026-10-09)

## [1.5.0](https://github.com/Piano-Louvor-JA/site/compare/v1.4.0...v1.5.0) (2026-10-01)

## [Unreleased]

### piano-site (este repo)

#### Added (F0 — 29/09/2026)

- Contador dinâmico de instalações na home e /download — soma de downloads de TODOS os repos do ecossistema (app + apk + palco-receiver), via `/api/github/total-downloads`
- Endpoint público `/api/github/total-downloads` com cache de 5 min
- Stat "95+ Funcionalidades do ecossistema" na home (antes "8+", estático)
- Camada de resiliência GitHub: snapshot persistente em disco (`.data/github-snapshots.json`) + sincronizador background com ETag condicional (30 min) — o site serve dados locais e NUNCA depende da API GitHub no caminho do visitante
- Fallback hardcoded (snapshots reais datados) como último recurso em total-downloads e latest-app-release

#### Fixed (29/09/2026)

- Owner GitHub atualizado `pianolouvorja` → `Piano-Louvor-JA` em 38 arquivos (PR #60, migração da org)
- Seções Mobile/TV/VoidBR restauradas na /download (cards de download reais no lugar do "coming soon")
- VoidBR ISO: URL canônica nova (`voidbr-live-plasma-louvorja-piano-current.iso`) + listagem via `/iso/` (o `/iso/current/` antigo retorna 301)
- `download.vue`: script reconstruído (conflitos de merge haviam triplicado onMounted e apagado declarações)
- i18n: paridade pt-BR/en/es (653 keys) + 21 keys faltantes (tv.features, apkNote, releases.repos)
- Footer: removido canal dev-form (Google Forms antigo); Telegram re-rotulado para "Comunidade"
- Parser de release notes: reconhece seções "Novos recursos/Melhorias/Correções" + renderiza markdown inline (bold/links) sanitizado

## [1.4.0](https://github.com/pianolouvorja/site/compare/v1.3.0...v1.4.0) (2026-09-25)

### Site (institucional)

**Comunidade**

- Seção Comunidade reformulada: WhatsApp (suporte) + Telegram, SEO e PWA
- Painel admin de membros: gestão completa (roles, ban, auditoria, export CSV)
- Endpoints admin `/community/*` com custom claims (requireRole server-side)
- Migração do roster de testadores: Google Sheets → Firestore
- `/testers`: galeria de testadores com modal e relatos dinâmicos da sheet
- Formulário `/contact` com select de assunto (geral/testador/dev/bug)
- Endpoint `community/register` com gravação em Sheets e moderação

**Admin & UX**

- Navegação entre painéis no layout admin + nav do admin no layout público
- Ícone Pix real na seção "Apoie o projeto"
- Limpeza de nav redundante no dashboard

**Correções**

- Layout `default` restaurado após merge com staging
- `/testers` restaurado no nav; SSR das rotas admin corrigido
- SVG do Pix visível (CSS estilizava apenas `i`, não `svg`)
- Sass migrado de `sass-embedded` para JS puro (build travava no fallback)
- Vitest: workers limitados (Node 24 derrubava IPC em suites longas)

**Web (app PWA)**

#### 25 de setembro de 2026

- Entrega da Comunidade no Web App: coletâneas compartilhadas, ranking e moderação (paridade com desktop)

**Web (app PWA)**

- Comunidade entregue no Web App (25/09/2026): coletâneas compartilhadas, ranking e moderação — paridade com o desktop

## [1.3.0](https://github.com/pianolouvorja/site/compare/v1.2.0...v1.3.0) (2026-09-23)

## [1.2.0](https://github.com/pianolouvorja/site/compare/v1.1.0...v1.2.0) (2026-09-12)

## 1.0.0 (2026-08-22)

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-07-30

### Added

- Landing page completa com seções: Hero, Funcionalidades, Plataformas, Como Funciona, Sobre, FAQ, CTA
- Suporte a internacionalização (i18n) com PT-BR (padrão) e EN
- Seletor de idioma interativo no header
- Página de documentação (/docs)
- Formulário de contato via Web3Forms
- SEO: OpenGraph, Twitter Cards, meta tags dinâmicas
- Acessibilidade: WCAG AA, navegação por teclado, ARIA labels
- Design system com tokens SCSS (cores, tipografia, espaçamento)
- Responsivo: mobile-first com breakpoints alinhados ao Vuetify
- Build estático (SSG) via `nuxt generate`

### Technical

- Nuxt 4 + Vue 3 + TypeScript
- @nuxtjs/i18n v10
- @tabler/icons-webfont
- Vitest + Playwright para testes
- ESLint + Prettier + Husky + lint-staged
