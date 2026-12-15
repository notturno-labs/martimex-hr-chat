// Ukratko: Forma za provjeru narudžbe i kartica sa statusom narudžbe
(function () {
  // ═════════════════════════════════════════════════════════════════════
  //  MARTIMEX — provjera narudžbe u Marti chatu (v2)
  //
  //  Dvije ekstenzije Voiceflow widgeta. Izgled prati kartice artikala
  //  (kartica-artikla.js): bijela kartica sa sjenom, svijetlosiva ploča,
  //  Nunito i Playfair Display, crni gumb, ikone tankom crtom i ista blaga
  //  pojava (samo prvi put).
  //
  //  OrderFormExtension → trace "ext_order_form"
  //  (šalje ga Voiceflow funkcija "Forma narudžbe")
  //   { id, broj, email, napomena }
  //   id        jedinstvena oznaka forme. Trace s oznakom forme koja je već
  //             u razgovoru nije nova forma, nego odgovor na njezinu
  //             provjeru (vidi Slanje)
  //   broj      broj narudžbe koji Marti već zna (može biti prazno)
  //   email     e-mail adresa koju Marti već zna (može biti prazno)
  //   napomena  tekst u ružičastom okviru na vrhu forme, npr. "Nažalost, ne
  //             mogu pronaći narudžbu s tim podacima…"; prazno = bez okvira
  //
  //   Forma ima dva polja i gumb "Provjeri status". Prije slanja provjeri
  //   polja: broj smije imati samo brojke ("#58 126" postane "58126"), a
  //   e-mail mora biti cijela adresa. Kad je domena krivo utipkana
  //   (gmial.com, gmail.co, hotmail.hr…), ispod polja ponudi ispravak
  //   ("Jeste li mislili …@gmail.com?"); prvi pritisak na gumb tada samo
  //   pokaže prijedlog, drugi pošalje upisano.
  //   Slanje: forma ne piše poruku u chat, nego Voiceflowu pošalje event
  //     { type: 'event', payload: { event: { name: 'marti_provjera_narudzbe',
  //       broj, email, forma: id, pokusaj } } }
  //   (window.voiceflow.chat.interact; pokusaj = koji put se ista forma
  //   šalje). Podaci moraju biti unutar payload.event: polja izvan njega
  //   Voiceflow ne prenosi, a tijek ih čita kao
  //   {last_event.payload.event.broj} itd.
  //   Event pokreće tijek "Provjera narudžbe iz forme", pa naziv
  //   eventa (POSTAVKE: provjera.dogadjaj) mijenjaj samo zajedno s
  //   Voiceflowom. Dok provjera traje, forma je sklopljena u redak
  //   "Provjera narudžbe" s tri perlice koje se valovito dižu i spuštaju
  //   (Voiceflowov oblačić s točkicama se tada ne vidi), a odgovor se
  //   pokaže u istom oblačiću:
  //    - kartica statusa (ext_order_status s poljem forma = id): oblačić se
  //      glatko raširi u karticu
  //    - ista forma s napomenom (ext_order_form s istim id-jem, npr. kad
  //      narudžba nije pronađena): oblačić se vrati u formu, upisano ostaje
  //   Voiceflowova poruka s tim odgovorom ostaje prazna i ne prikazuje se.
  //   Bez odgovora (najdulje 25 s), ili ako je razgovor završen, forma se
  //   vrati s napomenom. Kad Voiceflow razgovor iscrta iznova (npr. nakon
  //   ponovnog učitavanja stranice), oblačić je odmah u konačnom stanju;
  //   ako je stranica učitana usred provjere, forma se vrati s napomenom
  //   da se podaci upišu ponovno (e-mail adresa se ne pamti).
  //   Kad nakon forme stigne nova forma ili kartica statusa, neposlana
  //   forma se sklopi u sivi redak: aktivna je samo zadnja.
  //
  //  OrderStatusExtension → trace "ext_order_status"
  //  (šalje ga Voiceflow funkcija "Provjera narudžbe")
  //   { id, broj, status, naziv, korak, objasnjenje, datum, stavke, napomena, forma }
  //   status       status iz webshopa: processing, on-hold, pending,
  //                completed, cancelled ili neki drugi
  //   naziv        status na hrvatskom ("U obradi")
  //   korak        traka napretka: 1 zaprimljena, 2 u obradi, 3 predana
  //                kuriru; 0 = bez trake (otkazana narudžba i ostali statusi)
  //   objasnjenje  što status znači; e-mail adrese u tekstu postanu
  //                poveznice (osim adresa no-reply)
  //   datum        datum narudžbe "2026-12-12" → "12. prosinca 2026."
  //   stavke       [{ naziv, kolicina }]; naziv kao u webshopu, "Prada ▻ Luna
  //                Rossa Carbon Eau de Parfum 50 ml" ima podebljanu marku
  //   napomena     ružičasti okvir na dnu kartice (npr. narudžba je u obradi
  //                dulje od 5 radnih dana); prazno = bez okvira
  //   forma        oznaka forme iz koje je stigla provjera: kartica se tada
  //                pokaže u oblačiću te forme; prazno = nova poruka
  //   Nazive i objašnjenja statusa piše funkcija u Voiceflowu, prema
  //   playbooku "Status narudžbe"; ovdje su samo zamjenski nazivi i ikone
  //   (STATUSI niže), za slučaj da trace stigne bez njih.
  //
  //  Modul ne zapisuje e-mail adrese u konzolu ni u spremište preglednika
  //  (pamti samo oznake poslanih formi i kad su poslane) i nema nikakav
  //  ključ.
  // ═════════════════════════════════════════════════════════════════════


  // ─────────────────────────────────────────────────────────────────────
  //  POSTAVKE — sve što ćeš možda htjeti mijenjati nalazi se ovdje
  // ─────────────────────────────────────────────────────────────────────
  const MX_POSTAVKE = {
    boje: {                     // uvijek u obliku #rrggbb
      tinta:     '#171717',     // naslovi, upisani tekst, gumb, ikone (kao na karticama artikala)
      tekst:     '#3d3d3d',     // objašnjenje statusa
      siva:      '#86868b',     // datum, količine, koraci koji tek dolaze
      sivaTamna: '#6e6e73',     // sitni savjet ispod gumba (malo tamniji, da se lakše čita)
      ploca:     '#f6f6f6',     // ploča sa statusom i pozadina polja (kao ploča sa slikom artikla)
      kartica:   '#ffffff',     // pozadina kartice
      crta:      '#ececec',     // tanke crte između artikala
      ruza:      '#f7ded2',     // ružičasta martimex.hr: okvir s napomenom
      tocka:     '#d6cfca',     // traka napretka: koraci koji tek dolaze
      poveznica: '#e2c3ba',     // podcrta poveznica, kao u Martinim porukama (jedan-ekran.js)
      greska:    '#b3261e'      // obrub i tekst greške u polju
    },

    // Fontovi iz mape fonts/ (isti kao kartice artikala)
    font: '"MX Nunito", "Nunito", "Avenir Next", Avenir, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    fontNaziva: '"MX Playfair", "Playfair Display", Georgia, "Times New Roman", serif',

    tekstovi: {
      naslov: 'Provjera narudžbe',
      oznakaBroja: 'Broj narudžbe',
      primjerBroja: 'npr. 58126',
      oznakaEmaila: 'E-mail adresa',
      primjerEmaila: 'ime.prezime@gmail.com',
      gumb: 'Provjeri status',
      savjet: 'Broj narudžbe piše u e-mailu potvrde koji ste dobili s adrese no-reply@shop.martimex.hr.',
      greskaBroja: 'Upišite broj narudžbe – samo brojke, npr. 58126.',
      greskaEmaila: 'Upišite cijelu e-mail adresu, npr. ime.prezime@gmail.com.',
      prijedlog: 'Jeste li mislili {email}?',
      provjerava: 'Provjeravam narudžbu…',          // za čitače zaslona, dok traje provjera
      // napomene na vrhu forme kad provjera iz forme ne uspije u chatu
      nemaSlanja: 'Formu trenutno ne mogu poslati. Upišite broj narudžbe i e-mail adresu u poruku.',
      nijeProvjereno: 'Status narudžbe trenutno ne mogu provjeriti. Pokušajte ponovno za nekoliko minuta ili nam pišite na webshop@martimex.hr.',
      zavrsen: 'Razgovor je završen. Pokrenite novi razgovor pa ponovno zatražite provjeru narudžbe.',
      nijeDovrseno: 'Provjera nije dovršena. Upišite podatke ponovno pa pritisnite „Provjeri status”.',

      oznakaKartice: 'Status narudžbe #{broj}',   // za čitače zaslona
      najava: 'Status narudžbe #{broj}: {naziv}.', // za čitače zaslona, kad se forma pretvori u karticu
      nadnaslov: 'Status narudžbe',
      narudzba: 'Narudžba #{broj}',
      naruceno: 'Naručeno {datum}',
      artikli: 'Naručeni artikli',
      komada: '{n} kom.',
      prikaziSve: 'Prikaži sve ({n})',
      napredak: 'Napredak narudžbe',
      koraci: ['Zaprimljena', 'U obradi', 'Predana kuriru'],
      zavrseno: 'završeno',                        // za čitače zaslona, uz završene korake
      predmetUpita: 'Narudžba #{broj}'             // predmet e-maila kad kupac klikne adresu u objašnjenju
    },

    // Provjera iz forme: forma Voiceflowu pošalje event (ne poruku) i čeka
    // odgovor (kartica statusa ili ista forma s napomenom)
    provjera: {
      dogadjaj: 'marti_provjera_narudzbe',  // event "Provjera narudžbe iz forme" u Voiceflowu (mijenjaj samo zajedno s njim)
      najkrace: 0.6,                        // s: redak s perlicama vidi se barem toliko (da ne bljesne)
      najdulje: 25                          // s: bez odgovora toliko dugo forma se vrati s napomenom
    },

    // Česte domene: kad je upisana domena vrlo slična nekoj od njih,
    // forma ponudi ispravak
    domene: ['gmail.com', 'hotmail.com', 'yahoo.com', 'outlook.com', 'icloud.com', 'live.com', 'net.hr', 't-com.hr'],
    // prave domene koje su slične nekoj iz popisa (za njih nema prijedloga)
    praveDomene: ['mail.com', 'email.com', 'ymail.com', 'gmx.com', 'gmail.co.uk'],
    // ove postoje samo s .com (gmail.hr je sigurno greška)
    samoCom: ['gmail', 'icloud'],

    // Artikli na kartici statusa: do 8 se vide svi; kod više njih vidi se 6
    // i gumb "Prikaži sve"
    artikala: { najvise: 8, prikazi: 6 }
  };


  // ─────────────────────────────────────────────────────────────────────
  //  MOTOR — ispod ove linije ne treba ništa mijenjati
  // ─────────────────────────────────────────────────────────────────────
  const MXN = (function () {
    'use strict';

    const P = MX_POSTAVKE;
    const B = P.boje;
    const T = P.tekstovi;
    // adresa mape u kojoj je ova skripta — odatle se učitavaju fontovi
    const BAZA = ((document.currentScript && document.currentScript.src) || 'https://notturno-labs.github.io/martimex-hr-chat/v2-1/provjera-narudzbe.js')
      .replace(/[?#].*$/, '').replace(/[^\/]*$/, '');
    const MIRNO = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    const BEZ_CISCENJA = function () {};
    const MJESECI = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];

    // ── IKONE ────────────────────────────────────────────────────────────
    // Crtež 24 × 24, tanka crta (1,33 px) zaobljenih krajeva, kao ikone
    // osobina na karticama artikala
    const IKONE = {
      paket: '<path d="M12 3.6L19.6 7.8V16.2L12 20.4L4.4 16.2V7.8Z"/><path d="M4.4 7.8L12 12L19.6 7.8"/><path d="M12 12V20.4"/><path d="M8.2 5.7L15.8 9.9"/>',
      sat: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12L15 14"/>',
      kamion: '<path d="M5 17H3.8A1 1 0 0 1 2.8 16V7.5A1 1 0 0 1 3.8 6.5H13A1 1 0 0 1 14 7.5V17"/><path d="M9 17H15"/><path d="M14 10H17.4L21.2 13.6V16A1 1 0 0 1 20.2 17H19"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
      otkazano: '<circle cx="12" cy="12" r="8.5"/><path d="M9.2 9.2L14.8 14.8M14.8 9.2L9.2 14.8"/>',
      info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.2V16.2"/><path d="M12 7.9V8"/>',
      kvacica: '<path d="M6.5 12.4L10.2 16L17.5 8.3"/>'
    };

    // Zamjenski nazivi, koraci i ikone statusa (pravi naziv i objašnjenje
    // šalje funkcija "Provjera narudžbe")
    const STATUSI = {
      'pending':    { naziv: 'Čeka se plaćanje', korak: 1, ikona: 'sat' },
      'on-hold':    { naziv: 'Na čekanju',       korak: 1, ikona: 'sat' },
      'processing': { naziv: 'U obradi',         korak: 2, ikona: 'paket' },
      'completed':  { naziv: 'Obrađeno',         korak: 3, ikona: 'kamion' },
      'cancelled':  { naziv: 'Otkazano',         korak: 0, ikona: 'otkazano' }
    };

    const CSS = `
      .mx-n {
        --mx-n-tinta: ${B.tinta};
        --mx-n-tekst: ${B.tekst};
        --mx-n-siva: ${B.siva};
        --mx-n-siva-tamna: ${B.sivaTamna};
        --mx-n-ploca: ${B.ploca};
        --mx-n-kartica: ${B.kartica};
        --mx-n-crta: ${B.crta};
        --mx-n-ruza: ${B.ruza};
        --mx-n-tocka: ${B.tocka};
        --mx-n-poveznica: ${B.poveznica};
        --mx-n-greska: ${B.greska};
        --mx-n-font: ${P.font};
        --mx-n-font-naziv: ${P.fontNaziva};
        --mx-n-glatko: cubic-bezier(.16, 1, .3, 1);
        --mx-n-zaobljenje: 16px;      /* kutovi kartice i gumba, kao kartice artikala */
        --mx-n-sjena: 0 1px 2px rgba(0, 0, 0, .05), 0 8px 24px rgba(0, 0, 0, .055);
        position: relative;
        display: flex;
        flex-direction: column;
        width: 100%;
        min-width: 0;
        padding: 6px 0 14px;          /* mjesto za sjenu kartice (donjih 14 px i u --mx-chat-ispod-oblacica niže) */
        color: var(--mx-n-tinta);
        font-family: var(--mx-n-font);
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
      .mx-n, .mx-n *, .mx-n *::before, .mx-n *::after { box-sizing: border-box; }
      /* avatar M uz formu i karticu statusa: ispod kartice je 14 px mjesta za
         sjenu (padding .mx-n), pa izgled chata (jedan-ekran.js) avatar digne
         za toliko i dno avatara je u liniji s dnom kartice */
      .vfrc-system-response:has(.mx-n) { --mx-chat-ispod-oblacica: 14px; }
      .mx-n [hidden] { display: none !important; }
      .mx-n-skriveno {
        position: absolute !important;
        width: 1px; height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* ── kartica: kao kartica artikla ── */
      .mx-n-kartica {
        position: relative;
        display: flex;
        flex-direction: column;
        width: 100%;
        max-width: 400px;
        min-width: 0;
        margin: 0;
        padding: 6px 6px 20px;
        border: 0;
        border-radius: var(--mx-n-zaobljenje);
        background: var(--mx-n-kartica);
        box-shadow: var(--mx-n-sjena);
        color: inherit;
      }
      /* tekst kartice: 24 px od ruba kartice */
      .mx-n-tijelo {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        min-width: 0;
        padding: 18.7px 18px 0;
      }
      .mx-n-ikona {
        display: block;
        flex: none;
        width: 24px;
        height: 24px;
        overflow: visible;
        fill: none;
        stroke: var(--mx-n-tinta);
        stroke-width: 1.33;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .mx-n-naslov,
      .mx-n-status {
        max-width: 100%;
        margin: 0;
        font-family: var(--mx-n-font-naziv);
        font-size: 22px;
        line-height: 28px;
        font-weight: 500;
        letter-spacing: 0;
        color: var(--mx-n-tinta);
        font-variant-numeric: lining-nums;
        text-wrap: balance;
        overflow-wrap: break-word;
      }
      .mx-n-poveznica {
        color: inherit;
        font-weight: 600;
        text-decoration: underline;
        text-decoration-color: var(--mx-n-poveznica);
        text-decoration-thickness: 1px;
        text-underline-offset: 3px;
        overflow-wrap: anywhere;
        transition: text-decoration-color .2s ease;
      }
      .mx-n-poveznica:hover { text-decoration-color: var(--mx-n-tinta); }
      .mx-n-poveznica:focus { outline: none; }
      .mx-n-poveznica:focus-visible { outline: 2px solid var(--mx-n-tinta); outline-offset: 2px; border-radius: 2px; }

      /* ── napomena (npr. narudžba nije pronađena): ružičasti okvir na vrhu
         kartice, na mjestu gdje kartica artikla ima ploču sa slikom ── */
      .mx-n-napomena {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 10px;
        background: var(--mx-n-ruza);
        color: var(--mx-n-tinta);
        font-size: 13px;
        line-height: 19px;
      }
      .mx-n-napomena .mx-n-ikona { width: 18px; height: 18px; margin-top: .5px; }
      .mx-n-napomena-tekst { min-width: 0; margin: 0; }
      .mx-n-napomena .mx-n-poveznica { text-decoration-color: currentColor; }
      .mx-n-tijelo > .mx-n-napomena { margin-top: 16px; }   /* na kartici statusa: ispod objašnjenja */

      /* ── forma ── */
      .mx-n-polja {
        display: flex;
        flex-direction: column;
        gap: 14px;
        margin-top: 16px;
      }
      .mx-n-polje { display: flex; flex-direction: column; min-width: 0; }
      .mx-n-oznaka {
        display: block;
        margin: 0 0 6px;
        font-size: 13px;
        line-height: 18px;
        font-weight: 600;
        color: var(--mx-n-tinta);
        cursor: pointer;
      }
      .mx-n-unos {
        display: block;
        width: 100%;
        height: 48px;
        margin: 0;
        padding: 0 14px;
        border: 0;
        border-radius: 10px;
        background: var(--mx-n-ploca);
        box-shadow: inset 0 0 0 1px transparent;
        color: var(--mx-n-tinta);
        font-family: var(--mx-n-font);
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
      .mx-n-unos::placeholder { color: #a1a1a6; opacity: 1; font-weight: 400; }
      .mx-n-unos:focus { background: var(--mx-n-kartica); box-shadow: inset 0 0 0 1.5px var(--mx-n-tinta); }
      .mx-n-unos[aria-invalid="true"] { box-shadow: inset 0 0 0 1.5px var(--mx-n-greska); }
      .mx-n-unos[aria-invalid="true"]:focus { background: var(--mx-n-kartica); }
      /* polje koje je preglednik sam popunio: bez njegove žute ili plave pozadine */
      .mx-n-unos:-webkit-autofill,
      .mx-n-unos:-webkit-autofill:hover {
        -webkit-text-fill-color: var(--mx-n-tinta);
        -webkit-box-shadow: inset 0 0 0 48px var(--mx-n-ploca);
        transition: background-color 9999s ease 0s;
      }
      .mx-n-unos:-webkit-autofill:focus {
        -webkit-box-shadow: inset 0 0 0 1.5px var(--mx-n-tinta), inset 0 0 0 48px var(--mx-n-kartica);
      }
      .mx-n-greska {
        margin: 6px 0 0;
        font-size: 12.5px;
        line-height: 17px;
        color: var(--mx-n-greska);
      }
      .mx-n-prijedlog {
        align-self: flex-start;
        max-width: 100%;
        margin: 6px 0 0;
        padding: 2px 0;
        border: 0;
        background: none;
        color: var(--mx-n-tekst);
        font-family: var(--mx-n-font);
        font-size: 13px;
        line-height: 18px;
        font-weight: 400;
        text-align: left;
        overflow-wrap: anywhere;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .mx-n-prijedlog b {
        font-weight: 700;
        color: var(--mx-n-tinta);
        text-decoration: underline;
        text-decoration-color: var(--mx-n-poveznica);
        text-decoration-thickness: 1.5px;
        text-underline-offset: 3px;
        transition: text-decoration-color .2s ease;
      }
      .mx-n-prijedlog:hover b { text-decoration-color: var(--mx-n-tinta); }
      .mx-n-prijedlog:focus { outline: none; }
      .mx-n-prijedlog:focus-visible { outline: 2px solid var(--mx-n-tinta); outline-offset: 2px; border-radius: 4px; }

      /* gumb: kao "Pogledaj proizvod" na kartici artikla */
      .mx-n-gumb {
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
        border-radius: var(--mx-n-zaobljenje);
        background-color: var(--mx-n-tinta);
        color: #ffffff;
        font-family: var(--mx-n-font);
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
      .mx-n-gumb:focus { outline: none; }
      .mx-n-gumb:focus-visible { outline: 2px solid var(--mx-n-tinta); outline-offset: 3px; }
      .mx-n-gumb:active { background-color: #000000; }
      @media (hover: hover) {
        .mx-n-gumb:hover { background-color: #2f2f2f; }
        .mx-n-gumb:active { background-color: #000000; }
      }
      .mx-n-savjet {
        margin: 12px 0 0;
        font-size: 12px;
        line-height: 17px;
        color: var(--mx-n-siva-tamna);
        overflow-wrap: anywhere;
      }

      /* ── sklopljena forma: redak "Provjera narudžbe" ──
         provjera: crni paket, naslov i tri perlice koje se valovito dižu i
         spuštaju; zastarjela (nije poslana, a stigla je novija): siva */
      .mx-n-redak {
        display: none;
        align-items: center;
        gap: 10px;
        width: 100%;
        max-width: 400px;
        min-height: 48px;
        padding: 12px 18px;
        border-radius: var(--mx-n-zaobljenje);
        background: var(--mx-n-kartica);
        box-shadow: var(--mx-n-sjena);
        font-size: 14px;
        line-height: 20px;
        outline: none;
      }
      .mx-n[data-mx-n-stanje="provjera"] > .mx-n-forma,
      .mx-n[data-mx-n-stanje="gotova"] > .mx-n-forma,
      .mx-n[data-mx-n-stanje="zastarjela"] > .mx-n-forma { display: none; }
      .mx-n[data-mx-n-stanje="provjera"] > .mx-n-redak,
      .mx-n[data-mx-n-stanje="zastarjela"] > .mx-n-redak { display: flex; }
      /* rezultat: kartica statusa u oblačiću forme */
      .mx-n > .mx-n-rezultat { display: none; }
      .mx-n[data-mx-n-stanje="gotova"] > .mx-n-rezultat { display: flex; }
      .mx-n-forma:focus, .mx-n-napomena:focus, .mx-n-rezultat:focus { outline: none; }
      .mx-n-redak > .mx-n-ikona { width: 22px; height: 22px; }
      .mx-n-redak-naslov { min-width: 0; font-weight: 600; color: var(--mx-n-tinta); }
      .mx-n[data-mx-n-stanje="zastarjela"] .mx-n-redak > .mx-n-ikona { stroke: var(--mx-n-siva); }
      .mx-n[data-mx-n-stanje="zastarjela"] .mx-n-redak-naslov { color: var(--mx-n-siva); font-weight: 400; }
      .mx-n-perlice {
        display: none;
        align-items: center;
        gap: 4px;
        height: 20px;
        margin-left: 1px;
      }
      .mx-n[data-mx-n-stanje="provjera"] .mx-n-perlice { display: inline-flex; }
      .mx-n-perla {
        display: block;
        flex: none;
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: var(--mx-n-tinta);
        box-shadow: 0 1px 1.5px rgba(0, 0, 0, .16);
        animation: mx-n-val 1.2s cubic-bezier(.45, 0, .55, 1) infinite both;
      }
      .mx-n-perla:nth-child(2) { animation-delay: .15s; }
      .mx-n-perla:nth-child(3) { animation-delay: .3s; }
      @keyframes mx-n-val {
        0%, 55%, 100% { transform: translateY(0); opacity: .45; }
        27% { transform: translateY(-4px); opacity: 1; }
      }
      @keyframes mx-n-treptaj {
        0%, 100% { opacity: .35; }
        50% { opacity: 1; }
      }
      /* oblačić mijenja oblik (forma, redak, kartica): bijeli oblačić je
         cijelo vrijeme tu i glatko mijenja visinu, a novi sadržaj u njemu
         blago izroni; što još ne stane, ne vidi se (sjena sa strane ostaje) */
      .mx-n-mijenja {
        transition: height .5s var(--mx-n-glatko);
        clip-path: inset(-40px -40px 14px -40px);
      }
      .mx-n-mijenja::before {
        content: '';
        position: absolute;
        z-index: -1;
        top: 6px;
        bottom: 14px;
        left: 0;
        width: 100%;
        max-width: 400px;
        border-radius: var(--mx-n-zaobljenje);
        background: var(--mx-n-kartica);
        box-shadow: var(--mx-n-sjena);
      }
      .mx-n-mijenja > .mx-n-forma,
      .mx-n-mijenja > .mx-n-redak,
      .mx-n-mijenja > .mx-n-rezultat { animation: mx-n-prozirnost .4s ease .06s backwards; }

      /* ── Voiceflowova poruka s odgovorom na provjeru iz forme: prazna je
         (odgovor je u oblačiću forme), pa se ne prikazuje; ni prije nego
         što je modul obradi ── */
      .vfrc-system-response:has(.vfrc-message--extension-OrderForm > span:empty),
      .vfrc-system-response:has(.vfrc-message--extension-OrderStatus > span:empty) { display: none !important; }
      .vfrc-system-response[data-mx-n-skriveno],
      .vfrc-system-response--container[data-mx-n-prazan] { display: none !important; }
      /* dok traje provjera iz forme, perlice u retku zamjenjuju Voiceflowov
         oblačić s točkicama */
      :host([data-mx-n-provjera]) .vfrc-typing-indicator--container { display: none !important; }

      /* ── kartica statusa ── */
      .mx-n-ploca {
        display: flex;
        flex-direction: column;
        gap: 18px;
        padding: 16px 16px 18px;
        border-radius: 10px;
        background: var(--mx-n-ploca);
      }
      .mx-n-glava {
        display: flex;
        align-items: center;
        gap: 14px;
        min-width: 0;
      }
      .mx-n-znak {
        display: grid;
        place-items: center;
        flex: none;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: var(--mx-n-kartica);
        box-shadow: 0 1px 2px rgba(0, 0, 0, .05);
      }
      .mx-n-glava-tekst { display: flex; flex-direction: column; min-width: 0; }
      .mx-n-nadnaslov {
        font-size: 12px;
        line-height: 16px;
        color: var(--mx-n-siva);
      }
      .mx-n-nadnaslov + .mx-n-status { margin-top: 1px; }

      /* traka napretka: tri koraka; završeni i trenutni su crni, trenutni
         ima i prsten, koraci koji tek dolaze su svijetli */
      .mx-n-napredak { position: relative; }
      .mx-n-staza {
        position: absolute;
        top: 4px;
        left: 5px;
        right: 5px;
        height: 2px;
        border-radius: 1px;
        background: var(--mx-n-tocka);
      }
      .mx-n-staza-puna {
        display: block;
        width: 0;
        height: 100%;
        border-radius: inherit;
        background: var(--mx-n-tinta);
      }
      .mx-n-koraci {
        position: relative;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .mx-n-korak {
        display: flex;
        flex-direction: column;
        align-items: center;
        min-width: 0;
        margin: 0;
        padding: 0;
        list-style: none;
        text-align: center;
      }
      .mx-n-korak:first-child { align-items: flex-start; text-align: left; }
      .mx-n-korak:last-child { align-items: flex-end; text-align: right; }
      .mx-n-tocka {
        display: block;
        flex: none;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: var(--mx-n-tocka);
      }
      .mx-n-gotov .mx-n-tocka,
      .mx-n-trenutni .mx-n-tocka { background: var(--mx-n-tinta); }
      .mx-n-trenutni .mx-n-tocka { box-shadow: 0 0 0 4px rgba(23, 23, 23, .12); }
      .mx-n-korak-tekst {
        display: block;
        max-width: 100%;
        margin-top: 7px;
        font-size: 11.5px;
        line-height: 15px;
        color: var(--mx-n-siva);
        overflow-wrap: break-word;
      }
      .mx-n-gotov .mx-n-korak-tekst { color: var(--mx-n-tekst); }
      .mx-n-trenutni .mx-n-korak-tekst { color: var(--mx-n-tinta); font-weight: 700; }

      .mx-n-broj {
        font-size: 15px;
        line-height: 20px;
        font-weight: 700;
        color: var(--mx-n-tinta);
        overflow-wrap: anywhere;
      }
      .mx-n-datum {
        margin-top: 2px;
        font-size: 13px;
        line-height: 18px;
        color: var(--mx-n-siva);
      }
      .mx-n-artikli { margin-top: 18px; }
      .mx-n-podnaslov {
        margin-bottom: 4px;
        font-size: 13px;
        line-height: 18px;
        font-weight: 700;
        color: var(--mx-n-tinta);
      }
      .mx-n-stavke {
        margin: 0;
        padding: 0;
        border-bottom: 1px solid var(--mx-n-crta);
        list-style: none;
      }
      .mx-n-stavka {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        margin: 0;
        padding: 9px 0;
        border-top: 1px solid var(--mx-n-crta);
        list-style: none;
        outline: none;
      }
      .mx-n-stavka-naziv {
        min-width: 0;
        font-size: 13.5px;
        line-height: 19px;
        color: var(--mx-n-tinta);
        overflow-wrap: anywhere;
      }
      .mx-n-stavka-marka { font-weight: 700; }
      .mx-n-kolicina {
        flex: none;
        font-size: 13px;
        line-height: 19px;
        color: var(--mx-n-siva);
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .mx-n-vise {
        align-self: flex-start;
        margin: 8px 0 0;
        padding: 4px 0;
        border: 0;
        background: none;
        color: var(--mx-n-tinta);
        font-family: var(--mx-n-font);
        font-size: 13px;
        line-height: 18px;
        font-weight: 600;
        text-decoration: underline;
        text-decoration-color: var(--mx-n-poveznica);
        text-decoration-thickness: 1.5px;
        text-underline-offset: 3px;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: text-decoration-color .2s ease;
      }
      .mx-n-vise:hover { text-decoration-color: var(--mx-n-tinta); }
      .mx-n-vise:focus { outline: none; }
      .mx-n-vise:focus-visible { outline: 2px solid var(--mx-n-tinta); outline-offset: 2px; border-radius: 4px; }
      .mx-n-objasnjenje {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        margin-top: 16px;
        font-size: 13px;
        line-height: 19px;
        color: var(--mx-n-tekst);
      }
      .mx-n-objasnjenje .mx-n-ikona { width: 18px; height: 18px; margin-top: .5px; }
      .mx-n-objasnjenje-tekst { min-width: 0; margin: 0; }

      /* ── pojava: kartica blago izroni (samo prvi put), kao kartice artikala ── */
      .mx-n-pojava .mx-n-kartica {
        animation: mx-n-pojava .8s var(--mx-n-glatko) backwards;
        animation-delay: 80ms;
      }
      @keyframes mx-n-pojava {
        from { opacity: 0; transform: translateY(14px); }
      }
      @keyframes mx-n-prozirnost {
        from { opacity: 0; }
      }

      @media (forced-colors: active) {
        .mx-n-kartica, .mx-n-redak, .mx-n-napomena { border: 1px solid CanvasText; }
        .mx-n-ikona { stroke: CanvasText; }
        .mx-n-unos { border: 1px solid CanvasText; }
        .mx-n-gumb { border: 1px solid ButtonText; }
        .mx-n-napredak, .mx-n-perlice { forced-color-adjust: none; }
        .mx-n-staza, .mx-n-tocka { background: GrayText; }
        .mx-n-staza-puna, .mx-n-gotov .mx-n-tocka, .mx-n-trenutni .mx-n-tocka { background: CanvasText; }
        .mx-n-korak-tekst { color: CanvasText; }
        .mx-n-perla { background: CanvasText; box-shadow: none; }
      }

      @media (prefers-reduced-motion: reduce) {
        .mx-n-pojava .mx-n-kartica { animation: mx-n-prozirnost .35s linear backwards; animation-delay: 0s; }
        .mx-n-unos, .mx-n-gumb, .mx-n-poveznica, .mx-n-prijedlog b, .mx-n-vise { transition: none; }
        .mx-n-mijenja { transition: none; clip-path: none; }
        .mx-n-mijenja > .mx-n-forma,
        .mx-n-mijenja > .mx-n-redak,
        .mx-n-mijenja > .mx-n-rezultat { animation: none; }
        /* perlice ne skaču, samo tiho trepere */
        .mx-n-perla { animation-name: mx-n-treptaj; animation-duration: 1.6s; animation-timing-function: ease-in-out; box-shadow: none; }
      }
    `;

    // Stil se ubacuje jednom: u shadow root widgeta (ili u <head> ako ga nema)
    function ubaciStil(element) {
      const korijen = element.getRootNode ? element.getRootNode() : document;
      const jeShadow = typeof ShadowRoot !== 'undefined' && korijen instanceof ShadowRoot;
      const cilj = jeShadow ? korijen : (korijen === document ? document.head : null);
      if (!cilj) {                                             // element još nije u DOM-u
        if (element.querySelector('style[data-mx-narudzba="1"]')) return;
        const s = document.createElement('style');
        s.setAttribute('data-mx-narudzba', '1');
        s.textContent = CSS;
        element.appendChild(s);
        return;
      }
      if (cilj.querySelector('style[data-mx-narudzba="1"]')) return;
      const stil = document.createElement('style');
      stil.setAttribute('data-mx-narudzba', '1');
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
      omot.innerHTML = '<svg class="' + (klasa || 'mx-n-ikona') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (IKONE[ime] || IKONE.info) + '</svg>';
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
        const a = el('a', 'mx-n-poveznica', adresa);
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
      const KLJUC = 'mx_narudzba_prikazano';
      const sad = Date.now();
      const lista = citaj(KLJUC);
      const zapis = lista.find(function (z) { return z && z.s === id; });
      if (zapis) return sad - zapis.t < 4000;
      lista.push({ s: id, t: sad });
      spremi(KLJUC, lista);
      return true;
    }
    function pokreniPojavu(korijen) {
      korijen.classList.add('mx-n-pojava');
      setTimeout(function () { korijen.classList.remove('mx-n-pojava'); }, 1000);
    }

    // Poslane forme: oznaka forme, vrijeme slanja i je li stigla kartica (g),
    // bez podataka kupca. Po tome se nakon ponovnog učitavanja stranice zna
    // da je forma poslana (stara verzija modula pamtila je samo oznake).
    const POSLANO = 'mx_narudzba_poslano';
    function poslane() {
      return citaj(POSLANO).map(function (z) {
        return typeof z === 'string' ? { id: z, t: 0, stara: 1 } : z;
      }).filter(function (z) { return z && typeof z.id === 'string'; });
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
        if (djeca[i].classList && djeca[i].classList.contains('mx-n') && djeca[i].getAttribute('data-mx-n-id') === id) return djeca[i];
      }
      return null;
    }
    function pripremi(element) {
      ubaciStil(element);
      element.style.width = '100%';
      Array.prototype.slice.call(element.children).forEach(function (n) {
        if (n.classList && n.classList.contains('mx-n')) element.removeChild(n);
      });
    }

    // ── REDOSLIJED ───────────────────────────────────────────────────────
    // Forme i kartice statusa redom kojim su se prvi put pojavile u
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
    // je kupac upisao, napomena, provjera u tijeku i kartica statusa. Ako
    // Voiceflow formu iscrta iznova, sve ostaje.
    const FORME = {};
    let brojac = 0;
    let slanja = 0;
    // traceovi odgovora koji su već prikazani u oblačiću forme
    const PRIMLJENO = new WeakSet();

    function novaForma(d, trace) {
      const f = {
        broj: d.broj ? cistiBroj(d.broj) : '',
        email: d.email ? cistiEmail(d.email) : '',
        napomena: d.napomena,
        stanje: 'aktivna',   // aktivna | provjera | gotova | stara (poslana u staroj verziji modula)
        uzivo: false,        // provjera je poslana s ove stranice i čeka se odgovor
        izvorni: trace,      // trace s kojim je forma stigla (ostali s istim id-jem su odgovori)
        kartica: null,       // podaci kartice statusa kad je provjera uspjela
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
      if (z && z.stara) f.stanje = 'stara';
      else if (z) {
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

    // aktivna | provjera | gotova | zastarjela
    function stanjeForme(id) {
      const f = FORME[id];
      if (f && (f.stanje === 'provjera' || f.stanje === 'gotova')) return f.stanje;
      if (f && f.stanje === 'stara') return 'zastarjela';
      return jeZadnji(id) ? 'aktivna' : 'zastarjela';
    }

    // Promjena oblika oblačića (forma, redak, kartica). Glatko: visina se
    // mijenja postupno, a novi sadržaj blago izroni. naPocetku(visina) se
    // pozove kad promjena počne (visina je konačna visina oblačića), a
    // nakon() kad je gotova.
    function postaviStanje(korijen, stanje, glatko, nakon, naPocetku) {
      const staro = korijen.getAttribute('data-mx-n-stanje');
      if (staro === stanje) { if (nakon) nakon(); return; }
      const animiraj = !!glatko && !MIRNO.matches && korijen.isConnected && korijen.getClientRects().length > 0;
      const prije = animiraj ? korijen.getBoundingClientRect().height : 0;
      if (korijen.mxKraj) korijen.mxKraj();                    // prekini prijašnju promjenu
      korijen.setAttribute('data-mx-n-stanje', stanje);
      if (stanje === 'provjera') korijen.setAttribute('aria-busy', 'true');
      else korijen.removeAttribute('aria-busy');
      if (!animiraj) { if (nakon) nakon(); return; }
      const poslije = korijen.getBoundingClientRect().height;
      if (Math.abs(prije - poslije) < 2) { if (nakon) nakon(); return; }
      korijen.style.height = prije + 'px';
      void korijen.offsetHeight;                               // preglednik zapamti početnu visinu
      korijen.classList.add('mx-n-mijenja');
      korijen.style.height = poslije + 'px';
      let gotovo = false;
      const sat = setTimeout(kraj, 700);
      function kraj() {
        if (gotovo) return;
        gotovo = true;
        clearTimeout(sat);
        korijen.removeEventListener('transitionend', naKraju);
        korijen.classList.remove('mx-n-mijenja');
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
    const PROVJERA = 'data-mx-n-provjera';    // atribut na #voiceflow-chat dok traje provjera iz forme
    function korijenChata(n) { return n && n.getRootNode ? n.getRootNode() : document; }
    // Razgovor je završen: Voiceflow tada ispod poruka pokaže crtu s
    // natpisom i više ništa ne šalje (ni event)
    function zavrsen(kor) { return !!(kor && kor.querySelector && kor.querySelector('.vfrc-chat--status')); }
    // Je li u chatu vidljiva Voiceflowova poruka koje pri slanju nije bilo
    function novaPoruka(kor, vidjeno) {
      if (!vidjeno || !kor || !kor.querySelectorAll) return false;
      return Array.prototype.some.call(kor.querySelectorAll('.vfrc-system-response'), function (r) {
        return !vidjeno.has(r) && !r.hasAttribute('data-mx-n-skriveno') && r.getClientRects().length > 0;
      });
    }

    // Voiceflowova poruka s odgovorom na provjeru iz forme ostaje prazna
    // (odgovor je u oblačiću forme), pa se ne prikazuje; ne prikazuje se ni
    // okvir Voiceflowova odgovora dok je u njemu samo ona
    const PRACENI = new WeakSet();
    function sakrijPoruku(element) {
      const poruka = element.closest ? element.closest('.vfrc-system-response') : null;
      if (!poruka) { element.hidden = true; return; }
      poruka.setAttribute('data-mx-n-skriveno', '');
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
        return c.hasAttribute('data-mx-n-skriveno') || c.classList.contains('vfrc-typing-indicator--container');
      });
      if (prazan) okvir.setAttribute('data-mx-n-prazan', '');
      else okvir.removeAttribute('data-mx-n-prazan');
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
        console.warn('[Martimex] Provjera narudžbe: odgovor na provjeru iz forme nije stigao');
        vratiFormu(id, zavrsen(kor) ? T.zavrsen : T.nijeProvjereno, true);
      }, P.provjera.najdulje * 1000));

      // podaci idu unutar payload.event: polja izvan njega Voiceflow ne prenosi
      const zahtjev = {
        type: 'event',
        payload: { event: { name: P.provjera.dogadjaj, broj: f.broj, email: f.email, forma: id, pokusaj: f.pokusaj } }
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
            if (!drugo) console.warn('[Martimex] Provjera narudžbe: u odgovoru na provjeru iz forme nema rezultata');
            vratiFormu(id, drugo ? '' : T.nijeProvjereno, true);
          }, 1500));
        }, function (g) {
          console.warn('[Martimex] Provjera narudžbe: provjera iz forme nije poslana', g && g.message);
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

    // Ista forma vraćena iz Voiceflowa (narudžba nije pronađena…): oblačić
    // se vrati u formu s njezinom napomenom i s podacima koji su poslani
    function vratiSNapomenom(id, d) {
      const f = FORME[id];
      if (!f || f.stanje === 'gotova') return;
      const uzivo = f.uzivo && f.stanje === 'provjera';
      f.vracena++;
      if (d.broj && ispravanBroj(cistiBroj(d.broj))) f.broj = cistiBroj(d.broj);
      if (d.email) f.email = cistiEmail(d.email);
      const z = nadjiZapis(id);
      if (z && z.ui) z.ui.upisi();
      naKraj(id);
      vratiFormu(id, d.napomena, uzivo);
    }

    // Provjera je uspjela: oblačić forme se raširi u karticu statusa
    function pokaziKarticu(id, d) {
      const f = FORME[id];
      if (!f) return;
      ocisti(f);
      const uzivo = f.uzivo && f.stanje === 'provjera';
      f.stanje = 'gotova';
      f.uzivo = false;
      f.slanje = 0;
      f.kartica = d;
      zapamtiPoslanu(id, true);
      const z = nadjiZapis(id);
      if (z && z.ui && z.korijen && z.korijen.isConnected) {
        const ui = z.ui;
        const fokus = ui.imaFokus();
        ui.kartica(d);
        promijeni(ui, uzivo);
        if (fokus) ui.fokus('kartica');
        if (uzivo) ui.najavi(d.broj ? zamijeni(T.najava, { broj: d.broj, naziv: d.naziv }) : d.naziv);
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

    // Broj narudžbe: samo brojke ("#58 126" → "58126", "Narudžba 58126" → "58126")
    function cistiBroj(v) {
      const s = String(v === null || v === undefined ? '' : v);
      let b = s.replace(/[#\s.]/g, '');
      if (!/^\d+$/.test(b)) {
        const grupe = s.match(/\d+(?:[\s.]\d+)*/g);
        if (grupe && grupe.length === 1) b = grupe[0].replace(/[\s.]/g, '');
      }
      return /^\d+$/.test(b) ? b.replace(/^0+(?=\d)/, '') : b;
    }
    function ispravanBroj(b) { return /^[1-9]\d{0,11}$/.test(b); }

    // E-mail: bez razmaka, bez "mailto:" i bez interpunkcije na kraju
    function cistiEmail(v) {
      return String(v === null || v === undefined ? '' : v)
        .replace(/\s+/g, '')
        .replace(/^mailto:/i, '')
        .replace(/^[<("']+/, '')
        .replace(/[>)"'.,;:!?]+$/, '');
    }
    function ispravanEmail(e) {
      if (!e || e.length > 254) return false;
      const m = /^([^\s@]+)@([^\s@]+)$/.exec(e);
      if (!m || m[1].length > 64) return false;
      const dijelovi = m[2].split('.');
      if (dijelovi.length < 2) return false;
      for (let i = 0; i < dijelovi.length; i++) {
        if (!/^[a-z0-9¡-￿](?:[a-z0-9¡-￿-]*[a-z0-9¡-￿])?$/i.test(dijelovi[i])) return false;
      }
      const vrh = dijelovi[dijelovi.length - 1];
      return /^[a-z¡-￿]{2,}$/i.test(vrh) || /^xn--[a-z0-9-]+$/i.test(vrh);
    }

    // Koliko se dvije riječi razlikuju (zamjena dvaju susjednih slova je 1)
    function razlika(a, b) {
      if (Math.abs(a.length - b.length) > 2) return 3;
      const d = [];
      for (let i = 0; i <= a.length; i++) d[i] = [i];
      for (let j = 0; j <= b.length; j++) d[0][j] = j;
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
          if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
      return d[a.length][b.length];
    }

    // Ispravak krivo utipkane domene: "ana@gmial.com" → "ana@gmail.com"
    const POZNATE = P.domene.map(function (d) {
      const i = d.lastIndexOf('.');
      return { domena: d, ime: d.slice(0, i), vrh: d.slice(i + 1) };
    });
    function prijedlogEmaila(email) {
      const at = email.lastIndexOf('@');
      if (at < 1 || at === email.length - 1) return '';
      const lokalni = email.slice(0, at);
      const domena = email.slice(at + 1).toLowerCase().replace(/[,;]/g, '.').replace(/\.{2,}/g, '.').replace(/^\.+|\.+$/g, '');
      if (!domena || P.praveDomene.indexOf(domena) !== -1) return '';
      let najbolja = null, najmanja = 9;
      function kandidat(p, r) { if (r < najmanja) { najbolja = p; najmanja = r; } }
      POZNATE.forEach(function (p) {
        if (domena === p.domena) { kandidat(p, 0); return; }
        const bezTocaka = domena.replace(/\./g, '');
        if (bezTocaka === p.ime.replace(/\./g, '') || bezTocaka === (p.ime + p.vrh).replace(/\./g, '')) { kandidat(p, 1); return; }
        const i = domena.lastIndexOf('.');
        if (i < 1) return;
        const ime = domena.slice(0, i), vrh = domena.slice(i + 1);
        if (ime === p.ime) {
          if (razlika(vrh, p.vrh) <= 1 || P.samoCom.indexOf(p.ime) !== -1) kandidat(p, 1);
          return;
        }
        if (vrh === p.vrh && p.ime.length >= 5) {
          const r = razlika(ime, p.ime);
          if (r <= (p.ime.length >= 7 ? 2 : 1)) kandidat(p, r);
          return;
        }
        if (p.domena.length >= 9 && razlika(domena, p.domena) <= 1) kandidat(p, 1);
      });
      if (!najbolja) return '';
      const prijedlog = lokalni + '@' + najbolja.domena;
      return prijedlog.toLowerCase() === email.toLowerCase() ? '' : prijedlog;
    }

    function podaciForme(trace) {
      const p = payload(trace);
      return {
        id: oznaka(p.id, 'f' + hash(JSON.stringify(p))),
        broj: tekst(p.broj !== undefined ? p.broj : p.orderId),
        email: tekst(p.email),
        napomena: tekst(p.napomena)
      };
    }

    function polje(uid, ime, natpis, svojstva) {
      const omot = el('div', 'mx-n-polje');
      const lab = el('label', 'mx-n-oznaka', natpis);
      lab.htmlFor = uid + '-' + ime;
      const unos = el('input', 'mx-n-unos');
      unos.id = uid + '-' + ime;
      unos.name = ime;
      Object.keys(svojstva).forEach(function (k) { unos.setAttribute(k, svojstva[k]); });
      const greska = el('p', 'mx-n-greska');
      greska.id = uid + '-' + ime + '-greska';
      greska.hidden = true;
      omot.appendChild(lab);
      omot.appendChild(unos);
      omot.appendChild(greska);
      return { omot: omot, unos: unos, greska: greska };
    }

    function izgradiFormu(d, zapis) {
      const uid = 'mx-n-' + (++brojac);
      const f = FORME[d.id];

      const korijen = el('div', 'mx-n');
      korijen.setAttribute('data-mx-n-id', d.id);
      korijen.setAttribute('data-mx-n-stanje', 'aktivna');

      const forma = el('form', 'mx-n-kartica mx-n-forma');
      forma.noValidate = true;
      forma.tabIndex = -1;
      forma.setAttribute('aria-labelledby', uid + '-naslov');

      // napomena (npr. narudžba nije pronađena): ružičasti okvir na vrhu
      const nap = el('div', 'mx-n-napomena');
      nap.setAttribute('role', 'alert');
      nap.tabIndex = -1;
      nap.hidden = true;
      nap.appendChild(ikona('info'));
      const napTekst = el('p', 'mx-n-napomena-tekst');
      nap.appendChild(napTekst);
      forma.appendChild(nap);

      const tijelo = el('div', 'mx-n-tijelo');
      const naslov = el('div', 'mx-n-naslov', T.naslov);
      naslov.id = uid + '-naslov';
      tijelo.appendChild(naslov);

      const polja = el('div', 'mx-n-polja');
      const pb = polje(uid, 'broj', T.oznakaBroja, {
        type: 'text', inputmode: 'numeric', autocomplete: 'off', enterkeyhint: 'next',
        autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: '32',
        placeholder: T.primjerBroja
      });
      const pe = polje(uid, 'email', T.oznakaEmaila, {
        type: 'email', inputmode: 'email', autocomplete: 'email', enterkeyhint: 'send',
        autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: '254',
        placeholder: T.primjerEmaila
      });
      const prijedlog = el('button', 'mx-n-prijedlog');
      prijedlog.type = 'button';
      prijedlog.id = uid + '-prijedlog';
      prijedlog.hidden = true;
      pe.omot.appendChild(prijedlog);
      polja.appendChild(pb.omot);
      polja.appendChild(pe.omot);
      tijelo.appendChild(polja);

      const gumb = el('button', 'mx-n-gumb', T.gumb);
      gumb.type = 'submit';
      tijelo.appendChild(gumb);

      const savjet = el('p', 'mx-n-savjet', T.savjet);
      savjet.id = uid + '-savjet';
      tijelo.appendChild(savjet);

      pb.unos.setAttribute('aria-describedby', pb.greska.id + ' ' + savjet.id);
      pe.unos.setAttribute('aria-describedby', pe.greska.id + ' ' + prijedlog.id);

      forma.appendChild(tijelo);
      korijen.appendChild(forma);

      // sklopljena forma: redak "Provjera narudžbe" (dok traje provjera s
      // perlicama; zastarjela forma je siva)
      const redak = el('div', 'mx-n-redak');
      redak.tabIndex = -1;
      redak.appendChild(ikona('paket'));
      redak.appendChild(el('span', 'mx-n-redak-naslov', T.naslov));
      const perlice = el('span', 'mx-n-perlice');
      perlice.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 3; i++) perlice.appendChild(el('span', 'mx-n-perla'));
      redak.appendChild(perlice);
      const redakStanje = el('span', 'mx-n-skriveno');       // za čitače zaslona
      redak.appendChild(redakStanje);
      korijen.appendChild(redak);

      // kartica statusa kad provjera uspije (gradi se tek tada)
      let rezultat = null;

      // najave za čitače zaslona
      const najava = el('div', 'mx-n-skriveno');
      najava.setAttribute('aria-live', 'polite');
      korijen.appendChild(najava);

      // ── greške i prijedlog ──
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
      // adresa: predložena adresa; izvor: upisana adresa za koju vrijedi
      function pokaziPrijedlog(adresa, izvor) {
        prijedlog.textContent = '';
        if (!adresa) {
          prijedlog.hidden = true;
          prijedlog.removeAttribute('data-adresa');
          return;
        }
        const dijelovi = T.prijedlog.split('{email}');
        prijedlog.appendChild(document.createTextNode(dijelovi[0] || ''));
        prijedlog.appendChild(el('b', '', adresa));
        prijedlog.appendChild(document.createTextNode(dijelovi.slice(1).join('{email}')));
        prijedlog.setAttribute('data-adresa', adresa);
        prijedlog.setAttribute('data-izvor', izvor);
        prijedlog.hidden = false;
      }
      function vidljiviPrijedlog() {
        return prijedlog.hidden ? '' : (prijedlog.getAttribute('data-adresa') || '');
      }
      function provjeriBroj(strogo) {
        const b = cistiBroj(pb.unos.value);
        if (ispravanBroj(b)) {
          if (pb.unos.value !== b) pb.unos.value = b;
          f.broj = b;
          skloniGresku(pb);
          return true;
        }
        if (strogo || pb.unos.value.trim()) pokaziGresku(pb, T.greskaBroja);
        return false;
      }
      function provjeriEmail(strogo) {
        const e = cistiEmail(pe.unos.value);
        const dobar = ispravanEmail(e);
        if (pe.unos.value !== e && (dobar || strogo)) pe.unos.value = e;
        f.email = pe.unos.value;
        pokaziPrijedlog(prijedlogEmaila(e), e);
        if (dobar) { skloniGresku(pe); return true; }
        if (strogo || e) pokaziGresku(pe, T.greskaEmaila);
        return false;
      }

      // Polje se provjerava kad ga kupac napusti, osim kad je napustio jer
      // pritišće gumb: tada provjerava slanje (inače bi greška ili prijedlog
      // koji se tek pojave pomaknuli gumb ispod miša i klik se ne bi dogodio)
      let gumbPritisnut = 0;
      gumb.addEventListener('pointerdown', function () { gumbPritisnut = Date.now(); });
      function zbogGumba() { return Date.now() - gumbPritisnut < 800; }

      pb.unos.addEventListener('input', function () {
        f.broj = pb.unos.value;
        if (!pb.greska.hidden && ispravanBroj(cistiBroj(pb.unos.value))) skloniGresku(pb);
      });
      pb.unos.addEventListener('blur', function () {
        if (zbogGumba() || stanjeForme(d.id) !== 'aktivna' || !pb.unos.value.trim()) return;
        provjeriBroj(false);
      });
      // Enter u polju za broj: ako e-mail još nije upisan, prijeđi na njega
      pb.unos.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || e.isComposing) return;
        if (!pe.unos.value.trim() && ispravanBroj(cistiBroj(pb.unos.value))) {
          e.preventDefault();
          provjeriBroj(false);
          pe.unos.focus();
        }
      });
      pe.unos.addEventListener('input', function () {
        f.email = pe.unos.value;
        // prijedlog vrijedi samo za adresu za koju je izračunat
        if (!prijedlog.hidden && cistiEmail(pe.unos.value) !== prijedlog.getAttribute('data-izvor')) prijedlog.hidden = true;
        if (!pe.greska.hidden && ispravanEmail(cistiEmail(pe.unos.value))) skloniGresku(pe);
      });
      pe.unos.addEventListener('blur', function () {
        if (zbogGumba() || stanjeForme(d.id) !== 'aktivna' || !pe.unos.value.trim()) return;
        provjeriEmail(false);
      });
      prijedlog.addEventListener('click', function () {
        const adresa = prijedlog.getAttribute('data-adresa');
        if (!adresa) return;
        pe.unos.value = adresa;
        f.email = adresa;
        pokaziPrijedlog('');
        skloniGresku(pe);
        gumb.focus({ preventScroll: true });
      });

      // ── slanje ──
      forma.addEventListener('submit', function (e) {
        e.preventDefault();
        if (stanjeForme(d.id) !== 'aktivna') return;
        const vidioPrijedlog = vidljiviPrijedlog();
        const brojDobar = provjeriBroj(true);
        const emailDobar = provjeriEmail(true);
        if (!brojDobar) { pb.unos.focus(); return; }
        if (!emailDobar) { pe.unos.focus(); return; }
        // prijedlog ispravka koji kupac još nije vidio: ovaj put ga samo
        // pokaži; ako ga je vidio i ipak šalje, šalje se upisana adresa
        const prijedlogSad = vidljiviPrijedlog();
        if (prijedlogSad && prijedlogSad !== vidioPrijedlog) {
          prijedlog.focus({ preventScroll: true });
          return;
        }
        posalji(d.id);
      });

      // ── promjene izvana (provjera i odgovor na nju) ──
      function napomena(t) {
        napTekst.textContent = '';
        if (t) dodajTekst(napTekst, t, ispravanBroj(f.broj) ? zamijeni(T.predmetUpita, { broj: f.broj }) : '');
        nap.hidden = !t;
      }
      function upisi() {
        pb.unos.value = f.broj;
        pe.unos.value = f.email;
        skloniGresku(pb);
        skloniGresku(pe);
        const upisan = cistiEmail(f.email);
        pokaziPrijedlog(upisan ? prijedlogEmaila(upisan) : '', upisan);
      }
      function kartica(p) {
        if (rezultat) rezultat.remove();
        rezultat = izgradiKarticu(p);
        rezultat.classList.add('mx-n-rezultat');
        rezultat.tabIndex = -1;
        korijen.insertBefore(rezultat, najava);
        korijen.setAttribute('role', 'group');
        korijen.setAttribute('aria-label', p.broj ? zamijeni(T.oznakaKartice, { broj: p.broj }) : T.nadnaslov);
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
      if (f.kartica) kartica(f.kartica);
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
      // ista forma vraćena iz Voiceflowa (narudžba nije pronađena…):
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

    // ── KARTICA STATUSA ──────────────────────────────────────────────────
    function oblikujDatum(v) {
      const s = tekst(v);
      const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/.exec(s);
      if (!m) return s;
      const mj = +m[2];
      if (mj < 1 || mj > 12 || +m[3] < 1 || +m[3] > 31) return s;
      return (+m[3]) + '. ' + MJESECI[mj - 1] + ' ' + m[1] + '.';
    }

    function podaciStatusa(trace) {
      const p = payload(trace);
      const kod = tekst(p.status).toLowerCase().replace(/^wc-/, '');
      const poznat = STATUSI[kod] || null;
      const naziv = tekst(p.naziv) || (poznat && poznat.naziv) || tekst(p.status);
      if (!naziv) return null;
      let korak = parseInt(p.korak, 10);
      if (isNaN(korak)) korak = poznat ? poznat.korak : 0;
      korak = Math.max(0, Math.min(3, korak));
      const broj = cistiBroj(tekst(p.broj !== undefined ? p.broj : p.id_narudzbe));
      const stavke = (Array.isArray(p.stavke) ? p.stavke : []).map(function (s) {
        if (!s || typeof s !== 'object') return null;
        const n = tekst(s.naziv !== undefined ? s.naziv : s.name);
        if (!n) return null;
        const k = parseFloat(String(s.kolicina !== undefined ? s.kolicina : s.quantity).replace(',', '.'));
        return { naziv: n, kolicina: isFinite(k) && k > 0 ? k : null };
      }).filter(Boolean);
      return {
        id: oznaka(p.id, 's' + hash(JSON.stringify(p))),
        broj: broj,
        naziv: naziv,
        ikona: IKONE[tekst(p.ikona)] ? tekst(p.ikona) : (poznat ? poznat.ikona : 'info'),
        korak: korak,
        objasnjenje: tekst(p.objasnjenje),
        datum: p.datum ? oblikujDatum(p.datum) : '',
        stavke: stavke,
        napomena: tekst(p.napomena),
        forma: oznaka(p.forma, '')
      };
    }

    // Naziv artikla kao na karticama artikala: "Prada ▻ Luna Rossa Carbon
    // Eau de Parfum 50 ml" → podebljana marka "Prada" i ostatak naziva.
    // Broj i jedinica ("50 ml", "2 x 30 ml") ostaju u istom retku.
    const RAZDJELNIK = /\s*[▻►▸▹▶›»|]\s*/;
    function neprelomivo(s) {
      return s
        .replace(/(\d)\s*[x×]\s*(?=\d)/gi, '$1\u00a0x\u00a0')
        .replace(/(\d)\s+(ml|g|gr|kg|l|oz|kom)\b/gi, '$1\u00a0$2');
    }
    function nazivStavke(naziv) {
      const omot = el('span', 'mx-n-stavka-naziv');
      const dijelovi = naziv.split(RAZDJELNIK);
      const marka = dijelovi.length > 1 ? dijelovi[0].trim() : '';
      const ostatak = dijelovi.slice(1).join(' ').trim();
      if (marka && ostatak) {
        omot.appendChild(el('span', 'mx-n-stavka-marka', marka));
        omot.appendChild(document.createTextNode(' ' + neprelomivo(ostatak)));
      } else {
        omot.textContent = neprelomivo(naziv);
      }
      return omot;
    }

    function izgradiNapredak(korak) {
      const omot = el('div', 'mx-n-napredak');
      const staza = el('div', 'mx-n-staza');
      staza.setAttribute('aria-hidden', 'true');
      const puna = el('span', 'mx-n-staza-puna');
      puna.style.width = ((korak - 1) * 50) + '%';
      staza.appendChild(puna);
      omot.appendChild(staza);
      const ol = el('ol', 'mx-n-koraci');
      ol.setAttribute('aria-label', T.napredak);
      T.koraci.forEach(function (natpis, i) {
        const n = i + 1;
        const li = el('li', 'mx-n-korak' + (n < korak ? ' mx-n-gotov' : n === korak ? ' mx-n-trenutni' : ''));
        if (n === korak) li.setAttribute('aria-current', 'step');
        li.appendChild(el('span', 'mx-n-tocka'));
        const t = el('span', 'mx-n-korak-tekst', natpis);
        if (n < korak) t.appendChild(el('span', 'mx-n-skriveno', ' – ' + T.zavrseno));
        li.appendChild(t);
        ol.appendChild(li);
      });
      omot.appendChild(ol);
      return omot;
    }

    // Kartica statusa (bijela kartica): samostalna poruka ili rezultat u
    // oblačiću forme
    function izgradiKarticu(d) {
      const kartica = el('div', 'mx-n-kartica');

      // ploča: ikona, status i traka napretka
      const ploca = el('div', 'mx-n-ploca');
      const glava = el('div', 'mx-n-glava');
      const znak = el('span', 'mx-n-znak');
      znak.appendChild(ikona(d.ikona));
      glava.appendChild(znak);
      const gt = el('div', 'mx-n-glava-tekst');
      gt.appendChild(el('div', 'mx-n-nadnaslov', T.nadnaslov));
      gt.appendChild(el('div', 'mx-n-status', d.naziv));
      glava.appendChild(gt);
      ploca.appendChild(glava);
      if (d.korak > 0) ploca.appendChild(izgradiNapredak(d.korak));
      kartica.appendChild(ploca);

      // podaci narudžbe
      const tijelo = el('div', 'mx-n-tijelo');
      if (d.broj) tijelo.appendChild(el('div', 'mx-n-broj', zamijeni(T.narudzba, { broj: d.broj })));
      if (d.datum) tijelo.appendChild(el('div', 'mx-n-datum', zamijeni(T.naruceno, { datum: d.datum })));

      if (d.stavke.length) {
        const artikli = el('div', 'mx-n-artikli');
        const pid = 'mx-n-' + (++brojac) + '-artikli';
        const podnaslov = el('div', 'mx-n-podnaslov', T.artikli);
        podnaslov.id = pid;
        artikli.appendChild(podnaslov);
        const ul = el('ul', 'mx-n-stavke');
        ul.setAttribute('aria-labelledby', pid);
        const skrati = d.stavke.length > P.artikala.najvise;
        d.stavke.forEach(function (s, i) {
          const li = el('li', 'mx-n-stavka');
          li.appendChild(nazivStavke(s.naziv));
          if (s.kolicina !== null) {
            const k = String(Math.round(s.kolicina * 100) / 100).replace('.', ',');
            li.appendChild(el('span', 'mx-n-kolicina', zamijeni(T.komada, { n: k })));
          }
          if (skrati && i >= P.artikala.prikazi) li.hidden = true;
          ul.appendChild(li);
        });
        artikli.appendChild(ul);
        if (skrati) {
          const vise = el('button', 'mx-n-vise', zamijeni(T.prikaziSve, { n: d.stavke.length }));
          vise.type = 'button';
          vise.addEventListener('click', function () {
            const skrivene = Array.prototype.slice.call(ul.querySelectorAll('.mx-n-stavka[hidden]'));
            skrivene.forEach(function (li) { li.hidden = false; });
            vise.remove();
            if (skrivene[0]) { skrivene[0].tabIndex = -1; skrivene[0].focus({ preventScroll: true }); }
          });
          artikli.appendChild(vise);
        }
        tijelo.appendChild(artikli);
      }

      const predmet = d.broj ? zamijeni(T.predmetUpita, { broj: d.broj }) : '';
      if (d.objasnjenje) {
        const ob = el('div', 'mx-n-objasnjenje');
        ob.appendChild(ikona('info'));
        const t = el('p', 'mx-n-objasnjenje-tekst');
        dodajTekst(t, d.objasnjenje, predmet);
        ob.appendChild(t);
        tijelo.appendChild(ob);
      }

      // napomena (npr. narudžba je u obradi dulje od 5 radnih dana)
      if (d.napomena) {
        const nap = el('div', 'mx-n-napomena');
        nap.appendChild(ikona('info'));
        const t = el('p', 'mx-n-napomena-tekst');
        dodajTekst(t, d.napomena, predmet);
        nap.appendChild(t);
        tijelo.appendChild(nap);
      }

      kartica.appendChild(tijelo);
      return kartica;
    }

    function izgradiStatus(d) {
      const korijen = el('div', 'mx-n');
      korijen.setAttribute('data-mx-n-id', d.id);
      korijen.setAttribute('role', 'group');
      korijen.setAttribute('aria-label', d.broj ? zamijeni(T.oznakaKartice, { broj: d.broj }) : T.nadnaslov);
      korijen.appendChild(izgradiKarticu(d));
      return korijen;
    }

    function status(trace, element) {
      const d = podaciStatusa(trace);
      if (!d) { console.warn('[Martimex] Provjera narudžbe: kartica statusa bez statusa'); return; }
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
  const OrderFormExtension = {
    name: 'OrderForm',
    type: 'response',
    match: ({ trace }) => trace.type === 'ext_order_form',
    render: ({ trace, element }) => MXN.forma(trace, element),
  };

  const OrderStatusExtension = {
    name: 'OrderStatus',
    type: 'response',
    match: ({ trace }) => trace.type === 'ext_order_status',
    render: ({ trace, element }) => MXN.status(trace, element),
  };


  // ═════════════════════════════════════════════════════════════════════
  //  REGISTRACIJA — widget na stranici čita ekstenzije iz ovog niza
  // ═════════════════════════════════════════════════════════════════════
  window.MartimexExtensions = window.MartimexExtensions || [];
  window.MartimexExtensions.push(OrderFormExtension, OrderStatusExtension);

})();
