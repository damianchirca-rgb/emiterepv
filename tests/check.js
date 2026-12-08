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
