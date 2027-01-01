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

## How do I build the service order?

1. Pick the weekday in the tabs, or **Custom** for a special service (create it with **New custom liturgy**).
2. Click **Add Category/Divider** to create the blocks of the service, in the order they happen.
3. Inside each block, use **Add sub-item**.
4. Drag by the handle to reorder.

If the day is empty and another day has items, **Clone Liturgy** copies that program.

## Which items can I add?

| Group              | Types                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------- |
| Default            | **Category/Divider**, **Music**, **Playlist**, **Scheduled Items**, **Annotations**     |
| Internal media     | **Audio**, **Videos**, **Images**, **PDFs**, **PPT Presentations**, **Others**          |
| Links              | **YouTube/Vimeo/Others**, **Websites/Social Media**                                     |
| Internal resources | **Background Music**, **Timers**, **Sabbath School**, **Announcements & Presentations** |

When you add or edit a **Music** item, the **Import .slja** button in the item window imports a `.slja` file. In the desktop app you can also drag files from your computer onto the screen.

## How do I control times?

- Each category can have **Start Time** and **End Time**.
- In the **Event Summary** panel, set **Actual Start** and **Planned End**; the app shows **Estimated End**.
- Use **Start countdown** and **Stop countdown** for the countdown.

## Where do I write notes?

- On the item: the **Notes and Details** field.
- For the day: **General Day Notes**, in the side panel, for the team.

## How do I run and project?

1. Use the item buttons. For music: **Sung**, **Playback**, **No audio** and **Lyrics**.
2. To show videos, images, PDFs or websites on the extended screens, click the item's button; if the control window opens without projecting, click the orange arrow button there. Presentations open already projected or, if another presentation program is selected, in that program. If an external video player is selected, videos from the computer open in it, without the control window.
3. A completed item (usually as soon as it is opened) has its open buttons disabled. To use it again, choose **Mark as pending**.

Test screens, audio and files before the service. Online videos and sites need internet, except videos already downloaded.

## How do I use scheduled items?

1. Open **Scheduled Items** and create a **New rotation**.
2. Register the content for each date, or use **Paste quarter**. **Taste and See (download quarter)** downloads the Provai e Vede videos (internet required).
3. In the liturgy, add a **Scheduled Items** item: the content for the date is chosen automatically.

## How do I import and export?

- **Export liturgy** saves the week (days, extra services and notes) to a `.json` file. Media files on the computer are not included.
- **Import liturgy** opens that `.json`. If there are items already, choose **Replace** or **Append**.
- **Import .ja** brings in the liturgy from the old LouvorJA (`.ja` file). With repeated items, choose **Overwrite days** or **Keep and add new**.
- **Import scheduled items** reads the old LouvorJA scheduled-item XML files: first the categories file, then the items file.

## How do I gain screen space?

The side panel (summary, times and notes) starts hidden. Use the arrow button at the side: **Show summary and notes** opens the panel and **Hide summary and notes** closes it. The app remembers your choice.

## What if something goes wrong?

- Screen shows **Empty liturgy**: check the selected day and first add a **Category/Divider**.
- To prevent changes during the service, use **Lock editing and deletions**; **Unlock editing and deletions** releases it.
- Removing an item and **Clear liturgy** ask for confirmation and cannot be undone. Export a copy before big changes.
- File not found (liturgy from another computer): edit the item and select the file again.
