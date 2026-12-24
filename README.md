# ✝ W Chrystusie

Polska katolicka aplikacja webowa (PWA) — modlitwy, Pismo Święte, Liturgia Godzin, pieśni kościelne, różaniec i koronka w jednym miejscu.

## Zawsze w pełni darmowa

„W Chrystusie” jest i zawsze będzie całkowicie bezpłatna: bez reklam, bez płatnych funkcji, bez subskrypcji, bez kont i bez śledzenia użytkowników. To założenie projektu, a nie promocja — żadna część aplikacji nie zostanie nigdy zamknięta za opłatą.

## Pozdrowienia

Serdeczne pozdrowienia dla Duszpasterstwa Akademickiego **Rotunda** prowadzonego przez Misjonarzy Saletynów w Rzeszowie. Szczęść Boże!

## Sekcje

- **Modlitwy** — blisko 400 modlitw codziennych, litanii i aktów, pogrupowanych w kategorie
- **Pismo Święte** — historyczny przekład ks. Jakuba Wujka (teksty z Wikiźródeł); dostępne są 66 ksiąg, w tym cały Nowy Testament. Księgi Tobiasza i Judyty pochodzą z wydania 1839–1840 (dawna pisownia, transkrypcja jeszcze nieskorygowana — aplikacja to zaznacza). Brakuje jeszcze ksiąg: Estery, Mądrości, Syracha, Barucha, Daniela i obu Ksiąg Machabejskich
- **Liturgia Godzin** (`/liturgia-godzin`) — brewiarz z psałterzem czterotygodniowym: Wezwanie, Godzina czytań, Jutrznia, Modlitwa w ciągu dnia, Nieszpory i Kompleta na dowolny dzień; tydzień psałterza liczony na urządzeniu. Psalmy i pieśni biblijne z Biblii Wujka; oficjalne teksty własne (hymny, antyfony, czytania, prośby, kolekty) są chronione prawem autorskim, więc aplikacja odsyła do brewiarz.pl. Brakuje jeszcze pieśni z Ksiąg Daniela, Syracha i Mądrości (nie ma ich w Wikiźródłach)
- **Śpiewnik** — blisko 300 pieśni z oznaczeniem okresu liturgicznego i trybem powiększonej czcionki
- **Różaniec** — interaktywny przewodnik krok po kroku z czterema zestawami tajemnic
- **Koronka** — Koronka do Miłosierdzia Bożego krok po kroku
- **Kalendarz liturgiczny** (`/kalendarz`) — miesiąc z kolorem szat i rangą każdego dnia, szczegóły wybranego dnia, lista uroczystości i świąt; liczony na urządzeniu, działa offline
- **Ogłoszenia** — ogłoszenia z kategoriami i publikacją zaplanowaną na wskazany dzień
- **Nabożeństwo majowe** i **Źródła i materiały**
- **Wesprzyj projekt** (`/wesprzyj`) — roczny koszt utrzymania strony i pasek postępu zebranej kwoty
- **Szukaj** — wyszukiwarka modlitw, pieśni, Pisma Świętego i ogłoszeń (skrót klawiszowy `/`, fraza zapisywana w adresie `?q=`)

Dodatkowo: ulubione i ostatnio otwierane, przywracanie pozycji czytania, tryb skupienia, czytanie na głos (Web Speech API), przypomnienia o modlitwie, cztery motywy (jasny, ciemny, czytanie jasne, czytanie ciemne), kolor akcentu zgodny z kolorem szat liturgicznych dnia, tryb dostępności (większy tekst, wyraźne ramki, bez animacji) oraz działanie offline (service worker).

Pod każdą modlitwą i pieśnią jest przycisk **Zgłoś problem**: czytelnik wybiera powód (błąd w tekście, brak autora lub źródła, naruszenie praw autorskich, inny), może dopisać opis, a aplikacja otwiera jego pocztę z gotową wiadomością na adres z `src/data/contact.ts` (albo kopiuje treść zgłoszenia). Aplikacja sama niczego nie wysyła.

## Uruchomienie

Wymagany Node.js 20.19+ lub 22.12+ (jak dla Vite 7).

```bash
npm install
npm run dev
```

Aplikacja dostępna pod `http://localhost:5173`.

## Budowanie

```bash
npm run build
```

Pliki produkcyjne trafiają do `dist/`. Po zbudowaniu aplikacji skrypt `scripts/generate-seo-pages.mjs` generuje statyczne wejścia HTML dla znanych tras (w tym każdej księgi i rozdziału Pisma Świętego), `sitemap.xml`, `robots.txt`, `asset-manifest.json` — listę plików, które service worker zapisuje do pracy offline — oraz `seo-manifest.json` z odciskiem treści każdej strony.

Po każdym wypchnięciu na `main` workflow `.github/workflows/indexnow.yml` czeka, aż Cloudflare Pages opublikuje nową wersję, i zgłasza zmienione strony przez [IndexNow](https://www.indexnow.org) (Bing, Yandex, Seznam, Naver, Yep). Nie wymaga to żadnego konta ani sekretu — klucz leży w `public/26b1ec1bd5bdd63119772d2e0407aeea.txt` i w `scripts/indexnow.mjs`. Ręcznie: `npm run build`, potem `node scripts/submit-indexnow.mjs --dry-run`.

Przed `dev` i `build` automatycznie uruchamia się `npm run content:catalog`, który odświeża katalog treści (`src/data/generated/content-catalog.json`).

Sprawdzanie kodu:

```bash
npm run lint
npm run playwright:smoke
npm run build && npm run test:prod   # testy na wersji produkcyjnej
npm run check:links                  # linki wewnętrzne w zbudowanym dist/
```

`test:prod` (`tests/prod/`) sprawdza tryb offline po jednej wizycie, metadane rozdziałów Biblii, strony 404, Esc w różańcu, zachowanie frazy wyszukiwania i działanie przy zablokowanej pamięci przeglądarki. Wszystko to uruchamia też CI (GitHub Actions) przy każdym pushu.

Adres strony ustawia jedna zmienna `VITE_SITE_URL` w `.env.production`. Przeniesienie na własną domenę `w-chrystusie.pl` krok po kroku: [`docs/DOMENA.md`](docs/DOMENA.md).

## Offline

Aplikacja ma działać w pełni bez internetu po jednym wejściu online. Service worker (`public/sw.js`) przy instalacji zapisuje wszystkie pliki z `asset-manifest.json`: kod, każdą księgę Biblii, modlitwy, pieśni i obrazki stron. Każda księga jest osobnym plikiem, więc otwarcie rozdziału online pobiera tylko tę księgę, a reszta dociąga się w tle. Po wdrożeniu niezmienione pliki są kopiowane z poprzedniej wersji cache zamiast pobierane od nowa. Ustawienia, ulubione i postęp czytania są zapisywane w pamięci przeglądarki.

Stan kopii offline widać w oknie **O aplikacji → Offline** (na komputerze ikona „i” w nagłówku, na telefonie **Więcej → O aplikacji**): liczba zapisanych plików, zajęte miejsce i wersja. Przycisk **Odśwież** sprawdza, czy jest nowa wersja aplikacji, i pobiera wszystkie pliki od nowa (z pominięciem pamięci podręcznej HTTP); przy okazji prosi przeglądarkę o trwałe przechowywanie, żeby kopia nie została usunięta przy braku miejsca.

## Struktura

- `src/pages/` — strony (ładowane leniwie, osobno dla każdej trasy)
- `src/components/` — nagłówek z dolnym paskiem zakładek (`Header`, `MoreSheet`), wspólny ekran modlitwy krok po kroku (`GuidedPrayerView`), modale, przypomnienia, metadane SEO
- `src/hooks/` — pozycja czytania, postęp w Piśmie, TTS, wake lock, gesty swipe, focus trap
- `src/data/` — treści i dane pomocnicze (`scriptureBookLoaders.ts` — ładowanie ksiąg na żądanie)
- `src/App.css` — punkt wejścia styli; importuje pliki z `src/styles/` w ustalonej kolejności (kolejność ma znaczenie dla kaskady)
- `scripts/` — import i walidacja treści, audyt praw, generowanie ikon i stron SEO

## Dane

Modlitwy, pieśni i ogłoszenia zapisane są jako pliki Markdown z frontmatter w `src/data/prayers/`, `src/data/songs/` i `src/data/announcements/`. Aby dodać nową modlitwę, wystarczy utworzyć plik `.md`:

```markdown
---
title: Nazwa modlitwy
category: Nazwa kategorii
source: https://link-do-zrodla.pl
---

Treść modlitwy.
```

Adres wpisu powstaje z nazwy pliku: małe litery, bez polskich znaków, słowa oddzielone myślnikami (`Litania do bł. Jerzego Popiełuszki.md` → `/modlitwy/litania-do-bl-jerzego-popieluszki`). Robi to `toSlug` w `src/data/slug.ts` (i jego kopia `scripts/slug.mjs` dla skryptów). Stare adresy z nazwą pliku przekierowują na nowe. Nazwa pliku zostaje kluczem ulubionych i historii, więc zmiana nazwy pliku zmienia też adres.

Wsparcie projektu ustawia się w `src/data/support.ts`: `url` (link do strony wpłat; pusty = brak przycisku), `goal` (roczny koszt w zł), `period` (rok), `collected` i `updatedAt`. Serwer nie liczy wpłat sam — po sprawdzeniu serwisu płatności wpisz zebraną kwotę i datę, a pasek na `/wesprzyj` pokaże dokładnie te liczby.

Ogłoszenia mają dodatkowo pola `date` (dzień publikacji — wcześniej ogłoszenie jest ukryte), `until` (ostatni dzień, kiedy jest aktualne — potem trafia pod „Minione”; bez tego pola zostaje na stałe), `pinned` i `category`. Jako nowe (czerwona kropka) liczą się tylko aktualne ogłoszenia z ostatnich 30 dni.

Księgi Pisma Świętego importowane są z Wikiźródeł do `src/data/generated/*-wujek.json`:

```bash
npm run content:psalms              # Księga Psalmów
npm run content:<księga>            # np. content:genesis, content:acts
npm run content:bible:validate      # walidacja źródła
npm run content:audit               # audyt praw do treści
```

## Tech stack

React 19 · TypeScript · Vite · react-router-dom · react-markdown · react-icons

## Licencja

Kod źródłowy i oryginalne elementy programistyczne: MIT.

Materiały pochodzące ze źródeł zewnętrznych zachowują prawa swoich autorów
i innych uprawnionych podmiotów. Szczegóły opisuje [informacja o prawach do treści](CONTENT_NOTICE.md).
