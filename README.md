<!-- Ukratko: Opis repozitorija Marti chata – paket v2-1/ za martimex.hr, ugradnja jednim retkom, zahtjevi za hosting i objava -->

# Marti – AI asistentica webshopa martimex.hr

Marti je chat na martimex.hr. Kupcima pomaže odabrati parfem ili kozmetiku, pronaći proizvod u ponudi, provjeriti status narudžbe i bodove na Loyalty kartici te prijaviti reklamaciju, a odgovara i na pitanja o kupnji, dostavi i plaćanju. Razgovor vodi AI agent na platformi Voiceflow. U ovom repozitoriju je ono što se učitava na web stranici: izgled chata i gumba, kartice artikala, forme i kartice za provjeru narudžbe i bodova na Loyalty kartici te loader koji sve to pokreće.

**Probna stranica:** [proba-cloudflare.html](https://notturno-labs.github.io/martimex-hr-chat/proba-cloudflare.html) (chat se učitava s Cloudflarea). Dok se nove provjere narudžbe i bodova ne spoje u Main, stranica je spojena na Voiceflow okruženje „MAIN - claude radi 10/10”.

## Paket za objavu: mapa `v2-1/`

U mapi `v2-1/` je Marti chat 2.0 (1. dio): samo datoteke koje chat treba za rad. Sve su statične, bez builda i bez koda na serveru. Paket ima oko 700 KB, a preglednik uz sažimanje preuzme oko 370 KB.

| Datoteka | Uloga |
|---|---|
| `loader.js` | jedina datoteka koju stranica učitava: učita Voiceflow widget i module iz svoje mape, pa pokrene chat |
| `kartica-artikla.js` | kartice artikala koje Marti preporuči, u vodoravnom vrtuljku |
| `provjera-narudzbe.js` | forma za provjeru narudžbe (broj narudžbe i e-mail) i kartica sa statusom narudžbe |
| `provjera-bodova.js` | forma za provjeru bodova na Loyalty kartici (broj kartice, ime i prezime) i kartica sa stanjem bodova |
| `gumb-chata.js` | izgled gumba koji otvara chat |
| `jedan-ekran.js` | izgled prozora chata (zaglavlje MARTI, logotipi brendova) |
| `cekanje-odgovora.js` | animacija dok Marti piše odgovor |
| `pozdrav-bez-tipkanja.js` | Martin pozdrav na početku razgovora |
| `fonts/` | fontovi Jost, Nunito i Playfair Display (woff2) s licencama SIL OFL 1.1 |

Chat se spaja na Voiceflow projekt „v2 - prvi dio”, okruženje Main, objavljenu verziju. Promjene u razgovoru (upute, alati, baza znanja) objavljuju se na Voiceflowu i ne traže nikakvu promjenu ovih datoteka.

## Ugradnja na martimex.hr

1. Iz podnožja stranice maknuti dosadašnji blok koji učitava Voiceflow widget (`cdn.voiceflow.com/widget-next/bundle.mjs`, projekt `6a8451835f4883f6d30f40b0`). Ako loader na stranici nađe drugi Voiceflow chat, ne učita ništa, da ne budu dva.
2. Na njegovo mjesto, odmah iznad `</body>`, dodati jedan redak:

   ```html
   <script src="https://martimex-hr-chat.notturno-labs.workers.dev/loader.js" data-kolacici="ceka"></script>
   ```

   Kad je paket na drugom serveru, u `src` ide adresa tamošnje kopije `loader.js`.

Atribut `data-kolacici="ceka"` drži chat (pa i Voiceflowove podatke u `localStorage`) dok kupac ne prihvati sve kolačiće, kao i dosadašnji kod. Loader čeka kolačić `cookiesAccepted=allCookies` ili događaj `martimex:cookies-accepted` s `detail` jednakim `allCookies`. Bez tog atributa chat se učita odmah.

## Hosting na drugom serveru

Paket može raditi s bilo kojeg web servera ili CDN-a:

- Sadržaj mape `v2-1/` kopira se kakav jest, u bilo koju mapu (npr. `https://martimex.hr/marti/`). Loader module i fontove uzima iz mape u kojoj je i sam, pa u datotekama ne treba mijenjati nijednu adresu.
- Potrebni su HTTPS i uobičajeni MIME tipovi (`.js` – `text/javascript`, `.woff2` – `font/woff2`).
- Ako paket nije na domeni martimex.hr, server uz fontove mora slati zaglavlje `Access-Control-Allow-Origin` (npr. `*` ili `https://martimex.hr`), inače ih preglednik ne učita. Na istoj domeni to ne treba.
- Predmemorija: loader module učitava s oznakom `?v=` koja se mijenja svake minute, pa promjena modula do kupaca stigne najkasnije za minutu. Za `loader.js` je dobro kratko vrijeme predmemorije (npr. `Cache-Control: no-cache`), a fontovi se smiju predmemorirati dugo.
- Chat se spaja izravno na Voiceflow: `cdn.voiceflow.com` (widget), `general-runtime.voiceflow.com` (HTTPS i WebSocket) i `cm4-production-assets.s3.amazonaws.com` (slike). martimex.hr danas nema Content-Security-Policy; ako se uvede, mora dopustiti te adrese.

## Objava

Sve što se spoji u granu `main` za nekoliko minuta je javno:

- **Cloudflare** (Worker `martimex-hr-chat`) objavljuje samo sadržaj mape `v2-1/`. Build je zadan u `wrangler.jsonc`, a CORS zaglavlje u `_headers`.
- **GitHub Pages** objavljuje cijeli repozitorij, pa se paket može učitati i odatle (`https://notturno-labs.github.io/martimex-hr-chat/v2-1/loader.js`). GitHub Pages datoteke drži u pregledniku do 10 minuta.

Pravila za mapu `v2-1/`:

- Mijenja se samo namjerno, za objavu ili hitni popravak. Razvoj ide u korijen repozitorija.
- Popravak koji vrijedi i za istoimeni modul u korijenu radi se na oba mjesta.
- U nju ne idu datoteke koje chat ne treba za rad, jer se sve iz nje objavljuje.

## Kartice artikala

Kartice crta `kartica-artikla.js` iz Voiceflowove poruke `ext_product_card`, koju šalju Voiceflow funkcije za prikaz kartica. Kartica ima sliku, marku, naziv, vrstu i veličinu, cijenu (akcija, promo kod), do tri osobine s ikonama i gumb „Pogledaj proizvod”. Više artikala stoji u vrtuljku koji se lista prstom, mišem, strelicama ili točkicama.

- **Parfemi** (playbook „Preporuka - Parfemi”): tri osobine, uvijek istim redom: miris · kada nositi · trajnost. Svaka počinje emojijem iz palete, a kartica umjesto emojija nacrta tanku crnu ikonu.
- **Ostalo** (playbook „Preporuka - Ostalo”): osobine bez emojija; ikonu kartica bira prema riječima.
- **Paleta** emojija i ikona je u `alati/ikone-osobina.mjs`. Novi emoji dopiše se u paletu i pokrene se alat (upute su na vrhu datoteke). Alat upiše ikone u `v2-1/kartica-artikla.js` i ispiše kraći popis koji se prepiše u playbook (odjeljak EMOJI PALETTE).

## Provjera narudžbe

Kad kupac želi provjeriti narudžbu (gumb „Provjeri status narudžbe” ili pitanje u razgovoru), Marti pokaže formu s dva polja: broj narudžbe i e-mail adresa. Za ispravne podatke stiže kartica sa statusom narudžbe, u istom izgledu kao kartice artikala. Oboje crta `provjera-narudzbe.js` iz dviju Voiceflowovih poruka:

- `ext_order_form` (Voiceflow funkcija „Forma narudžbe”): forma. Može stići s već upisanim brojem ili e-mailom i s napomenom na vrhu, npr. kad narudžba nije pronađena. Forma provjeri oba polja i za česte tipfelere u domeni ponudi ispravak („Jeste li mislili …@gmail.com?”). Svaka forma ima svoju oznaku (`id`).
- `ext_order_status` (Voiceflow funkcija „Provjera narudžbe”, koja pita webshop za status): kartica s nazivom statusa, trakom napretka (Zaprimljena · U obradi · Predana kuriru), datumom narudžbe, naručenim artiklima i objašnjenjem statusa. Kad je narudžba u obradi dulje od 5 radnih dana, kartica u ružičastom okviru savjetuje upit na webshop@martimex.hr (polje `napomena`).

Provjera iz forme događa se u jednom oblačiću, bez novih poruka u chatu:

1. „Provjeri status” ne piše poruku u kupčevo ime. Forma se sklopi u redak „Provjera narudžbe” s tri perlice koje se valovito dižu i spuštaju, a Voiceflowu se pošalje event `marti_provjera_narudzbe`. Podaci moraju biti unutar `payload.event` (`name`, `broj`, `email`, `forma` = oznaka forme, `pokusaj`), jer polja izvan njega Voiceflow ne prenosi.
2. Event (u Voiceflowu „Provjera narudžbe iz forme”) pokreće istoimeni tijek. Tijek provjeri narudžbu i odgovori za istu formu (polje `forma`):
   - narudžba je pronađena → isti oblačić se raširi u karticu sa statusom;
   - narudžba nije pronađena ili podaci nisu ispravni → oblačić se vrati u formu s napomenom, a upisani podaci ostaju; od drugog neuspjeha napomena upućuje na webshop@martimex.hr;
   - webshop ne odgovara → forma s napomenom da se status trenutno ne može provjeriti.
3. Kad odgovor ne stigne za 25 s ili je razgovor završen, forma se vrati s napomenom. Nakon ponovnog učitavanja stranice oblačić je odmah u konačnom stanju, bez animacije.

Kad kupac broj i e-mail napiše u poruci, narudžbu provjerava playbook „Status narudžbe”, a kartica stiže kao nova poruka. Na daljnja pitanja o narudžbi provjerenoj istog dana Marti odgovara iz sažetka zadnje provjere (varijabla `marti_narudzba`, s datumom i vremenom provjere), bez nove provjere. Narudžbu provjerenu prijašnjeg dana provjerava ponovno, a novi razgovor počinje bez sažetka.

Tekstovi napomena i objašnjenja statusa su u Voiceflow funkcijama, pa se mijenjaju u Voiceflowu, bez promjene modula. Tekstovi forme i kartice (oznake, greške, nazivi koraka) su na vrhu `provjera-narudzbe.js`, u `MX_POSTAVKE`. Naziv eventa (`MX_POSTAVKE.provjera.dogadjaj`) mijenja se samo zajedno s eventom u Voiceflowu.

## Provjera bodova

Provjera bodova na Loyalty kartici radi kao provjera narudžbe. Kad kupac želi provjeriti bodove (gumb „Provjeri stanje bodova” ili pitanje u razgovoru), Marti pokaže formu s tri polja: broj kartice te ime i prezime vlasnika kartice. Za ispravne podatke stiže kartica sa stanjem bodova. Oboje crta `provjera-bodova.js` iz dviju Voiceflowovih poruka:

- `ext_loyalty_form` (Voiceflow funkcija „Forma bodova”): forma. Može stići s već upisanim podacima i s napomenom na vrhu, npr. kad kartica nije pronađena. Prije slanja forma provjeri polja: broj kartice smije imati samo slova i brojke, a ime i prezime moraju imati slova, bez brojki.
- `ext_loyalty_status` (Voiceflow funkcija „Provjera bodova”, koja pita webshop za stanje bodova): kartica s tipom kartice, vlasnikom, brojem kartice i objašnjenjem. Za običnu karticu naslov je stanje bodova, a ispod je traka do Gold kartice (465 bodova). Gold i Platinum kartica bodove ne pokazuju.

Provjera iz forme događa se u jednom oblačiću, kao kod narudžbe: „Provjeri bodove” ne piše poruku u kupčevo ime, forma se sklopi u redak „Provjera bodova” s perlicama, a Voiceflowu se pošalje event `marti_provjera_bodova` (podaci unutar `payload.event`: `name`, `kartica`, `ime`, `prezime`, `forma`, `pokusaj`). Event (u Voiceflowu „Provjera bodova iz forme”) pokreće istoimeni tijek:

- kartica je pronađena → isti oblačić se raširi u karticu sa stanjem bodova;
- kartica nije pronađena ili podaci nisu ispravni → oblačić se vrati u formu s napomenom, a upisani podaci ostaju; od drugog neuspjeha napomena upućuje na marketing@martimex.hr;
- webshop ne odgovara → forma s napomenom da se stanje bodova trenutno ne može provjeriti.

Kad odgovor ne stigne za 25 s ili je razgovor završen, forma se vrati s napomenom.

Kad kupac broj kartice, ime i prezime napiše u poruci, bodove provjerava playbook „Loyalty”, a kartica stiže kao nova poruka. Na daljnja pitanja o kartici provjerenoj istog dana Marti odgovara iz sažetka zadnje provjere (varijabla `marti_loyalty`), bez nove provjere. Karticu provjerenu prijašnjeg dana provjerava ponovno, a novi razgovor počinje bez sažetka.

Tekstovi napomena i objašnjenja su u Voiceflow funkcijama, a tekstovi forme i kartice na vrhu `provjera-bodova.js`, u `MX_POSTAVKE`. Naziv eventa (`MX_POSTAVKE.provjera.dogadjaj`) mijenja se samo zajedno s eventom u Voiceflowu.

## Ostatak repozitorija

Datoteke u korijenu ne objavljuju se na Cloudflareu. Većina je razvoj 2. dijela (gumb „Pitaj Marti” na stranici artikla i na stranici Kontakt).

| Datoteka | Uloga |
|---|---|
| `proba-cloudflare.html`, `proba-1-dio.html` | probne stranice 1. dijela: chat (mapa `v2-1/`) učitavaju s Cloudflarea, odnosno s GitHub Pagesa |
| `loader.js`, `pitaj-marti.js` i ostali moduli u korijenu | radne verzije za 2. dio |
| `proba.html`, `martimex-stil.css` | probna kopija webshopa za 2. dio (Voiceflow projekt „V2 - Martimex - Live”) |
| `fonts/` | fontovi modula u korijenu (Jost, Cormorant Garamond) |
| `alati/ikone-osobina.mjs` | alat za ikone osobina na karticama parfema |
| `wrangler.jsonc`, `_headers` | objava mape `v2-1/` na Cloudflareu |
| `.nojekyll` | GitHub Pages objavljuje datoteke bez obrade (Jekyll) |
| `CLAUDE.md`, `.claude/` | upute i postavke za Claude Code |

## Licence

- Fontovi Jost, Nunito i Playfair Display: SIL Open Font License 1.1 (`v2-1/fonts/OFL-*.txt`).
- Ikone osobina: [Tabler Icons](https://tabler.io/icons), MIT licenca (obavijest je uz ikone u `v2-1/kartica-artikla.js`).
