// Ukratko: Forma za provjeru bodova na Loyalty kartici i kartica sa stanjem bodova
(function () {
  // ═════════════════════════════════════════════════════════════════════
  //  MARTIMEX — provjera bodova na Loyalty kartici u Marti chatu
  //
  //  Dvije ekstenzije Voiceflow widgeta, rađene po uzoru na provjeru
  //  narudžbe (provjera-narudzbe.js): ista bijela kartica sa sjenom,
  //  svijetlosiva ploča, Nunito i Playfair Display, crni gumb, ikone tankom
  //  crtom i ista blaga pojava (samo prvi put). Modul je samostalan: s
  //  provjerom narudžbe dijeli samo fontove.
  //
  //  LoyaltyFormExtension → trace "ext_loyalty_form"
  //  (šalje ga Voiceflow funkcija "Forma bodova")
  //   { id, kartica, ime, prezime, napomena }
  //   id        jedinstvena oznaka forme. Trace s oznakom forme koja je već
  //             u razgovoru nije nova forma, nego odgovor na njezinu
  //             provjeru (vidi Slanje)
  //   kartica   broj Loyalty kartice koji Marti već zna (može biti prazno)
  //   ime, prezime
  //             ime i prezime vlasnika kartice koje Marti već zna (mogu biti
  //             prazni)
  //   napomena  tekst u ružičastom okviru na vrhu forme, npr. "Nažalost, ne
  //             mogu pronaći Loyalty karticu s tim podacima…"; prazno = bez
  //             okvira
  //
  //   Forma ima tri polja (broj kartice, ime, prezime) i gumb "Provjeri
  //   bodove". Prije slanja provjeri polja: broj kartice smije imati samo
  //   slova i brojke (razmaci i crtice se maknu, nule na početku ostaju), a
  //   ime i prezime moraju imati slova, bez brojki. Koliko znamenki broj
  //   kartice ima, forma ne provjerava: to zna samo webshop.
  //   Slanje: forma ne piše poruku u chat, nego Voiceflowu pošalje event
  //     { type: 'event', payload: { event: { name: 'marti_provjera_bodova',
  //       kartica, ime, prezime, forma: id, pokusaj } } }
  //   (window.voiceflow.chat.interact; pokusaj = koji put se ista forma
  //   šalje). Podaci moraju biti unutar payload.event: polja izvan njega
  //   Voiceflow ne prenosi, a tijek ih čita kao
  //   {last_event.payload.event.kartica} itd.
  //   Event pokreće tijek "Provjera bodova iz forme", pa naziv eventa
  //   (POSTAVKE: provjera.dogadjaj) mijenjaj samo zajedno s Voiceflowom.
  //   Dok provjera traje, forma je sklopljena u redak "Provjera bodova" s
  //   tri perlice koje se valovito dižu i spuštaju (Voiceflowov oblačić s
  //   točkicama se tada ne vidi), a odgovor se pokaže u istom oblačiću:
  //    - kartica sa stanjem bodova (ext_loyalty_status s poljem forma = id):
  //      oblačić se glatko raširi u karticu
  //    - ista forma s napomenom (ext_loyalty_form s istim id-jem, npr. kad
  //      kartica nije pronađena): oblačić se vrati u formu, upisano ostaje
  //   Voiceflowova poruka s tim odgovorom ostaje prazna i ne prikazuje se.
  //   Bez odgovora (najdulje 25 s), ili ako je razgovor završen, forma se
  //   vrati s napomenom. Kad Voiceflow razgovor iscrta iznova (npr. nakon
  //   ponovnog učitavanja stranice), oblačić je odmah u konačnom stanju;
  //   ako je stranica učitana usred provjere, forma se vrati s napomenom
  //   da se podaci upišu ponovno (upisano se ne pamti).
  //   Kad nakon forme stigne nova forma ili kartica, neposlana forma se
  //   sklopi u sivi redak: aktivna je samo zadnja.
  //
  //  LoyaltyStatusExtension → trace "ext_loyalty_status"
  //  (šalje ga Voiceflow funkcija "Provjera bodova")
  //   { id, kartica, vlasnik, tip, naziv, bodovi, cilj, objasnjenje, forma }
  //   tip          tip kartice iz webshopa: 01 obična, 02 Gold, 03 Platinum
  //   naziv        tip kartice riječima ("Obična Loyalty kartica")
  //   bodovi       stanje bodova, samo za običnu karticu (inače null):
  //                naslov kartice je tada "320 bodova", a ispod je traka do
  //                Gold kartice. Bez bodova naslov je tip kartice.
  //   cilj         koliko bodova treba za Gold karticu (465)
  //   vlasnik      ime i prezime vlasnika kartice
  //   kartica      broj kartice
  //   objasnjenje  tekst ispod podataka (koliko nedostaje do Gold kartice,
  //                popust Gold kartice…); e-mail adrese u tekstu postanu
  //                poveznice
  //   forma        oznaka forme iz koje je stigla provjera: kartica se tada
  //                pokaže u oblačiću te forme; prazno = nova poruka
  //   Nazive i objašnjenja piše funkcija u Voiceflowu, prema playbooku
  //   "Loyalty"; ovdje su samo zamjenski nazivi tipova (TIPOVI niže), za
  //   slučaj da trace stigne bez njih.
  //
  //  Modul ne zapisuje broj kartice ni ime u konzolu ni u spremište
  //  preglednika (pamti samo oznake poslanih formi i kad su poslane) i nema
  //  nikakav ključ.
  // ═════════════════════════════════════════════════════════════════════


  // ─────────────────────────────────────────────────────────────────────
  //  POSTAVKE — sve što ćeš možda htjeti mijenjati nalazi se ovdje
  // ─────────────────────────────────────────────────────────────────────
  const MX_POSTAVKE = {
    boje: {                     // uvijek u obliku #rrggbb (iste kao u provjeri narudžbe)
      tinta:     '#171717',     // naslovi, upisani tekst, gumb, ikone, skupljeni bodovi na traci
      tekst:     '#3d3d3d',     // objašnjenje
      siva:      '#86868b',     // broj kartice, natpis ispod trake
      sivaTamna: '#6e6e73',     // sitni savjet ispod gumba (malo tamniji, da se lakše čita)
      ploca:     '#f6f6f6',     // ploča sa stanjem bodova i pozadina polja (kao ploča sa slikom artikla)
      kartica:   '#ffffff',     // pozadina kartice
      ruza:      '#f7ded2',     // ružičasta martimex.hr: okvir s napomenom
      tocka:     '#d6cfca',     // traka do Gold kartice: bodovi koji još nedostaju
      poveznica: '#e2c3ba',     // podcrta poveznica, kao u Martinim porukama (jedan-ekran.js)
      greska:    '#b3261e'      // obrub i tekst greške u polju
    },

    // Fontovi iz mape fonts/ (isti kao kartice artikala)
    font: '"MX Nunito", "Nunito", "Avenir Next", Avenir, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    fontNaziva: '"MX Playfair", "Playfair Display", Georgia, "Times New Roman", serif',

    tekstovi: {
      naslov: 'Provjera bodova',
      oznakaKartice: 'Broj kartice',
      primjerKartice: 's poleđine kartice',
      oznakaImena: 'Ime',
      primjerImena: 'npr. Ana',
      oznakaPrezimena: 'Prezime',
      primjerPrezimena: 'npr. Anić',
      gumb: 'Provjeri bodove',
      savjet: 'Broj kartice piše na poleđini kartice. Ime i prezime upišite kako su navedeni u službenim dokumentima, s kvačicama.',
      greskaKartice: 'Upišite broj kartice točno kako piše na poleđini kartice.',
      greskaImena: 'Upišite ime kako je navedeno u službenim dokumentima.',
      greskaPrezimena: 'Upišite prezime kako je navedeno u službenim dokumentima.',
      provjerava: 'Provjeravam stanje bodova…',     // za čitače zaslona, dok traje provjera
      // napomene na vrhu forme kad provjera iz forme ne uspije u chatu
      nemaSlanja: 'Formu trenutno ne mogu poslati. Upišite broj kartice te ime i prezime u poruku.',
      nijeProvjereno: 'Stanje bodova trenutno ne mogu provjeriti. Pokušajte ponovno za nekoliko minuta ili nam pišite na marketing@martimex.hr.',
      zavrsen: 'Razgovor je završen. Pokrenite novi razgovor pa ponovno zatražite provjeru bodova.',
      nijeDovrseno: 'Provjera nije dovršena. Upišite podatke ponovno pa pritisnite „Provjeri bodove”.',

      oznakaRezultata: 'Loyalty kartica {kartica}',  // za čitače zaslona
      najava: 'Loyalty kartica: {naslov}.',          // za čitače zaslona, kad se forma pretvori u karticu
      nadnaslov: 'Martimex Loyalty',                 // iznad tipa kartice kad bodovi nisu prikazani
      brojKartice: 'Broj kartice {kartica}',
      bodova: ['bod', 'boda', 'bodova'],             // 1 bod, 2 boda, 5 bodova (decimalni broj: boda)
      trakaDo: 'Gold kartica od {cilj} bodova',      // natpis ispod trake
      predmetUpita: 'Loyalty kartica {kartica}'      // predmet e-maila kad kupac klikne adresu u napomeni ili objašnjenju
    },

    // Provjera iz forme: forma Voiceflowu pošalje event (ne poruku) i čeka
    // odgovor (kartica sa stanjem bodova ili ista forma s napomenom)
    provjera: {
      dogadjaj: 'marti_provjera_bodova',    // event "Provjera bodova iz forme" u Voiceflowu (mijenjaj samo zajedno s njim)
      najkrace: 0.6,                        // s: redak s perlicama vidi se barem toliko (da ne bljesne)
      najdulje: 25                          // s: bez odgovora toliko dugo forma se vrati s napomenom
    }
  };


  // ─────────────────────────────────────────────────────────────────────
  //  MOTOR — ispod ove linije ne treba ništa mijenjati
  // ─────────────────────────────────────────────────────────────────────
  const MXL = (function () {
    'use strict';

    const P = MX_POSTAVKE;
    const B = P.boje;
    const T = P.tekstovi;
    // adresa mape u kojoj je ova skripta — odatle se učitavaju fontovi
    const BAZA = ((document.currentScript && document.currentScript.src) || 'https://notturno-labs.github.io/martimex-hr-chat/v2-1/provjera-bodova.js')
      .replace(/[?#].*$/, '').replace(/[^\/]*$/, '');
    const MIRNO = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    const BEZ_CISCENJA = function () {};

    // ── IKONE ────────────────────────────────────────────────────────────
    // Crtež 24 × 24, tanka crta (1,33 px) zaobljenih krajeva, kao ikone
    // osobina na karticama artikala
    const IKONE = {
      kartica: '<rect x="3" y="5.5" width="18" height="13" rx="2.2"/><path d="M3 9.6H21"/><path d="M6.6 14.8H10.4"/>',
      info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.2V16.2"/><path d="M12 7.9V8"/>'
    };

    // Zamjenski nazivi tipova kartice (pravi naziv šalje funkcija
    // "Provjera bodova")
    const TIPOVI = {
      '01': 'Obična Loyalty kartica',
      '02': 'Gold kartica',
      '03': 'Platinum kartica'
    };

    const CSS = `
      .mx-l {
        --mx-l-tinta: ${B.tinta};
        --mx-l-tekst: ${B.tekst};
        --mx-l-siva: ${B.siva};
        --mx-l-siva-tamna: ${B.sivaTamna};
        --mx-l-ploca: ${B.ploca};
        --mx-l-kartica: ${B.kartica};
        --mx-l-ruza: ${B.ruza};
        --mx-l-tocka: ${B.tocka};
        --mx-l-poveznica: ${B.poveznica};
        --mx-l-greska: ${B.greska};
        --mx-l-font: ${P.font};
        --mx-l-font-naziv: ${P.fontNaziva};
        --mx-l-glatko: cubic-bezier(.16, 1, .3, 1);
        --mx-l-zaobljenje: 16px;      /* kutovi kartice i gumba, kao kartice artikala */
        --mx-l-sjena: 0 1px 2px rgba(0, 0, 0, .05), 0 8px 24px rgba(0, 0, 0, .055);
        position: relative;
        display: flex;
        flex-direction: column;
        width: 100%;
        min-width: 0;
        padding: 6px 0 14px;          /* mjesto za sjenu kartice (donjih 14 px i u --mx-chat-ispod-oblacica niže) */
        color: var(--mx-l-tinta);
        font-family: var(--mx-l-font);
        font-size: 13px;
        font-weight: 400;
        line-height: 18px;
        letter-spacing: normal;
        white-space: normal;
        word-break: normal;
        text-align: left;
        text-transform: none;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }
      .mx-l, .mx-l *, .mx-l *::before, .mx-l *::after { box-sizing: border-box; }
      /* avatar M uz formu i karticu s bodovima: ispod kartice je 14 px mjesta za
         sjenu (padding .mx-l), pa izgled chata (jedan-ekran.js) avatar digne
         za toliko i dno avatara je u liniji s dnom kartice */
      .vfrc-system-response:has(.mx-l) { --mx-chat-ispod-oblacica: 14px; }
      .mx-l [hidden] { display: none !important; }
      .mx-l-skriveno {
        position: absolute !important;
        width: 1px; height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* ── kartica: kao kartica artikla ── */
      .mx-l-kartica {
        position: relative;
        display: flex;
        flex-direction: column;
        width: 100%;
        max-width: 400px;
        min-width: 0;
        margin: 0;
        padding: 6px 6px 20px;
        border: 0;
        border-radius: var(--mx-l-zaobljenje);
        background: var(--mx-l-kartica);
        box-shadow: var(--mx-l-sjena);
        color: inherit;
      }
      /* tekst kartice: 24 px od ruba kartice */
      .mx-l-tijelo {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        min-width: 0;
        padding: 18.7px 18px 0;
      }
      .mx-l-ikona {
        display: block;
        flex: none;
        width: 24px;
        height: 24px;
        overflow: visible;
        fill: none;
        stroke: var(--mx-l-tinta);
        stroke-width: 1.33;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .mx-l-naslov,
      .mx-l-status {
        max-width: 100%;
        margin: 0;
        font-family: var(--mx-l-font-naziv);
        font-size: 22px;
        line-height: 28px;
        font-weight: 500;
        letter-spacing: 0;
        color: var(--mx-l-tinta);
        font-variant-numeric: lining-nums;
        text-wrap: balance;
        overflow-wrap: break-word;
      }
      .mx-l-poveznica {
        color: inherit;
        font-weight: 600;
        text-decoration: underline;
        text-decoration-color: var(--mx-l-poveznica);
        text-decoration-thickness: 1px;
        text-underline-offset: 3px;
        overflow-wrap: anywhere;
        transition: text-decoration-color .2s ease;
      }
      .mx-l-poveznica:hover { text-decoration-color: var(--mx-l-tinta); }
      .mx-l-poveznica:focus { outline: none; }
      .mx-l-poveznica:focus-visible { outline: 2px solid var(--mx-l-tinta); outline-offset: 2px; border-radius: 2px; }

      /* ── napomena (npr. kartica nije pronađena): ružičasti okvir na vrhu
         kartice, na mjestu gdje kartica artikla ima ploču sa slikom ── */
      .mx-l-napomena {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 10px;
        background: var(--mx-l-ruza);
        color: var(--mx-l-tinta);
        font-size: 13px;
        line-height: 19px;
      }
      .mx-l-napomena .mx-l-ikona { width: 18px; height: 18px; margin-top: .5px; }
      .mx-l-napomena-tekst { min-width: 0; margin: 0; }
      .mx-l-napomena .mx-l-poveznica { text-decoration-color: currentColor; }

      /* ── forma ── */
      .mx-l-polja {
        display: flex;
        flex-direction: column;
        gap: 14px;
        margin-top: 16px;
      }
      .mx-l-polje { display: flex; flex-direction: column; min-width: 0; }
      /* ime i prezime jedno uz drugo; u uskom chatu jedno ispod drugog */
      .mx-l-par { display: flex; flex-wrap: wrap; gap: 14px 10px; }
      .mx-l-par > .mx-l-polje { flex: 1 1 120px; }
      .mx-l-oznaka {
        display: block;
        margin: 0 0 6px;
        font-size: 13px;
        line-height: 18px;
        font-weight: 600;
        color: var(--mx-l-tinta);
        cursor: pointer;
      }
      .mx-l-unos {
        display: block;
        width: 100%;
        height: 48px;
        margin: 0;
        padding: 0 14px;
        border: 0;
        border-radius: 10px;
        background: var(--mx-l-ploca);
        box-shadow: inset 0 0 0 1px transparent;
        color: var(--mx-l-tinta);
        font-family: var(--mx-l-font);
        font-size: 16px;              /* 16 px: iPhone ne povećava stranicu kad se dotakne polje */
        line-height: 22px;
        font-weight: 500;
        letter-spacing: normal;
        text-align: left;
        -webkit-appearance: none;
        appearance: none;
        outline: none;
        transition: box-shadow .2s ease, background-color .2s ease;
      }
      .mx-l-unos::placeholder { color: #a1a1a6; opacity: 1; font-weight: 400; }
      .mx-l-unos:focus { background: var(--mx-l-kartica); box-shadow: inset 0 0 0 1.5px var(--mx-l-tinta); }
      .mx-l-unos[aria-invalid="true"] { box-shadow: inset 0 0 0 1.5px var(--mx-l-greska); }
      .mx-l-unos[aria-invalid="true"]:focus { background: var(--mx-l-kartica); }
      /* polje koje je preglednik sam popunio: bez njegove žute ili plave pozadine */
      .mx-l-unos:-webkit-autofill,
      .mx-l-unos:-webkit-autofill:hover {
        -webkit-text-fill-color: var(--mx-l-tinta);
        -webkit-box-shadow: inset 0 0 0 48px var(--mx-l-ploca);
        transition: background-color 9999s ease 0s;
      }
      .mx-l-unos:-webkit-autofill:focus {
        -webkit-box-shadow: inset 0 0 0 1.5px var(--mx-l-tinta), inset 0 0 0 48px var(--mx-l-kartica);
      }
      .mx-l-greska {
        margin: 6px 0 0;
        font-size: 12.5px;
        line-height: 17px;
        color: var(--mx-l-greska);
      }

      /* gumb: kao "Pogledaj proizvod" na kartici artikla */
      .mx-l-gumb {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        align-self: stretch;
        flex: none;
        width: 100%;
        min-height: 44px;
        margin: 20px 0 0;
        padding: 0 16px;
        border: 0;
        border-radius: var(--mx-l-zaobljenje);
        background-color: var(--mx-l-tinta);
        color: #ffffff;
        font-family: var(--mx-l-font);
        font-size: 14.5px;
        line-height: 20px;
        font-weight: 600;
        letter-spacing: normal;
        text-align: center;
        text-transform: none;
        white-space: nowrap;
        cursor: pointer;
        -webkit-appearance: none;
        appearance: none;
        -webkit-tap-highlight-color: transparent;
        transition: background-color .2s ease;
      }
      .mx-l-gumb:focus { outline: none; }
      .mx-l-gumb:focus-visible { outline: 2px solid var(--mx-l-tinta); outline-offset: 3px; }
      .mx-l-gumb:active { background-color: #000000; }
      @media (hover: hover) {
        .mx-l-gumb:hover { background-color: #2f2f2f; }
        .mx-l-gumb:active { background-color: #000000; }
      }
      .mx-l-savjet {
        margin: 12px 0 0;
        font-size: 12px;
        line-height: 17px;
        color: var(--mx-l-siva-tamna);
        overflow-wrap: anywhere;
      }

      /* ── sklopljena forma: redak "Provjera bodova" ──
         provjera: crna kartica, naslov i tri perlice koje se valovito dižu i
         spuštaju; zastarjela (nije poslana, a stigla je novija): siva */
      .mx-l-redak {
        display: none;
        align-items: center;
        gap: 10px;
        width: 100%;
        max-width: 400px;
        min-height: 48px;
        padding: 12px 18px;
        border-radius: var(--mx-l-zaobljenje);
        background: var(--mx-l-kartica);
        box-shadow: var(--mx-l-sjena);
        font-size: 14px;
        line-height: 20px;
        outline: none;
      }
      .mx-l[data-mx-l-stanje="provjera"] > .mx-l-forma,
      .mx-l[data-mx-l-stanje="gotova"] > .mx-l-forma,
      .mx-l[data-mx-l-stanje="zastarjela"] > .mx-l-forma { display: none; }
      .mx-l[data-mx-l-stanje="provjera"] > .mx-l-redak,
      .mx-l[data-mx-l-stanje="zastarjela"] > .mx-l-redak { display: flex; }
      /* rezultat: kartica sa stanjem bodova u oblačiću forme */
      .mx-l > .mx-l-rezultat { display: none; }
      .mx-l[data-mx-l-stanje="gotova"] > .mx-l-rezultat { display: flex; }
      .mx-l-forma:focus, .mx-l-napomena:focus, .mx-l-rezultat:focus { outline: none; }
      .mx-l-redak > .mx-l-ikona { width: 22px; height: 22px; }
      .mx-l-redak-naslov { min-width: 0; font-weight: 600; color: var(--mx-l-tinta); }
      .mx-l[data-mx-l-stanje="zastarjela"] .mx-l-redak > .mx-l-ikona { stroke: var(--mx-l-siva); }
      .mx-l[data-mx-l-stanje="zastarjela"] .mx-l-redak-naslov { color: var(--mx-l-siva); font-weight: 400; }
      .mx-l-perlice {
        display: none;
        align-items: center;
        gap: 4px;
        height: 20px;
        margin-left: 1px;
      }
      .mx-l[data-mx-l-stanje="provjera"] .mx-l-perlice { display: inline-flex; }
      .mx-l-perla {
        display: block;
        flex: none;
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: var(--mx-l-tinta);
        box-shadow: 0 1px 1.5px rgba(0, 0, 0, .16);
        animation: mx-l-val 1.2s cubic-bezier(.45, 0, .55, 1) infinite both;
      }
      .mx-l-perla:nth-child(2) { animation-delay: .15s; }
      .mx-l-perla:nth-child(3) { animation-delay: .3s; }
      @keyframes mx-l-val {
        0%, 55%, 100% { transform: translateY(0); opacity: .45; }
        27% { transform: translateY(-4px); opacity: 1; }
      }
      @keyframes mx-l-treptaj {
        0%, 100% { opacity: .35; }
        50% { opacity: 1; }
      }
      /* oblačić mijenja oblik (forma, redak, kartica): bijeli oblačić je
         cijelo vrijeme tu i glatko mijenja visinu, a novi sadržaj u njemu
         blago izroni; što još ne stane, ne vidi se (sjena sa strane ostaje) */
      .mx-l-mijenja {
        transition: height .5s var(--mx-l-glatko);
        clip-path: inset(-40px -40px 14px -40px);
      }
      .mx-l-mijenja::before {
        content: '';
        position: absolute;
        z-index: -1;
        top: 6px;
        bottom: 14px;
        left: 0;
        width: 100%;
        max-width: 400px;
        border-radius: var(--mx-l-zaobljenje);
        background: var(--mx-l-kartica);
        box-shadow: var(--mx-l-sjena);
      }
      .mx-l-mijenja > .mx-l-forma,
      .mx-l-mijenja > .mx-l-redak,
      .mx-l-mijenja > .mx-l-rezultat { animation: mx-l-prozirnost .4s ease .06s backwards; }

      /* ── Voiceflowova poruka s odgovorom na provjeru iz forme: prazna je
         (odgovor je u oblačiću forme), pa se ne prikazuje; ni prije nego
         što je modul obradi ── */
      .vfrc-system-response:has(.vfrc-message--extension-LoyaltyForm > span:empty),
      .vfrc-system-response:has(.vfrc-message--extension-LoyaltyStatus > span:empty) { display: none !important; }
      .vfrc-system-response[data-mx-l-skriveno],
      .vfrc-system-response--container[data-mx-l-prazan] { display: none !important; }
      /* dok traje provjera iz forme, perlice u retku zamjenjuju Voiceflowov
         oblačić s točkicama */
      :host([data-mx-l-provjera]) .vfrc-typing-indicator--container { display: none !important; }

      /* ── kartica sa stanjem bodova ── */
      .mx-l-ploca {
        display: flex;
        flex-direction: column;
        gap: 18px;
        padding: 16px 16px 18px;
        border-radius: 10px;
        background: var(--mx-l-ploca);
      }
      .mx-l-glava {
        display: flex;
        align-items: center;
        gap: 14px;
        min-width: 0;
      }
      .mx-l-znak {
        display: grid;
        place-items: center;
        flex: none;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: var(--mx-l-kartica);
        box-shadow: 0 1px 2px rgba(0, 0, 0, .05);
      }
      .mx-l-glava-tekst { display: flex; flex-direction: column; min-width: 0; }
      .mx-l-nadnaslov {
        font-size: 12px;
        line-height: 16px;
        color: var(--mx-l-siva);
      }
      .mx-l-nadnaslov + .mx-l-status { margin-top: 1px; }

      /* traka do Gold kartice: skupljeni bodovi su crni, ostatak svijetao */
      .mx-l-napredak { display: flex; flex-direction: column; gap: 7px; }
      .mx-l-staza {
        height: 6px;
        border-radius: 3px;
        background: var(--mx-l-tocka);
        overflow: hidden;
      }
      .mx-l-staza-puna {
        display: block;
        width: 0;
        height: 100%;
        border-radius: inherit;
        background: var(--mx-l-tinta);
      }
      .mx-l-cilj {
        align-self: flex-end;
        font-size: 11.5px;
        line-height: 15px;
        color: var(--mx-l-siva);
        text-align: right;
      }

      .mx-l-vlasnik {
        font-size: 15px;
        line-height: 20px;
        font-weight: 700;
        color: var(--mx-l-tinta);
        overflow-wrap: anywhere;
      }
      .mx-l-broj {
        margin-top: 2px;
        font-size: 13px;
        line-height: 18px;
        color: var(--mx-l-siva);
        overflow-wrap: anywhere;
      }
      .mx-l-objasnjenje {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        margin-top: 16px;
        font-size: 13px;
        line-height: 19px;
        color: var(--mx-l-tekst);
      }
      .mx-l-objasnjenje .mx-l-ikona { width: 18px; height: 18px; margin-top: .5px; }
      .mx-l-objasnjenje-tekst { min-width: 0; margin: 0; }

      /* ── pojava: kartica blago izroni (samo prvi put), kao kartice artikala ── */
      .mx-l-pojava .mx-l-kartica {
        animation: mx-l-pojava .8s var(--mx-l-glatko) backwards;
        animation-delay: 80ms;
      }
      @keyframes mx-l-pojava {
        from { opacity: 0; transform: translateY(14px); }
      }
      @keyframes mx-l-prozirnost {
        from { opacity: 0; }
      }

      @media (forced-colors: active) {
        .mx-l-kartica, .mx-l-redak, .mx-l-napomena { border: 1px solid CanvasText; }
        .mx-l-ikona { stroke: CanvasText; }
        .mx-l-unos { border: 1px solid CanvasText; }
        .mx-l-gumb { border: 1px solid ButtonText; }
        .mx-l-napredak, .mx-l-perlice { forced-color-adjust: none; }
        .mx-l-staza { background: GrayText; }
        .mx-l-staza-puna { background: CanvasText; }
        .mx-l-cilj { color: CanvasText; }
        .mx-l-perla { background: CanvasText; box-shadow: none; }
      }

      @media (prefers-reduced-motion: reduce) {
        .mx-l-pojava .mx-l-kartica { animation: mx-l-prozirnost .35s linear backwards; animation-delay: 0s; }
        .mx-l-unos, .mx-l-gumb, .mx-l-poveznica { transition: none; }
        .mx-l-mijenja { transition: none; clip-path: none; }
        .mx-l-mijenja > .mx-l-forma,
        .mx-l-mijenja > .mx-l-redak,
        .mx-l-mijenja > .mx-l-rezultat { animation: none; }
        /* perlice ne skaču, samo tiho trepere */
        .mx-l-perla { animation-name: mx-l-treptaj; animation-duration: 1.6s; animation-timing-function: ease-in-out; box-shadow: none; }
      }
    `;

    // Stil se ubacuje jednom: u shadow root widgeta (ili u <head> ako ga nema)
    function ubaciStil(element) {
      const korijen = element.getRootNode ? element.getRootNode() : document;
      const jeShadow = typeof ShadowRoot !== 'undefined' && korijen instanceof ShadowRoot;
      const cilj = jeShadow ? korijen : (korijen === document ? document.head : null);
      if (!cilj) {                                             // element još nije u DOM-u
        if (element.querySelector('style[data-mx-loyalty="1"]')) return;
        const s = document.createElement('style');
        s.setAttribute('data-mx-loyalty', '1');
        s.textContent = CSS;
        element.appendChild(s);
        return;
      }
      if (cilj.querySelector('style[data-mx-loyalty="1"]')) return;
      const stil = document.createElement('style');
      stil.setAttribute('data-mx-loyalty', '1');
      stil.textContent = CSS;
      cilj.appendChild(stil);
    }

    // Fontovi iz mape fonts/ – isti <style id="mx-kartice-font"> kao u
    // kartica-artikla.js: modul koji se izvrši prvi ga ubaci, drugi ga
    // preskoči (ostali moduli tada ne učitavaju Jost sami)
    const FONTOVI = [
      { obitelj: 'MX Jost', datoteka: 'jost', tezine: '400 600' },
      { obitelj: 'MX Nunito', datoteka: 'nunito', tezine: '200 1000' },
      { obitelj: 'MX Playfair', datoteka: 'playfair-display', tezine: '400 900' }
    ];
    const RASPONI = {
      'latin': 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
      'latin-ext': 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF'
    };
    function ubaciFontove() {
      if (document.getElementById('mx-kartice-font') || !document.head) return;
      const stil = document.createElement('style');
      stil.id = 'mx-kartice-font';
      stil.textContent = FONTOVI.map(function (f) {
        return Object.keys(RASPONI).map(function (r) {
          return '@font-face{font-family:"' + f.obitelj + '";src:url("' + BAZA + 'fonts/' + f.datoteka + '-' + r + '.woff2") format("woff2");' +
            'font-weight:' + f.tezine + ';font-style:normal;font-display:swap;unicode-range:' + RASPONI[r] + '}';
        }).join('\n');
      }).join('\n');
      document.head.appendChild(stil);
    }
    ubaciFontove();

    // ── POMOĆNO ──────────────────────────────────────────────────────────
    function tekst(v) {
      if (v === null || v === undefined) return '';
      let s = String(v).replace(/<[^>]*>/g, ' ');
      if (s.indexOf('&') !== -1) {                             // &amp; &#8211; ...
        const t = document.createElement('textarea');
        t.innerHTML = s;
        s = t.value;
      }
      return s.replace(/\s+/g, ' ').trim();
    }

    function hash(s) {
      let h = 5381;
      for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
      return (h >>> 0).toString(36);
    }

    function zamijeni(predlozak, vrijednosti) {
      return String(predlozak).replace(/\{(\w+)\}/g, function (m, k) {
        return Object.prototype.hasOwnProperty.call(vrijednosti, k) ? String(vrijednosti[k]) : m;
      });
    }

    function el(tag, klasa, sadrzaj) {
      const e = document.createElement(tag);
      if (klasa) e.className = klasa;
      if (sadrzaj !== undefined) e.textContent = sadrzaj;
      return e;
    }

    function ikona(ime, klasa) {
      const omot = document.createElement('span');
      omot.innerHTML = '<svg class="' + (klasa || 'mx-l-ikona') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (IKONE[ime] || IKONE.info) + '</svg>';
      return omot.firstChild;
    }

    // Payload tracea: objekt ili JSON tekst
    function payload(trace) {
      let p = trace && trace.payload;
      if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { p = null; } }
      return (p && typeof p === 'object') ? p : {};
    }

    function oznaka(id, rezerva) {
      const s = String(id === null || id === undefined ? '' : id).replace(/[^\w-]/g, '').slice(0, 64);
      return s || rezerva;
    }

    // Tekst s e-mail adresama kao poveznicama (adrese no-reply ostaju tekst)
    const ADRESA = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
    function dodajTekst(roditelj, s, predmet) {
      let od = 0, m;
      ADRESA.lastIndex = 0;
      while ((m = ADRESA.exec(s))) {
        const adresa = m[0];
        if (/^no-?reply@/i.test(adresa)) continue;
        if (m.index > od) roditelj.appendChild(document.createTextNode(s.slice(od, m.index)));
        const a = el('a', 'mx-l-poveznica', adresa);
        a.href = 'mailto:' + adresa + (predmet ? '?subject=' + encodeURIComponent(predmet) : '');
        roditelj.appendChild(a);
        od = m.index + adresa.length;
      }
      if (od < s.length) roditelj.appendChild(document.createTextNode(s.slice(od)));
    }

    // Spremište preglednika (bez njega sve radi, samo se ne pamti)
    function citaj(kljuc) {
      try {
        const v = JSON.parse(localStorage.getItem(kljuc) || '[]');
        return Array.isArray(v) ? v : [];
      } catch (e) { return []; }
    }
    function spremi(kljuc, lista) {
      try { localStorage.setItem(kljuc, JSON.stringify(lista.slice(-40))); } catch (e) { /* nije kritično */ }
    }

    // Pojava samo prvi put (kao kartice artikala): isti prikaz u iduće
    // 4 s (Voiceflow zna dvaput iscrtati poruku) još se animira, kasnije ne
    function trebaPojava(id) {
      const KLJUC = 'mx_loyalty_prikazano';
      const sad = Date.now();
      const lista = citaj(KLJUC);
      const zapis = lista.find(function (z) { return z && z.s === id; });
      if (zapis) return sad - zapis.t < 4000;
      lista.push({ s: id, t: sad });
      spremi(KLJUC, lista);
      return true;
    }
    function pokreniPojavu(korijen) {
      korijen.classList.add('mx-l-pojava');
      setTimeout(function () { korijen.classList.remove('mx-l-pojava'); }, 1000);
    }

    // Poslane forme: oznaka forme, vrijeme slanja i je li stigla kartica (g),
    // bez podataka kupca. Po tome se nakon ponovnog učitavanja stranice zna
    // da je forma poslana.
    const POSLANO = 'mx_loyalty_poslano';
    function poslane() {
      return citaj(POSLANO).filter(function (z) { return z && typeof z.id === 'string'; });
    }
    function zapisPoslane(id) {
      return poslane().find(function (z) { return z.id === id; }) || null;
    }
    function zapamtiPoslanu(id, gotova) {
      const l = poslane().filter(function (z) { return z.id !== id; });
      const z = { id: id, t: Date.now() };
      if (gotova) z.g = 1;
      l.push(z);
      spremi(POSLANO, l);
    }
    function zaboraviPoslanu(id) {
      spremi(POSLANO, poslane().filter(function (z) { return z.id !== id; }));
    }

    // Element koji je već iscrtan za istu formu ili karticu
    function postojeci(element, id) {
      const djeca = element.children;
      for (let i = 0; i < djeca.length; i++) {
        if (djeca[i].classList && djeca[i].classList.contains('mx-l') && djeca[i].getAttribute('data-mx-l-id') === id) return djeca[i];
      }
      return null;
    }
    function pripremi(element) {
      ubaciStil(element);
      element.style.width = '100%';
      Array.prototype.slice.call(element.children).forEach(function (n) {
        if (n.classList && n.classList.contains('mx-l')) element.removeChild(n);
      });
    }

    // ── REDOSLIJED ───────────────────────────────────────────────────────
    // Forme i kartice sa stanjem bodova redom kojim su se prvi put pojavile u
    // razgovoru (forma vraćena s napomenom ide na kraj). Aktivna je samo
    // forma koja je zadnja; starije se sklope.
    const ZAPISI = [];
    function nadjiZapis(id) {
      for (let i = 0; i < ZAPISI.length; i++) if (ZAPISI[i].id === id) return ZAPISI[i];
      return null;
    }
    function prijavi(id, vrsta) {
      const z = nadjiZapis(id);
      if (z) return z;
      const novi = { id: id, vrsta: vrsta, korijen: null, ui: null, nastao: 0 };
      ZAPISI.push(novi);
      return novi;
    }
    function naKraj(id) {
      const i = ZAPISI.findIndex(function (z) { return z.id === id; });
      if (i !== -1 && i < ZAPISI.length - 1) ZAPISI.push(ZAPISI.splice(i, 1)[0]);
    }
    function jeZadnji(id) { return ZAPISI.length > 0 && ZAPISI[ZAPISI.length - 1].id === id; }
    // Starija forma se sklopi glatko samo ako je kupac već vidio (dok se
    // razgovor nakon ponovnog učitavanja tek iscrtava, sklopi se odmah)
    function uskladiForme() {
      const sad = Date.now();
      ZAPISI.forEach(function (z) {
        if (z.vrsta !== 'forma' || !z.korijen) return;
        const glatko = sad - z.nastao > 1500;
        if (z.ui) z.ui.stanje(glatko);
        else postaviStanje(z.korijen, stanjeForme(z.id), glatko);
      });
    }

    // ── FORMA ────────────────────────────────────────────────────────────
    // Stanje svake forme (samo u memoriji, dok je stranica otvorena): što
    // je kupac upisao, napomena, provjera u tijeku i kartica s bodovima. Ako
    // Voiceflow formu iscrta iznova, sve ostaje.
    const FORME = {};
    let brojac = 0;
    let slanja = 0;
    // traceovi odgovora koji su već prikazani u oblačiću forme
    const PRIMLJENO = new WeakSet();

    function novaForma(d, trace) {
      const f = {
        kartica: d.kartica ? cistiKarticu(d.kartica) : '',
        ime: d.ime ? cistiIme(d.ime) : '',
        prezime: d.prezime ? cistiIme(d.prezime) : '',
        napomena: d.napomena,
        stanje: 'aktivna',   // aktivna | provjera | gotova
        uzivo: false,        // provjera je poslana s ove stranice i čeka se odgovor
        izvorni: trace,      // trace s kojim je forma stigla (ostali s istim id-jem su odgovori)
        podaciKartice: null, // podaci kartice sa stanjem bodova kad je provjera uspjela
        pokusaj: 0,          // koliko je puta poslana
        vracena: 0,          // koliko se puta vratila s napomenom
        poslano: 0,          // kad je zadnji put poslana
        odgovoreno: 0,       // kad je Voiceflow završio odgovor na zadnje slanje
        slanje: 0,           // oznaka zadnjeg slanja (stariji satovi ga ne diraju)
        satovi: []
      };
      // poslana prije ponovnog učitavanja stranice: dok Voiceflow iscrtava
      // spremljeni razgovor, iscrta i odgovor (karticu ili formu s
      // napomenom); ako ga nema, forma se vrati
      const z = zapisPoslane(d.id);
      if (z) {
        f.stanje = 'provjera';
        f.satovi.push(setTimeout(function () {
          if (f.stanje === 'provjera' && !f.uzivo) vratiFormu(d.id, z.g ? '' : T.nijeDovrseno, false);
        }, 2500));
      }
      return f;
    }
    function ocisti(f) {
      f.satovi.forEach(function (s) { clearTimeout(s); });
      f.satovi = [];
    }

    // aktivna | provjera | gotova | zastarjela (nije poslana, a stigla je novija)
    function stanjeForme(id) {
      const f = FORME[id];
      if (f && (f.stanje === 'provjera' || f.stanje === 'gotova')) return f.stanje;
      return jeZadnji(id) ? 'aktivna' : 'zastarjela';
    }

    // Promjena oblika oblačića (forma, redak, kartica). Glatko: visina se
    // mijenja postupno, a novi sadržaj blago izroni. naPocetku(visina) se
    // pozove kad promjena počne (visina je konačna visina oblačića), a
    // nakon() kad je gotova.
    function postaviStanje(korijen, stanje, glatko, nakon, naPocetku) {
      const staro = korijen.getAttribute('data-mx-l-stanje');
      if (staro === stanje) { if (nakon) nakon(); return; }
      const animiraj = !!glatko && !MIRNO.matches && korijen.isConnected && korijen.getClientRects().length > 0;
      const prije = animiraj ? korijen.getBoundingClientRect().height : 0;
      if (korijen.mxKraj) korijen.mxKraj();                    // prekini prijašnju promjenu
      korijen.setAttribute('data-mx-l-stanje', stanje);
      if (stanje === 'provjera') korijen.setAttribute('aria-busy', 'true');
      else korijen.removeAttribute('aria-busy');
      if (!animiraj) { if (nakon) nakon(); return; }
      const poslije = korijen.getBoundingClientRect().height;
      if (Math.abs(prije - poslije) < 2) { if (nakon) nakon(); return; }
      korijen.style.height = prije + 'px';
      void korijen.offsetHeight;                               // preglednik zapamti početnu visinu
      korijen.classList.add('mx-l-mijenja');
      korijen.style.height = poslije + 'px';
      let gotovo = false;
      const sat = setTimeout(kraj, 700);
      function kraj() {
        if (gotovo) return;
        gotovo = true;
        clearTimeout(sat);
        korijen.removeEventListener('transitionend', naKraju);
        korijen.classList.remove('mx-l-mijenja');
        korijen.style.height = '';
        korijen.mxKraj = null;
        if (nakon) nakon();
      }
      function naKraju(e) { if (e.target === korijen && e.propertyName === 'height') kraj(); }
      korijen.addEventListener('transitionend', naKraju);
      korijen.mxKraj = kraj;
      if (naPocetku) naPocetku(poslije);
    }

    // ── CHAT (Voiceflowov widget) ────────────────────────────────────────
    const PROVJERA = 'data-mx-l-provjera';    // atribut na #voiceflow-chat dok traje provjera iz forme
    function korijenChata(n) { return n && n.getRootNode ? n.getRootNode() : document; }
    // Razgovor je završen: Voiceflow tada ispod poruka pokaže crtu s
    // natpisom i više ništa ne šalje (ni event)
    function zavrsen(kor) { return !!(kor && kor.querySelector && kor.querySelector('.vfrc-chat--status')); }
    // Je li u chatu vidljiva Voiceflowova poruka koje pri slanju nije bilo
    function novaPoruka(kor, vidjeno) {
      if (!vidjeno || !kor || !kor.querySelectorAll) return false;
      return Array.prototype.some.call(kor.querySelectorAll('.vfrc-system-response'), function (r) {
        return !vidjeno.has(r) && !r.hasAttribute('data-mx-l-skriveno') && r.getClientRects().length > 0;
      });
    }

    // Voiceflowova poruka s odgovorom na provjeru iz forme ostaje prazna
    // (odgovor je u oblačiću forme), pa se ne prikazuje; ne prikazuje se ni
    // okvir Voiceflowova odgovora dok je u njemu samo ona
    const PRACENI = new WeakSet();
    function sakrijPoruku(element) {
      const poruka = element.closest ? element.closest('.vfrc-system-response') : null;
      if (!poruka) { element.hidden = true; return; }
      poruka.setAttribute('data-mx-l-skriveno', '');
      const okvir = poruka.parentElement;
      if (!okvir || !okvir.classList.contains('vfrc-system-response--container')) return;
      uskladiOkvir(okvir);
      if (!PRACENI.has(okvir) && typeof MutationObserver === 'function') {
        PRACENI.add(okvir);
        new MutationObserver(function () { uskladiOkvir(okvir); }).observe(okvir, { childList: true });
      }
    }
    function uskladiOkvir(okvir) {
      const prazan = Array.prototype.every.call(okvir.children, function (c) {
        return c.hasAttribute('data-mx-l-skriveno') || c.classList.contains('vfrc-typing-indicator--container');
      });
      if (prazan) okvir.setAttribute('data-mx-l-prazan', '');
      else okvir.removeAttribute('data-mx-l-prazan');
    }

    // Dok traje provjera iz forme, Voiceflowov oblačić s točkicama se ne
    // vidi (umjesto njega su perlice u retku). Kad provjera završi, atribut
    // se makne tek kad Voiceflow makne svoj oblačić (najdulje 3 s), da se
    // oblačić ne pojavi na trenutak.
    let domacin = null, korChata = null, satTipkanja = 0;
    function tipkanje(n) {
      if (n) {
        const kor = korijenChata(n);
        if (kor && kor.host) { domacin = kor.host; korChata = kor; }
      }
      if (!domacin) return;
      clearTimeout(satTipkanja);
      const ceka = Object.keys(FORME).some(function (id) { return FORME[id].stanje === 'provjera' && FORME[id].uzivo; });
      if (ceka) { domacin.setAttribute(PROVJERA, ''); return; }
      if (!domacin.hasAttribute(PROVJERA)) return;
      const rok = Date.now() + 3000;
      (function cekaj() {
        if (korChata.querySelector('.vfrc-typing-indicator') && Date.now() < rok) { satTipkanja = setTimeout(cekaj, 120); return; }
        domacin.removeAttribute(PROVJERA);
      })();
    }

    // Oblačić koji mijenja oblik mora se vidjeti: cijeli, a ako je viši od
    // prostora za poruke, od vrha. Kad oblačić tek počne rasti, visina je
    // njegova konačna visina: chat klizi dok oblačić raste.
    function pokazi(korijen, visina) {
      if (!korijen.isConnected) return;
      let p = korijen.parentElement;
      while (p && !(p.scrollHeight > p.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
      if (!p) return;
      const okvir = p.getBoundingClientRect();
      const r = korijen.getBoundingClientRect();
      const h = visina || r.height;
      let pomak = 0;
      if (r.top < okvir.top || h > okvir.height - 16) pomak = r.top - okvir.top - 8;
      else if (r.top + h > okvir.bottom) pomak = r.top + h - okvir.bottom + 8;
      if (Math.abs(pomak) < 2) return;
      try { p.scrollTo({ top: p.scrollTop + pomak, behavior: MIRNO.matches ? 'auto' : 'smooth' }); }
      catch (e) { p.scrollTop += pomak; }
    }
    // promjena oblika nakon odgovora: chat klizi zajedno s oblačićem, a na
    // kraju se još jednom provjeri da se oblačić vidi
    function promijeni(ui, glatko) {
      ui.stanje(glatko, function () { if (glatko) pokazi(ui.korijen); },
        glatko ? function (visina) { pokazi(ui.korijen, visina); } : null);
    }

    // ── PROVJERA IZ FORME ────────────────────────────────────────────────
    // Forma pošalje Voiceflowu event (ne poruku): u chatu nema kupčeve
    // poruke, a forma se sklopi u redak s perlicama dok ne stigne odgovor
    function posalji(id) {
      const f = FORME[id];
      const z = nadjiZapis(id);
      if (!f || !z || !z.ui) return;
      const ui = z.ui;
      const kor = korijenChata(ui.korijen);
      const chat = window.voiceflow && window.voiceflow.chat;
      if (!chat || typeof chat.interact !== 'function') { ui.napomena(T.nemaSlanja); ui.fokus('napomena'); return; }
      if (zavrsen(kor)) { ui.napomena(T.zavrsen); ui.fokus('napomena'); return; }

      const fokus = ui.imaFokus();
      const slanje = ++slanja;
      ocisti(f);
      f.slanje = slanje;
      f.pokusaj = Math.max(f.pokusaj, f.vracena) + 1;
      f.stanje = 'provjera';
      f.uzivo = true;
      f.poslano = Date.now();
      f.odgovoreno = 0;
      zapamtiPoslanu(id, false);
      ui.stanje(true);
      // fokus ide na redak (tipkovnica na mobitelu se zatvori)
      if (fokus) ui.fokus('redak');
      else ui.najavi(T.provjerava);
      tipkanje(ui.korijen);

      const vidjeno = kor.querySelectorAll ? new WeakSet(Array.prototype.slice.call(kor.querySelectorAll('.vfrc-system-response'))) : null;
      function ceka() { return f.slanje === slanje && f.stanje === 'provjera'; }
      // bez odgovora: forma se vrati s napomenom
      f.satovi.push(setTimeout(function () {
        if (!ceka()) return;
        console.warn('[Martimex] Provjera bodova: odgovor na provjeru iz forme nije stigao');
        vratiFormu(id, zavrsen(kor) ? T.zavrsen : T.nijeProvjereno, true);
      }, P.provjera.najdulje * 1000));

      // podaci idu unutar payload.event: polja izvan njega Voiceflow ne prenosi
      const zahtjev = {
        type: 'event',
        payload: { event: { name: P.provjera.dogadjaj, kartica: f.kartica, ime: f.ime, prezime: f.prezime, forma: id, pokusaj: f.pokusaj } }
      };
      Promise.resolve()
        .then(function () { return chat.interact(zahtjev); })
        .then(function () {
          // Voiceflow je odgovorio do kraja; ako u odgovoru nije bilo
          // rezultata provjere, forma se vrati (bez napomene kad je Marti
          // odgovorila nečim drugim)
          if (f.slanje === slanje) f.odgovoreno = Date.now();
          f.satovi.push(setTimeout(function () {
            if (!ceka()) return;
            if (zavrsen(kor)) { vratiFormu(id, T.zavrsen, true); return; }
            const drugo = novaPoruka(kor, vidjeno);
            if (!drugo) console.warn('[Martimex] Provjera bodova: u odgovoru na provjeru iz forme nema rezultata');
            vratiFormu(id, drugo ? '' : T.nijeProvjereno, true);
          }, 1500));
        }, function (g) {
          console.warn('[Martimex] Provjera bodova: provjera iz forme nije poslana', g && g.message);
          if (ceka()) vratiFormu(id, T.nijeProvjereno, true);
        });
    }

    // Forma se vrati u oblačić (provjera nije uspjela): napomena na vrhu,
    // upisano ostaje
    function vratiFormu(id, poruka, glatko) {
      const f = FORME[id];
      if (!f) return;
      ocisti(f);
      f.stanje = 'aktivna';
      f.uzivo = false;
      f.slanje = 0;
      f.napomena = poruka || '';
      zaboraviPoslanu(id);
      const z = nadjiZapis(id);
      if (z && z.ui && z.korijen && z.korijen.isConnected) {
        const ui = z.ui;
        const fokus = ui.imaFokus();
        ui.napomena(f.napomena);
        promijeni(ui, glatko);
        if (fokus) ui.fokus('napomena');
      }
      tipkanje();
      uskladiForme();
    }

    // Ista forma vraćena iz Voiceflowa (kartica nije pronađena…): oblačić
    // se vrati u formu s njezinom napomenom i s podacima koji su poslani
    function vratiSNapomenom(id, d) {
      const f = FORME[id];
      if (!f || f.stanje === 'gotova') return;
      const uzivo = f.uzivo && f.stanje === 'provjera';
      f.vracena++;
      if (d.kartica && ispravnaKartica(cistiKarticu(d.kartica))) f.kartica = cistiKarticu(d.kartica);
      if (d.ime && ispravnoIme(cistiIme(d.ime))) f.ime = cistiIme(d.ime);
      if (d.prezime && ispravnoIme(cistiIme(d.prezime))) f.prezime = cistiIme(d.prezime);
      const z = nadjiZapis(id);
      if (z && z.ui) z.ui.upisi();
      naKraj(id);
      vratiFormu(id, d.napomena, uzivo);
    }

    // Provjera je uspjela: oblačić forme se raširi u karticu sa stanjem bodova
    function pokaziKarticu(id, d) {
      const f = FORME[id];
      if (!f) return;
      ocisti(f);
      const uzivo = f.uzivo && f.stanje === 'provjera';
      f.stanje = 'gotova';
      f.uzivo = false;
      f.slanje = 0;
      f.podaciKartice = d;
      zapamtiPoslanu(id, true);
      const z = nadjiZapis(id);
      if (z && z.ui && z.korijen && z.korijen.isConnected) {
        const ui = z.ui;
        const fokus = ui.imaFokus();
        ui.kartica(d);
        promijeni(ui, uzivo);
        if (fokus) ui.fokus('kartica');
        if (uzivo) ui.najavi(zamijeni(T.najava, { naslov: naslovKartice(d) }));
      }
      tipkanje();
      uskladiForme();
    }

    // Trace s odgovorom na provjeru iz forme: Voiceflowova poruka s njim se
    // sakrije, a odgovor se pokaže u oblačiću forme. Dok kupac gleda, tek
    // kad se redak s perlicama vidio barem provjera.najkrace sekundi i kad
    // je Voiceflow završio odgovor (tada chat sam klizne na dno; da se
    // chat ne pomakne dolje pa natrag gore). Na kraj odgovora čeka se
    // najdulje 1,5 s.
    function upij(trace, element, id, primijeni) {
      sakrijPoruku(element);
      if (PRIMLJENO.has(trace)) return BEZ_CISCENJA;          // isti odgovor, iscrtan iznova
      PRIMLJENO.add(trace);
      const f = FORME[id];
      if (!(f.uzivo && f.stanje === 'provjera')) { primijeni(); return BEZ_CISCENJA; }
      const najdulje = Date.now() + 1500;
      (function cekaj() {
        const sad = Date.now();
        const spreman = sad >= f.poslano + P.provjera.najkrace * 1000 &&
          ((f.odgovoreno && sad >= f.odgovoreno + 200) || sad >= najdulje);
        if (spreman) primijeni();
        else setTimeout(cekaj, 40);
      })();
      return BEZ_CISCENJA;
    }

    // Broj kartice: bez razmaka, crtica i točaka ("4091 8273" → "40918273");
    // nule na početku ostaju. Koliko znamenki ima, provjerava samo webshop.
    function cistiKarticu(v) {
      return String(v === null || v === undefined ? '' : v).replace(/[#\s.\-\/]/g, '');
    }
    function ispravnaKartica(k) { return /^[0-9A-Za-z]{1,32}$/.test(k); }

    // Ime ili prezime: razmaci sažeti, bez interpunkcije na rubovima; mora
    // imati slova, a ne smije imati brojke ni znakove kao @
    function cistiIme(v) {
      return String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ')
        .replace(/^[\s,.;:'"„“”‘’-]+|[\s,.;:'"„“”‘’-]+$/g, '');
    }
    function ispravnoIme(s) {
      return s.length > 0 && s.length <= 60 && /[A-Za-zÀ-ɏ]/.test(s) && !/[0-9@#$%&*_=+<>{}[\]|\\\/:;"?!()]/.test(s);
    }

    function podaciForme(trace) {
      const p = payload(trace);
      return {
        id: oznaka(p.id, 'f' + hash(JSON.stringify(p))),
        kartica: tekst(p.kartica),
        ime: tekst(p.ime),
        prezime: tekst(p.prezime),
        napomena: tekst(p.napomena)
      };
    }

    function polje(uid, ime, natpis, svojstva) {
      const omot = el('div', 'mx-l-polje');
      const lab = el('label', 'mx-l-oznaka', natpis);
      lab.htmlFor = uid + '-' + ime;
      const unos = el('input', 'mx-l-unos');
      unos.id = uid + '-' + ime;
      unos.name = ime;
      Object.keys(svojstva).forEach(function (k) { unos.setAttribute(k, svojstva[k]); });
      const greska = el('p', 'mx-l-greska');
      greska.id = uid + '-' + ime + '-greska';
      greska.hidden = true;
      omot.appendChild(lab);
      omot.appendChild(unos);
      omot.appendChild(greska);
      return { omot: omot, unos: unos, greska: greska };
    }

    function izgradiFormu(d, zapis) {
      const uid = 'mx-l-' + (++brojac);
      const f = FORME[d.id];

      const korijen = el('div', 'mx-l');
      korijen.setAttribute('data-mx-l-id', d.id);
      korijen.setAttribute('data-mx-l-stanje', 'aktivna');

      const forma = el('form', 'mx-l-kartica mx-l-forma');
      forma.noValidate = true;
      forma.tabIndex = -1;
      forma.setAttribute('aria-labelledby', uid + '-naslov');

      // napomena (npr. kartica nije pronađena): ružičasti okvir na vrhu
      const nap = el('div', 'mx-l-napomena');
      nap.setAttribute('role', 'alert');
      nap.tabIndex = -1;
      nap.hidden = true;
      nap.appendChild(ikona('info'));
      const napTekst = el('p', 'mx-l-napomena-tekst');
      nap.appendChild(napTekst);
      forma.appendChild(nap);

      const tijelo = el('div', 'mx-l-tijelo');
      const naslov = el('div', 'mx-l-naslov', T.naslov);
      naslov.id = uid + '-naslov';
      tijelo.appendChild(naslov);

      const polja = el('div', 'mx-l-polja');
      const pk = polje(uid, 'kartica', T.oznakaKartice, {
        type: 'text', inputmode: 'numeric', autocomplete: 'off', enterkeyhint: 'next',
        autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: '40',
        placeholder: T.primjerKartice
      });
      const pi = polje(uid, 'ime', T.oznakaImena, {
        type: 'text', autocomplete: 'given-name', enterkeyhint: 'next',
        autocapitalize: 'words', autocorrect: 'off', spellcheck: 'false', maxlength: '60',
        placeholder: T.primjerImena
      });
      const pp = polje(uid, 'prezime', T.oznakaPrezimena, {
        type: 'text', autocomplete: 'family-name', enterkeyhint: 'send',
        autocapitalize: 'words', autocorrect: 'off', spellcheck: 'false', maxlength: '60',
        placeholder: T.primjerPrezimena
      });
      // ime i prezime jedno uz drugo (u uskom chatu jedno ispod drugog)
      const par = el('div', 'mx-l-par');
      par.appendChild(pi.omot);
      par.appendChild(pp.omot);
      polja.appendChild(pk.omot);
      polja.appendChild(par);
      tijelo.appendChild(polja);

      const gumb = el('button', 'mx-l-gumb', T.gumb);
      gumb.type = 'submit';
      tijelo.appendChild(gumb);

      const savjet = el('p', 'mx-l-savjet', T.savjet);
      savjet.id = uid + '-savjet';
      tijelo.appendChild(savjet);

      pk.unos.setAttribute('aria-describedby', pk.greska.id + ' ' + savjet.id);
      pi.unos.setAttribute('aria-describedby', pi.greska.id + ' ' + savjet.id);
      pp.unos.setAttribute('aria-describedby', pp.greska.id + ' ' + savjet.id);

      forma.appendChild(tijelo);
      korijen.appendChild(forma);

      // sklopljena forma: redak "Provjera bodova" (dok traje provjera s
      // perlicama; zastarjela forma je siva)
      const redak = el('div', 'mx-l-redak');
      redak.tabIndex = -1;
      redak.appendChild(ikona('kartica'));
      redak.appendChild(el('span', 'mx-l-redak-naslov', T.naslov));
      const perlice = el('span', 'mx-l-perlice');
      perlice.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 3; i++) perlice.appendChild(el('span', 'mx-l-perla'));
      redak.appendChild(perlice);
      const redakStanje = el('span', 'mx-l-skriveno');       // za čitače zaslona
      redak.appendChild(redakStanje);
      korijen.appendChild(redak);

      // kartica sa stanjem bodova kad provjera uspije (gradi se tek tada)
      let rezultat = null;

      // najave za čitače zaslona
      const najava = el('div', 'mx-l-skriveno');
      najava.setAttribute('aria-live', 'polite');
      korijen.appendChild(najava);

      // ── greške ──
      function pokaziGresku(p, poruka) {
        p.greska.textContent = poruka;
        p.greska.hidden = false;
        p.unos.setAttribute('aria-invalid', 'true');
      }
      function skloniGresku(p) {
        p.greska.hidden = true;
        p.greska.textContent = '';
        p.unos.removeAttribute('aria-invalid');
      }
      // polja redom: broj kartice, ime, prezime
      const POLJA = [
        { p: pk, kljuc: 'kartica', cisti: cistiKarticu, ispravno: ispravnaKartica, greska: T.greskaKartice },
        { p: pi, kljuc: 'ime', cisti: cistiIme, ispravno: ispravnoIme, greska: T.greskaImena },
        { p: pp, kljuc: 'prezime', cisti: cistiIme, ispravno: ispravnoIme, greska: T.greskaPrezimena }
      ];
      // strogo (pri slanju): i prazno polje je greška
      function provjeri(x, strogo) {
        const v = x.cisti(x.p.unos.value);
        if (x.ispravno(v)) {
          if (x.p.unos.value !== v) x.p.unos.value = v;
          f[x.kljuc] = v;
          skloniGresku(x.p);
          return true;
        }
        if (strogo || x.p.unos.value.trim()) pokaziGresku(x.p, x.greska);
        return false;
      }

      // Polje se provjerava kad ga kupac napusti, osim kad je napustio jer
      // pritišće gumb: tada provjerava slanje (inače bi greška koja se tek
      // pojavi pomaknula gumb ispod miša i klik se ne bi dogodio)
      let gumbPritisnut = 0;
      gumb.addEventListener('pointerdown', function () { gumbPritisnut = Date.now(); });
      function zbogGumba() { return Date.now() - gumbPritisnut < 800; }

      POLJA.forEach(function (x, i) {
        x.p.unos.addEventListener('input', function () {
          f[x.kljuc] = x.p.unos.value;
          if (!x.p.greska.hidden && x.ispravno(x.cisti(x.p.unos.value))) skloniGresku(x.p);
        });
        x.p.unos.addEventListener('blur', function () {
          if (zbogGumba() || stanjeForme(d.id) !== 'aktivna' || !x.p.unos.value.trim()) return;
          provjeri(x, false);
        });
        // Enter: ako sljedeće polje još nije upisano, prijeđi na njega
        const sljedece = POLJA[i + 1];
        if (!sljedece) return;
        x.p.unos.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter' || e.isComposing) return;
          if (!sljedece.p.unos.value.trim() && x.ispravno(x.cisti(x.p.unos.value))) {
            e.preventDefault();
            provjeri(x, false);
            sljedece.p.unos.focus();
          }
        });
      });

      // ── slanje ──
      forma.addEventListener('submit', function (e) {
        e.preventDefault();
        if (stanjeForme(d.id) !== 'aktivna') return;
        const dobra = POLJA.map(function (x) { return provjeri(x, true); });
        const prva = dobra.indexOf(false);
        if (prva !== -1) { POLJA[prva].p.unos.focus(); return; }
        posalji(d.id);
      });

      // ── promjene izvana (provjera i odgovor na nju) ──
      function napomena(t) {
        napTekst.textContent = '';
        const k = cistiKarticu(f.kartica);
        if (t) dodajTekst(napTekst, t, ispravnaKartica(k) ? zamijeni(T.predmetUpita, { kartica: k }) : '');
        nap.hidden = !t;
      }
      function upisi() {
        POLJA.forEach(function (x) {
          x.p.unos.value = f[x.kljuc];
          skloniGresku(x.p);
        });
      }
      function kartica(p) {
        if (rezultat) rezultat.remove();
        rezultat = izgradiKarticu(p);
        rezultat.classList.add('mx-l-rezultat');
        rezultat.tabIndex = -1;
        korijen.insertBefore(rezultat, najava);
        korijen.setAttribute('role', 'group');
        korijen.setAttribute('aria-label', p.kartica ? zamijeni(T.oznakaRezultata, { kartica: p.kartica }) : T.nadnaslov);
      }
      function stanje(glatko, nakon, naPocetku) {
        const s = stanjeForme(d.id);
        redakStanje.textContent = s === 'provjera' ? T.provjerava : '';
        postaviStanje(korijen, s, glatko, nakon, naPocetku);
      }
      function imaFokus() {
        const k = korijenChata(korijen);
        return !!(k.activeElement && korijen.contains(k.activeElement));
      }
      // fokus: redak (dok traje provjera), kartica ili napomena (bez nje forma)
      function fokus(sto) {
        const cilj = sto === 'redak' ? redak : sto === 'kartica' ? rezultat : (nap.hidden ? forma : nap);
        if (cilj) cilj.focus({ preventScroll: true });
      }
      function najavi(t) {
        najava.textContent = '';
        if (t) setTimeout(function () { najava.textContent = t; }, 80);
      }

      upisi();
      napomena(f.napomena);
      if (f.podaciKartice) kartica(f.podaciKartice);
      zapis.korijen = korijen;
      zapis.ui = { korijen: korijen, napomena: napomena, upisi: upisi, kartica: kartica, stanje: stanje, imaFokus: imaFokus, fokus: fokus, najavi: najavi };
      zapis.nastao = Date.now();
      stanje(false);
      return korijen;
    }

    function forma(trace, element) {
      const d = podaciForme(trace);
      const f = FORME[d.id];
      const zapis = prijavi(d.id, 'forma');
      const postoji = postojeci(element, d.id);
      if (postoji) {
        if (zapis.korijen === postoji && zapis.ui) zapis.ui.stanje(false);
        else postaviStanje(postoji, stanjeForme(d.id), false);
        return BEZ_CISCENJA;
      }
      // ista forma vraćena iz Voiceflowa (kartica nije pronađena…):
      // odgovor na njezinu provjeru, pokaže se u njezinu oblačiću
      if (f && trace !== f.izvorni && zapis.korijen && zapis.korijen.isConnected) {
        return upij(trace, element, d.id, function () { vratiSNapomenom(d.id, d); });
      }
      // nova forma, ili ista iscrtana iznova (npr. nakon ponovnog učitavanja)
      if (f) f.izvorni = trace;
      else FORME[d.id] = novaForma(d, trace);
      pripremi(element);
      const korijen = izgradiFormu(d, zapis);
      element.appendChild(korijen);
      uskladiForme();
      if (stanjeForme(d.id) === 'aktivna' && trebaPojava(d.id)) pokreniPojavu(korijen);
      return BEZ_CISCENJA;
    }

    // ── KARTICA SA STANJEM BODOVA ────────────────────────────────────────
    // brojevi kao u Hrvatskoj: 1234.5 → "1.234,5"
    function oblikujBroj(x) {
      const centi = Math.round(x * 100);
      const cijeli = Math.floor(centi / 100);
      const ostatak = centi % 100;
      let s = String(cijeli).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      if (ostatak) s += ',' + (ostatak < 10 ? '0' : '') + String(ostatak).replace(/0$/, '');
      return s;
    }
    // 1 bod, 2 boda, 5 bodova, 21 bod; decimalni broj: "2,5 boda"
    function bodRijecima(x) {
      const o = T.bodova;
      if (Math.round(x * 100) % 100 !== 0) return oblikujBroj(x) + ' ' + o[1];
      const n = Math.round(x);
      return oblikujBroj(n) + ' ' + (n % 10 === 1 && n % 100 !== 11 ? o[0] : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? o[1] : o[2]);
    }

    function podaciStatusa(trace) {
      const p = payload(trace);
      let tip = tekst(p.tip);
      if (/^\d$/.test(tip)) tip = '0' + tip;
      const naziv = tekst(p.naziv) || TIPOVI[tip] || '';
      if (!naziv) return null;
      let bodovi = null;
      if (typeof p.bodovi === 'number') bodovi = p.bodovi;
      else if (typeof p.bodovi === 'string' && /^\d+([.,]\d+)?$/.test(p.bodovi.trim())) bodovi = parseFloat(p.bodovi.trim().replace(',', '.'));
      if (bodovi !== null && !(isFinite(bodovi) && bodovi >= 0)) bodovi = null;
      let cilj = Number(p.cilj);
      if (!(isFinite(cilj) && cilj > 0)) cilj = 0;
      const kartica = cistiKarticu(tekst(p.kartica));
      return {
        id: oznaka(p.id, 'b' + hash(JSON.stringify(p))),
        kartica: ispravnaKartica(kartica) ? kartica : '',
        vlasnik: tekst(p.vlasnik),
        tip: tip,
        naziv: naziv,
        bodovi: bodovi,
        cilj: cilj,
        objasnjenje: tekst(p.objasnjenje),
        forma: oznaka(p.forma, '')
      };
    }

    // naslov kartice: stanje bodova (obična kartica) ili tip kartice
    function naslovKartice(d) { return d.bodovi !== null ? bodRijecima(d.bodovi) : d.naziv; }

    // traka do Gold kartice: skupljeni bodovi crni, ostatak svijetao (samo
    // za oko: isto piše u objašnjenju ispod)
    function izgradiNapredak(d) {
      const omot = el('div', 'mx-l-napredak');
      omot.setAttribute('aria-hidden', 'true');
      const staza = el('div', 'mx-l-staza');
      const puna = el('span', 'mx-l-staza-puna');
      const dio = Math.max(0, Math.min(1, d.bodovi / d.cilj));
      puna.style.width = (d.bodovi > 0 ? Math.max(dio * 100, 2) : 0) + '%';
      staza.appendChild(puna);
      omot.appendChild(staza);
      omot.appendChild(el('div', 'mx-l-cilj', zamijeni(T.trakaDo, { cilj: oblikujBroj(d.cilj) })));
      return omot;
    }

    // Kartica sa stanjem bodova (bijela kartica): samostalna poruka ili
    // rezultat u oblačiću forme
    function izgradiKarticu(d) {
      const kartica = el('div', 'mx-l-kartica');

      // ploča: ikona, stanje bodova (ili tip kartice) i traka do Gold kartice
      const ploca = el('div', 'mx-l-ploca');
      const glava = el('div', 'mx-l-glava');
      const znak = el('span', 'mx-l-znak');
      znak.appendChild(ikona('kartica'));
      glava.appendChild(znak);
      const gt = el('div', 'mx-l-glava-tekst');
      gt.appendChild(el('div', 'mx-l-nadnaslov', d.bodovi !== null ? d.naziv : T.nadnaslov));
      gt.appendChild(el('div', 'mx-l-status', naslovKartice(d)));
      glava.appendChild(gt);
      ploca.appendChild(glava);
      if (d.bodovi !== null && d.cilj > 0) ploca.appendChild(izgradiNapredak(d));
      kartica.appendChild(ploca);

      // vlasnik, broj kartice i objašnjenje
      const tijelo = el('div', 'mx-l-tijelo');
      if (d.vlasnik) tijelo.appendChild(el('div', 'mx-l-vlasnik', d.vlasnik));
      if (d.kartica) tijelo.appendChild(el('div', 'mx-l-broj', zamijeni(T.brojKartice, { kartica: d.kartica })));
      if (d.objasnjenje) {
        const ob = el('div', 'mx-l-objasnjenje');
        ob.appendChild(ikona('info'));
        const t = el('p', 'mx-l-objasnjenje-tekst');
        dodajTekst(t, d.objasnjenje, d.kartica ? zamijeni(T.predmetUpita, { kartica: d.kartica }) : '');
        ob.appendChild(t);
        tijelo.appendChild(ob);
      }

      kartica.appendChild(tijelo);
      return kartica;
    }

    function izgradiStatus(d) {
      const korijen = el('div', 'mx-l');
      korijen.setAttribute('data-mx-l-id', d.id);
      korijen.setAttribute('role', 'group');
      korijen.setAttribute('aria-label', d.kartica ? zamijeni(T.oznakaRezultata, { kartica: d.kartica }) : T.nadnaslov);
      korijen.appendChild(izgradiKarticu(d));
      return korijen;
    }

    function status(trace, element) {
      const d = podaciStatusa(trace);
      if (!d) { console.warn('[Martimex] Provjera bodova: kartica bez tipa kartice'); return; }
      // odgovor na provjeru iz forme: kartica se pokaže u oblačiću te forme
      const zf = d.forma && FORME[d.forma] ? nadjiZapis(d.forma) : null;
      if (zf && zf.korijen && zf.korijen.isConnected && !element.contains(zf.korijen)) {
        return upij(trace, element, d.forma, function () { pokaziKarticu(d.forma, d); });
      }
      const zapis = prijavi(d.id, 'status');
      const postoji = postojeci(element, d.id);
      if (postoji) { zapis.korijen = postoji; uskladiForme(); return BEZ_CISCENJA; }
      pripremi(element);
      const korijen = izgradiStatus(d);
      zapis.korijen = korijen;
      element.appendChild(korijen);
      uskladiForme();
      if (trebaPojava(d.id)) pokreniPojavu(korijen);
      return BEZ_CISCENJA;
    }

    return { forma: forma, status: status };
  })();


  // ─────────────────────────────────────────────────────────────────────
  //  EXTENSIONS
  // ─────────────────────────────────────────────────────────────────────
  const LoyaltyFormExtension = {
    name: 'LoyaltyForm',
    type: 'response',
    match: ({ trace }) => trace.type === 'ext_loyalty_form',
    render: ({ trace, element }) => MXL.forma(trace, element),
  };

  const LoyaltyStatusExtension = {
    name: 'LoyaltyStatus',
    type: 'response',
    match: ({ trace }) => trace.type === 'ext_loyalty_status',
    render: ({ trace, element }) => MXL.status(trace, element),
  };


  // ═════════════════════════════════════════════════════════════════════
  //  REGISTRACIJA — widget na stranici čita ekstenzije iz ovog niza
  // ═════════════════════════════════════════════════════════════════════
  window.MartimexExtensions = window.MartimexExtensions || [];
  window.MartimexExtensions.push(LoyaltyFormExtension, LoyaltyStatusExtension);

})();
