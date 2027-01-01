---
title: 'Worship order (Liturgy)'
description: 'Build your worship order in PIANO LouvorJA Liturgy: categories, items, times, notes, projection, scheduled items, import and export, and recovery.'
nav_order: 15
platform: windows
reviewed_at: 2026-12-31
toc: true
---

# Worship order (Liturgy)

The **Liturgy** screen organizes the service order and runs each moment at the right time. Everything is saved automatically on the computer.

> **About the screenshots:** they show the interface in Portuguese; the button names in the text follow the app language.

## Before you start

- Have PIANO LouvorJA for desktop open on the **Service Liturgy** screen (`Ctrl+4`).
- Keep the files you will use (videos, audio, images, PDFs and presentations) on this computer.
- To project, connect the projector or TV as an extended screen. Online items need internet.

## How do I build the service order?

1. Pick the weekday in the tabs, or **Custom** for a special service (create it with **New custom liturgy**).
2. Click **Add Category/Divider** to create the blocks of the service, in the order they happen.
3. Inside each block, use **Add sub-item**.
4. Drag by the handle to reorder.

If the day is empty and another day has items, **Clone Liturgy** copies that program.

<img src="/img/docs-liturgy/liturgy-visao-geral.png" alt="Service Liturgy" width="1280" height="800" loading="lazy">

### New Category/Divider

1. Click **Add Category/Divider**; the **New Category/Divider** window opens.
2. Fill in **Program moment name** and **Start Time**; **End Time** is optional.
3. Click **Add**.

Result: the category appears in the list with its time, ready to receive items.

<img src="/img/docs-liturgy/liturgy-categoria.png" alt="New Category/Divider" width="1280" height="800" loading="lazy">

## Which items can I add?

| Group              | Types                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------- |
| Default            | **Category/Divider**, **Music**, **Playlist**, **Scheduled Items**, **Annotations**     |
| Internal media     | **Audio**, **Videos**, **Images**, **PDFs**, **PPT Presentations**, **Others**          |
| Links              | **YouTube/Vimeo/Others**, **Websites/Social Media**                                     |
| Internal resources | **Background Music**, **Timers**, **Sabbath School**, **Announcements & Presentations** |

When you add or edit a **Music** item, the **Import .slja** button in the item window imports a `.slja` file. In the desktop app you can also drag files from your computer onto the screen.

<img src="/img/docs-liturgy/liturgy-itens.png" alt="Add Sub-item" width="1280" height="800" loading="lazy">

## How do I control times?

- Each category can have **Start Time** and **End Time**.
- In the **Event Summary** panel, set **Actual Start** and **Planned End**; the app shows **Estimated End**.
- Use **Start countdown** and **Stop countdown** for the countdown.

<img src="/img/docs-liturgy/liturgy-horarios.png" alt="Event Summary" width="1280" height="800" loading="lazy">

## Where do I write notes?

- On the item: the **Notes and Details** field.
- For the day: **General Day Notes**, in the side panel, for the team.

<img src="/img/docs-liturgy/liturgy-aviso.png" alt="General Day Notes" width="1280" height="800" loading="lazy">

## How do I run and project?

1. Use the item buttons. For music: **Sung**, **Playback**, **No audio** and **Lyrics**.
2. To show videos, images, PDFs or websites on the extended screens, click the item's button; if the control window opens without projecting, click the orange arrow button there. Presentations open already projected or, if another presentation program is selected, in that program. If an external video player is selected, videos from the computer open in it, without the control window.
3. A completed item (usually as soon as it is opened) has its open buttons disabled. To use it again, choose **Mark as pending**.

Test screens, audio and files before the service. Online videos and sites need internet, except videos already downloaded.

### Project note

1. On the annotation item, click **Project note** (arrow): the text control window opens, without projecting yet.
2. In it, click the orange arrow button to project; if needed, first pick the screens in the monitor icon.
3. To end it, close the control window.

Result: the text appears on the chosen screens. The item is marked done and the arrow is disabled; to reopen it, choose **Mark as pending**.

<img src="/img/docs-liturgy/liturgy-projetar.png" alt="Project note" width="1280" height="800" loading="lazy">

### Open image control

1. On the images item, click **Open image control**.
2. Use the arrows in the control window to move back or forward through the images.
3. Click the orange arrow button to project; if needed, first pick the screens in the monitor icon.

Result: the current image appears on the chosen screens and the counter shows its position.

### Mark as done

1. Tick the box to the left of the item (**Mark as done**). On a category, this ticks all of its items.
2. To use it again, untick the box (**Mark as pending**).

Result: the item shows **Done** and its open buttons stay disabled until it is pending again.

<img src="/img/docs-liturgy/liturgy-concluir.png" alt="Mark as done" width="1280" height="800" loading="lazy">

## How do I use scheduled items?

1. Open **Scheduled Items** and create a **New rotation**. The button stays disabled until you type the name.
2. Register the content for each date, or use **Paste quarter**. **Taste and See (download quarter)** downloads the Provai e Vede videos (internet required).
3. In the liturgy, add a **Scheduled Items** item: the content for the date is chosen automatically.

<img src="/img/docs-liturgy/liturgy-agendados.png" alt="Scheduled Items" width="1280" height="800" loading="lazy">

## How do I import and export?

- **Export liturgy** saves the week (days, extra services and notes) to a `.json` file. Media files on the computer are not included.
- **Import liturgy** opens that `.json`. If there are items already, choose **Replace** or **Append**.
- **Import .ja** brings in the liturgy from the old LouvorJA (`.ja` file). With repeated items, choose **Overwrite days** or **Keep and add new**.
- **Import scheduled items** reads the old LouvorJA scheduled-item XML files: first the categories file, then the items file.

<img src="/img/docs-liturgy/liturgy-importar.png" alt="Import liturgy" width="1280" height="800" loading="lazy">

## How do I gain screen space?

The side panel (summary, times and notes) starts hidden. Use the arrow button at the side: **Show summary and notes** opens the panel and **Hide summary and notes** closes it. The app remembers your choice.

<img src="/img/docs-liturgy/liturgy-painel.png" alt="Show summary and notes" width="1280" height="800" loading="lazy">

## Keyboard shortcuts

| Shortcut     | Action                                                | Note                       |
| ------------ | ----------------------------------------------------- | -------------------------- |
| `Ctrl+4`     | Open the **Service Liturgy** screen                   | From any screen in the app |
| `Esc`        | End the projection                                    | While projecting           |
| `Ctrl+Alt+P` | Switch between the projection and the operator screen | While projecting           |

## What if something goes wrong?

- Screen shows **Empty liturgy**: check the selected day and first add a **Category/Divider**.
- To prevent changes during the service, use **Lock editing and deletions**; **Unlock editing and deletions** releases it.
- Removing an item and **Clear liturgy** ask for confirmation and cannot be undone. Export a copy before big changes.
- File not found (liturgy from another computer): edit the item and select the file again.

### Lock editing and deletions

1. With items on the day, click the padlock, **Lock editing and deletions**.
2. To release, click the same padlock, **Unlock editing and deletions**.

Result: the edit, duplicate and remove buttons disappear and **Clear liturgy** is disabled for this day.

<img src="/img/docs-liturgy/liturgy-bloquear.png" alt="Lock editing and deletions" width="1280" height="800" loading="lazy">

### Clear liturgy

1. Pick the day and click **Clear liturgy**.
2. In the confirmation, click **Remove** (or **Cancel** to give up).

Result: only the chosen day is cleared and **Empty liturgy** is shown.

<img src="/img/docs-liturgy/liturgy-apagar.png" alt="Clear liturgy" width="1280" height="800" loading="lazy">
