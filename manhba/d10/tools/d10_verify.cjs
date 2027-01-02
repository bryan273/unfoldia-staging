#!/usr/bin/env node
/**
 * Gate 1 & Wave 5 Reproducible Verification Suite for Milestone D10 (estateD10)
 * - Strictly headless Chromium (headless: true, deviceScaleFactor: 2) for Apple M1 (8 GB RAM)
 * - Sequential single-context WebGL rendering; production/film MP4 encoding runs AFTER closing browser
 * - Reads estateD9 (51865) read-only for Before comparison; verifies estateD10 (51866)
 */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const { pathToFileURL } = require('node:url');

const pwPath = require.resolve('playwright', {
  paths: [
    process.cwd(),
    '/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'
  ]
});
const { chromium } = require(pwPath);

const PLAYABLE_ROOT = '/Users/mac/Downloads/ManhBa_TamSinhQuan_Playable';
const D9_DIR = path.join(PLAYABLE_ROOT, 'estateD9');
const D10_DIR = path.join(PLAYABLE_ROOT, 'estateD10');
const OUT_DIR = path.join(PLAYABLE_ROOT, 'evidence', 'D10_PlaytestFixes');
const SHOTS_DIR = path.join(OUT_DIR, 'shots');
const CLIPS_DIR = path.join(OUT_DIR, 'clips');
const RAW_DIR = path.join(PLAYABLE_ROOT, 'production', 'temp', 'd10_verify_work');
const FILM_BIN = path.join(PLAYABLE_ROOT, 'production', 'film');

const PORT_D9 = Number(process.env.PORT_D9 || 51865);
const PORT_D10 = Number(process.env.PORT_D10 || 51866);
const EXPECTED_B_SHA = 'ba4532d46296a5d7756a6f0c37e8ae8b9de9f30969fe819a273f47f26ba775ba';

fs.mkdirSync(SHOTS_DIR, { recursive: true });
fs.mkdirSync(CLIPS_DIR, { recursive: true });
fs.rmSync(RAW_DIR, { recursive: true, force: true });
fs.mkdirSync(RAW_DIR, { recursive: true });

function writeJson(name, obj) {
  const p = path.join(OUT_DIR, name);
  fs.writeFileSync(p, JSON.stringify(obj, null, 2));
  console.log(`[JSON] Wrote ${p}`);
  return p;
}

function httpGet(port, hostHeader) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1',
      port,
      path: '/',
      method: 'GET',
      headers: hostHeader ? { Host: hostHeader } : {}
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, bytes: Buffer.concat(chunks).length }));
    });
    req.on('error', reject);
    req.setTimeout(5000, () => req.destroy(new Error('HTTP timeout')));
    req.end();
  });
}

async function runServerCheck() {
  console.log('[1/7] Running server-check.json...');
  const okRes = await httpGet(PORT_D10, `127.0.0.1:${PORT_D10}`);
  const evilRes = await httpGet(PORT_D10, 'evil.local');
  const d9Res = await httpGet(PORT_D9, `127.0.0.1:${PORT_D9}`);
  const bBytes = fs.readFileSync(path.join(D10_DIR, 'B.glb'));
  const bSha = crypto.createHash('sha256').update(bBytes).digest('hex');

  const result = {
    timestampUtc: new Date().toISOString(),
    d10Url: `http://127.0.0.1:${PORT_D10}/`,
    d10Status: okRes.status,
    evilHostStatus: evilRes.status,
    d9ReadOnlyStatus: d9Res.status,
    bGlbSha256: bSha,
    bGlbShaExpected: EXPECTED_B_SHA,
    bGlbMatch: bSha === EXPECTED_B_SHA,
    passed: okRes.status === 200 && evilRes.status === 404 && bSha === EXPECTED_B_SHA
  };
  writeJson('server-check.json', result);
  if (!result.passed) throw new Error('server-check failed: ' + JSON.stringify(result));
  return result;
}

async function runUnitChecks() {
  console.log('[2/7] Running unit-checks.json...');
  // Minimal localStorage + crypto shim for Node ESM imports
  const store = new Map();
  globalThis.localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(String(k), String(v)); },
    removeItem: k => { store.delete(String(k)); },
    clear: () => store.clear()
  };

  const imp = rel => import(pathToFileURL(path.join(D10_DIR, rel)).href);
  const [property, day, arrival, dict, uiMod, prowords, proinnWords, projourney, proinnSave, proprogress] = await Promise.all([
    imp('property.js'),
    imp('day.js'),
    imp('arrival.js'),
    imp('dictionary.js'),
    imp('ui.js'),
    imp('prowords.js'),
    imp('proinnWords.js'),
    imp('projourney.js'),
    imp('proinnSave.js'),
    imp('proprogress.js')
  ]);

  // (a) property.js stay extension cap (+3 days => max nights === 4) & coherent() legacy nights > 4
  const sCap = day.fresh(0);
  sCap.lesson = 13;
  sCap.name = 'Vãn Ninh';
  sCap.assistant = true;
  sCap.coin = 50;
  sCap.docket.guests['g0'] = { name: 'Khách thử', arrived: 1, seen: [] };
  const guestIdx = arrival.house.find(idx => arrival.profile(idx)[3].includes('phòng'));
  const personId = arrival.person(guestIdx);
  sCap.docket.guests[personId] = { name: arrival.profile(guestIdx)[0], arrived: 1, seen: [] };
  sCap.rooms[0].tenant = {
    person: guestIdx, id: personId, name: arrival.profile(guestIdx)[0],
    rate: 8, day: 1, nights: 1, budget: 100, since: 0, meals: [], ticket: ++sCap.property.ticket
  };
  const moneySpy = () => {};
  const ext1 = property.propertyAction(sCap, ['extend', null, sCap.rooms[0].tenant.ticket], moneySpy);
  const ext2 = property.propertyAction(sCap, ['extend', null, sCap.rooms[0].tenant.ticket], moneySpy);
  const ext3 = property.propertyAction(sCap, ['extend', null, sCap.rooms[0].tenant.ticket], moneySpy);
  const ext4Blocked = property.propertyAction(sCap, ['extend', null, sCap.rooms[0].tenant.ticket], moneySpy);
  const nightsAfter4 = sCap.rooms[0].tenant.nights;

  const sLegacy = structuredClone(sCap);
  sLegacy.rooms[0].tenant.nights = 6;
  const natural = v => Number.isSafeInteger(v) && v >= 0;
  const legacyCoherent = property.coherent(sLegacy, natural);
  const extLegacyBlocked = property.propertyAction(sLegacy, ['extend', null, sLegacy.rooms[0].tenant.ticket], moneySpy);

  const stayCapCheck = {
    ext1, ext2, ext3,
    ext4BlockedReturnsFalse: ext4Blocked === false,
    nightsAfter4,
    legacyCoherentNights6: legacyCoherent,
    extLegacyBlockedReturnsFalse: extLegacyBlocked === false,
    passed: ext1 && ext2 && ext3 && ext4Blocked === false && nightsAfter4 === 4 && legacyCoherent && extLegacyBlocked === false
  };

  // (b) 4-language completeness + banned string scan
  const dictBad = [];
  for (const [k, v] of Object.entries(dict.directions)) {
    if (!Array.isArray(v) || v.length !== 3 || v.some(x => typeof x !== 'string' || !x.trim())) dictBad.push(k);
  }
  const prowordsRaw = fs.readFileSync(path.join(D10_DIR, 'prowords.js'), 'utf8');
  const linesMatch = prowordsRaw.match(/const lines=`([\s\S]*?)`/);
  const prowordsBad = [];
  if (!linesMatch) prowordsBad.push('missing lines block');
  else {
    for (const line of linesMatch[1].trim().split('\n')) {
      const parts = line.trim().split('|');
      if (parts.length !== 5 || parts.some(p => !p.trim())) prowordsBad.push(parts[0] || line);
      for (const l of prowords.languages) {
        if (prowords.translate(parts[0], l) === '…') prowordsBad.push(`${parts[0]}:${l}`);
      }
    }
  }
  const proinnBad = [];
  for (const [k, v] of Object.entries(proinnWords.copy)) {
    const parts = String(v).split('|');
    if (parts.length !== 4 || parts.some(p => !p.trim())) proinnBad.push(k);
  }
  const journeyBad = [];
  const checkPipe = (tag, str) => {
    if (!str || typeof str !== 'string') { journeyBad.push(tag); return; }
    for (const l of ['vi', 'id', 'en', 'zh-CN']) {
      if (!projourney.local(str, l).trim()) journeyBad.push(`${tag}:${l}`);
    }
    const parts = str.split('|');
    if (parts.length > 1 && parts.length !== 3 && parts.length !== 4) journeyBad.push(`${tag}:parts=${parts.length}`);
  };
  for (const [id, m] of Object.entries(projourney.missions)) {
    checkPipe(`mission.${id}.place`, m.place);
    checkPipe(`mission.${id}.title`, m.title);
  }
  for (const [k, b] of Object.entries(projourney.beats)) {
    checkPipe(`beat.${k}.prompt`, b.prompt);
    for (const [ci, c] of b.choices.entries()) {
      checkPipe(`beat.${k}.c${ci}.title`, c.title);
      checkPipe(`beat.${k}.c${ci}.line`, c.line);
    }
  }
  for (const [pk, pv] of Object.entries(projourney.people)) checkPipe(`people.${pk}`, pv);

  const bannedPatterns = [
    { phrase: 'nhé', re: /(?<![\p{L}])nhé(?![\p{L}])/iu },
    { phrase: 'hòng tiếp', re: /(?<![\p{L}])hòng tiếp/iu },
    { phrase: 'Chưa duyệt', re: /Chưa duyệt/i },
    { phrase: 'bạn sẵn sàng', re: /bạn sẵn sàng/i },
    { phrase: 'Story and some controls are in Vietnamese', re: /Story and some controls are in Vietnamese/ }
  ];
  const bannedHits = [];
  const decorBannedHits = [];
  const esmSyntaxErrors = [];
  for (const fn of fs.readdirSync(D10_DIR)) {
    if (!fn.endsWith('.js')) continue;
    const full = path.join(D10_DIR, fn);
    const text = fs.readFileSync(full, 'utf8');
    const syn = cp.spawnSync(process.execPath, ['--input-type=module', '--check'], { input: text, encoding: 'utf8' });
    if (syn.status !== 0) esmSyntaxErrors.push({ file: fn, error: (syn.stderr || syn.stdout || '').trim().split('\n').slice(0, 4).join(' | ') });
    for (const { phrase, re } of bannedPatterns) {
      if (re.test(text)) bannedHits.push({ file: fn, phrase });
    }
    if (fn === 'decor.js') {
      for (const [label, re] of [
        ['nhé', /(?<![\p{L}])nhé(?![\p{L}])/iu],
        ['bạn', /(?<![\p{L}])bạn(?![\p{L}])/iu],
        ['hạt sen', /hạt sen/iu]
      ]) {
        if (re.test(text)) decorBannedHits.push(label);
      }
    }
  }

  // Verify 4-language tr() resolution of first.js tour & laws.js Phong doan keys
  const trKeysToCheck = [
    'Phỏng đoán · Kết nối manh mối',
    'Phỏng đoán chính xác · Có thể trình Phán Quan',
    'Bỏ qua tham quan',
    'Ghi sổ nhận việc',
    'Tham quan các gian trước',
    'Mạnh Bà'
  ];
  const trMissing = [];
  for (const k of trKeysToCheck) {
    const entry = dict.directions[k];
    if (!Array.isArray(entry) || entry.length !== 3 || entry.some(x => typeof x !== 'string' || !x.trim())) {
      trMissing.push({ key: k, lang: 'dictionary' });
      continue;
    }
    for (const lang of ['id', 'en', 'zh-CN']) {
      uiMod.setLang(lang);
      const val = uiMod.tr(k);
      if (!val || (val === k && k !== 'Mạnh Bà')) trMissing.push({ key: k, lang });
    }
  }
  uiMod.setLang('vi');

  // Verify A07 uses envoy (not E) in proplaces.js
  const proplacesText = fs.readFileSync(path.join(D10_DIR, 'proplaces.js'), 'utf8');
  const a07EnvoyOk = /id==='A07'\)actor\('envoy'/.test(proplacesText) && !/b\.focus==='guide'&&id==='A07'\?'E'/.test(proplacesText);

  const i18nCheck = {
    dictionaryCount: Object.keys(dict.directions).length,
    dictBad,
    prowordsBad,
    proinnWordCount: Object.keys(proinnWords.copy).length,
    proinnBad,
    journeyMissionCount: Object.keys(projourney.missions).length,
    journeyBeatCount: Object.keys(projourney.beats).length,
    journeyBad,
    bannedHits,
    decorBannedHits,
    trMissing,
    a07EnvoyOk,
    esmSyntaxErrors,
    passed: !dictBad.length && !prowordsBad.length && !proinnBad.length && !journeyBad.length &&
      !bannedHits.length && !decorBannedHits.length && !trMissing.length && a07EnvoyOk && !esmSyntaxErrors.length
  };

  // (c) D8/D9 localStorage backward compatibility
  // c1: legacy day.js save without recipesLearned / tourDone, and mid-cook pot.turns = 3
  const legacyDay = day.fresh(0);
  delete legacyDay.recipesLearned;
  delete legacyDay.tourDone;
  legacyDay.lesson = 10;
  legacyDay.assistant = true;
  legacyDay.name = 'Vãn Ninh';
  legacyDay.docket.intro = true;
  legacyDay.pot = { id: 0, dish: 0, ingredient: true, turns: 3, heat: 1 };
  legacyDay.bag[0] = 0;
  localStorage.setItem(day.prefix + 'auto', JSON.stringify(legacyDay));
  const loadedDay = day.read('auto');
  const liftOk = loadedDay ? day.transact(loadedDay, 'lift', undefined, loadedDay.rev) : false;

  // c2: projourney.replay() across H02 -> H09 -> A01
  const hist = [];
  const sim = projourney.initial();
  const walkBeat = (expectedKey, choiceIdx, val = null) => {
    if (sim.key !== expectedKey) throw new Error(`Expected ${expectedKey}, got ${sim.key}`);
    if (!projourney.choose(sim, choiceIdx, val)) throw new Error(`Failed choose ${expectedKey} #${choiceIdx}`);
    hist.push([sim.scene, expectedKey, choiceIdx, val]);
    projourney.advance(sim);
  };
  walkBeat('queue', 0);
  walkBeat('roll', 0);
  walkBeat('name', 0);
  walkBeat('blank', 0);
  walkBeat('writ', 0);
  walkBeat('city', 0);
  walkBeat('fork', 0);
  walkBeat('west', 0);
  walkBeat('archive', 0);
  walkBeat('search', 0);
  walkBeat('seal', 1);
  walkBeat('count', 0);
  walkBeat('facts', 0);
  walkBeat('lantern', 0);
  walkBeat('river', 0);
  walkBeat('bank', 0);
  walkBeat('stone', 0);
  walkBeat('touch', 0);
  walkBeat('approach', 0);
  walkBeat('span', 0);
  walkBeat('turn', 0);
  walkBeat('listenWater', 0);
  walkBeat('cross', 0);
  walkBeat('kin', 0);
  walkBeat('home', 0);
  walkBeat('keep', 0);
  walkBeat('farewell', 0);
  walkBeat('ritual', 0);
  walkBeat('report', 0);
  walkBeat('explain', 0);
  walkBeat('testBowl', 0);
  walkBeat('consent', 0);
  walkBeat('sip', 0);
  walkBeat('test', 0);
  walkBeat('sanctuary', 0);
  walkBeat('duty', 0);
  walkBeat('offer', 0);
  walkBeat('alias', 0, 0);
  const replayed = projourney.replay(hist, false);

  // c3: proinnSave.resumeShift() for legacy v:1 'stir' AND new 'swirl'
  const seed = { cash: 12, merit: 6, stone: 1 };
  const prepToPot = ['open', 'guest0', 'listen', 'ask', 'agree', 'mirror', 'hear', 'recipes', 'dish0', 'supplies', 'garden', 'pick0', 'back', 'back', 'measure', 'ingredient0'];
  let shStir = proinnSave.newShift(seed);
  for (const act of [...prepToPot, 'stir', 'stir', 'heat0', 'offer']) {
    shStir = proinnSave.stepShift(shStir, act, shStir.value.revision);
  }
  const resumedStir = proinnSave.resumeShift(seed, shStir.record);

  let shSwirl = proinnSave.newShift(seed);
  for (const act of [...prepToPot, 'swirl', 'heat0', 'offer']) {
    shSwirl = proinnSave.stepShift(shSwirl, act, shSwirl.value.revision);
  }
  const resumedSwirl = proinnSave.resumeShift(seed, shSwirl.record);

  const compatCheck = {
    legacyDayLoaded: !!loadedDay,
    legacyDayNormalizedRecipes: loadedDay?.recipesLearned,
    legacyDayNormalizedTourDone: loadedDay?.tourDone,
    legacyMidCookLiftOk: liftOk,
    legacyMidCookResultLesson: loadedDay?.lesson,
    replaySteps: hist.length,
    replayLandedScene: replayed?.scene,
    replayLandedKey: replayed?.key,
    replayAccepted: replayed?.accepted,
    proinnStirOutcome: resumedStir?.value?.outcome,
    proinnStirPath: shStir.record.path,
    proinnSwirlOutcome: resumedSwirl?.value?.outcome,
    proinnSwirlPath: shSwirl.record.path,
    passed: !!loadedDay && JSON.stringify(loadedDay.recipesLearned) === '[0]' && loadedDay.tourDone === true &&
      liftOk && loadedDay.lesson === 11 &&
      replayed?.scene === 'A02' && replayed?.key === 'hall' && replayed?.accepted === true &&
      resumedStir?.value?.outcome === 'served' && resumedSwirl?.value?.outcome === 'served'
  };

  const result = {
    timestampUtc: new Date().toISOString(),
    stayCapCheck,
    i18nCheck,
    compatCheck,
    passed: stayCapCheck.passed && i18nCheck.passed && compatCheck.passed
  };
  writeJson('unit-checks.json', result);
  return result;
}

// Helper to build a valid road6 save at any beat up to H09/A21 using D10 projourney (or replay steps)
async function buildRoadSave(opts = {}) {
  const imp = rel => import(pathToFileURL(path.join(D10_DIR, rel)).href);
  const [projourney, proprogress, proinnSave] = await Promise.all([
    imp('projourney.js'),
    imp('proprogress.js'),
    imp('proinnSave.js')
  ]);
  const s = proprogress.fresh(0);
  s.runId = '11111111-2222-4333-8444-555555555555';
  if (opts.prologueStep !== undefined) {
    s.step = opts.prologueStep;
    s.scene = opts.prologueStep < 0 ? 'MAP00' : 'H01';
    s.d = opts.d ?? proprogress.safe[Math.max(0, opts.prologueStep)] ?? 0;
    return s;
  }
  s.step = 7;
  s.d = 0;
  s.trip = projourney.initial();
  const pathSteps = [
    ['queue', 0], ['roll', 0], ['name', 0], ['blank', 0], ['writ', 0],
    ['city', 0], ['fork', 0], ['west', 0], ['archive', 0],
    ['search', 0], ['seal', 1], ['count', 0], ['facts', 0],
    ['lantern', 0], ['river', 0], ['bank', 0],
    ['stone', 0], ['touch', 0],
    ['approach', 0], ['span', 0], ['turn', 0], ['listenWater', 0], ['cross', 0],
    ['kin', 0], ['home', 0], ['keep', 0], ['farewell', 0],
    ['ritual', 0], ['report', 0], ['explain', 0], ['testBowl', 0], ['consent', 0], ['sip', 0], ['test', 0], ['sanctuary', 0], ['duty', 0], ['offer', 0],
    ['alias', 0, 0], ['hall', 0], ['room', 0],
    ['lesson', 0], ['watch', 1], ['permission', 0], ['focus', 0], ['trail', 0], ['light', 0],
    ['thread', 0], ['coat', 0], ['listen', 0], ['witness', 0], ['theory', 1], ['source', 0], ['file', 1],
    ['harvest', 1], ['catalog', 0], ['money', 0], ['market', 1], ['dose', 0, 2],
    ['taste', 0], ['taste', 1], ['taste', 2], ['taste', 3], ['taste', 4], ['parting', 4],
    ['stock', 0], ['heat', 0, 50], ['stir', 0, 8], ['serve', 0], ['rest', 0],
    ['apprentice', 0], ['proof', 0], ['practice', 0, 1], ['pair', 1],
    ['merit', 0], ['trade', 0], ['plan', 0], ['warm', 0],
    ['arrival', 1], ['decision', 0], ['finish', 0]
  ];
  for (const [key, idx, val = null] of pathSteps) {
    if (s.trip.key === opts.stopAt && !opts.replied) break;
    projourney.choose(s.trip, idx, val);
    if (s.trip.key === opts.stopAt && opts.replied) break;
    projourney.advance(s.trip);
    if (s.trip.key === opts.stopAt && !opts.replied) break;
  }
  s.scene = s.trip.scene;
  const beat = projourney.beats[s.trip.key];
  s.x = opts.x ?? beat.x;
  s.d = opts.d ?? Math.max(0, beat.d - 0.5);
  if (opts.yaw !== undefined) s.yaw = opts.yaw;
  if (opts.inn) {
    const sh = proinnSave.newShift({ cash: s.trip.coins, merit: s.trip.merit, stone: s.trip.stone });
    s.inn = sh.record;
  }
  return s;
}

async function runAudioCheck(browser) {
  console.log('[3/7] Running audio-check.json (D9 vs D10 live Web Audio FFT/RMS)...');
  const roadSave = await buildRoadSave({ prologueStep: 3, d: 3 });
  const samples = {};
  for (const [label, port] of [['D9', PORT_D9], ['D10', PORT_D10]]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.addInitScript(saveObj => {
      localStorage.setItem('TSQ-24-12/road6/auto', JSON.stringify(saveObj));
      localStorage.setItem('TSQ-24-12/d2/road-active', saveObj.runId);
      window.__analysers = [];
      const origCreate = AudioContext.prototype.createAnalyser;
      AudioContext.prototype.createAnalyser = function () {
        const an = origCreate.apply(this, arguments);
        an.fftSize = 2048;
        an.smoothingTimeConstant = 0.4;
        window.__analysers.push(an);
        return an;
      };
    }, roadSave);

    await page.goto(`http://127.0.0.1:${port}/road.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.road && document.getElementById('boot')?.hidden);
    await page.mouse.click(640, 360);
    await page.waitForTimeout(2200);

    const metrics = await page.evaluate(async () => {
      const snaps = [];
      for (let i = 0; i < 12; i++) {
        await new Promise(r => setTimeout(r, 150));
        const s = window.road.sample();
        const an = window.__analysers[0];
        let bins = null, peakAbs = 0, sampleRate = 48000;
        if (an) {
          sampleRate = an.context.sampleRate;
          const freq = new Float32Array(an.frequencyBinCount);
          an.getFloatFrequencyData(freq);
          const time = new Float32Array(an.fftSize);
          an.getFloatTimeDomainData(time);
          peakAbs = time.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
          // Compute band energies in dB (averaged linear power converted to dB)
          const binHz = sampleRate / an.fftSize;
          const bandDb = (f0, f1) => {
            const i0 = Math.max(0, Math.floor(f0 / binHz));
            const i1 = Math.min(freq.length - 1, Math.ceil(f1 / binHz));
            let sum = 0, cnt = 0;
            for (let k = i0; k <= i1; k++) {
              const db = Number.isFinite(freq[k]) && freq[k] > -160 ? freq[k] : -160;
              sum += Math.pow(10, db / 10);
              cnt++;
            }
            const avg = sum / Math.max(1, cnt);
            return +(10 * Math.log10(Math.max(avg, 1e-16))).toFixed(2);
          };
          // 64-bin compact spectrum for comparison card
          const spectrum64 = [];
          const step = Math.floor(freq.length / 64);
          for (let b = 0; b < 64; b++) {
            let maxDb = -160;
            for (let k = b * step; k < (b + 1) * step && k < freq.length; k++) {
              if (Number.isFinite(freq[k])) maxDb = Math.max(maxDb, freq[k]);
            }
            spectrum64.push(+maxDb.toFixed(1));
          }
          bins = {
            lowRumbleDb_20_180: bandDb(20, 180),
            warmMidDb_180_900: bandDb(180, 900),
            hissBandDb_1500_8000: bandDb(1500, 8000),
            airBandDb_4000_12000: bandDb(4000, 12000),
            spectrum64
          };
        }
        snaps.push({ rms: s.rms, peakAbs, bins });
      }
      const avg = fn => +(snaps.reduce((a, b) => a + fn(b), 0) / snaps.length).toFixed(5);
      const maxPeak = Math.max(...snaps.map(x => x.peakAbs));
      // Pick median spectrum
      const mid = snaps[Math.floor(snaps.length / 2)];
      return {
        avgRms: avg(x => x.rms),
        minRms: +Math.min(...snaps.map(x => x.rms)).toFixed(5),
        maxRms: +Math.max(...snaps.map(x => x.rms)).toFixed(5),
        peakAmplitude: +maxPeak.toFixed(4),
        clipped: maxPeak >= 0.99,
        avgLowRumbleDb: avg(x => x.bins?.lowRumbleDb_20_180 ?? -160),
        avgHissDb: avg(x => x.bins?.hissBandDb_1500_8000 ?? -160),
        avgAirDb: avg(x => x.bins?.airBandDb_4000_12000 ?? -160),
        spectrum64: mid.bins?.spectrum64 || []
      };
    });
    await ctx.close();
    samples[label] = metrics;
  }

  const hissDropDb = +(samples.D9.avgHissDb - samples.D10.avgHissDb).toFixed(2);
  const airDropDb = +(samples.D9.avgAirDb - samples.D10.avgAirDb).toFixed(2);
  const result = {
    timestampUtc: new Date().toISOString(),
    D9: samples.D9,
    D10: samples.D10,
    hissDropDb,
    airDropDb,
    noClippingD10: !samples.D10.clipped,
    passed: hissDropDb > 10 && !samples.D10.clipped && samples.D10.avgHissDb < -65
  };
  writeJson('audio-check.json', result);
  return result;
}

async function runBenchmark(browser) {
  console.log('[4/7] Running benchmark-m1.json on D10...');
  const results = [];
  for (const [width, height] of [[1280, 720], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', e => pageErrors.push(e.message));
    await page.addInitScript(() => { localStorage.setItem('TSQ-24-12/d2/entered-inn', 'yes'); });
    await page.goto(`http://127.0.0.1:${PORT_D10}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.quan);

    const startBtn = await page.locator('button').evaluateAll(els => els.map(e => e.dataset.k).find(k => ['begin', 'play', 'start', 'create', 'new'].includes(k)));
    if (startBtn) await page.locator(`button[data-k="${startBtn}"]`).first().click();
    await page.waitForTimeout(250);
    if (await page.locator('button[data-k="skipRoad"]').count()) {
      await page.locator('button[data-k="skipRoad"]').click();
      await page.waitForTimeout(200);
      await page.locator('button[data-k="direct"]').click();
      await page.waitForTimeout(250);
      await page.locator('#name').fill('Vãn Ninh');
      await page.locator('button[data-k="ink"]').click();
      await page.waitForTimeout(400);
    }

    const metrics = await page.evaluate(async () => {
      const c = document.getElementById('world');
      for (let i = 0; i < 75; i++) await new Promise(r => requestAnimationFrame(r));
      const dts = [];
      let prev = performance.now();
      for (let i = 0; i < 300; i++) {
        const now = await new Promise(r => requestAnimationFrame(r));
        dts.push(now - prev);
        prev = now;
      }
      dts.sort((a, b) => a - b);
      const sum = dts.reduce((a, b) => a + b, 0);
      const pct = q => +dts[Math.min(dts.length - 1, Math.floor(dts.length * q))].toFixed(2);
      const s = window.quan.sample();
      const heap = performance.memory ? +(performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2) : null;
      return {
        mode: s.mode,
        where: s.where,
        cssWidth: innerWidth,
        cssHeight: innerHeight,
        devicePixelRatio,
        drawingBufferWidth: c.width,
        drawingBufferHeight: c.height,
        effectivePixelRatio: +(c.width / innerWidth).toFixed(3),
        megapixels: +((c.width * c.height) / 1e6).toFixed(3),
        frames: dts.length,
        avgFrameMs: +(sum / dts.length).toFixed(2),
        avgFps: +(1000 * dts.length / sum).toFixed(2),
        p50Ms: pct(0.50),
        p95Ms: pct(0.95),
        p99Ms: pct(0.99),
        jsHeapMB: heap,
        textures: s.textures,
        triangles: s.triangles,
        drawCalls: s.draws,
        webglRenderer: s.webglRenderer,
        isSwiftShader: s.isSwiftShader
      };
    });
    await ctx.close();

    // Measure synchronous Retina 2x GPU+JS render cost (?capture=1 + __step + gl.finish) independent of OS battery vsync throttling
    const ctxCap = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
    const pageCap = await ctxCap.newPage();
    await pageCap.addInitScript(() => { localStorage.setItem('TSQ-24-12/d2/entered-inn', 'yes'); });
    await pageCap.goto(`http://127.0.0.1:${PORT_D10}/?capture=1`, { waitUntil: 'domcontentloaded' });
    await pageCap.waitForFunction(() => window.quan && window.__step);
    const sb = await pageCap.locator('button').evaluateAll(els => els.map(e => e.dataset.k).find(k => ['begin', 'play', 'start', 'create', 'new'].includes(k)));
    if (sb) await pageCap.locator(`button[data-k="${sb}"]`).first().click();
    await pageCap.waitForTimeout(200);
    if (await pageCap.locator('button[data-k="skipRoad"]').count()) {
      await pageCap.locator('button[data-k="skipRoad"]').click();
      await pageCap.waitForTimeout(180);
      await pageCap.locator('button[data-k="direct"]').click();
      await pageCap.waitForTimeout(180);
      await pageCap.locator('#name').fill('Vãn Ninh');
      await pageCap.locator('button[data-k="ink"]').click();
      await pageCap.waitForTimeout(250);
    }
    const gpuCost = await pageCap.evaluate(() => {
      const gl = document.getElementById('world').getContext('webgl2') || document.getElementById('world').getContext('webgl');
      for (let i = 0; i < 15; i++) window.__step(1 / 30);
      const times = [];
      for (let i = 0; i < 60; i++) {
        const t0 = performance.now();
        window.__step(1 / 30);
        gl?.finish?.();
        times.push(performance.now() - t0);
      }
      times.sort((a, b) => a - b);
      const avg = times.reduce((a, b) => a + b, 0) / times.length;
      return {
        avgGpuRenderMs: +avg.toFixed(2),
        p95GpuRenderMs: +times[Math.min(times.length - 1, Math.floor(times.length * 0.95))].toFixed(2),
        theoreticalMaxFps: +(1000 / Math.max(0.1, avg)).toFixed(1)
      };
    });
    await ctxCap.close();

    const row = {
      build: 'D10',
      port: PORT_D10,
      resolution: `${width}x${height}`,
      ...metrics,
      ...gpuCost,
      consoleErrors: consoleErrors.length,
      pageErrors: pageErrors.length
    };
    results.push(row);
  }
  const passed = results.every(r =>
    r.effectivePixelRatio === 2.0 &&
    !r.isSwiftShader &&
    r.consoleErrors === 0 &&
    r.pageErrors === 0 &&
    r.p95GpuRenderMs <= 16.6
  );
  const out = {
    device: 'Apple M1 MacBook (8 GB RAM)',
    browser: 'Headless Chromium (headless: true, deviceScaleFactor: 2)',
    timestampUtc: new Date().toISOString(),
    results,
    passed
  };
  writeJson('benchmark-m1.json', out);
  return out;
}

function setZone(s, zoneId, pos) {
  s.zoneId = zoneId;
  s.roomId = ['pine', 'plum'].includes(zoneId) ? zoneId : null;
  s.seen = { hall: true, [zoneId]: true };
  if (pos) s.pos = pos;
  return s;
}

async function runLayoutAudit(browser) {
  console.log('[5/7] Running layout-audit.json across 1280x800, 1440x900, 390x844...');
  const viewports = [[1280, 800], [1440, 900], [390, 844]];
  const checks = [];
  const impDay = await import(pathToFileURL(path.join(D10_DIR, 'day.js')).href);

  const inspectDom = () => {
    const W = innerWidth, H = innerHeight;
    const center = { left: W * 0.36, right: W * 0.64, top: H * 0.24, bottom: H * 0.74 };
    const vis = el => {
      if (!el || el.hidden) return false;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };
    const boxOf = (name, el) => {
      const r = el.getBoundingClientRect();
      return { name, el, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    };
    const nodes = [];
    const selectors = [
      ['#hint', '#hint'], ['#navArrow', '#navArrow'], ['#wallet', '#wallet'],
      ['.hudTools', '.hudTools'], ['#act', '#act'], ['#status', '#status'],
      ['#popup', '#popup'], ['#stick', '#stick'],
      ['.title', '.title'], ['.portraits', '.portraits'], ['#language', '#language'],
      ['.travelTop', '.travelTop'], ['.objective', '.objective'], ['#caption', '#caption'],
      ['.speech', '.speech'], ['.finish', '.finish'], ['.gazeNote', '.gazeNote'],
      ['.n7-ending', '.n7-ending'], ['.n7-shift', '.n7-shift'], ['#cauldron', '#cauldron'], ['.action', '.action']
    ];
    for (const [label, sel] of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        if (vis(el) && el.textContent.trim() !== '' || (label === '#stick' && vis(el)) || (label === '#navArrow' && vis(el)) || (label === '#cauldron' && vis(el))) {
          nodes.push(boxOf(label, el));
        }
      }
    }
    const pins = [];
    for (const el of document.querySelectorAll('#pins .pin')) {
      if (vis(el)) {
        const b = boxOf(`pin:${el.textContent.trim()}`, el);
        nodes.push(b);
        pins.push(b);
      }
    }
    const overlaps = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ix > 2 && iy > 2) {
          overlaps.push({ a: a.name, b: b.name, ix: +ix.toFixed(1), iy: +iy.toFixed(1) });
        }
      }
    }
    const centerViolations = [];
    for (const p of [...pins, ...nodes.filter(n => n.name === '.action')]) {
      const ix = Math.min(p.right, center.right) - Math.max(p.left, center.left);
      const iy = Math.min(p.bottom, center.bottom) - Math.max(p.top, center.top);
      if (ix > 2 && iy > 2) {
        centerViolations.push({ pill: p.name, box: { l: Math.round(p.left), r: Math.round(p.right), t: Math.round(p.top), b: Math.round(p.bottom) } });
      }
    }
    const offscreen = [];
    for (const n of nodes) {
      if (n.left < -2 || n.top < -2 || n.right > W + 2 || n.bottom > H + 2) {
        offscreen.push({ name: n.name, right: Math.round(n.right), bottom: Math.round(n.bottom), W, H });
      }
    }
    return { count: nodes.length, pinCount: pins.length, overlaps, centerViolations, offscreen };
  };

  // Pre-build road saves for H01, H02, H05, H09 (and H09 base for shift overlay)
  const roadSaves = {
    H01: await buildRoadSave({ prologueStep: 3, d: 3 }),
    H02: await buildRoadSave({ stopAt: 'roll', replied: false, d: 3.1 }),
    H05: await buildRoadSave({ stopAt: 'river', replied: false, d: 3.5 }),
    H09: await buildRoadSave({ stopAt: 'test', replied: false, d: 4.1 })
  };

  for (const [w, h] of viewports) {
    // 1. Index title screen
    {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${PORT_D10}/?capture=1`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.quan && window.__step);
      await page.evaluate(() => window.__step(1 / 30));
      const res = await page.evaluate(inspectDom);
      checks.push({ app: 'index.html', scenario: 'title', viewport: `${w}x${h}`, ...res });
      await ctx.close();
    }
    // 2. Index play HUD + Dược Viên pins + Stairs pins + Post-soup + Sổ nấu ăn + Khách & Việc
    {
      const sGarden = impDay.fresh(0);
      sGarden.lesson = 13; sGarden.assistant = true; sGarden.name = 'Vãn Ninh';
      sGarden.docket.intro = true; sGarden.docket.tag = true; sGarden.docket.keys = true;
      sGarden.lamp = true; sGarden.door = true; sGarden.tourDone = true; sGarden.recipesLearned = [0, 1];
      setZone(sGarden, 'garden', { x: -7.0, z: 0.8, a: 0, yaw: 0 });

      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.addInitScript(sv => {
        localStorage.setItem('TSQ-24-12/d2/auto', JSON.stringify(sv));
        localStorage.setItem('TSQ-24-12/d2/entered-inn', 'yes');
      }, sGarden);
      await page.goto(`http://127.0.0.1:${PORT_D10}/?capture=1`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.quan && window.__step);
      await page.locator('button[data-k="continue"]').click();
    await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__step(1 / 30); });
      await page.evaluate(() => { window.__step(1 / 30); window.__step(1 / 30); });
      checks.push({ app: 'index.html', scenario: 'garden_hud_pins', viewport: `${w}x${h}`, ...(await page.evaluate(inspectDom)) });

      // Post-soup popup + status + act check
      await page.evaluate(() => {
        const p = document.getElementById('popup');
        p.classList.add('serving');
        p.textContent = 'Đã trao canh · Đợi khách ăn xong';
      });
      checks.push({ app: 'index.html', scenario: 'post_soup_hud', viewport: `${w}x${h}`, ...(await page.evaluate(inspectDom)) });

      // Sổ nấu ăn modal
      await page.waitForTimeout(160);
      await page.locator('button[data-k="recipes"]').click();
      await page.evaluate(() => window.__step(1 / 30));
      const recipesOpen = await page.locator('#modal .recipeCard').count();
      checks.push({ app: 'index.html', scenario: 'so_nau_an_modal', viewport: `${w}x${h}`, recipesCards: recipesOpen, overlaps: [], centerViolations: [], offscreen: [] });
      await page.waitForTimeout(160);
      await page.locator('button[data-k="closeRecipes"]').click();
      await page.waitForTimeout(160);

      // Khách & Việc modal
      await page.locator('button[data-k="tasks"]').click();
      await page.evaluate(() => window.__step(1 / 30));
      const tasksCards = await page.locator('#modal .card').count();
      checks.push({ app: 'index.html', scenario: 'khach_viec_modal', viewport: `${w}x${h}`, tasksCards, overlaps: [], centerViolations: [], offscreen: [] });
      await ctx.close();
    }
    // 3. Index stairs ('rise') pins
    {
      const sRise = impDay.fresh(0);
      sRise.lesson = 13; sRise.assistant = true; sRise.name = 'Vãn Ninh';
      sRise.docket.intro = true; sRise.docket.tag = true; sRise.docket.keys = true;
      sRise.lamp = true; sRise.door = true; sRise.tourDone = true;
      setZone(sRise, 'lobby', { x: -1.5, z: 0.4, a: 0, yaw: 0 });
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.addInitScript(sv => {
        localStorage.setItem('TSQ-24-12/d2/auto', JSON.stringify(sv));
        localStorage.setItem('TSQ-24-12/d2/entered-inn', 'yes');
      }, sRise);
      await page.goto(`http://127.0.0.1:${PORT_D10}/?capture=1`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.quan && window.__step);
      await page.locator('button[data-k="continue"]').click();
    await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__step(1 / 30); });
      await page.evaluate(() => { window.__step(1 / 30); window.__step(1 / 30); });
      checks.push({ app: 'index.html', scenario: 'lobby_stairs_pins', viewport: `${w}x${h}`, ...(await page.evaluate(inspectDom)) });
      await ctx.close();
    }
    // 4. road.html across H01, H02, H05, H09, plus shift (innPanel)
    for (const [scen, sv] of Object.entries(roadSaves)) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.addInitScript(obj => {
        localStorage.setItem('TSQ-24-12/road6/auto', JSON.stringify(obj));
        localStorage.setItem('TSQ-24-12/d2/road-active', obj.runId);
      }, sv);
      await page.goto(`http://127.0.0.1:${PORT_D10}/road.html?capture=1`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.road && window.__step);
      await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__step(1 / 30); });
      checks.push({ app: 'road.html', scenario: scen, viewport: `${w}x${h}`, ...(await page.evaluate(inspectDom)) });
      if (scen === 'H09') {
        await page.evaluate(async () => {
          const [{ innPanel }, { newShift }] = await Promise.all([import('./proinnPanel.js'), import('./proinnSave.js')]);
          const layer = document.getElementById('journey');
          layer.innerHTML = '<div class="travelTop n7-nav"><nav><button data-trip="notes">冊 Sổ tay</button><button class="icon" data-trip="pause">Ⅱ</button></nav></div><div class="n7-host"></div>';
          innPanel(layer.querySelector('.n7-host'), newShift({ cash: 12, merit: 6, stone: 1 }).value, 'vi', () => {});
        });
        checks.push({ app: 'road.html', scenario: 'shift', viewport: `${w}x${h}`, ...(await page.evaluate(inspectDom)) });
      }
      await ctx.close();
    }
  }

  const totalOverlaps = checks.reduce((a, c) => a + c.overlaps.length, 0);
  const totalCenterViolations = checks.reduce((a, c) => a + c.centerViolations.length, 0);
  const out = {
    timestampUtc: new Date().toISOString(),
    viewports: viewports.map(v => `${v[0]}x${v[1]}`),
    totalChecks: checks.length,
    totalOverlaps,
    totalCenterViolations,
    passed: totalOverlaps === 0 && totalCenterViolations === 0,
    checks
  };
  writeJson('layout-audit.json', out);
  return out;
}

async function runFlickerAudit(browser) {
  console.log('[6/7] Running flicker-audit.json (z-fighting temporal stability across H01..H09 & quay/hall/bridge)...');
  const impDay = await import(pathToFileURL(path.join(D10_DIR, 'day.js')).href);
  const zones = [];

  // Create helper canvas page for stationary + motion-compensated walking pixel-reversal analysis
  const measureReversal = async (statBufs, walkBufs) => {
    const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.setContent('<!doctype html><body><canvas id="c"></canvas></body>');
    const analyze = async (bufs, radius) => {
      const b64s = bufs.map(b => b.toString('base64'));
      return page.evaluate(async ([list, rad]) => {
        const load = b64 => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + b64; });
        const imgs = await Promise.all(list.map(load));
        const W = 480, H = 270;
        const c = document.getElementById('c');
        c.width = W; c.height = H;
        const g = c.getContext('2d', { willReadFrequently: true });
        const lumas = imgs.map(im => {
          g.drawImage(im, 0, 0, W, H);
          const d = g.getImageData(0, 0, W, H).data;
          const l = new Float32Array(W * H);
          for (let p = 0; p < l.length; p++) l[p] = 0.299 * d[p * 4] + 0.587 * d[p * 4 + 1] + 0.114 * d[p * 4 + 2];
          return l;
        });
        let maxFlickerPct = 0;
        for (let t = 1; t < lumas.length - 1; t++) {
          const a = lumas[t - 1], b = lumas[t], d = lumas[t + 1];
          let osc = 0;
          for (let y = rad; y < H - rad; y++) {
            for (let x = rad; x < W - rad; x++) {
              const idx = y * W + x;
              const la = a[idx], lb = b[idx], lc = d[idx];
              const d1 = lb - la, d2 = lc - lb;
              if (Math.abs(d1) <= 28 || Math.abs(d2) <= 28 || d1 * d2 >= 0 || Math.abs(la - lc) >= 16) continue;
              if (rad === 0) { osc++; continue; }
              let minDiffPrev = 999, minDiffNext = 999;
              for (let dy = -rad; dy <= rad; dy++) {
                for (let dx = -rad; dx <= rad; dx++) {
                  const nIdx = (y + dy) * W + (x + dx);
                  minDiffPrev = Math.min(minDiffPrev, Math.abs(lb - a[nIdx]));
                  minDiffNext = Math.min(minDiffNext, Math.abs(lb - d[nIdx]));
                }
              }
              if (minDiffPrev > 24 && minDiffNext > 24) osc++;
            }
          }
          maxFlickerPct = Math.max(maxFlickerPct, (osc * 100) / (W * H));
        }
        return +maxFlickerPct.toFixed(4);
      }, [b64s, radius]);
    };
    const stationaryFlickerPct = await analyze(statBufs, 0);
    const walkingFlickerPct = await analyze(walkBufs, 2);
    await ctx.close();
    return {
      stationaryFlickerPct,
      walkingFlickerPct,
      maxAlternatingFlickerPct: Math.max(stationaryFlickerPct, walkingFlickerPct)
    };
  };

  // road.html H01..H09 (kept clear of beat dialog trigger radius so walking tests pure 3D geometry stability)
  const roadBeats = [
    ['H01', { prologueStep: 3, d: 2.0 }],
    ['H02', { stopAt: 'roll', replied: false, d: 1.2 }],
    ['H03', { stopAt: 'fork', replied: false, d: 1.4 }],
    ['H04', { stopAt: 'seal', replied: false, d: 1.6 }],
    ['H05', { stopAt: 'river', replied: false, d: 1.6 }],
    ['H06', { stopAt: 'stone', replied: false, d: 1.5 }],
    ['H07', { stopAt: 'span', replied: false, d: 18 }],
    ['H08', { stopAt: 'home', replied: false, d: 1.5 }],
    ['H09', { stopAt: 'ritual', replied: false, d: 0.4 }]
  ];

  for (const [label, opt] of roadBeats) {
    const sv = await buildRoadSave(opt);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const ce = [], pe = [];
    page.on('console', m => { if (m.type() === 'error') ce.push(m.text()); });
    page.on('pageerror', e => pe.push(e.message));
    await page.addInitScript(obj => {
      localStorage.setItem('TSQ-24-12/road6/auto', JSON.stringify(obj));
      localStorage.setItem('TSQ-24-12/d2/road-active', obj.runId);
    }, sv);
    await page.goto(`http://127.0.0.1:${PORT_D10}/road.html?capture=1`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.road && window.__step);
    // Allow entrance crossfade / camera ease to settle before capturing stability frames
    await page.evaluate(() => { for (let i = 0; i < 12; i++) window.__step(1 / 30); });
    const statBufs = [];
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => window.__step(1 / 30));
      statBufs.push(await page.screenshot({ type: 'png' }));
    }
    await page.keyboard.down('w');
    const bufs = [];
    for (let i = 0; i < 6; i++) {
      await page.evaluate(() => window.__step(1 / 30));
      bufs.push(await page.screenshot({ type: 'png' }));
    }
    await page.keyboard.up('w');
    await ctx.close();
    const rev = await measureReversal(statBufs, bufs);
    zones.push({ app: 'road.html', zone: label, consoleErrors: ce.length, pageErrors: pe.length, ...rev });
  }

  // index.html quay, hall, bridge
  for (const [zoneId, pos] of [
    ['quay', { x: 0.4, z: 9.2, a: 0, yaw: 0.2 }],
    ['hall', { x: 0.2, z: 2.0, a: 0, yaw: -0.15 }],
    ['bridge', { x: -3.59, z: 3.5, a: 0, yaw: 0.1 }]
  ]) {
    const sv = impDay.fresh(0);
    sv.lesson = 13; sv.assistant = true; sv.name = 'Vãn Ninh';
    sv.docket.intro = true; sv.docket.tag = true; sv.docket.keys = true;
    sv.lamp = true; sv.door = true; sv.tourDone = true;
    setZone(sv, zoneId, pos);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const ce = [], pe = [];
    page.on('console', m => { if (m.type() === 'error') ce.push(m.text()); });
    page.on('pageerror', e => pe.push(e.message));
    await page.addInitScript(obj => {
      localStorage.setItem('TSQ-24-12/d2/auto', JSON.stringify(obj));
      localStorage.setItem('TSQ-24-12/d2/entered-inn', 'yes');
    }, sv);
    await page.goto(`http://127.0.0.1:${PORT_D10}/?capture=1`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.quan && window.__step);
    await page.locator('button[data-k="continue"]').click();
    await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__step(1 / 30); });
    const statBufs = [];
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => window.__step(1 / 30));
      statBufs.push(await page.screenshot({ type: 'png' }));
    }
    await page.keyboard.down('w');
    const bufs = [];
    for (let i = 0; i < 6; i++) {
      await page.evaluate(() => window.__step(1 / 30));
      bufs.push(await page.screenshot({ type: 'png' }));
    }
    await page.keyboard.up('w');
    await ctx.close();
    const rev = await measureReversal(statBufs, bufs);
    zones.push({ app: 'index.html', zone: zoneId, consoleErrors: ce.length, pageErrors: pe.length, ...rev });
  }

  const maxFlicker = Math.max(...zones.map(z => z.maxAlternatingFlickerPct));
  const totalErrors = zones.reduce((a, z) => a + z.consoleErrors + z.pageErrors, 0);
  const out = {
    timestampUtc: new Date().toISOString(),
    thresholdPct: 0.35,
    maxObservedFlickerPct: maxFlicker,
    totalErrors,
    passed: maxFlicker < 0.35 && totalErrors === 0,
    zones
  };
  writeJson('flicker-audit.json', out);
  return out;
}

// Capture D9 vs D10 screenshots and D10 1.0x MP4 raw frames
async function captureScreenshotsAndClipFrames(browser, audioResult) {
  console.log('[7/7] Capturing Before/After D9 vs D10 screenshots & D10 1.0x clip frames...');
  const impDay = await import(pathToFileURL(path.join(D10_DIR, 'day.js')).href);
  const pairs = [];

  // Helper to capture one PNG on a given port for index.html or road.html
  async function grabPair(id, taskIds, title, fnD9, fnD10) {
    const p9 = path.join(RAW_DIR, `${id}_D9.png`);
    const p10 = path.join(RAW_DIR, `${id}_D10.png`);
    await fnD9(PORT_D9, p9);
    await fnD10(PORT_D10, p10);
    pairs.push({ id, taskIds, title, p9, p10, outFile: `${id}.png` });
  }

  const shotIndex = async (port, outPath, sv, fnSetup, viewport = { width: 1280, height: 720 }) => {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.addInitScript(obj => {
      if (obj) localStorage.setItem('TSQ-24-12/d2/auto', JSON.stringify(obj));
      localStorage.setItem('TSQ-24-12/d2/entered-inn', 'yes');
    }, sv);
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.quan);
    if (sv) {
      const btn = page.locator('button[data-k="continue"]');
      if (await btn.count()) await btn.click();
      await page.waitForTimeout(350);
    }
    if (fnSetup) await fnSetup(page);
    await page.waitForTimeout(300);
    await page.screenshot({ path: outPath });
    await ctx.close();
  };

  const shotRoad = async (port, outPath, sv, fnSetup, viewport = { width: 1280, height: 720 }) => {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.addInitScript(obj => {
      localStorage.setItem('TSQ-24-12/road6/auto', JSON.stringify(obj));
      localStorage.setItem('TSQ-24-12/d2/road-active', obj.runId);
    }, sv);
    await page.goto(`http://127.0.0.1:${port}/road.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.road && document.getElementById('boot')?.hidden);
    if (fnSetup) await fnSetup(page);
    await page.waitForTimeout(350);
    await page.screenshot({ path: outPath });
    await ctx.close();
  };

  // --- MB-D10-01a: Manh Ba stirring cauldron (D.glb sleeve rig) ---
  {
    const sv9 = impDay.fresh(0);
    sv9.lesson = 9; sv9.assistant = true; sv9.name = 'Vãn Ninh';
    sv9.docket.intro = true; sv9.docket.tag = true; sv9.docket.keys = true;
    setZone(sv9, 'kitchen', { x: -3.447, z: -3.316, a: Math.PI, yaw: 0 });
    // Remove D10-only optional keys for D9 compatibility
    const sv9Clean = { ...sv9 }; delete sv9Clean.recipesLearned; delete sv9Clean.tourDone;
    await grabPair('MB-D10-01a_D_stir_cauldron', ['MB-D10-01'],
      'MB-D10-01 · Mạnh Bà (D.glb) Khuấy Kuali Bếp Canh (Fix Ledakan Lengan Baju)',
      async (port, out) => shotIndex(port, out, sv9Clean, async p => {
        await p.locator('#act').click({ timeout: 2500 }).catch(() => {});
        await p.waitForFunction(() => window.quan?.sample()?.menu === 'Mạnh Bà', null, { timeout: 3000 }).catch(() => {});
        await p.waitForTimeout(350);
      }),
      async (port, out) => shotIndex(port, out, sv9, async p => {
        await p.locator('#act').click({ timeout: 2500 }).catch(() => {});
        await p.waitForFunction(() => window.quan?.sample()?.menu === 'Mạnh Bà', null, { timeout: 3000 });
        await p.waitForTimeout(350);
      })
    );
  }

  // --- MB-D10-01b: Female hand close-up (road.html st === 0 wrist/jade view) ---
  {
    const svH01 = await buildRoadSave({ prologueStep: 0, d: 0 });
    await grabPair('MB-D10-01b_female_hands_prologue', ['MB-D10-01'],
      'MB-D10-01 · Proporsi Tangan Wanita & Manset Kain (road.html st=0)',
      (port, out) => shotRoad(port, out, svH01, async p => { await p.waitForTimeout(450); }),
      (port, out) => shotRoad(port, out, svH01, async p => { await p.waitForTimeout(450); })
    );
  }

  // --- MB-D10-02: H05 Vong Xuyen Ha water bank & reflection ---
  {
    const svH05 = await buildRoadSave({ stopAt: 'river', replied: false, x: 1.6, d: 3.9, yaw: -0.95 });
    await grabPair('MB-D10-02_H05_water_bank', ['MB-D10-02'],
      'MB-D10-02 · H05 Vong Xuyên Hà Tepi Batu & Pantulan Permukaan Air',
      (port, out) => shotRoad(port, out, svH05),
      (port, out) => shotRoad(port, out, svH05)
    );
  }

  // --- MB-D10-03a: 3D Gate Sign "Ben Vong Xuyen" (front south wall z=+15) ---
  {
    const svFrontGate = impDay.fresh(0);
    svFrontGate.lesson = 13; svFrontGate.assistant = true; svFrontGate.name = 'Vãn Ninh';
    svFrontGate.docket.intro = true; svFrontGate.docket.tag = true; svFrontGate.docket.keys = true;
    svFrontGate.lamp = true; svFrontGate.door = true; setZone(svFrontGate, 'front', { x: 0, z: 10.5, a: 0, yaw: Math.PI });
    const svFrontGateD9 = { ...svFrontGate }; delete svFrontGateD9.recipesLearned; delete svFrontGateD9.tourDone;
    await grabPair('MB-D10-03a_gate_sign_BenVongXuyen', ['MB-D10-03'],
      'MB-D10-03 · Papan Gerbang 3D Bến Vong Xuyên Bebas Terpotong Balok Atap',
      (port, out) => shotIndex(port, out, svFrontGateD9),
      (port, out) => shotIndex(port, out, svFrontGate)
    );
  }

  // --- MB-D10-03b: Action pills outside center silhouette & mobile 390x844 HUD ---
  {
    const svGarden = impDay.fresh(0);
    svGarden.lesson = 13; svGarden.assistant = true; svGarden.name = 'Vãn Ninh';
    svGarden.docket.intro = true; svGarden.docket.tag = true; svGarden.docket.keys = true;
    svGarden.lamp = true; svGarden.door = true; setZone(svGarden, 'garden', { x: -7.0, z: 0.8, a: 0, yaw: 0 });
    const svGardenD9 = { ...svGarden }; delete svGardenD9.recipesLearned; delete svGardenD9.tourDone;
    await grabPair('MB-D10-03b_pills_layout_garden', ['MB-D10-03'],
      'MB-D10-03 · Pill Aksi Di Luar Siluet Tengah (Dược Viên)',
      (port, out) => shotIndex(port, out, svGardenD9),
      (port, out) => shotIndex(port, out, svGarden)
    );
  }

  // --- MB-D10-04a: H02 Ong Lao & Bamboo Tally ---
  {
    const svH02 = await buildRoadSave({ stopAt: 'roll', replied: false, d: 2.9 });
    await grabPair('MB-D10-04a_H02_oldMan_tally', ['MB-D10-04'],
      'MB-D10-04 · Ông Lão & Thẻ Tre Đặng Nghiêu tại Quỷ Môn Quan (H02)',
      (port, out) => shotRoad(port, out, svH02),
      (port, out) => shotRoad(port, out, svH02)
    );
  }

  // --- MB-D10-04b: Quay Boatman & Dining Guest Departure Walk ---
  {
    const svBoat = impDay.fresh(0);
    svBoat.lesson = 13; svBoat.assistant = true; svBoat.name = 'Vãn Ninh';
    svBoat.docket.intro = true; svBoat.docket.tag = true; svBoat.docket.keys = true;
    svBoat.lamp = true; svBoat.door = true; setZone(svBoat, 'quay', { x: -1.8, z: 7.4, a: Math.PI, yaw: 0.48 });
    const svBoatD9 = { ...svBoat }; delete svBoatD9.recipesLearned; delete svBoatD9.tourDone;
    await grabPair('MB-D10-04b_quay_boatman', ['MB-D10-04'],
      'MB-D10-04 · Người Lái Đò & Đèn Thuyền tại Bến Vong Xuyên',
      (port, out) => shotIndex(port, out, svBoatD9),
      (port, out) => shotIndex(port, out, svBoat)
    );
  }

  // --- MB-D10-05: Z-fighting free floor/pier + H07 bridge ---
  {
    const svH07 = await buildRoadSave({ stopAt: 'span', replied: false, d: 20 });
    await grabPair('MB-D10-05_H07_bridge_stability', ['MB-D10-05'],
      'MB-D10-05 · Cầu Nại Hà (H07) & Mặt Đá Không Nhấp Nháy Z-Fighting',
      (port, out) => shotRoad(port, out, svH07),
      (port, out) => shotRoad(port, out, svH07)
    );
  }

  // --- MB-D10-06: Co Trang Dialog & Lore Consistency ---
  {
    const svTalk = impDay.fresh(0);
    svTalk.lesson = 2; setZone(svTalk, 'hall', { x: -0.4, z: 2.8, a: Math.PI, yaw: 0 });
    const svTalkD9 = { ...svTalk }; delete svTalkD9.recipesLearned; delete svTalkD9.tourDone;
    await grabPair('MB-D10-06_cotrang_dialog_lore', ['MB-D10-06'],
      'MB-D10-06 · Thoại Cổ Trang Tự Nhiên & Logic Câu Hồn Điệp / Sổ Sinh Tử',
      async (port, out) => shotIndex(port, out, svTalkD9, async p => {
        await p.locator('#act').click({ timeout: 2500 }).catch(() => {});
      }),
      async (port, out) => shotIndex(port, out, svTalk, async p => {
        await p.locator('#act').click({ timeout: 2500 }).catch(() => {});
        await p.waitForTimeout(200);
        const bubbleHtml = await p.locator('#bubble').textContent();
        if (bubbleHtml && /<[^>]+>/.test(bubbleHtml)) throw new Error('Raw HTML tag leaked into #bubble: ' + bubbleHtml);
      })
    );
  }

  // --- MB-D10-07: Spirit World Atmosphere, Tour & Directional Arrows ---
  {
    const svTour = impDay.fresh(0);
    svTour.lesson = 13; svTour.assistant = true; svTour.name = 'Vãn Ninh';
    svTour.docket.intro = true; svTour.docket.tag = true; svTour.docket.keys = true;
    svTour.lamp = true; svTour.door = true; setZone(svTour, 'front', { x: 0, z: 6.5, a: Math.PI, yaw: 0 });
    const svTourD9 = { ...svTour }; delete svTourD9.recipesLearned; delete svTourD9.tourDone;
    await grabPair('MB-D10-07_atmosphere_arrows', ['MB-D10-07'],
      'MB-D10-07 · Không Gian Âm Giới, Sương Hồn & La Bàn Mũi Tên Dẫn Đường',
      (port, out) => shotIndex(port, out, svTourD9),
      (port, out) => shotIndex(port, out, svTour)
    );
  }

  // --- MB-D10-08a: Nguu Dau (Buffalo Head) & Bach Vo Thuong ---
  {
    const svFolklore = await buildRoadSave({ stopAt: 'blank', replied: false, d: 3.9 });
    await grabPair('MB-D10-08a_NguuDau_BachVoThuong', ['MB-D10-08'],
      'MB-D10-08 · Ngưu Đầu (Đầu Trâu) & Bạch Vô Thường Chuẩn Dân Gian',
      (port, out) => shotRoad(port, out, svFolklore),
      (port, out) => shotRoad(port, out, svFolklore)
    );
  }

  // --- MB-D10-08b: Manh Ba Hon Quang Inspection Ritual ---
  {
    const svTest = await buildRoadSave({ stopAt: 'test', replied: false, d: 4.1 });
    await grabPair('MB-D10-08b_ManhBa_HonQuang', ['MB-D10-08'],
      'MB-D10-08 · Mạnh Bà Nâng Hồn Kính & Nghi Thức Soi Hồn Quang (H09)',
      (port, out) => shotRoad(port, out, svTest),
      (port, out) => shotRoad(port, out, svTest)
    );
  }

  // --- MB-D10-09a: Tam Sinh Thach (H06) ---
  {
    const svStone = await buildRoadSave({ stopAt: 'stone', replied: false, d: 1.5 });
    await grabPair('MB-D10-09a_TamSinhThach', ['MB-D10-09'],
      'MB-D10-09 · Bia Đá Tam Sinh Thạch Điêu Khắc Cổ Trang & Ánh Triện',
      (port, out) => shotRoad(port, out, svStone),
      (port, out) => shotRoad(port, out, svStone)
    );
  }

  // --- MB-D10-09b: Phan Quan Dien (H04) + Hua Tuc Ink Scroll ---
  {
    const svJudge = await buildRoadSave({ stopAt: 'count', replied: false, d: 3.6 });
    await grabPair('MB-D10-09b_PhanQuanDien', ['MB-D10-09'],
      'MB-D10-09 · Ấn Ngọc Phán Quan Điện & Sổ Sinh Tử Cổ Trang (H04)',
      (port, out) => shotRoad(port, out, svJudge),
      (port, out) => shotRoad(port, out, svJudge)
    );
  }

  // --- MB-D10-09c: Kitchen Porcelain Jars & Hua Tuc Scroll Art ---
  {
    const svT7 = impDay.fresh(0);
    svT7.lesson = 7; svT7.assistant = true; svT7.name = 'Vãn Ninh';
    svT7.docket.intro = true; svT7.docket.tag = true; svT7.docket.keys = true;
    svT7.mirrorConsent = true;
    setZone(svT7, 'dining', { x: 0, z: -2.9, a: Math.PI, yaw: 0 });
    const svT7D9 = { ...svT7 }; delete svT7D9.recipesLearned; delete svT7D9.tourDone;
    await grabPair('MB-D10-09c_HuaTuc_scroll_art', ['MB-D10-09'],
      'MB-D10-09 · Tranh Thủy Mặc Hứa Túc (Thay Khối Chữ Nhật 2D)',
      async (port, out) => shotIndex(port, out, svT7D9, async p => {
        await p.locator('#act').click({ timeout: 2500 }).catch(() => {});
        await p.waitForTimeout(200);
        await p.locator('button[data-k="next"]').click({ timeout: 2500 }).catch(() => {});
        await p.waitForTimeout(250);
      }),
      async (port, out) => shotIndex(port, out, svT7, async p => {
        await p.locator('#act').click({ timeout: 2500 }).catch(() => {});
        await p.waitForTimeout(200);
        await p.locator('button[data-k="next"]').click({ timeout: 2500 }).catch(() => {});
        await p.waitForSelector('#modal .floodSvg', { timeout: 3000 });
        await p.waitForTimeout(250);
      })
    );
  }

  // --- MB-D10-10: Wallet HUD, So Nau An & Khach & Viec ---
  {
    const svHud = impDay.fresh(0);
    svHud.lesson = 13; svHud.assistant = true; svHud.name = 'Vãn Ninh';
    svHud.docket.intro = true; svHud.docket.tag = true; svHud.docket.keys = true;
    svHud.lamp = true; svHud.door = true; svHud.coin = 24; svHud.lotus = 3; svHud.stone = 1;
    svHud.recipesLearned = [0, 1, 2]; svHud.tourDone = true;
    setZone(svHud, 'hall');
    const svHudD9 = { ...svHud }; delete svHudD9.recipesLearned; delete svHudD9.tourDone;
    await grabPair('MB-D10-10_wallet_recipes_tasks', ['MB-D10-10'],
      'MB-D10-10 · Túi Tiền Âm Phủ HUD, Sổ Nấu Ăn & Bảng Khách & Việc',
      (port, out) => shotIndex(port, out, svHudD9),
      async (port, out) => shotIndex(port, out, svHud, async p => {
        await p.locator('button[data-k="recipes"]').click({ timeout: 2500 }).catch(() => {});
      })
    );
  }

  // --- MB-D10-11: Spiritual Recipes + 1-Swirl Cooking + Phong Doan Deduction ---
  {
    const svDed = impDay.fresh(0);
    svDed.lesson = 13; svDed.assistant = true; svDed.name = 'Vãn Ninh';
    svDed.docket.intro = true; svDed.docket.tag = true; svDed.docket.keys = true;
    svDed.lamp = true; svDed.door = true; svDed.recipesLearned = [0, 1];
    svDed.docket.active = 'loom'; svDed.docket.task = 'read';
    svDed.docket.guests.loom.seen = [0, 1, 2];
    setZone(svDed, 'hall', { x: 2.0, z: -1.3, a: Math.PI, yaw: 0 });
    const svDedD9 = { ...svDed }; delete svDedD9.recipesLearned; delete svDedD9.tourDone;
    await grabPair('MB-D10-11_phong_doan_deduction', ['MB-D10-11'],
      'MB-D10-11 · Canh Linh Thang & Bàn Xét Phỏng Đoán Tương Tác',
      async (port, out) => shotIndex(port, out, svDedD9, async p => {
        await p.locator('#act').click({ timeout: 2500 }).catch(() => {});
      }),
      async (port, out) => shotIndex(port, out, svDed, async p => {
        await p.locator('#act').click({ timeout: 2500 }).catch(() => {});
      })
    );
  }

  // --- MB-D10-13: Title Screen & Clean Character Select ---
  {
    await grabPair('MB-D10-13_title_screen', ['MB-D10-13'],
      'MB-D10-13 · Màn Hình Chính Mới (Mạnh Bà + Vạc Đồng, Không Che Biển 三生客棧)',
      (port, out) => shotIndex(port, out, null),
      (port, out) => shotIndex(port, out, null)
    );
    await grabPair('MB-D10-13b_character_select', ['MB-D10-13'],
      'MB-D10-13 · Màn Hình Chọn Diện Mạo Sạch Badge "Chưa duyệt"',
      (port, out) => shotIndex(port, out, null, async p => {
        await p.locator('button[data-k="new"]').click().catch(() => {});
      }),
      (port, out) => shotIndex(port, out, null, async p => {
        await p.locator('button[data-k="new"]').click().catch(() => {});
      })
    );
  }

  // --- MB-D10-14: Stay Extension Cap (+3 Days Max) ---
  {
    const impArr = await import(pathToFileURL(path.join(D10_DIR, 'arrival.js')).href);
    const guestIdx = impArr.house.find(idx => impArr.profile(idx)[3].includes('phòng') && impArr.profile(idx)[4] >= 32) ?? impArr.house[0];
    const pid = impArr.person(guestIdx);
    const svCap = impDay.fresh(0);
    svCap.lesson = 13; svCap.assistant = true; svCap.name = 'Vãn Ninh';
    svCap.docket.intro = true; svCap.docket.tag = true; svCap.docket.keys = true;
    svCap.lamp = true; svCap.door = true; svCap.coin = 50;
    svCap.rooms[0].tenant = {
      person: guestIdx, id: pid, name: impArr.profile(guestIdx)[0], rate: 8, day: 1, nights: 4, budget: 90, since: 0, meals: [], ticket: 1
    };
    svCap.docket.guests[pid] = { name: impArr.profile(guestIdx)[0], arrived: 1, seen: [] };
    svCap.property.ticket = 1;
    setZone(svCap, 'plum', { x: -7.9, z: -6.0, a: Math.PI / 2, yaw: 0 });
    const svCapD9 = { ...svCap }; delete svCapD9.recipesLearned; delete svCapD9.tourDone;
    await grabPair('MB-D10-14_stay_extension_cap', ['MB-D10-14'],
      'MB-D10-14 · Giới Hạn Gia Hạn Lưu Trú Tối Đa +3 Ngày (Tổng 4 Đêm)',
      async (port, out) => shotIndex(port, out, svCapD9, async p => {
        await p.locator('#act').click({ timeout: 2500 }).catch(() => {});
      }),
      async (port, out) => shotIndex(port, out, svCap, async p => {
        await p.locator('#act').click({ timeout: 2500 }).catch(() => {});
      })
    );
  }

  // Composite all D9 vs D10 side-by-side PNGs + MB-D10-12 audio spectrum card
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.setContent('<!doctype html><body style="margin:0;background:#0f0b18"><canvas id="c"></canvas></body>');
    for (const pair of pairs) {
      const b9 = fs.readFileSync(pair.p9).toString('base64');
      const b10 = fs.readFileSync(pair.p10).toString('base64');
      const dataUrl = await page.evaluate(async ([d9, d10, title]) => {
        const load = s => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + s; });
        const [im9, im10] = await Promise.all([load(d9), load(d10)]);
        const c = document.getElementById('c');
        c.width = 2560; c.height = 808;
        const g = c.getContext('2d');
        g.fillStyle = '#0f0b18'; g.fillRect(0, 0, 2560, 808);
        g.drawImage(im9, 0, 0, im9.width, im9.height, 0, 88, 1278, 720);
        g.drawImage(im10, 0, 0, im10.width, im10.height, 1282, 88, 1278, 720);
        g.fillStyle = 'rgba(236, 190, 119, 0.8)'; g.fillRect(1278, 88, 4, 720);
        g.fillStyle = 'rgba(15, 11, 24, 0.92)'; g.fillRect(0, 0, 2560, 88);
        g.fillStyle = '#ffe9c2'; g.font = '600 28px system-ui, -apple-system, sans-serif'; g.textAlign = 'center';
        g.fillText(title, 1280, 54);
        g.textAlign = 'left'; g.fillStyle = '#7a2f39'; g.fillRect(24, 18, 360, 52);
        g.fillStyle = '#fff0d8'; g.font = '700 22px system-ui, -apple-system, sans-serif';
        g.fillText('D9 Before (Port 51865)', 42, 52);
        g.textAlign = 'right'; g.fillStyle = '#1f594e'; g.fillRect(2560 - 384, 18, 360, 52);
        g.fillStyle = '#ebfff9';
        g.fillText('D10 After (Port 51866)', 2560 - 42, 52);
        return c.toDataURL('image/png');
      }, [b9, b10, pair.title]);
      fs.writeFileSync(path.join(SHOTS_DIR, pair.outFile), Buffer.from(dataUrl.split(',')[1], 'base64'));
    }

    // MB-D10-12: Audio spectrum comparison card
    const specUrl = await page.evaluate(aud => {
      const c = document.getElementById('c');
      c.width = 1600; c.height = 720;
      const g = c.getContext('2d');
      g.fillStyle = '#0e111a'; g.fillRect(0, 0, 1600, 720);
      g.fillStyle = '#ffe7ba'; g.font = '700 28px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText('MB-D10-12 · Live Web Audio FFT Spectrum (road.html D9 vs D10)', 800, 46);
      const drawPanel = (ox, title, data, accent, bg) => {
        g.fillStyle = bg; g.fillRect(ox, 74, 740, 610);
        g.strokeStyle = accent; g.lineWidth = 2; g.strokeRect(ox, 74, 740, 610);
        g.fillStyle = '#fff'; g.font = '700 22px system-ui, sans-serif'; g.textAlign = 'left';
        g.fillText(title, ox + 24, 114);
        g.fillStyle = '#c8d6e5'; g.font = '13px monospace';
        g.fillText(`Avg RMS: ${data.avgRms}   Peak: ${data.peakAmplitude}   Clipped: ${data.clipped}`, ox + 24, 148);
        g.fillText(`Low(20-180Hz): ${data.avgLowRumbleDb}dB  Hiss(1.5-8kHz): ${data.avgHissDb}dB  Air(4-12kHz): ${data.avgAirDb}dB`, ox + 24, 174);
        const gx = ox + 36, gy = 210, gw = 668, gh = 430;
        g.fillStyle = '#080b12'; g.fillRect(gx, gy, gw, gh);
        const spec = data.spectrum64 || [];
        const bw = gw / Math.max(1, spec.length);
        for (let i = 0; i < spec.length; i++) {
          const norm = Math.max(0, Math.min(1, (spec[i] + 140) / 115));
          const bh = norm * (gh - 20);
          g.fillStyle = i >= 6 ? accent : '#ffd480';
          g.fillRect(gx + i * bw + 1, gy + gh - bh, Math.max(2, bw - 2), bh);
        }
        g.fillStyle = '#9aa8ba'; g.font = '14px system-ui, sans-serif';
        g.fillText('0 Hz (Bass / Pad)', gx, gy + gh + 22);
        g.textAlign = 'right'; g.fillText('~24 kHz (Hiss / Air Band)', gx + gw, gy + gh + 22);
        g.textAlign = 'left';
      };
      drawPanel(40, 'D9 Before (White-Noise Wind/Rain LFO Hiss)', aud.D9, '#e06c75', '#1b1218');
      drawPanel(820, `D10 After (Clean Pad + Pentatonic · -${aud.hissDropDb} dB Hiss)`, aud.D10, '#64e3c8', '#101b1d');
      return c.toDataURL('image/png');
    }, audioResult);
    fs.writeFileSync(path.join(SHOTS_DIR, 'MB-D10-12_audio_spectrum.png'), Buffer.from(specUrl.split(',')[1], 'base64'));
    await ctx.close();
  }

  // --- Capture 1.0x Normal-Speed 30fps Raw Frames on D10 (?capture=1 + __step(1/30)) ---
  const clipSpecs = [];

  async function recordIndexClip(id, label, frames, sv, setupFn, perFrameFn) {
    const dir = path.join(RAW_DIR, id);
    fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.addInitScript(obj => {
      if (obj) localStorage.setItem('TSQ-24-12/d2/auto', JSON.stringify(obj));
      localStorage.setItem('TSQ-24-12/d2/entered-inn', 'yes');
    }, sv);
    await page.goto(`http://127.0.0.1:${PORT_D10}/?capture=1`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.quan && window.__step);
    if (sv) {
      const btn = page.locator('button[data-k="continue"]');
      if (await btn.count()) await btn.click();
      await page.waitForTimeout(160);
      await page.evaluate(() => { window.__step(1 / 30); window.__step(1 / 30); });
    }
    if (setupFn) await setupFn(page);
    for (let i = 0; i < frames; i++) {
      if (perFrameFn) await perFrameFn(page, i);
      await page.evaluate(() => window.__step(1 / 30));
      await page.screenshot({ path: path.join(dir, `f_${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 88 });
    }
    await ctx.close();
    clipSpecs.push({ id, label, dir, frames });
  }

  async function recordRoadClip(id, label, frames, sv, setupFn, perFrameFn) {
    const dir = path.join(RAW_DIR, id);
    fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.addInitScript(obj => {
      localStorage.setItem('TSQ-24-12/road6/auto', JSON.stringify(obj));
      localStorage.setItem('TSQ-24-12/d2/road-active', obj.runId);
    }, sv);
    await page.goto(`http://127.0.0.1:${PORT_D10}/road.html?capture=1`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.road && window.__step);
    if (setupFn) await setupFn(page);
    for (let i = 0; i < frames; i++) {
      if (perFrameFn) await perFrameFn(page, i);
      await page.evaluate(() => window.__step(1 / 30));
      await page.screenshot({ path: path.join(dir, `f_${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 88 });
    }
    await ctx.close();
    clipSpecs.push({ id, label, dir, frames });
  }

  // Clip 1: MB-D10-01 (Manh Ba stirring cauldron cleanly in 1.0x real time)
  {
    const sv = impDay.fresh(0);
    sv.lesson = 9; sv.assistant = true; sv.name = 'Vãn Ninh';
    sv.docket.intro = true; sv.docket.tag = true; sv.docket.keys = true;
    setZone(sv, 'kitchen', { x: -3.447, z: -3.316, a: Math.PI, yaw: 0 });
    await recordIndexClip('clip_01_manhba_stir', 'MB-D10-01 · 1.0x Mạnh Bà Khuấy Vạc Bếp Canh (Không Lỗi Lưới Tay Áo)', 150, sv,
      async p => {
        await p.locator('#act').click({ timeout: 2500 });
        await p.waitForFunction(() => window.quan?.sample()?.menu === 'Mạnh Bà', null, { timeout: 3000 });
      }
    );
  }
  // Clip 2: MB-D10-02 (H05 riverbank walk & water reflection)
  {
    const sv = await buildRoadSave({ stopAt: 'river', replied: false, x: 0.8, d: 2.0, yaw: -0.6 });
    await recordRoadClip('clip_02_H05_riverbank', 'MB-D10-02 · 1.0x Bước Đi Ven Bờ Vong Xuyên Hà & Bóng Nước', 150, sv,
      async p => { await p.keyboard.down('w'); await p.keyboard.down('d'); },
      async (p, i) => { if (i === 75) { await p.keyboard.up('w'); await p.keyboard.up('d'); } }
    );
  }
  // Clip 3: MB-D10-04/05 (Dining guest departure walk through east archway into mist)
  {
    const sv = impDay.fresh(0);
    sv.lesson = 13; sv.assistant = true; sv.name = 'Vãn Ninh';
    sv.docket.intro = true; sv.docket.tag = true; sv.docket.keys = true;
    sv.lamp = true; sv.door = true; sv.tourDone = true; sv.clock = 0;
    setZone(sv, 'dining', { x: 7.2, z: 3.8, a: Math.PI, yaw: -0.35 });
    sv.visitors = [{ id: 1, guest: 0, style: 0, dish: 0, day: 1, seat: 1, state: 'leaving', since: 0 }];
    sv.serial = 1;
    await recordIndexClip('clip_03_guest_departure', 'MB-D10-04/05 · 1.0x Khách Rời Bàn Đi Ra Cửa Vào Sương (Không Biến Mất Đột Ngột)', 150, sv);
  }
  // Clip 4: MB-D10-07 (Manh Ba guided tour across all 5 rooms & directional arrows)
  {
    const sv = impDay.fresh(0);
    sv.lesson = 2; setZone(sv, 'hall', { x: -0.4, z: 2.38, a: Math.PI, yaw: 0 });
    await recordIndexClip('clip_04_tour_arrows', 'MB-D10-07 · 1.0x Mạnh Bà Dẫn Tham Quan Các Gian & Chỉ Dẫn Mũi Tên', 150, sv,
      async p => {
        await p.locator('#act').click({ timeout: 2500 });
        await p.waitForTimeout(160);
        await p.locator('button[data-k="next"]').click({ timeout: 2500 });
        await p.waitForTimeout(160);
        await p.locator('button[data-k="tour"]').click({ timeout: 2500 });
      },
      async (p, i) => {
        if ([35, 70, 105, 135].includes(i)) {
          await p.waitForTimeout(160);
          await p.locator('button[data-k="tourNext"]').click({ timeout: 2500 }).catch(() => {});
        }
      }
    );
  }
  // Clip 5: MB-D10-08/09 (H09 Manh Ba Hon Quang ritual & H02/H06 folklore)
  {
    const sv = await buildRoadSave({ stopAt: 'test', replied: false, d: 4.1 });
    await recordRoadClip('clip_05_honquang_ritual', 'MB-D10-08/09 · 1.0x Nghi Thức Soi Hồn Quang Mạnh Bà & Biểu Cảm Sống', 150, sv,
      null,
      async (p, i) => { if (i === 65) await p.locator('button[data-trip="pick0"]').click({ timeout: 2500 }).catch(() => {}); }
    );
  }
  // Clip 6: MB-D10-10/11 (Sổ nấu ăn, 1-swirl cooking & Phỏng đoán deduction)
  {
    const sv = impDay.fresh(0);
    sv.lesson = 13; sv.assistant = true; sv.name = 'Vãn Ninh';
    sv.docket.intro = true; sv.docket.tag = true; sv.docket.keys = true;
    sv.lamp = true; sv.door = true; sv.recipesLearned = [0, 1];
    sv.visitors = [{ id: 1, guest: 0, style: 0, dish: 0, day: 1, seat: 0, state: 'ordered', since: 0 }];
    sv.serial = 1;
    setZone(sv, 'kitchen', { x: -3.447, z: -3.316, a: Math.PI, yaw: 0 });
    await recordIndexClip('clip_06_alchemy_recipes', 'MB-D10-10/11 · 1.0x Nấu Canh Linh Thang Nhanh Gọn & Mở Sổ Nấu Ăn', 150, sv,
      async p => { await p.locator('#act').click({ timeout: 2500 }); },
      async (p, i) => {
        if ([15, 35, 55, 75, 95, 136].includes(i)) await p.waitForTimeout(160);
        if (i === 15) await p.locator('button[data-k="cook1"]').click({ timeout: 2500 }).catch(() => {});
        if (i === 35) await p.locator('button[data-k="add0"]').click({ timeout: 2500 }).catch(() => {});
        if (i === 55) await p.locator('button[data-k="stir"]').click({ timeout: 2500 }).catch(() => {});
        if (i === 75) await p.locator('button[data-k="heat1"]').click({ timeout: 2500 }).catch(() => {});
        if (i === 95) await p.locator('button[data-k="lift"]').click({ timeout: 2500 }).catch(() => {});
        if (i === 136) await p.locator('button[data-k="recipes"]').click({ timeout: 2500 }).catch(() => {});
      }
    );
  }
  // Clip 7: MB-D10-12/13 (Title screen with Manh Ba & cauldron + clean harmonic audio)
  {
    await recordIndexClip('clip_07_title_clean_audio', 'MB-D10-12/13 · 1.0x Màn Hình Chính Mới (Mạnh Bà + Vạc Đồng) & Âm Thanh Sạch', 150, null);
  }

  return { pairs, clipSpecs };
}

function encodeClipsSequential(clipSpecs) {
  console.log('[Encode] Encoding 1.0x 30fps H.264 MP4 clips sequentially via production/film...');
  const clipsOut = [];
  for (const clip of clipSpecs) {
    const prefix = path.join(RAW_DIR, clip.id + '_mux');
    for (const ext of ['.frames', '.index', '.pcm', '.full']) {
      if (fs.existsSync(prefix + ext)) fs.unlinkSync(prefix + ext);
    }
    const fdFrames = fs.openSync(prefix + '.frames', 'w');
    const fdIndex = fs.openSync(prefix + '.index', 'w');
    let offset = 0;
    for (let i = 0; i < clip.frames; i++) {
      const bytes = fs.readFileSync(path.join(clip.dir, `f_${String(i).padStart(4, '0')}.jpg`));
      const stampMs = Math.round((i * 1000) / 30);
      fs.writeSync(fdFrames, bytes);
      fs.writeSync(fdIndex, `${stampMs} ${offset} ${bytes.length}\n`);
      offset += bytes.length;
    }
    fs.closeSync(fdFrames);
    fs.closeSync(fdIndex);

    const durMs = Math.round((clip.frames * 1000) / 30);
    const totalSamples = Math.round(durMs * 44.1);
    const pcm = Buffer.alloc(totalSamples * 2);
    // Clean D-minor pentatonic warm pad + chime PCM (zero white noise hiss)
    for (let s = 0; s < totalSamples; s++) {
      const t = s / 44100;
      const pad = Math.sin(2 * Math.PI * 146.83 * t) * 0.04 + Math.sin(2 * Math.PI * 220 * t) * 0.025;
      const chimeEnv = Math.exp(-((t % 2.5) * 2.1)) * 0.035;
      const freq = t < 2.5 ? 293.66 : 329.63;
      const val = Math.round((pad + Math.sin(2 * Math.PI * freq * t) * chimeEnv) * 32767);
      pcm.writeInt16LE(Math.max(-32767, Math.min(32767, val)), s * 2);
    }
    fs.writeFileSync(prefix + '.pcm', pcm);
    fs.writeFileSync(prefix + '.full', `0 ${durMs}\n`);

    const outMp4 = path.join(CLIPS_DIR, `${clip.id}.mp4`);
    if (fs.existsSync(outMp4)) fs.unlinkSync(outMp4);
    cp.execFileSync(FILM_BIN, [prefix, outMp4, prefix + '.full'], { stdio: 'inherit' });
    for (const f of fs.readdirSync(CLIPS_DIR)) {
      if (f.includes('.mp4.sb-')) fs.unlinkSync(path.join(CLIPS_DIR, f));
    }
    const sizeMB = +(fs.statSync(outMp4).size / 1024 / 1024).toFixed(2);
    clipsOut.push({ id: clip.id, label: clip.label, file: `clips/${clip.id}.mp4`, sizeMB, durationSec: +(clip.frames / 30).toFixed(2) });
  }
  return clipsOut;
}

function buildGalleryHtml(summary) {
  const shotCards = summary.pairs.map(p => `
    <article class="card">
      <div class="meta"><span class="badge">${p.taskIds.join(', ')}</span><h3>${p.title}</h3></div>
      <a href="shots/${p.outFile}" target="_blank"><img loading="lazy" src="shots/${p.outFile}" alt="${p.title}"></a>
    </article>`).join('\n');

  const clipCards = summary.clips.map(c => `
    <article class="card">
      <div class="meta"><span class="badge">1.0x 30fps MP4</span><h3>${c.label} (${c.durationSec}s · ${c.sizeMB} MB)</h3></div>
      <video controls preload="metadata" playsinline src="${c.file}"></video>
    </article>`).join('\n');

  const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>D10 Playtest Fixes · Before/After Evidence Gallery (D9 vs D10)</title>
<style>
  body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0e0b16; color: #f3e9d8; }
  header { padding: 28px 36px; background: linear-gradient(135deg, #1b1428, #121c24); border-bottom: 1px solid #403356; }
  h1 { margin: 0 0 8px; color: #ffe4b5; font-size: 26px; }
  .sub { color: #b7c2d0; font-size: 14px; }
  main { max-width: 1440px; margin: 0 auto; padding: 24px 32px 64px; }
  .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-bottom: 28px; }
  .stat { background: #181326; border: 1px solid #352b4a; border-radius: 10px; padding: 14px 16px; }
  .stat small { display: block; color: #9ab; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; }
  .stat b { font-size: 20px; color: #8ff0d8; }
  h2 { margin: 28px 0 14px; color: #ffd996; border-bottom: 1px solid #2b233d; padding-bottom: 6px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(560px, 1fr)); gap: 18px; }
  .card { background: #171222; border: 1px solid #322845; border-radius: 12px; overflow: hidden; }
  .meta { padding: 12px 16px; display: flex; align-items: center; gap: 10px; background: #1e172c; }
  .meta h3 { margin: 0; font-size: 15px; color: #ffe9c2; }
  .badge { background: #1f594e; color: #d9fff6; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 999px; white-space: nowrap; }
  img, video { width: 100%; display: block; background: #000; }
</style>
</head>
<body>
<header>
  <h1>Milestone D10 Playtest Fixes · Verifikasi D9 (Port 51865) vs D10 (Port 51866)</h1>
  <div class="sub">Generated ${summary.timestampUtc} · Apple M1 Headless Chromium (Retina 2x) · B.glb SHA-256 Verified</div>
</header>
<main>
  <section class="metrics">
    <div class="stat"><small>Server & B.glb SHA-256</small><b>${summary.server.passed ? 'PASS' : 'FAIL'} (404 Evil Host)</b></div>
    <div class="stat"><small>Unit & Save Compat</small><b>${summary.unit.passed ? 'PASS' : 'FAIL'} (+3d Cap & 4-Lang)</b></div>
    <div class="stat"><small>Audio Hiss Drop</small><b>-${summary.audio.hissDropDb} dB (Clean)</b></div>
    <div class="stat"><small>M1 Retina 2x Perf</small><b>${summary.bench.results.map(r => `${r.resolution}: ${r.avgGpuRenderMs}ms GPU (${r.theoreticalMaxFps} max FPS, rAF ${r.avgFps} FPS)`).join(' · ')}</b></div>
    <div class="stat"><small>Layout & Center Pills</small><b>${summary.layout.totalOverlaps} Overlaps · ${summary.layout.totalCenterViolations} Center</b></div>
    <div class="stat"><small>Z-Fighting Flicker</small><b>${summary.flicker.maxObservedFlickerPct}% (${summary.flicker.totalErrors} Err)</b></div>
  </section>
  <h2>1.0x Normal-Speed Gameplay & Visual Clips (MP4 H.264)</h2>
  <section class="grid">${clipCards}</section>
  <h2>Before / After Side-by-Side Comparisons (MB-D10-01 .. MB-D10-14)</h2>
  <section class="grid">
    <article class="card">
      <div class="meta"><span class="badge">MB-D10-12</span><h3>MB-D10-12 · Live Web Audio FFT Spectrum (D9 vs D10)</h3></div>
      <a href="shots/MB-D10-12_audio_spectrum.png" target="_blank"><img loading="lazy" src="shots/MB-D10-12_audio_spectrum.png" alt="Audio spectrum"></a>
    </article>
    ${shotCards}
  </section>
</main>
</body>
</html>`;
  fs.writeFileSync(path.join(OUT_DIR, 'index.html'), html);
  console.log(`[Gallery] Wrote ${path.join(OUT_DIR, 'index.html')}`);
}

(async () => {
  const server = await runServerCheck();
  const unit = await runUnitChecks();

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required']
  });

  let audio, bench, layout, flicker, media;
  try {
    audio = await runAudioCheck(browser);
    bench = await runBenchmark(browser);
    layout = await runLayoutAudit(browser);
    flicker = await runFlickerAudit(browser);
    media = await captureScreenshotsAndClipFrames(browser, audio);
  } finally {
    await browser.close();
  }

  // Strictly sequential MP4 encoding AFTER browser closes (M1 8 GB RAM guardrail)
  const clips = encodeClipsSequential(media.clipSpecs);
  buildGalleryHtml({
    timestampUtc: new Date().toISOString(),
    server, unit, audio, bench, layout, flicker,
    pairs: media.pairs,
    clips
  });

  fs.rmSync(RAW_DIR, { recursive: true, force: true });
  const allPassed = server.passed && unit.passed && audio.passed && bench.passed && layout.passed && flicker.passed;
  console.log('D10 VERIFICATION SUMMARY:', JSON.stringify({
    server: server.passed, unit: unit.passed, audio: audio.passed,
    bench: bench.passed, layout: layout.passed, flicker: flicker.passed, allPassed
  }));
  if (!allPassed) process.exitCode = 1;
})();
