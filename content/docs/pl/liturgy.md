---
title: 'Porządek nabożeństwa (Liturgia)'
description: 'Ułóż nabożeństwo w Liturgii PIANO LouvorJA: kategorie, elementy, godziny, notatki, projekcja, elementy zaplanowane, import, eksport i pomoc.'
nav_order: 15
platform: windows
reviewed_at: 2026-12-31
toc: true
translation_review: pending-native
---

# Porządek nabożeństwa (Liturgia)

Ekran **Liturgia** porządkuje przebieg nabożeństwa i uruchamia każdy punkt we właściwym czasie. Wszystko zapisuje się automatycznie na komputerze.

## Jak ułożyć porządek nabożeństwa?

1. Wybierz dzień na kartach lub **Własna** dla nabożeństwa specjalnego (utwórz je przez **Nowa własna liturgia**).
2. Kliknij **Dodaj kategorię/separator**, aby utworzyć kolejne bloki nabożeństwa.
3. W każdym bloku użyj **Dodaj podelement**.
4. Przeciągnij za uchwyt, aby zmienić kolejność.

Jeśli dzień jest pusty, a inny ma elementy, **Klonuj liturgię** skopiuje ten program.

<img src="/img/docs-liturgy/liturgy-visao-geral.png" alt="Liturgia nabożeństwa" width="1280" height="800" loading="lazy">

### Nowa kategoria/separator

<img src="/img/docs-liturgy/liturgy-categoria.png" alt="Nowa kategoria/separator" width="1280" height="800" loading="lazy">

## Jakie elementy mogę dodać?

| Grupa             | Typy                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| Podstawowe        | **Kategoria/Separator**, **Muzyka**, **Lista odtwarzania**, **Zaplanowane elementy**, **Notatki** |
| Media wewnętrzne  | **Dźwięk**, **Wideo**, **Obrazy**, **PDF**, **Prezentacje PPT**, **Inne**                         |
| Linki             | **YouTube/Vimeo/Inne**, **Strony/Media społecznościowe**                                          |
| Zasoby wewnętrzne | **Podkład muzyczny**, **Zegary i minutniki**, **Szkoła Sobotnia**, **Ogłoszenia i prezentacje**   |

Przy dodawaniu lub edycji elementu **Muzyka** przycisk **Importuj .slja** w oknie elementu importuje plik `.slja`. W aplikacji komputerowej można też przeciągać pliki na ekran.

<img src="/img/docs-liturgy/liturgy-itens.png" alt="Dodaj podelement" width="1280" height="800" loading="lazy">

## Jak pilnować godzin?

- Każda kategoria może mieć **Godzina rozpoczęcia** i **Godzina zakończenia**.
- W panelu **Podsumowanie wydarzenia** ustaw **Rzeczywisty początek** i **Planowany koniec**; aplikacja pokaże **Szacowany koniec**.
- Do odliczania służą **Rozpocznij odliczanie** i **Zatrzymaj odliczanie**.

<img src="/img/docs-liturgy/liturgy-horarios.png" alt="Podsumowanie wydarzenia" width="1280" height="800" loading="lazy">

## Gdzie zapisać notatki?

- W elemencie: pole **Notatki i szczegóły**.
- Dla dnia: **Ogólne notatki dnia** w panelu bocznym, dla zespołu.

<img src="/img/docs-liturgy/liturgy-aviso.png" alt="Ogólne notatki dnia" width="1280" height="800" loading="lazy">

## Jak uruchamiać i wyświetlać?

1. Użyj przycisków elementu. Dla muzyki: **Śpiewane**, **Podkład**, **Bez dźwięku** i **Tekst**.
2. Aby pokazać filmy, obrazy, PDF lub strony na dodatkowych ekranach, kliknij przycisk elementu; jeśli okno sterowania otworzy się bez projekcji, kliknij pomarańczowy przycisk ze strzałką. Prezentacje otwierają się od razu na ekranach albo, gdy wybrano inny program do prezentacji, w tym programie. Gdy wybrano zewnętrzny odtwarzacz wideo, filmy z komputera otwierają się w nim, bez okna sterowania.
3. Ukończony element (zwykle od razu po otwarciu) ma wyłączone przyciski otwierania. Aby użyć go ponownie, wybierz **Oznacz jako oczekujące**.

Przed nabożeństwem sprawdź ekrany, dźwięk i pliki. Filmy i strony online wymagają internetu, poza już pobranymi filmami.

### Wyświetl notatkę

<img src="/img/docs-liturgy/liturgy-projetar.png" alt="Wyświetl notatkę" width="1280" height="800" loading="lazy">

### Otwórz sterowanie obrazami

<img src="/img/docs-liturgy/liturgy-controle.png" alt="Otwórz sterowanie obrazami" width="1280" height="800" loading="lazy">

### Oznacz jako ukończone

<img src="/img/docs-liturgy/liturgy-concluir.png" alt="Oznacz jako ukończone" width="1280" height="800" loading="lazy">

## Jak korzystać z elementów zaplanowanych?

1. Otwórz **Zaplanowane elementy** i użyj **Nowy harmonogram**.
2. Wpisz treść dla każdej daty lub użyj **Wklej kwartał**. **Provai e Vede (pobierz kwartał)** pobiera filmy Provai e Vede (wymaga internetu).
3. W liturgii dodaj element **Zaplanowane elementy**: treść dla daty zostanie wybrana automatycznie.

<img src="/img/docs-liturgy/liturgy-agendados.png" alt="Zaplanowane elementy" width="1280" height="800" loading="lazy">

## Jak importować i eksportować?

- **Eksportuj liturgię** zapisuje tydzień (dni, liturgie dodatkowe i notatki) w pliku `.json`. Pliki multimedialne z komputera nie są dołączane.
- **Importuj liturgię** otwiera ten `.json`. Jeśli są już elementy, wybierz **Zastąp** lub **Dodaj**.
- **Importuj .ja** pobiera liturgię ze starego LouvorJA (plik `.ja`). Przy powtórzeniach wybierz **Nadpisz dni** lub **Zachowaj i dodaj nowe**.
- **Importuj zaplanowane elementy** czyta pliki XML elementów zaplanowanych ze starego LouvorJA: najpierw kategorie, potem elementy.

<img src="/img/docs-liturgy/liturgy-importar.png" alt="Importuj liturgię" width="1280" height="800" loading="lazy">

## Jak zyskać miejsce na ekranie?

Panel boczny (podsumowanie, godziny i notatki) jest na początku ukryty. Użyj przycisku ze strzałką z boku: **Pokaż podsumowanie i notatki** otwiera panel, a **Ukryj podsumowanie i notatki** go zamyka. Aplikacja zapamiętuje wybór.

<img src="/img/docs-liturgy/liturgy-painel.png" alt="Pokaż podsumowanie i notatki" width="1280" height="800" loading="lazy">

## Skróty klawiszowe

| ⌨            | Liturgia nabożeństwa                     |
| ------------ | ---------------------------------------- |
| `Ctrl+4`     | Liturgia nabożeństwa                     |
| `Esc`        | ESC kończy projekcję                     |
| `Ctrl+Alt+P` | Ctrl+Alt+P przełącza z ekranem operatora |

## Co, jeśli coś pójdzie źle?

- Ekran **Pusta liturgia**: sprawdź wybrany dzień i najpierw dodaj **Kategoria/Separator**.
- Aby zapobiec zmianom w trakcie nabożeństwa, użyj **Zablokuj edycję i usuwanie**; **Odblokuj edycję i usuwanie** odblokowuje.
- Usuwanie i **Wyczyść liturgię** wymagają potwierdzenia i nie da się ich cofnąć. Przed dużymi zmianami wyeksportuj kopię.
- Nie znaleziono pliku (liturgia z innego komputera): edytuj element i wybierz plik ponownie.

### Zablokuj edycję i usuwanie

<img src="/img/docs-liturgy/liturgy-bloquear.png" alt="Zablokuj edycję i usuwanie" width="1280" height="800" loading="lazy">

### Wyczyść liturgię

<img src="/img/docs-liturgy/liturgy-apagar.png" alt="Wyczyść liturgię" width="1280" height="800" loading="lazy">
