---
description: Jak przenieść aplikację W Chrystusie z w-chrystusie.pages.dev na własną domenę w-chrystusie.pl (Cloudflare Pages), zmienić adres w kodzie, przekierować stary adres i zgłosić stronę do Google i Bing.
---

# Własna domena: w-chrystusie.pl

Aplikacja jest gotowa na zmianę adresu. W kodzie adres strony siedzi **tylko w jednym miejscu**:
`.env.production` (`VITE_SITE_URL`). Z niego korzystają metadane, canonical, Open Graph,
`sitemap.xml`, `robots.txt` i statyczne strony generowane przy budowaniu.

## 1. Kup domenę

Kup `w-chrystusie.pl` u dowolnego rejestratora domen `.pl`. Ceny pierwszego roku i odnowienia
bywają bardzo różne — porównaj **cenę odnowienia**, nie tylko promocję na start.

## 2. Podłącz domenę do Cloudflare

Najprościej przenieść obsługę DNS domeny do Cloudflare (darmowy plan wystarczy):

1. W panelu Cloudflare dodaj witrynę `w-chrystusie.pl`.
2. Cloudflare pokaże dwa serwery nazw (nameservers). Wpisz je u rejestratora domeny
   w miejsce dotychczasowych.
3. Poczekaj, aż Cloudflare potwierdzi, że domena jest aktywna (zwykle od kilku minut do kilku godzin).

## 3. Dodaj domenę do projektu Pages

1. W Cloudflare otwórz projekt Pages aplikacji (ten, który dziś działa pod `w-chrystusie.pages.dev`).
2. W zakładce domen niestandardowych (**Custom domains**) dodaj `w-chrystusie.pl`.
3. Dodaj też `www.w-chrystusie.pl`, żeby obie wersje adresu działały.
4. Cloudflare sam utworzy rekordy DNS i certyfikat HTTPS.

## 4. Zmień adres w kodzie

W pliku `.env.production` zmień jedną linię:

```text
VITE_SITE_URL=https://w-chrystusie.pl/
```

Potem zbuduj i sprawdź:

```powershell
npm run build
npm run check:links
```

Wypchnij zmianę na GitHuba — Cloudflare Pages zbuduje i opublikuje nową wersję.

## 5. Przekieruj stary adres

Żeby Google nie widziało dwóch kopii strony, ustaw w Cloudflare stałe przekierowanie (301)
z `w-chrystusie.pages.dev` i `www.w-chrystusie.pl` na `https://w-chrystusie.pl`, z zachowaniem
ścieżki (np. `/modlitwy/...` → `/modlitwy/...`). W Cloudflare służą do tego **Bulk Redirects**
albo **Redirect Rules**.

## 6. Sprawdź na żywo

Otwórz kilka adresów bezpośrednio (nie przez menu aplikacji) i sprawdź, że działają:

- `https://w-chrystusie.pl/`
- `https://w-chrystusie.pl/modlitwy`
- `https://w-chrystusie.pl/rozaniec`
- `https://w-chrystusie.pl/sitemap.xml` i `https://w-chrystusie.pl/robots.txt`
- adres, który nie istnieje, np. `https://w-chrystusie.pl/nie-ma` → strona błędu 404

W podglądzie źródła strony (Ctrl+U) `canonical` i `og:url` muszą zaczynać się od `https://w-chrystusie.pl/`.

## 7. Zgłoś stronę wyszukiwarkom

1. **Google Search Console:** dodaj usługę typu „Domena” dla `w-chrystusie.pl`
   (weryfikacja rekordem TXT w DNS Cloudflare), potem w „Mapy witryn” zgłoś `sitemap.xml`.
2. **Bing Webmaster Tools:** dodaj witrynę ręcznie (zrobione 10.12.2026; weryfikacja rekordem
   CNAME `e38f3843aa4310fac0ee3c02ae393ad7` → `verify.bing.com`, „DNS only”, w Cloudflare —
   nie usuwaj go, Bing sprawdza go okresowo) i zgłoś tę samą mapę.
3. **IndexNow:** działa samo — workflow `IndexNow` w GitHub Actions po każdym wdrożeniu zgłasza
   zmienione strony Bingowi i innym wyszukiwarkom. Konto nie jest potrzebne.
4. Przez kilka tygodni zaglądaj do raportów indeksowania i błędów.

## Ważne

- Aplikacja zostaje w pełni darmowa i bez reklam — domena tego nie zmienia.
- Użytkownicy, którzy zainstalowali aplikację (PWA) ze starego adresu, mogą potrzebować
  zainstalować ją ponownie z nowego adresu. Ulubione i ustawienia są zapisane w przeglądarce
  osobno dla każdego adresu — kopia zapasowa w aplikacji pozwala je przenieść.
