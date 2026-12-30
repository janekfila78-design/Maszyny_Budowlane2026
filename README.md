# Maszyny Budowlane 2026 — UDT Trainer

Mobilna aplikacja PWA do nauki pytań teoretycznych oraz przygotowania do części praktycznej egzaminów operatorów. Działa offline i zapisuje postępy lokalnie.

**Aplikacja online:** https://janekfila78-design.github.io/Maszyny_Budowlane2026/

## Wersja bieżąca: 8.3.0 — Przebudowa ADHD, wózki I/II WJO, Bliźniaki i miękki timer

### Moduły i baza pytań (2901 pytań)

| Moduł | Pytań |
|---|---:|
| Żurawie wieżowe i szybkomontujące | 949 |
| Koparki jednonaczyniowe | 402 |
| Koparkoładowarki | 385 |
| Ładowarki | 362 |
| Wózki widłowe II WJO (w tym 290 z rysunkiem) | 527 |
| Wózki specjalizowane I WJO (w tym 74 z rysunkiem) | 276 |
| **Razem** | **2901** |

Klucze odpowiedzi wózków weryfikowano krzyżowo w dwóch niezależnych źródłach (II WJO: zgodność 525/527, I WJO: 276/276; dwa sporne pytania II WJO rozstrzygnięte przepisami). Rysunki pytań są osadzone offline w aplikacji.

### Przebudowa ADHD (8.0.0–8.3.0)

Krótkie, bodźcujące sesje dla głowy, która szybko traci koncentrację przy suchej nauce:

- **⚡ Błyskawica** — 10 pytań z timerem, dźwiękiem i wibracją; najpierw czas na przeczytanie pytania i odpowiedzi (proporcjonalny do długości tekstu), pytania z diagramem minimum 60 s,
- **👯 Bliźniaki** — 5 par podobnych pytań (A, potem bliźniak B), automatyczne wykrywanie par, podświetlone słowo kotwicy i raport rozróżniania,
- **👹 Boss działu** — 20 pytań z najsłabszego działu, pasek HP zbijany dobrymi odpowiedziami,
- **🩹 Naprawa błędów** — błędne pytanie wraca po 3 innych, aż zostanie pokonane 2 razy,
- **🧗 Trudne pytania** — osobna pula z czystych błędów, „pijawek” (4+ błędów, skuteczność <60%) i najniższej skuteczności, z wyjaśnieniem krok po kroku,
- **kalibracja pewności** — przed odpowiedzią: Pewny / Waham się / Strzał; czysty błąd (pewny + źle) wraca w SRS szybciej i dostaje wyjaśnienie granicy,
- **serie i mnożnik punktów ×1–×5**, HUD sesji z punktami, serią i timerem,
- **głos** — czytanie pytań i odpowiedzi na głos (synteza mowy pl-PL) oraz odpowiadanie głosem A/B/C/D tam, gdzie przeglądarka wspiera rozpoznawanie mowy,
- **miękki timer** (domyślnie włączony) — po czasie pytanie zostaje, bez kary i bez punktów za szybkość; timer twardy liczy timeout osobno, nie jako błąd wiedzy,
- **diagram na pełny ekran** z zoomem (przyciski +/−, reset, pinch, przeciąganie, dwuklik); timer pauzuje się podczas zoomu,
- **twardy stop po 3 błędach z rzędu** — przerwa i świadome kontynuowanie albo koniec sesji bez kary,
- **zbiorowy raport dla Muse** — ostatnie 7 dni albo ostatnie 5/10/20 sesji ze wszystkich modułów: skuteczność ogólna i działów, czyste błędy, kalibracja pewności, serie, timeouty, trend i rekomendacja następnej sesji, kopiowalny jednym przyciskiem.

### Pozostałe najważniejsze funkcje
- wspólny model SRS i inteligentne powtórki,
- trener odpowiedzi ustnej z nagrywaniem i lokalną analizą,
- zadania obsługowe i technologiczne,
- Akademia Operatora z grami proceduralnymi,
- egzamin próbny 1:1 oraz symulator egzaminu teoretycznego UDT — 15 losowych pytań, 30 minut, zaliczenie od 11 poprawnych (maks. 4 błędne), bez podpowiedzi w trakcie,
- jeden wspólny Mentor dla teorii, obsługi, technologii i gier,
- rozbudowana sekcja „O co tu chodzi?” zamiast pustego „Dlaczego?”,
- tryb „Obsługa codzienna” — krótkie sesje tylko z pytań o oględziny, czynności przed/w trakcie/po pracy, dziennik i usterki,
- hamulec frustracji — po 3 błędach z rzędu propozycja przerwy z wyjaśnieniami ostatnich błędów,
- mapa słabych punktów — najczęściej mylone pytania i sesja „Ćwicz tylko te”,
- karty OTC — 21 czynności obsługi technicznej codziennej z wytycznych UDT egzaminu praktycznego na żurawie wieżowe i szybkomontujące: losowanie jak komisja, wzorzec krok po kroku, formułka do komisji i samoocena w SRS,
- tryby działowe — każdy dział teorii (ta sama klasyfikacja co Mentor) ma własną sesję 10/20/30 pytań, skuteczność, liczbę błędów i oznaczenie najsłabszego działu; działa we wszystkich modułach, a dział o małej puli (<5 pytań w module, np. hydraulika u żurawi) jest oznaczony „mała pula” i nie jest wskazywany jako najsłabszy,
- symulator komisji OTC — losowa czynność, timer, odpowiedź bez poprawy, dopytania komisji i wynik na końcu,
- nagrywanie odpowiedzi ustnej OTC — Web Speech API i analiza kluczowych elementów karty, z ręcznym wpisywaniem jako fallbackiem,
- plan do powtórki egzaminu — data terminu, dzienny cel pytań i kart OTC rozłożony na dni do egzaminu z priorytetem słabości,
- Centrum PRO — szybkie sesje, plan na czas, misje dnia, prognoza SRS, mapa działów, fiszki, pewność odpowiedzi, wyszukiwarka PRO, Pomodoro, dostępność oraz kopie wszystkich modułów,
- Mega PRO — pułapki pewności, egzaminy tematyczne, pudełka Leitnera, podpowiedź i eliminacja w sesji, odpowiedź głosem, auto-czytanie, kalendarz nauki, eksport Anki, kalendarz SRS .ics, arkusz egzaminacyjny do druku i raport tygodniowy,
- ULTRA — checklista obsługi codziennej z usterkami, sprint liczb z głowy, sprint prawda/fałsz, przyczyny błędów, raport po sesji, pełna i szyfrowana kopia danych, karty ustne ładowarek, wyjaśnienia konkretne dla pytań (bez ogólnego fallbacku).

## Uruchomienie
Rozpakuj pliki i otwórz `index.html`. Pełne funkcje PWA, aktualizacje i mikrofon najlepiej działają przez HTTPS, np. GitHub Pages.

## Historia wersji
Historia 1.x–4.x została odtworzona z zachowanych informacji projektowych; dla części drobnych wydań nie zachował się pełny changelog.

### 1.0
- pierwsza działająca baza pytań,
- podstawowy test jednokrotnego wyboru.

### 1.x
- poprawki treści i obsługi pytań,
- pierwsze statystyki sesji.

### 2.0–2.01
- rozwój wersji paczkowej ZIP,
- kolejne poprawki interfejsu i baz pytań.

### 3.0
- przejście do samodzielnej aplikacji HTML,
- wygodniejsze uruchamianie w przeglądarce.

### 3.1
- rozbudowana lista/baza pytań i nawigacja po materiale.

### 4.0 alpha
- eksperymentalna większa przebudowa,
- wersja niestabilna; część zmian nie weszła do wydania głównego.

### 5.0–5.2
- połączenie modułów maszyn w jedną aplikację,
- PWA i tryb offline,
- statystyki, notatki, ulubione, osiągnięcia i inteligentne powtórki,
- Asystent Nauki i pierwsze wyjaśnienia odpowiedzi.

### 5.3.0 — porządkowanie SRS
- jeden kanoniczny SRS w `state.stats`,
- migracja starego modelu bez kasowania postępów,
- wspólny pipeline obsługi odpowiedzi zamiast kolejnych nakładek na `choose()`.

### 5.4.0 — trening ustny
- 29 kart obsługowych dla koparki jednonaczyniowej kl. I,
- 30 kart dla koparkoładowarki kl. III,
- schemat odpowiedzi i samoocena połączona z SRS.

### 5.5.0 — Voice AI
- nagrywanie i odtwarzanie odpowiedzi,
- transkrypcja Web Speech API,
- lokalna analiza kompletności, wynik 0–100% i pytania uzupełniające.

### 5.6.0 — Oral Examiner
- postęp zadanie X/Y,
- statusy Umiem / Ćwiczę / Do powtórki,
- losowanie, timer, statystyki i do trzech dopytań egzaminatora.

### 6.0.0 — Akademia Operatora
- siedem modułów Akademii,
- zadania technologiczne w języku technicznym i prostym,
- gry: klikana kolejność, brakujący krok, znajdź błąd i sprint,
- statystyki, osiągnięcia i egzamin 1:1.

### 6.1.0 — Mentor 2.0
- jeden Mentor analizujący wszystkie moduły ABC oraz Akademię,
- wspólny wskaźnik gotowości do egzaminu,
- słabe działy teorii i automatyczny plan dnia,
- przyciski uruchamiające zalecany trening,
- sekcja „O co tu chodzi?” z: wersją po ludzku, zasadą, technicznym wyjaśnieniem, przykładem, eliminacją odpowiedzi, pułapką i hasłem do zapamiętania,
- aktualizacja wersji oraz cache PWA.

### 6.2.0 — Aktywny Mentor
- duży, kolorystyczny wskaźnik gotowości do egzaminu,
- historia gotowości i porównanie z poprzednim dniem,
- konkretny plan dnia z liczbą pytań i zadań,
- klikalne słabe działy uruchamiające dopasowaną sesję,
- przycisk „Kontynuuj naukę” na pulpicie i ekranie Mentora,
- bardziej konkretne wyjaśnienia: zasada, przykład praktyczny, pułapka oraz powody odrzucenia odpowiedzi.

### 7.9.1 — ULTRA: wszystkie pomysły naraz
- ekran ULTRA: pijawki, miks przeplatany działami, pułapki językowe, przyczyny błędów, plan wyrównania backlogu SRS,
- sprint liczb z głowy i sprint prawda/fałsz,
- pełna i szyfrowana kopia danych (AES-GCM), raport ULTRA po sesji,
- wyjaśnienia konkretne dla wszystkich ówczesnych 2098 pytań, bez ogólnego fallbacku.

### 7.9.2–7.9.3 — wyjaśnienia i weryfikacja bazy żurawi
- odpowiedzi złożone bez szablonowych wyjaśnień, każde wyjaśnienie nazywa odrzucone warianty konkretnego pytania,
- baza żurawi (949 pytań) porównana z PDF pytań egzaminacyjnych UDT, uzupełnione ucięte odpowiedzi.

### 8.0.0 — Przebudowa ADHD
- panel ADHD: Błyskawica, Boss działu, naprawa błędów, trudne pytania,
- kalibracja pewności Pewny / Waham się / Strzał i czyste błędy,
- głos (czytanie i odpowiadanie), serie i mnożnik ×1–×5,
- twardy stop po 3 błędach z rzędu, raport po sesji dla Muse.

### 8.1.0 — Wózki widłowe I WJO i II WJO
- nowy moduł II WJO: 527 pytań, w tym 290 z rysunkiem,
- nowy moduł I WJO: 276 pytań, w tym 74 z rysunkiem,
- klucze weryfikowane krzyżowo w dwóch źródłach, rysunki offline.

### 8.2.0 — Zbiorowy raport dla Muse
- raport z ostatnich 7 dni albo ostatnich 5/10/20 sesji ze wszystkich modułów,
- skuteczność działów, czyste błędy, kalibracja, serie, timeouty, trend i rekomendacja.

### 8.3.0 — Bliźniaki i miękki timer
- tryb Bliźniaki: 5 par podobnych pytań, słowo kotwicy, raport rozróżniania,
- Błyskawica: czas na czytanie proporcjonalny do długości, diagramy minimum 60 s,
- diagram na pełny ekran z zoomem i pauzą timera,
- miękki timer domyślnie: po czasie bez kary; timeout twardy liczony osobno, nie jako błąd wiedzy.

## Prywatność
Postęp i nagrania pozostają lokalnie w przeglądarce. Opcjonalna synchronizacja korzysta z prywatnego GitHub Gista skonfigurowanego przez użytkownika.

## Ważne
Aplikacja wspiera naukę, ale nie zastępuje instrukcji konkretnej maszyny, zajęć praktycznych ani oceny instruktora.
