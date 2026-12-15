# Upute za rad na repozitoriju martimex-hr-chat

Ukratko: Upute za rad na repozitoriju – mapa v2-1/ ide na martimex.hr, razvoj ide u korijen

Marti chat je AI asistentica webshopa martimex.hr. Repozitorij se objavljuje preko GitHub Pagesa (https://notturno-labs.github.io/martimex-hr-chat/), a mapa `v2-1/` i na Cloudflareu (https://martimex-hr-chat.notturno-labs.workers.dev/, postavke u `wrangler.jsonc`): svaka promjena spojena u `main` za nekoliko je minuta javno dostupna. Opis za ljude (Borealis, Martimex) je u `README.md`.

## Mapa `v2-1/` – chat 2.0, 1. dio (ide na martimex.hr)

- Zaokružen paket koji učitavaju martimex.hr i probne stranice `proba-cloudflare.html` i `proba-1-dio.html`: `loader.js`, sedam modula i `fonts/`. Loader module uzima iz svoje mape, ne iz korijena.
- U `v2-1/` je samo ono što chat treba za rad: sve iz te mape objavljuje se na Cloudflareu. Opisi, bilješke i probne stranice ne idu u nju; opis paketa je u `README.md` u korijenu.
- **Ne mijenjaj ništa u `v2-1/` osim kad korisnik izričito traži promjenu, objavu ili hitni popravak 1. dijela.** Razvoj i isprobavanja idu u korijen.
- Kad se u `v2-1/` popravlja greška koja postoji i u istom modulu u korijenu, popravi je na oba mjesta.
- `v2-1/loader.js` spaja se na Voiceflow projekt „v2 - prvi dio” (`6af2ea688e4fa5522c532d4f`), uvijek na okruženje Main.
- Otvaranje chata pokreće pravi razgovor na Mainu (vidi se u transkriptima i ide u n8n). Widget razgovara preko WebSocketa, pa automatski test u pregledniku mora lažirati i WebSocket prema `general-runtime.voiceflow.com` (Playwright `routeWebSocket`), ne samo HTTP zahtjeve.

## Korijen – razvoj

- Moduli u korijenu su radne verzije; na njima se radi 2. dio (`pitaj-marti.js`, gumb „Pitaj Marti” na stranici artikla i na stranici Kontakt).
- `proba.html` (s `martimex-stil.css` i `loader.js`) je probna kopija webshopa za 2. dio, spojena na Voiceflow projekt „V2 - Martimex - Live”.
- `proba-cloudflare.html` je probna stranica 1. dijela: chat (mapa `v2-1/`) učitava s Cloudflarea. Na njoj korisnik testira, pa je ne mijenjaj i ne briši bez dogovora. Dok se Voiceflow okruženje „MAIN - claude radi 10/10” (`main-claude-radi-1010`) ne spoji u Main, stranica se preko `window.MartimexVoiceflow` spaja na njegovu objavljenu verziju; nakon spajanja taj se blok briše.
- `proba-1-dio.html` je ista probna stranica, ali `v2-1/loader.js` učitava s GitHub Pagesa.

## Navike

- Komentari, poruke u konzoli i opisi commitova su na hrvatskom.
- Svaka datoteka na početku ima kratak opis koji počinje s „Ukratko:” (u HTML-u je to komentar u `<head>`, u Markdownu komentar `<!-- Ukratko: … -->` na vrhu; JSON koji ne smije imati komentare, poput `.claude/settings.json`, nema ga, nego je opis samo u poruci commita). Nova datoteka dodaje se zasebnim commitom kojemu je poruka taj opis, pa ga GitHub pokazuje uz ime datoteke.
- Svi alati Voiceflowa dozvoljeni su u `.claude/settings.json`, pa ne traže klik na „Allow”. U Voiceflowu radi bez traženja potvrde u chatu, i za brisanje, objavu i spajanje, osim objave na okruženje Main projekta „v2 - prvi dio” (`6af2ea688e4fa5522c532d4f`).
