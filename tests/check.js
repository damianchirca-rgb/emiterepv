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
    assert(c.includes('fetchJsonCuReincercare(`${API_URL}?action=uats`, UATS_LIMITA_MS, UATS_INCERCARI'), 'syncData nu folosește fetchJsonCuReincercare');
    assert(!/await fetch\(/.test(c), 'syncData mai face o cerere fără limită de timp');
    const limita = Number((js.match(/const UATS_LIMITA_MS = (\d+);/) || [])[1]);
    const incercari = Number((js.match(/const UATS_INCERCARI = (\d+);/) || [])[1]);
    assert(limita >= 25000 && limita <= 60000, `UATS_LIMITA_MS = ${limita}: sub 25 s ar tăia refacerea listei (12–22 s), peste 60 s nu mai ajută`);
    assert(incercari === 2, `UATS_INCERCARI = ${incercari}`);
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
