// === 7.5.0: karty OTC z wytycznych UDT (egzamin praktyczny, żurawie wieżowe
// i szybkomontujące, wydanie 2 z 31 marca 2021) ===
// Część pierwsza egzaminu praktycznego to JEDNA czynność obsługi technicznej
// codziennej (OTC) wskazana przez komisję, bez możliwości poprawy;
// niezaliczenie kończy egzamin wynikiem negatywnym. Poniższe 21 kart
// odpowiada punktom 1–21 listy OTC z wytycznych.
// Treść: wytyczne UDT + ogólne zasady obsługi żurawi. Wartości graniczne
// zawsze „zgodnie z instrukcją eksploatacji” konkretnego urządzenia —
// karty nie zastępują instrukcji producenta ani poleceń komisji.
// Samoocena zapisuje się w state.stats pod kluczem 'otc:cranes:<nr>'
// i korzysta z tego samego SRS (updateSRS) co karty ustne.

const OTC_CARDS=[
{n:1,title:'Sprawdzenie dokumentacji pod kątem możliwości eksploatacji urządzenia',
 goal:'Potwierdzić przed uruchomieniem, że żuraw wolno eksploatować: jest ważna decyzja zezwalająca na eksploatację, aktualny protokół badania, instrukcja obsługi i dziennik konserwacji, a wpisy nie wskazują usterki wyłączającej urządzenie z pracy.',
 steps:['Poproś o dokumenty urządzenia: decyzję zezwalającą na eksploatację, protokół z badania, instrukcję obsługi/eksploatacji i dziennik konserwacji.',
 'Sprawdź, czy decyzja jest ważna (termin) i dotyczy tego urządzenia (typ, numer fabryczny/ewidencyjny zgodny z tabliczką).',
 'Przejrzyj dziennik konserwacji: ostatnie wpisy, zgłoszone usterki i czy zostały usunięte/potwierdzone przez konserwatora.',
 'Sprawdź, czy w dokumentach nie ma zakazu eksploatacji, warunków dodatkowych albo zaległego przeglądu konserwacyjnego.',
 'Dopiero po potwierdzeniu kompletu i ważności przejdź do oględzin urządzenia; braki zgłoś przełożonemu/komisji i nie uruchamiaj żurawia.'],
 criteria:['Wskazujesz każdy dokument z nazwy i mówisz, co w nim sprawdzasz.','Porównujesz dane urządzenia z tabliczką znamionową.','Wiesz, że brak ważnej decyzji albo nieusunięta usterka w dzienniku = zakaz pracy.'],
 errors:['Oglądanie dokumentów „po łebkach”, bez sprawdzenia terminu ważności decyzji.','Mylenie protokołu badania z decyzją zezwalającą na eksploatację.','Pomijanie dziennika konserwacji i wpisów o usterkach.'],
 formula:'„Zaczynam od dokumentacji. Sprawdzam ważną decyzję zezwalającą na eksploatację i protokół badania — czy dotyczą tego żurawia i czy termin nie minął. Potem dziennik konserwacji: czy nie ma nieusuniętej usterki. Instrukcja obsługi musi być dostępna przy urządzeniu. Jeśli czegoś brakuje albo decyzja jest nieważna, urządzenia nie uruchamiam.”',
 related:[28,29,30,41]},
{n:2,title:'Sprawdzenie zgodności oznakowania urządzenia, omówienie znaczenia wskazanych piktogramów i oznakowania',
 goal:'Potwierdzić, że oznakowanie na żurawiu jest kompletne, czytelne i zgodne z dokumentacją, oraz umieć wyjaśnić znaczenie piktogramów wskazanych przez komisję.',
 steps:['Wskaż tabliczkę znamionową i porównaj dane (producent, typ, numer, rok, udźwig) z dokumentacją.',
 'Obejdź dostępne miejsca oznakowania: tablica udźwigów/wysięgów, oznaczenia mechanizmów i kierunków ruchu, znaki ostrzegawcze.',
 'Sprawdź czytelność: oznakowanie nie może być zniszczone, zamalowane ani zasłonięte.',
 'Dla piktogramu wskazanego przez komisję powiedz: co oznacza, kogo dotyczy i jaką zasadę bezpieczeństwa wprowadza.',
 'Braki lub nieczytelne oznakowanie zgłoś — praca przy nieczytelnym oznakowaniu bezpieczeństwa jest niedopuszczalna zgodnie z instrukcją eksploatacji.'],
 criteria:['Łączysz tabliczkę z dokumentacją urządzenia.','Wyjaśniasz piktogram własnymi słowami, z konsekwencją praktyczną.','Wskazujesz tablicę udźwigów jako podstawę doboru ładunku do wysięgu.'],
 errors:['Czytanie piktogramu dosłownie bez wyjaśnienia, co z niego wynika dla operatora.','Pomijanie zgodności numeru urządzenia z dokumentami.','Traktowanie zniszczonego oznakowania jako drobiazgu.'],
 formula:'„Sprawdzam zgodność oznakowania z dokumentacją: tabliczka znamionowa, numer urządzenia, tablica udźwigów. Oznakowanie musi być czytelne. Ten piktogram oznacza…, więc w praktyce muszę… . Nieczytelne lub brakujące oznakowanie zgłaszam i nie rozpoczynam pracy.”',
 related:[464,465,466,467]},
{n:3,title:'Ocena stanu haka i zblocza hakowego',
 goal:'Ocenić, czy hak i zblocze nadają się do bezpiecznego podnoszenia: bez pęknięć, odkształceń, nadmiernego zużycia i z działającym zabezpieczeniem gardzieli.',
 steps:['Opuść zblocze na bezpieczną wysokość, zatrzymaj mechanizm i podejdź tak, by nie stać pod ładunkiem ani pod zbloczem.',
 'Obejrzyj hak: gardziel, czubek, trzon i gwint/nakrętkę — szukaj pęknięć, odkształceń, rozwarcia gardzieli i śladów uderzeń.',
 'Sprawdź zapadkę/zabezpieczenie gardzieli: musi samoczynnie zamykać gardziel i wracać sprężyście.',
 'Obejrzyj zblocze: osłony, krążki (swobodny obrót, zużycie rowków), sworznie i ich zabezpieczenia, punkty smarowania zgodnie z instrukcją.',
 'Obróć hak wokół osi — ma obracać się swobodnie, bez zacięć. Każdą wątpliwość zgłoś konserwatorowi; uszkodzonego haka nie naprawia się spawaniem.'],
 criteria:['Sprawdzasz hak, zapadkę, krążki i zabezpieczenia sworzni — komplet, nie tylko hak.','Wiesz, że kryteria zużycia określa instrukcja eksploatacji/producent.','Nie stajesz pod zbloczem i nie pracujesz uszkodzonym hakiem.'],
 errors:['Sprawdzanie samego haka bez zapadki i zblocza.','Próba „prostowania” lub spawania haka — niedopuszczalna.','Ocenianie zużycia „na oko” bez odwołania do instrukcji.'],
 formula:'„Oceniam hak i zblocze: gardziel, czubek i trzon haka pod kątem pęknięć i odkształceń, zapadkę — czy zamyka gardziel i wraca sprężyście, krążki i zabezpieczenia sworzni oraz swobodny obrót haka. Kryteria zużycia biorę z instrukcji eksploatacji. Uszkodzenie oznacza zakaz pracy i zgłoszenie konserwatorowi.”',
 related:[354,573,574,594]},
{n:4,title:'Ocena stanu cięgna nośnego',
 goal:'Ocenić stan liny nośnej na dostępnym odcinku: bez zerwanych drutów w liczbie przekraczającej kryteria, korozji, zgnieceń, załamań i uszkodzeń termicznych; sprawdzić też prawidłowe ułożenie na bębnie i krążkach.',
 steps:['Przy zatrzymanym mechanizmie obejrzyj dostępny odcinek liny, zwłaszcza przy zbloczu i miejscach przewijania przez krążki.',
 'Szukaj: zerwanych drutów/splotów, korozji, zgnieceń, spłaszczeń, załamań, „klatki”, śladów przegrzania i ubytku średnicy.',
 'Sprawdź ułożenie liny na bębnie: zwoje mają leżeć równo, bez krzyżowania i luźnych zwojów; sprawdź prowadzenie liny zgodnie z instrukcją.',
 'Oceń smarowanie liny — sucha, skorodowana lina zużywa się szybciej; rodzaj smaru określa instrukcja.',
 'Wynik porównaj z kryteriami wymiany z instrukcji eksploatacji. Przekroczenie kryteriów = zakaz pracy i zgłoszenie konserwatorowi; liny nie naprawia się doraźnie.'],
 criteria:['Nazwaniasz typowe uszkodzenia liny i wiesz, gdzie ich szukać.','Sprawdzasz też bęben i prowadzenie, nie tylko samą linę.','Kryteria wymiany odwołujesz do instrukcji, nie zgadujesz liczb.'],
 errors:['Oglądanie tylko krótkiego, wygodnego odcinka liny.','Pomijanie korozji wewnętrznej i zgnieceń przy zbloczu.','Dotykanie liny gołą ręką w ruchu — oględziny tylko przy zatrzymanym mechanizmie, w rękawicach.'],
 formula:'„Oceniam cięgno nośne przy zatrzymanym mechanizmie: zerwane druty, korozję, zgniecenia, załamania i ubytek średnicy, szczególnie przy zbloczu i krążkach. Sprawdzam też ułożenie zwojów na bębnie i smarowanie. Kryteria wymiany określa instrukcja eksploatacji — po ich przekroczeniu żuraw nie pracuje, zgłaszam konserwatorowi.”',
 related:[478,542]},
{n:5,title:'Sprawdzenie prawidłowości działania wyłącznika krańcowego mechanizmu podnoszenia w kierunku góra',
 goal:'Potwierdzić, że wyłącznik krańcowy podnoszenia zatrzymuje hak/zblocze przed uderzeniem w wysięgnik lub wózek, zanim dojdzie do kolizji.',
 steps:['Upewnij się, że strefa pod hakiem jest wolna, a ruch nie zagrozi nikomu; hak bez ładunku, o ile komisja nie poleci inaczej.',
 'Podnoś hak powoli, z najmniejszą prędkością, obserwując zbliżanie zblocza do wysięgnika/wózka.',
 'Wyłącznik krańcowy ma zadziałać i zatrzymać ruch w górę przed kontaktem zblocza z konstrukcją; nie „pomagaj” mu wcześniejszym zatrzymaniem — próba ma wykazać jego działanie, ale bądź gotów zatrzymać ruch ręcznie, gdyby nie zadziałał.',
 'Po zadziałaniu sprawdź, czy ruch w dół jest możliwy (wyłącznik blokuje tylko kierunek niebezpieczny).',
 'Jeśli wyłącznik nie zadziałał albo zadziałał za późno: zatrzymaj urządzenie, nie pracuj i zgłoś usterkę konserwatorowi.'],
 criteria:['Próba na małej prędkości, bez ładunku, z wolną strefą.','Zatrzymanie następuje przed kolizją zblocza z wysięgnikiem.','Wiesz, że po zadziałaniu możliwy jest ruch odwrotny, a niesprawny wyłącznik = zakaz pracy.'],
 errors:['Próba na pełnej prędkości lub z ładunkiem.','Zatrzymywanie haka ręcznie przed zadziałaniem wyłącznika — wtedy próba nic nie dowodzi.','Dalsza praca mimo niesprawnego wyłącznika „bo przecież uważam”.'],
 formula:'„Sprawdzam wyłącznik krańcowy podnoszenia w górę. Hak bez ładunku podnoszę na najmniejszej prędkości i obserwuję, czy wyłącznik zatrzyma ruch przed uderzeniem zblocza w wysięgnik. Po zadziałaniu sprawdzam ruch w dół. Niesprawny wyłącznik oznacza zakaz pracy i zgłoszenie konserwatorowi.”',
 related:[478,542,543,544]},
{n:6,title:'Sprawdzenie prawidłowości działania wyłącznika krańcowego mechanizmu podnoszenia w kierunku dół',
 goal:'Potwierdzić, że wyłącznik krańcowy opuszczania zatrzymuje mechanizm, zanim na bębnie zostanie mniej zwojów liny, niż wymaga instrukcja (ochrona przed całkowitym odwinięciem liny).',
 steps:['Hak bez ładunku, strefa opuszczania wolna; opuszczaj powoli, na najmniejszej prędkości, zgodnie z instrukcją eksploatacji.',
 'Obserwuj bęben i hak: wyłącznik ma zatrzymać opuszczanie w położeniu granicznym określonym przez producenta, z wymaganą liczbą zwojów zapasowych na bębnie.',
 'Nie doprowadzaj do całkowitego odwinięcia liny ani do oparcia zblocza o podłoże, jeśli instrukcja tego zabrania.',
 'Po zadziałaniu sprawdź możliwość ruchu w górę.',
 'Brak zadziałania = zatrzymaj, zgłoś konserwatorowi, nie eksploatuj żurawia.'],
 criteria:['Rozumiesz sens próby: zwoje zapasowe na bębnie, nie „hak do ziemi”.','Próba powolna, bez ładunku, pod kontrolą.','Po próbie ruch w górę działa.'],
 errors:['Opuszczanie haka aż do ziemi i luzowania liny.','Próba z ładunkiem albo na dużej prędkości.','Ignorowanie liczby zwojów pozostających na bębnie.'],
 formula:'„Sprawdzam wyłącznik krańcowy podnoszenia w dół. Hak bez ładunku opuszczam powoli; wyłącznik ma zatrzymać mechanizm tak, aby na bębnie pozostała wymagana instrukcją liczba zwojów zapasowych i lina nie odwijała się całkowicie. Potem sprawdzam ruch w górę. Niesprawność zgłaszam i nie pracuję.”',
 related:[478,542,545]},
{n:7,title:'Sprawdzenie prawidłowości działania wyłączników krańcowych mechanizmu jazdy wodzaka',
 goal:'Potwierdzić, że wodzak zatrzymuje się wyłącznikami krańcowymi na obu końcach wysięgnika poziomego, przed uderzeniem w ograniczniki mechaniczne.',
 steps:['Hak bez ładunku (chyba że komisja poleci inaczej), strefa pod wysięgnikiem wolna.',
 'Przejedź wodzakiem powoli w stronę końca wysięgnika (maksymalny wysięg) i obserwuj zadziałanie wyłącznika krańcowego przed ogranicznikiem.',
 'Następnie przejedź w stronę wieży (minimalny wysięg) i sprawdź drugi wyłącznik.',
 'Po każdym zadziałaniu sprawdź możliwość jazdy w przeciwną stronę.',
 'Uderzenie w ogranicznik, brak zatrzymania albo szarpanie = usterka: zgłoś konserwatorowi, nie eksploatuj.'],
 criteria:['Sprawdzasz oba końce toru wodzaka.','Zatrzymanie wyłącznikiem, nie ogranicznikiem mechanicznym.','Ruch powrotny po zadziałaniu jest możliwy.'],
 errors:['Sprawdzanie tylko jednego końca wysięgnika.','Jazda z dużą prędkością „żeby szybciej”.','Traktowanie ogranicznika mechanicznego jako normalnego sposobu zatrzymania.'],
 formula:'„Sprawdzam wyłączniki krańcowe jazdy wodzaka na obu końcach wysięgnika. Jadę powoli bez ładunku; wodzak ma zatrzymać się wyłącznikiem przed ogranicznikiem mechanicznym, a po zadziałaniu ma być możliwa jazda w drugą stronę. To samo powtarzam przy wieży.”',
 related:[191,242,264,329]},
{n:8,title:'Sprawdzenie prawidłowości działania wyłącznika krańcowego mechanizmu zmiany wysięgu żurawi z wychylnym wysięgnikiem – wysięg minimalny',
 goal:'W żurawiu z wychylnym wysięgnikiem potwierdzić, że wyłącznik krańcowy zatrzymuje podnoszenie wysięgnika przy wysięgu minimalnym, zanim wysięgnik przekroczy dopuszczalny kąt.',
 steps:['Upewnij się, że strefa pracy wysięgnika jest wolna; hak bez ładunku, o ile komisja nie poleci inaczej.',
 'Zmieniaj wysięg w stronę minimalnego (podnoś wysięgnik) powoli, najmniejszą prędkością, obserwując wskazania wysięgu/kąta.',
 'Wyłącznik krańcowy ma zatrzymać ruch przy wysięgu minimalnym określonym w instrukcji, przed oparciem wysięgnika o ogranicznik.',
 'Bądź gotów zatrzymać ruch ręcznie, gdyby wyłącznik nie zadziałał — nie doprowadzaj do kolizji.',
 'Po zadziałaniu sprawdź możliwość zmiany wysięgu w stronę maksymalnego. Niesprawność zgłoś konserwatorowi.'],
 criteria:['Wiesz, że wysięg minimalny = wysięgnik najbardziej podniesiony.','Zatrzymanie wyłącznikiem, nie ogranicznikiem.','Próba powolna, bez ładunku, z obserwacją wskazań.'],
 errors:['Mylenie wysięgu minimalnego z maksymalnym.','Próba na dużej prędkości lub z ładunkiem bez polecenia komisji.','Dociąganie wysięgnika do ogranicznika mechanicznego.'],
 formula:'„Sprawdzam wyłącznik krańcowy zmiany wysięgu przy wysięgu minimalnym. Podnoszę wysięgnik powoli bez ładunku; wyłącznik ma zatrzymać ruch przy minimalnym wysięgu z instrukcji, przed ogranicznikiem. Potem sprawdzam ruch w stronę wysięgu maksymalnego.”',
 related:[259,264,476,544]},
{n:9,title:'Sprawdzenie prawidłowości działania wyłącznika krańcowego mechanizmu zmiany wysięgu żurawi z wychylnym wysięgnikiem – wysięg maksymalny',
 goal:'Potwierdzić, że wyłącznik krańcowy zatrzymuje opuszczanie wysięgnika przy wysięgu maksymalnym, zanim zostanie przekroczony dopuszczalny kąt/wysięg i udźwig dla tego położenia.',
 steps:['Strefa pracy wolna, hak bez ładunku; pamiętaj, że przy wysięgu maksymalnym dopuszczalny udźwig jest najmniejszy.',
 'Opuszczaj wysięgnik (zwiększaj wysięg) powoli, obserwując wskazania wysięgu i ogranicznika obciążenia/momentu, jeśli jest zamontowany.',
 'Wyłącznik krańcowy ma zatrzymać ruch przy wysięgu maksymalnym z instrukcji, przed ogranicznikiem mechanicznym.',
 'Gotowość do ręcznego zatrzymania, gdyby wyłącznik nie zadziałał.',
 'Po zadziałaniu sprawdź ruch powrotny w stronę wysięgu minimalnego; niesprawność zgłoś i nie eksploatuj.'],
 criteria:['Wysięg maksymalny = wysięgnik najbardziej opuszczony, najmniejszy udźwig.','Zatrzymanie wyłącznikiem przed ogranicznikiem.','Obserwujesz wskazania wysięgu podczas próby.'],
 errors:['Próba z ładunkiem przy maksymalnym wysięgu bez polecenia komisji.','Ignorowanie wskazań ogranicznika momentu.','Opuszczanie wysięgnika „do oporu”.'],
 formula:'„Sprawdzam wyłącznik krańcowy przy wysięgu maksymalnym. Opuszczam wysięgnik powoli bez ładunku, obserwując wskazania wysięgu; wyłącznik ma zatrzymać ruch przy maksymalnym wysięgu z instrukcji, przed ogranicznikiem. Pamiętam, że tu udźwig jest najmniejszy. Potem sprawdzam ruch powrotny.”',
 related:[259,269,506,544]},
{n:10,title:'Sprawdzenie prawidłowości działania kleszczy przeciwwiatrowych',
 goal:'Potwierdzić, że kleszcze przeciwwiatrowe (szynowe) prawidłowo zaciskają się na szynie i zwalniają, zabezpieczając żuraw szynowy przed samoczynnym przemieszczeniem przez wiatr.',
 steps:['Zlokalizuj kleszcze przy wózkach jezdnych i wskaż je komisji; sprawdź stan szczęk, mechanizmu zacisku i elementów mocowania.',
 'Zgodnie z instrukcją eksploatacji zwolnij kleszcze i sprawdź, czy szczęki odsuwają się od szyny bez zacięć.',
 'Następnie zaciśnij kleszcze i sprawdź, czy szczęki pewnie obejmują główkę szyny, a mechanizm osiąga położenie zamknięte (wskaźnik/dźwignia zgodnie z instrukcją).',
 'Sprawdź, czy po zaciśnięciu żuraw nie daje się przemieścić mechanizmem jazdy w sposób niedozwolony instrukcją — próby wykonuj tylko tak, jak przewiduje instrukcja i polecenia komisji.',
 'Zużyte szczęki, luzy lub niesprawny mechanizm zgłoś konserwatorowi; żurawia z niesprawnymi kleszczami nie zostawia się bez zabezpieczenia przed wiatrem.'],
 criteria:['Wskazujesz kleszcze i wyjaśniasz ich rolę przeciw wiatrowi.','Sprawdzasz zarówno zaciskanie, jak i zwalnianie.','Wiesz, że po zakończeniu pracy kleszcze mają być zaciśnięte zgodnie z instrukcją.'],
 errors:['Sprawdzanie tylko jednej strony/pary kleszczy.','Zostawianie żurawia po pracy ze zwolnionymi kleszczami.','Siłowe „dociąganie” mechanizmu zamiast zgłoszenia usterki.'],
 formula:'„Sprawdzam kleszcze przeciwwiatrowe: stan szczęk i mechanizmu, zwolnienie — czy szczęki odchodzą od szyny, i zaciśnięcie — czy pewnie obejmują główkę szyny w położeniu zamkniętym. Kleszcze zabezpieczają żuraw przed przemieszczeniem przez wiatr, po pracy zostają zaciśnięte zgodnie z instrukcją.”',
 related:[218,240,388]},
{n:11,title:'Sprawdzenie prawidłowości połączeń konstrukcji',
 goal:'Ocenić dostępne połączenia konstrukcji wieży, wysięgnika i przeciwwysięgnika: kompletność sworzni/śrub, zabezpieczenia przed wysunięciem i brak luzów oraz uszkodzeń.',
 steps:['Obejrzyj dostępne z poziomu gruntu i stanowiska operatora połączenia segmentów wieży, wysięgnika i przeciwwysięgnika — tylko miejsca bezpiecznie dostępne, bez wspinania się bez zabezpieczeń.',
 'Sprawdź kompletność sworzni i śrub oraz ich zabezpieczenia: zawleczki, nakrętki, podkładki, zabezpieczenia przed wysunięciem sworznia.',
 'Szukaj luzów, odkształceń, pęknięć przy otworach, korozji i śladów przesunięcia elementów.',
 'Sprawdź połączenia cięgien/odciągów i ich sworznie, jeśli są w zakresie oględzin z instrukcji.',
 'Brak zabezpieczenia, luz lub pęknięcie = zakaz pracy i zgłoszenie konserwatorowi; połączeń konstrukcji operator nie naprawia samodzielnie.'],
 criteria:['Sprawdzasz kompletność i zabezpieczenia, nie tylko „czy trzyma”.','Nie wspinasz się na konstrukcję bez zabezpieczeń.','Wady konstrukcji zgłaszasz, nie eksploatujesz żurawia.'],
 errors:['Pomijanie zawleczek i zabezpieczeń sworzni.','Wchodzenie na konstrukcję bez środków ochrony przed upadkiem.','Bagatelizowanie luzów w połączeniach.'],
 formula:'„Sprawdzam połączenia konstrukcji w miejscach bezpiecznie dostępnych: kompletność sworzni i śrub, zawleczki i zabezpieczenia przed wysunięciem, luzy, pęknięcia i korozję przy otworach. Brak zabezpieczenia albo luz oznacza zakaz pracy i zgłoszenie konserwatorowi.”',
 related:[285,297,301]},
{n:12,title:'Sprawdzenie poprawności posadowienia',
 goal:'Ocenić, czy żuraw stoi na podłożu/fundamencie zgodnie z wymaganiami: bez osiadania, pęknięć, podmywania i z zachowanym poziomem, tak aby zachować stateczność.',
 steps:['Obejdź podstawę żurawia: fundament, ramy, płyty lub torowisko — szukaj pęknięć, osiadania, ubytków i podmywania przez wodę.',
 'Sprawdź, czy podłoże nie jest rozmiękłe, zmarznięte w sposób grożący osiadaniem ani podkopane w pobliżu podstawy.',
 'Zweryfikuj wypoziomowanie żurawia sposobem przewidzianym w instrukcji (wskaźnik poziomu, pomiar) — dopuszczalne odchylenie określa producent.',
 'Sprawdź balast/przeciwwagę: kompletność i zamocowanie zgodnie z konfiguracją z instrukcji, jeśli należy do oględzin.',
 'Nieprawidłowe posadowienie zgłoś przełożonemu/konserwatorowi i nie rozpoczynaj pracy — stateczności nie „poprawia się” pracą ostrożniej.'],
 criteria:['Oceniasz fundament/podłoże i poziom, nie tylko „czy stoi”.','Wiesz, że podmywanie i osiadanie dyskwalifikują posadowienie.','Dopuszczalne odchylenie poziomu odwołujesz do instrukcji.'],
 errors:['Pomijanie podmywania i pęknięć fundamentu.','Praca mimo przechylenia żurawia.','Sprawdzanie posadowienia tylko z jednej strony.'],
 formula:'„Sprawdzam posadowienie: fundament i podłoże pod kątem pęknięć, osiadania i podmywania, wypoziomowanie żurawia zgodnie z instrukcją oraz kompletność i zamocowanie balastu. Nieprawidłowe posadowienie oznacza zakaz pracy do czasu usunięcia przyczyny.”',
 related:[285,297,298,299,301]},
{n:13,title:'Sprawdzenie poprawności rozstawienia urządzenia',
 goal:'Potwierdzić, że żuraw jest rozstawiony zgodnie z instrukcją dla danej konfiguracji: podpory/tor, wysięgnik, przeciwwaga i strefa pracy odpowiadają dokumentacji, a urządzenie nie koliduje z otoczeniem.',
 steps:['Porównaj konfigurację żurawia z instrukcją/dokumentacją montażu: długość wysięgnika, wysokość wieży, przeciwwaga/balast, sposób posadowienia.',
 'Sprawdź rozstawienie podpór lub torowiska (dla żurawi szynowych: rozstaw szyn, odboje, ograniczniki końca toru) zgodnie z instrukcją.',
 'Oceń strefę pracy: kolizje wysięgnika i przeciwwysięgnika z budynkami, liniami energetycznymi i innymi żurawiami; zachowanie bezpiecznych odległości.',
 'Sprawdź, czy teren pracy jest zabezpieczony i oznakowany, a osoby postronne nie mają dostępu do strefy niebezpiecznej.',
 'Rozbieżność konfiguracji z dokumentacją zgłoś — nie pracuj żurawiem rozstawionym inaczej, niż przewiduje instrukcja.'],
 criteria:['Łączysz konfigurację żurawia z dokumentacją, nie z przyzwyczajeniem.','Sprawdzasz kolizje i strefę pracy, w tym linie energetyczne.','Wiesz, że zmiana konfiguracji zmienia udźwigi z tablicy.'],
 errors:['Zakładanie, że „skoro stoi, to jest dobrze rozstawiony”.','Pomijanie kolizji przeciwwysięgnika z otoczeniem.','Praca przy konfiguracji niezgodnej z tablicą udźwigów.'],
 formula:'„Sprawdzam rozstawienie: konfigurację wieży, wysięgnika i przeciwwagi porównuję z instrukcją, sprawdzam podpory/torowisko i odboje oraz strefę pracy pod kątem kolizji, w tym z liniami energetycznymi. Konfiguracja niezgodna z dokumentacją oznacza zakaz pracy.”',
 related:[285,298,628]},
{n:14,title:'Sprawdzenie prawidłowości działania wyłączników krańcowych jazdy żurawia',
 goal:'W żurawiu szynowym potwierdzić, że wyłączniki krańcowe jazdy zatrzymują żuraw przed końcem toru i odbojami, na obu końcach torowiska.',
 steps:['Upewnij się, że tor jest wolny, strefa jazdy zabezpieczona, a kleszcze przeciwwiatrowe zwolnione zgodnie z instrukcją.',
 'Jedź powoli, najmniejszą prędkością, w stronę końca toru, obserwując zadziałanie wyłącznika krańcowego przed odbojem/ogranicznikiem.',
 'Po zadziałaniu sprawdź możliwość jazdy w przeciwną stronę.',
 'Powtórz próbę na drugim końcu toru, jeśli komisja tego wymaga i warunki na to pozwalają.',
 'Po próbie zabezpiecz żuraw zgodnie z instrukcją (hamulec jazdy, kleszcze). Brak zadziałania wyłącznika zgłoś konserwatorowi.'],
 criteria:['Zatrzymanie wyłącznikiem, nie odbojem.','Próba powolna, przy wolnym torze i zwolnionych kleszczach.','Po próbie żuraw zabezpieczony przed wiatrem.'],
 errors:['Jazda z zaciśniętymi kleszczami przeciwwiatrowymi.','Próba na dużej prędkości.','Zostawienie żurawia po próbie bez zabezpieczenia.'],
 formula:'„Sprawdzam wyłączniki krańcowe jazdy. Po zwolnieniu kleszczy jadę powoli w stronę końca toru; wyłącznik ma zatrzymać żuraw przed odbojem, a jazda powrotna ma być możliwa. Po próbie zabezpieczam żuraw hamulcem i kleszczami zgodnie z instrukcją.”',
 related:[218,240,478]},
{n:15,title:'Sprawdzenie prawidłowości działania urządzeń sterowniczych oraz wyłącznika awaryjnego STOP',
 goal:'Potwierdzić, że elementy sterownicze działają płynnie, samoczynnie wracają do położenia neutralnego, kierunki ruchu zgadzają się z oznaczeniami, a wyłącznik awaryjny STOP zatrzymuje mechanizmy.',
 steps:['W kabinie/na stanowisku sterowania obejrzyj manipulatory, przyciski i oznaczenia kierunków ruchu; sprawdź brak uszkodzeń i zacięć.',
 'Przy wolnej strefie pracy wykonaj krótkie ruchy próbne każdym mechanizmem na najmniejszej prędkości: kierunek ruchu ma zgadzać się z oznaczeniem, a po zwolnieniu manipulatora ruch ma ustawać (powrót do neutralnego, hamulec działa).',
 'Sprawdź sygnalizację i wskaźniki istotne dla bezpieczeństwa zgodnie z instrukcją.',
 'Naciśnij wyłącznik awaryjny STOP: mechanizmy mają się zatrzymać, a ponowne uruchomienie ma wymagać świadomego odblokowania i procedury z instrukcji.',
 'Zacięty manipulator, odwrotny kierunek ruchu albo niesprawny STOP = zakaz pracy i zgłoszenie konserwatorowi.'],
 criteria:['Sprawdzasz powrót manipulatorów do neutralnego i zgodność kierunków.','Próba STOP kończy się procedurą ponownego uruchomienia z instrukcji.','Ruchy próbne krótkie, powolne, przy wolnej strefie.'],
 errors:['Pomijanie próby STOP „żeby nie trzeba było restartować”.','Ruchy próbne nad ludźmi lub przeszkodami.','Praca z zaciętym manipulatorem.'],
 formula:'„Sprawdzam urządzenia sterownicze: stan manipulatorów i oznaczeń, krótkie ruchy próbne każdym mechanizmem — kierunek zgodny z oznaczeniem, po zwolnieniu manipulator wraca do neutralnego i ruch ustaje. Na końcu próba wyłącznika awaryjnego STOP i ponowne uruchomienie zgodnie z instrukcją.”',
 related:[478,542,543]},
{n:16,title:'Sprawdzenie innego wskazanego urządzenia zabezpieczającego',
 goal:'Wykazać się uniwersalną procedurą sprawdzenia urządzenia zabezpieczającego wskazanego przez komisję (np. ogranicznik obciążenia/momentu, ogranicznik wysokości, anemometr, sygnalizacja), zgodnie z instrukcją eksploatacji.',
 steps:['Nazwij urządzenie wskazane przez komisję i powiedz, przed czym chroni oraz co się stanie po jego zadziałaniu.',
 'Wskaż jego elementy: czujnik, wskaźnik/wyświetlacz, element wykonawczy; sprawdź stan, mocowanie i czytelność wskazań.',
 'Wykonaj próbę przewidzianą w instrukcji eksploatacji dla tego urządzenia (test własny, symulacja, ruch próbny) — tylko w zakresie i warunkach dopuszczonych instrukcją.',
 'Oceń wynik: zadziałanie w wymaganym momencie, sygnalizacja, blokada ruchu niebezpiecznego i możliwość ruchu powrotnego, jeśli instrukcja to przewiduje.',
 'Niesprawne urządzenie zabezpieczające = zakaz pracy i zgłoszenie konserwatorowi; zabezpieczeń nie wolno wyłączać ani mostkować.'],
 criteria:['Zaczynasz od: co to jest, przed czym chroni, jak działa.','Próba według instrukcji, nie improwizowana.','Jasna decyzja po próbie: sprawne albo zakaz pracy.'],
 errors:['Zgadywanie funkcji urządzenia zamiast odwołania do instrukcji.','Wyłączanie/mostkowanie zabezpieczenia „na czas próby”.','Brak wniosku po próbie — samo „działa” bez kryterium.'],
 formula:'„To urządzenie zabezpieczające chroni przed… . Sprawdzam jego elementy i wskazania, a próbę wykonuję tak, jak przewiduje instrukcja eksploatacji. Po zadziałaniu ma nastąpić… . Jeśli nie działa prawidłowo, żuraw nie pracuje, a usterkę zgłaszam konserwatorowi — zabezpieczeń nie wyłączam.”',
 related:[478,542,544,545]},
{n:17,title:'Przeprowadzenie próby hamulca mechanizmu podnoszenia przy użyciu transportowanego ładunku',
 goal:'Potwierdzić na ładunku egzaminacyjnym, że hamulec mechanizmu podnoszenia utrzymuje ładunek bez opadania i zatrzymuje go płynnie po zwolnieniu sterowania.',
 steps:['Użyj ładunku przygotowanego do egzaminu (masa znana, w granicach udźwigu dla danego wysięgu); sprawdź zawiesie i sposób zaczepienia.',
 'Podnieś ładunek powoli na niewielką wysokość nad podłoże, wygaś wahania i zatrzymaj ruch, zwalniając sterowanie do położenia neutralnego.',
 'Obserwuj przez czas określony instrukcją/poleceniem komisji, czy ładunek nie opada samoczynnie (pełzanie hamulca).',
 'Wykonaj krótkie opuszczanie i zatrzymanie: hamulec ma zatrzymać ładunek płynnie, bez szarpnięć i dalszego opadania.',
 'Opadanie ładunku, szarpanie lub nietypowe odgłosy = odłóż ładunek bezpiecznie, zgłoś usterkę, nie kontynuuj pracy.'],
 criteria:['Ładunek znany i w granicach udźwigu dla wysięgu.','Podniesienie tylko na niewielką wysokość, wahania wygaszone.','Obserwujesz brak samoczynnego opadania po zatrzymaniu.'],
 errors:['Próba na nieznanej masie ładunku.','Podnoszenie wysoko „żeby było widać”.','Ignorowanie powolnego opadania ładunku.'],
 formula:'„Przeprowadzam próbę hamulca podnoszenia na ładunku egzaminacyjnym o znanej masie, w granicach udźwigu dla tego wysięgu. Podnoszę ładunek na niewielką wysokość, wygaszam wahania i zatrzymuję ruch. Hamulec ma utrzymać ładunek bez samoczynnego opadania, a przy opuszczaniu zatrzymać go płynnie.”',
 related:[411,526,577]},
{n:18,title:'Przeprowadzenie próby hamulca mechanizmu zmiany wysięgu przy użyciu transportowanego ładunku',
 goal:'Potwierdzić, że hamulec mechanizmu zmiany wysięgu (wychylnego wysięgnika lub wodzaka, zależnie od typu żurawia) utrzymuje wysięg z ładunkiem bez samoczynnej zmiany.',
 steps:['Ładunek egzaminacyjny o znanej masie, wysięg dobrany tak, by udźwig z tablicy nie był przekroczony; zawiesie sprawdzone.',
 'Podnieś ładunek na niewielką wysokość, wygaś wahania.',
 'Wykonaj powolną zmianę wysięgu w zakresie poleconym przez komisję i zatrzymaj ruch, zwalniając sterowanie.',
 'Obserwuj, czy wysięg/wysięgnik nie zmienia położenia samoczynnie pod obciążeniem (pełzanie hamulca), zgodnie z kryteriami instrukcji.',
 'Samoczynna zmiana wysięgu = bezpiecznie odłóż ładunek, zgłoś usterkę konserwatorowi, nie pracuj dalej.'],
 criteria:['Masa i wysięg zgodne z tablicą udźwigów.','Po zatrzymaniu wysięg nie „ucieka” pod ładunkiem.','Ruchy powolne, wahania wygaszone przed obserwacją.'],
 errors:['Zmiana wysięgu z ładunkiem poza udźwig dla nowego wysięgu.','Próba przy silnym wietrze bez uwzględnienia warunków z instrukcji.','Pomijanie obserwacji po zatrzymaniu.'],
 formula:'„Przeprowadzam próbę hamulca zmiany wysięgu na ładunku o znanej masie, przy wysięgu zgodnym z tablicą udźwigów. Po powolnej zmianie wysięgu zatrzymuję ruch i obserwuję, czy wysięg nie zmienia się samoczynnie pod obciążeniem. Pełzanie hamulca oznacza odłożenie ładunku i zgłoszenie usterki.”',
 related:[411,526,577,544]},
{n:19,title:'Przeprowadzenie czynności związanych ze zwolnieniem hamulca mechanizmu obrotu do pozycji wolno wiatrowej (na chorągiewkę)',
 goal:'Ustawić żuraw po pracy tak, aby wysięgnik mógł swobodnie ustawiać się z wiatrem (pozycja wolno wiatrowa), co ogranicza obciążenia wiatrem na konstrukcję.',
 steps:['Zakończ pracę bez ładunku na haku; hak/zblocze ustaw w położeniu przewidzianym instrukcją (zwykle podniesione, bez zawieszonego ładunku i zawiesi grożących zaczepieniem).',
 'Ustaw wysięg/wodzak w położeniu wymaganym instrukcją dla pozycji wolno wiatrowej.',
 'Zwolnij hamulec mechanizmu obrotu w sposób przewidziany instrukcją (przełącznik/tryb „wolny obrót”, zwolnienie hamulca) i potwierdź wskazaniem, że obrót jest wolny.',
 'Sprawdź, czy wysięgnik może się swobodnie obracać i czy w zasięgu obrotu nie ma przeszkód, o które mógłby uderzyć.',
 'Zabezpiecz stanowisko sterowania i urządzenie zgodnie z instrukcją (wyłączenie, zamknięcie kabiny, kleszcze dla żurawia szynowego).'],
 criteria:['Bez ładunku na haku, hak w położeniu z instrukcji.','Hamulec obrotu faktycznie zwolniony, potwierdzone wskazaniem.','Wolna przestrzeń obrotu wysięgnika.'],
 errors:['Zostawianie ładunku lub zawiesi na haku.','Zwolnienie hamulca przy przeszkodach w zasięgu obrotu.','Pomijanie zabezpieczenia kabiny/stanowiska po pracy.'],
 formula:'„Ustawiam żuraw w pozycji wolno wiatrowej: bez ładunku, hak i wysięg w położeniu z instrukcji, zwalniam hamulec mechanizmu obrotu i potwierdzam wskazanie wolnego obrotu. Wysięgnik ma swobodnie ustawiać się z wiatrem, a w zasięgu obrotu nie może być przeszkód. Na końcu zabezpieczam stanowisko.”',
 related:[218,240,388]},
{n:20,title:'Przeprowadzenie próby działania blokady „zerowej”',
 goal:'Potwierdzić, że blokada „zerowa” uniemożliwia samoczynny rozruch mechanizmów po zaniku i powrocie zasilania lub po włączeniu urządzenia, dopóki elementy sterownicze nie wrócą do położenia neutralnego.',
 steps:['Przygotuj żuraw do próby zgodnie z instrukcją: strefa pracy wolna, hak bez ładunku.',
 'Włącz zasilanie/urządzenie przy elementach sterowniczych w położeniu neutralnym i potwierdź normalną gotowość.',
 'Zgodnie z procedurą z instrukcji zasymuluj warunek próby (np. wyłączenie i ponowne włączenie zasilania przy wychylonym manipulatorze, jeśli instrukcja przewiduje taką próbę) — mechanizm nie może ruszyć samoczynnie.',
 'Dopiero po powrocie manipulatora do położenia neutralnego i świadomym uruchomieniu zgodnie z instrukcją sterowanie ma działać normalnie.',
 'Samoczynny ruch po powrocie zasilania = usterka: wyłącz urządzenie, zgłoś konserwatorowi, nie eksploatuj.'],
 criteria:['Rozumiesz sens blokady: brak samoczynnego rozruchu po powrocie napięcia.','Próba tylko według procedury z instrukcji, przy wolnej strefie.','Po próbie normalne uruchomienie wymaga położenia neutralnego.'],
 errors:['Improwizowanie próby poza procedurą z instrukcji.','Próba z ładunkiem na haku.','Bagatelizowanie samoczynnego ruchu mechanizmu.'],
 formula:'„Przeprowadzam próbę blokady zerowej według instrukcji. Po zaniku i powrocie zasilania mechanizmy nie mogą ruszyć samoczynnie, nawet przy wychylonym manipulatorze. Sterowanie ma zadziałać dopiero po powrocie manipulatora do położenia neutralnego i świadomym uruchomieniu.”',
 related:[211,212,213,233]},
{n:21,title:'Wykonanie innej czynności wynikającej z instrukcji eksploatacji przedmiotowego urządzenia',
 goal:'Wykazać się uniwersalnym schematem wykonania dowolnej czynności obsługowej z instrukcji eksploatacji tego konkretnego żurawia — tej, którą wskaże komisja.',
 steps:['Wysłuchaj polecenia i nazwij czynność; odszukaj ją w instrukcji eksploatacji urządzenia i potwierdź zakres oraz warunki wykonania.',
 'Przygotuj urządzenie i stanowisko: zabezpiecz strefę, dobierz środki ochrony indywidualnej, narzędzia i materiały dopuszczone instrukcją.',
 'Wykonaj czynność krok po kroku według instrukcji, komentując komisji, co robisz i dlaczego; nie wychodź poza zakres obsługi — naprawy należą do konserwatora.',
 'Oceń wynik według kryteriów z instrukcji i podejmij decyzję: urządzenie sprawne albo zakaz pracy i zgłoszenie usterki.',
 'Zakończ czynność przywróceniem urządzenia do stanu bezpiecznego i wpisem/zgłoszeniem zgodnie z zasadami dziennika konserwacji.'],
 criteria:['Pracujesz z instrukcją konkretnego urządzenia, nie z pamięci „jak zwykle”.','Komentujesz czynności i kryteria oceny.','Kończysz decyzją: sprawne / zakaz pracy + zgłoszenie.'],
 errors:['Wykonywanie czynności spoza zakresu obsługi operatora.','Pomijanie warunków wstępnych z instrukcji (położenie, temperatura, odciążenie).','Brak decyzji końcowej i wpisu/zgłoszenia.'],
 formula:'„Czynność wykonuję według instrukcji eksploatacji tego urządzenia: najpierw sprawdzam zakres i warunki, przygotowuję stanowisko i środki ochrony, potem wykonuję kolejne kroki, komentując je. Wynik oceniam według kryteriów z instrukcji i kończę decyzją — urządzenie sprawne albo zakaz pracy i zgłoszenie konserwatorowi.”',
 related:[28,41,100]}
];

// --- UI kart OTC ---
let otcCurrent=null,otcRevealed=false;
function otcStat(card){return statFor('otc:cranes:'+card.n)}
function otcMastery(card){const x=state.stats['otc:cranes:'+card.n];return x?.otcMastery||((Number(x?.attempts)||0)>0?'practice':'new')}
function otcMasteryLabel(m){return {known:'🟢 Umiem',practice:'🟡 Ćwiczę',repeat:'🔴 Do powtórki',new:'⚪ Jeszcze nie ćwiczona'}[m]||'⚪ Jeszcze nie ćwiczona'}
function otcRandomCard(excludeN){
  const pool=OTC_CARDS.filter(c=>c.n!==excludeN);
  return pool[Math.floor(Math.random()*pool.length)];
}
function otcStatsSummary(){
  const known=OTC_CARDS.filter(c=>otcMastery(c)==='known').length;
  const repeat=OTC_CARDS.filter(c=>otcMastery(c)==='repeat').length;
  const seen=OTC_CARDS.filter(c=>(state.stats['otc:cranes:'+c.n]?.attempts||0)>0).length;
  return {known,repeat,seen,total:OTC_CARDS.length};
}
function rateOtcCard(card,status){
  const st=otcStat(card);
  st.attempts++;registerStudyDay();
  st.otcMastery=status;st.otcMasteryUpdated=Date.now();
  if(status==='known'){st.correct++;st.weakStreak=0;updateSRS(st,true);state.xp=(state.xp||0)+7}
  else if(status==='repeat'){st.wrong++;st.weakStreak=0;updateSRS(st,false);state.xp=(state.xp||0)+1}
  else{st.lastAttempt=Date.now();st.due=Date.now()+86400000;state.xp=(state.xp||0)+3}
  saveState();
  return st;
}
function ensureOtcUI(){
  const app=document.querySelector('.app'),footer=document.querySelector('.footer');
  if(app&&!document.getElementById('otcPanel')){
    const el=document.createElement('div');
    el.id='otcPanel';el.className='card hidden';
    app.insertBefore(el,footer);
  }
}
function hideOtcPanel(){document.getElementById('otcPanel')?.classList.add('hidden')}
function showOtcCards(){
  ensureOtcUI();hideMainPanels();
  const panel=document.getElementById('otcPanel');
  if(activeMachine!=='cranes'){
    panel.innerHTML=`<div class="toolbar"><div><h1>🏗️ Karty OTC — żurawie</h1>
      <div class="small">Wytyczne UDT egzaminu praktycznego dotyczą żurawi wieżowych i szybkomontujących.</div></div>
      <button class="secondary" onclick="backToMenu()">Zamknij</button></div>
      <p class="small" style="margin-top:12px">Przełącz moduł na Żurawie wieżowe, żeby ćwiczyć 21 czynności OTC.</p>
      <div class="row" style="margin-top:8px"><button onclick="selectMachine('cranes');showOtcCards()">🏗️ Przejdź do żurawi</button></div>`;
    panel.classList.remove('hidden');window.scrollTo({top:0,behavior:'smooth'});return;
  }
  const s=otcStatsSummary();
  panel.innerHTML=`
    <div class="toolbar"><div><h1>🏗️ Karty OTC — egzamin praktyczny</h1>
    <div class="small">21 czynności obsługi technicznej codziennej z wytycznych UDT (żurawie wieżowe i szybkomontujące, wyd. 2, 31.03.2021). Komisja wskazuje JEDNĄ czynność, bez możliwości poprawy — niezaliczenie kończy egzamin.</div></div>
    <button class="secondary" onclick="backToMenu()">Zamknij</button></div>
    <div class="row" style="margin-top:12px">
      <div class="stat"><span class="small">Karty</span><b>${s.total}</b></div>
      <div class="stat"><span class="small">Przerobione</span><b>${s.seen}/${s.total}</b></div>
      <div class="stat"><span class="small">🟢 Umiem</span><b>${s.known}</b></div>
      <div class="stat"><span class="small">🔴 Do powtórki</span><b>${s.repeat}</b></div>
    </div>
    <p class="small" style="margin-top:12px">Ćwicz jak na egzaminie: losujesz czynność, mówisz na głos, co robisz krok po kroku i co powiesz komisji, dopiero potem odsłaniasz wzorzec i oceniasz się uczciwie. Samoocena zapisuje się do SRS.</p>
    <div class="row" style="margin-top:8px">
      <button onclick="drawOtcCard()">🎲 Losuj czynność OTC</button>
      <button onclick="startOtcSimulator()">🎓 Symulator komisji</button>
      <button class="secondary" onclick="showDailyMaintenance()">🔍 Pytania o obsługę codzienną</button>
    </div>
    <div class="otc-list">${OTC_CARDS.map(c=>`
      <button class="otc-row" onclick="openOtcCard(${c.n})">
        <span class="otc-num">${c.n}</span>
        <span class="otc-text"><b>${escapeHtml(c.title)}</b></span>
        <span class="otc-meta">${otcMasteryLabel(otcMastery(c))}</span>
      </button>`).join('')}
    </div>`;
  panel.classList.remove('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
}
function drawOtcCard(){
  const card=otcRandomCard(otcCurrent?otcCurrent.n:null);
  openOtcCard(card.n,true);
}
function openOtcCard(n,drawn=false){
  ensureOtcUI();
  const card=OTC_CARDS.find(c=>c.n===n);if(!card)return;
  otcCurrent=card;otcRevealed=false;
  hideMainPanels();
  const panel=document.getElementById('otcPanel');
  const related=(card.related||[]).filter(id=>QUESTIONS.some(q=>q.id===id));
  panel.innerHTML=`
    <div class="toolbar"><div><span class="pill">OTC ${card.n}/21</span>
    <span class="oral-status-badge ${otcMastery(card)}">${otcMasteryLabel(otcMastery(card))}</span></div>
    <button class="secondary" onclick="showOtcCards()">← Lista kart</button></div>
    <div class="oral-command"><span>${drawn?'KOMISJA WSKAZUJE CZYNNOŚĆ':'CZYNNOŚĆ OTC Z WYTYCZNYCH UDT'}</span>
      <h2>${escapeHtml(card.title)}</h2>
      <p><b>Cel:</b> ${escapeHtml(card.goal)}</p>
      <p class="small">Najpierw powiedz na głos, jak wykonasz czynność krok po kroku i co powiesz komisji. Potem odsłoń wzorzec.</p>
      <div class="row"><button onclick="revealOtcCard()" id="otcRevealBtn">Pokaż wzorzec</button>
      <button class="secondary" onclick="drawOtcCard()">🎲 Losuj inną</button></div>
      ${otcVoiceBlockHTML('otcVoice','Powiedz formułkę do komisji na głos albo wpisz ją poniżej. Aplikacja sprawdzi kluczowe elementy karty i pokaże, czego zabrakło.')}
    </div>
    <div id="otcAnswer" class="hidden">
      <div class="oral-answer-block"><b>Wykonanie krok po kroku</b>
        <ol>${card.steps.map((x,i)=>`<li><b>${i+1}.</b> ${escapeHtml(x)}</li>`).join('')}</ol></div>
      <div class="oral-answer-block"><b>✅ Na co patrzeć / kryteria zaliczenia</b>
        <ul>${card.criteria.map(x=>`<li>${escapeHtml(x)}</li>`).join('')}</ul></div>
      <div class="oral-answer-block trap"><b>⚠️ Typowe błędy</b>
        <ul>${card.errors.map(x=>`<li>${escapeHtml(x)}</li>`).join('')}</ul></div>
      <div class="oral-answer-block model"><b>🎙️ Formułka do komisji</b><p>${escapeHtml(card.formula)}</p></div>
      ${related.length?`<div class="oral-answer-block"><b>Powiązane pytania z bazy</b>
        <div class="row" style="margin-top:8px">${related.map(id=>`<button class="secondary mini-btn" onclick="openQuestionDetail(${id})">Pytanie ${id}</button>`).join('')}</div></div>`:''}
      <div class="oral-status-actions"><span>Samoocena:</span>
        <button onclick="rateCurrentOtc('known')">🟢 Umiem</button>
        <button class="secondary" onclick="rateCurrentOtc('practice')">🟡 Ćwiczę</button>
        <button class="danger" onclick="rateCurrentOtc('repeat')">🔴 Do powtórki</button>
      </div>
      <p id="otcRated" class="small"></p>
    </div>`;
  panel.classList.remove('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
}
function revealOtcCard(){
  otcRevealed=true;
  document.getElementById('otcAnswer')?.classList.remove('hidden');
  document.getElementById('otcRevealBtn')?.classList.add('hidden');
}
function rateCurrentOtc(status){
  if(!otcCurrent)return;
  rateOtcCard(otcCurrent,status);
  const el=document.getElementById('otcRated');
  if(el)el.textContent=`Zapisano: ${otcMasteryLabel(status)}. `+(status==='known'?'Następna powtórka według SRS.':status==='repeat'?'Karta wraca do powtórki od razu — wróć do niej jeszcze dziś.':'Karta wróci jutro.');
  const badge=document.querySelector('#otcPanel .oral-status-badge');
  if(badge){badge.textContent=otcMasteryLabel(status);badge.className='oral-status-badge '+status}
}

// --- Integracja z ekranami (łańcuch wrapperów jak w 7.4.0) ---
const _hideMainPanels750=window.hideMainPanels;
window.hideMainPanels=function(){_hideMainPanels750();hideOtcPanel()};
const _backToMenu750=window.backToMenu;
window.backToMenu=function(){hideOtcPanel();_backToMenu750()};
const _showMachinePicker750=window.showMachinePicker;
window.showMachinePicker=function(addHistory=true){hideOtcPanel();_showMachinePicker750(addHistory)};
const _updateMachineUI750=window.updateMachineUI;
window.updateMachineUI=function(){_updateMachineUI750();hideOtcPanel()};
window.addEventListener('DOMContentLoaded',()=>{ensureOtcUI()});

// === 7.6.0: symulator komisji OTC + nagrywanie odpowiedzi ustnej ===
// Symulator: komisja wskazuje JEDNĄ losową czynność, timer, odpowiedź
// zatwierdzana bez poprawy, potem dopytania jak komisja i wynik na końcu.
// Głos: Web Speech API (jak trener ustny) + nagranie audio do odsłuchania;
// analiza kluczowych elementów karty przez ten sam silnik co oral_ai.js,
// z fallbackiem na ręczne wpisanie odpowiedzi.

const OTC_FOLLOWUPS760={
1:['A co, jeśli decyzja zezwalająca na eksploatację straciła ważność wczoraj?','W dzienniku konserwacji jest wpis o usterce bez potwierdzenia usunięcia. Co robisz?','Czym różni się protokół badania od decyzji zezwalającej na eksploatację?'],
2:['Piktogram jest zamalowany farbą. Możesz pracować?','Numer na tabliczce nie zgadza się z dokumentacją. Co robisz?','Do czego służy tablica udźwigów i kiedy do niej zaglądasz?'],
3:['Zapadka haka nie wraca sprężyście. Co robisz?','Czy hak można naprawić spawaniem?','Co sprawdzasz w zbloczu poza samym hakiem?'],
4:['Na linie widzisz kilka zerwanych drutów. Skąd wiesz, czy to już dyskwalifikuje linę?','Dlaczego oględziny liny tylko przy zatrzymanym mechanizmie?','Co oznacza nierówne ułożenie zwojów na bębnie?'],
5:['A co, jeśli wyłącznik krańcowy nie zadziała?','Dlaczego próba na najmniejszej prędkości i bez ładunku?','Po zadziałaniu wyłącznika który ruch ma być możliwy?'],
6:['Po co zwoje zapasowe na bębnie?','Co się stanie, jeśli lina odwije się całkowicie?','Dlaczego nie opuszczasz haka do samej ziemi?'],
7:['Wodzak zatrzymał się na ograniczniku mechanicznym, nie wyłącznikiem. Zaliczysz próbę?','Dlaczego sprawdzasz oba końce wysięgnika?','Co robisz po zadziałaniu wyłącznika?'],
8:['Wysięg minimalny to wysięgnik podniesiony czy opuszczony?','A co, jeśli wyłącznik nie zadziała?','Dlaczego próba bez ładunku?'],
9:['Jaki udźwig ma żuraw przy wysięgu maksymalnym?','A co, jeśli wyłącznik nie zadziała?','Co obserwujesz podczas próby poza samym ruchem?'],
10:['Po co są kleszcze przeciwwiatrowe?','Żuraw zostaje na noc przy zapowiadanym wietrze. Co robisz z kleszczami?','Sprawdzasz jedną parę kleszczy czy wszystkie?'],
11:['Brakuje zawleczki sworznia. Możesz pracować?','Czy operator naprawia połączenia konstrukcji samodzielnie?','Jak sprawdzasz połączenia bez wspinania się na konstrukcję?'],
12:['Fundament jest podmyty po deszczu. Co robisz?','Skąd wiesz, jakie odchylenie poziomu jest dopuszczalne?','Dlaczego nie wolno „pracować ostrożniej” przy złym posadowieniu?'],
13:['Konfiguracja żurawia nie zgadza się z dokumentacją montażu. Co robisz?','Co sprawdzasz w strefie pracy przeciwwysięgnika?','Dlaczego zmiana konfiguracji zmienia udźwigi?'],
14:['Dlaczego przed jazdą zwalniasz kleszcze?','Żuraw zatrzymał się na odboju. Co to oznacza?','Jak zabezpieczasz żuraw po próbie?'],
15:['Manipulator nie wraca do położenia neutralnego. Co robisz?','Po naciśnięciu STOP jak ponownie uruchamiasz żuraw?','Kierunek ruchu nie zgadza się z oznaczeniem. Możesz pracować?'],
16:['Przed czym chroni to urządzenie i co się stanie po jego zadziałaniu?','Czy wolno mostkować zabezpieczenie na czas próby?','Skąd bierzesz procedurę próby tego urządzenia?'],
17:['Ładunek powoli opada po zatrzymaniu. Co robisz?','Dlaczego próba na niewielkiej wysokości?','Skąd wiesz, że masa ładunku jest dopuszczalna dla tego wysięgu?'],
18:['Wysięg samoczynnie rośnie pod ładunkiem. Co robisz?','Dlaczego sprawdzasz tablicę udźwigów przed zmianą wysięgu z ładunkiem?','Co robisz przed obserwacją hamulca z wahaniami ładunku?'],
19:['Dlaczego pozycja wolno wiatrowa chroni konstrukcję?','Co zostawiasz na haku na noc?','Co sprawdzasz w zasięgu obrotu wysięgnika?'],
20:['Po co jest blokada zerowa?','Manipulator był wychylony, gdy wróciło zasilanie. Co ma się stać?','Czy próbę blokady możesz improwizować poza instrukcją?'],
21:['Skąd bierzesz zakres i warunki tej czynności?','Gdzie kończy się obsługa operatora, a zaczyna praca konserwatora?','Jak kończysz czynność: jaka decyzja i jaki wpis?']
};
function otcFollowups760(card,analysis){
  const bank=OTC_FOLLOWUPS760[card.n]||[];
  const out=[];
  // Najpierw dopytanie o brakujący element odpowiedzi, potem z banku karty.
  const missing=(analysis&&analysis.missing||[])[0];
  if(missing)out.push('Doprecyzuj: '+missing.text.replace(/[.!?]+$/,'').toLowerCase()+'.');
  bank.forEach(q=>{if(out.length<3&&!out.includes(q))out.push(q)});
  return out.slice(0,3);
}
function otcAnalyze760(card,transcript){
  const task={steps:card.steps,answer:card.formula,trap:(card.errors||[]).join(' ')};
  if(typeof analyzeOralAnswer==='function')return analyzeOralAnswer(task,transcript);
  // Fallback bez oral_ai.js: proste sprawdzenie słów kluczowych z formułki.
  const words=[...new Set(String(card.formula).toLowerCase().replace(/[^a-ząćęłńóśźż ]/gi,' ').split(' ').filter(w=>w.length>=5))].slice(0,20);
  const t=String(transcript||'').toLowerCase();
  const hits=words.filter(w=>t.includes(w.slice(0,6)));
  const score=words.length?Math.round(hits.length/words.length*100):0;
  return {score,covered:[],missing:score<70?[{text:'Kluczowe elementy formułki do komisji'}]:[],wordCount:t.split(/\s+/).filter(Boolean).length};
}
function otcVoiceSupported760(){return !!(window.SpeechRecognition||window.webkitSpeechRecognition)}
function otcVoiceBlockHTML(prefix,hint,showAnalyze=true){
  return `<div class="otc-voice">
    <div class="toolbar"><b>🎤 Odpowiedź ustna</b>
    <button class="secondary mini-btn" id="${prefix}Btn" onclick="toggleOtcVoice('${prefix}')">🎤 Nagraj odpowiedź</button></div>
    <p class="small">${hint}</p>
    <div id="${prefix}Status" class="oral-voice-status">${otcVoiceSupported760()?'Transkrypcja mowy jest obsługiwana.':'Brak automatycznej transkrypcji w tej przeglądarce — wpisz odpowiedź ręcznie poniżej, analiza działa tak samo.'}</div>
    <audio id="${prefix}Playback" class="hidden" controls></audio>
    <textarea id="${prefix}Text" class="oral-transcript" placeholder="Twoja odpowiedź pojawi się tutaj. Możesz ją też wpisać lub poprawić ręcznie."></textarea>
    ${showAnalyze?`<div class="row"><button class="secondary" onclick="analyzeOtcVoice('${prefix}')">🤖 Sprawdź kluczowe elementy</button></div>`:''}
    <div id="${prefix}Result"></div>
  </div>`;
}
const OTC_VOICE760={recognition:null,recorder:null,chunks:[],listening:false,prefix:null,finalText:''};
function otcVoiceStatus760(prefix,text,kind=''){
  const el=document.getElementById(prefix+'Status');if(!el)return;
  el.textContent=text;el.className='oral-voice-status '+kind;
}
async function toggleOtcVoice(prefix){
  if(OTC_VOICE760.listening){stopOtcVoice();return}
  const ta=document.getElementById(prefix+'Text');if(!ta)return;
  OTC_VOICE760.prefix=prefix;OTC_VOICE760.finalText=ta.value.trim();
  OTC_VOICE760.chunks=[];
  let mediaOk=false;
  try{
    if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder){
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      OTC_VOICE760.recorder=new MediaRecorder(stream);
      OTC_VOICE760.recorder.ondataavailable=e=>{if(e.data.size)OTC_VOICE760.chunks.push(e.data)};
      OTC_VOICE760.recorder.onstop=()=>{
        const blob=new Blob(OTC_VOICE760.chunks,{type:OTC_VOICE760.recorder.mimeType||'audio/webm'});
        const audio=document.getElementById(prefix+'Playback');
        if(audio){audio.src=URL.createObjectURL(blob);audio.classList.remove('hidden')}
        stream.getTracks().forEach(t=>t.stop());
      };
      OTC_VOICE760.recorder.start();mediaOk=true;
    }
  }catch(e){mediaOk=false}
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(SR){
    try{
      const rec=new SR();rec.lang='pl-PL';rec.continuous=true;rec.interimResults=true;
      rec.onresult=e=>{
        let interim='';
        for(let i=e.resultIndex;i<e.results.length;i++){
          const txt=e.results[i][0].transcript;
          if(e.results[i].isFinal)OTC_VOICE760.finalText=(OTC_VOICE760.finalText+' '+txt).trim();else interim+=txt;
        }
        ta.value=(OTC_VOICE760.finalText+(interim?' '+interim:'')).trim();
      };
      rec.onerror=e=>otcVoiceStatus760(prefix,'Rozpoznawanie mowy: '+e.error+' — możesz wpisać odpowiedź ręcznie.','bad');
      rec.onend=()=>{if(OTC_VOICE760.listening){try{rec.start()}catch(_){}}};
      OTC_VOICE760.recognition=rec;rec.start();
    }catch(e){OTC_VOICE760.recognition=null}
  }
  if(!mediaOk&&!OTC_VOICE760.recognition){
    otcVoiceStatus760(prefix,'Nie udało się uruchomić mikrofonu. Wpisz odpowiedź ręcznie — analiza kluczowych elementów działa tak samo.','bad');
    return;
  }
  OTC_VOICE760.listening=true;
  const btn=document.getElementById(prefix+'Btn');
  if(btn){btn.textContent='⏹ Zatrzymaj nagrywanie';btn.classList.add('recording')}
  otcVoiceStatus760(prefix,OTC_VOICE760.recognition?'Nagrywam i zamieniam mowę na tekst…':'Nagrywam audio. Transkrypcji brak — wpisz odpowiedź ręcznie po nagraniu.','live');
}
function stopOtcVoice(){
  const prefix=OTC_VOICE760.prefix;
  OTC_VOICE760.listening=false;
  try{OTC_VOICE760.recognition&&OTC_VOICE760.recognition.stop()}catch(_){}
  try{if(OTC_VOICE760.recorder&&OTC_VOICE760.recorder.state!=='inactive')OTC_VOICE760.recorder.stop()}catch(_){}
  OTC_VOICE760.recognition=null;
  if(prefix){
    const btn=document.getElementById(prefix+'Btn');
    if(btn){btn.textContent='🎤 Nagraj odpowiedź';btn.classList.remove('recording')}
    otcVoiceStatus760(prefix,'Nagranie zatrzymane. Możesz poprawić tekst i uruchomić analizę.','ok');
  }
}
function otcAnalysisHTML760(analysis){
  const missing=(analysis.missing||[]).slice(0,5);
  const covered=(analysis.covered||[]).slice(0,5);
  return `<div class="oral-analysis" style="margin-top:10px">
    <div class="oral-score"><b>${analysis.score}%</b><span>${analysis.score>=88?'Odpowiedź kompletna, jak do komisji.':analysis.score>=68?'Dobra baza — komisja mogłaby dopytać o braki.':analysis.score>=42?'Częściowo poprawna — brakuje ważnych elementów.':'Za krótko albo nietrafione. Odsłoń wzorzec i spróbuj jeszcze raz.'}</span></div>
    <div class="oral-analysis-grid">
      <div><b>✅ Elementy wzorca wykryte w Twojej odpowiedzi</b><ul>${covered.length?covered.map(x=>`<li>${escapeHtml(x.text)}${x.hits&&x.hits.length?` <span class="small">(rozpoznano: ${escapeHtml(x.hits.slice(0,4).join(', '))})</span>`:''}</li>`).join(''):'<li>Brak pewnie wykrytych elementów.</li>'}</ul></div>
      <div><b>📋 Czego zabrakło</b><ul>${missing.length?missing.map(x=>`<li>${escapeHtml(x.text)}</li>`).join(''):'<li>Nie wykryto istotnych braków.</li>'}</ul></div>
    </div></div>`;
}
function analyzeOtcVoice(prefix){
  if(OTC_VOICE760.listening)stopOtcVoice();
  const card=prefix==='otcSimVoice'?(OTC_SIM760&&OTC_SIM760.card):otcCurrent;
  const ta=document.getElementById(prefix+'Text'),out=document.getElementById(prefix+'Result');
  if(!card||!ta||!out)return;
  const transcript=ta.value.trim();
  if(transcript.length<3){otcVoiceStatus760(prefix,'Najpierw nagraj albo wpisz odpowiedź.','bad');return}
  out.innerHTML=otcAnalysisHTML760(otcAnalyze760(card,transcript));
}

// --- Symulator komisji OTC ---
const OTC_SIM760={card:null,phase:null,timer:null,left:0,startedAt:0,followups:[],followupIdx:0,answers:[]};
function otcSimStopTimer(){if(OTC_SIM760.timer){clearInterval(OTC_SIM760.timer);OTC_SIM760.timer=null}}
function otcSimStartTimer(seconds,onTimeout){
  otcSimStopTimer();OTC_SIM760.left=seconds;
  const render=()=>{
    const el=document.getElementById('otcSimTimer');if(!el)return;
    const m=Math.floor(OTC_SIM760.left/60),s=OTC_SIM760.left%60;
    el.textContent=`${m}:${String(s).padStart(2,'0')}`;
    el.classList.toggle('timer-danger',OTC_SIM760.left<=30);
  };
  render();
  OTC_SIM760.timer=setInterval(()=>{
    OTC_SIM760.left--;render();
    if(OTC_SIM760.left<=0){otcSimStopTimer();try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}onTimeout&&onTimeout()}
  },1000);
}
function startOtcSimulator(){
  ensureOtcUI();
  if(activeMachine!=='cranes'){showOtcCards();return}
  stopOtcVoice();
  const card=otcRandomCard(OTC_SIM760.card?OTC_SIM760.card.n:null);
  OTC_SIM760.card=card;OTC_SIM760.phase='answer';OTC_SIM760.followups=[];OTC_SIM760.followupIdx=0;OTC_SIM760.answers=[];
  OTC_SIM760.startedAt=Date.now();otcCurrent=card;otcRevealed=false;
  hideMainPanels();
  const panel=document.getElementById('otcPanel');
  panel.innerHTML=`
    <div class="toolbar"><div><span class="pill">🎓 SYMULATOR KOMISJI OTC</span>
    <span class="pill">⏱️ <b id="otcSimTimer">3:00</b></span></div>
    <button class="secondary" onclick="otcSimAbort()">Przerwij symulację</button></div>
    <div class="oral-command"><span>KOMISJA WSKAZUJE CZYNNOŚĆ — JEDNA, BEZ MOŻLIWOŚCI POPRAWY</span>
      <h2>${escapeHtml(card.title)}</h2>
      <p><b>Cel:</b> ${escapeHtml(card.goal)}</p>
      <p class="small">Masz 3 minuty. Powiedz na głos albo wpisz, jak wykonasz czynność krok po kroku i co powiesz komisji. Po zatwierdzeniu nie ma poprawy — komisja zada dopytania, wynik na końcu.</p>
      ${otcVoiceBlockHTML('otcSimVoice','Nagraj odpowiedź albo wpisz ją ręcznie. Analiza pokaże się dopiero w wyniku końcowym.',false)}
      <div class="row" style="margin-top:10px"><button onclick="otcSimSubmitAnswer()">Zatwierdź odpowiedź (bez poprawy)</button></div>
    </div>`;
  panel.classList.remove('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
  otcSimStartTimer(180,()=>{if(OTC_SIM760.phase==='answer')otcSimSubmitAnswer(true)});
}
function otcSimSubmitAnswer(timedOut=false){
  if(OTC_SIM760.phase!=='answer')return;
  if(OTC_VOICE760.listening)stopOtcVoice();
  otcSimStopTimer();
  const ta=document.getElementById('otcSimVoiceText');
  const answer=ta?ta.value.trim():'';
  OTC_SIM760.answers.push(answer);
  const analysis=otcAnalyze760(OTC_SIM760.card,answer);
  OTC_SIM760.followups=otcFollowups760(OTC_SIM760.card,analysis);
  OTC_SIM760.followupIdx=0;OTC_SIM760.phase='followup';
  otcSimRenderFollowup(timedOut);
}
function otcSimRenderFollowup(timedOut=false){
  const card=OTC_SIM760.card,idx=OTC_SIM760.followupIdx,total=OTC_SIM760.followups.length;
  const panel=document.getElementById('otcPanel');
  panel.innerHTML=`
    <div class="toolbar"><div><span class="pill">🎓 KOMISJA DOPYTUJE ${idx+1}/${total}</span>
    <span class="pill">⏱️ <b id="otcSimTimer">1:00</b></span></div>
    <button class="secondary" onclick="otcSimAbort()">Przerwij symulację</button></div>
    <div class="oral-command"><span>${timedOut?'CZAS ODPOWIEDZI MINĄŁ — KOMISJA PRZECHODZI DO DOPYTAŃ':'PYTANIE UZUPEŁNIAJĄCE KOMISJI'}</span>
      <h2>${escapeHtml(OTC_SIM760.followups[idx])}</h2>
      <p class="small">Czynność: ${escapeHtml(card.title)}. Masz minutę, odpowiedź zatwierdzasz bez poprawy.</p>
      ${otcVoiceBlockHTML('otcSimVoice','Odpowiedz na dopytanie na głos albo wpisz odpowiedź.')}
      <div class="row" style="margin-top:10px"><button onclick="otcSimSubmitFollowup()">${idx+1<total?'Zatwierdź i następne dopytanie':'Zatwierdź i pokaż wynik'}</button></div>
    </div>`;
  window.scrollTo({top:0,behavior:'smooth'});
  otcSimStartTimer(60,()=>{if(OTC_SIM760.phase==='followup')otcSimSubmitFollowup()});
}
function otcSimSubmitFollowup(){
  if(OTC_SIM760.phase!=='followup')return;
  if(OTC_VOICE760.listening)stopOtcVoice();
  otcSimStopTimer();
  const ta=document.getElementById('otcSimVoiceText');
  OTC_SIM760.answers.push(ta?ta.value.trim():'');
  OTC_SIM760.followupIdx++;
  if(OTC_SIM760.followupIdx<OTC_SIM760.followups.length)otcSimRenderFollowup();
  else otcSimFinish();
}
function otcSimFinish(){
  OTC_SIM760.phase='done';otcSimStopTimer();
  const card=OTC_SIM760.card;
  const combined=OTC_SIM760.answers.join(' ');
  const analysis=otcAnalyze760(card,combined);
  const seconds=Math.max(1,Math.round((Date.now()-OTC_SIM760.startedAt)/1000));
  const pass=analysis.score>=68;
  try{
    const key='udt_otc_sim_history_v1';
    const hist=JSON.parse(localStorage.getItem(key)||'[]');
    hist.push({date:new Date().toISOString(),n:card.n,score:analysis.score,pass,seconds});
    localStorage.setItem(key,JSON.stringify(hist.slice(-20)));
  }catch(e){}
  const panel=document.getElementById('otcPanel');
  panel.innerHTML=`
    <div class="toolbar"><div><span class="pill">🎓 WYNIK SYMULACJI KOMISJI</span></div>
    <button class="secondary" onclick="showOtcCards()">← Lista kart</button></div>
    <div class="oral-command"><span>${pass?'✅ CZYNNOŚĆ ZALICZONA (TRENINGOWO)':'❌ CZYNNOŚĆ NIEZALICZONA (TRENINGOWO)'}</span>
      <h2>${escapeHtml(card.title)}</h2>
      <p class="small">Wynik analizy odpowiedzi i dopytań: <b>${analysis.score}%</b> • czas ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} • próg treningowy 68%. Na prawdziwym egzaminie niezaliczenie tej jednej czynności kończy część praktyczną.</p>
      ${otcAnalysisHTML760(analysis)}
      <div class="oral-answer-block"><b>Wykonanie krok po kroku</b>
        <ol>${card.steps.map((x,i)=>`<li><b>${i+1}.</b> ${escapeHtml(x)}</li>`).join('')}</ol></div>
      <div class="oral-answer-block trap"><b>⚠️ Typowe błędy</b>
        <ul>${card.errors.map(x=>`<li>${escapeHtml(x)}</li>`).join('')}</ul></div>
      <div class="oral-answer-block model"><b>🎙️ Formułka do komisji</b><p>${escapeHtml(card.formula)}</p></div>
      <div class="oral-status-actions"><span>Samoocena karty:</span>
        <button onclick="rateCurrentOtc('known')">🟢 Umiem</button>
        <button class="secondary" onclick="rateCurrentOtc('practice')">🟡 Ćwiczę</button>
        <button class="danger" onclick="rateCurrentOtc('repeat')">🔴 Do powtórki</button>
      </div>
      <p id="otcRated" class="small"></p>
      <div class="row" style="margin-top:10px">
        <button onclick="startOtcSimulator()">🎓 Nowa symulacja (losowa czynność)</button>
        <button class="secondary" onclick="openOtcCard(${card.n})">Przećwicz tę kartę</button>
        <button class="secondary" onclick="showExamPlan()">📅 Plan do egzaminu</button>
      </div>
    </div>`;
  window.scrollTo({top:0,behavior:'smooth'});
}
function otcSimAbort(){
  otcSimStopTimer();stopOtcVoice();OTC_SIM760.phase=null;
  showOtcCards();
}
// Zatrzymaj timer i nagrywanie przy wyjściu z panelu OTC.
const _hideMainPanels760otc=window.hideMainPanels;
window.hideMainPanels=function(){otcSimStopTimer();if(OTC_VOICE760.listening)stopOtcVoice();_hideMainPanels760otc()};
const _backToMenu760otc=window.backToMenu;
window.backToMenu=function(){otcSimStopTimer();if(OTC_VOICE760.listening)stopOtcVoice();_backToMenu760otc()};
