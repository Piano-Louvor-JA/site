---
title: Guia do Editor de Letras
description: Aprenda a criar letras de hinos no Editor de Letras do PIANO LouvorJA (layouts Piano e Clássico) passo a passo, sem ajuda externa.
nav_order: 7
platform: app
reviewed_at: 2026-12-24
toc: true
---

# Guia do Editor de Letras

Crie e edite letras de hinos para projeção no culto usando o Editor de Letras do PIANO LouvorJA (Piano ou Clássico). Este guia mostra cada passo com capturas do aplicativo real.

> **Antes de começar:** este guia vale para os layouts **Piano** e **Clássico**.

## O que é

O Editor de Letras é a tela do PIANO que organiza uma letra por estrofes, marca o instante de início e fim de cada frase (com áudio) e projeta o texto sincronizado. Tudo fica salvo localmente no seu computador.

## Antes de começar

1. Abra o PIANO no computador que opera o culto.
2. Na Central de Mídia, crie uma **coletânea** (`Central de Mídia` → `Nova coletânea` → dê um nome) ou abra uma coletânea existente.
3. Crie um **single** dentro da coletânea (`Novo single` → digite o título).
4. Abra o single e clique em **Editar letra**. O editor abre com a letra vazia.

> Cada single carrega sua própria letra, fundo e marcações de tempo.

## 1. Criar coletânea ou música

<img src="/img/docs-editor/editor-abrir-colecao-pt.png" alt="Criar coletânea no editor do PIANO" width="1440" height="900" loading="lazy">

1. Clique em **Nova coletânea**, escreva o título e confirme.
2. Dentro da coletânea, clique em **Novo single**, escreva o título da música e confirme.

## 2. Colar letra (bloco)

<img src="/img/docs-editor/editor-colar-letra-pt.png" alt="Colar bloco de letra no editor" width="1440" height="900" loading="lazy">

O bloco de letra é o texto inteiro da música, com linhas em branco separando as estrofes.

1. No editor, clique em **Colar letra**.
2. Cole o bloco completo (estrofes com linhas em branco entre elas).
3. Clique em **Salvar**.

Cada estrofe vira um bloco editável do editor.

## 3. Editar estrofe

<img src="/img/docs-editor/editor-editar-estrofe-pt.png" alt="Editar estrofe no editor" width="1440" height="900" loading="lazy">

Clique em qualquer estrofe para editar:

- **Texto**: escreva ou cole o que quiser alterar.
- **Marcar**: grava o instante de início da frase naquele tempo do áudio.
- **Fim**: grava o instante de fim da frase.
- **Regravar**: recua 1 s do início marcado e grava de novo.
- **Excluir frase**: remove a estrofe.

> Edite sempre com o áudio parado para evitar marcas acidentais.

## 4. Marcar tempo

<img src="/img/docs-editor/editor-marcar-tempo-pt.png" alt="Marcar tempo da letra" width="1440" height="900" loading="lazy">

O marcador sincroniza a letra com o áudio.

1. Vincule o áudio ao single (**Link de fundo** ou **Enviar imagem de fundo** no canto da estrofe).
2. Clique no botão **Play** do player.
3. Quando a frase começa, clique em **Marcar**.
4. Quando a frase acaba, clique em **Fim**.
5. Repita para cada frase.

O player mostra o tempo corrente; início e fim aparecem nos campos de tempo da estrofe.

## 5. Fundo

<img src="/img/docs-editor/editor-fundo-pt.png" alt="Definir fundo da letra" width="1440" height="900" loading="lazy">

Defina o fundo da letra (projeção):

- Cole a URL da imagem no campo **Link de fundo** da estrofe; ou
- Clique em **Enviar imagem de fundo** e selecione uma imagem do computador (fica com o selo **Local**).

Use uma imagem de fundo diferente por estrofe, se quiser. Para remover, clique em **Remover imagem de fundo**.

## 6. Ouvir / prévia e controles do player

<img src="/img/docs-editor/editor-previa-player-pt.png" alt="Prévia e player" width="1440" height="900" loading="lazy">

O player controla a prévia e as marcações:

- ▶️ / ⏸️: inicia ou pausa o áudio.
- 🔊: ajusta o volume.
- 🔇: silencia / reativa o som.
- Barra de busca: arraste para mudar o tempo atual.
- **Minimizar player**: encolhe o player; duplo-clique para restaurar.

Use a prévia antes de salvar para confirmar marcações e fundo.

## 7. Trocar layout (Piano / Clássico)

<img src="/img/docs-editor/editor-trocar-layout-pt.png" alt="Trocar layout do editor" width="1440" height="900" loading="lazy">

No cabeçalho do editor, clique no seletor de layout e escolha **Piano** ou **Clássico**. A letra e as marcações se mantêm; muda apenas a disposição da tela de projeção.

## Atalhos do editor

| Ação                    | Atalho (Windows/Linux) | Pelo botão     |
| ----------------------- | ---------------------- | -------------- |
| Nova estrofe            | `Ctrl + N`             | `Nova frase`   |
| Mostrar / ocultar letra | `Ctrl + L`             | `Editar letra` |
| Play / pausa            | `Espaço`               | `▶️ / ⏸️`      |

Atalhos lidos do build `24ffee80` do PIANO 2.0.0 (`useModuleShortcutsState`: `community.newStanza`, `community.showLyric`). Outros atalhos só pelo botão da interface.

> Clique fora de campos de texto antes de usar atalhos; caso contrário as teclas movem o cursor do campo.

## Problemas comuns

| Problema                     | O que fazer                                                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------------------------- |
| Letra não aparece após colar | Clique em **Salvar** no bloco de letra e recarregue o single.                                             |
| Marcar está desativado       | Vincule um áudio ao single primeiro (**Link de fundo** ou **Enviar imagem de fundo**).                    |
| Marcação não grava           | Confirme que o áudio está tocando quando clicar em **Marcar** e que o foco não está em um campo de texto. |
| Fundo não projeta            | Use URL direta da imagem ou arquivo local; remova e envie de novo se não carregar.                        |
| Layout não muda              | Clique no seletor de cabeçalho e escolha **Piano** ou **Clássico**; então recarregue a projeção.          |

---

> Validado no PIANO 2.0.0 (commit 24ffee80) em Linux, 24/12/2026. Dados de demonstração sem PII.
