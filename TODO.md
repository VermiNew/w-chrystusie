# W Chrystusie — Roadmap

## Ukończone

- [x] Router, layout, nawigacja z ikonami
- [x] Modlitwy — lista i widok szczegółowy (Markdown)
- [x] Śpiewnik — lista i widok szczegółowy (Markdown)
- [x] Pismo Święte — parser XML, przeglądanie ksiąg/rozdziałów/wersetów (wycofane — wersja protestancka)
- [x] Wyszukiwarka globalna
- [x] Strona główna (hero, kafelki sekcji, animacje)
- [x] Responsywny hamburger menu (fullscreen, backdrop blur, staggered animations)
- [x] Czcionki: Space Grotesk, Literata, Poppins (Google Fonts)
- [x] CSS variables — kolory i czcionki
- [x] Migracja danych z JSON na Markdown z frontmatter
- [x] Interaktywny różaniec — wybór tajemnic, krok po kroku, pasek postępu
- [x] Zmiana nazwy na „W Chrystusie"
- [x] Logo i favicon
- [x] Wyświetlanie źródła (link) w modlitwach i śpiewniku
- [x] Klikalne wyniki wyszukiwania — przenoszenie do widoku szczegółowego
- [x] Cytat biblijny (Mt 7,7–8) na stronie głównej
- [x] Ikona FaHandsPraying dla Różańca (navbar + kafelek)
- [x] Jeśli mniej jak 850px to włączyć już tryb z hamburgerem do nawigacji
- [x] Dokończyć cytat na urządzenia mobilne (stylowanie)
- [x] Minimalna szerokość strony to: 265px (nie mniej)
- [x] Zaawansowane filtrowanie i ranking wyników wyszukiwarki globalnej
- [x] Powrót z widoku szczegółowego z rozwiniętą kategorią i przywróconym scrollem
- [x] Ulubione, ostatnio otwierane i przywracanie pozycji czytania
- [x] Udostępnianie bezpośrednich linków do modlitw i pieśni
- [x] Tryb skupienia z dużą czcionką, zmianą rozmiaru i automatycznym przewijaniem
- [x] Modlitwa dnia i skrót „Kontynuuj” na stronie głównej
- [x] Zaplanowane ogłoszenia ukrywane do dnia publikacji
- [x] Dynamiczny identyfikator buildu i data ostatniej aktualizacji treści
- [x] Dostępne mobilne menu — focus trap, `inert`, przywracanie fokusu i obsługa niskich ekranów
- [x] Dostępna nazwa głównego pola wyszukiwarki
- [x] Unikalne metadane tras i treści — canonical, Open Graph, Twitter Card i JSON-LD
- [x] Statyczne wejścia HTML dla znanych tras, `sitemap.xml` i `robots.txt`
- [x] Strona „Źródła i materiały” z logotypami źródeł oraz polecanymi publikacjami

## Przebudowa wyglądu (grudzień 2026, gałąź `feat/przebudowa-wygladu`)

- [x] Nowe kolory i czcionki: Atkinson Hyperlegible w interfejsie, Literata w tytułach i tekstach modlitw; cztery motywy (jasny, ciemny, czytanie jasne, czytanie ciemne)
- [x] Akcent w kolorze szat liturgicznych dnia z kontrastem co najmniej 5:1 w każdym motywie (można wyłączyć w Ustawieniach)
- [x] Tryb dostępności: większy tekst, wyraźne ramki, prosta czcionka, bez animacji
- [x] Dolny pasek zakładek na telefonie i tablecie (Dziś, Modlitwy, Różaniec, Pismo, Więcej), pełne menu w nagłówku na komputerze — zastępuje menu hamburgerowe
- [x] Strona główna według pory dnia (Jutrznia, Anioł Pański / Regina Caeli, Koronka o 15:00, Nieszpory, Kompleta, różaniec dnia)
- [x] Różaniec i Koronka na wspólnym ekranie: paciorki na łuku, dotknięcie tekstu = dalej, bez dolnego paska podczas modlitwy
- [x] Jeden zestaw ikon (Lucide), bez ozdobników „w stylu AI” (rozmycia, etykiety nad tytułami, strzałki w przyciskach); listy rozwijane w stylu aplikacji
- [x] Przegląd tekstów interfejsu („Automatycznie” zamiast „Jak w telefonie”, jedna nazwa koronki, prosty opis przypomnień)
- [ ] Obrazy tajemnic różańca z domeny publicznej (Wikimedia Commons) — pobieranie z serwera było zablokowane limitem zapytań; do dodania z opisem autora i źródła
- [ ] Do decyzji: usunięcie nieużywanych już plików (komponenty `DevotionChoiceDialog` i `LiturgyToday`, `nav-tool-buttons.css`, `theme-toggle.css`, fonty Poppins i Space Grotesk w `public/fonts`)

## Do zrobienia — refaktor

- [x] Rozbicie monolitycznego `App.css` na osobne pliki CSS (bez zmiany styli) — etap 1: 19 ciągłych plików w `src/styles/`, importowanych w `App.css` w oryginalnej kolejności; zbudowany `dist/` bajtowo identyczny z poprzednim
- [ ] Etap 2 (opcjonalny): przenoszenie reguł do plików per komponent/strona — zmienia kolejność kaskady, wymaga porównania zrzutów ekranu przed/po dla każdej strony
- [x] Routing URL dla modlitw i pieśni (`/modlitwy/:id`, `/spiewnik/:id`)
- [x] Strona 404
- [x] Kafelek Różańca na stronie głównej
- [x] Meta tagi (`description`, `theme-color`) + `manifest.json` (PWA)
- [x] Kategorie pieśni (grupowanie jak w modlitwach)
- [x] `PrayersPage` i `SongbookPage` korzystają ze wspólnego `ContentCollectionPage` (lista + szczegół); strony przekazują tylko konfigurację i swoje dodatki
- [x] `GenesisPage` → `ScriptureBookPage` (obsługuje wszystkie księgi)

## Offline (założenie: jedno wejście online, potem wszystko działa bez internetu)

- [x] Service worker zapisuje wszystkie pliki aplikacji: każdą księgę Biblii, modlitwy, pieśni i obrazki stron (`asset-manifest.json`)
- [x] Po wdrożeniu niezmienione pliki kopiowane z poprzedniej wersji cache zamiast pobierania od nowa; pliki z hashem serwowane najpierw z cache
- [x] Wyszukiwarka (łącznie z Biblią) działa offline
- [x] Logo Wikiźródeł zapisane lokalnie (`public/sources/wikisource.svg`, jednokolorowe z Simple Icons) — działa offline
- [x] Obraz majowy w WebP (335 KB zamiast 2,9 MB); do zapisu offline trafiają tylko obrazki używane w kodzie
- [x] Oryginał `public/pictures/NMP_PIC_MAJ_0.png` (2,9 MB) jest używany: kliknięcie obrazu majowego albo link „Pobierz w pełnej jakości” otwiera go na żądanie; nie trafia do zapisu offline

## Do zrobienia — listy modlitw i pieśni

- [x] Pozycje z kategorią spoza `categoryOrder` są cicho pomijane — dodać fallback `'Bez kategorii'` na końcu
- [x] Liczba pozycji przy każdej kategorii (np. „Koronki (63)")
- [x] Filtrowanie/wyszukiwanie bezpośrednio na stronie (bez wychodzenia na `/szukaj`)
- [x] Zwijanie kategorii (accordion) — listy zawierają setki pozycji
- [x] Sortowanie alfabetyczne wewnątrz kategorii
- [x] Nawigacja prev/next między pozycjami w widoku szczegółu
- [x] Breadcrumb w widoku szczegółu — widoczna kategoria podczas czytania
- [x] Zastąpić `←` ikoną z react-icons (spójność z resztą UI)

## Do zrobienia — śpiewnik

- [x] Brak oznaczenia liturgicznego okresu przy kafelkach na liście (Adwent, Wielki Post itp.)
- [x] Brak trybu „powiększonej czcionki" do śpiewania z odległości (użycie na ekranie podczas Mszy)

## Do zrobienia — różaniec

- [x] `reset()` użyte wewnątrz `useEffect` bez `useCallback` — przy każdym render tworzy nową referencję, może powodować niechciane re-subskrypcje listenera klawiatury
- [x] Brak możliwości wznowienia modlitwy po opuszczeniu strony — wybrany zestaw i krok nie są persystowane (sessionStorage / URL param)
- [x] Wizualizacja paciorków — pasek bieżącej części (krzyżyk, 1 + 3 we wstępie; 1 + 10 w dziesiątku)
- [x] Podświetlanie tajemnic wg dnia tygodnia działa, ale brak informacji o tym że można odmówić inny zestaw w każdy dzień — brak tooltipa/opisu przy przyciskach
- [x] `← →` na klawiaturze nie działa gdy focus jest na przycisku nawigacyjnym (event listener na `window`, ale `button` może przechwycić `ArrowKey` przed scrollem)
- [x] Litania Loretańska jako opcjonalne zakończenie
- [x] Inne modlitwy opcjonalne na zakończenie różańca — do Litanii Loretańskiej doszły: Litania do św. Józefa, Litania do św. Michała Archanioła, „Wieczny odpoczynek”; można wybrać kilka, odmawiane po kolei

## Do zrobienia — koronka

- [x] Ten sam bug co różaniec: `reset()` bez `useCallback` w `useEffect` — nowa referencja przy każdym renderze
- [x] Brak persystencji kroku po opuszczeniu strony
- [x] Wstęp na ekranie wyboru tajemnic różańca w stylu koronki (bez dodatkowego kliknięcia)

## Do zrobienia — ogłoszenia

- [x] Paginacja listy ogłoszeń — po 20 pozycji, przycisk „Pokaż starsze (N)”; zmiana filtra wraca do pierwszej strony
- [x] `AnnouncementCard` robi `announcements.find()` po każdym renderze zamiast dostać gotowy obiekt jako prop
- [x] Brak filtrowania po kategorii/tagu ogłoszeń
- [x] Brak licznika nieprzeczytanych widocznego na liście (tylko badge w nav)

## Do zrobienia — ustawienia / powiadomienia (RemindersModal)

- [x] Ustawienia globalne w oknie ustawień: motyw (jak w telefonie / jasny / ciemny / sepia) i wielkość tekstu modlitw — wspólna z przyciskiem „Aa” na stronach czytania
- [x] Eksport/import ustawień przypomnień — obejmuje je „Kopia zapasowa” (plik JSON z ulubionymi, postępami, przypomnieniami, motywem i wielkością tekstu)
- [x] Po zamknięciu i ponownym otwarciu modalu `testStatus` nie jest czyszczony — widać stary wynik testu
- [x] Diagnostyka powiadomień jest zawsze widoczna — mogłaby być schowana za "Pokaż szczegóły"
- [ ] Brak Web Push — powiadomienia działają tylko gdy aplikacja jest otwarta (info jest w stopce, ale brak planu implementacji)

## Do zrobienia — informacje o aplikacji (AboutModal)

- [x] `✝` jako zwykły znak HTML zamiast ikony react-icons `FaCross` — niespójność
- [x] Brak wersji aplikacji (np. z `package.json`)
- [x] Brak informacji o ostatniej aktualizacji treści
- [x] Brak linku do strony parafii / twórcy
- [x] Stats — dodać liczbę ogłoszeń obok modlitw i pieśni
- [ ] Stats — rozważyć osobne uwzględnienie koronki i różańca

## Do zrobienia — motywy

- [x] Trzeci motyw „Sepia” (ciepły papier) do czytania wieczorem; przycisk przełącza jasny → ciemny → sepia; kolor paska przeglądarki (`theme-color`) zgodny z motywem
- [x] Przełącznik motywu nie reaguje na zmianę systemową `prefers-color-scheme` w trakcie sesji (brak nasłuchiwania na `MediaQueryList.change`)
- [x] Brak płynnej animacji przejścia między motywami (teraz zmiana jest natychmiastowa)
- [x] Ikona motywu w nav obraca się przy przełączaniu (z `prefers-reduced-motion` bez animacji)

## Do zrobienia — wyszukiwarka

- [x] Wyniki nie są sortowane — modlitwy, pieśni i wersety wyświetlają się w kolejności dodania, nie trafności
- [x] Brak podświetlenia frazy w snippecie wyników
- [x] Snippet zawsze obcina od początku (`body.slice(0, 120)`) — powinien pokazywać kontekst wokół dopasowania
- [x] Pismo Święte ma hardcoded limit 50 wyników, modlitwy i pieśni nie mają żadnego limitu
- [x] Brak debounce na input — search odpala się przy każdym keystroke, dla 224+230 pozycji może być odczuwalne
- [x] Wersety Pisma Świętego są klikalne i prowadzą do rozdziału; wyszukiwarka obejmuje wszystkie 64 księgi oraz ogłoszenia
- [x] Fraza wyszukiwania zapisywana w adresie (`?q=`) — powrót z wyniku przywraca wyniki
- [x] Filtry list modlitw i pieśni ignorują polskie znaki; poprawna odmiana liczebników („3 wyniki”, „2 pozycje”)
- [x] Historia ostatnich wyszukiwań — do 8 fraz pod pustym polem (zapis po otwarciu wyniku lub Enter), usuwanie pojedynczo i „Wyczyść”; obejmuje ją kopia zapasowa
- [x] `key={i}` (indeks) na elementach listy wyników — powinien być unikalny string

## Do zrobienia — tryb czytania z głosem (duży feature)

### Faza 1 — TTS (Web Speech API, zero zależności)
- [x] Przycisk "Czytaj" w widoku modlitwy/pieśni uruchamia `window.speechSynthesis`
- [x] Wybór głosu polskiego (`SpeechSynthesisVoice` z `lang: 'pl-PL'`) — `speechSynthesis.getVoices()` filtrowane po języku
- [x] Przyciski: Start / Pause / Stop; synchronizacja ze stanem komponentu
- [x] Czytanie krótkimi fragmentami (zdania/wersy) — Chrome urywa długie wypowiedzi; numery wersetów nie są czytane
- [x] Podświetlanie przy TTS — aktualnie czytany fragment (zdanie/wers) zaznaczony przez CSS Custom Highlight API (`::highlight(speech-current)`), bez opakowywania Markdownu w `<span>`; strona przewija się za czytaniem (`src/data/speechHighlight.ts`)
- [x] Podświetlanie słowo po słowie przy „Czytaj”: `onboundary` (`charIndex`, `charLength`) zaznacza czytane słowo w podświetlonym fragmencie (`::highlight(speech-word)`); głosy bez tych zdarzeń zostają przy podświetlaniu fragmentów

### Faza 2 — tryb skupienia (3 linie)
- [x] Przycisk „Skupienie” przy modlitwach, pieśniach, psalmach i rozdziałach Pisma: pełny ekran z jednym fragmentem naraz — poprzedni (zielony, przygaszony) nad nim, następny (szary) pod nim, pasek postępu i licznik „5 / 88” (`src/components/FocusMode.tsx`)
- [x] Fragmenty to te same kawałki, które czyta „Czytaj” (`splitForSpeech`: wersy litanijne po liniach, ciągły tekst po zdaniach) — jedna heurystyka zamiast dwóch zależnych od kategorii; Markdown na zwykłej stronie bez zmian
- [x] Sterowanie: strzałki, spacja, PageUp/PageDown, Home/End, przesunięcie palcem, przyciski; Esc kończy i wraca fokusem do przycisku
- [x] „Czytaj” w trybie skupienia czyta od bieżącego fragmentu i przesuwa widok razem z głosem; ręczna zmiana fragmentu zatrzymuje czytanie
- [x] Ekran nie gaśnie w trybie skupienia; wielkość tekstu z ustawień obowiązuje; bez animacji przy `prefers-reduced-motion`

### Faza 3 — rozpoznawanie mowy (Whisper / Web Speech API STT)
- [ ] Wariant A (prostszy): `window.SpeechRecognition` z `interimResults: true` — działa w Chrome/Edge, słabe wsparcie dla polskiego, zero kosztów
- [ ] Wariant B (lepszy): `whisper.cpp` skompilowany do WebAssembly (`whisper-wasm`) — działa offline, dobry polski, ale ~30–150 MB do pobrania przy pierwszym użyciu
- [ ] Wariant C (najlepszy UX): API zewnętrzne (OpenAI Whisper API / Deepgram) — wymaga backendu i klucza API, odpada dla statycznej PWA
- [ ] Podświetlanie słów przy STT: porównanie `transcript` (string ze SpeechRecognition) z tokenami tekstu modlitwy — fuzzy match bo Whisper może trochę inaczej zapisać słowo
- [ ] Zielone podświetlenie: `<mark class="word--spoken">` z `background: rgba(34,197,94,0.25)` i `transition: background 0.6s` — efekt fading przez zmianę opacity

### Uwagi architektoniczne
- [x] Tryb skupienia to osobna warstwa (portal do `<body>`), nie zmienia głównego layoutu
- [x] Tryb skupienia przykrywa nagłówek strony (pełny ekran) i ma własny przycisk wyjścia
- [x] `speechSynthesis` jest globalny — trzeba `cancel()` przy odmontowaniu komponentu i przy nawigacji
- [ ] Faza 1 jest warta zrobienia samodzielnie (małe nakłady, duża wartość); Faza 3 Wariant B to osobny projekt

## Do zrobienia — mobile UX

### Przycisk "Powrót" (back-button)
- [x] Wygląda jak link z podkreśleniem (`text-decoration: underline` on hover) — nie jak przycisk; brak tła, brak obramowania, brak ikony strzałki z react-icons
- [x] Na mobile (`max-width: 480px`) ma tylko `padding: 0.75rem 1rem` — obszar dotyku za mały na urządzeniach z grubymi palcami (min. 48×48px rekomendowane przez WCAG)
- [x] `position: sticky; top: var(--header-height)` — przyklejony do headera, ale na małych ekranach przysłania część treści podczas scrollowania
- [x] Wygląd niespójny z resztą UI — inne przyciski (chaplet, rosary nav) mają inny styl; brak wspólnego języka designu

### Różaniec i Koronka — nawigacja krok po kroku
- [x] `.rosary-nav-button` / `.chaplet-nav-button` — `background: none; border: none` — przyciski Wstecz/Dalej są tekstem, nie widocznymi przyciskami; na mobile trudno trafić
- [x] Brak minimalnej wysokości touch target na przyciskach nawigacyjnych (mają `padding: 0.5rem 0` — to za mało)
- [x] `← → klawiatura` hint widoczny na mobile — bezużyteczny tekst na touchscreen, powinien być ukryty na urządzeniach bez klawiatury (`@media (pointer: coarse)`)
- [x] Cały obszar kroku (`rosary-step`, `chaplet-step`) nie jest swipeable — brak obsługi gestów swipe left/right do nawigacji (standardowy gest na mobile)
- [x] Przyciski Wstecz/Dalej są na dole strony — przy długich modlitwach użytkownik musi scrollować do dołu żeby przejść dalej; rozważyć floating nav lub sticky footer
- [x] `max-width: 55ch` na `.rosary-nav` / `.chaplet-nav` — na bardzo małych ekranach (320px) może być za szeroki

### Ogólne mobile
- [x] `touch-action: manipulation` globalnie dla linków, przycisków i pól formularzy (`index.css`)
- [x] Brak `user-select: none` na przyciskach nawigacyjnych — przypadkowe zaznaczanie tekstu podczas szybkiego tapowania
- [x] Modalne (`RemindersModal`, `AboutModal`) — zamykanie przeciągnięciem w dół na ekranach dotykowych (`useSwipeToClose`), uchwyt nad oknem
- [x] Listy modlitw/pieśni na mobile — sprawdzone przy 320 px (6.12.2026): każdy element ma co najmniej 52 px wysokości, długie nazwy łamią się czytelnie

## Do zrobienia — ogólny wygląd

### Ikony i grafika
- [x] `✝` w AboutModal jako zwykły znak — zastąpić ikoną lub SVG z logo aplikacji

### Strona główna
- [x] Karta „Dzisiaj w liturgii” na stronie głównej: obchód dnia, okres, kolor szat, święto nakazane, najbliższe święto

### Typografia i spacing
- [x] `font-reading` (Literata) używana w widokach treści — sprawdzić czy załadowana dla wszystkich widoków szczegółowych (modlitwy, pieśni, koronka)
- [x] Brak `font-display: swap` w imporcie Google Fonts — może powodować FOUT przy wolnym połączeniu
- [x] Rozmiary czcionek spójne między sekcjami — `.prayer-text`, `.song-text` i `.chaplet-prayer` mają 1.1rem i tę samą skalę rozmiaru

### Animacje i interakcje
- [x] Staggered delay listy (`list-item-in`) hardcoded do 10 elementów — przy 224 modlitwach elementy po 10. nie mają animacji wejścia
- [x] Brak `prefers-reduced-motion` — wszystkie animacje powinny być wyłączone dla użytkowników z tą preferencją
- [x] Kafelki strony głównej: uniesienie przy hover tylko z myszą (`@media (hover: hover)`), na dotyku krótkie „wciśnięcie” (`:active`)

### Dark mode
- [x] `--color-darken` — sprawdzone: używana w `chaplet.css` i `reminder-toast.css` do przyciemniania koloru głównego, czarny jest poprawny w obu motywach
- [x] Brak `color-scheme: light` na `:root` (jest tylko `color-scheme: dark` w `[data-theme="dark"]`)

### PWA / meta
- [x] Brak `<meta name="apple-mobile-web-app-status-bar-style">` — pasek statusu iOS nie dopasowany do motywu

## Do zrobienia — UX modlitewny (charakter aplikacji)

### Atmosfera i klimat
- [ ] Ikona krzyża w hero animuje się przy hover — ale brak analogicznego ciepła w reszcie UI; rozważyć delikatne złote/bursztynowe akcenty kolorystyczne w miejscach modlitewnych (nagłówki treści, separatory)
- [x] Widok modlitwy/pieśni: tekst na `font-reading` (Literata) — sprawdzić czy `line-height` jest wystarczający do komfortowego czytania (rekomendowane 1.8–2.0 dla tekstu modlitewnego)
- [x] Odstęp między wersami w litaniach — usunięta dodatkowa pusta linia między akapitami (`white-space: pre-line` tylko na blokach, nie na kontenerze); odstęp 1,25em zamiast ~3em
- [x] Brak chwili ciszy — po zakończeniu różańca/koronki (`Zakończ ✓`) brak ekranu zakończenia; pojawia się intro bez żadnego "Amen" / podsumowania / momentu zatrzymania

### Nawigacja i orientacja
- [x] Użytkownik nie wie gdzie jest w aplikacji — brak breadcrumba ani aktywnego stanu w nav dla podstron (modlitwa szczegółowa, pieśń szczegółowa)
- [x] Back-button jest jedyną drogą powrotu — brak sugestii "co dalej" po przeczytaniu modlitwy (powiązane modlitwy, różaniec, koronka)
- [x] Strona główna nie zmienia się przy kolejnych wizytach — rozważyć "modlitwę dnia" lub "pieśń tygodnia" jako żywy element

### Desktop — komfort czytania
- [x] Szerokość tekstu modlitwy nieograniczona powyżej 960px — na szerokich monitorach linijki są za długie; `max-width: 65ch` na `.prayer-text` / `.song-text`
- [x] Brak trybu czytania fullwidth — możliwość ukrycia listy kategorii i czytania tylko tekstu (szczególnie przy długich modlitwach jak Różaniec Święty)
- [x] Przyciski akcji (Powrót, Źródło) są małe i blade — na desktop można sobie pozwolić na bardziej widoczne CTA

### Mobile — komfort modlitwy
- [x] Brak "keep screen awake" (`WakeLock API`) — ekran gaśnie w trakcie modlitwy różańcowej; użytkownik musi dotykać ekranu żeby go obudzić, co przerywa skupienie
- [x] Czcionka treści modlitwy na mobile — `1.1rem` (wspólna zmienna `--content-reading-font-size`, regulowana suwakiem)
- [x] Brak haptic feedback przy przejściu do następnego kroku różańca/koronki (`navigator.vibrate(10)`) — subtelna odpowiedź dotykowa
- [x] Po wejściu w modlitwę/pieśń header nie przysłania tekstu (sprawdzone na 375px); prawdziwy problem był inny — pasek narzędzi zajmował 3 rzędy nad tytułem, teraz na telefonie to jeden rząd kafelków
- [x] Tryb skupienia na telefonie — pływające przyciski zawijały się do 2 rzędów i zasłaniały tytuł; teraz jeden pełnej szerokości rząd

### Dostępność (a11y)
- [x] Brak `aria-label` na przyciskach Wstecz/Dalej w różańcu i koronce — czytniki ekranowe mówią tylko "button"
- [x] Brak `lang="pl"` na elementach z tekstem modlitwy — czytniki ekranowe mogą źle akcentować
- [x] Kontrast `--color-text-muted` na `--color-bg` — sprawdzić czy spełnia WCAG AA (4.5:1) dla małych tekstów
- [x] Brak `focus-visible` stylów na przyciskach nawigacyjnych różańca/koronki — klawiatura nie daje wizualnej informacji gdzie jest focus

## Do zrobienia — treść i design

- [x] Pismo Święte — pozyskać katolicką wersję z otwartą licencją (przekład ks. Jakuba Wujka z Wikiźródeł, domena publiczna)
- [x] Pismo Święte — 64 z 73 ksiąg, w tym cały Nowy Testament
- [x] Pismo Święte — Tobiasza i Judyty z wydania 1839–1840 (Wikiźródła), z widoczną informacją „Tekst przed korektą” (transkrypcja w większości nieskorygowana, dawna pisownia); poprawione błędne znaczniki wersetów Tob 11,3, Jdt 13,28, Jdt 16,30; Jdt 9 zachowuje numerację wydania (bez w. 16)
- [ ] Pismo Święte — brakujące księgi: Estery i Daniela (w wydaniu 1923 na Wikiźródłach tylko część protokanoniczna: 10 i 12 rozdziałów), Mądrości (w wydaniu 1839–1840 istnieją tylko rozdz. 1, 18, 19), Syracha, Barucha, 1 i 2 Machabejska (brak w Wikiźródłach)
- [ ] Gdy Wikiźródła skorygują Tobiasza i Judytę — ponownie uruchomić `npm run content:tobit` i `npm run content:judith`, a po pełnej korekcie usunąć `sourceQuality: unverified`
- [x] Mobile responsiveness — przegląd 320–420 px przy dostępności, trybie skupienia, kalendarzu i listach (5–6.12.2026); poprawione zakładki „O projekcie” i przyciski czytania
- [ ] Akcenty kolorystyczne — violet dla hover/active, rubric red dla dekoracji
- [ ] Kontenery czytania — subtelne obramowanie/cień dla widoków szczegółowych
- [x] Różaniec — wizualizacja paciorków
- [x] Różaniec — podświetlanie tajemnic wg dnia tygodnia
- [ ] Pieśni — uzupełnienie treści

## Do zrobienia — SEO, indeksowanie i wdrożenie produkcyjne

- [x] Ustawić docelowy `VITE_SITE_URL` (najpierw `https://w-chrystusie.pages.dev/`, od 10.12.2026 `https://w-chrystusie.pl/`); generator i Vite korzystają z tej samej konfiguracji produkcyjnej
- [x] Potwierdzić wdrożenie w katalogu głównym Cloudflare Pages; domyślne `base` Vite i router bez `basename` są właściwe
- [x] Dostosować manifest, service worker i ścieżki ikon do adresu bazowego oraz objąć zasoby buildu wersjonowanym cache offline
- [x] Zastąpić przekierowanie GitHub Pages w `404.html` prawdziwą stroną błędu z `noindex`, zachowując poprawny HTTP 404 dla nieznanych adresów
- [x] Automatyczne wdrożenie: Cloudflare Pages buduje i publikuje `dist/` sam po każdym scaleniu do `main`
- [x] Własna domena `w-chrystusie.pl` — działa od 10.12.2026 (instrukcja: `docs/DOMENA.md`)
- [ ] Po wdrożeniu zweryfikować statusy HTTP bezpośrednich adresów, canonical i Open Graph na publicznej domenie
- [ ] Zgłosić `sitemap.xml` w Google Search Console i Bing Webmaster Tools oraz monitorować błędy indeksowania
- [x] Automatyczna kontrola linków wewnętrznych przed publikacją (`npm run check:links`, krok w CI): sitemap, HTML, pliki offline, linki w treściach
- [x] Raport linków zewnętrznych: `npm run check:external` (ręcznie, nie blokuje publikacji; `--strict` daje kod błędu)
- [ ] Linki źródeł do poprawienia (raport z 5.12.2026 — strony zostały przeniesione albo usunięte):
  - `Litania do Wszystkich Świętych.md` → brewiarz.pl/czytelnia/litania_swietych.php3 (404)
  - `Nowenna do Matki Bożej rozwiązującej węzły.md` → dolinamodlitwy.pl/…rozwiązujacej-wezly/ (404)
  - `Litania do Męczenników i Świętych z katakumb św. Kaliksta.md` → apostol.pl (503, sprawdzić ponownie)
- [x] Katalog z fragmentami tekstów poza głównym pakietem: `SeoMetadata` ładuje go tylko na podstronach modlitw/pieśni, strona główna używa `content-index.json` (same tytuły), okno „O projekcie” — `content-counts.json`. Główny pakiet: 87 → 20 KB gzip
- [x] Podzielić dane treści na fragmenty ładowane per sekcja — każda księga Biblii to osobny plik (rozdział: 4,8 MB → ok. 0,66 MB), różaniec, strona główna i nabożeństwo majowe nie ładują już całych zbiorów
- [x] Odchudzenie list modlitw i pieśni — lista z katalogu, każdy tekst to osobny mały plik (`src/data/contentLoaders.ts`, `assets/content/`); pełne teksty dopiero przy wyszukiwaniu w treści. Otwarcie modlitwy: 1845 → 769 KB JS
- [x] Katalog z fragmentami (`content-catalog.json`) nie jest w głównym pakiecie: `SeoMetadata` doczytuje go osobnym kawałkiem tylko na stronach modlitw i pieśni (sprawdzone w buildzie 6.12.2026)
- [x] Zaktualizować zależności produkcyjne i deweloperskie; `npm audit` oraz `npm audit --omit=dev` zwracają 0 podatności (ponownie `npm audit fix` 09.2026)
- [x] CI (GitHub Actions): lint, build i test smoke przy każdym pushu
- [x] Tytuły, metadane i statyczne wejścia HTML dla wszystkich ksiąg i rozdziałów Pisma Świętego (wcześniej „Nie znaleziono strony” i brak w sitemap)
- [x] Error boundary oraz jednorazowe przeładowanie po wdrożeniu, gdy brakuje starego pliku strony
- [x] Aplikacja działa przy zablokowanej lub pełnej pamięci przeglądarki
- [x] Nadać dialogom dostępne nazwy, opisy i przewidywalny fokus początkowy
- [x] Walidować ustawienia przypomnień odczytywane z `localStorage` i bezpiecznie obsługiwać błędy pamięci przeglądarki
- [x] Przenieść fonty Google do lokalnych zasobów, aby typografia działała w pełni offline i nie wymagała zewnętrznego żądania

## Do zrobienia — źródła treści i wiarygodność

- [x] Utworzyć centralny rejestr źródeł: nazwa, logo lokalne, adres strony, rodzaj treści, warunki użycia i data ostatniej weryfikacji
- [ ] Każdej modlitwie, pieśni, psalmowi i tekstowi przypisać dokładny adres źródłowy, a nie tylko domenę główną
- [ ] Przed importem zapisać podstawę wykorzystania treści: domena publiczna, licencja, zgoda autora/wydawcy albo dozwolony krótki cytat
- [ ] Przeprowadzić przegląd praw autorskich istniejącego śpiewnika; współczesnych tekstów pieśni nie publikować bez licencji lub zgody
- [ ] Dodać datę weryfikacji i opcjonalną informację o autorze/redakcji do frontmatter plików Markdown
- [x] Wykrywać duplikaty po znormalizowanym tytule i adresie źródłowym przed dodaniem treści — `npm run content:audit` (ten sam tytuł w kolekcji to błąd, wspólny adres źródła to podpowiedź do sprawdzenia)
- [x] Raport brakujących źródeł, błędnych adresów, niekompletnych metadanych i duplikatów: `npm run content:audit` (linki zewnętrzne: `npm run check:external`)

## Do zrobienia — polecane materiały innych twórców

- [x] Rozbudować model polecanego materiału o autora, wydawcę, kategorię, opis, zdjęcie lokalne, link zakupu i datę sprawdzenia linku
- [ ] Potwierdzić możliwość lokalnego użycia zdjęć okładek albo zastąpić je materiałami udostępnionymi przez wydawcę
- [ ] Dodać kolejne wartościowe książki, Biblie i pomoce modlitewne dopiero po ręcznej weryfikacji redakcyjnej
- [x] Wyraźnie oznaczać linki afiliacyjne lub sponsorowane; przy zwykłych poleceniach informować, że aplikacja nie otrzymuje wynagrodzenia
- [x] Obsługa niedostępnego produktu: `availability: 'out-of-print' | 'unavailable'` w `sources.ts` chowa przycisk zakupu i pokazuje „Nakład wyczerpany” / „Chwilowo niedostępne”, opcjonalnie `alternativeUrl` (np. antykwariat); cen aplikacja nie przechowuje

## Do zrobienia — nowe modlitwy, pieśni, psalmy i teksty

- [ ] Przygotować kontrolowany importer listy modlitw z Doliny Modlitwy przekazanej w materiale źródłowym
- [ ] Zaimportować po weryfikacji 11 stron sekcji „Modlitwy” z `modlitwa7.pl/modlitwy/`
- [ ] Zaimportować po weryfikacji sekcję „Pieśni” z `modlitwa7.pl/piesni/`
- [ ] Zaimportować po weryfikacji sekcję „Teksty” z `modlitwa7.pl/teksty/`
- [x] Zastąpić niepotwierdzony prawnie import Psalmów z `modlitwa7.pl` pełnym zbiorem 150 Psalmów z domeny publicznej
  - [x] Zaimportować pełne teksty Biblii Jakuba Wujka (wydanie 1923) z Wikiźródeł
  - [x] Zachować dokładny URL źródła, informację o przekładzie i status prawny przy każdym Psalmie
- [ ] Przeanalizować śpiewnik `katolicki.net/index.php/modlitwa/modlitwa-spiewnik.html` jako źródło indeksu; pełne teksty dodać tylko z potwierdzonym prawem publikacji
- [ ] Przy imporcie zachować dokładny URL każdej pozycji, kategorię, autora i informację o pochodzeniu
- [ ] Znormalizować polskie znaki, cudzysłowy, wielokrotne spacje, encje HTML i błędne kodowanie
- [ ] Ręcznie sprawdzić każdą serię importu pod kątem kompletności, duplikatów, jakości językowej i zgodności doktrynalnej
- [x] Filtr rodzaju modlitwy na `/modlitwy` (litanie, nowenny, koronki, akty, drogi krzyżowe, hymny, pozostałe) — z tytułu, przyciski z liczbą pozycji
- [ ] Dalsze typy treści w filtrach (psalm, pieśń, rozważanie, modlitwa okolicznościowa) — wymagają pola `type` w frontmatter

## Do zrobienia — kalendarz liturgiczny i czytania na dziś

- [x] Własny kalendarz zamiast Romcal (bez nowej zależności): `src/data/liturgicalCalendar.ts`, działa offline
- [x] Warstwa kalendarza niezależna od interfejsu: okres, tydzień, kolor, ranga, uroczystości i święta (ogólne i polskie), przenoszenie uroczystości
- [ ] Wspomnienia świętych (obowiązkowe i dowolne) — wymagają sprawdzonego źródła danych
- [x] Zweryfikowane z decyzjami KEP i Stolicy Apostolskiej: NMP Królowej Polski w niedzielę wielkanocną przypada dzień wcześniej, 2 maja (tak było w 2020 i 2026, nie w poniedziałek); Narodzenie św. Jana Chrzciciela zbiegające się z Sercem Jezusowym — 23 czerwca (2022, ponownie 2033)
- [x] Ruchome uroczystości i lata przestępne (sprawdzone dla lat 2024–2040); dzień liczony wg lokalnego czasu urządzenia
- [x] Widok „Dzisiaj w liturgii” na stronie głównej
- [x] Pełny kalendarz z nawigacją po dniach — `/kalendarz` (`CalendarPage`): siatka miesiąca, dzień w adresie `?d=RRRR-MM-DD`, link z „Dzisiaj w liturgii” i z menu
- [ ] Pozyskać osobne, legalne źródło polskich czytań mszalnych; Romcal nie powinien być traktowany jako źródło tekstów czytań
- [ ] Ustalić zakres danych czytań: pierwsze czytanie, psalm responsoryjny, drugie czytanie, aklamacja i Ewangelia
- [ ] Zapisać przy każdym czytaniu źródło, siglum, tłumaczenie, licencję i adres oryginalnej publikacji
- [ ] Dodać cache ostatnich i najbliższych dni oraz czytelny stan awarii źródła z możliwością ponowienia
- [ ] Zapewnić działanie offline dla wcześniej pobranych danych bez pokazywania nieaktualnych czytań jako bieżących
- [x] Połączyć obchody z pasującymi modlitwami i pieśniami z lokalnej biblioteki — `src/data/dayTexts.ts`: uroczystość (maryjne, św. Józef, Michał Archanioł, patroni Polski, Serce Jezusa, Boże Ciało, Zesłanie Ducha, zmarli), okres (Droga Krzyżowa w piątki i Gorzkie żale w niedziele Wielkiego Postu, Regina Caeli w okresie wielkanocnym, kolędy, pieśni adwentowe) i miesiąc (marzec, maj, czerwiec, październik, listopad); w kalendarzu sekcja „Do modlitwy i śpiewu w tym dniu”, pieśni zmieniają się codziennie. Psalmy: do dodania razem ze źródłem czytań
