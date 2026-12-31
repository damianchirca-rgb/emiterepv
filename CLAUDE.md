# Mentenanță PWA (emiterepv-web) — Context Proiect

> Citit automat de Claude Code la fiecare sesiune în acest folder.
> „Aplicația Android" a ecosistemului Emitere PV: un PWA instalat pe telefon,
> clientul mobil/de teren. NU există proiect Android nativ (Kotlin/APK).

## Ce este aplicația

PWA „Mentenanță" — management primării (UAT-uri) pentru Daily Business
Technology SRL. Servită de pe **GitHub Pages** sub calea `/emiterepv/`
(repo public `damianchirca-rgb/emiterepv`, branch `main`). Pe telefon se
instalează din browser („Add to Home Screen") și rulează standalone.

Consumă exclusiv **backend-ul Google Apps Script** „EmiterePV — API v4"
prin constanta `API_URL` din `index.html` (acțiuni: `uats`, `poza`,
`drive_index`, `transcriere`, `sumar_audio`, `corespondenta`, `email_body`,
`email_atasament`, `contracte_fisiere` etc.).

## Structura repo-ului (mic, dar monolit)

- `index.html` — TOATĂ aplicația (~5300 linii): CSS + HTML + un singur
  `<script>` cu tot JS-ul. Constante cheie: `APP_VERSION`, `CHANGELOG`,
  `API_URL`, `TAB_ORDER`. Caută cu grep înainte de a edita, citește țintit.
- `sw.js` — service worker: network-first cu fallback pe cache; cache-uiește
  doar fișierele aplicației (request-urile externe, inclusiv API-ul, trec
  neinterceptate). `CACHE_NAME = 'mentenanta-vX.Y'`.
- `manifest.json` — manifest PWA (`start_url`/`scope` = `/emiterepv/`,
  temă `#4f46e5`, iconițe SVG `icon.svg` + `icon-maskable.svg`).
- `tests/check.js` — teste statice (Node, fără dependențe).
- `.github/workflows/test.yml` — CI: rulează `node tests/check.js` la fiecare
  push pe `main`.

## Reguli la modificări

1. **Versionare obligatorie la orice schimbare funcțională:**
   - incrementează `const APP_VERSION = 'vX.Y'` în `index.html`;
   - adaugă intrarea corespunzătoare în `CHANGELOG` (testele verifică formatul
     `version: 'vX.Y'` și că APP_VERSION apare în CHANGELOG);
   - incrementează `CACHE_NAME` în `sw.js` la aceeași versiune — altfel
     telefoanele rămân pe versiunea veche din cache. Utilizatorul primește
     banner de update (`#update-banner` + mesajul `skipWaiting`).
2. **Rulează testele local înainte de commit:**

   ```powershell
   node tests\check.js
   ```

   Verifică echilibrul acoladelor/parantezelor/backtick-urilor în JS-ul din
   `index.html`, funcții critice definite o singură dată, prezența
   constantelor și a elementelor de UI (`#drawer`, `#tab-audio`,
   `#tab-corespondenta`, `#stats-view`, `#setari-view`, `#update-banner`),
   și consistența versionării.
3. **Nu redenumi/șterge funcțiile critice** fără a actualiza lista
   `criticalFns` din `tests/check.js` (`openUat`, `switchTab`, `renderList`,
   `syncData`, `toggleTheme` etc.).
4. **Deploy = push pe `main`.** GitHub Pages servește direct repo-ul; nu
   există build step. CI-ul pică push-ul dacă testele eșuează, dar Pages tot
   publică — deci testele se rulează LOCAL înainte.
5. Fără date personale sau chei în acest repo — e PUBLIC. API_URL-ul Apps
   Script e deja public prin natura deploy-ului, dar nimic altceva.

## Testare locală în browser

Servește folderul static sub calea `/emiterepv/` (SW și manifestul au căi
absolute sub acest scope), de ex.:

```powershell
npx serve . --listen 8080
```

apoi deschide `http://localhost:8080/index.html` — pentru testat UI-ul e
suficient (SW-ul poate să nu se înregistreze în afara scope-ului `/emiterepv/`;
pentru fluxul complet de update testează pe GitHub Pages).

## Ecosistemul Emitere PV — celelalte componente

1. **Aplicația desktop** — `C:\Users\damia\Emitere PV\pv_app_fixed\
   pv_app_fixed` (Flask + React local; CLAUDE.md propriu, repo privat
   `emiterepv-desktop`). Fluxul complet de emitere PV.
2. **Backend Apps Script** — clonă `clasp` la
   `C:\Users\damia\Emitere PV\emiterepv-appscript\` (CLAUDE.md propriu).
   Modificările de API se fac ACOLO: local → `clasp push` → test → redeploy
   pe deployment-ul EXISTENT. Dacă PWA-ul are nevoie de un endpoint nou,
   se lucrează în ambele repo-uri.
3. **PWA-ul acesta** — clientul mobil.

## De știut

- **Firme**: f1 = Daily Business S.R.L. (DLY), f2 = Daily Business
  Technology SRL (DLYT).
- Datele afișate (UAT-uri, contracte, audio, corespondență) vin din Google
  Drive/Sheets prin Apps Script; PWA-ul nu are stocare proprie în afară de
  `localStorage` (cache versiune, preferințe) și cache-ul SW.
- **Note, data următorului contact, nota de calendar** (v12.3): sursa e
  tabelul din aplicația de pe calculator (ajunge prin `note_telefon.json`,
  citit de Apps Script la fiecare cerere). Ce se salvează de aici
  (`doSaveNote` / `doSaveContact` → `apiPost`, POST `text/plain`) se vede cu
  „⏳" (`_noteInAsteptare`) până îl preia aplicația de pe calculator în tabel.
  „Programări" e desenată de `renderContacte` (nu de vechea `renderContacts`).
  Textul din note intră în pagină doar prin `escHtml`.
- **Lista de primării** (v12.4): `syncData` o cere cu
  `fetchJsonCuReincercare` — limită de 30 s (`UATS_LIMITA_MS`) și o
  reîncercare. Cam o cerere din 20 către Apps Script rămâne agățată 75–120 s
  la Google, oricare ar fi ea (măsurat 03.12.2026). Limita nu se coboară sub
  ~25 s: când serverul își reface lista (la 6 ore, după sincronizarea de
  noapte) răspunsul vine în 12–22 s; altfel în 2–3 s. Celelalte cereri au
  `fetchWT` (20 s, 3 încercări) sau nicio limită. Testele rulează funcția pe
  bune, cu un `fetch` de probă (secțiunea 7 din `tests/check.js`).
- **Contracte prelungite** (v12.5): aplicația de pe calculator poate trece
  din timp actul adițional / contractul pentru perioada următoare, în câmpul
  `urmator` al contractului în vigoare (îi ia locul singur la termen).
  Contractele ajung aici întregi (`u._contracte`), deci și `urmator`.
  `contractPrelungitPana(c)` întoarce încetarea contractului următor sau `''`.
  Un contract prelungit nu se numără la „Contracte expiră (<30 zile)” (apare
  dedesubt, la prelungite), `getContractExpiry` ia încetarea celui următor,
  iar fișa primăriei arată „· prelungit” și rândul „Urmează”. Unul deja
  expirat rămâne „expirat”, chiar dacă are urmaș. Textul din `urmator` intră
  în pagină doar prin `escHtml`. Teste: secțiunea 8 din `tests/check.js`.
- **Cheia de acces** (v12.6): serverul răspunde doar cererilor care aduc cheia
  de acces. Cheia NU stă în acest depozit (e public) și nu se scrie nicăieri în
  el: se pune o singură dată pe telefon — din linkul `…/emiterepv/#cheie=…`
  (`preiaCheieDinLink`, la pornire și la `hashchange`; partea de după `#` nu
  pleacă spre niciun server și e scoasă din adresă) sau scrisă în fereastra
  `#cheie-overlay` — și rămâne în `localStorage['cheie_acces']`.
  **Orice cerere GET către server începe cu `apiQ()`** (pune `k=…` în adresă),
  niciodată direct cu `API_URL`; POST-ul din `apiPost` duce cheia în corp.
  Un răspuns cu `cod` care începe cu „cheie" (`eRefuzCheie`) deschide fereastra
  (`cereCheieAcces`): la sincronizare, la verificarea de la pornire și la
  salvare. Setări → Info arată dacă cheia e pusă și are „Schimbă". Fără cheie
  pe telefon cererile pleacă la fel ca înainte de v12.6. Teste: secțiunea 9 din
  `tests/check.js` (testul „Nicio cerere… pe lângă apiQ()" pică dacă cineva
  adaugă o cerere construită direct din `API_URL`).
- **Facturile, după regulile aplicației de pe calculator** (v12.7). Până
  atunci telefonul socotea „încasată” doar starea `achitata` (calculatorul
  scrie `incasata`), nu știa de facturile extra și de facturarea în luna
  următoare, iar „Total mentenanță” aduna toate contractele. Acum regulile stau
  într-un singur bloc din `index.html`, între `// ─── FACTURI ȘI MENTENANȚĂ:
  ACELEAȘI REGULI CA PE CALCULATOR` și `// ─── FILTERING`, și sunt OGLINDA
  celor din `emiterepv-desktop` — se schimbă împreună:
  - `stareFactura`, `sumeFactura`, `prinCeIncasata` = cele din `App.jsx`
    (testul le compară pe aceleași cazuri când aplicația de pe calculator e
    lângă acest folder);
  - `facturaLunii` = `_get_factura_luna` (luna unei facturi e cheia din
    `istorice`, nu data ei); `numaraFacturiLuna` + `contractePentruNumarare` +
    `contractActivInLuna` = numărătoarea din Dashboard (activele + copiile din
    arhivă care au facturi);
  - `regulaLunii*`, `primaLunaRegula`, `stareLunaRegula` =
    `facturare_decalata.py`. Regula vine cu lista de primării
    (`facturare_luna_urmatoare`) și e ținută minte în
    `localStorage['regula_lunii_cache']`; un răspuns fără ea (`null` = necitită,
    absentă = server vechi) NU o șterge pe cea știută;
  - `totalMentenantaLuna` = totalul din Prognoză: doar primăriile active, luna
    pe un singur contract (`detinatoriLuna`: cel cu factura lunii, altfel cel
    cu cele mai multe zile — `stapanLuna`), contractul următor din ziua
    preluării (`contractVirtual`), valoarea lipsă luată din arhivă;
  - `facturiHtmlUat` desenează fișa primăriei → Facturi (lunile, facturile
    extra din `u._facturiExtra`, ce a rămas de încasat). `_facturiExtra ===
    null` = serverul nu le-a putut citi acum (se spune, nu se ascunde).
  - **Semnul de la Mail** (`deschidereHtml`, din `it.deschidere`): „deschis
    (probabil) pe …”, „doar cerere automată (probabil)”, „nicio deschidere
    văzută” — niciodată „citit” / „necitit” (nu se poate ști; testul o cere).
  - Ce NU are telefonul: încasările fără factură alocate pe facturi (restul
    unei facturi poate ieși mai mare decât pe calculator), ordinul de plată și
    extrasul zilei, plafonul, notificările.
  - „📄 Factură” / „🏦 Extras” caută fișierul după NUME în indexul de pe Drive
    (`deschideFisier`); deschiderea după id se numește `deschideFisierDupaId`
    (până la v12.6 cele două funcții aveau același nume, iar a doua o acoperea
    pe prima). Dacă numele nu e în index, butonul spune că nu l-a găsit —
    indexul îl face serverul (vezi CLAUDE.md din `emiterepv-appscript`).
  - Tot ce vine din date intră în pagină prin `escHtml`; numele de fișier, prin
    `data-f`. `tests/check.js` numără TOATE acoladele din script, și pe cele
    din expresii regulate (de aceea `\x28` în `sumeFactura`).
  - Teste: secțiunea 10 din `tests/check.js` (blocul e rulat pe bune, pe date
    fictive).
- **Lista și fila Utile, ca pe calculator** (v12.8). Blocul dintre
  `// ─── LISTA DE PRIMĂRII: ACEEAȘI ORDINE CA PE CALCULATOR` și
  `// ─── RENDER LIST` din `index.html`:
  - **Ordinea listei**: până la v12.7 lista era așezată după cea mai devreme
    încetare și lua mereu data contractului următor (`getContractExpiry`) — o
    primărie cu contractul expirat, dar cu urmașul trecut, cădea la mijlocul
    listei, deși pe calculator e prima. Acum `cardPrelungitPana` și
    `cardCheieOrdine` sunt OGLINDA celor din `App.jsx` (`emiterepv-desktop`),
    cuvânt cu cuvânt — se schimbă împreună: cea mai târzie încetare dintre
    contracte, altfel data din tabel; cardul „prelungit → …” (cel mult 60 de
    zile până la capăt, neexpirat, toate contractele din ziua aceea cu urmaș)
    coboară la data urmașului; fără nicio dată, la coadă; la aceeași dată rămâne
    ordinea din tabel. O primărie inactivă nu are contracte de card
    (`contracteDeCard`), ca pe calculator. Cardul arată data după care e așezat
    (`dataDeCard`) și „prelungit → …”. `filteredUats` așază cu
    `ordoneazaCaPeCalculator`; `getContractExpiry` a rămas doar la listele din
    Statistici.
  - **Fila Utile**: serverul pune pe fiecare primărie `u._utile` = `{note,
    note_total, colaboratori}` (scris de aplicația de pe calculator, vezi
    CLAUDE.md din `emiterepv-appscript`). `utileColaboratoriHtml` desenează
    cardul colaboratorului, sus în filă (ce are de făcut acolo, orele din
    ultimele 12 luni, ultimele cereri), iar `utileNoteHtml` secțiunea „Note din
    convorbiri și emailuri”, după notițe. Sunt DOAR de citit: „Caută acum”,
    scoaterea unei note și „Arată tot” rămân pe calculator. `_utile === null`
    = serverul nu le-a putut citi acum (se spune); câmp absent = nu se arată
    nimic. Starea venită cu lista (`utile`: când a fost scris fișierul, dacă
    scrierea automată e pornită) e ținută minte în
    `localStorage['utile_stare_cache']`; un răspuns fără ea nu o șterge.
    `utOre` / `utLuna` / `utLei` / `utProcent` / `utZi` scriu cifrele ca pe
    calculator. Tot textul intră în pagină prin `escHtml`.
  - Teste: secțiunea 11 din `tests/check.js` (blocul e rulat pe bune, pe date
    fictive; compară cu `App.jsx` când aplicația de pe calculator e lângă acest
    folder).
- Commit-uri mici, push la fiecare sesiune după commit-uri (push-ul E
  deploy-ul).

## De făcut

- ~~Publicarea v12.7 (push pe `main`)~~ (făcută pe 30.12.2026)
  - după server (`emiterepv-appscript`, versiunea 124): fără el, facturile
    extra și regula lunii lipsesc din răspuns
- ~~Publicarea v12.8 (push pe `main`)~~ (făcută pe 31.12.2026)
  - după server (`emiterepv-appscript`, versiunea 125) — fără el lista e deja
    în ordinea de pe calculator, dar fila Utile rămâne fără cardul
    colaboratorului și fără notele automate
- De văzut pe telefon v12.8: lista în ordinea de pe calculator și fila Utile (cardul colaboratorului, notele automate)
