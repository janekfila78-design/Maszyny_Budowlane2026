## 8.3.0 — Bliźniaki i timer, który nie zjada dobrych odpowiedzi

- Nowy tryb ADHD „👯 Bliźniaki”: 5 par podobnych pytań (A, potem bliźniak B), automatyczne wykrywanie par po podobieństwie treści i różnicach odpowiedzi, podświetlone słowo kotwicy, wyjaśnienie kotwicy po parze i raport rozróżniania. Ręcznie zweryfikowana para żurawi 670/671: przeciążenie powyżej 100% = czerwona + ciągły, ostrzeżenie 90–95% = żółta + przerywany.
- Błyskawica: najpierw czas na przeczytanie pytania i odpowiedzi, proporcjonalny do długości tekstu; pytania z diagramem minimum 60 s.
- Diagram na pełny ekran z zoomem (+/−, reset, pinch, przeciąganie, dwuklik); timer pauzuje się podczas zoomu.
- Timer miękki jako opcja domyślnie włączona: po czasie pytanie zostaje, bez kary i bez punktów za szybkość/mnożnika. Timer twardy: timeout liczy się osobno w statystykach i raportach, nie jako błąd wiedzy, nie do SRS i nie do twardego stopu.
- Przyciski pewności Pewny / Waham się / Strzał bez zmian. Pytania, klucze, postępy, SRS i ustawienia zachowane; nowe dane addytywnie w state.adhd.

## 8.2.0 — Zbiorowy raport dla Muse

- Zbiorowy raport ADHD dla Muse z ostatnich 7 dni albo ostatnich 5/10/20 sesji, kopiowalny jednym przyciskiem z panelu ADHD i gotowy do wklejenia na czacie.
- Raport łączy sesje ze wszystkich modułów i pokazuje zakres dat, liczbę sesji, moduły, sumę pytań, skuteczność ogólną i działów, czyste błędy, kalibrację pewności, serie, maks. błędy z rzędu, timeouty, ukończenia/przerwania, czas sesji, trend względem poprzedniego okresu i jedną rekomendację następnej sesji.
- Nowe sesje zapisują addytywnie moduł, pewność, działy i szczegóły czystych błędów; starsze sesje bez tych szczegółów są wliczane do wyniku ogólnego z wyraźną uwagą w raporcie.
- Pojedynczy raport sesji, tradycyjne pobieranie raportu, pytania, postępy, statystyki, SRS i ustawienia bez zmian.

## 8.1.0 — Wózki widłowe I WJO i II WJO
- Nowy moduł „Wózki widłowe II WJO”: 527 pytań z oficjalnej bazy UDT zaktualizowanej 20.11.2026 (PDF cz. 1/2 i 2/2 z 10.11.2026), w tym 290 pytań z rysunkiem. Treść pytań i odpowiedzi zweryfikowana z PDF UDT (527/527 pytań, 2108/2108 wariantów).
- Nowy moduł „Wózki specjalizowane I WJO” (wysięgnik oraz operator podnoszony wraz z ładunkiem): 276 pytań, w tym 74 z rysunkiem.
- Klucze odpowiedzi weryfikowane krzyżowo w dwóch niezależnych źródłach: II WJO zgodność 525/527, I WJO 276/276. Dwa sporne pytania II WJO rozstrzygnięte przepisami: pyt. 71 „co 60 dni” (załącznik nr 2 do rozporządzenia UTB, poz. 34) i pyt. 208 „plastikowych kart identyfikacyjnych”.
- Rysunki osadzone offline w aplikacji (255 unikalnych diagramów WebP, deduplikacja po treści), działają we wszystkich trybach, w tym ADHD 8.1.0, egzaminie próbnym 15 pytań / 30 min / zaliczenie od 11/15, SRS i raporcie dla Muse.
- Osobne postępy modułów wózków; żurawie, koparki, koparkoładowarki i ładowarki bez zmian.

## 8.0.0 — Przebudowa ADHD: bodźce, kalibracja pewności i twarde stop
- Nowy panel „⚡ ADHD 8.0” na Starcie i HUD w sesji: punkty, seria, mnożnik ×1–×5, timer, przyciski głosu oraz wyłączniki dźwięku i wibracji.
- ⚡ Błyskawica: 10 pytań, timer na pytanie (10/15/20/30/45 s), natychmiastowy dźwięk i wibracja; timeout liczy się jako błąd z wyjaśnieniem.
- 👹 Boss działu: 20 pytań z najsłabszego działu, pasek HP 15; dobra odpowiedź −1 HP, seria 3+ −2 HP.
- 🩹 Naprawa błędów jako gra: błędne pytanie wraca po 3 innych, aż zostanie pokonane 2 razy (limit wstawień w sesji, żeby sesja się nie zapętliła).
- 🧗 Trudne pytania: osobna pula z czystych błędów, pijawek (4+ błędów, <60%) i najniższej skuteczności; po błędzie wyjaśnienie krok po kroku.
- Kalibracja pewności: punkty osobno za Pewny/Waham się/Strzał; czysty błąd (pewny + źle) oznaczany, wraca w SRS szybciej (termin na teraz, poziom maks. 1, wyższa waga doboru) i dostaje wyjaśnienie granicy, np. ciąg 3–5–10–15–30 m dla linii napowietrznych.
- Wyjaśnienie po błędzie w jednym zdaniu plus mnemotechnika tam, gdzie wynika z treści pytania.
- Głos: czytanie pytania i odpowiedzi (synteza mowy pl-PL, opcjonalnie automatycznie) oraz odpowiadanie głosem A/B/C/D tam, gdzie przeglądarka wspiera rozpoznawanie mowy; bez wsparcia jasny fallback do klikania.
- Twardy stop po 3 błędach z rzędu w sesjach ADHD: przerwa 2 minuty (woda, ruch), świadome kontynuowanie po zaznaczeniu przerwy albo koniec sesji bez kary.
- Raport po sesji: wynik, punkty, serie, kalibracja, czyste błędy, postęp działów przed/po oraz „Kopiuj raport dla Muse” z błędami, pewnością i działami.
- Pomiar skuteczności: sesje ADHD zapisywane w state.adhd.sessions i porównywane z sesjami sprzed przebudowy (wynik, błędy z rzędu, dokończenie, czas, kalibracja); bez werdyktu przy małej liczbie sesji.
- Treść pytań, klucze odpowiedzi, postępy, SRS i ustawienia bez zmian; nowe dane addytywnie w state.adhd. Wersja w tytule/nagłówku/stopce ujednolicona do 8.0.0.

## 7.9.3 — Weryfikacja bazy żurawi z PDF pytań egzaminacyjnych
- Porównano moduł żurawi (949 pytań) z PDF „Pytania egzaminacyjne — żurawie wieżowe i szybkomontujące” (949 pytań, naprawione kodowanie fontów): treść i warianty zgodne, PDF nie oznacza klucza poprawnej odpowiedzi.
- Pyt. 343: uzupełniono uciętą odpowiedź d o „wyłącznika krańcowego mechanizmu zmiany wysięgu” (też w correctText).
- Pyt. 579: uzupełniono uciętą odpowiedź d o „właściwego kierunku” (też w correctText).
- Pyt. 536: poprawiono „kabinieoperatora” na „kabinie operatora”; pyt. 877, 893, 901, 929, 937: symbol „a” poprawiono na „α”.

## 7.9.2 — Wyjaśnienia konkretne, nie szablonowe
- Odpowiedzi złożone (120 pytań żurawi, np. pyt. 357 o zmianie wysięgu) nie dostają już szablonu „Tu nie wystarczy jeden wariant…”. Wyjaśnienie zaczyna się od mechanizmu/zasady z pytania, wymienia każdy składnik kompletu i nazywa wariant spoza kompletu wraz z powodem odrzucenia.
- Pyt. 357: wysięg zmienia wózek wodzaka na wysięgniku poziomym albo zmiana kąta wysięgnika wychylnego; jazda żurawia zmienia położenie całego żurawia, nie wysięg względem osi obrotu. Etykieta działu poprawiona na „Mechanizmy żurawia”.
- Każde z 2098 wyjaśnień nazywa teraz odrzucone warianty konkretnego pytania; definicje i pytania o udźwig zawierają treść pytania, dane liczbowe i powód odrzucenia pozostałych odpowiedzi.
- Audyt generatora: generyczne szablony „Tu nie wystarczy…”, „To pytanie sprawdza definicję pojęcia”, „Odpowiedź na pytanie…” — 0 wystąpień; odpowiedzi złożone bez uzasadnienia tematycznego — 0.
- Treść pytań, klucze odpowiedzi, SRS i postępy bez zmian.

## 7.9.1 — ULTRA: wszystkie pomysły naraz + wyjaśnienia bez fallbacku
- Wyjaśnienia: dodano kilkadziesiąt konkretnych reguł tematycznych (żurawie, roboty ziemne, BHP, ładowarki) — liczba pytań z ogólnym wyjaśnieniem „Odpowiedź na pytanie…” spadła z 344 do 0 we wszystkich modułach (2098 pytań).
- Nowy ekran „🛸 ULTRA”: pijawki (4+ błędów), miks przeplatany działami, pułapki językowe, przyczyny błędów z sesjami naprawczymi, plan wyrównania backlogu SRS, rekordy i elastyczny cel tygodniowy.
- Sprint liczb z głowy (wpisywanie wartości bez ABC) i sprint prawda/fałsz na pułapkach, z rekordami.
- Interaktywna checklista obsługi codziennej dla każdego modułu (kroki w kolejności, losowe usterki do wykrycia, druk), dziennik symulatora komisji OTC, cloze z liczbami formuły OTC oraz karty ustne dla ładowarek (6 kart).
- Raport ULTRA po każdej sesji: wynik, porównanie z poprzednią, przyczyny błędów, rozbicie na działy i przyciski „co dalej” (napraw błędy / SRS / kopiuj raport).
- Wyszukiwarka bez polskich znaków, zgłoszenia błędów pytań z eksportem, eksport kart ustnych/OTC, raport A4 na egzamin.
- Dostępność: ikony ✓/✗ przy odpowiedziach (nie tylko kolor), komunikaty aria-live, fokus na nagłówku panelu, preset placu budowy, druga szansa (błędne pytanie wraca w sesji), fuzz terminów SRS ±10% (opcjonalnie).
- Bezpieczeństwo danych: pełna kopia WSZYSTKIEGO (moduły, Akademia, daty egzaminów, plan dnia, preferencje; bez tokenu Gista) z podglądem i walidacją importu, kopia szyfrowana hasłem AES-GCM, kwarantanna uszkodzonego JSON zamiast cichej utraty postępu, ochrona zapisu przed pełną pamięcią, migawka i potwierdzenie przed pobraniem z Gista, przycisk usunięcia tokenu, pamięć trwała PWA, test integralności bazy.
- Skróty PWA w manifeście (SRS, symulator, OTC, ULTRA), leniwe obrazki pytań, usunięty duplikat obrazka w cache service workera.
- Treść pytań, klucze odpowiedzi i model SRS bez zmian; nowe dane w state.ultra.

## 7.8.1 — Poprawka zapisu notatki
- Naprawiono błąd „Cannot read properties of undefined (reading 'id')” przy otwieraniu Ustawień po zakończeniu sesji: zapis notatki sprawdza teraz, czy istnieje bieżące pytanie, i po cichu pomija zapis, gdy go nie ma.
- Autozapis notatki przy wejściu w Ustawienia/Synchronizację działa bez wyskakującego alertu i zapisuje tylko faktyczne zmiany; przycisk „Zapisz” przy pytaniu działa jak dotąd.
- Ta sama ochrona dodana do przycisku ulubionych (☆). Postępy, pytania i SRS bez zmian.

## 7.8.0 — Mega PRO: wszystkie pomysły
- Nowy ekran „🧨 Mega PRO” na Starcie (obok Centrum PRO): gotowość Mega, poziom XP, tempo odpowiedzi, termin egzaminu, wyzwanie tygodnia, odznaki Mega, kalendarz nauki 84 dni, trend sesji i porównanie wszystkich modułów.
- Nowe sesje: pułapki pewności, pewny-ale-źle, wolne pytania, szybkie strzały, liczby i limity, nigdy niepoprawne, prawie opanowane, nie widziane 7+/30+ dni, ruletka działu, duet najsłabszych działów, pytania z podpowiedzią, oflagowane, pytanie dnia i łagodny powrót po przerwie.
- Egzaminy tematyczne 15 pytań / 30 minut bez podpowiedzi: najsłabszy dział, własne błędy, liczby i limity, rysunki. Pudełka Leitnera 0–6 jako osobne sesje SRS.
- Narzędzia w sesji nauki: podpowiedź (odrzuca jedną błędną odpowiedź), tryb eliminacji (skreślanie), flaga „do sprawdzenia”, odpowiedź głosem A/B/C/D, minutnik pytania 30/60 s, szablon notatki (skojarzenie / pułapka / liczba), skróty H/X/G.
- Wygląd i wygoda: auto-czytanie pytań, tempo lektora, tryb fokus, wielkie przyciski odpowiedzi, tryb jednej ręki, sepia, czytelny tekst, przypomnienie o nauce na Starcie.
- Eksporty Mega: karty Anki TSV (błędy/trudne/ulubione/cała baza), ściąga liczb i limitów do druku, arkusz egzaminacyjny z kluczem, kalendarz powtórek SRS .ics, raport tygodniowy Markdown, udostępnianie postępu i lista oflagowanych pytań.
- Automatyczna migawka bezpieczeństwa raz w tygodniu i przypomnienie o kopii zapasowej. Treść pytań, klucze, SRS i postępy bez zmian; nowe dane w state.mega i preferencjach globalnych.

## 7.7.0 — Centrum PRO: maksymalna warstwa nauki
- Nowy ekran „🚀 Centrum PRO” na Starcie: pokrycie bazy, skuteczność, opanowanie, symulatory, cel dnia i seria w jednym miejscu.
- Szybkie sesje: Mikro 5, Sprint 10, powtórki SRS, naprawa błędów, nowe 15, słabości, rysunki, ulubione+notatki, przed snem, maraton 50, ostatnie błędy i symulator UDT; plan sesji na 5/15/30/60 minut z mieszanką SRS + błędów + nowych.
- Misje na dziś, prognoza powtórek SRS na 7 dni, mapa działów od najsłabszego z sesją działu jednym stuknięciem oraz lista gotowości egzaminacyjnej.
- Fiszki bez ABC (odpowiedź w głowie/na głos, odsłonięcie, Umiem/Jeszcze nie, przejście do ABC) — bez psucia statystyk ABC.
- Pewność odpowiedzi w sesji (Pewny / Waham się / Strzał) z kalibracją skuteczności i dziennikiem ostatnich błędów.
- Wyszukiwarka PRO: pytania, odpowiedzi i notatki, filtr działu, sortowanie po skuteczności/błędach.
- Pomodoro 25/15/5 z powiadomieniami, blokada wygaszania ekranu, czytanie pytania na głos, skróty klawiaturowe 1–4/A–D, Enter, F, R.
- Dostępność: rozmiar czcionki, wyższy kontrast, mniej animacji, wibracja/dźwięk po odpowiedzi, widoczny fokus.
- Kopie: eksport/import WSZYSTKICH modułów jednym plikiem, migawki bezpieczeństwa (ostatnie 3, automatyczna przed importem), statystyki CSV, notatki Markdown i drukowana ściąga słabości (30 pytań).
- Treść pytań, poprawne odpowiedzi, model SRS i zapisane postępy bez zmian; nowe dane PRO zapisują się osobno w state.super.

## 7.6.3 — Baza pytań: filtr „W trakcie” i pełna lista
- W filtrze statusu Bazy dodano brakującą opcję „W trakcie” (żółta kropka, status `learning`) — zgodnie z legendą: opanowane, w trakcie, trudne, nieprzerobione.
- Lista Bazy nie ucina już wyników do pierwszych 300: pokazuje porcje po 100 z licznikiem „Pokazano X z Y” oraz przyciskami „Pokaż więcej” i „Pokaż wszystkie”, więc da się dojść do każdego pytania (np. wszystkich 949 żurawiowych).

## 7.6.2 — Wyjaśnienia dopasowane do treści pytania
- Klasyfikacja działu wyjaśnienia oparta na treści pytania (nie na błędnych odpowiedziach) — koniec wyjaśnień o podwieszaniu ładunku przy pytaniach o mechanizmy, klin odłamu czy gaszenie pożaru.
- Nowa warstwa konkretnych wyjaśnień tematycznych: mechanizmy i zabezpieczenia żurawia (m.in. zerwanie liny wodzącej — pyt. 352), diagram udźwigu z odejmowaniem osprzętu, zawiesia i kąt cięgien (max 120°), wiatr i pozycja wolnowiatrowa, podnoszenie osób, praca kolizyjna, pierwsza pomoc i AED, linie elektroenergetyczne, klin odłamu i wykopy, ROPS/FOPS, dokumenty (IBWR/BIOZ/instrukcja), układy maszyn ziemnych i technologia robót.
- Szablony działów odwołują się do konkretnego pytania zamiast ogólnych formułek.

## 7.6.1 — Naprawy po teście przeglądarkowym + mała pula działu
- Symulator egzaminu i przycisk „Zakończ” działają bez okien potwierdzenia, które potrafiły blokować kliknięcie. Tryb „Egzamin” w Nowej sesji ABC to ten sam symulator UDT: 15 pytań, 30 minut, zaliczenie od 11/15, bez podpowiedzi w trakcie.
- Centralna obsługa ekranów: zamknięcie wyboru modułu wraca na Start (koniec pustego ekranu), ekrany nie doklejają się pod spodem, widok startuje od góry, a dolna nawigacja podświetla aktualny ekran (Start/Baza/Nauka/Postęp/Więcej) i nie zasłania przycisków sesji.
- „Dlaczego inne są złe?” w sesji zawsze rozwija się w miejscu odpowiedzi (wcześniej trafiało do ukrytego panelu podglądu pytania z Bazy).
- Diagnostyka: baza żurawi ma 310 ilustracji (było błędnie 309).
- Dział ze 100% skuteczności i bez błędów nie jest już „najsłabszy”, a plan dnia i Mentor od razu aktualizują dział po błędnej odpowiedzi. Gotowość jest wygładzona (mała próba nie robi skoków) i identyczna na Starcie i w Statystykach.
- „Zrobione dziś” liczy odpowiedzi z bieżącego dnia także przed zakończeniem sesji; kalendarz aktywności opisuje osobno aktywność i zakończone sesje.
- Podgląd pytania w Bazie nie zdradza poprawnej odpowiedzi (osobny przycisk odsłonięcia) i nie liczy się do postępu. Poprawna odpowiedź w każdej sesji liczy się do postępu słabości, a „Najtrudniejsze” pokazują tylko pytania z błędami, od najniższej skuteczności.
- Symulator komisji OTC: analiza dopiero w wyniku końcowym (bez przycisku analizy w trakcie), a jedno zdanie nie daje już wyniku „kompletna” — analiza wymaga kilku trafionych elementów wzorca i pokazuje, co rozpoznano.
- Plan egzaminu: zapis pustej daty pokazuje walidację zamiast „Termin usunięty”. Karty OTC i ustne przed pierwszą oceną mają neutralny status „Jeszcze nie ćwiczona”.
- Poprawki treści i UX: odmiana liczebników (1 pytanie/dzień/próba/błąd), nagłówek Akademii bez zdublowanej wersji, „ze zwolnieniem hamulca”.
- Działy o bardzo małej puli w danym module (mniej niż 5 pytań, np. „Hydraulika i smarowanie” u żurawi wieżowych: 1 pytanie z 949) nie są już wybierane jako „najsłabszy dział” w Mentorze, na ekranie Start/gotowości, w planie dnia, w panelu Działów ani w planie do egzaminu — najsłabszy dział jest wybierany spośród działów z sensowną pulą (jak dotychczas min. 2 próby, najniższa skuteczność). Gdy żaden taki dział nie ma jeszcze danych, działa dotychczasowe zachowanie awaryjne.
- Mały dział nadal jest widoczny w panelu Działów z oznaczeniem „mała pula” i liczbą pytań, a jego sesja nadal działa (ograniczona do liczby pytań w puli). Jeśli plan dnia miał już zamrożony taki dział, a istnieje słabszy dział z sensowną pulą, plan przełącza się na niego.
- Treść pytań, poprawne odpowiedzi, SRS i zapisane postępy bez zmian.

## 7.6.0 — Działy, symulator komisji OTC, plan do egzaminu
- Tryby działowe (przycisk „📚 Działy” na ekranie Start): lista wszystkich działów teorii z liczbą pytań, przerobionymi, skutecznością i błędami oraz oznaczeniem najsłabszego działu z szybką sesją na górze. Każdy dział ma sesję 10/20/30 pytań (najpierw zaległe, mylone i nowe wg SRS), a ekran wyniku pokazuje podsumowanie działu i przycisk „Jeszcze 20 z tego działu”. Klasyfikacja ta sama co Mentor/gotowość/plan dnia (mentorCategory), więc działa we wszystkich modułach: żurawie, koparki, koparkoładowarki i ładowarki.
- Symulator komisji OTC: losowa czynność z 21 kart, timer 3 minuty, odpowiedź zatwierdzana bez poprawy, potem 2–3 dopytania komisji (po 1 minucie, z banku dopytań każdej karty i o brakujący element odpowiedzi), wynik na końcu z analizą, wzorcem i samooceną w SRS. Historia symulacji zapisywana lokalnie.
- Nagrywanie odpowiedzi ustnej OTC na karcie i w symulatorze: Web Speech API (transkrypcja pl-PL) plus nagranie audio do odsłuchania, analiza kluczowych elementów karty tym samym silnikiem co trener ustny (wykryte/brakujące elementy). Gdy rozpoznawanie mowy lub mikrofon niedostępne — ręczne wpisanie odpowiedzi z tą samą analizą.
- Plan do powtórki egzaminu (przycisk „📅 Plan do egzaminu”): ustawienie daty terminu wprost w panelu (przeterminowany termin zachęca do aktualizacji), dzienny cel pytań i kart OTC policzony z zaległości SRS, pytań mylonych, nieprzerobionych i nieopanowanych kart OTC, priorytety, rozpiska najbliższych dni, sesja na dziś dobrana z priorytetem słabości i najsłabszego działu oraz postęp pokrycia bazy i kart OTC.
- Symulator egzaminu teoretycznego poprawiony do parametrów UDT: 15 losowych pytań (było 30), 30 minut, zaliczenie od 11/15 poprawnych, maks. 4 błędne (był próg 75%), wynik pokazuje liczbę błędów względem limitu, a licznik poprawnych i skuteczności jest ukryty w trakcie (bez podpowiedzi).
- Treść pytań, poprawne odpowiedzi i zapisane postępy bez zmian.

## 7.5.0 — Karty OTC z wytycznych UDT
- Nowy moduł „Karty OTC (21)” (przycisk na ekranie Start i w panelu obsługi codziennej, moduł żurawi): 21 kart odpowiadających punktom 1–21 części pierwszej egzaminu praktycznego z wytycznych UDT dla żurawi wieżowych i szybkomontujących (wydanie 2, 31.03.2021) — dokumentacja, oznakowanie, hak i zblocze, cięgno nośne, wyłączniki krańcowe, kleszcze przeciwwiatrowe, połączenia konstrukcji, posadowienie, rozstawienie, sterowanie i STOP, próby hamulców z ładunkiem, pozycja wolno wiatrowa, blokada „zerowa” i czynność z instrukcji eksploatacji.
- Każda karta: cel, wykonanie krok po kroku, kryteria zaliczenia, typowe błędy, gotowa formułka do komisji i powiązane pytania z bazy żurawiowej.
- Tryb „Losuj czynność OTC” jak komisja: najpierw odpowiedź na głos, potem wzorzec. Samoocena Umiem/Ćwiczę/Do powtórki zapisuje się lokalnie i korzysta z tego samego SRS co karty ustne.
- Treść pytań, poprawne odpowiedzi i zapisane postępy bez zmian.

## 7.4.0 — Obsługa codzienna, hamulec frustracji, mapa słabych punktów
- Nowy tryb „Obsługa codzienna” (przycisk na ekranie Start): krótkie sesje 10/20/30 pytań tylko o oględziny, czynności przed/w trakcie/po pracy, dziennik konserwacji, usterki i obowiązki obsługującego. W bazie żurawi pula liczy 82 pytania dobrane z istniejącej bazy; najpierw zaległe, mylone i nowe. Odpowiedzi zapisują się do SRS jak w zwykłej nauce. Z panelu można też przejść do kart ustnych obsługi.
- Hamulec frustracji: po 3 błędnych odpowiedziach z rzędu w sesji nauki aplikacja pokazuje wyjaśnienia ostatnich błędów i proponuje przerwę 2 minuty, dalsze ćwiczenie albo zakończenie sesji. Licznik resetuje się po poprawnej odpowiedzi; hamulec można wyłączyć w panelach obsługi codziennej i mapy słabych punktów.
- Mapa słabych punktów (przycisk na ekranie Start): top 20 najczęściej mylonych pytań z liczbą błędów, skutecznością i postępem słabości, przycisk „Ćwicz tylko te” uruchamia sesję z tych pytań w ramach treningu słabości i SRS.
- Ekran wyniku sesji obsługi codziennej i mapy pokazuje podsumowanie z przyciskiem kolejnej sesji.
- Treść pytań, poprawne odpowiedzi, SRS, Mentor i zapisane postępy bez zmian.

## 7.3.0 — Wyjaśnienia, które tłumaczą, dlaczego inne odpowiedzi są złe
- Każda błędna odpowiedź ma teraz własny powód odrzucenia wynikający z jej treści: odpowiedź częściowo prawdziwa (składnik odpowiedzi złożonej), zły komplet („wszystkie”/„a i b”), wartość za duża/za mała z jednostką, inna osoba lub instytucja (operator/konserwator/inspektor UDT/hakowy/sygnalista), inny dokument, inny termin, odwrócona zasada, odpowiedź za kategoryczna („zawsze/nigdy”) albo za wąska („tylko”).
- Naprawiono fałszywe „odwraca warunek”: wykrywanie negacji łapało „nie” wewnątrz słów (np. „konserwatora”), a prawdziwe składniki odpowiedzi złożonych były opisywane jako błędne.
- Pytania o mechanizmy żurawia nie są już kategorią „Montaż”: nowa kategoria „Mechanizmy żurawia” (np. pyt. 658 — zmiana wysięgu przez kąt wysięgnika/wodzaka, a obrót, jazda i podnoszenie haka wysięgu nie zmieniają).
- Dodano reguły szczegółowe m.in. dla wysięgu, kleszczy wiatrowych, GNP, samopowrotności dźwigni, oględzin przed pracą, usterki na obsłudze codziennej, braku decyzji UDT i zaświadczenia z dowodem tożsamości.
- Treść pytań, poprawne odpowiedzi, SRS i Mentor bez zmian.

## 7.2.3 — Rysunek do pytania 294
- Pyt. 294 („rysunek w żurawiach z wyświetlaczem"): dodany brakujący rysunek (skala ogranicznika obciążenia 0–120%). Odpowiedź „wskazania ogranicznika obciążenia" jest poprawna.
- Pyt. 443 potwierdzone: RYS 3.

## 7.2.2 — Poprawki błędnych odpowiedzi w bazie (żurawie wieżowe)
- Pyt. 205: poprawna odpowiedź → „żurawie szynowe" (uprawnienia na żurawie wieżowe i szybkomontujące obejmują także szynowe).
- Pyt. 443 (komenda STOP): poprawna odpowiedź → RYS 3.
- Pyt. 598 (tabela prędkości podnoszenia): poprawna odpowiedź → „masa podnoszonego ładunku 1,5 t" (65 m/min przy pojedynczym opasaniu).
- Pyt. 715 (diagram udźwigu, 33 m / wysięgnik 55 m): poprawna odpowiedź → „3,80 t" (w tabeli 3080 kg; w bazie zapisane jako 3,80 — literówka).
- Dodano brakujący obrazek img/crane_q2_1c97b52ca0.webp (pyt. 735).

## 7.2.1 — Kolejka SRS z limitem, uczciwszy wskaźnik
- Dzienny limit powtórek SRS (domyślnie 60; w Ustawieniach: 30 / 60 / 100 / 150 / bez limitu). Najpierw najsłabsze i najbardziej zaległe pytania.
- Pytanie odpowiedziane dziś (także błędnie) nie wraca do kolejki tego samego dnia — kolejka realnie maleje o liczbę odpowiedzi.
- Błąd cofa poziom SRS o 2 zamiast do zera, więc dobrze znane pytania nie wracają co chwilę.
- Karta „SRS na dziś" pokazuje: na dziś / zaległe razem / zrobione dziś; usunięto zdublowaną kartę SRS w statystykach.
- „Szansa zdania": bez żadnego symulatora egzaminu wynik jest ograniczony do 60 0 opisany jako wstępny.

## 7.2.0 — Obrazki poza kodem
- Ilustracje (309 w żurawiach, po 50 w pozostałych modułach) przeniesione z base64 w plikach JS do folderu `img/` w formacie WebP.
- Pliki pytań żurawi: ok. 37 MB → ok. 350 KB; szybszy start aplikacji.
- Obrazki są pobierane do cache offline razem z aplikacją (Service Worker 7.2.0).
- Treść pytań i klucze postępów bez zmian — zapisane postępy zostają.

## 6.4.0
- Dodano termin egzaminu osobny dla każdego modułu.
- Mentor pokazuje liczbę dni, etap przygotowań i sugerowany cel pytań na dzień.
- Dodano kartę terminu na ekranie Start i w panelu Mentora.

# 6.3.7 — Bezpośredni zapis technologii w planie dnia

- Usunięto pośredni łańcuch `__homePlanTechnologyMachine → completeHomePlanTechnology → markHomePlan`.
- `setTechStatus()` zapisuje teraz `tech: true` bezpośrednio do klucza bieżącego modułu.
- Klucz koparki jednonaczyniowej to zawsze `udt_home_plan_v621_excavators`.
- Zapis działa niezależnie od wrapperów, kolejności ładowania plików i globalnych znaczników.
- Podbito wersję oraz cache PWA do 6.3.7.

# 6.3.4 — Bezpośrednie zaliczanie technologii

- usunięto zawodny wrapper `window.setTechStatus`,
- zaliczenie planu dnia jest teraz wykonywane bezpośrednio w oryginalnej funkcji zadania technologicznego,
- moduł źródłowy jest zapamiętywany przy wejściu z planu dnia i przekazywany jawnie do zapisu,
- poprawka obejmuje osobne plany koparki i koparkoładowarki.

# 6.3.3 — Naprawa zaliczania technologii w planie dnia

- zadanie technologiczne jest zaliczane dla modułu, z którego zostało uruchomione,
- zapis planu dnia przyjmuje jawny identyfikator maszyny,
- oznaczenie wykonania następuje także wtedy, gdy ponowne renderowanie zadania rzuci błąd,
- poprawiono przypadek koparki jednonaczyniowej, w którym zadanie nie zmieniało koloru na zielony.

# 6.3.2 — Powtórka po planie dnia

- Po ukończeniu wszystkich 4 elementów planu przycisk „Powtórz trudne pytania” uruchamia teraz osobną sesję 8 najtrudniejszych pytań.
- Pula jest układana z pytań już przerobionych według błędów, skuteczności i terminu SRS, a następnie uzupełniana inteligentną pulą.
- Przed ukończeniem planu główny przycisk nadal prowadzi do kolejnego brakującego priorytetu Mentora.
- Podbito cache PWA, aby telefon pobrał nową logikę.

## 6.3.1 — Plan dnia i poprawki daty

- Plan dnia uruchamia teraz dokładnie 8 pytań, zgodnie z etykietą kafelka.
- Zadanie teorii jest zaliczane dopiero po ukończeniu pełnej sesji co najmniej 8 pytań.
- Pierwszy plan teorii bez wykrytego słabego działu startuje automatycznie z pulą Mentora zamiast otwierać ogólny formularz.
- Plan dnia, historia gotowości, seria nauki i aktywność używają lokalnej daty urządzenia zamiast UTC.
- Podbito cache PWA, aby poprawka została pobrana bez trzymania starego kodu.

# Changelog

## 6.3.0 — Inteligentne wyjaśnienia

- dodano automatyczne rozpoznawanie typu pytania: element maszyny, zasada działania, BHP, technologia i eksploatacja,
- wyjaśnienia opisują teraz funkcję elementu, mechanizm, zagrożenie, kolejność robót albo skutek błędnej eksploatacji,
- dodano bazę funkcji najczęstszych podzespołów maszyn,
- odpowiedzi błędne są odrzucane z konkretnym uzasadnieniem zamiast uniwersalnego szablonu,
- zaktualizowano diagnostykę, wersję i cache PWA.

# CHANGELOG

## 6.2.1 — Poprawka zakresu modułu

- Mentor, plan dnia, gotowość i słabe działy analizują wyłącznie aktywną maszynę.
- „Kontynuuj naukę” i trening działu nie przełączają już samoczynnie na koparkoładowarkę.
- Dane Akademii są zapisywane osobno dla koparki i koparkoładowarki.
- Treningi praktyczne niedostępne w danym module pokazują komunikat zamiast zmieniać moduł.

## 6.2.0 Stable 2

### Naprawiono
- Diagnostyka sprawdza elementy nowego Centrum Dowodzenia zamiast usuniętych pól starego dashboardu (`dSeen`, `dAccuracy`).
- Test interfejsu powinien ponownie zwracać 8/8.


## 6.2.0 Stable 1

### Naprawiono
- usunięto konflikt dwóch ekranów Start;
- stary `coachHero` z wersji 5.6.0 nie jest już wstrzykiwany do Dashboardu;
- Centrum Dowodzenia pozostaje widoczne po zakończeniu inicjalizacji;
- ujednolicono numer wersji w nagłówku, stopce i diagnostyce;
- środkowy przycisk dolnej nawigacji korzysta z inteligentnego `Kontynuuj naukę`;
- odświeżono identyfikator cache PWA.

## 6.2.0 Hotfix 2

- dodano `reset.html` do jednorazowego usunięcia starego Service Workera i cache,
- HTML, JavaScript i CSS są pobierane w strategii network-first,
- dodano wersjonowanie adresów zasobów, aby Samsung Browser nie uruchamiał starego `app.js`,
- rejestracja Service Workera omija pamięć HTTP.

# Changelog

## 6.2.0 Hotfix 1

### Naprawiono
- awarię `updateDashboard()` po zastąpieniu starego panelu nowym ekranem Start,
- bezpieczną aktualizację opcjonalnych elementów interfejsu,
- niespójny numer wersji w diagnostyce,
- wymuszenie odświeżenia cache PWA.

## 6.2.0 — Centrum dowodzenia

- Ekran Start stał się głównym centrum aplikacji.
- Dodano duży wskaźnik gotowości, inteligentny przycisk kontynuacji, plan dnia, serię, ostatni postęp, osiągnięcie i komunikat Mentora.
- Plan dnia zapisuje wykonanie teorii, zadania ustnego, technologii i pięciu rund gry.
- Pozostałe funkcje przeniesiono do sekcji „Więcej opcji”.

## 6.2.0
### Dodano
- aktywny plan dnia Mentora,
- historię gotowości do egzaminu i zmianę względem poprzedniego dnia,
- duży przycisk „Kontynuuj naukę”,
- klikalne słabe działy uruchamiające dopasowany trening.

### Zmieniono
- wskaźnik gotowości jest większy i oznaczony kolorem,
- sekcja „O co tu chodzi?” zawsze pokazuje zasadę, przykład i pułapkę,
- powody odrzucenia błędnych odpowiedzi są zależne od tematu pytania,
- wersję aplikacji i cache PWA do 6.2.0.

## 6.1.0
### Dodano
- wspólnego Mentora dla ABC, obsługi, technologii, gier i egzaminów próbnych,
- wskaźnik gotowości do egzaminu,
- automatyczny plan nauki i analizę słabych działów,
- rozbudowane wyjaśnienia „O co tu chodzi?”.

### Zmieniono
- przycisk „Dlaczego?” prowadzi do pełnego wyjaśnienia zasady,
- wersję aplikacji i cache PWA do 6.1.0,
- README z historią projektu od wersji 1.0.

## 6.3.9
- Urozmaicono trening słabych działów: 75% priorytetowych + 25% przekrojowych pytań.
- Dodano pamięć ostatnich zestawów, aby ograniczyć identyczne sesje.
- Ujednolicono identyfikatory cache PWA.
# 7.0.0 — Akademia Żurawia

- odblokowano Akademię Operatora i trening ustny dla żurawi wieżowych,
- dodano 16 zadań ustnych dotyczących kontroli, eksploatacji i sytuacji awaryjnych,
- dodano 6 scenariuszy praktycznych z krokami, błędami i pytaniami komisji,
- dodano interaktywny trener wykresu udźwigu z masą zawiesi i historią wyników,
- dodano trening ośmiu podstawowych sygnałów ręcznych,
- Mentor i statystyki żurawia uwzględniają wykres udźwigu oraz sygnały,
- zaktualizowano PWA i pamięć podręczną offline do wersji 7.0.0.
# 7.1.0 — Wyjaśnienia, które uczą

- przebudowano sekcję wyjaśnienia dla wszystkich 2098 pytań,
- usunięto wymuszane kafle „zasada działania”, „przykład” i „pułapka”, gdy nie pasują do pytania,
- dodano rozpoznawanie 13 dziedzin, m.in. dozoru, dokumentacji, montażu, udźwigu, zawiesi i BHP,
- główny widok pokazuje teraz tylko konkretne „Dlaczego?” oraz krótkie „Zapamiętaj”,
- przycisk „Dlaczego inne są złe?” analizuje osobno każdą odpowiedź A/B/C/D,
- dodano szczegółowe reguły dla badań okresowych, odbiorczych, doraźnych i kotew traconych,
- odświeżono wersję PWA i cache offline.
