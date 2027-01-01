---
title: 'Orde van dienst (Liturgie)'
description: 'Stel de eredienst samen in de Liturgie van PIANO LouvorJA: categorieën, items, tijden, notities, projectie, geplande items, importeren en herstel.'
nav_order: 15
platform: windows
reviewed_at: 2026-12-31
toc: true
translation_review: pending-native
---

# Orde van dienst (Liturgie)

Het scherm **Liturgie** regelt de orde van dienst en start elk onderdeel op het juiste moment. Alles wordt automatisch op de computer bewaard.

## Hoe stel ik de orde van dienst samen?

1. Kies de dag in de tabbladen, of **Aangepast** voor een bijzondere dienst (maak die met **Nieuwe aangepaste liturgie**).
2. Klik op **Categorie/Scheidingsteken toevoegen** om de blokken van de dienst in volgorde te maken.
3. Gebruik binnen elk blok **Subitem toevoegen**.
4. Versleep aan de greep om de volgorde te wijzigen.

Is de dag leeg en heeft een andere dag items, dan kopieert **Liturgie klonen** dat programma.

<img src="/img/docs-liturgy/liturgy-visao-geral.png" alt="Eredienstliturgie" width="1280" height="800" loading="lazy">

### Nieuwe Categorie/Scheidingsteken

<img src="/img/docs-liturgy/liturgy-categoria.png" alt="Nieuwe Categorie/Scheidingsteken" width="1280" height="800" loading="lazy">

## Welke items kan ik toevoegen?

| Groep           | Typen                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------- |
| Basis           | **Categorie/Scheidingsteken**, **Muziek**, **Afspeellijst**, **Geplande items**, **Notities** |
| Interne media   | **Audio**, **Video's**, **Afbeeldingen**, **PDF's**, **PPT-presentaties**, **Overige**        |
| Links           | **YouTube/Vimeo/Overige**, **Websites/Sociale media**                                         |
| Interne bronnen | **Achtergrondmuziek**, **Timers**, **Sabbatschool**, **Mededelingen en presentaties**         |

Als je een item **Muziek** toevoegt of bewerkt, importeert de knop **.slja importeren** in het itemvenster een `.slja`-bestand. In de desktopapp kun je ook bestanden van de computer naar het scherm slepen.

<img src="/img/docs-liturgy/liturgy-itens.png" alt="Subitem toevoegen" width="1280" height="800" loading="lazy">

## Hoe beheer ik de tijden?

- Elke categorie kan **Begintijd** en **Eindtijd** hebben.
- Stel in het paneel **Evenementoverzicht** **Werkelijke start** en **Geplande eindtijd** in; de app toont **Geschat einde**.
- Gebruik **Aftellen starten** en **Aftellen stoppen** voor het aftellen.

<img src="/img/docs-liturgy/liturgy-horarios.png" alt="Evenementoverzicht" width="1280" height="800" loading="lazy">

## Waar schrijf ik notities?

- Bij het item: het veld **Notities en details**.
- Voor de dag: **Algemene dagnotities**, in het zijpaneel, voor het team.

<img src="/img/docs-liturgy/liturgy-aviso.png" alt="Algemene dagnotities" width="1280" height="800" loading="lazy">

## Hoe voer ik uit en projecteer ik?

1. Gebruik de knoppen van het item. Bij muziek: **Gezongen**, **Begeleiding**, **Zonder audio** en **Tekst**.
2. Om video’s, afbeeldingen, PDF’s of websites op de uitgebreide schermen te tonen, klik je op de knop van het item; opent het bedieningsvenster zonder te projecteren, klik dan op de oranje knop met de pijl. Presentaties openen al geprojecteerd of, als een ander presentatieprogramma is gekozen, in dat programma. Met een externe videospeler openen video’s van de computer in die speler, zonder bedieningsvenster.
3. Bij een voltooid item (meestal zodra je het opent) zijn de openknoppen uitgeschakeld. Kies **Markeren als in afwachting** om het opnieuw te gebruiken.

Test schermen, geluid en bestanden vóór de dienst. Online video’s en sites vereisen internet, behalve al gedownloade video’s.

### Notitie projecteren

<img src="/img/docs-liturgy/liturgy-projetar.png" alt="Notitie projecteren" width="1280" height="800" loading="lazy">

### Afbeeldingsbediening openen

<img src="/img/docs-liturgy/liturgy-controle.png" alt="Afbeeldingsbediening openen" width="1280" height="800" loading="lazy">

### Markeren als voltooid

<img src="/img/docs-liturgy/liturgy-concluir.png" alt="Markeren als voltooid" width="1280" height="800" loading="lazy">

## Hoe gebruik ik geplande items?

1. Open **Geplande items** en gebruik **Nieuwe planning**.
2. Voer per datum de inhoud in, of gebruik **Kwartaal plakken**. **Provai e Vede (kwartaal downloaden)** downloadt de Provai e Vede-video’s (internet nodig).
3. Voeg in de liturgie een item **Geplande items** toe: de inhoud van de datum wordt automatisch gekozen.

<img src="/img/docs-liturgy/liturgy-agendados.png" alt="Geplande items" width="1280" height="800" loading="lazy">

## Hoe importeer en exporteer ik?

- **Liturgie exporteren** bewaart de week (dagen, losse diensten en notities) in een `.json`-bestand. Mediabestanden op de computer gaan niet mee.
- **Liturgie importeren** opent dat `.json`. Zijn er al items, kies dan **Vervangen** of **Toevoegen**.
- **.ja importeren** haalt de liturgie uit de oude LouvorJA op (`.ja`-bestand). Bij dubbele items kies je **Dagen overschrijven** of **Behouden en nieuwe toevoegen**.
- **Geplande items importeren** leest de XML-bestanden met geplande items van de oude LouvorJA: eerst de categorieën, dan de items.

<img src="/img/docs-liturgy/liturgy-importar.png" alt="Liturgie importeren" width="1280" height="800" loading="lazy">

## Hoe win ik schermruimte?

Het zijpaneel (overzicht, tijden en notities) is eerst verborgen. Gebruik de pijlknop aan de zijkant: **Overzicht en notities tonen** opent het paneel en **Overzicht en notities verbergen** sluit het. De app onthoudt je keuze.

<img src="/img/docs-liturgy/liturgy-painel.png" alt="Overzicht en notities tonen" width="1280" height="800" loading="lazy">

## Sneltoetsen

| ⌨            | Eredienstliturgie                           |
| ------------ | ------------------------------------------- |
| `Ctrl+4`     | Eredienstliturgie                           |
| `Esc`        | ESC beëindigt projectie                     |
| `Ctrl+Alt+P` | Ctrl+Alt+P wisselt met het bedieningsscherm |

## Wat als er iets misgaat?

- Scherm met **Lege liturgie**: controleer de gekozen dag en voeg eerst een **Categorie/Scheidingsteken** toe.
- Gebruik **Bewerken en verwijderen vergrendelen** om wijzigingen tijdens de dienst te voorkomen; **Bewerken en verwijderen ontgrendelen** geeft vrij.
- Verwijderen en **Liturgie wissen** vragen om bevestiging en zijn niet terug te draaien. Exporteer eerst een kopie bij grote wijzigingen.
- Bestand niet gevonden (liturgie van een andere computer): bewerk het item en kies het bestand opnieuw.

### Bewerken en verwijderen vergrendelen

<img src="/img/docs-liturgy/liturgy-bloquear.png" alt="Bewerken en verwijderen vergrendelen" width="1280" height="800" loading="lazy">

### Liturgie wissen

<img src="/img/docs-liturgy/liturgy-apagar.png" alt="Liturgie wissen" width="1280" height="800" loading="lazy">
