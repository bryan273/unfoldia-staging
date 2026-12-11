import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const requireFromV2 = createRequire('C:/w/wt/rooftop-escape-v2/package.json');
const { chromium } = requireFromV2('playwright');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4185/rooftop-escape/v2';
const OUT_DIR = path.resolve('C:/w/wt/rooftop-escape-opus-v2/_qa_out');
const VID_DIR = path.join(OUT_DIR, 'video');
fs.mkdirSync(VID_DIR, { recursive: true });

const errors = [];
const failedReqs = [];

function assert(cond, msg) {
  if (!cond) {
    console.error('✘ ASSERT FAILED:', msg);
    errors.push(msg);
  } else {
    console.log('✔', msg);
  }
}

async function main() {
  console.log('Launching strictly HEADLESS Chromium QA against', BASE);
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--headless=new',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--mute-audio',
      '--no-sandbox',
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    deviceScaleFactor: 1,
    recordVideo: { dir: VID_DIR, size: { width: 1280, height: 720 } },
  });

  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push('PageError: ' + e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const t = msg.text();
      // Ignore optional external peerjs/mqtt broker offline warnings in headless sandbox
      if (!/peerjs|mqtt|WebSocket/i.test(t)) {
        errors.push('ConsoleError: ' + t);
      }
    }
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && res.url().startsWith('http://127.0.0.1')) {
      failedReqs.push(`${res.status()} ${res.url()}`);
    }
  });

  // 1. LANDING PAGE AUDIT
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  // Scroll through the page once so all `loading="lazy"` showcase images decode cleanly, then verify 0 broken images
  await page.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(400);
  const landCheck = await page.evaluate(() => {
    const txt = document.body.innerText || '';
    const imgs = [...document.querySelectorAll('img')].filter((i) => i.offsetParent !== null);
    for (const im of imgs) im.loading = 'eager';
    const brokenImgs = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src'));
    return {
      url: location.href,
      hasStudioRedirect: !!document.querySelector('meta[http-equiv="refresh"]'),
      emDashes: (txt.match(/\u2014/g) || []).length,
      hasOfficialBrand: txt.includes('Rooftop Escape by Unfoldia Lab') && txt.includes('unfoldialab.com'),
      hasBadPlural: /Unfoldia Labs|Unfoldia Studio/i.test(txt),
      hasContactMail: !!document.querySelector('a[href="mailto:rooftop@unfoldialab.com"]'),
      imgCount: imgs.length,
      brokenImgs,
    };
  });
  assert(!landCheck.hasStudioRedirect, 'Landing page has zero studio redirect meta');
  assert(landCheck.emDashes === 0, `Landing page has 0 em-dashes (got ${landCheck.emDashes})`);
  assert(landCheck.hasOfficialBrand, 'Landing page displays official attribution "Rooftop Escape by Unfoldia Lab · unfoldialab.com"');
  assert(!landCheck.hasBadPlural, 'Landing page has zero "Unfoldia Labs" / "Unfoldia Studio"');
  assert(landCheck.hasContactMail, 'Landing page includes mailto:rooftop@unfoldialab.com');
  assert(landCheck.brokenImgs.length === 0, `All ${landCheck.imgCount} landing images loaded cleanly`);

  await page.screenshot({ path: path.join(OUT_DIR, '01_landing_hero.png') });
  const dossierSec = await page.$('#dossier');
  if (dossierSec) {
    await dossierSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT_DIR, '01b_landing_dossier.png') });
  }
  await page.screenshot({ path: path.join(OUT_DIR, '01c_landing_full.png'), fullPage: true });

  // 2. PLAY MENU, 4-LANGUAGE HYGIENE & WEBTOON PROLOGUE (ANTI-MOUSE-LOCK VERIFIED)
  await page.goto(`${BASE}/play.html?qa=1`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);

  const lock0 = await page.evaluate(() => document.pointerLockElement);
  assert(lock0 === null, 'Pointer lock is strictly NULL on play.html load');
  await page.screenshot({ path: path.join(OUT_DIR, '02_play_menu_nightmare.png') });

  // Toggle Daylight Drill preview on menu
  await page.click('#modeLite');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, '02b_play_menu_daylight.png') });
  await page.click('#modeScary');
  await page.waitForTimeout(200);

  // Test all 4 languages on menu for 0 em-dashes
  for (const langBtn of ['#langZh', '#langVi', '#langId', '#langEn']) {
    await page.click(langBtn);
    await page.waitForTimeout(100);
    const ems = await page.evaluate(() => (document.body.innerText.match(/\u2014/g) || []).length);
    assert(ems === 0, `Menu language ${langBtn} has 0 em-dashes`);
  }

  // Launch Solo Escape -> Webtoon Prologue
  await page.click('#btnSolo');
  await page.waitForTimeout(900);
  // Advance to panel 1 (illustrated prologue_1.jpg!)
  await page.click('#introCv');
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(OUT_DIR, '02c_prologue_webtoon.png') });

  // Skip prologue -> boot full 3D world with 112 V2 assets
  await page.click('#introSkip');
  await page.waitForFunction(
    () => window.__game && window.__game.G.started && window.__game.V2 && window.__game.V2.ready,
    { timeout: 45000 }
  );
  await page.waitForTimeout(750);
  await page.evaluate(() => {
    const f = document.getElementById('fade');
    if (f) f.style.opacity = '0';
  });

  const engineStats = await page.evaluate(() => {
    const g = window.__game;
    return {
      pointerLocked: document.pointerLockElement !== null,
      errText: document.getElementById('err')?.textContent || '',
      v2Ready: g.V2.ready,
      charModels: Object.keys(g.V2.charGltf).length,
      propModels: Object.keys(g.V2.propGltf).length,
      vmModels: Object.keys(g.V2.vmGltf).length,
      pbrSets: Object.keys(g.V2.pbrRaw).length,
      riggedZombies: g.world.zombies.filter((z) => z.body && z.body.isV2Rig).length,
      totalZombies: g.world.zombies.length,
      isV2VM: !!(g.camera.children.some((c) => c.userData && c.userData.isV2)),
    };
  });
  assert(!engineStats.pointerLocked, 'Pointer lock remained strictly NULL after 3D world boot');
  assert(engineStats.errText === '', `Zero runtime #err text (got "${engineStats.errText}")`);
  assert(engineStats.charModels === 10, `Loaded all 10 rigged character GLBs (got ${engineStats.charModels})`);
  assert(engineStats.propModels === 13, `Loaded all 12 props + UH-60 GLBs (got ${engineStats.propModels})`);
  assert(engineStats.vmModels === 5, `Loaded all 5 slim FPS weapon GLBs (got ${engineStats.vmModels})`);
  assert(engineStats.pbrSets === 7, `Loaded all 7 PBR 1K texture triplets (got ${engineStats.pbrSets})`);
  assert(
    engineStats.riggedZombies === engineStats.totalZombies && engineStats.totalZombies > 0,
    `100% of spawned zombies use V2 rigged GLBs (${engineStats.riggedZombies}/${engineStats.totalZombies})`
  );
  assert(engineStats.isV2VM, 'Slim V2 bottom-right FPS viewmodel attached to camera');

  // Helper to stage camera & step frames cleanly (capturing full HUD PNG + clean promo JPEG!)
  async function captureScene(pngName, promoJpgName, setupFn, hideHudForPromo = true) {
    await page.evaluate(setupFn);
    await page.waitForTimeout(260);
    await page.screenshot({ path: path.join(OUT_DIR, pngName) });
    if (promoJpgName) {
      if (hideHudForPromo) {
        await page.evaluate(() => {
          const h = document.getElementById('hud');
          if (h) h.style.opacity = '0';
        });
        await page.waitForTimeout(60);
      }
      await page.screenshot({
        path: path.join(OUT_DIR, promoJpgName),
        type: 'jpeg',
        quality: 92,
      });
      if (hideHudForPromo) {
        await page.evaluate(() => {
          const h = document.getElementById('hud');
          if (h) h.style.opacity = '1';
        });
      }
    }
  }

  // 3. BENCHMARK SCENE A: DARK CORRIDOR HORDE vs V1 hero.jpg
  await captureScene('03_corridor_horde.png', 'promo_hero.jpg', () => {
    const g = window.__game;
    document.getElementById('chapter').style.display = 'none';
    g.G.paused = false;
    g.G.uiLock = null;
    g.INV.flashlight = true;
    g.INV.crowbar = true;
    g.player.weapon = 'melee';
    g.player.on = true;
    g.player.battery = 96;
    g.player.floor = 1;
    g.player.pos.set(-14.5, 1 * g.CFG.FH + 0.05, -0.15);
    g.player.yaw = -Math.PI / 2; // look East (+X) down the long dark corridor toward stairwell & red light
    g.player.pitch = -0.03;
    for (let i = 0; i < g.world.levels.length; i++) g.world.levels[i].visible = Math.abs(i - 1) <= 1;
    // Clear existing F1 corridor zombies and stage an iconic horde marching into the beam
    for (const z of g.world.zombies) if (z.f === 1) z.g.visible = false;
    const h1 = g.spawnZombie(1, -10.8, 0.38, 'shambler', null);
    const h2 = g.spawnZombie(1, -9.2, -0.45, 'runner', null);
    const h3 = g.spawnZombie(1, -7.4, 0.25, 'screamer', null);
    const h4 = g.spawnZombie(1, -6.1, -0.35, 'brute', null);
    const h5 = g.spawnZombie(1, -11.9, -0.25, 'crawler', null);
    for (const hz of [h1, h2, h3, h4, h5]) {
      hz.state = 'chase';
      hz.yaw = Math.PI / 2; // face West (-X) directly toward player flashlight!
      hz.g.rotation.y = hz.yaw;
    }
    g.step(18);
  });

  // 4. BENCHMARK SCENE B: POINT-BLANK INFECTED CLOSE-UP vs V1 closeup.jpg
  await captureScene('04_infected_closeup.png', 'promo_closeup.jpg', () => {
    const g = window.__game;
    document.getElementById('toasts').innerHTML = '';
    document.getElementById('subtitle').innerHTML = '';
    g.player.pos.set(-12.55, 1 * g.CFG.FH + 0.05, 0.25);
    g.player.yaw = -Math.PI / 2 + 0.08;
    g.player.pitch = 0.02;
    g.step(8);
  });

  // 5. BENCHMARK SCENE C: FLOOR 2 CCTV CONSOLE, DIESEL GENERATOR & NIGHT-VISION OVERLAY
  await captureScene('05_floor2_cctv_room.png', null, () => {
    const g = window.__game;
    g.G.chaptersSeen.add('c2');
    g.G.chaptersSeen.add('c3');
    g.G.chaptersSeen.add('c4');
    g.G.chaptersSeen.add('c5');
    document.getElementById('chapter').style.display = 'none';
    g.G.paused = false;
    g.G.uiLock = null;
    g.INV.pistol = true;
    g.INV.ammo = 42;
    g.player.weapon = 'pistol';
    g.player.floor = 2;
    for (let i = 0; i < g.world.levels.length; i++) g.world.levels[i].visible = Math.abs(i - 2) <= 1;
    // Stand inside Floor 2 S2 CCTV & POWER facing the 4-CRT CCTV console & SMG/Red Card
    g.player.pos.set(-4.8, 2 * g.CFG.FH + 0.05, -2.55);
    g.player.yaw = 0; // face -Z toward desk at z = -4.2
    g.player.pitch = -0.14;
    g.step(8);
  });

  await captureScene('05b_floor2_cctv_screen.png', null, () => {
    const g = window.__game;
    document.getElementById('fade').style.opacity = '0';
    g.openCCTV();
    // Dismiss archive text overlay so we inspect the live CRT radar + night-vision room feed
    document.getElementById('cctvLog').style.display = 'none';
    g.drawCCTV();
  });
  await page.evaluate(() => {
    document.getElementById('cctv').style.display = 'none';
    window.__game.G.uiLock = null;
  });

  // 6. BENCHMARK SCENE D: FLOOR 3 WOUNDED MR. PARK & BIOLOGY LAB BENCHES
  await captureScene('06_floor3_mr_park.png', null, () => {
    const g = window.__game;
    g.player.floor = 3;
    for (let i = 0; i < g.world.levels.length; i++) g.world.levels[i].visible = Math.abs(i - 3) <= 1;
    g.player.pos.set(9.2, 3 * g.CFG.FH + 0.05, 0.25);
    g.player.yaw = -1.28; // look toward Mr. Park at (11.8, 0.95)
    g.player.pitch = -0.22;
    g.step(12);
  });

  // 7. BENCHMARK SCENE E: FLOOR 5 JI-EUN SAFE ROOM, 4-CLUE DOSSIER & 7S CHOICE vs V1 choice.jpg
  await captureScene('07a_jieun_suspect_dossier.png', null, () => {
    const g = window.__game;
    g.player.floor = 5;
    for (let i = 0; i < g.world.levels.length; i++) g.world.levels[i].visible = Math.abs(i - 5) <= 1;
    const je = g.npcByKey('jieun');
    if (je) {
      // Face Ji-eun inside Floor 5 corridor / safe room under dramatic red strobe + flashlight
      je.setFloor(5);
      je.parts.g.position.set(-12.2, 5 * g.CFG.FH, -0.25);
      je.yaw = Math.PI / 2;
      je.parts.g.rotation.y = je.yaw;
      je.follow = true;
      je.pose = 'stand';
    }
    g.player.pos.set(-14.3, 5 * g.CFG.FH + 0.05, -0.05);
    g.player.yaw = -Math.PI / 2;
    g.player.pitch = -0.04;
    g.step(12);
    // Trigger 4-clue visual dossier
    g.setQuest(g.QI.q_jtalk);
    if (je) {
      je.li = -1;
      je.talk();
      je.talk();
      je.talk();
    }
  });

  await captureScene('07b_jieun_choice.png', 'promo_choice.jpg', () => {
    const g = window.__game;
    document.getElementById('suspect').style.display = 'none';
    g.startJieunChoice();
  }, false);

  // Resolve Trust Ji-eun so she joins us on the roof!
  await page.click('#choiceTrust');
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    document.getElementById('verdict').style.display = 'none';
  });

  // 8. BENCHMARK SCENE F: LEVEL 7 MIDNIGHT STORM ROOFTOP, FLARE, SKYLINE, BUTCHER & UH-60 vs V1 roof.jpg
  await captureScene('08_rooftop_flare_butcher_heli.png', 'promo_roof.jpg', () => {
    const g = window.__game;
    document.getElementById('objBanner').style.opacity = '0';
    document.getElementById('toasts').innerHTML = '';
    const rf = g.CFG.FLOORS;
    g.player.floor = rf;
    for (let i = 0; i < g.world.levels.length; i++) g.world.levels[i].visible = i >= rf - 1;
    if (g.world.roofGroup) g.world.roofGroup.visible = true;
    // Stand south-west of helipad (2, 3.5): dx = +7.8, dz = +5.3 -> yaw = -2.18 faces (+X, +Z) dead-center on flare & H circle!
    g.player.pos.set(-5.8, rf * g.CFG.FH + 0.05, -1.8);
    g.player.yaw = -2.18;
    g.player.pitch = 0.07;
    g.lightRoofFlare();
    // Stage The Butcher + rooftop horde + descending UH-60 in view
    const butcher = g.spawnZombie(rf, 0.8, 2.2, 'boss', null);
    butcher.state = 'chase';
    butcher.yaw = 0.95; // face toward (-5.8, -1.8)
    butcher.g.rotation.y = butcher.yaw;
    butcher.showBar();
    const r1 = g.spawnZombie(rf, 3.6, 5.1, 'runner', null);
    const r2 = g.spawnZombie(rf, -0.8, 5.4, 'shambler', null);
    r1.state = r2.state = 'chase';
    r1.yaw = r2.yaw = 0.95;
    g.setXP(0.75);
    g.step(20);
    if (g.world.heli) {
      g.world.heli.g.position.set(3.4, rf * g.CFG.FH + 6.2, 4.6);
      g.world.heli.g.rotation.y = 2.4;
    }
    g.renderer.render(g.scene, g.camera);
  });

  // 9. BENCHMARK SCENE G: DAYLIGHT DRILL HELPER-BOTS vs V1 daylight.jpg
  await page.goto(`${BASE}/play.html?qa=1&mode=lite`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.click('#btnSolo');
  await page.waitForTimeout(400);
  await page.click('#introSkip');
  await page.waitForFunction(
    () => window.__game && window.__game.G.started && window.__game.V2 && window.__game.V2.ready,
    { timeout: 45000 }
  );
  await captureScene('09_daylight_drill.png', 'promo_daylight.jpg', () => {
    const g = window.__game;
    g.INV.flashlight = true;
    g.INV.crowbar = true;
    g.player.on = true;
    g.player.floor = 1;
    for (let i = 0; i < g.world.levels.length; i++) g.world.levels[i].visible = Math.abs(i - 1) <= 1;
    g.player.pos.set(-14.5, 1 * g.CFG.FH + 0.05, -0.1);
    g.player.yaw = -Math.PI / 2;
    g.player.pitch = -0.03;
    for (const z of g.world.zombies) if (z.f === 1) z.g.visible = false;
    const b1 = g.spawnZombie(1, -11.0, 0.35, 'shambler', null);
    const b2 = g.spawnZombie(1, -9.2, -0.42, 'runner', null);
    const b3 = g.spawnZombie(1, -7.8, 0.12, 'brute', null);
    for (const bz of [b1, b2, b3]) {
      bz.state = 'chase';
      bz.yaw = Math.PI / 2;
      bz.g.rotation.y = bz.yaw;
    }
    g.step(16);
  });

  const finalLock = await page.evaluate(() => document.pointerLockElement);
  assert(finalLock === null, 'Pointer lock remained strictly NULL at end of QA run');
  assert(failedReqs.length === 0, `Zero HTTP 404/500 errors (got ${failedReqs.join(', ')})`);

  await context.close();
  await browser.close();

  if (errors.length > 0) {
    console.error('QA FAILED WITH ERRORS:\n', errors.join('\n'));
    process.exit(1);
  }
  console.log('=== HEADLESS VISUAL & RUNTIME QA 100% PASSED ===');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
