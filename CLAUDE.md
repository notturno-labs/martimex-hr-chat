# Upute za rad na repozitoriju martimex-hr-chat

Ukratko: Što je Marti chat, kako rade njegove tri platforme (GitHub/Cloudflare, Voiceflow, n8n) i pravila za rad na repozitoriju

## Projekt u nekoliko rečenica

Marti je AI asistentica webshopa martimex.hr: preporučuje parfeme i kozmetiku, traži proizvode, provjerava narudžbe i Loyalty bodove te odgovara na pitanja o kupnji. Rade je tri platforme, a svaka ima svoj dio posla:

| Platforma | Čemu služi | Što je tamo |
|---|---|---|
| **GitHub / Cloudflare** | što kupac **vidi** | ovaj repozitorij: loader, izgled chata i gumba, kartice artikala, forme |
| **Voiceflow** | što Marti **misli i govori** | agent, upute (playbookovi), tijekovi, funkcije, baza znanja, varijable, testovi |
| **n8n** | odakle dolaze **podaci o proizvodima** | kopija kataloga webshopa, pretraga kataloga, popisi brendova |

Izvor podataka je Martimex API (`martimex.hr/wp-json/martimex/v1/…`), koji održava Borealis. Opis za ljude (Borealis, Martimex), s ugradnjom, hostingom, objavom i formama, je u `README.md`.

## Stanje (provjereno 21. 12. 2026.)

Ovo se mijenja: prije rada koji ovisi o stanju provjeri ga na platformi, a kad se promijeni, ispravi ovaj odjeljak.

- **Na martimex.hr još radi stari chat**: običan Voiceflow widget projekta „Martimex - Live”. Chat 2.0 iz mape `v2-1/` tamo još nije ugrađen.
- **Chat 2.0** je Voiceflow projekt „v2 - prvi dio”. Radno okruženje je **„MAIN - claude radi 10/10”** (`main-claude-radi-1010`); na njemu korisnik testira preko `proba-cloudflare.html`.
- **Od 23. 12. 2026. testira se na okruženju „Cloudflare test”** (`cloudflare-test`, kopija radnog okruženja; ima 100 % prometa). Ondje pretragu kataloga, podatke za kartice i popise brendova umjesto n8n-a daje Cloudflare Worker „marti-katalog” (kod je u zasebnom privatnom repozitoriju), a tri činjenice na kartici slaže Worker, ne Marti. Popisi brendova iz webshopa slažu se ondje sami pri svakom osvježavanju kataloga (00:07 i 12:05), a popis „samo u parfumerijama” uređuje se na Workerovoj stranici s tablicom (gumb „Popisi brendova”), ne u n8n-u. Playbookovi se ondje uređuju jedan po jedan. Uređene su Preporuka - Parfemi (23. 12.) i Preporuka - Ostalo (24. 12., izdanje 1915914) i obje rade isto: najviše dva do tri pitanja s gumbima, uvod i pretraga u istoj poruci, tri kartice, a ispod njih presuda (što bi Marti uzela i zašto) i gumbi za nastavak. Od 24. 12. (izdanje 1916214) u obje budžet, „povoljnije”, „najjeftinije” i izbor veličine računaju cijenu koju kupac stvarno plati: akcijsku, a za veličinu koja nije na akciji cijenu s promo kodom, jer se popusti ne zbrajaju. Računa je Worker u trenutku pitanja, pa istekli kod odmah prestaje vrijediti, a novi ili promijenjeni popust stigne s idućim osvježavanjem kataloga; na stranici s tablicom to je stupac „S promo kodom”. `main-claude-radi-1010` i dalje radi preko n8n-a.
- **Od 24. 12. 2026. tablica na okruženju „Cloudflare test” ima vlastite podatke o artiklima** (zadnje izdanje 1920872, 1. 1. 2027.). Svaki artikl ima vlastitu kategoriju i opis. Za parfeme su na internetu, za svaku varijaciju zasebno, istraženi vrsta mirisa, note, za koga je, prilike, osjećaj, trajnost i aura, i Marti o parfemu govori samo to. Opis ostalih artikala složen je iz kategorije i svojstava pročitanih s webshopa. Dvaput dnevno osvježavaju se cijene, zalihe, popusti, kodovi, pokloni te novi i obrisani artikli, a vlastiti podaci mijenjaju se samo uređivanjem datoteka Workera. Parfem koji još nije istražen ima na stranici s tablicom oznaku „Treba istražiti”.
- **Main tog projekta je zastario** (zadnje izdanje 25. 11. 2026.): nema forme za narudžbu i bodove, a pretraga, kartice i „Martimex uzivo” zovu n8n webhookove kojih više nema (`marti-katalog-kandidati`, `marti-kartice`, `marti-martimex-uzivo` vraćaju 404). `v2-1/loader.js` spaja se na Main, pa chat 2.0 može na martimex.hr tek nakon spajanja radnog okruženja u Main.

## Put jedne poruke

1. Stranica učita `v2-1/loader.js`. On učita Voiceflow widget i module iz svoje mape te pokrene chat.
2. Kupac otvori chat. Voiceflow pokrene početni tijek „Root copy”: obriše podatke iz prijašnjeg razgovora, dohvati popise brendova (iz n8n-a, a na `cloudflare-test` iz Workera), pozdravi i pokaže gumbe.
3. Kupac nešto napiše. Glavni agent odgovori sam (baza znanja) ili pošalje razgovor u playbook.
4. Playbook zove alate: katalog u n8n-u, a narudžbe, bodove i poslovnice izravno u Martimex API-ju.
5. Funkcija pošalje widgetu *custom trace* (npr. `ext_product_card`), a modul iz `v2-1/` ga nacrta kao karticu ili formu.
6. Forma šalje podatke natrag kao Voiceflow *event*; on pokrene zaseban tijek koji vrati rezultat u isti oblačić.

## GitHub i Cloudflare

Repozitorij je **javan** i sve spojeno u `main` za nekoliko je minuta javno dostupno, pa i ova datoteka. U njega ne idu ključevi, lozinke ni podaci kupaca.

| Objava | Što objavljuje |
|---|---|
| GitHub Pages: https://notturno-labs.github.io/martimex-hr-chat/ | cijeli repozitorij |
| Cloudflare Worker: https://martimex-hr-chat.notturno-labs.workers.dev/ | samo sadržaj mape `v2-1/` i `_headers` (postavke u `wrangler.jsonc`); loader je na `/loader.js` |

### Mapa `v2-1/` – chat 2.0, 1. dio (paket za martimex.hr)

Moduli redom kojim ih loader izvršava:

| Datoteka | Uloga |
|---|---|
| `loader.js` | jedina datoteka koju stranica učitava; popis modula je u `MODULI`, a Voiceflow projekt i okruženje u `VOICEFLOW`. `window.MartimexVoiceflow` na stranici mijenja te postavke. S `data-kolacici="ceka"` čeka pristanak na kolačiće. Ako je na stranici već drugi Voiceflow chat, ne učita ništa |
| `kartica-artikla.js` | kartice artikala; učitava i fontove za ostale module |
| `provjera-narudzbe.js` | forma i kartica za status narudžbe |
| `provjera-bodova.js` | forma i kartica za Loyalty bodove |
| `gumb-chata.js` | gumb koji otvara chat |
| `cekanje-odgovora.js` | animacija dok Marti piše |
| `jedan-ekran.js` | izgled prozora chata; isključuje autostart, pa razgovor počinje tek kad kupac otvori chat |
| `pozdrav-bez-tipkanja.js` | pozdrav bez tipkanja |

Moduli dodaju stilove u shadow DOM elementa `#voiceflow-chat` i oslanjaju se na klase `.vfrc-*`, pa ih promjena Voiceflowova widgeta može pokvariti.

Pravila:

- **Ne mijenjaj ništa u `v2-1/` osim kad korisnik izričito traži promjenu, objavu ili hitni popravak 1. dijela.** Razvoj i isprobavanja idu u korijen.
- U `v2-1/` je samo ono što chat treba za rad, jer se sve iz te mape objavljuje na Cloudflareu. Opisi, bilješke i probne stranice ne idu u nju; opis paketa je u `README.md`.
- Kad se u `v2-1/` popravlja greška koja postoji i u istom modulu u korijenu, popravi je na oba mjesta.
- `v2-1/loader.js` spaja se na Voiceflow projekt „v2 - prvi dio” (`6af2ea688e4fa5522c532d4f`), uvijek na okruženje Main.

### Korijen – razvoj 2. dijela

- Ovdje je 2. dio: `pitaj-marti.js`, gumb „Pitaj Marti” na stranici artikla i na stranici Kontakt. **Zasad miruje**; kasnije će se spojiti na neku drugu HTML stranicu. Tada treba:
  - nova probna stranica. Prijašnja (`proba.html` s `martimex-stil.css`, kopija webshopa) obrisana je 21. 12. 2026. i ostala je u povijesti: `git show 4205d5d:proba.html`. U njoj je i kod stranice koji koristi `loader.js` iz korijena (`window.__martimexGitHub`).
  - Voiceflow tijek „Pitaj Marti” i event `pitaj_marti`, složeni iznova: bili su u projektu „V2 - Martimex - Live”, koji više ne postoji. Što gumb šalje, piše na početku `pitaj-marti.js`.
- Moduli u korijenu su radne verzije i **nisu isti** kao u `v2-1/`: `kartica-artikla.js` je sasvim druga, starija verzija, `jedan-ekran.js` se malo razlikuje, a modula za narudžbu i bodove nema. Ni `loader.js` ne radi isto: ne učitava widget, nego postavke preda stranici.
- `alati/ikone-osobina.mjs` upisuje ikone osobina u `v2-1/kartica-artikla.js`; upute su na početku datoteke. Popis emojija koji alat ispiše danas ide u opis ulaza alata Prikazi kartice (vidi Veze između platformi), ne u odjeljak playbooka kako piše u datoteci.

### Probne stranice

| Stranica | Chat učitava | Voiceflow |
|---|---|---|
| `proba-cloudflare.html` | `v2-1/` s Cloudflarea | objavljena verzija okruženja `main-claude-radi-1010`, preko `window.MartimexVoiceflow` |
| `proba-1-dio.html` | `v2-1/` s GitHub Pagesa | Main (zastario, vidi Stanje) |

- Na `proba-cloudflare.html` korisnik testira: ne mijenjaj je i ne briši bez dogovora. Kad se `main-claude-radi-1010` spoji u Main, blok `window.MartimexVoiceflow` na njoj se briše.
- Otvaranje chata pokreće pravi razgovor: vidi se u Voiceflowovim transkriptima i zove n8n. Widget razgovara preko WebSocketa, pa automatski test u pregledniku mora lažirati i WebSocket prema `general-runtime.voiceflow.com` (Playwright `routeWebSocket`), ne samo HTTP zahtjeve.

## Voiceflow

| Projekt | ID | Uloga |
|---|---|---|
| „Martimex - Live” | `6a8451835f4883f6d30f40b0` | stari chat koji **kupci danas koriste**; objava na njegov Main odmah se vidi na martimex.hr |
| „v2 - prvi dio” | `6af2ea688e4fa5522c532d4f` | chat 2.0 |

**Okruženja projekta „v2 - prvi dio”:** `main-claude-radi-1010` je radno, na `cloudflare-test` se uređuju i testiraju playbookovi (vidi Stanje), `main` čeka spajanje, ostala su kopije i sigurnosne verzije.

- Promjena u okruženju je skica (draft). Stranice je vide tek nakon objave (Publish) tog okruženja.
- 100 % prometa ima `cloudflare-test` (od 23. 12. 2026.), ali to ne vrijedi za naše stranice: loader izričito navodi `environmentID`, a on zaobilazi podjelu prometa.
- Spajanje u Main uzima *objavljenu* verziju izvora i zamjenjuje skicu i izdanje Maina.
- Izdanja imaju naziv i opis na hrvatskom: što je promijenjeno i koje je prethodno izdanje.

**Dozvole:** svi alati Voiceflowa dozvoljeni su u `.claude/settings.json`, pa ne traže klik na „Allow”. U Voiceflowu radi bez traženja potvrde u chatu, i za brisanje, objavu i spajanje, osim ovoga, za što uvijek prvo traži korisnikovu potvrdu:

- objava na okruženje Main projekta „v2 - prvi dio” (`6af2ea688e4fa5522c532d4f`)
- objava na projektu „Martimex - Live” (`6a8451835f4883f6d30f40b0`), pa i spajanje u njegov Main, jer i ono mijenja verziju koju kupci koriste

**Što je u radnom okruženju:**

- **Glavni agent** usmjerava razgovor: globalni prompt i upute vrijede za sve playbookove.
- **Playbookovi:** Preporuka - Parfemi, Preporuka - Ostalo, Tražilica, Status narudžbe, Loyalty, Reklamacija, Akcije, User Acc problem.
- **Tijekovi:** „Root copy” (otvaranje chata), „Provjera narudžbe iz forme” i „Provjera bodova iz forme” (pokreću ih samo eventi iz formi). Voiceflow vrijednosti varijabli pamti i u idućem razgovoru istog kupca, pa „Root copy” prvo briše one koje vrijede samo za jedan razgovor; nova takva varijabla dodaje se u njegov prvi korak (Code).
- **Funkcije:** Uvod kartica, Prikazi kartice, Pitanje s gumbima, Gumbi, Forma narudžbe, Provjera narudžbe, Forma bodova, Provjera bodova, Poslovnice, Martimex informacije.
- **API alati prema n8n-u:** Tražilica - NOVO, Preporuka - Parfemi - NOVO, Preporuka - Ostalo - NOVO, Brendovi.
- **Opisi alata i njihovih ulaza su dio uputa** koje model čita (npr. kako napisati uvod, osobine i završnu rečenicu). Kad mijenjaš ponašanje, provjeri i upute playbooka i opise njegovih alata.
- **Baza znanja:** informativne stranice webshopa, mapa „Martimex stranice (API)”.
- **Testovi:** Smoke 1–9, Puni 01–20, Parfemi 01–07.
- **Tajne varijable:** `Borealis_API` (Martimex API) i `MARTIMEX_UZIVO_KEY` (n8n webhookovi). Ključ nikad ne upisuj izravno u alat, funkciju ili workflow.

## n8n

Izmjena workflowa vrijedi tek nakon objave (Publish) u n8n-u.

**Chat 2.0, aktivno:**

| Workflow | ID | Uloga |
|---|---|---|
| KATALOG - v2 - Update - OVO JE FINAL | `HlmodsghJZq7PCLH` | u 00:02 i 12:00 puni tablicu „Martimex Katalog v2” iz Martimex API-ja |
| Marti – Katalog pretraga | `Cc5xl4fbNukG460Y` | webhookovi `marti-katalog-pretraga` (pretraga za Martine alate) i `marti-katalog-pretraga-kartice` (podaci za kartice); čita tu tablicu |
| Marti – Brendovi | `F3M6hCxyolcghNWM` | webhook `marti-brendovi`, zove se pri otvaranju chata; brendovi koji se prodaju samo u parfumerijama upisuju se u node „Brendovi samo u parfumerijama” |

- Tablica chata 2.0 je „Martimex Katalog v2 (OVAJ VU KORISTITI SAMO)” (`O7MvjYlAU4QPsKFl`). Cijene i zalihe u chatu svježe su koliko i zadnje punjenje.
- Neaktivno: „Katalog v2 - PROVJERA (RUČNO)” (ručna provjera, ne mijenja tablicu) i „Marti – Stranice u bazi znanja” (osvježavala bi bazu znanja; dok nije objavljena, baza se ne osvježava sama).

**Stari chat, aktivno – o njemu ovise kupci na martimex.hr:** „PREPORKA - TRAZILICA” (`ihQWDzfxPg9xAgDK`), „Katalog - Update - ORIGINAL” (`NRqLN4qLCoB6eHg3`), „ERROR Workflow - Katalog” (`DvtGNWwCGnEKb5AO`), „Ticket Sustav” (`NqODNBdjHu16qTur`) i tablica „KATALOG (Nece trebati u V2)” (`mrRRmxqe0z9RPhFj`).

**Zajedničko:** „ERROR Workflow” (`NVD8dxYxxQNTKjrC`) javlja greške.

## Veze između platformi

Ova se imena moraju podudarati na obje strane. Tko mijenja jednu stranu, mijenja i drugu.

| Veza | Jedna strana | Druga strana |
|---|---|---|
| `ext_product_card` | Voiceflow funkcija Prikazi kartice | `kartica-artikla.js` |
| `ext_order_form`, `ext_order_status` | Forma narudžbe, Provjera narudžbe | `provjera-narudzbe.js` |
| `ext_loyalty_form`, `ext_loyalty_status` | Forma bodova, Provjera bodova | `provjera-bodova.js` |
| event `marti_provjera_narudzbe` | `provjera-narudzbe.js` (podaci u `payload.event`) | tijek „Provjera narudžbe iz forme” |
| event `marti_provjera_bodova` | `provjera-bodova.js` (podaci u `payload.event`) | tijek „Provjera bodova iz forme” |
| webhook `marti-katalog-pretraga` | tri API alata „… - NOVO” | n8n „Marti – Katalog pretraga” |
| webhook `marti-katalog-pretraga-kartice` | funkcija Prikazi kartice | n8n „Marti – Katalog pretraga” |
| webhook `marti-brendovi` | API alat Brendovi → varijable `marti_brendovi_*` | n8n „Marti – Brendovi” |
| paleta emojija | opis ulaza s artiklima alata Prikazi kartice u playbooku Preporuka - Parfemi | ikone u `kartica-artikla.js` (slaže ih `alati/ikone-osobina.mjs`) |

U okruženju `cloudflare-test` umjesto triju n8n webhookova stoje putovi Workera „marti-katalog”: `/pretraga`, `/kartice` i `/brendovi`. Činjenice na karticama ondje dolaze iz Workera. Uz parfem su to vrsta mirisa i prigoda, upisane u `src/osobine/parfemi.txt` s emojijima iz gornje palete, te trajnost i aura, koje složi `src/osobine/opis-parfema.mjs`. Uz ostale proizvode slaže ih `src/osobine/na-kartici.mjs` s nazivima ikona iz `IKONE` u `kartica-artikla.js`, pa se i ti nazivi moraju podudarati.

## Gdje se što mijenja

| Želim promijeniti | Mjesto |
|---|---|
| što Marti govori, pita ili preporučuje | Voiceflow: upute playbooka i opisi njegovih alata |
| pravila koja vrijede svugdje, usmjeravanje | Voiceflow: globalni prompt i upute glavnog agenta |
| pozdrav i početne gumbe | Voiceflow: tijek „Root copy” |
| izgled kartica, formi, prozora ili gumba chata | GitHub: modul u `v2-1/` (uz pravilo gore) |
| koji se podatak vidi na kartici | Voiceflow funkcija Prikazi kartice, pa modul koji ga crta; tri činjenice za `cloudflare-test` repozitorij Workera |
| rezultate pretrage, filtre, zalihe | n8n: „Marti – Katalog pretraga”; za `cloudflare-test` repozitorij Workera |
| opis, prigodu, trajnost, auru i osobine parfema; kategoriju i svojstva ostalih artikala | za `cloudflare-test` repozitorij Workera: `src/osobine/parfemi.txt`, `ostalo.txt`, `setovi.txt` (što je u kojem setu) i `kategorije.mjs`; kako se istražuje novi parfem, piše u `istrazivanje/METODA.md` |
| kako se računa cijena s akcijom i promo kodom | za `cloudflare-test` repozitorij Workera, `src/motor/cijena.mjs`; kartica samo pokaže gotov iznos |
| podatke koji nedostaju u katalogu | n8n: „KATALOG - v2 - Update - OVO JE FINAL”, a ako ih nema ni u API-ju, Borealis |
| brendove koji se prodaju samo u parfumerijama | n8n: „Marti – Brendovi”; za `cloudflare-test` Workerova stranica s tablicom, gumb „Popisi brendova” |
| projekt ili okruženje na koje se chat spaja | `VOICEFLOW` u `v2-1/loader.js`, za jednu stranicu `window.MartimexVoiceflow` |

Agent „Verify” (`.claude/agents/verify.md`) neovisno provjerava podatke o artiklima i rad Marti, popiše greške i daje ocjenu od 1 do 10; sam ništa ne mijenja.

## Navike

- Komentari, poruke u konzoli i opisi commitova su na hrvatskom.
- Svaka datoteka na početku ima kratak opis koji počinje s „Ukratko:” (u HTML-u je to komentar u `<head>`, u Markdownu komentar `<!-- Ukratko: … -->` na vrhu; JSON koji ne smije imati komentare, poput `.claude/settings.json`, nema ga, nego je opis samo u poruci commita). Nova datoteka dodaje se zasebnim commitom kojemu je poruka taj opis, pa ga GitHub pokazuje uz ime datoteke.
