#!/usr/bin/env node
/**
 * Reproducible Tahap 1 Visual & Hand Verification Suite (D8 vs D9)
 * - Strictly headless Chromium (headless: true) for MacBook Apple M1 (8 GB RAM)
 * - Sequential single-context rendering so at most 1 heavy WebGL context runs at once
 * - Captures D8 (127.0.0.1:51864, read-only) vs D9 (127.0.0.1:51865) Retina 2x screenshots,
 *   1.0x normal-speed 30fps H.264 MP4 side-by-side clips, and M1 8GB performance benchmark.
 */
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');

const pwPath = require.resolve('playwright', {
  paths: [
    process.cwd(),
    '/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'
  ]
});
const { chromium } = require(pwPath);

const PLAYABLE_ROOT = '/Users/mac/Downloads/ManhBa_TamSinhQuan_Playable';
const OUT_DIR = path.join(PLAYABLE_ROOT, 'evidence', 'Tahap1_D9');
const SHOTS_DIR = path.join(OUT_DIR, 'shots');
const RAW_DIR = path.join(PLAYABLE_ROOT, 'production', 'temp', 'tahap1_d9_work');
const FILM_BIN = path.join(PLAYABLE_ROOT, 'production', 'film');

const PORT_D8 = Number(process.env.PORT_D8 || 51864);
const PORT_D9 = Number(process.env.PORT_D9 || 51865);

fs.mkdirSync(SHOTS_DIR, { recursive: true });
fs.mkdirSync(RAW_DIR, { recursive: true });

// Complete shot matrix covering both required subjects, 5 angles, and 2 lighting rigs + live UI
const STAGE_SHOTS = [
  // Subject 1: Manh Ba (D.glb) handing bowl to Lua (E.glb) inside Tam Sinh Quan
  { id: '01_handoff_front_lightA', subject: 'handoff', angle: 'front', light: 'A', label: 'Serah-Terima Mạnh Bà -> Lụa · Sudut Depan · Pencahayaan A (Netral Terang)' },
  { id: '02_handoff_front_lightB', subject: 'handoff', angle: 'front', light: 'B', label: 'Serah-Terima Mạnh Bà -> Lụa · Sudut Depan · Pencahayaan B (Lentera Hangat Malam)' },
  { id: '03_handoff_3q_lightA', subject: 'handoff', angle: '3q', light: 'A', label: 'Serah-Terima Mạnh Bà -> Lụa · Sudut 3/4 · Pencahayaan A (Netral Terang)' },
  { id: '04_handoff_3q_lightB', subject: 'handoff', angle: '3q', light: 'B', label: 'Serah-Terima Mạnh Bà -> Lụa · Sudut 3/4 · Pencahayaan B (Lentera Hangat Malam)' },
  { id: '05_handoff_side_lightA', subject: 'handoff', angle: 'side', light: 'A', label: 'Serah-Terima Mạnh Bà -> Lụa · Sudut Profil (Side) · Pencahayaan A (Netral Terang)' },
  { id: '06_handoff_side_lightB', subject: 'handoff', angle: 'side', light: 'B', label: 'Serah-Terima Mạnh Bà -> Lụa · Sudut Profil (Side) · Pencahayaan B (Lentera Hangat Malam)' },
  { id: '07_handoff_face_eyes_lightA', subject: 'handoff', angle: 'face', light: 'A', label: 'Close-up Wajah, Mata & Rambut Mạnh Bà & Lụa · Pencahayaan A (Netral Terang)' },
  { id: '08_handoff_face_eyes_lightB', subject: 'handoff', angle: 'face', light: 'B', label: 'Close-up Wajah, Mata & Rambut Mạnh Bà & Lụa · Pencahayaan B (Lentera Hangat Malam)' },
  { id: '09_handoff_hands_sleeve_bowl_lightA', subject: 'handoff', angle: 'hands', light: 'A', label: 'Close-up Kontak Tangan, Pergelangan, Lengan Baju & Mangkuk · Pencahayaan A' },
  { id: '10_handoff_hands_sleeve_bowl_lightB', subject: 'handoff', angle: 'hands', light: 'B', label: 'Close-up Kontak Tangan, Pergelangan, Lengan Baju & Mangkuk · Pencahayaan B' },

  // Subject 2: Main character (Ao mai do A.glb) head, shoulders, hands & bowl test
  { id: '11_hero_front_lightA', subject: 'hero', angle: 'front', light: 'A', label: 'Karakter Utama (Áo mai đỏ) Kepala-Bahu-Tangan-Mangkuk · Depan · Pencahayaan A' },
  { id: '12_hero_front_lightB', subject: 'hero', angle: 'front', light: 'B', label: 'Karakter Utama (Áo mai đỏ) Kepala-Bahu-Tangan-Mangkuk · Depan · Pencahayaan B' },
  { id: '13_hero_3q_side_lightA', subject: 'hero', angle: '3q_side', light: 'A', label: 'Áo mai đỏ & Mạnh Bà · Sudut 3/4 & Profil · Pencahayaan A (Netral Terang)' },
  { id: '14_hero_3q_side_lightB', subject: 'hero', angle: '3q_side', light: 'B', label: 'Áo mai đỏ & Mạnh Bà · Sudut 3/4 & Profil · Pencahayaan B (Lentera Hangat Malam)' },
  { id: '15_hero_face_eyes_lightA', subject: 'hero', angle: 'face', light: 'A', label: 'Close-up Wajah, Mata & Tusuk Konde Emas Áo mai đỏ · Pencahayaan A' },
  { id: '16_hero_face_eyes_lightB', subject: 'hero', angle: 'face', light: 'B', label: 'Close-up Wajah, Mata & Tusuk Konde Emas Áo mai đỏ · Pencahayaan B' },
  { id: '17_hero_hands_bowl_lightA', subject: 'hero', angle: 'hands', light: 'A', label: 'Close-up Tangan, Pergelangan, Manset Sulam & Mangkuk Áo mai đỏ · Pencahayaan A' },
  { id: '18_hero_hands_bowl_lightB', subject: 'hero', angle: 'hands', light: 'B', label: 'Close-up Tangan, Pergelangan, Manset Sulam & Mangkuk Áo mai đỏ · Pencahayaan B' }
];

async function captureBuildAssets(browser, tag, port) {
  console.log(`[${tag}] Capturing in-inn 3D shots & 1.0x 30fps video frames on port ${port}...`);
  const buildRaw = path.join(RAW_DIR, tag);
  fs.mkdirSync(path.join(buildRaw, 'clip1'), { recursive: true });
  fs.mkdirSync(path.join(buildRaw, 'clip2'), { recursive: true });

  // 1. Live game UI captures (Dialog modal clarity & Character preview testBowl) at real 1280x720 @ 2x (= 2560x1440 Retina)
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('TSQ-24-12/d2/entered-inn', 'yes');
    });
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.quan);
    // Open create / testBowl screen
    const startBtn = await page.locator('button').evaluateAll(els => els.map(e => e.dataset.k).find(k => ['begin', 'play', 'start', 'create', 'new'].includes(k)));
    if (startBtn) await page.locator(`button[data-k="${startBtn}"]`).first().click();
    await page.waitForTimeout(300);
    if (await page.locator('button[data-k="testBowl"]').count()) {
      await page.locator('button[data-k="testBowl"]').click();
      await page.waitForTimeout(1650);
    }
    await page.screenshot({ path: path.join(buildRaw, '19_live_select_character.png') });

    // Enter inn hall and open Manh Ba register/dialog modal to verify CSS backdrop-filter blur removal + indoor fog
    if (await page.locator('button[data-k="skipRoad"]').count()) {
      await page.locator('button[data-k="skipRoad"]').click();
      await page.waitForTimeout(200);
      await page.locator('button[data-k="direct"]').click();
      await page.waitForTimeout(450);
    }
    await page.screenshot({ path: path.join(buildRaw, '20_live_dialog_inn_hall.png') });
    await ctx.close();
  }

  // 2. Authentic createView(canvas) inside Tam Sinh Quan hall at real 1280x720 @ 2x desktop Retina viewport
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', e => console.error(`[${tag}] pageerror:`, e.message));
    await page.goto(`http://127.0.0.1:${port}/studio.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.inspection);

    await page.evaluate(async () => {
      const { T, V, smooth, mix, sin, cos, PI } = await import('./form.js');
      const { createView } = await import('./scene.js');
      const { fresh } = await import('./day.js');
      const { dishPoint, dress } = await import('./rig.js');
      const { bowl } = await import('./inn.js');

      document.body.style.cssText = 'margin:0;overflow:hidden;background:#161223';
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'width:100vw;height:100vh;display:block';
      document.body.replaceChildren(canvas);

      const stage = await createView(canvas);
      const { scene, camera, r, models } = stage;

      // Locate scene lights created by createView so we can toggle Lighting A (Neutral Bright) vs Lighting B (Warm Inn Night Lantern)
      const lights = [];
      scene.traverse(o => { if (o.isLight) lights.push(o); });
      const hemi = lights.find(l => l.isHemisphereLight);
      const dirs = lights.filter(l => l.isDirectionalLight);
      const pts = lights.filter(l => l.isPointLight);

      // Dedicated Lua (E.glb) & extra bowl in the inn hall for controlled Manh Ba -> Lua handoff
      const lua = dress(scene, 'E', { height: 1.68, hands: true });
      const manhBa = models['mentorD'];
      const handoffBowl = bowl(scene);
      handoffBowl.visible = false;
      lua.root.visible = false;

      const s = fresh(0);
      s.lesson = 2;
      s.zoneId = 'hall';
      s.pos = { x: 0.15, z: 1.65, a: 0, yaw: 0 };
      const ui = { mode: 'play', menu: null, spin: 0, t: 2.0, speed: 0, phase: 0, walk: false, fx: '', fxTime: 0, goal: null, quality: 1, low: false };

      // Initial warm-up update so createView sets its native pixelRatio (D8 ~1.85/1.31 vs D9 2.0) and fog
      stage.update(s, ui, 0.016);

      function applyLighting(kind) {
        if (kind === 'A') {
          // Pencahayaan A: Netral / Terang (clear studio daylight fill inside the inn)
          if (hemi) { hemi.color.set(0xf7f6fb); hemi.groundColor.set(0xcabfd2); hemi.intensity = 1.95; }
          if (dirs[0]) { dirs[0].color.set(0xfff6ec); dirs[0].intensity = 2.25; dirs[0].position.set(3.2, 6.5, 5.2); }
          if (dirs[1]) { dirs[1].color.set(0xd4e6ff); dirs[1].intensity = 1.95; dirs[1].position.set(-4.5, 4.5, 3.0); }
          pts.forEach((p, idx) => { if (idx < 2) { p.color.set(0xffcfa0); p.intensity = 3.2; } });
        } else {
          // Pencahayaan B: Lentera Hangat Penginapan Malam (warm Chinese fantasy inn lanterns)
          if (hemi) { hemi.color.set(0xffdfc8); hemi.groundColor.set(0x8e6485); hemi.intensity = 1.18; }
          if (dirs[0]) { dirs[0].color.set(0xffb974); dirs[0].intensity = 1.55; dirs[0].position.set(3.5, 5.5, 3.8); }
          if (dirs[1]) { dirs[1].color.set(0x7fb4ff); dirs[1].intensity = 2.35; dirs[1].position.set(-5.0, 4.0, -5.5); }
          if (pts[0]) { pts[0].color.set(0xff9d47); pts[0].intensity = 11.5; pts[0].distance = 8.5; pts[0].position.set(-0.2, 2.25, 1.55); }
          if (pts[1]) { pts[1].color.set(0xff843d); pts[1].intensity = 7.5; }
        }
      }

      function updateCloseDetail() {
        const probe = V();
        for (const m of [...Object.values(models), lua]) {
          if (!m?.root?.visible) continue;
          const cd = m.sk?.material?.userData?.closeDetail;
          if (!cd) continue;
          const d = camera.position.distanceTo(probe.set(m.root.position.x, m.root.position.y + 1.25, m.root.position.z));
          // Only D9 uses closeDetail in shader; setting only when already >0 preserves D8 unmodified behavior!
          if (cd.value > 0) cd.value = d < 3.2 ? 1 : mix(0.25, 1, 1 - smooth((d - 1.8) / 2.6));
        }
      }

      window.renderStageShot = (cfg) => {
        ui.t = 2.15;
        stage.update(s, ui, 0.016);
        applyLighting(cfg.light);

        const hero = stage.hero;
        for (const m of Object.values(models)) {
          m.root.visible = false;
          if (m.shade) m.shade.visible = false;
        }
        stage.carry.visible = false;
        handoffBowl.visible = false;
        lua.root.visible = false;

        // Center in the warm main hall of Tam Sinh Quan (x=0, z=0.6) with columns, lanterns & silk rug behind
        const cx = 0, cz = 0.6;
        if (cfg.subject === 'handoff') {
          manhBa.root.visible = manhBa.shade.visible = true;
          lua.root.visible = true;
          const t = 1.033;
          manhBa.root.position.set(cx - 0.43, 0, cz);
          manhBa.root.rotation.y = PI / 2;
          manhBa.shade.position.set(cx - 0.43, 0.022, cz);
          lua.root.position.set(cx + 0.43, 0, cz);
          lua.root.rotation.y = -PI / 2;

          manhBa.pose(2.15, {
            carry: 1 - smooth((t - 1.09) / 0.5),
            offer: 0.17 * smooth(t / 0.76) * (1 - smooth((t - 1.18) / 0.58)),
            exchange: smooth(t / 0.75),
            down: 0.2,
            talk: 0.38
          });
          lua.pose(2.15, {
            carry: smooth((t - 0.38) / 0.62),
            exchange: 1 - smooth((t - 1.16) / 0.42),
            down: 0.24
          });
          scene.updateMatrixWorld(true);
          handoffBowl.visible = true;
          handoffBowl.userData.broth.color.set(0xd96e34);
          handoffBowl.position.copy(dishPoint(manhBa)).lerp(dishPoint(lua), smooth((t - 0.88) / 0.33));

          if (cfg.angle === 'front') {
            camera.fov = 38;
            camera.position.set(cx, 1.32, cz + 2.15);
            camera.lookAt(cx, 1.14, cz);
          } else if (cfg.angle === '3q') {
            camera.fov = 37;
            camera.position.set(cx + 1.18, 1.38, cz + 1.78);
            camera.lookAt(cx - 0.04, 1.16, cz);
          } else if (cfg.angle === 'side') {
            camera.fov = 34;
            camera.position.set(cx, 1.24, cz + 1.52);
            camera.lookAt(cx, 1.16, cz);
          } else if (cfg.angle === 'face') {
            // Frame Manh Ba face & eyes clearly at 3/4 portrait with Lua beside
            manhBa.root.position.set(cx - 0.22, 0, cz);
            manhBa.root.rotation.y = 0.32;
            lua.root.position.set(cx + 0.24, 0, cz - 0.08);
            lua.root.rotation.y = -0.35;
            manhBa.pose(2.15, { down: 0.08, talk: 0.28, look: 0.12 });
            lua.pose(2.15, { down: 0.08, look: -0.14 });
            handoffBowl.visible = false;
            scene.updateMatrixWorld(true);
            camera.fov = 28;
            camera.position.set(cx, 1.56, cz + 1.16);
            camera.lookAt(cx + 0.01, 1.53, cz);
          } else if (cfg.angle === 'hands') {
            camera.fov = 27;
            camera.position.set(cx + 0.03, 1.16, cz + 0.88);
            camera.lookAt(cx, 1.045, cz);
          }
        } else {
          // Subject 2: Hero (Ao mai do) head, shoulders, hands & bowl
          hero.root.visible = hero.shade.visible = true;
          hero.root.position.set(cx, 0, cz);
          hero.shade.position.set(cx, 0.022, cz);
          handoffBowl.visible = true;
          handoffBowl.userData.broth.color.set(0xe06a3b);

          if (cfg.angle === 'front') {
            hero.root.rotation.y = 0.06;
            hero.pose(2.15, { carry: 1, down: 0.12, look: 0.08 });
            hero.wardrobe?.();
            scene.updateMatrixWorld(true);
            handoffBowl.position.copy(dishPoint(hero));
            camera.fov = 36;
            camera.position.set(cx, 1.34, cz + 1.72);
            camera.lookAt(cx, 1.22, cz + 0.12);
          } else if (cfg.angle === '3q_side') {
            // Left: Ao mai do at 3/4, Right: Ao mai do / Manh Ba in profile holding bowl
            hero.root.position.set(cx - 0.25, 0, cz);
            hero.root.rotation.y = 0.58;
            hero.pose(2.15, { carry: 1, down: 0.12 });
            hero.wardrobe?.();
            manhBa.root.visible = manhBa.shade.visible = true;
            manhBa.root.position.set(cx + 0.28, 0, cz);
            manhBa.root.rotation.y = -PI / 2;
            manhBa.pose(2.15, { carry: 1, down: 0.14 });
            scene.updateMatrixWorld(true);
            handoffBowl.position.copy(dishPoint(hero));
            stage.carry.visible = true;
            stage.carry.position.copy(dishPoint(manhBa));
            camera.fov = 37;
            camera.position.set(cx, 1.33, cz + 1.88);
            camera.lookAt(cx + 0.02, 1.22, cz + 0.08);
          } else if (cfg.angle === 'face') {
            hero.root.rotation.y = -0.18;
            hero.pose(2.15, { carry: 0, down: 0.05, look: 0.14 });
            hero.wardrobe?.();
            handoffBowl.visible = false;
            scene.updateMatrixWorld(true);
            camera.fov = 26;
            camera.position.set(cx, 1.58, cz + 0.92);
            camera.lookAt(cx, 1.555, cz);
          } else if (cfg.angle === 'hands') {
            hero.root.rotation.y = 0.42;
            hero.pose(2.15, { carry: 1, down: 0.14 });
            hero.wardrobe?.();
            scene.updateMatrixWorld(true);
            handoffBowl.position.copy(dishPoint(hero));
            camera.fov = 26;
            camera.position.set(cx + 0.16, 1.18, cz + 0.92);
            camera.lookAt(cx + 0.06, 1.055, cz + 0.26);
          }
        }
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        updateCloseDetail();
        r.render(scene, camera);
      };

      // Clip 1 (8.0s @ 30fps = 240 frames, 1.0x speed): Idle breathing, blinking, gaze reaction & silk sway under Light A (0-4s) & Light B (4-8s)
      window.renderClip1Frame = (tSec) => {
        ui.t = tSec;
        stage.update(s, ui, 1 / 30);
        applyLighting(tSec < 4.0 ? 'A' : 'B');
        const hero = stage.hero;
        for (const m of Object.values(models)) {
          m.root.visible = false;
          if (m.shade) m.shade.visible = false;
        }
        stage.carry.visible = false;
        handoffBowl.visible = true;
        handoffBowl.userData.broth.color.set(0xd96e34);

        const cx = 0, cz = 0.6;
        hero.root.visible = hero.shade.visible = true;
        manhBa.root.visible = manhBa.shade.visible = true;
        lua.root.visible = true;

        hero.root.position.set(cx, 0, cz + 0.12);
        hero.root.rotation.y = 0.14 * sin(tSec * 0.85);
        manhBa.root.position.set(cx - 0.46, 0, cz - 0.18);
        manhBa.root.rotation.y = 0.34;
        lua.root.position.set(cx + 0.46, 0, cz - 0.18);
        lua.root.rotation.y = -0.36;

        // Ensure two clear natural blinks fall inside the 8s window (around t=1.3s and t=5.1s)
        const pulse = u => smooth(u / 0.10) * (1 - smooth((u - 0.13) / 0.15));
        const blink = Math.max(pulse(tSec - 1.25), pulse(tSec - 5.05));
        const talk = smooth((tSec - 2.0) / 0.3) * (1 - smooth((tSec - 3.4) / 0.3)) + smooth((tSec - 5.6) / 0.3) * (1 - smooth((tSec - 7.1) / 0.3));

        hero.pose(tSec, { carry: 1, down: 0.08, look: 0.32 * sin(tSec * 1.15), blink, talk: 0.45 * talk });
        hero.wardrobe?.();
        manhBa.pose(tSec + 0.35, { down: 0.10, look: 0.24 * cos(tSec * 0.95), talk: 0.5 * (1 - talk) });
        lua.pose(tSec + 0.7, { down: 0.12, look: -0.26 * sin(tSec * 1.05), sew: 0.22 });

        scene.updateMatrixWorld(true);
        handoffBowl.position.copy(dishPoint(hero));
        camera.fov = 34;
        camera.position.set(cx + 0.12 * sin(tSec * 0.45), 1.41, cz + 1.62);
        camera.lookAt(cx, 1.33, cz + 0.02);
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        updateCloseDetail();
        r.render(scene, camera);
      };

      // Clip 2 (10.0s @ 30fps = 300 frames, 1.0x real-time speed): Manh Ba lifting & handing bowl to Lua, Lua receiving & cradling bowl
      window.renderClip2Frame = (tSec) => {
        ui.t = 3.0 + tSec;
        stage.update(s, ui, 1 / 30);
        applyLighting('B');
        for (const m of Object.values(models)) {
          m.root.visible = false;
          if (m.shade) m.shade.visible = false;
        }
        stage.carry.visible = false;

        const cx = 0, cz = 0.6;
        manhBa.root.visible = manhBa.shade.visible = true;
        lua.root.visible = true;
        manhBa.root.position.set(cx - 0.43, 0, cz);
        manhBa.root.rotation.y = PI / 2;
        manhBa.shade.position.set(cx - 0.43, 0.022, cz);
        lua.root.position.set(cx + 0.43, 0, cz);
        lua.root.rotation.y = -PI / 2;

        // Real-time 1.0x handoff choreography over 10.0s:
        // 0.0-1.6s: Manh Ba holds warm bowl & speaks gently
        // 1.6-5.2s: Manh Ba extends bowl (exchange), Lua raises hands to receive; smooth takeover around tSec ~ 3.4-4.2s
        // 5.2-8.2s: Lua cradles bowl, lifts slightly to sip/inhale warm steam while Manh Ba lowers arms gracefully
        // 8.2-10.0s: Lua holds bowl peacefully & nods
        const u = Math.max(0, (tSec - 1.6) / 2.2); // maps 1.6..3.8s -> 0..1.0 matching game roomGive timing
        const mbCarry = tSec < 1.6 ? 1 : 1 - smooth((tSec - 3.95) / 1.05);
        const mbOffer = 0.18 * smooth((tSec - 1.4) / 1.1) * (1 - smooth((tSec - 4.1) / 1.1));
        const mbExchange = smooth((tSec - 1.5) / 1.25) * (1 - smooth((tSec - 5.2) / 1.0));

        const luaCarry = smooth((tSec - 2.1) / 1.15);
        const luaExchange = smooth((tSec - 2.0) / 0.9) * (1 - smooth((tSec - 4.35) / 0.85));
        const luaDrink = 0.55 * smooth((tSec - 5.6) / 1.1) * (1 - smooth((tSec - 7.9) / 1.0));

        manhBa.pose(3.0 + tSec, {
          carry: mbCarry,
          offer: mbOffer,
          exchange: mbExchange,
          down: 0.18 + 0.06 * mbOffer,
          talk: tSec < 2.6 ? 0.55 : 0
        });
        lua.pose(3.4 + tSec, {
          carry: luaCarry,
          exchange: luaExchange,
          drink: luaDrink,
          roomSip: true,
          down: 0.24 - 0.14 * luaDrink,
          talk: tSec > 8.3 ? 0.42 : 0
        });

        scene.updateMatrixWorld(true);
        handoffBowl.visible = true;
        handoffBowl.userData.broth.color.set(0xd96e34);
        const transfer = smooth((tSec - 3.35) / 0.72);
        handoffBowl.position.copy(dishPoint(manhBa)).lerp(dishPoint(lua), transfer);

        // Smooth camera move: 0-3.0s upper-body two-shot (faces, shoulders, sleeves, bowl) -> 3.0-6.2s close-up on hands/wrists/sleeves/bowl -> 6.2-10.0s gentle pull back to Lua & Manh Ba
        const zoomIn = smooth((tSec - 2.1) / 1.35) * (1 - smooth((tSec - 6.0) / 1.45));
        camera.fov = mix(36, 27.5, zoomIn);
        camera.position.set(
          mix(cx + 0.22, cx + 0.04, zoomIn),
          mix(1.31, 1.16, zoomIn),
          mix(cz + 1.82, cz + 0.92, zoomIn)
        );
        camera.lookAt(
          cx,
          mix(1.19, 1.055, zoomIn),
          cz
        );
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        updateCloseDetail();
        r.render(scene, camera);
        return u;
      };
    });

    for (const shot of STAGE_SHOTS) {
      await page.evaluate(cfg => window.renderStageShot(cfg), shot);
      await page.screenshot({ path: path.join(buildRaw, `${shot.id}.png`) });
    }

    // Clip 1: 240 frames (8.0s @ 30fps), cropping center 640x720 CSS region (= 1280x1440 Retina px)
    for (let i = 0; i < 240; i++) {
      await page.evaluate(t => window.renderClip1Frame(t), i / 30);
      await page.screenshot({ path: path.join(buildRaw, 'clip1', `f_${String(i).padStart(4, '0')}.jpg`), clip: { x: 320, y: 0, width: 640, height: 720 }, type: 'jpeg', quality: 92 });
    }

    // Clip 2: 300 frames (10.0s @ 30fps), cropping center 640x720 CSS region (= 1280x1440 Retina px)
    for (let i = 0; i < 300; i++) {
      await page.evaluate(t => window.renderClip2Frame(t), i / 30);
      await page.screenshot({ path: path.join(buildRaw, 'clip2', `f_${String(i).padStart(4, '0')}.jpg`), clip: { x: 320, y: 0, width: 640, height: 720 }, type: 'jpeg', quality: 92 });
    }

    await ctx.close();
  }
}

async function compositeSideBySideAndEncode(browser) {
  console.log('[Composite] Joining D8 (Left) vs D9 (Right) Retina screenshots & encoding 1.0x MP4 clips...');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.setContent('<!doctype html><body style="margin:0;background:#000"><canvas id="c"></canvas></body>');

  const allPairs = [
    ...STAGE_SHOTS.map(s => ({ file: `${s.id}.png`, title: s.label, fullWide: false })),
    { file: '19_live_select_character.png', title: 'Layar Pilih Karakter & Uji Mangkuk Live (index.html) · Kalibrasi Fog & Retina 2.0x', fullWide: true },
    { file: '20_live_dialog_inn_hall.png', title: 'Dialog Mạnh Bà Live di Aula Penginapan · Tanpa CSS Backdrop Blur & Fog Jernih', fullWide: true }
  ];

  for (const item of allPairs) {
    const b8 = fs.readFileSync(path.join(RAW_DIR, 'D8', item.file)).toString('base64');
    const b9 = fs.readFileSync(path.join(RAW_DIR, 'D9', item.file)).toString('base64');
    const dataUrl = await page.evaluate(async ([d8, d9, title, fullWide]) => {
      const load = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
      const [im8, im9] = await Promise.all([load('data:image/png;base64,' + d8), load('data:image/png;base64,' + d9)]);
      const c = document.getElementById('c');
      const g = c.getContext('2d');
      if (fullWide) {
        // Full 16:9 side-by-side (each 1280x720 + 88px header = 2560x808) so 100% of live UI & 3D hall is visible
        c.width = 2560; c.height = 808;
        g.fillStyle = '#0f0b18'; g.fillRect(0, 0, 2560, 808);
        g.drawImage(im8, 0, 0, 2560, 1440, 0, 88, 1278, 720);
        g.drawImage(im9, 0, 0, 2560, 1440, 1282, 88, 1278, 720);
        g.fillStyle = 'rgba(236, 190, 119, 0.78)';
        g.fillRect(1278, 88, 4, 720);
      } else {
        // 1:1 native Retina pixel crop (center 1280x1440 of 2560x1440) so zero downscaling hides Retina sharpness!
        c.width = 2560; c.height = 1440;
        g.drawImage(im8, 640, 0, 1280, 1440, 0, 0, 1280, 1440);
        g.drawImage(im9, 640, 0, 1280, 1440, 1280, 0, 1280, 1440);
        g.fillStyle = 'rgba(236, 190, 119, 0.78)';
        g.fillRect(1278, 0, 4, 1440);
      }

      // Top title bar & D8 / D9 badges
      g.fillStyle = 'rgba(15, 11, 24, 0.84)';
      g.fillRect(0, 0, 2560, 88);
      g.fillStyle = '#ffe9c2';
      g.font = '600 28px system-ui, -apple-system, sans-serif';
      g.textAlign = 'center';
      g.fillText(title, 1280, 54);

      g.textAlign = 'left';
      g.fillStyle = '#7a2f39';
      g.fillRect(24, 18, 395, 52);
      g.strokeStyle = '#f2b8a2'; g.lineWidth = 2; g.strokeRect(24, 18, 395, 52);
      g.fillStyle = '#fff0d8'; g.font = '700 24px system-ui, -apple-system, sans-serif';
      g.fillText('D8 Baseline (Port 51864)', 42, 52);

      g.textAlign = 'right';
      g.fillStyle = '#1f594e';
      g.fillRect(2560 - 419, 18, 395, 52);
      g.strokeStyle = '#9bf2df'; g.lineWidth = 2; g.strokeRect(2560 - 419, 18, 395, 52);
      g.fillStyle = '#ebfff9';
      g.fillText('D9 Tahap 1 Fix (Port 51865)', 2560 - 42, 52);

      return c.toDataURL('image/png');
    }, [b8, b9, item.title, item.fullWide]);

    fs.writeFileSync(path.join(SHOTS_DIR, item.file), Buffer.from(dataUrl.split(',')[1], 'base64'));
  }

  // Encode Clip 1 (240 frames @ 30fps = 8.00s) & Clip 2 (300 frames @ 30fps = 10.00s) at 1280x720 H.264 MP4
  const clips = [
    { key: 'clip1', count: 240, outName: 'clip1-idle-react-D8vsD9.mp4', subtitle: '1.0x Normal Speed · Idle, Bernapas, Berkedip, Reaksi & Kilau Sutra (Pencahayaan A -> B)' },
    { key: 'clip2', count: 300, outName: 'clip2-handoff-ManhBa-Lua-D8vsD9.mp4', subtitle: '1.0x Normal Speed · Serah-Terima Mangkuk Mạnh Bà -> Lụa (Kontak Tangan & Lengan Baju)' }
  ];

  for (const clip of clips) {
    const prefix = path.join(RAW_DIR, clip.key + '_mux');
    for (const ext of ['.frames', '.index', '.pcm', '.full']) {
      if (fs.existsSync(prefix + ext)) fs.unlinkSync(prefix + ext);
    }
    const fdFrames = fs.openSync(prefix + '.frames', 'w');
    const fdIndex = fs.openSync(prefix + '.index', 'w');
    let offset = 0;

    for (let i = 0; i < clip.count; i++) {
      const fn = `f_${String(i).padStart(4, '0')}.jpg`;
      const b8 = fs.readFileSync(path.join(RAW_DIR, 'D8', clip.key, fn)).toString('base64');
      const b9 = fs.readFileSync(path.join(RAW_DIR, 'D9', clip.key, fn)).toString('base64');
      const jpgUrl = await page.evaluate(async ([d8, d9, sub, secText]) => {
        const load = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
        const [im8, im9] = await Promise.all([load('data:image/jpeg;base64,' + d8), load('data:image/jpeg;base64,' + d9)]);
        const c = document.getElementById('c');
        c.width = 1280; c.height = 720;
        const g = c.getContext('2d');
        g.drawImage(im8, 0, 0, 640, 720);
        g.drawImage(im9, 640, 0, 640, 720);
        g.fillStyle = 'rgba(236, 190, 119, 0.8)';
        g.fillRect(639, 0, 2, 720);

        g.fillStyle = 'rgba(15, 11, 24, 0.82)';
        g.fillRect(0, 0, 1280, 44);
        g.fillStyle = '#7a2f39'; g.fillRect(12, 8, 178, 28);
        g.fillStyle = '#fff0d8'; g.font = '700 13px system-ui, sans-serif'; g.textAlign = 'left';
        g.fillText('D8 Baseline (51864)', 22, 27);

        g.fillStyle = '#1f594e'; g.fillRect(1280 - 190, 8, 178, 28);
        g.fillStyle = '#ebfff9'; g.textAlign = 'right';
        g.fillText('D9 Tahap 1 (51865)', 1280 - 22, 27);

        g.fillStyle = '#ffe9c2'; g.font = '600 14px system-ui, sans-serif'; g.textAlign = 'center';
        g.fillText(sub + ' · ' + secText, 640, 27);
        return c.toDataURL('image/jpeg', 0.92);
      }, [b8, b9, clip.subtitle, (i / 30).toFixed(2) + 's']);

      const bytes = Buffer.from(jpgUrl.split(',')[1], 'base64');
      const stampMs = Math.round((i * 1000) / 30);
      fs.writeSync(fdFrames, bytes);
      fs.writeSync(fdIndex, `${stampMs} ${offset} ${bytes.length}\n`);
      offset += bytes.length;
    }
    fs.closeSync(fdFrames);
    fs.closeSync(fdIndex);

    const durMs = Math.round((clip.count * 1000) / 30);
    // Gentle chime/room tone 16-bit mono 44.1kHz PCM so audio track is valid on mobile/desktop players
    const totalSamples = Math.round(durMs * 44.1);
    const pcm = Buffer.alloc(totalSamples * 2);
    for (let s = 0; s < totalSamples; s++) {
      const t = s / 44100;
      const env = Math.exp(-((t % 4.0) * 1.8)) * 0.035;
      const val = Math.round((Math.sin(2 * Math.PI * 396 * t) * 0.6 + Math.sin(2 * Math.PI * 528 * t) * 0.4) * env * 32767);
      pcm.writeInt16LE(val, s * 2);
    }
    fs.writeFileSync(prefix + '.pcm', pcm);
    fs.writeFileSync(prefix + '.full', `0 ${durMs}\n`);

    const outMp4 = path.join(OUT_DIR, clip.outName);
    if (fs.existsSync(outMp4)) fs.unlinkSync(outMp4);
    cp.execFileSync(FILM_BIN, [prefix, outMp4, prefix + '.full'], { stdio: 'inherit' });
    console.log(`[MP4] Encoded ${outMp4} (${(fs.statSync(outMp4).size / 1024 / 1024).toFixed(2)} MB)`);
  }

  await ctx.close();
}

async function runBenchmark(browser) {
  console.log('[Benchmark] Running 300-frame M1 8GB active inn benchmark (1280x720 & 1440x900 @ 2x)...');
  const results = [];
  for (const [width, height] of [[1280, 720], [1440, 900]]) {
    for (const [label, port] of [['D8', PORT_D8], ['D9', PORT_D9]]) {
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.addInitScript(() => { localStorage.setItem('TSQ-24-12/d2/entered-inn', 'yes'); });
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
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
          drawCalls: s.draws
        };
      });
      await ctx.close();
      const row = { build: label, port, resolution: `${width}x${height}`, ...metrics };
      console.log('  ->', JSON.stringify(row));
      results.push(row);
    }
  }
  const benchPath = path.join(OUT_DIR, 'benchmark-m1.json');
  fs.writeFileSync(benchPath, JSON.stringify({
    device: 'Apple M1 MacBook (8 GB RAM)',
    browser: 'Headless Chromium (headless: true, deviceScaleFactor: 2)',
    timestampUtc: new Date().toISOString(),
    results
  }, null, 2));
  console.log(`[Benchmark] Saved ${benchPath}`);
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await captureBuildAssets(browser, 'D8', PORT_D8);
    await captureBuildAssets(browser, 'D9', PORT_D9);
    await compositeSideBySideAndEncode(browser);
    await runBenchmark(browser);
  } finally {
    await browser.close();
    // Clean temporary frame scratch directory so disk stays tidy
    fs.rmSync(RAW_DIR, { recursive: true, force: true });
  }
  console.log('ALL TAHAP 1 D8 vs D9 EVIDENCE GENERATED SUCCESSFULLY!');
})();
