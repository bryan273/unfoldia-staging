/**
 * WHAT IF? Dreamlife V3 - Pass 5.1 Reusable W2 Character Performance & 2.5D Stage System.
 *
 * Strictly scoped to W2 stories (never touches frozen Story 03).
 * Respects prefers-reduced-motion / data-still="true" (instant clean static fallback).
 *
 * Features:
 *  1. Multi-plane 2D character rigging (grounded base stance, upper-ribcage breathing plane,
 *     phase-lagged hair/sleeve periphery sway, and registered eyelid-blink + head/gaze phrasing)
 *     instead of bobbing a flat portrait up and down.
 *  2. Stochastic natural human blink scheduler (2.8s-6.4s intervals, 18% natural double-blink,
 *     slow emotional blink on vulnerable/warm beats, crisp alert blink on shocked/angry beats,
 *     and turn-handoff listener blink).
 *  3. Directional entrances, emotional micro-pauses, reaction gestures, and active-speaker vs
 *     attentive-listener two-character depth separation.
 *  4. Restrained 30fps 2.5D environmental atmosphere layer (candlelight flicker & embers,
 *     lantern motes, strictly outdoor parallax snow, exterior/window rain, horror hotel voltage
 *     dip & dust motes, boiler steam/ash, and golden sunbeam dust) with strict indoor/outdoor
 *     verification (zero snow inside caves or indoor halls).
 */

const INDOOR_BG_RE = /(?:INTERIOR|CHAMBER|BRIDAL|SEDAN|CARRIAGE|STUDY|SECRET|BOOKSHELF|ARCHIVE|HALL|THRONE|BANQUET|CAVE|TENT|TAVERN|INN_WOUND|ROOM|LOBBY|RECEPTION|ELEVATOR|CORRIDOR|BOILER|TEA_ROOM|COMPARTMENT|OFFICE|PENTHOUSE|MANOR|KITCHEN|VAULT|STAIR|DINING)/i;
const INDOOR_VI_RE = /(?:bên trong|hỷ phòng|tân phòng|kiệu|xe ngựa|thư phòng|mật thất|đại điện|chính điện|kim loan|hang đá|lều|phòng|sảnh|quầy lễ tân|thang máy|hành lang|hầm lò|kho lưu trữ|toa|khoang|văn phòng|nhà bếp)/iu;

/**
 * Determine whether a background represents an enclosed indoor space where
 * fullscreen outdoor snow/rain particles must NOT fall across characters.
 */
export function isW2IndoorEnvironment(bgId = "", bgMeta = null) {
  const idStr = String(bgId || "");
  const titleStr = String(bgMeta?.title || "");
  if (/COURTYARD|GARDEN|GATE|BRIDGE|ROOFTOP|PLATFORM|RIVER|DOCK|FOREST|PEAK|SQUARE|STEPS_DAWN|EXTERIOR|MẶT TIỀN|SÂN THƯỢNG|SÂN MƯA|NGOÀI CỔNG|BẾN THUYỀN/iu.test(`${idStr} ${titleStr}`)) {
    return false;
  }
  return INDOOR_BG_RE.test(idStr) || INDOOR_VI_RE.test(titleStr);
}

/**
 * Resolve the restrained 2.5D environmental effect profile for a W2 scene.
 */
export function resolveW2EnvProfile({ storyId = "", bgId = "", bgMeta = null, w2Tab = 1 }) {
  const id = String(bgId || "").toUpperCase();
  const title = String(bgMeta?.title || "");
  const combined = `${id} ${title}`;
  const indoor = isW2IndoorEnvironment(bgId, bgMeta);
  const weather = String(bgMeta?.weather || "").toLowerCase();
  const time = String(bgMeta?.time || "").toLowerCase();
  const tab = Number(w2Tab || 1);

  if (tab === 6 || storyId === "w2_s05") {
    if (/DAWN|BÌNH MINH|BG_S05_20|STEPS/iu.test(combined) || time === "dawn") {
      return { mode: "sunbeam_dust", indoor, count: 22, tint: [255, 226, 168], flicker: false };
    }
    if (/BOILER|LÒ SƯỞI|1938|CHÁY|ASH|TRO BỤI|BG_S05_18|BG_S05_19/iu.test(combined) || weather === "embers") {
      return { mode: "boiler_steam_ash", indoor: true, count: 24, tint: [232, 188, 146], flicker: true };
    }
    if (!indoor && (weather === "rain" || /MƯA|BG_S05_01|ROOFTOP|SÂN THƯỢNG/iu.test(combined))) {
      return { mode: "rain_mist", indoor: false, count: 32, tint: [185, 208, 224], flicker: false };
    }
    return { mode: "horror_hotel_motes", indoor: true, count: 20, tint: [218, 202, 152], flicker: true };
  }

  if (/SIEGE|FIRE|BURNING|CHÁY|LỬA|KHO LƯƠNG|BINH BIẾN/iu.test(combined) || weather === "embers") {
    return { mode: "fire_embers", indoor, count: 28, tint: [255, 154, 72], flicker: true };
  }

  if (indoor) {
    if (/PENTHOUSE|S02_01|DINING_CAR|CỬA SỔ MƯA/iu.test(combined)) {
      return { mode: "window_bokeh_motes", indoor: true, count: 18, tint: [188, 214, 242], flicker: false };
    }
    if (/MORNING|DAWN|KITCHEN|MANOR_MORNING|SỚM|BAN MAI|BÌNH MINH/iu.test(combined) || time === "dawn" || time === "day") {
      return { mode: "sunbeam_dust", indoor: true, count: 20, tint: [255, 232, 184], flicker: false };
    }
    if (/TRAIN|COMPARTMENT|TOA|KHOANG/iu.test(combined)) {
      return { mode: "warm_lamp_motes", indoor: true, count: 16, tint: [248, 208, 142], flicker: false };
    }
    return { mode: "candle_motes", indoor: true, count: 18, tint: [255, 198, 118], flicker: true };
  }

  // Outdoor environments
  if (weather === "snow" || /SNOW|TUYẾT|WINTER|PLATFORM|SNOW_PEAK|BORDER_CAMP/iu.test(combined)) {
    return { mode: "snow_parallax", indoor: false, count: 34, tint: [240, 247, 255], flicker: false };
  }
  if (weather === "rain" || /RAIN|MƯA|STORM|ROOFTOP/iu.test(combined)) {
    return { mode: "rain_mist", indoor: false, count: 34, tint: [192, 214, 236], flicker: false };
  }
  if (/MAPLE|AUTUMN|PHONG|THU|SPRING|GIANG NAM|TÂY HỒ|PEACH|ĐÀO|PROCESSION/iu.test(combined) || weather === "petals") {
    const isMaple = /MAPLE|AUTUMN|PHONG|THU/iu.test(combined);
    return {
      mode: "petals_breeze",
      indoor: false,
      count: 22,
      tint: isMaple ? [224, 92, 68] : [252, 204, 212],
      flicker: false,
    };
  }
  if (/LANTERN|RIVER|HOA ĐĂNG|BẾN|BAMBOO|TRÚC|PINE|GOTHIC|W2091/iu.test(combined)) {
    const isGothic = /PINE|GOTHIC|W2091/iu.test(combined) || tab === 10;
    return {
      mode: "mist_lanterns",
      indoor: false,
      count: 22,
      tint: isGothic ? [196, 212, 226] : [255, 204, 124],
      flicker: false,
    };
  }
  return { mode: "sunbeam_dust", indoor: false, count: 18, tint: [255, 232, 188], flicker: false };
}

function stemOf(src) {
  if (!src || typeof src !== "string") return "";
  if (src.startsWith("data:")) return "";
  const file = src.split("?")[0].split("/").pop() || "";
  return file.replace(/\.(webp|png|jpe?g)$/i, "");
}

function blinkUrlForSrc(src) {
  if (!src || typeof src !== "string" || !src.includes("/w2_pass5/")) return null;
  return src.replace(/\.(webp|png)(\?.*)?$/i, "_blink.webp$2");
}

/**
 * Attach the W2 Character Performance & 2.5D Environment Controller to an episode stage.
 */
export function createW2PerformanceDirector({ root, stage, bgLayer, spriteLayer, ensemble, wings, signal, reduced, hasAsset = null }) {
  const envCanvas = document.createElement("canvas");
  envCanvas.className = "w2-env-fx";
  envCanvas.setAttribute("aria-hidden", "true");
  stage.insertBefore(envCanvas, ensemble);
  const ctx = envCanvas.getContext("2d", { alpha: true });

  const blinkAvailCache = new Map(); // blinkUrl -> boolean
  const slotState = {
    left: { actor: "", expr: "", nextBlinkAt: 0, blinkPhase: 0, doubleQueued: false },
    right: { actor: "", expr: "", nextBlinkAt: 0, blinkPhase: 0, doubleQueued: false },
  };

  let activeProfile = null;
  let particles = [];
  let rafId = 0;
  let lastTick = 0;
  let flickerPhase = 0;

  function scheduleNextBlink(slotObj, now, expr = "neutral", immediateTurnShift = false) {
    if (immediateTurnShift) {
      slotObj.nextBlinkAt = now + 180 + Math.random() * 260;
      slotObj.doubleQueued = false;
      return;
    }
    const baseMin = expr === "shocked" || expr === "angry" ? 2100 : expr === "vulnerable" ? 2600 : 3000;
    const span = expr === "vulnerable" ? 2600 : 3400;
    slotObj.nextBlinkAt = now + baseMin + Math.random() * span;
    slotObj.doubleQueued = Math.random() < 0.18;
  }

  function probeBlinkAsset(url) {
    if (!url) return;
    if (blinkAvailCache.has(url)) return;
    blinkAvailCache.set(url, false);
    const probe = new Image();
    probe.decoding = "async";
    probe.onload = () => {
      blinkAvailCache.set(url, true);
    };
    probe.onerror = () => {
      blinkAvailCache.set(url, false);
    };
    probe.src = url;
  }

  function decorateActorLayer(layerEl, slotName, { actorId, expr, isSpeaking, isProp, reducedNow, actorChanged, exprChanged }) {
    if (!layerEl) return;
    const baseImg = layerEl.querySelector(":scope > img:not(.w2-perf-clone)");
    if (!baseImg) return;
    const src = baseImg.getAttribute("src") || "";
    const isPaintedW2 = src.includes("/w2_pass5/") && !isProp;

    // Clean up rig clones when reduced-motion is active or when showing a prop/SVG
    if (reducedNow || !isPaintedW2) {
      for (const extra of layerEl.querySelectorAll(".w2-perf-clone")) extra.remove();
      delete layerEl.dataset.w2PerfRole;
      delete layerEl.dataset.w2Emotion;
      return;
    }

    layerEl.dataset.w2PerfRole = isSpeaking ? "speaking" : "listening";
    layerEl.dataset.w2Emotion = expr || "neutral";
    layerEl.dataset.w2Slot = slotName;

    // Ensure 3-plane layered clones exist:
    //  1) baseImg (grounded torso & head anchor)
    //  2) breathImg (masked upper-chest/shoulder ribcage breathing plane)
    //  3) secondaryImg (masked lower hair & outer sleeve micro-sway plane)
    //  4) blinkImg (pixel-registered closed-eyelid patch/frame, toggled smoothly by stochastic blink timer)
    let breathImg = layerEl.querySelector(":scope > img.w2-rig-breath");
    if (!breathImg) {
      breathImg = document.createElement("img");
      breathImg.className = "w2-perf-clone w2-rig-breath";
      breathImg.alt = "";
      breathImg.setAttribute("aria-hidden", "true");
      layerEl.append(breathImg);
    }
    if (breathImg.getAttribute("src") !== src) breathImg.src = src;

    let secImg = layerEl.querySelector(":scope > img.w2-rig-secondary");
    if (!secImg) {
      secImg = document.createElement("img");
      secImg.className = "w2-perf-clone w2-rig-secondary";
      secImg.alt = "";
      secImg.setAttribute("aria-hidden", "true");
      layerEl.append(secImg);
    }
    if (secImg.getAttribute("src") !== src) secImg.src = src;

    const stem = stemOf(src);
    const hasRegisteredBlink = typeof hasAsset === "function" ? Boolean(stem && hasAsset(stem + "_blink")) : false;
    const blinkUrl = hasRegisteredBlink ? blinkUrlForSrc(src) : null;
    if (blinkUrl) probeBlinkAsset(blinkUrl);
    let blinkImg = layerEl.querySelector(":scope > img.w2-rig-blink");
    if (blinkUrl) {
      if (!blinkImg) {
        blinkImg = document.createElement("img");
        blinkImg.className = "w2-perf-clone w2-rig-blink";
        blinkImg.alt = "";
        blinkImg.setAttribute("aria-hidden", "true");
        blinkImg.style.opacity = "0";
        blinkImg.onerror = () => {
          blinkAvailCache.set(blinkUrl, false);
          blinkImg.style.opacity = "0";
        };
        blinkImg.onload = () => {
          blinkAvailCache.set(blinkUrl, true);
        };
        layerEl.append(blinkImg);
      }
      if (blinkImg.getAttribute("src") !== blinkUrl) {
        blinkImg.style.opacity = "0";
        blinkImg.src = blinkUrl;
      }
    } else if (blinkImg) {
      blinkImg.remove();
    }

    // Controlled directional entrance or emotional micro-gesture (never warps face)
    if (actorChanged && layerEl.animate) {
      const dirX = slotName === "left" ? -16 : 16;
      layerEl.animate(
        [
          { opacity: 0.78, transform: `translate3d(${dirX}px, 3px, 0)` },
          { opacity: 1, transform: "translate3d(0, 0, 0)" },
        ],
        { duration: 430, easing: "cubic-bezier(0.22, 0.61, 0.36, 1)" },
      );
    } else if (exprChanged && layerEl.animate) {
      const gesture =
        expr === "shocked"
          ? [
              { transform: "translate3d(0, 0, 0)" },
              { transform: `translate3d(${slotName === "left" ? -4 : 4}px, -2px, 0)`, offset: 0.36 },
              { transform: "translate3d(0, 0, 0)" },
            ]
          : expr === "vulnerable"
            ? [
                { transform: "translate3d(0, 0, 0)" },
                { transform: "translate3d(0, 3.5px, 0)", offset: 0.55 },
                { transform: "translate3d(0, 1.5px, 0)" },
              ]
            : expr === "angry"
              ? [
                  { transform: "translate3d(0, 0, 0)" },
                  { transform: `translate3d(${slotName === "left" ? 4 : -4}px, -1.5px, 0)`, offset: 0.45 },
                  { transform: "translate3d(0, 0, 0)" },
                ]
              : [
                  { transform: "translate3d(0, 1.5px, 0)" },
                  { transform: "translate3d(0, 0, 0)" },
                ];
      layerEl.animate(gesture, {
        delay: expr === "vulnerable" ? 90 : 0,
        duration: expr === "vulnerable" ? 520 : 360,
        easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
      });
    }
  }

  function initParticles(profile, w, h) {
    particles = [];
    if (!profile || w <= 0 || h <= 0) return;
    const n = profile.count || 20;
    for (let i = 0; i < n; i++) {
      const depth = 0.35 + (i % 5) * 0.16; // 3-5 depth planes for true 2.5D parallax
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: (1.2 + (i % 4) * 0.85) * depth,
        vx:
          profile.mode === "rain_mist"
            ? -1.6 * depth
            : profile.mode === "petals_breeze"
              ? (0.45 + Math.random() * 0.5) * depth
              : (Math.random() - 0.5) * 0.35 * depth,
        vy:
          profile.mode === "rain_mist"
            ? (6.5 + Math.random() * 3.0) * depth
            : profile.mode === "snow_parallax"
              ? (0.55 + Math.random() * 0.75) * depth
              : profile.mode === "fire_embers" || profile.mode === "boiler_steam_ash" || profile.mode === "candle_motes"
                ? -(0.35 + Math.random() * 0.55) * depth
                : profile.mode === "petals_breeze"
                  ? (0.45 + Math.random() * 0.45) * depth
                  : (Math.random() - 0.5) * 0.22 * depth,
        alpha: (0.16 + (i % 4) * 0.08) * depth,
        phase: Math.random() * Math.PI * 2,
        depth,
      });
    }
  }

  function resizeCanvas() {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (envCanvas.width !== w || envCanvas.height !== h) {
      envCanvas.width = w;
      envCanvas.height = h;
      if (activeProfile) initParticles(activeProfile, w, h);
    }
  }

  function updateBlinkSlot(slotName, hostEl, now) {
    const st = slotState[slotName];
    if (!st.actor || !hostEl) return;
    const layer = hostEl.querySelector(':scope > .layer[data-shown="true"]');
    const blinkImg = layer?.querySelector(":scope > img.w2-rig-blink");
    if (!blinkImg) return;
    const bUrl = blinkImg.getAttribute("src") || "";
    if (!blinkAvailCache.get(bUrl)) {
      blinkImg.style.opacity = "0";
      return;
    }

    if (st.blinkPhase === 0 && now >= st.nextBlinkAt) {
      st.blinkPhase = now;
    }
    if (st.blinkPhase > 0) {
      const dur = st.expr === "vulnerable" || st.expr === "warm" ? 210 : 145;
      const elapsed = now - st.blinkPhase;
      if (elapsed >= dur) {
        blinkImg.style.opacity = "0";
        st.blinkPhase = 0;
        if (st.doubleQueued) {
          st.doubleQueued = false;
          st.nextBlinkAt = now + 115;
        } else {
          scheduleNextBlink(st, now, st.expr, false);
        }
      } else {
        // Smooth eyelid close -> brief hold -> open curve
        const t = elapsed / dur;
        const op = t < 0.38 ? t / 0.38 : t < 0.56 ? 1.0 : 1.0 - (t - 0.56) / 0.44;
        blinkImg.style.opacity = Math.max(0, Math.min(1, op)).toFixed(3);
      }
    }
  }

  function tick(now) {
    if (signal.aborted) return;
    rafId = requestAnimationFrame(tick);

    const isPaused =
      document.hidden ||
      reduced() ||
      stage.dataset.still === "true" ||
      stage.dataset.paused === "true" ||
      Boolean(root.querySelector("dialog[open]")) ||
      root.dataset.state === "completed";

    if (isPaused) return;
    // Cap environmental & blink loop to ~30fps for M1 8GB efficiency
    if (now - lastTick < 32) return;
    const dt = Math.min(2.2, (now - (lastTick || now)) / 33.33);
    lastTick = now;

    // 1. Update natural human blinking on active stage cutouts
    updateBlinkSlot("left", wings?.[0], now);
    updateBlinkSlot("right", spriteLayer, now);

    // 2. Render restrained 2.5D environmental particles & subtle lighting aura
    if (!ctx || !activeProfile) return;
    const w = envCanvas.width;
    const h = envCanvas.height;
    if (w <= 1 || h <= 1) return;

    ctx.clearRect(0, 0, w, h);
    const [tr, tg, tb] = activeProfile.tint;

    if (activeProfile.flicker) {
      flickerPhase += 0.07 * dt;
      const pulse =
        activeProfile.mode === "horror_hotel_motes"
          ? (Math.sin(flickerPhase * 1.7) * Math.sin(flickerPhase * 4.3) > 0.72 ? 0.045 : 0.012)
          : 0.025 + 0.018 * Math.sin(flickerPhase * 1.3) + 0.01 * Math.cos(flickerPhase * 2.9);
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.36, w * 0.05, w * 0.5, h * 0.42, Math.max(w, h) * 0.65);
      grad.addColorStop(0, `rgba(${tr}, ${tg}, ${tb}, ${pulse.toFixed(3)})`);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (activeProfile.mode === "sunbeam_dust") {
      const grad = ctx.createLinearGradient(0, 0, w * 0.75, h * 0.85);
      grad.addColorStop(0, `rgba(${tr}, ${tg}, ${tb}, 0.055)`);
      grad.addColorStop(0.55, `rgba(${tr}, ${tg}, ${tb}, 0.018)`);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    for (const p of particles) {
      p.phase += 0.035 * dt;
      const sway =
        activeProfile.mode === "rain_mist"
          ? 0
          : Math.sin(p.phase) * (activeProfile.mode === "petals_breeze" ? 0.55 : 0.25) * p.depth;
      p.x += (p.vx + sway) * dt;
      p.y += p.vy * dt;

      if (p.y > h + 12) {
        p.y = -10;
        p.x = Math.random() * w;
      } else if (p.y < -12) {
        p.y = h + 8;
        p.x = Math.random() * w;
      }
      if (p.x > w + 12) p.x = -10;
      else if (p.x < -12) p.x = w + 10;

      if (activeProfile.mode === "rain_mist") {
        ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, ${(p.alpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, p.r * 0.45);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 2.6, p.y + p.vy * 2.6);
        ctx.stroke();
      } else if (activeProfile.mode === "petals_breeze") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.phase * 0.8);
        ctx.fillStyle = `rgba(${tr}, ${tg}, ${tb}, ${(p.alpha * 1.35).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.5, p.r * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        const radius = activeProfile.mode === "boiler_steam_ash" && p.depth > 0.7 ? p.r * 2.4 : p.r;
        ctx.fillStyle = `rgba(${tr}, ${tg}, ${tb}, ${p.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function startLoop() {
    if (!rafId && !signal.aborted) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  const ro = new ResizeObserver(() => resizeCanvas());
  ro.observe(stage);
  signal.addEventListener(
    "abort",
    () => {
      stopLoop();
      ro.disconnect();
      envCanvas.remove();
    },
    { once: true },
  );

  return {
    update({ storyId, node, comp, bgId, bgMeta, w2Tab, fresh }) {
      const reducedNow = reduced() || stage.dataset.still === "true";
      resizeCanvas();

      const nextProfile = reducedNow
        ? null
        : resolveW2EnvProfile({ storyId, bgId, bgMeta, w2Tab });
      const profileKey = nextProfile ? `${nextProfile.mode}:${bgId}` : "off";
      if (envCanvas.dataset.profileKey !== profileKey) {
        envCanvas.dataset.profileKey = profileKey;
        activeProfile = nextProfile;
        if (activeProfile) initParticles(activeProfile, envCanvas.width, envCanvas.height);
        else if (ctx) ctx.clearRect(0, 0, envCanvas.width, envCanvas.height);
      }

      const now = performance.now();
      // Left slot (wings[0], usually MC in two-shot)
      const leftWing = comp?.wings?.[0] || null;
      const leftLayer = wings?.[0]?.querySelector(':scope > .layer[data-shown="true"]');
      const leftActor = leftWing?.src ? (leftWing.actor || stemOf(leftWing.src) || "mc") : "";
      const leftExpr = leftWing?.expr || (leftWing?.src ? (stemOf(leftWing.src).split("_").pop() || "neutral") : "neutral");
      const leftSpeaking = comp?.composition === "dialogue-two" && comp?.focusSide === "left";
      const leftActorChanged = Boolean(fresh && leftActor && leftActor !== slotState.left.actor);
      const leftExprChanged = Boolean(fresh && leftActor && leftActor === slotState.left.actor && leftExpr !== slotState.left.expr);
      if (leftActor !== slotState.left.actor) {
        slotState.left.actor = leftActor;
        slotState.left.expr = leftExpr;
        scheduleNextBlink(slotState.left, now, leftExpr, true);
      } else if (leftExprChanged || fresh) {
        slotState.left.expr = leftExpr;
        if (!leftSpeaking) scheduleNextBlink(slotState.left, now, leftExpr, true);
      }
      decorateActorLayer(leftLayer, "left", {
        actorId: leftActor,
        expr: leftExpr,
        isSpeaking: leftSpeaking,
        isProp: Boolean(leftWing?.isProp),
        reducedNow,
        actorChanged: leftActorChanged,
        exprChanged: leftExprChanged,
      });

      // Right / primary slot (spriteLayer)
      const rightMain = comp?.main || null;
      const rightLayer = spriteLayer?.querySelector(':scope > .layer[data-shown="true"]');
      const rightActor = rightMain?.src ? (rightMain.actor || stemOf(rightMain.src) || "npc") : "";
      const rightExpr = node?.spriteExpression || (rightMain?.src ? (stemOf(rightMain.src).split("_").pop() || "neutral") : "neutral");
      const rightSpeaking =
        comp?.composition === "dialogue-two"
          ? comp?.focusSide === "right"
          : Boolean(node?.speakerId);
      const rightActorChanged = Boolean(fresh && rightActor && rightActor !== slotState.right.actor);
      const rightExprChanged = Boolean(fresh && rightActor && rightActor === slotState.right.actor && rightExpr !== slotState.right.expr);
      if (rightActor !== slotState.right.actor) {
        slotState.right.actor = rightActor;
        slotState.right.expr = rightExpr;
        scheduleNextBlink(slotState.right, now, rightExpr, true);
      } else if (rightExprChanged || fresh) {
        slotState.right.expr = rightExpr;
        if (!rightSpeaking) scheduleNextBlink(slotState.right, now, rightExpr, true);
      }
      decorateActorLayer(rightLayer, "right", {
        actorId: rightActor,
        expr: rightExpr,
        isSpeaking: rightSpeaking,
        isProp: Boolean(rightMain?.isProp),
        reducedNow,
        actorChanged: rightActorChanged,
        exprChanged: rightExprChanged,
      });

      // Right wing slot (wings[1], used in 3-actor flank trio scenes)
      const farRightWing = comp?.flankMode ? (comp?.wings?.[1] || null) : null;
      const farRightLayer = wings?.[1]?.querySelector(':scope > .layer[data-shown="true"]');
      if (farRightLayer) {
        decorateActorLayer(farRightLayer, "right", {
          actorId: farRightWing?.actor || "",
          expr: "neutral",
          isSpeaking: false,
          isProp: Boolean(farRightWing?.isProp),
          reducedNow,
          actorChanged: false,
          exprChanged: false,
        });
      }

      if (reducedNow) stopLoop();
      else startLoop();
    },
    clear() {
      activeProfile = null;
      if (ctx) ctx.clearRect(0, 0, envCanvas.width, envCanvas.height);
    },
  };
}
