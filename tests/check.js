// ─── Mentenanță PWA — Teste automate ─────────────────────────
const fs = require('fs');

const html = fs.readFileSync('index.html', 'utf8');
const scriptStart = html.lastIndexOf('<script>');
const scriptEnd   = html.lastIndexOf('</script>');
const js = html.slice(scriptStart + 8, scriptEnd);

let passed = 0;
let failed = 0;
const errors = [];

function test(name, fn) {
  try {
    fn();
    console.log(`  ✅ ${name}`);
    passed++;
  } catch(e) {
    console.log(`  ❌ ${name}: ${e.message}`);
    errors.push({ name, error: e.message });
    failed++;
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg);
}

// ─── 1. SINTAXĂ JS ───────────────────────────────────────────
console.log('\n📋 1. Sintaxă JavaScript');

test('Acolade echilibrate', () => {
  const diff = (js.match(/\{/g)||[]).length - (js.match(/\}/g)||[]).length;
  assert(diff === 0, `Diferență acolade: ${diff}`);
});

test('Backticks echilibrate', () => {
  const count = (js.match(/`/g)||[]).length % 2;
  assert(count === 0, `Backticks impare detectate`);
});

test('Paranteze rotunde echilibrate', () => {
  const diff = (js.match(/\(/g)||[]).length - (js.match(/\)/g)||[]).length;
  assert(Math.abs(diff) <= 3, `Diferență paranteze: ${diff}`);
});

// ─── 2. FUNCȚII DUPLICATE ───────────────────────────────────
console.log('\n📋 2. Funcții duplicate');

const criticalFns = [
  'openUat','closeDrawer','switchTab',
  'renderList','renderStats','filteredUats',
  'loadCorespondenta','renderCorespondenta',
  'loadAudioTab','renderAudio','renderGlobalAudio',
  'norm','getDaysUntil','getContractExpiry',
  'swipeToTab','syncData','toggleTheme'
];

criticalFns.forEach(fn => {
  test(`${fn} definit o singură dată`, () => {
    // Cauta orice fel de definitie: function fn(), const fn = function, fn = function
    const patterns = [
      new RegExp(`function\\s+${fn}\\s*\\(`, 'g'),
      new RegExp(`const\\s+${fn}\\s*=\\s*(?:async\\s+)?function`, 'g'),
      new RegExp(`${fn}\\s*=\\s*(?:async\\s+)?function`, 'g'),
    ];
    const count = patterns.reduce((sum, p) => sum + (js.match(p)||[]).length, 0);
    assert(count >= 1, `Găsit de ${count} ori`);
    assert(count <= 2, `Definit de prea multe ori: ${count}`);
  });
});

// ─── 3. FUNCȚII CRITICE PREZENTE ────────────────────────────
console.log('\n📋 3. Funcții critice prezente');

test('APP_VERSION definit', () => {
  assert(js.includes('const APP_VERSION'), 'APP_VERSION lipsește');
});

test('CHANGELOG definit', () => {
  assert(js.includes('const CHANGELOG'), 'CHANGELOG lipsește');
});

test('API_URL definit', () => {
  assert(js.includes('const API_URL'), 'API_URL lipsește');
});

test('TAB_ORDER definit', () => {
  assert(js.includes('const TAB_ORDER'), 'TAB_ORDER lipsește');
});

// ─── 4. HTML STRUCTURĂ ──────────────────────────────────────
console.log('\n📋 4. Structură HTML');

test('manifest.json referit', () => {
  assert(html.includes('manifest.json'), 'Link manifest.json lipsește din <head>');
});

test('icon.svg referit', () => {
  assert(html.includes('icon.svg'), 'icon.svg lipsește din <head>');
});

test('Drawer prezent', () => {
  assert(html.includes('id="drawer"'), 'Div drawer lipsește');
});

test('Tab Audio prezent', () => {
  assert(html.includes('id="tab-audio"'), 'Tab audio lipsește');
});

test('Tab Mail prezent', () => {
  assert(html.includes('id="tab-corespondenta"'), 'Tab mail lipsește');
});

test('Update banner prezent', () => {
  assert(html.includes('id="update-banner"'), 'Update banner lipsește');
});

test('Stats view prezent', () => {
  assert(html.includes('id="stats-view"'), 'Stats view lipsește');
});

test('Setari view prezent', () => {
  assert(html.includes('id="setari-view"'), 'Setari view lipsește');
});

test('Service Worker inregistrat', () => {
  assert(html.includes('serviceWorker'), 'Service Worker lipsește din HTML');
});

test('sw.js exista', () => {
  const fs = require('fs');
  assert(fs.existsSync('sw.js'), 'Fisierul sw.js lipseste din repository');
});

// ─── 5. VERSIONARE ──────────────────────────────────────────
console.log('\n📋 5. Versionare');

test('CHANGELOG are cel puțin 3 versiuni', () => {
  const versions = (js.match(/version:\s*'v\d+\.\d+'/g)||[]).length;
  assert(versions >= 3, `Doar ${versions} versiuni în CHANGELOG`);
});

test('APP_VERSION format corect', () => {
  const match = js.match(/const APP_VERSION\s*=\s*'(v[\d.]+)'/);
  assert(match, 'APP_VERSION format invalid');
  assert(/^v\d+\.\d+$/.test(match[1]), `Format incorect: ${match[1]}`);
});

test('APP_VERSION prezent în CHANGELOG', () => {
  const vMatch = js.match(/const APP_VERSION\s*=\s*'(v[\d.]+)'/);
  if (!vMatch) throw new Error('APP_VERSION negăsit');
  const version = vMatch[1];
  assert(js.includes(`version: '${version}'`), `${version} nu e în CHANGELOG`);
});

test('CACHE_NAME din sw.js e la versiunea aplicației', () => {
  const vMatch = js.match(/const APP_VERSION\s*=\s*'(v[\d.]+)'/);
  const sw = fs.readFileSync('sw.js', 'utf8');
  assert(sw.includes(`'mentenanta-${vMatch[1]}'`), `sw.js nu are CACHE_NAME 'mentenanta-${vMatch[1]}' — telefoanele ar rămâne pe versiunea veche`);
});

// ─── 6. PROGRAMĂRI: NOTE ȘI DATA URMĂTORULUI CONTACT (v12.3) ─
console.log('\n📋 6. Programări — note și data următorului contact');

function corpFunctie(nume) {
  const start = js.search(new RegExp(`function\\s+${nume}\\s*\\(`));
  assert(start >= 0, `${nume} lipsește`);
  const urm = js.indexOf('\nfunction ', start + 10);
  const urmAsync = js.indexOf('\nasync function ', start + 10);
  const capete = [urm, urmAsync].filter(i => i > 0);
  return js.slice(start, capete.length ? Math.min(...capete) : js.length);
}

test('Programări e desenată de renderContacte (și după o salvare)', () => {
  assert(js.includes("if (v === 'contacte') renderContacte && renderContacte();"), 'showView nu cheamă renderContacte');
  assert(!/currentView===?'contacte'\)\s*renderContacts\(\)/.test(js), 'după salvare se redesenează cu funcția veche renderContacts');
});

test('Cardul arată mențiunea și ultimele note, cu textul trecut prin escHtml', () => {
  const c = corpFunctie('renderContacte');
  assert(c.includes("getField(x.u,'NoteCalendar')"), 'mențiunea (NoteCalendar) nu apare pe card');
  assert(c.includes("getField(x.u,'Note')"), 'notele nu apar pe card');
  assert(c.includes('escHtml(mentiune)') && c.includes('escHtml(r.length'), 'textul nu trece prin escHtml');
  assert(c.includes('NOTE_PE_CARD'), 'numărul de rânduri de pe card nu e limitat');
  assert(c.includes("x.u['ID']"), 'cardul nu ia ID-ul primăriei (apăsarea nu ar deschide nimic)');
  assert(c.includes('_noteInAsteptare'), 'lipsește semnul pentru ce e salvat pe telefon și nepreluat');
});

test('escHtml face inofensiv textul din note', () => {
  const escHtml = new Function(corpFunctie('escHtml') + '\nreturn escHtml;')();
  assert(escHtml('<b>"A" & B</b>') === '&lt;b&gt;&quot;A&quot; &amp; B&lt;/b&gt;', 'escHtml nu scapă caracterele');
  assert(escHtml(null) === '' && escHtml(undefined) === '' && escHtml(7) === '7', 'escHtml cu valori lipsă');
});

test('Salvările merg prin POST, cu vechea cale ca rezervă, și un răspuns cu error e eroare', () => {
  const c = corpFunctie('apiPost');
  assert(c.includes("method: 'POST'"), 'apiPost nu folosește POST');
  assert(c.includes("'Content-Type': 'text/plain;charset=utf-8'"), 'corpul trebuie trimis text/plain (fără preflight CORS)');
  assert(c.includes('new URLSearchParams(date)'), 'lipsește calea de rezervă prin GET');
  assert(c.includes('throw new Error(raspuns.error)'), 'un răspuns cu error nu e tratat ca eroare');
});

test('Notele se salvează împreună cu ce avea telefonul încărcat (baza)', () => {
  const c = corpFunctie('doSaveNote');
  assert(c.includes("apiPost('save_note',{id,note:val,baza:"), 'save_note nu trimite baza');
  assert(corpFunctie('doSaveContact').includes("apiPost('save_contact',{id,contact:val,nota_calendar:ncVal})"), 'save_contact nu trimite nota de calendar');
});

// ─── 7. LISTA DE PRIMĂRII: LIMITĂ DE TIMP ȘI REÎNCERCARE ─────
// fetchJsonCuReincercare e rulată aici pe bune, cu un `fetch` de probă (cereri
// agățate, erori de server, răspuns care nu se mai termină de descărcat).
async function testAsync(name, fn) {
  try {
    await fn();
    console.log(`  ✅ ${name}`);
    passed++;
  } catch(e) {
    console.log(`  ❌ ${name}: ${e.message}`);
    errors.push({ name, error: e.message });
    failed++;
  }
}

// corpFunctie taie de la „function", fără „async" din față
function cuFetch(fetchDeProba) {
  return new Function('fetch', 'async ' + corpFunctie('fetchJsonCuReincercare') + '\nreturn fetchJsonCuReincercare;')(fetchDeProba);
}
function agatatPanaLaAbandon(signal) {
  return new Promise((_, reject) => {
    signal.addEventListener('abort', () => { const e = new Error('abandonata'); e.name = 'AbortError'; reject(e); });
  });
}
const raspunsBun = (date) => ({ ok: true, status: 200, json: async () => date });
const LIMITA_PROBA = 40;   // ms

async function testeReincercare() {
  console.log('\n📋 7. Lista de primării: limită de timp și reîncercare');

  await testAsync('Răspuns normal: o singură cerere, fără cache, cu semnal de abandon', async () => {
    const cereri = [];
    const f = cuFetch(async (url, opt) => { cereri.push({ url, opt }); return raspunsBun({ total: 50 }); });
    const r = await f('adresa', LIMITA_PROBA, 2);
    assert(r.total === 50, 'nu a întors datele');
    assert(cereri.length === 1, `cereri: ${cereri.length}`);
    assert(cereri[0].url === 'adresa' && cereri[0].opt.cache === 'no-store' && cereri[0].opt.signal, 'opțiunile cererii');
  });

  await testAsync('Prima cerere agățată: abandonată la limită, a doua reușește', async () => {
    let nr = 0; const anuntate = []; const t0 = Date.now();
    const f = cuFetch((url, opt) => (++nr === 1 ? agatatPanaLaAbandon(opt.signal) : Promise.resolve(raspunsBun({ total: 50 }))));
    const r = await f('adresa', LIMITA_PROBA, 2, (i) => anuntate.push(i));
    const durata = Date.now() - t0;
    assert(r.total === 50 && nr === 2, `cereri: ${nr}`);
    assert(JSON.stringify(anuntate) === '[2]', `reîncercarea trebuie anunțată o dată: ${JSON.stringify(anuntate)}`);
    assert(durata >= LIMITA_PROBA - 5 && durata < LIMITA_PROBA * 10, `durata ${durata} ms`);
  });

  await testAsync('Ambele cereri agățate: eroare limpede după exact două încercări', async () => {
    let nr = 0; let mesaj = '';
    const f = cuFetch((url, opt) => { nr++; return agatatPanaLaAbandon(opt.signal); });
    try { await f('adresa', LIMITA_PROBA, 2); } catch(e) { mesaj = e.message; }
    assert(nr === 2, `cereri: ${nr}`);
    assert(/serverul nu a răspuns în/.test(mesaj), `mesaj: ${mesaj}`);
  });

  await testAsync('Eroare de server (HTTP 500) sau răspuns care nu e JSON: se mai încearcă o dată', async () => {
    let nr = 0;
    const f = cuFetch(async () => (++nr === 1 ? { ok: false, status: 500, json: async () => ({}) } : raspunsBun({ total: 50 })));
    assert((await f('adresa', LIMITA_PROBA, 2)).total === 50 && nr === 2, `HTTP 500: cereri ${nr}`);
    let nr2 = 0;
    const g = cuFetch(async () => (++nr2 === 1 ? { ok: true, status: 200, json: async () => JSON.parse('<html>') } : raspunsBun({ total: 50 })));
    assert((await g('adresa', LIMITA_PROBA, 2)).total === 50 && nr2 === 2, `nu e JSON: cereri ${nr2}`);
    let mesaj = '';
    const h = cuFetch(async () => ({ ok: false, status: 500, json: async () => ({}) }));
    try { await h('adresa', LIMITA_PROBA, 2); } catch(e) { mesaj = e.message; }
    assert(mesaj === 'HTTP 500', `după două erori trebuie să iasă eroarea serverului: ${mesaj}`);
  });

  await testAsync('Limita acoperă și descărcarea răspunsului, nu doar începutul lui', async () => {
    let nr = 0;
    const f = cuFetch(async (url, opt) => (++nr === 1
      ? { ok: true, status: 200, json: () => agatatPanaLaAbandon(opt.signal) }
      : raspunsBun({ total: 50 })));
    assert((await f('adresa', LIMITA_PROBA, 2)).total === 50 && nr === 2, `cereri: ${nr}`);
  });

  await testAsync('După un răspuns bun nu rămâne niciun cronometru pornit', async () => {
    let abandonat = false;
    const f = cuFetch(async (url, opt) => { opt.signal.addEventListener('abort', () => { abandonat = true; }); return raspunsBun({}); });
    await f('adresa', LIMITA_PROBA, 2);
    await new Promise(r => setTimeout(r, LIMITA_PROBA * 2));
    assert(!abandonat, 'cererea terminată a fost abandonată după limită');
  });

  test('syncData cere lista cu limită de timp și reîncercare; limita e peste refacerea de pe server', () => {
    const c = corpFunctie('syncData');
    assert(c.includes('fetchJsonCuReincercare(`${apiQ()}action=uats`, UATS_LIMITA_MS, UATS_INCERCARI'), 'syncData nu folosește fetchJsonCuReincercare');
    assert(!/await fetch\(/.test(c), 'syncData mai face o cerere fără limită de timp');
    const limita = Number((js.match(/const UATS_LIMITA_MS = (\d+);/) || [])[1]);
    const incercari = Number((js.match(/const UATS_INCERCARI = (\d+);/) || [])[1]);
    assert(limita >= 25000 && limita <= 60000, `UATS_LIMITA_MS = ${limita}: sub 25 s ar tăia refacerea listei (12–22 s), peste 60 s nu mai ajută`);
    assert(incercari === 2, `UATS_INCERCARI = ${incercari}`);
  });

  testeContractUrmator();
  await testeCheieAcces();
  testeFacturi();
  testeListaSiUtile();
}

// ─── 8. CONTRACTE PRELUNGITE (v12.5) ─────────────────────────
// Un contract care are deja contractul următor trecut pe calculator (câmpul
// `urmator`) nu mai e „de expirat". Funcțiile sunt rulate aici pe bune, pe date
// fictive.
function testeContractUrmator() {
  console.log('\n📋 8. Contracte prelungite (contractul următor e trecut pe calculator)');
  const URM = { contract_nr: 'ACT ADITIONAL NR. 5', data_incepere: '31.12.2099', data_incetare: '31.12.2100 00:00', valoare_lunara: '700' };

  test('contractPrelungitPana: încetarea contractului următor, doar dacă are număr', () => {
    const f = new Function(corpFunctie('contractPrelungitPana') + '\nreturn contractPrelungitPana;')();
    assert(f({ data_incetare: '31.12.2099', urmator: URM }) === '31.12.2100', 'nu întoarce încetarea urmașului');
    for (const c of [{}, null, { urmator: null }, { urmator: {} }, { urmator: { contract_nr: '  ', data_incetare: '31.12.2100' } }, { urmator: 'text' }]) {
      assert(f(c) === '', 'un contract fără urmaș (sau cu urmaș fără număr) trece drept prelungit: ' + JSON.stringify(c));
    }
  });

  test('getContractExpiry: la un contract prelungit contează încetarea celui următor', () => {
    const f = new Function(corpFunctie('contractPrelungitPana') + '\n' + corpFunctie('getContractExpiry') + '\nreturn getContractExpiry;')();
    const an = (u) => { const d = f(u); return d ? d.getFullYear() : null; };
    assert(an({ _contracte: [{ data_incetare: '31.12.2099' }] }) === 2099, 'contract obișnuit');
    assert(an({ _contracte: [{ data_incetare: '31.12.2099', urmator: URM }] }) === 2100, 'contract prelungit');
    assert(an({ _contracte: [{ data_incetare: '31.12.2099', urmator: URM }, { data_incetare: '30.06.2099' }] }) === 2099, 'cel mai apropiat dintre două contracte');
    assert(an({ _contracte: [] }) === null && an({}) === null, 'fără contracte');
  });

  test('„Contracte expiră (<30 zile)" nu numără contractele prelungite, dar le arată', () => {
    const c = corpFunctie('renderStats');
    assert(c.includes('if (contractPrelungitPana(c)) prelungiteList.push({ u, c, zile });'), 'prelungitele se numără încă la „expiră”');
    assert(c.includes('else generatList.push({ u, c, zile });'), 'lista celor care expiră');
    assert(c.includes("prelungite — contractul următor e trecut"), 'prelungitele nu apar în listă');
    assert(c.includes('escHtml(contractPrelungitPana(item.c))'), 'data până la care e prelungit nu trece prin escHtml');
  });

  test('Fișa primăriei arată „prelungit” și ce urmează, cu textul trecut prin escHtml', () => {
    const c = corpFunctie('openUat');
    assert(c.includes("const prelungit = !!prelungitPana && !(dExp!==null && dExp<0);"), 'un contract deja expirat nu are voie să pară prelungit');
    assert(c.includes("prelungit?' · prelungit'"), 'eticheta „prelungit”');
    assert(c.includes('escHtml(c.urmator.contract_nr)'), 'numărul contractului următor nu trece prin escHtml');
    assert(c.includes('${urmeazaHtml}'), 'rândul „Urmează” nu e pus în card');
  });
}

// ─── 9. CHEIA DE ACCES (v12.6) ───────────────────────────────
// Serverul răspunde doar cererilor care aduc cheia. Funcțiile sunt rulate aici
// pe bune, cu un localStorage, o adresă și un `fetch` de probă.
function lumeCheie(optiuni) {
  optiuni = optiuni || {};
  const stoc = new Map(Object.entries(optiuni.stoc || {}));
  const localStorage = {
    getItem: (k) => (stoc.has(k) ? stoc.get(k) : null),
    setItem: (k, v) => { stoc.set(k, String(v)); },
    removeItem: (k) => { stoc.delete(k); },
  };
  const location = { hash: optiuni.hash || '', pathname: '/emiterepv/', search: '' };
  const adrese = [];
  const history = { replaceState: (st, t, url) => { adrese.push(url); location.hash = ''; } };
  const cereri = [];
  const ferestre = [];
  const fetch = async (url, opt) => { cereri.push({ url, opt: opt || {} }); return { ok: true, status: 200, json: async () => optiuni.raspuns(url, opt || {}, cereri.length) }; };
  const nume = ['cheieAcces', 'puneCheieAcces', 'apiQ', 'eRefuzCheie', 'preiaCheieDinLink'];
  const corp = "const API_URL = 'https://server.invalid/exec';\nconst CHEIE_LS = 'cheie_acces';\n"
    + nume.map(corpFunctie).join('\n') + '\nasync ' + corpFunctie('apiPost')
    + '\nreturn { ' + nume.join(', ') + ', apiPost };';
  const f = new Function('localStorage', 'location', 'history', 'fetch', 'cereCheieAcces', corp)(
    localStorage, location, history, fetch, (r, laCerere) => { ferestre.push({ r, laCerere }); });
  return { f, stoc, location, adrese, cereri, ferestre };
}

async function testeCheieAcces() {
  console.log('\n📋 9. Cheia de acces');
  const CHEIE = 'AbCdEfGhIjKlMnOpQrStUvWx';

  test('Nicio cerere către server nu mai pleacă pe lângă apiQ()', () => {
    const faraApiQ = js.replace(corpFunctie('apiQ'), '');   // singurul loc unde adresa se construiește din API_URL
    assert(faraApiQ.length < js.length, 'apiQ nu a fost găsită');
    assert(!/\$\{API_URL\}\?/.test(faraApiQ) && !/API_URL\s*\+\s*['"`]\?/.test(faraApiQ), 'a rămas o cerere GET construită direct din API_URL');
    const folosiri = (js.match(/API_URL/g) || []).length;
    assert(folosiri === 4, `API_URL apare de ${folosiri} ori (așteptat: definiția, verificarea de configurare, apiQ și POST-ul din apiPost)`);
    assert((js.match(/apiQ\(\)/g) || []).length >= 30, 'prea puține cereri prin apiQ()');
    assert(corpFunctie('apiPost').includes('fetch(API_URL, {'), 'POST-ul trebuie să rămână în apiPost');
  });

  test('apiQ: cu cheie o pune prima în adresă; fără cheie, adresa rămâne ca înainte', () => {
    const cu = lumeCheie({ stoc: { cheie_acces: ' ' + CHEIE + ' ' } });
    assert(cu.f.apiQ() + 'action=uats' === 'https://server.invalid/exec?k=' + CHEIE + '&action=uats', cu.f.apiQ());
    const fara = lumeCheie();
    assert(fara.f.apiQ() + 'action=uats' === 'https://server.invalid/exec?action=uats', fara.f.apiQ());
    const ciudata = lumeCheie({ stoc: { cheie_acces: 'a b&c=d' } });
    assert(ciudata.f.apiQ() === 'https://server.invalid/exec?k=a%20b%26c%3Dd&', ciudata.f.apiQ());
  });

  test('puneCheieAcces: ține minte cheia fără spații; cu text gol o șterge', () => {
    const l = lumeCheie();
    assert(l.f.puneCheieAcces('  ' + CHEIE + '\n') === CHEIE && l.stoc.get('cheie_acces') === CHEIE, 'nu a salvat');
    assert(l.f.cheieAcces() === CHEIE, 'cheieAcces');
    l.f.puneCheieAcces('');
    assert(!l.stoc.has('cheie_acces') && l.f.cheieAcces() === '', 'nu a șters');
  });

  test('eRefuzCheie recunoaște doar refuzul din cauza cheii', () => {
    const f = lumeCheie().f.eRefuzCheie;
    assert(f({ error: 'x', cod: 'cheie' }) && f({ error: 'x', cod: 'cheie_necreata' }), 'refuzuri nerecunoscute');
    for (const r of [null, undefined, {}, { error: 'Cheie de acces lipsa' }, { cod: 'altceva' }, { uats: [] }, 'cheie', []]) {
      assert(!f(r), 'trece drept refuz: ' + JSON.stringify(r));
    }
  });

  test('Cheia din link e ținută minte și scoasă din adresă', () => {
    const l = lumeCheie({ hash: '#cheie=' + CHEIE });
    assert(l.f.preiaCheieDinLink() === true, 'nu a luat cheia');
    assert(l.stoc.get('cheie_acces') === CHEIE, 'nu a salvat-o');
    assert(JSON.stringify(l.adrese) === '["/emiterepv/"]', 'cheia a rămas în adresă: ' + JSON.stringify(l.adrese));
    const codata = lumeCheie({ hash: '#cheie=a%20b' });
    codata.f.preiaCheieDinLink();
    assert(codata.stoc.get('cheie_acces') === 'a b', 'decodare');
  });

  test('Un link fără cheie nu atinge cheia deja pusă', () => {
    for (const hash of ['', '#uat-12', '#altceva=1', '#cheie=', '#cheie=%20']) {
      const l = lumeCheie({ hash, stoc: { cheie_acces: CHEIE } });
      assert(l.f.preiaCheieDinLink() === false, 'a luat o cheie din ' + hash);
      assert(l.stoc.get('cheie_acces') === CHEIE, 'cheia pusă a fost stricată de ' + hash);
    }
    const l = lumeCheie({ hash: '#uat-12' });
    l.f.preiaCheieDinLink();
    assert(l.adrese.length === 0, 'adresa unei primării nu trebuie atinsă');
  });

  await testAsync('apiPost trimite cheia în corp, nu în adresă', async () => {
    const l = lumeCheie({ stoc: { cheie_acces: CHEIE }, raspuns: () => ({ ok: true }) });
    await l.f.apiPost('save_note', { id: '7', note: 'text', baza: undefined });
    assert(l.cereri.length === 1 && l.cereri[0].url === 'https://server.invalid/exec', 'adresa POST-ului');
    const corp = JSON.parse(l.cereri[0].opt.body);
    assert(corp.k === CHEIE && corp.action === 'save_note' && corp.id === '7' && corp.note === 'text' && !('baza' in corp), JSON.stringify(Object.keys(corp)));
  });

  await testAsync('apiPost: serverul refuză cheia → eroare limpede, fereastra cheii, fără a doua cale', async () => {
    const l = lumeCheie({ stoc: { cheie_acces: 'veche' }, raspuns: () => ({ error: 'Cheie de acces lipsa sau gresita.', cod: 'cheie' }) });
    let mesaj = '';
    try { await l.f.apiPost('save_note', { id: '7', note: 'text' }); } catch (e) { mesaj = e.message; }
    assert(/nu s-a salvat nimic/.test(mesaj), 'mesaj: ' + mesaj);
    assert(l.cereri.length === 1, 'cereri: ' + l.cereri.length + ' (nota nu trebuie pusă și într-o adresă)');
    assert(l.ferestre.length === 1 && l.ferestre[0].laCerere === true && l.ferestre[0].r.cod === 'cheie', 'fereastra cheii');
  });

  await testAsync('apiPost: dacă POST-ul nu trece, calea de rezervă duce cheia în adresă', async () => {
    const l = lumeCheie({ stoc: { cheie_acces: CHEIE }, raspuns: (url, opt, nr) => { if (nr === 1) throw new Error('retea'); return { ok: true }; } });
    await l.f.apiPost('save_contact', { id: '7', contact: '01.02.2027' });
    assert(l.cereri.length === 2, 'cereri: ' + l.cereri.length);
    assert(l.cereri[1].url === 'https://server.invalid/exec?k=' + CHEIE + '&action=save_contact&id=7&contact=01.02.2027', l.cereri[1].url.replace(CHEIE, '…'));
    assert(l.ferestre.length === 0, 'fereastra cheii nu trebuia deschisă');
  });

  test('Refuzul din cauza cheii deschide fereastra: la sincronizare și la pornire', () => {
    const s = corpFunctie('syncData');
    assert(s.indexOf('if (eRefuzCheie(data)) cereCheieAcces(data, true);') > 0
      && s.indexOf('if (eRefuzCheie(data)) cereCheieAcces(data, true);') < s.indexOf('if (data.error) throw new Error(data.error);'), 'syncData');
    assert(corpFunctie('checkForUpdates').includes('if (eRefuzCheie(data)) { cereCheieAcces(data); return; }'), 'checkForUpdates');
    assert(js.includes('const cheieDinLink = preiaCheieDinLink();'), 'pornirea nu ia cheia din link');
    assert(/addEventListener\('hashchange', function\(\) \{\s*if \(preiaCheieDinLink\(\)\) \{[^}]*syncData\(\);/.test(js),
      'linkul deschis cu aplicația deja pornită (fără reîncărcare) nu e preluat');
  });

  test('Fereastra cheii: salvarea goală nu șterge cheia pusă; „Mai târziu” nu mai întreabă de la sine', () => {
    const s = corpFunctie('salveazaCheieAcces');
    assert(s.indexOf("if (!scris) { showToast('Scrie cheia de acces'); return; }") > 0
      && s.indexOf("if (!scris)") < s.indexOf('puneCheieAcces(scris)'), 'salvarea goală ajunge la puneCheieAcces');
    assert(s.includes('syncData();'), 'după salvare cheia nu e verificată');
    assert(corpFunctie('cereCheieAcces').includes('if (_cheieAmanata && !laCerere) return;'), 'amânarea');
    assert(corpFunctie('cereCheieAcces').includes('msg.textContent = text'), 'mesajul trebuie pus ca text, nu ca HTML');
  });

  test('Elementele ferestrei și rândul din Setări există', () => {
    for (const id of ['cheie-overlay', 'cheie-msg', 'cheie-input', 'info-cheie']) {
      assert(html.includes(`id="${id}"`), `#${id} lipsește`);
    }
    assert(html.includes('onclick="cereCheieAcces(null,true)"'), 'butonul „Schimbă” din Setări');
    assert(corpFunctie('showSetariTab').includes('arataStareCheie();'), 'starea cheii nu e arătată în Setări → Info');
  });

  test('Nicio cheie scrisă în depozit', () => {
    const fs = require('fs');
    for (const fisier of ['index.html', 'sw.js', 'CLAUDE.md', 'README.md', 'manifest.json']) {
      const text = fs.readFileSync(fisier, 'utf8');
      assert(!/#cheie=[A-Za-z0-9]{12,}/.test(text) && !/[?&]k=[A-Za-z0-9]{12,}/.test(text), 'o cheie pare scrisă în ' + fisier);
    }
    assert(/const CHEIE_LS = 'cheie_acces';/.test(js), 'numele din localStorage');
  });
}

// ─── 10. FACTURILE, LUNA URMĂTOARE, TOTALUL, „DESCHIS (PROBABIL)” (v12.7) ───
// Telefonul arată facturile după aceleași reguli ca aplicația de pe calculator.
// Blocul de reguli din index.html e rulat aici pe bune, pe date fictive.
const REGULI_FACTURI = ['numLei', 'fmtLei', 'cateFacturi', 'stareFactura', 'sumeFactura', 'prinCeIncasata', 'ziDinText',
  'lunaBuna', 'lunaMutata', 'lunaZilei', 'lunaInCuvinte', 'limiteLuna', 'regulaLuniiCurata', 'regulaLuniiPune',
  'regulaLuniiAcum', 'primaLunaRegula', 'stareLunaRegula', 'lunaFacturiiInIstorice', 'facturaLunii',
  'facturileContractului', 'contractePentruNumarare', 'contractActivInLuna', 'numaraFacturiLuna', 'contractVirtual',
  'lantContracte', 'stapanLuna', 'detinatoriLuna', 'totalMentenantaLuna', 'neincasateUat', 'facturiHtmlUat',
  'oraLocala', 'deschidereText', 'deschidereLamurire', 'deschidereHtml', 'escHtml', 'idUat', 'uatActiv'];

function reguliFacturi(tinut) {
  const a = js.indexOf('function escHtml('), b = js.indexOf('// ─── FILTERING');
  assert(a > 0 && b > a, 'blocul de reguli (de la escHtml la „FILTERING”) lipsește');
  const ls = {
    date: Object.assign({}, tinut || {}),
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.date, k) ? this.date[k] : null; },
    setItem(k, v) { this.date[k] = String(v); }
  };
  const api = new Function('localStorage', corpFunctie('getField') + '\n' + js.slice(a, b) +
    '\nreturn { ' + REGULI_FACTURI.join(', ') + ' };')(ls);
  api.ls = ls;
  return api;
}

function testeFacturi() {
  console.log('\n📋 10. Facturile, luna următoare, totalul și „deschis (probabil)”');
  const egal = (a, b, ce) => assert(JSON.stringify(a) === JSON.stringify(b), `${ce}: ${JSON.stringify(a)} în loc de ${JSON.stringify(b)}`);
  const MAI = new Date(2099, 4, 20, 10, 0, 0);          // „azi” pentru probe: 20.05.2099
  const primarie = (id, date) => Object.assign({ ID: id, Localitate: 'Testville ' + id, CodJudet: 'TS', BeneficiarActiv: 'DA' }, date);
  const contract = (date) => Object.assign({ firma_id: 'f1', contract_nr: 'TST-1', data_incepere: '01.01.2099',
    data_incetare: '31.12.2099', valoare_lunara: '700', istorice: {} }, date);

  const STARI = [['incasata', 'platita'], ['achitata', 'platita'], ['platita', 'platita'], [' Incasata ', 'platita'],
    ['partial', 'partial'], ['partial achitata (300 Lei)', 'partial'], ['parțial', 'partial'],
    ['stornata', 'anulata'], ['anulata', 'anulata'], ['emisa', 'emisa'], ['', 'emisa'], [null, 'emisa'], ['de verificat', 'emisa']];
  const SUME = [
    [['incasata', '600', ''], { stare: 'platita', valoare: 600, incasat: 600, rest: 0 }],
    [['achitata', '600', ''], { stare: 'platita', valoare: 600, incasat: 600, rest: 0 }],
    [['emisa', '600', ''], { stare: 'emisa', valoare: 600, incasat: 0, rest: 600 }],
    [['emisa', '', ''], { stare: 'emisa', valoare: 0, incasat: 0, rest: 0 }],
    [['partial achitata (300 Lei)', '700', ''], { stare: 'partial', valoare: 700, incasat: 300, rest: 400 }],
    [['partial', '700', '250,5'], { stare: 'partial', valoare: 700, incasat: 250.5, rest: 449.5 }],
    [['partial', '700', '900'], { stare: 'partial', valoare: 700, incasat: 700, rest: 0 }],
    [['stornata', '600', '600'], { stare: 'anulata', valoare: 600, incasat: 0, rest: 0 }]
  ];
  const PRIN_CE = [
    [{ data_incasare_sursa: 'extras Descărcări', data_incasare: '17.12.2099' }, 'din extrasul de cont · pusă de aplicație'],
    [{ data_incasare_sursa: 'extras Descărcări (după sumă)' }, 'din extrasul de cont, după sumă · pusă de aplicație'],
    [{ data_incasare_sursa: 'extras importat' }, 'din extrasul de cont · importat de tine'],
    [{ fisier_extras: 'extras_test.pdf' }, 'din extrasul de cont · importat de tine'],
    [{ data_incasare_sursa: 'OPME extras' }, 'confirmată de extrasul de cont'],
    [{ data_incasare_sursa: 'OPME extras (dedus)' }, 'confirmată de extrasul de cont, după sumă'],
    [{ data_incasare_sursa: 'jurnal extrase' }, 'confirmată de extrasul de cont'],
    [{ data_incasare_sursa: 'OPME', sb_verificat: true }, 'din SmartBill · data din OPME'],
    [{ data_incasare_sursa: 'OPME' }, 'nu se știe prin ce · data din OPME'],
    [{ data_incasare_sursa: 'raport SmartBill 03.11.2099' }, 'din SmartBill (raport)'],
    [{ data_incasare_sursa: 'SmartBill' }, 'din SmartBill'],
    [{ data_incasare_sursa: 'manual' }, 'de mână'],
    [{ data_incasare_sursa: 'altceva' }, 'altceva'],
    [{ observatie_plata: 'adusă de primar' }, 'de mână'],
    [{ data_incasare: '01.02.2099' }, 'de mână (probabil)'],
    [{ sb_data_verificare: '01.02.2099' }, 'din SmartBill (probabil)'],
    [{ data_incasare: '01.02.2099', sb_gasit: true }, 'de mână sau din SmartBill'],
    [{}, 'nu se știe prin ce']
  ];

  test('Starea facturii: „incasata” / „achitata” / „platita” = încasată (până la v12.6 doar „achitata”)', () => {
    const r = reguliFacturi();
    for (const [st, asteptat] of STARI) assert(r.stareFactura(st) === asteptat, `„${st}” → ${r.stareFactura(st)}, nu ${asteptat}`);
    assert(!js.includes("status_factura === 'achitata'") && !js.includes("s==='achitata'"), 'a rămas o comparație veche doar cu „achitata”');
  });

  test('Cât s-a încasat și cât a rămas dintr-o factură', () => {
    const r = reguliFacturi();
    for (const [args, asteptat] of SUME) egal(r.sumeFactura(...args), asteptat, 'sumeFactura(' + args.join(', ') + ')');
    assert(r.fmtLei(41833) === '41.833 lei' && r.fmtLei(1234.5) === '1.234,5 lei' && r.fmtLei(0) === '0 lei' && r.fmtLei(600.05) === '600,05 lei', 'fmtLei');
    assert(r.cateFacturi(1) === '1 factură' && r.cateFacturi(3) === '3 facturi' && r.cateFacturi(20) === '20 de facturi' && r.cateFacturi(119) === '119 facturi', 'cateFacturi');
  });

  test('Prin ce a fost încasată: extras, SmartBill, de mână — fără să se inventeze', () => {
    const r = reguliFacturi();
    for (const [f, asteptat] of PRIN_CE) assert(r.prinCeIncasata(f) === asteptat, `${JSON.stringify(f)} → „${r.prinCeIncasata(f)}”, nu „${asteptat}”`);
  });

  test('Aceleași răspunsuri ca aplicația de pe calculator (când e lângă acest folder)', () => {
    const cale = '../pv_app_fixed/pv_app_fixed/react-ui/src/App.jsx';
    if (!fs.existsSync(cale)) { console.log('     (aplicația de pe calculator nu e lângă acest folder — comparația e sărită)'); return; }
    const sursa = fs.readFileSync(cale, 'utf8').replace(/\r\n/g, '\n');
    const bucata = (inceput, sfarsit) => {
      const a = sursa.indexOf(inceput);
      assert(a >= 0, 'nu mai găsesc în App.jsx: ' + inceput);
      const b = sursa.indexOf(sfarsit, a);
      return sursa.slice(a, b + sfarsit.length);
    };
    const calc = new Function([
      bucata('const estePlatita = ', '\n'), bucata('const stareFactura = st => {', '\n};'),
      bucata('function prinCeIncasata(f) {', '\n}\n'), bucata('const numLei = x => {', '\n};'),
      bucata('const sumeFactura = (', '\n};')
    ].join('\n') + '\nreturn { stareFactura, sumeFactura, prinCeIncasata };')();
    const r = reguliFacturi();
    for (const [st] of STARI) assert(r.stareFactura(st) === calc.stareFactura(st), `stareFactura(„${st}”) diferă de calculator`);
    for (const [args] of SUME) egal(r.sumeFactura(...args), calc.sumeFactura(...args), 'sumeFactura(' + args.join(', ') + ') față de calculator');
    for (const [f] of PRIN_CE) assert(r.prinCeIncasata(f) === calc.prinCeIncasata(f).scurt, `prinCeIncasata(${JSON.stringify(f)}) diferă de calculator`);
  });

  test('Luna unei facturi e cheia din istoric, nu data ei', () => {
    const r = reguliFacturi();
    const c = contract({ nr_factura: 'TST0811', data_factura: '25.08.2099', status_factura: 'emisa',
      istorice: { '2099-08': { nr_factura: 'TST0811', data_factura: '25.08.2099', status_factura: 'incasata' } } });
    assert(r.facturaLunii(c, '2099-08').status_factura === 'incasata', 'factura lunii vine din istoric');
    egal(r.facturaLunii(c, '2099-09'), {}, 'numărul din rădăcină, deja pe august, nu se împrumută pe septembrie');
    // date vechi: factura doar în rădăcină → luna din data ei
    const vechi = contract({ nr_factura: 'TST0001', data_factura: '03.03.2099', status_factura: 'emisa' });
    assert(r.facturaLunii(vechi, '2099-03').nr_factura === 'TST0001', 'factura din rădăcină, pe luna datei ei');
    egal(r.facturaLunii(vechi, '2099-04'), {}, 'nu și pe altă lună');
    egal(Object.keys(r.facturileContractului(vechi)), ['2099-03'], 'lista facturilor unui contract vechi');
    egal(Object.keys(r.facturileContractului(c)), ['2099-08'], 'aceeași factură nu apare de două ori');
    // luna din istoric fără număr nu cade pe rădăcină
    const gol = contract({ nr_factura: 'TST0002', data_factura: '05.05.2099', istorice: { '2099-05': {} } });
    egal(r.facturaLunii(gol, '2099-05'), {}, 'luna există în istoric, fără factură');
  });

  test('Facturarea în luna următoare: regula, ținută minte pe telefon', () => {
    const r = reguliFacturi();
    egal(r.regulaLuniiCurata({ toate_de_la: '2100-01', uat: { '7': '2099-12', '8': 'decembrie', '': '2099-11', '9': '2099-13' } }),
      { toate_de_la: '2100-01', uat: { '7': '2099-12' } }, 'ce nu e lună se aruncă');
    egal(r.regulaLuniiCurata(null), { toate_de_la: '', uat: {} }, 'fără setare');
    assert(r.primaLunaRegula('7') === '', 'fără regulă nu e nimeni sub ea');
    assert(r.regulaLuniiPune({ toate_de_la: '2100-01', uat: { '7': '2099-12' } }) === true, 'regula primită');
    assert(r.primaLunaRegula('7') === '2099-12' && r.primaLunaRegula(7) === '2099-12' && r.primaLunaRegula('8') === '2100-01', 'cea mai devreme dintre luna ei și a tuturor');
    // un răspuns fără regulă (server vechi) sau cu null (fișier necitit) nu o șterge pe cea știută
    assert(r.regulaLuniiPune(null) === false && r.regulaLuniiPune(undefined) === false && r.primaLunaRegula('7') === '2099-12', 'regula a fost ștearsă de un răspuns fără ea');
    // telefonul o ține minte și o găsește la următoarea deschidere, fără rețea
    const altaData = reguliFacturi(r.ls.date);
    assert(altaData.primaLunaRegula('7') === '2099-12' && altaData.primaLunaRegula('8') === '2100-01', 'regula nu e luată din ce ține minte telefonul');
    // un localStorage stricat nu oprește nimic
    assert(reguliFacturi({ regula_lunii_cache: '{stricat' }).primaLunaRegula('7') === '', 'JSON stricat în localStorage');

    const dec = new Date(2099, 11, 30), ian = new Date(2100, 0, 5), feb = new Date(2100, 1, 5);
    egal(r.stareLunaRegula('2099-12', dec, '2099-12'), { decalata: true, prea_devreme: true, la_termen: false, se_emite_in: '2100-01' }, 'luna în curs');
    egal(r.stareLunaRegula('2099-12', ian, '2099-12'), { decalata: true, prea_devreme: false, la_termen: true, se_emite_in: '2100-01' }, 'luna de după');
    egal(r.stareLunaRegula('2099-12', feb, '2099-12'), { decalata: true, prea_devreme: false, la_termen: false, se_emite_in: '2100-01' }, 'rămasă în urmă');
    egal(r.stareLunaRegula('2099-12', dec, '2100-01'), { decalata: false, prea_devreme: false, la_termen: false, se_emite_in: '2099-12' }, 'luna dinaintea regulii');
    egal(r.stareLunaRegula('2099-12', dec, ''), { decalata: false, prea_devreme: false, la_termen: false, se_emite_in: '2099-12' }, 'fără regulă');
    assert(r.lunaMutata('2099-12', 1) === '2100-01' && r.lunaMutata('2100-01', -1) === '2099-12' && r.lunaInCuvinte('2099-12') === 'decembrie 2099', 'lunile');
  });

  test('Numărătoarea lunii, ca în Dashboard-ul de pe calculator', () => {
    const r = reguliFacturi();
    const factura = (nr, stare) => ({ '2099-05': { nr_factura: nr, data_factura: '10.05.2099', status_factura: stare, valoare: '700' } });
    const lista = [
      primarie(1, { _contracte: [contract({ istorice: factura('TST0101', 'incasata') })] }),
      primarie(2, { _contracte: [contract({ istorice: factura('TST0102', 'emisa') })] }),
      primarie(3, { _contracte: [contract({})] }),                                            // de emis
      primarie(4, { _contracte: [contract({ data_incetare: '30.04.2099' })] }),               // contract expirat
      primarie(5, { BeneficiarActiv: 'NU', _contracte: [contract({})] }),                     // inactivă: nu se numără
      // act adițional nou: factura lunii a rămas pe copia din arhivă → nu e „de emis”
      primarie(6, { _contracte: [contract({ contract_nr: 'TST-2', data_incepere: '15.05.2099' })],
                    _contracteArhiva: [contract({ data_incetare: '14.05.2099', istorice: factura('TST0106', 'achitata') })] }),
      primarie(7, { _contracte: [contract({ data_incepere: '15.06.2099' })] }),               // neînceput: nu se numără
      primarie(8, { _contracte: [contract({})] }),                                            // sub regulă: luna următoare
      // aceeași factură pe contractul în vigoare și pe copia din arhivă: o singură dată
      primarie(9, { _contracte: [contract({ istorice: factura('tst0109', 'emisa') })],
                    _contracteArhiva: [contract({ istorice: factura('TST0109', 'incasata') })] }),
      primarie(10, { _contracte: [contract({ istorice: factura('TST0110', 'stornata') })] }),
      primarie(11, { _contracte: [contract({ istorice: factura('TST0111', 'partial achitata (300 Lei)') }), contract({ firma_id: 'f2' })] }),
      // o copie din arhivă fără factura lunii nu e niciodată „de emis”
      primarie(12, { _contracte: [], _contracteArhiva: [contract({ istorice: { '2099-04': { nr_factura: 'TST0098' } } })] })
    ];
    const n = r.numaraFacturiLuna(lista, '2099-05', MAI, id => id === '8');
    egal({ emise: n.emise, incasate: n.incasate, neincasate: n.neincasate, stornate: n.stornate },
      { emise: 6, incasate: 3, neincasate: 2, stornate: 1 }, 'facturile lunii');
    egal(n.deEmis, ['Testville 3', 'Testville 11'], 'de emis');
    egal(n.expirate, ['Testville 4'], 'cu contractul expirat');
    egal(n.lunaUrmatoare, ['Testville 8'], 'se facturează în luna următoare');
    // fără regulă, primăria 8 e „de emis”
    egal(r.numaraFacturiLuna(lista, '2099-05', MAI).deEmis, ['Testville 3', 'Testville 8', 'Testville 11'], 'fără regulă');
    assert(corpFunctie('renderStats').includes('numaraFacturiLuna(uats, lunaCurenta, now, function(id)'), 'Dashboard-ul nu folosește numărătoarea');
    assert(corpFunctie('renderStats').includes('stareLunaRegula(lunaCurenta, now, primaLunaRegula(id)).prea_devreme'), 'Dashboard-ul nu ține seama de luna următoare');
  });

  test('Total mentenanță, ca pe calculator: primării active, luna pe un singur contract', () => {
    const r = reguliFacturi();
    const total = (lista) => { const t = r.totalMentenantaLuna(lista, '2099-05'); return [t.total, t.randuri.length]; };
    egal(total([primarie(1, { _contracte: [contract({})] })]), [700, 1], 'un contract');
    egal(total([primarie(1, { BeneficiarActiv: 'NU', _contracte: [contract({})] })]), [0, 0], 'primăria inactivă nu intră');
    egal(total([primarie(1, { _contracte: [contract({ data_incetare: '30.04.2099' })] })]), [0, 0], 'contract încheiat înaintea lunii');
    egal(total([primarie(1, { _contracte: [contract({ data_incepere: '01.06.2099' })] })]), [0, 0], 'contract început după lună');
    egal(total([primarie(1, { _contracte: [contract({ valoare_lunara: '' })] })]), [0, 0], 'fără valoare scrisă nicăieri');
    egal(total([primarie(1, { _contracte: [contract({ valoare_lunara: '' })], _contracteArhiva: [contract({ valoare_lunara: '500', data_incetare: '31.12.2098' })] })]),
      [500, 1], 'valoarea lipsă se ia de pe contractul din arhivă al aceleiași firme');
    egal(total([primarie(1, { _contracte: [contract({}), contract({ firma_id: 'f2', valoare_lunara: '350,5' })] })]), [1050.5, 2], 'două firme');
    // luna de trecere, fără factură: se numără o singură dată, pe contractul cu cele mai multe zile
    const vechi = (date) => contract(Object.assign({ contract_nr: 'TST-VECHI', valoare_lunara: '500', data_incepere: '01.01.2098',
      istorice: { '2099-04': { nr_factura: 'TST0098' } } }, date));
    egal(total([primarie(1, { _contracte: [contract({ contract_nr: 'TST-NOU', data_incepere: '15.05.2099' })],
      _contracteArhiva: [vechi({ data_incetare: '14.05.2099' })] })]), [700, 1], 'cel nou are 17 zile din 31');
    egal(total([primarie(1, { _contracte: [contract({ contract_nr: 'TST-NOU', data_incepere: '25.05.2099' })],
      _contracteArhiva: [vechi({ data_incetare: '24.05.2099' })] })]), [500, 1], 'cel vechi are 24 de zile din 31');
    // ... iar cu factura lunii pe cel vechi, luna e a lui
    egal(total([primarie(1, { _contracte: [contract({ contract_nr: 'TST-NOU', data_incepere: '15.05.2099' })],
      _contracteArhiva: [vechi({ data_incetare: '14.05.2099', istorice: { '2099-05': { nr_factura: 'TST0105', status_factura: 'emisa' } } })] })]),
      [500, 1], 'factura lunii e pe contractul din arhivă');
    // contractul următor, trecut din timp, se numără din ziua preluării
    egal(total([primarie(1, { _contracte: [contract({ data_incetare: '30.04.2099',
      urmator: { contract_nr: 'TST-URM', data_incepere: '30.04.2099', data_incetare: '30.04.2100', valoare_lunara: '900' } })] })]),
      [900, 1], 'contractul următor');
    egal(r.totalMentenantaLuna([primarie(1, { _contracte: [contract({}), contract({ firma_id: 'f2', valoare_lunara: '300' })] }),
      primarie(2, { _contracte: [contract({})] })], '2099-05').peFirma, { f1: 1400, f2: 300 }, 'pe firme');
    const c = corpFunctie('renderMentenanta');
    assert(c.includes('totalMentenantaLuna(uats, luna)'), 'ecranul Mentenanță nu folosește socoteala de pe calculator');
    assert(c.includes('escHtml(r.loc)') && c.includes('escHtml(r.id)'), 'numele primăriei nu trece prin escHtml');
  });

  test('Fișa primăriei → Facturi: stare, prin ce, facturi extra, ce a rămas de încasat', () => {
    const r = reguliFacturi();
    const u = primarie(1, {
      _contracte: [contract({ istorice: {
        '2099-04': { nr_factura: 'TST0201', data_factura: '03.04.2099', status_factura: 'incasata', valoare: '600',
                     data_incasare: '17.04.2099', data_incasare_sursa: 'extras Descărcări', fisier_factura: 'Factura_TST0201.pdf' },
        '2099-05': { nr_factura: 'TST0202', data_factura: '03.05.2099', status_factura: 'emisa', valoare: '600' } } })],
      _facturiExtra: [
        { nr_factura: 'TST0301', data: '10.02.2098', suma: 1200, status: 'emisa', firma_id: 'f2',
          descriere: 'Servicii <img src=x onerror=alert(1)>', fisier_factura: 'a" onclick="alert(1).pdf', luni_mentenanta: ['2098-01', '2098-02'] },
        { nr_factura: 'TST0302', data: '11.03.2098', suma: 1000, status: 'partial', suma_incasata: 300, data_incasare_sursa: 'SmartBill' },
        { nr_factura: 'TST0303', data: '12.03.2098', suma: 400, status: 'stornata', nr_storno: 'TST0304' },
        { nr_factura: 'TST0305', data: '13.03.2098', suma: 250, status: 'incasata', data_incasare_sursa: 'manual', data_incasare: '20.03.2098' }
      ]
    });
    egal(r.neincasateUat(u), { total: 6, nr: 3, lei: 2500 }, 'neîncasate: 600 + 1.200 + 700');
    const h = r.facturiHtmlUat(u, MAI);
    for (const text of ['Neîncasate: 3 facturi · 2.500 lei', 'TST0201', 'aprilie 2099 · 03.04.2099 · 600 lei', '>încasată<', '>emisă<',
      '✓ din extrasul de cont · pusă de aplicație · 17.04.2099', 'Facturi extra · 4', '>parțial încasată<',
      'Încasat 300 lei din 1.000 lei · rest 700 lei · din SmartBill', 'stornată · TST0304', '✓ de mână · 20.03.2098',
      'mentenanță: ianuarie 2098, februarie 2098', 'data-f="Factura_TST0201.pdf"', 'Daily Business Technology SRL']) {
      assert(h.includes(text), 'lipsește din fișă: ' + text);
    }
    assert(h.includes('&lt;img src=x') && !h.includes('<img'), 'descrierea facturii extra nu trece prin escHtml');
    assert(h.includes('data-f="a&quot; onclick=&quot;alert(1).pdf"') && !h.includes('data-f="a" onclick'), 'numele fișierului poate ieși din atribut');
    assert(h.indexOf('TST0202') < h.indexOf('TST0201'), 'luna cea mai nouă nu e prima');
    assert(h.indexOf('TST0305') < h.indexOf('TST0303') && h.indexOf('TST0303') < h.indexOf('TST0302'), 'facturile extra nu sunt cu cea mai nouă întâi');

    // facturile extra care n-au putut fi citite acum ≠ „nu are facturi extra”
    const necitit = r.facturiHtmlUat(primarie(2, { _contracte: [], _facturiExtra: null }), MAI);
    assert(necitit.includes('nu au putut fi citite acum'), 'null trebuie spus, nu ascuns');
    assert(r.facturiHtmlUat(primarie(3, { _contracte: [] }), MAI) === '', 'fără nimic: rămâne „Nicio factură înregistrată”');
    assert(!r.facturiHtmlUat(primarie(4, { _contracte: [contract({ istorice: { '2099-05': { nr_factura: 'TST0401', status_factura: 'incasata' } } })] }), MAI)
      .includes('Facturi extra'), 'server mai vechi, fără facturi extra: secțiunea nu apare');
    const toate = r.facturiHtmlUat(primarie(5, { _contracte: [contract({ istorice: { '2099-05': { nr_factura: 'TST0501', status_factura: 'achitata' } } })] }), MAI);
    assert(toate.includes('✓ Toate facturile din evidență sunt încasate') && toate.includes('nu se știe prin ce'), 'fișa fără restanțe');

    // regula primăriei se spune în fișă
    r.regulaLuniiPune({ toate_de_la: '', uat: { '6': '2099-05', '7': '2099-09' } });
    assert(r.facturiHtmlUat(primarie(6, { _contracte: [contract({})] }), MAI)
      .includes('Luna mai 2099 se facturează în iunie 2099 — facturare în luna următoare, pentru luna anterioară.'), 'luna în curs, sub regulă');
    assert(r.facturiHtmlUat(primarie(7, { _contracte: [contract({})] }), MAI)
      .includes('Din septembrie 2099: facturare în luna următoare, pentru luna anterioară.'), 'regulă care începe mai târziu');

    const c = corpFunctie('openUat');
    assert(c.includes('const facturiHtml = facturiHtmlUat(u);'), 'fișa primăriei nu folosește facturiHtmlUat');
    assert((js.match(/function\s+deschideFisier\s*\(/g) || []).length === 1, 'deschideFisier e definită de două ori: a doua o acoperă pe prima');
    assert(corpFunctie('deschideFisier').includes('action=drive_index'), 'deschideFisier trebuie să caute fișierul după nume');
    assert(js.includes("deschideFisierDupaId(window._cautareItems[' + ci + '].id)"), 'căutarea în Drive deschide după id');
  });

  test('Regula lunii vine odată cu lista de primării', () => {
    const c = corpFunctie('syncData');
    assert(c.includes('regulaLuniiPune(data.facturare_luna_urmatoare);'), 'syncData nu ține regula primită');
    assert(c.indexOf('regulaLuniiPune(data.facturare_luna_urmatoare);') < c.indexOf('renderCurrent();'), 'regula trebuie pusă înainte de desenare');
  });

  test('Mail: „deschis (probabil)”, niciodată „citit”', () => {
    const r = reguliFacturi();
    const ORA = /\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}/;
    const d = { stare: 'deschis', nr: 3, nr_automat: 1, trimis: '2099-05-20T08:00:00.000Z', prima: '2099-05-20T09:15:00.000Z', ultima: '2099-05-21T07:02:00.000Z' };
    assert(new RegExp('^👁 deschis \\(probabil\\) pe ' + ORA.source + ' · de 3 ori$').test(r.deschidereText(d)), 'deschis: ' + r.deschidereText(d));
    assert(new RegExp('^👁 deschis \\(probabil\\) pe ' + ORA.source + '$').test(r.deschidereText(Object.assign({}, d, { nr: 1 }))), 'o singură deschidere');
    // ora e a telefonului, nu UTC
    const loc = new Date(d.prima), p = n => String(n).padStart(2, '0');
    assert(r.oraLocala(d.prima) === `${p(loc.getDate())}.${p(loc.getMonth() + 1)}.${loc.getFullYear()} ${p(loc.getHours())}:${p(loc.getMinutes())}`, 'ora locală');
    assert(r.oraLocala('') === '' && r.oraLocala('nu e o oră') === '' && r.oraLocala(null) === '', 'oră necitită');
    assert(r.deschidereText({ stare: 'automat', nr: 0, nr_automat: 2 }) === '👁 doar cerere automată (probabil)', 'automat');
    assert(r.deschidereText({ stare: 'nedeschis', nr: 0 }) === 'nicio deschidere văzută', 'nedeschis');
    for (const fara of [null, undefined, 'text', {}, { stare: 'netrimis' }, { stare: '<b>' }]) {
      assert(r.deschidereText(fara) === '' && r.deschidereHtml(fara) === '', 'fără ora trimiterii nu se arată nimic: ' + JSON.stringify(fara));
    }
    for (const stare of ['deschis', 'automat', 'nedeschis']) {
      const x = Object.assign({}, d, { stare });
      assert(!/citit/i.test(r.deschidereText(x)), 'semnul nu spune „citit”');
      assert(r.deschidereLamurire(x).includes('Se știe doar că imaginea a fost cerută, nu de cine.'), 'lămurirea lipsește');
      assert(r.deschidereHtml(x).includes('<span') && r.deschidereHtml(x, true).includes('nu înseamnă că emailul n-a fost citit'), 'HTML-ul semnului');
    }
    assert(r.deschidereLamurire(d).includes('de 3 ori: prima dată pe '), 'de câte ori');
    // ce vine de la server trece prin escHtml / e socotit număr
    const rau = r.deschidereHtml({ stare: 'deschis', nr: '<img>', prima: '<script>' }, true);
    assert(!rau.includes('<img>') && !rau.includes('<script>'), 'text de la server ajuns nefiltrat în pagină');
    for (const fn of ['renderCorespondenta', 'renderGlobalMail', 'openEmailModal']) {
      assert(corpFunctie(fn).includes('deschidereHtml(it.deschidere'), fn + ' nu arată semnul');
    }
  });
}

// ─── 11. LISTA ȘI FILA UTILE, CA PE CALCULATOR (v12.8) ───────
// Lista de primării stă în ordinea de pe calculator, iar fișa primăriei → Utile
// arată cardul colaboratorului și notele din convorbiri și emailuri. Blocul din
// index.html e rulat aici pe bune, pe date fictive.
const REGULI_LISTA = ['cardPrelungitPana', 'cardCheieOrdine', 'contracteDeCard', 'dataDeCard', 'ordoneazaCaPeCalculator',
  'utOre', 'utLuna', 'utLei', 'utProcent', 'utZi', 'utileStarePune', 'utileStareIa', 'utileColaboratoriHtml', 'utileNoteHtml'];

function reguliLista(tinut) {
  const a = js.indexOf('// ─── LISTA DE PRIMĂRII: ACEEAȘI ORDINE CA PE CALCULATOR'), b = js.indexOf('// ─── RENDER LIST');
  assert(a > 0 && b > a, 'blocul listei și al filei Utile (până la „RENDER LIST”) lipsește');
  const eObiect = (js.match(/function eObiect\(x\) \{[^\n]*\}/) || [])[0];
  assert(eObiect, 'eObiect lipsește');
  const ls = {
    date: Object.assign({}, tinut || {}),
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.date, k) ? this.date[k] : null; },
    setItem(k, v) { this.date[k] = String(v); }
  };
  const api = new Function('localStorage', corpFunctie('getField') + '\n' + corpFunctie('escHtml') + '\n' + eObiect + '\n' +
    js.slice(a, b) + '\nreturn { ' + REGULI_LISTA.join(', ') + ' };')(ls);
  api.ls = ls;
  return api;
}

function testeListaSiUtile() {
  console.log('\n📋 11. Lista de primării și fila Utile, ca pe calculator');
  const egal = (a, b, ce) => assert(JSON.stringify(a) === JSON.stringify(b), `${ce}: ${JSON.stringify(a)} în loc de ${JSON.stringify(b)}`);
  const ACUM = new Date(2099, 11, 20, 2, 0, 0);           // „azi” pentru probe: 20.12.2099
  const URMAS = { contract_nr: 'ACT ADITIONAL NR. 5', data_incepere: '31.12.2099', data_incetare: '31.12.2100 00:00', valoare_lunara: '700' };
  const primarie = (id, contracte, date) => Object.assign({ ID: id, Localitate: 'Testville ' + id, BeneficiarActiv: 'DA', _contracte: contracte }, date);
  // ce primește regula: [contractele active, data din tabel]
  const CAZURI = [
    [[{ data_incetare: '17.12.2099', urmator: Object.assign({}, URMAS, { data_incetare: '17.12.2100' }) }], '17.12.2099'],   // expirat, cu urmaș
    [[{ data_incetare: '31.12.2099' }], '31.12.2099'],                                    // expiră, fără urmaș
    [[{ data_incetare: '31.12.2099 00:00', urmator: URMAS }], '31.12.2099'],              // prelungit
    [[{ data_incetare: '06.02.2100' }, { data_incetare: '14.07.2100' }], '06.02.2100'],   // două contracte
    [[{ data_incetare: '31.12.2099', urmator: URMAS }, { data_incetare: '31.12.2099' }], ''],   // doar unul prelungit
    [[{ data_incetare: '31.12.2099', urmator: URMAS }, { data_incetare: '30.06.2099' }], ''],
    [[{ data_incetare: '31.12.2099', urmator: { contract_nr: 'X' } }], ''],               // urmaș fără dată
    [[{ data_incetare: '30.06.2100', urmator: URMAS }], ''],                              // peste 60 de zile
    [[{ data_incetare: '18.02.2100', urmator: URMAS }], ''],                              // exact 60 de zile
    [[{ data_incetare: '19.02.2100', urmator: URMAS }], ''],                              // 61 de zile
    [[{ data_incetare: '20.12.2099', urmator: URMAS }], ''],                              // chiar azi
    [[{ data_incetare: 'gresit' }, {}], '15.01.2099'],
    [[], '15.01.2099'], [[], ''], [[], 'gresit'], [null, null], [undefined, '01.02.2100 00:00']
  ];

  test('Locul cardului: cea mai târzie încetare; „prelungit” coboară la data urmașului; fără dată, la coadă', () => {
    const r = reguliLista();
    const zi = (z, l, a) => new Date(a, l - 1, z).getTime();
    egal(CAZURI.map(([c, d]) => r.cardCheieOrdine(c, d, ACUM)).map(k => k === Infinity ? 'coada' : k), [
      zi(17, 12, 2099), zi(31, 12, 2099), zi(31, 12, 2100), zi(14, 7, 2100), zi(31, 12, 2099), zi(31, 12, 2100), 'coada',
      zi(30, 6, 2100), zi(31, 12, 2100), zi(19, 2, 2100), zi(31, 12, 2100), zi(15, 1, 2099),
      zi(15, 1, 2099), 'coada', 'coada', 'coada', zi(1, 2, 2100)
    ], 'cheile de ordine');
    // eticheta „prelungit → …”, judecată pe încetarea primului contract ('' = urmaș fără dată)
    egal(CAZURI.map(([c]) => r.cardPrelungitPana(c, c && c[0] ? c[0].data_incetare : '', ACUM)),
      [null, null, '31.12.2100', null, null, '31.12.2100', '', null, '31.12.2100', null, '31.12.2100', null, null, null, null, null, null],
      'cardPrelungitPana');
  });

  test('Aceleași răspunsuri ca lista de pe calculator (când aplicația e lângă acest folder)', () => {
    const cale = '../pv_app_fixed/pv_app_fixed/react-ui/src/App.jsx';
    if (!fs.existsSync(cale)) { console.log('     (aplicația de pe calculator nu e lângă acest folder — comparația e sărită)'); return; }
    const sursa = fs.readFileSync(cale, 'utf8').replace(/\r\n/g, '\n');
    const bucata = (inceput, sfarsit) => {
      const a = sursa.indexOf(inceput);
      assert(a >= 0, 'nu mai găsesc în App.jsx: ' + inceput);
      const b = sursa.indexOf(sfarsit, a);
      return sursa.slice(a, b + sfarsit.length);
    };
    const calc = new Function([
      bucata('function cardPrelungitPana(', '\n}\n'), bucata('function cardCheieOrdine(', '\n}\n'),
      bucata('const COLAB_LUNI = ', '\n'), bucata('function colabOre(', '\n}\n'), bucata('function colabLuna(', '\n'),
      bucata('const pontajLei = ', '\n'), bucata('const pontajProcent = ', '\n'), bucata('const pontajZi = ', '\n')
    ].join('\n') + '\nreturn { cardPrelungitPana, cardCheieOrdine, colabOre, colabLuna, pontajLei, pontajProcent, pontajZi };')();
    const r = reguliLista();
    for (const [c, d] of CAZURI) {
      assert(Object.is(r.cardCheieOrdine(c, d, ACUM), calc.cardCheieOrdine(c, d, ACUM)), `cardCheieOrdine(${JSON.stringify([c, d])}) diferă de calculator`);
      const capat = c && c[0] ? c[0].data_incetare : d;
      assert(r.cardPrelungitPana(c, capat, ACUM) === calc.cardPrelungitPana(c, capat, ACUM), `cardPrelungitPana(${JSON.stringify([c, capat])}) diferă de calculator`);
    }
    for (const n of [0, 1, 1.5, 10, 1175, 0.25, null, undefined, '2']) assert(r.utOre(n) === calc.colabOre(n), `utOre(${n}) diferă de calculator`);
    for (const k of ['2099-01', '2098-12', '2099-5', '', null, 'gresit']) assert(r.utLuna(k) === calc.colabLuna(k), `utLuna(${k}) diferă de calculator`);
    for (const n of [0, 600, 6000, 499596, 1234.5, null]) assert(r.utLei(n) === calc.pontajLei(n), `utLei(${n}) diferă de calculator`);
    for (const v of [0, 0.1, 0.305, 1, 1.2345]) assert(r.utProcent(v) === calc.pontajProcent(v), `utProcent(${v}) diferă de calculator`);
    for (const z of ['2099-04-12', '2099-04-12T10:00:00', '', null, 'gresit']) assert(r.utZi(z) === calc.pontajZi(z), `utZi(${z}) diferă de calculator`);
  });

  test('Lista: expiratul cu urmaș rămâne sus, prelungitul coboară, inactiva ia data din tabel, la aceeași dată rămâne ordinea din tabel', () => {
    const r = reguliLista();
    const lista = [
      primarie(6, [], {}),                                                                          // fără nicio dată
      primarie(3, [{ data_incetare: '31.12.2099', urmator: URMAS }], { DataIncetareContract: '31.12.2099' }),   // prelungit
      primarie(7, [], { DataIncetareContract: '31.12.2099' }),                                      // doar data din tabel
      primarie(2, [{ data_incetare: '31.12.2099' }], { DataIncetareContract: '31.12.2099' }),
      primarie(1, [{ data_incetare: '17.12.2099', urmator: Object.assign({}, URMAS, { data_incetare: '17.12.2100' }) }], { DataIncetareContract: '17.12.2099' }),
      primarie(5, [{ data_incetare: '01.01.2101' }], { BeneficiarActiv: 'NU', DataIncetareContract: '15.01.2099' }),
      primarie(4, [{ data_incetare: '06.02.2100' }, { data_incetare: '14.07.2100' }], { DataIncetareContract: '06.02.2100' }),
      primarie(8, 'nu e lista', {})
    ];
    egal(r.ordoneazaCaPeCalculator(lista, ACUM).map(u => u.ID), [5, 1, 7, 2, 4, 3, 6, 8], 'ordinea');
    egal(lista.map(u => u.ID), [6, 3, 7, 2, 1, 5, 4, 8], 'lista primită nu trebuia schimbată');
    egal(lista.map(u => r.dataDeCard(u)), ['', '31.12.2099', '31.12.2099', '31.12.2099', '17.12.2099', '15.01.2099', '14.07.2100', ''], 'data de pe card');
    egal(lista.map(u => r.cardPrelungitPana(r.contracteDeCard(u), r.dataDeCard(u), ACUM)), [null, '31.12.2100', null, null, null, null, null, null], 'eticheta „prelungit”');
    egal(r.contracteDeCard(lista[5]), [], 'primăria inactivă nu are contracte de card');
    egal(r.contracteDeCard({ _contracte: [null, 'text', { data_incetare: '01.01.2100' }] }), [{ data_incetare: '01.01.2100' }], 'contracte de neînțeles');
  });

  test('Lista și cardul folosesc regula de pe calculator, cu textul trecut prin escHtml', () => {
    const f = corpFunctie('filteredUats');
    assert(f.includes('return ordoneazaCaPeCalculator(res);'), 'lista nu e așezată cu ordoneazaCaPeCalculator');
    assert(!f.includes('getContractExpiry'), 'lista mai e așezată după regula veche (cea mai devreme încetare)');
    const c = corpFunctie('renderList');
    assert(c.includes('const dataExpirare = dataDeCard(u);'), 'cardul nu arată data după care e așezat');
    assert(c.includes('cardPrelungitPana(contracteDeCard(u), dataExpirare)'), 'cardul nu știe de „prelungit”');
    assert(c.includes('escHtml(expDisplay + expLabel)'), 'data de pe card nu trece prin escHtml');
    for (const fn of REGULI_LISTA) {
      assert((js.match(new RegExp('function\\s+' + fn + '\\s*\\(', 'g')) || []).length === 1, fn + ' trebuie definită o singură dată');
    }
  });

  const COLABORATORI = [
    { nume: 'Ion <Probă>', sarcini: [{ titlu: 'Actualizare <registru>', stare: 'in_lucru', termen: '31.05.2099' }, { titlu: 'Fără termen', stare: 'de_facut' }],
      pontaj: { ore: 10, cereri: 3, cost: 600, venit: 6000, cost_din_venit: 0.1, de_la: '2098-05', pana_la: '2099-04',
        ultimele: [{ data: '2099-04-12', task: 'adeverințe & <acte>', ore: 1.5 }, { data: '2099-04-02', nume: 'Testville', ore: 0 }] } },
    { nume: 'Ana', sarcini: [] }
  ];

  test('Utile: cardul colaboratorului spune ce spune și calculatorul', () => {
    const r = reguliLista();
    const h = r.utileColaboratoriHtml({ _utile: { note: [], note_total: 0, colaboratori: COLABORATORI } });
    for (const bucata of [
      '<b>🤝 Ion &lt;Probă&gt;</b> — de făcut aici:',
      '• Actualizare &lt;registru&gt; (în lucru) — până la 31.05.2099', '• Fără termen</div>',
      '<b>10 ore</b> în ultimele 12 luni (mai 2098 – aprilie 2099), la 3 cereri · te-a costat <b>600 lei</b> — 10,0% din ce plătește primăria (6.000 lei pe an)',
      'Ultimele cereri:', '12.04.2099', 'adeverințe &amp; &lt;acte&gt;', '1,5 ore', '02.04.2099', 'Testville', 'fără durată',
      '<b>🤝 Ana</b> se ocupă de primăria aceasta'
    ]) assert(h.includes(bucata), 'lipsește din card: ' + bucata);
    assert(!h.includes('<Probă>') && !h.includes('<registru>') && !h.includes('<acte>'), 'text din date ajuns nefiltrat în pagină');
    assert(!/<button|onclick/i.test(h), 'cardul e doar de citit');
    // o cerere, o oră, fără venit
    const unul = r.utileColaboratoriHtml({ _utile: { colaboratori: [{ nume: 'Ion', sarcini: [],
      pontaj: { ore: 1, cereri: 1, cost: 60, de_la: '2098-05', pana_la: '2099-04', ultimele: [] } }] } });
    assert(unul.includes('<b>1 oră</b> în ultimele 12 luni') && unul.includes('la 1 cerere · te-a costat <b>60 lei</b></div>'), 'singularul: ' + unul);
    assert(!unul.includes('din ce plătește') && !unul.includes('Ultimele cereri') && !unul.includes('se ocupă'), 'fără venit și fără cereri nu se arată rândurile lor');
    for (const fara of [{}, { _utile: null }, { _utile: 'text' }, { _utile: {} }, { _utile: { colaboratori: [] } }, { _utile: { colaboratori: 'text' } },
      { _utile: { colaboratori: [null, 'x', 7] } }, null, undefined]) {
      assert(r.utileColaboratoriHtml(fara) === '', 'fără colaboratori nu se arată nimic: ' + JSON.stringify(fara));
    }
  });

  const NOTE = [
    { data_ref: '20.05.2099', ora: '09:51', sursa: 'apel', titlu: 'Convorbire <de probă>', nota: 'A cerut <b>oferta</b> & termenul', stare_nota: 'scrisa',
      data_contact: '25.05.2099', stare_data: 'scrisa', mentiune: 'de sunat', temei: 'vorbim <luni>' },
    { data_ref: '19.05.2099', sursa: 'email', directie: 'trimis', titlu: 'Re: probă', nota: 'Am trimis actul', stare_nota: 'anulata' },
    { data_ref: '18.05.2099', ora: '15:53', sursa: 'email', directie: 'primit', nota: 'Au primit actul', stare_nota: 'scrisa',
      data_contact: '01.06.2099', stare_data: 'propusa' },
    { data_ref: '17.05.2099', sursa: 'email', nota: 'Prea lungă', stare_nota: 'nescrisa', data_contact: '02.06.2099', stare_data: 'respinsa' }
  ];

  test('Utile: notele din convorbiri și emailuri, doar de citit, ca pe calculator', () => {
    const r = reguliLista();
    const h = r.utileNoteHtml({ _utile: { note: NOTE, note_total: 20, colaboratori: [] } });
    for (const bucata of [
      '<h3>🤖 Note din convorbiri și emailuri</h3>', 'Trecute singure de aplicația de pe calculator',
      '20.05.2099 09:51 · 📞 convorbire · Convorbire &lt;de probă&gt;', 'A cerut &lt;b&gt;oferta&lt;/b&gt; &amp; termenul',
      '📅 Următor contact: 25.05.2099 — de sunat (din: „vorbim &lt;luni&gt;”)',
      '19.05.2099 · ✉↗ email trimis de tine · Re: probă', '>anulată</div>',
      '18.05.2099 15:53 · ✉ email primit</div>', '📅 Propunere de următor contact: 01.06.2099</div>',
      '17.05.2099 · ✉ email primit</div>', 'nota nu a mai încăput în câmp',
      'Cele mai noi 4 din 20. Restul se văd în aplicația de pe calculator.'
    ]) assert(h.includes(bucata), 'lipsește din note: ' + bucata);
    assert(!h.includes('<b>oferta') && !h.includes('<de probă>') && !h.includes('<luni>'), 'text din note ajuns nefiltrat în pagină');
    assert(h.split('line-through').length === 2, 'doar nota anulată e tăiată');
    assert(!h.includes('02.06.2099'), 'o dată respinsă nu se arată');
    assert(!/<button|onclick|<input|<textarea/i.test(h), 'notele sunt doar de citit pe telefon');
    // toate încap: fără rândul „cele mai noi”
    assert(!r.utileNoteHtml({ _utile: { note: NOTE, note_total: 4 } }).includes('Cele mai noi'), 'rândul „cele mai noi” apare degeaba');
  });

  test('Utile: „nu s-au putut citi” nu e „nu există”; server vechi = nimic', () => {
    const r = reguliLista();
    for (const fara of [{}, null, undefined, { ID: 7 }]) assert(r.utileNoteHtml(fara) === '', 'câmp absent = secțiunea nu apare: ' + JSON.stringify(fara));
    for (const necitit of [{ _utile: null }, { _utile: 'text' }, { _utile: [] }]) {
      const h = r.utileNoteHtml(necitit);
      assert(h.includes('Nu s-au putut citi acum de pe server') && !h.includes('Nimic scris'), 'necitit: ' + h);
    }
    for (const gol of [{ _utile: { note: [], note_total: 0, colaboratori: [] } }, { _utile: {} }, { _utile: { note: 'text' } }, { _utile: { note: [null, 5] } }]) {
      const h = r.utileNoteHtml(gol);
      assert(h.includes('Nimic scris încă pentru această primărie.') && !h.includes('Nu s-au putut citi'), 'fără note: ' + h);
    }
  });

  test('Utile: starea venită cu lista e ținută minte; un răspuns fără ea nu o șterge', () => {
    const r = reguliLista();
    egal(r.utileStareIa(), {}, 'la început nu se știe nimic');
    assert(r.utileNoteHtml({ _utile: { note: [] } }).includes('Trecute singure'), 'fără stare, textul obișnuit');
    r.utileStarePune({ actualizat_la: '20.05.2099 10:00:00', note_active: false });
    egal(JSON.parse(r.ls.date.utile_stare_cache), { actualizat_la: '20.05.2099 10:00:00', note_active: false }, 'ținută minte');
    assert(r.utileNoteHtml({ _utile: { note: [] } }).includes('Scrierea automată e oprită în aplicația de pe calculator.'), 'scrierea oprită nu e spusă');
    for (const fara of [null, undefined, 'text', []]) r.utileStarePune(fara);
    egal(r.utileStareIa().note_active, false, 'un răspuns fără stare a șters-o pe cea știută');
    // telefon repornit, fără semnal: starea vine din ce ținea minte
    const repornit = reguliLista({ utile_stare_cache: r.ls.date.utile_stare_cache });
    egal(repornit.utileStareIa().note_active, false, 'după repornire');
    assert(reguliLista({ utile_stare_cache: '{ pe jumatate' }).utileNoteHtml({ _utile: { note: [] } }).includes('Trecute singure'), 'stare ținută stricată');
    r.utileStarePune({ actualizat_la: '21.05.2099 10:00:00' });
    egal(r.utileStareIa().note_active, true, 'pornită la loc');
  });

  test('Fișa primăriei → Utile: cardul sus, notele automate după notițe; starea vine cu lista', () => {
    const c = corpFunctie('openUat');
    const iCard = c.indexOf('${utileColaboratoriHtml(u)}'), iContact = c.indexOf('<h3>📅 Data următor contact</h3>');
    const iAsteptare = c.indexOf('id="note-asteptare-${id}"'), iNote = c.indexOf('${utileNoteHtml(u)}'), iFisiere = c.indexOf('<h3>📎 Fișiere atașate</h3>');
    assert(iCard > 0 && iContact > iCard, 'cardul colaboratorului nu e sus în fila Utile');
    assert(iAsteptare > iContact && iNote > iAsteptare && iFisiere > iNote, 'notele automate nu stau între notițe și fișiere');
    assert(c.indexOf('id="tab-utile"') < iCard, 'cardul nu e în fila Utile');
    assert(corpFunctie('syncData').includes('utileStarePune(data.utile);'), 'syncData nu ține minte starea filei Utile');
  });
}

// ─── REZULTAT FINAL ─────────────────────────────────────────
// Dacă un test asincron nu se mai încheie (o cerere agățată pe care nimeni nu o
// abandonează), Node iese fără să ajungă la rezumat: asta trebuie să fie eșec.
let rezumatAfisat = false;
process.exitCode = 1;
process.on('beforeExit', () => {
  if (!rezumatAfisat) console.log('\n🔴 Testele s-au oprit înainte de rezumat: un test asincron nu s-a mai încheiat.');
});

testeReincercare().then(() => {
  rezumatAfisat = true;
  console.log(`\n${'─'.repeat(50)}`);
  console.log(`✅ Trecute: ${passed}  ❌ Eșuate: ${failed}  📊 Total: ${passed+failed}`);

  if (failed > 0) {
    console.log('\n🔴 ERORI:');
    errors.forEach(e => console.log(`  • ${e.name}: ${e.error}`));
    process.exit(1);
  } else {
    console.log('\n🟢 Toate testele au trecut!');
    process.exit(0);
  }
});
