---
title: Lyrics Editor Guide
description: Learn how to create hymn lyrics in the PIANO LouvorJA Lyrics Editor (Piano and Classic layouts) step by step, without external help.
nav_order: 7
platform: app
reviewed_at: 2026-12-24
toc: true
---

# Lyrics Editor Guide

Create and edit hymn lyrics for service projection using the PIANO LouvorJA Lyrics Editor (Piano or Classic layout). This guide shows each step with real application screenshots.

> **Before starting:** this guide covers the **Piano** and **Classic** layouts.

## What it is

The Lyrics Editor is the PIANO screen that organizes lyrics by stanza, marks the start and end time of each phrase (with audio) and projects synchronized text. Everything is saved locally on your computer.

## Before starting

1. Open PIANO on the computer that runs the service.
2. In Media Center, create a **collection** (`Media Center` → `New collection` → give it a name) or open an existing collection.
3. Create a **single** inside the collection (`New single` → type the title).
4. Open the single and click **Edit lyrics**. The editor opens with an empty lyric.

> Each single carries its own lyric, background and time marks.

## 1. Create collection or song

<img src="/img/docs-editor/editor-abrir-colecao-pt.png" alt="Create collection in PIANO editor" width="1440" height="900" loading="lazy">

1. Click **New collection**, type the title and confirm.
2. Inside the collection, click **New single**, type the song title and confirm.

## 2. Paste lyrics (block)

<img src="/img/docs-editor/editor-colar-letra-pt.png" alt="Paste lyric block into editor" width="1440" height="900" loading="lazy">

The lyric block is the entire song text, with blank lines separating stanzas.

1. In the editor, click **Paste lyrics**.
2. Paste the complete block (stanzas separated by blank lines).
3. Click **Save**.

Each stanza becomes an editable block of the editor.

## 3. Edit stanza

<img src="/img/docs-editor/editor-editar-estrofe-pt.png" alt="Edit stanza in editor" width="1440" height="900" loading="lazy">

Click any stanza to edit:

- **Text**: write or paste whatever you want to change.
- **Mark**: records the start instant of the phrase at that audio time.
- **End**: records the end instant of the phrase.
- **Re-record**: goes back 1 s from the marked start and records again.
- **Delete phrase**: removes the stanza.

> Always edit with audio paused to avoid accidental marks.

## 4. Mark time

<img src="/img/docs-editor/editor-marcar-tempo-pt.png" alt="Mark lyric timing" width="1440" height="900" loading="lazy">

The marker syncs lyrics with the church audio.

1. Link audio to the single (**Background link** or **Upload background image** at the stanza corner).
2. Click the player **Play** button.
3. When the phrase starts, click **Mark**.
4. When the phrase ends, click **End**.
5. Repeat for each phrase.

The player shows current time; start and end appear in the stanza time fields.

## 5. Background

<img src="/img/docs-editor/editor-fundo-pt.png" alt="Set lyric background" width="1440" height="900" loading="lazy">

Set the stanza background (projection):

- Paste the image URL in the **Background link** field of the stanza; or
- Click **Upload background image** and select an image from your computer (gets the **Local** badge).

Use a different background per stanza if you want. To remove, click **Remove background image**.

## 6. Listen / preview and player controls

<img src="/img/docs-editor/editor-previa-player-pt.png" alt="Preview and player" width="1440" height="900" loading="lazy">

The player controls preview and time marks:

- ▶️ / ⏸️: starts or pauses audio.
- 🔊: adjusts volume.
- 🔇: mutes / unmutes sound.
- Seek bar: drag to change current time.
- **Minimize player**: shrinks the player; double-click to restore.

Use preview before saving to confirm marks and background.

## 7. Switch layout (Piano / Classic)

<img src="/img/docs-editor/editor-trocar-layout-pt.png" alt="Switch editor layout" width="1440" height="900" loading="lazy">

In the editor header, click the layout selector and choose **Piano** or **Classic**. Lyric and marks are kept; only the projection screen arrangement changes.

## Editor shortcuts

| Action             | Shortcut (Windows/Linux) | Via button     |
| ------------------ | ------------------------ | -------------- |
| New stanza         | `Ctrl + N`               | `Nova frase`   |
| Show / hide lyrics | `Ctrl + L`               | `Editar letra` |
| Play / pause       | `Space`                  | `▶️ / ⏸️`      |

Shortcuts read from build `24ffee80` of PIANO 2.0.0 (`useModuleShortcutsState`: `community.newStanza`, `community.showLyric`). Other shortcuts only via UI button.

> Click outside text fields before using shortcuts; otherwise keys move the text cursor.

## Common problems

| Problem                             | What to do                                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------- |
| Lyric does not appear after pasting | Click **Save** in the lyric block and reload the single.                               |
| Mark is disabled                    | Link audio to the single first (**Background link** or **Upload background image**).   |
| Mark does not record                | Confirm audio is playing when you click **Mark** and focus is not on a text field.     |
| Background does not project         | Use a direct image URL or local file; remove and upload again if it doesn't load.      |
| Layout does not change              | Click the header selector and choose **Piano** or **Classic**; then reload projection. |

---

> Validated on PIANO 2.0.0 (commit 24ffee80) on Linux, 24/12/2026. Demo data without PII.
