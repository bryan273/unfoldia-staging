/* What If? V2 - Dreamlife Art: layered SVG anime-inspired character portraits.
 * Built-in fallback renderer so every Dreamlife screen looks complete even with zero
 * external portrait files. When CHARACTER_ASSET_REGISTRY resolves a real portrait
 * (.png/.webp) for a character id, callers should prefer that image instead.
 *
 * API (window.DreamlifeArt):
 *   portrait(look, opts) -> SVG string (half-body, viewBox 0 0 400 520)
 *   EXPRESSIONS, HAIR_STYLES, HAIR_COLORS, SKIN_TONES, EYE_COLORS, OUTFITS, ACCESSORIES
 *   randomLook(seed) -> look
 *   normalizeLook(look) -> look with defaults
 */
(function () {
  "use strict";

  const EXPRESSIONS = ["neutral", "smile", "joy", "surprised", "blush", "guarded", "melancholy", "determined"];

  const SKIN_TONES = {
    porcelain: { base: "#FBE6DA", shade: "#EFC7B6", line: "#B9806C" },
    peach: { base: "#F6D3BE", shade: "#E7B39A", line: "#A86F5A" },
    honey: { base: "#E8B88F", shade: "#D29A72", line: "#8E5B3F" },
    tan: { base: "#C98E64", shade: "#AE744D", line: "#6F4429" },
    umber: { base: "#9C6545", shade: "#7F4E33", line: "#4C2A18" },
    deep: { base: "#6E4430", shade: "#583423", line: "#2E1A10" },
  };

  const HAIR_COLORS = {
    ink: ["#2A2433", "#463C55", "#7C6E95"],
    chestnut: ["#5B3424", "#8A5537", "#C8916A"],
    honey: ["#B9803E", "#E0AE63", "#F7D99A"],
    rose: ["#B85A78", "#E08EA8", "#F8C9D7"],
    silver: ["#8D93A8", "#C3C8D8", "#F1F3FA"],
    jade: ["#2F7466", "#58A893", "#A6DCC9"],
    sky: ["#3E5F9E", "#6F91DB", "#B8CCF5"],
    plum: ["#4D3463", "#7C5A9C", "#BCA4DA"],
    ember: ["#9C3A2E", "#D9634A", "#F4A98A"],
  };

  const EYE_COLORS = {
    amber: ["#7A4A16", "#D9962F", "#FFE3A1"],
    jade: ["#1E5B4E", "#3FA184", "#B6F0D9"],
    sky: ["#203E7A", "#4C7FD8", "#C4DBFF"],
    violet: ["#3D2763", "#8B6BD0", "#E2D4FF"],
    rose: ["#6E2240", "#D0607F", "#FFD0DE"],
    hazel: ["#4A3A1E", "#94783E", "#E6D7A6"],
    cyan: ["#0F5560", "#3BBAC6", "#C8F6FA"],
  };

  const HAIR_STYLES = ["long", "bob", "ponytail", "short", "twintails", "wavy", "spiky", "bun"];
  const OUTFITS = ["school", "romance", "historical", "fantasy", "scifi", "lifestyle"];
  const ACCESSORIES = ["none", "glasses", "flower", "earrings", "ribbon", "headphones", "circlet", "scarf"];

  const OUTFIT_COLORS = {
    school: ["#2F4C7A", "#F5F1E8", "#C8484F"],
    romance: ["#E9A9B8", "#FFF0E6", "#A94F70"],
    historical: ["#2E7D6B", "#F2E3C2", "#C79A3B"],
    fantasy: ["#453B61", "#83B8A5", "#F7C96B"],
    scifi: ["#E8ECF7", "#77D5DE", "#A99BE8"],
    lifestyle: ["#F5E8CE", "#C49A83", "#F28E75"],
  };

  const DEFAULT_LOOK = {
    skin: "peach", hairStyle: "long", hairColor: "ink", eyeColor: "amber", eyeShape: "round",
    outfit: "school", outfitTint: "", accessory: "none", expression: "neutral",
  };

  function hash(str) {
    let h = 2166136261;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = hash(seed) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(arr, r) { return arr[Math.floor(r() * arr.length) % arr.length]; }

  function normalizeLook(look) {
    const L = Object.assign({}, DEFAULT_LOOK, look || {});
    if (!SKIN_TONES[L.skin]) L.skin = DEFAULT_LOOK.skin;
    if (!HAIR_COLORS[L.hairColor]) L.hairColor = DEFAULT_LOOK.hairColor;
    if (!EYE_COLORS[L.eyeColor]) L.eyeColor = DEFAULT_LOOK.eyeColor;
    if (HAIR_STYLES.indexOf(L.hairStyle) < 0) L.hairStyle = DEFAULT_LOOK.hairStyle;
    if (OUTFITS.indexOf(L.outfit) < 0) L.outfit = DEFAULT_LOOK.outfit;
    if (ACCESSORIES.indexOf(L.accessory) < 0) L.accessory = "none";
    if (EXPRESSIONS.indexOf(L.expression) < 0) L.expression = "neutral";
    if (["round", "sharp", "soft"].indexOf(L.eyeShape) < 0) L.eyeShape = "round";
    return L;
  }

  function randomLook(seed) {
    const r = rng(seed || String(Date.now()));
    return normalizeLook({
      skin: pick(Object.keys(SKIN_TONES), r),
      hairStyle: pick(HAIR_STYLES, r),
      hairColor: pick(Object.keys(HAIR_COLORS), r),
      eyeColor: pick(Object.keys(EYE_COLORS), r),
      eyeShape: pick(["round", "sharp", "soft"], r),
      outfit: pick(OUTFITS, r),
      accessory: pick(ACCESSORIES, r),
      expression: "neutral",
    });
  }

  // ---------- Layers ----------
  function defs(uid, L) {
    const hc = HAIR_COLORS[L.hairColor], ec = EYE_COLORS[L.eyeColor], sk = SKIN_TONES[L.skin];
    return `<defs>
<linearGradient id="${uid}hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hc[1]}"/><stop offset=".55" stop-color="${hc[0]}"/><stop offset="1" stop-color="${hc[0]}"/></linearGradient>
<linearGradient id="${uid}hairhl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${hc[2]}" stop-opacity="0"/><stop offset=".5" stop-color="${hc[2]}" stop-opacity=".85"/><stop offset="1" stop-color="${hc[2]}" stop-opacity="0"/></linearGradient>
<radialGradient id="${uid}iris" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="${ec[2]}"/><stop offset=".45" stop-color="${ec[1]}"/><stop offset="1" stop-color="${ec[0]}"/></radialGradient>
<linearGradient id="${uid}skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sk.base}"/><stop offset="1" stop-color="${sk.shade}"/></linearGradient>
<radialGradient id="${uid}blush" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F27D8E" stop-opacity=".55"/><stop offset="1" stop-color="#F27D8E" stop-opacity="0"/></radialGradient>
<linearGradient id="${uid}rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".85" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#FFF4D6" stop-opacity=".55"/></linearGradient>
</defs>`;
  }

  function backHair(uid, L) {
    const f = `url(#${uid}hair)`;
    switch (L.hairStyle) {
      case "long":
        return `<path d="M108 170 C96 260 92 360 104 470 L296 470 C308 360 304 260 292 170 C280 100 120 100 108 170Z" fill="${f}"/>`;
      case "wavy":
        return `<path d="M104 170 C84 250 112 300 92 360 C78 410 110 440 98 480 L302 480 C290 440 322 410 308 360 C288 300 316 250 296 170 C282 96 118 96 104 170Z" fill="${f}"/>`;
      case "ponytail":
        return `<path d="M276 120 C340 130 352 220 330 300 C318 350 336 390 316 430 C306 370 290 330 296 270 C300 220 290 170 268 150Z" fill="${f}"/>
<path d="M120 160 C114 210 118 250 128 280 L272 280 C282 250 286 210 280 160 C268 104 132 104 120 160Z" fill="${f}"/>`;
      case "twintails":
        return `<path d="M98 150 C50 190 46 300 70 400 C80 430 96 450 104 470 C110 400 100 330 124 250 C130 210 126 180 120 160Z" fill="${f}"/>
<path d="M302 150 C350 190 354 300 330 400 C320 430 304 450 296 470 C290 400 300 330 276 250 C270 210 274 180 280 160Z" fill="${f}"/>
<path d="M120 160 C114 210 118 250 130 272 L270 272 C282 250 286 210 280 160 C268 104 132 104 120 160Z" fill="${f}"/>`;
      case "bun":
        return `<circle cx="200" cy="74" r="40" fill="${f}"/><path d="M120 160 C114 210 118 240 130 262 L270 262 C282 240 286 210 280 160 C268 104 132 104 120 160Z" fill="${f}"/>`;
      case "bob":
        return `<path d="M110 160 C100 220 104 280 120 318 C150 330 250 330 280 318 C296 280 300 220 290 160 C276 98 124 98 110 160Z" fill="${f}"/>`;
      case "spiky":
        return `<path d="M118 170 C108 220 116 260 128 284 L272 284 C284 260 292 220 282 170 C276 120 124 120 118 170Z" fill="${f}"/>`;
      default:
        return `<path d="M120 166 C112 214 118 250 130 274 L270 274 C282 250 288 214 280 166 C270 112 130 112 120 166Z" fill="${f}"/>`;
    }
  }

  function torso(uid, L) {
    const sk = SKIN_TONES[L.skin];
    const c = OUTFIT_COLORS[L.outfit];
    const primary = L.outfitTint || c[0];
    const neck = `<path d="M178 268 L178 318 C190 330 210 330 222 318 L222 268Z" fill="${sk.shade}"/>`;
    const shoulders = `M88 520 C92 420 120 372 168 352 L232 352 C280 372 308 420 312 520Z`;
    let body = "";
    switch (L.outfit) {
      case "school":
        body = `<path d="${shoulders}" fill="${primary}"/>
<path d="M168 352 L200 430 L232 352 L252 358 L200 470 L148 358Z" fill="${c[1]}"/>
<path d="M186 372 L200 360 L214 372 L206 410 L194 410Z" fill="${c[2]}"/>
<path d="M150 356 L200 470 L170 470 L132 372Z M250 356 L200 470 L230 470 L268 372Z" fill="#000" opacity=".08"/>`;
        break;
      case "romance":
        body = `<path d="${shoulders}" fill="${c[1]}"/>
<path d="M100 520 C110 430 140 384 176 366 C186 392 214 392 224 366 C260 384 290 430 300 520Z" fill="${primary}"/>
<path d="M176 366 C186 392 214 392 224 366" fill="none" stroke="${c[2]}" stroke-width="4"/>
<circle cx="200" cy="398" r="6" fill="${c[2]}"/>`;
        break;
      case "historical":
        body = `<path d="${shoulders}" fill="${primary}"/>
<path d="M164 352 L236 470 L210 470 L150 360Z" fill="${c[1]}"/><path d="M236 352 L164 470 L190 470 L250 360Z" fill="${c[1]}" opacity=".9"/>
<path d="M150 360 L236 470 M250 360 L164 470" stroke="${c[2]}" stroke-width="5" fill="none"/>
<rect x="128" y="452" width="144" height="22" rx="6" fill="${c[2]}"/>`;
        break;
      case "fantasy":
        body = `<path d="${shoulders}" fill="${primary}"/>
<path d="M88 520 C96 440 118 392 150 370 L170 400 L140 520Z M312 520 C304 440 282 392 250 370 L230 400 L260 520Z" fill="${c[1]}" opacity=".85"/>
<path d="M176 360 L200 384 L224 360" fill="none" stroke="${c[2]}" stroke-width="5"/>
<path d="M200 392 l10 14 -10 14 -10 -14z" fill="${c[2]}"/>`;
        break;
      case "scifi":
        body = `<path d="${shoulders}" fill="${primary}"/>
<path d="M120 400 C150 380 180 376 200 376 C220 376 250 380 280 400" fill="none" stroke="${c[1]}" stroke-width="4"/>
<path d="M200 376 L200 520" stroke="${c[2]}" stroke-width="3"/>
<path d="M130 440 L170 430 M270 440 L230 430" stroke="${c[1]}" stroke-width="3" stroke-linecap="round"/>
<rect x="176" y="352" width="48" height="16" rx="8" fill="${c[2]}" opacity=".8"/>`;
        break;
      default:
        body = `<path d="${shoulders}" fill="${primary}"/>
<path d="M172 352 L200 400 L228 352" fill="${sk.shade}"/>
<path d="M172 352 L200 400 L188 520 M228 352 L200 400 L212 520" fill="none" stroke="${c[1]}" stroke-width="4"/>
<circle cx="200" cy="420" r="4" fill="${c[2]}"/><circle cx="200" cy="452" r="4" fill="${c[2]}"/>`;
    }
    return neck + body + `<path d="${shoulders}" fill="url(#${uid}rim)"/>`;
  }

  function face(uid, L) {
    const sk = SKIN_TONES[L.skin];
    return `<path d="M132 176 C130 232 148 278 200 302 C252 278 270 232 268 176 C262 118 138 118 132 176Z" fill="url(#${uid}skin)"/>
<ellipse cx="132" cy="210" rx="10" ry="18" fill="${sk.base}"/><ellipse cx="268" cy="210" rx="10" ry="18" fill="${sk.base}"/>
<path d="M134 196 C150 232 176 266 200 276 C176 262 156 232 140 192Z" fill="${sk.shade}" opacity=".35"/>`;
  }

  // Each expression: eye mode, brow tilt, mouth path, blush level, extra marks
  const EXPR = {
    neutral: { eye: "open", lid: 0, brow: 0, mouth: "M188 262 Q200 266 212 262", blush: 0.25 },
    smile: { eye: "soft", lid: 0.25, brow: -2, mouth: "M184 258 Q200 272 216 258", blush: 0.45 },
    joy: { eye: "closed", lid: 1, brow: -4, mouth: "M182 256 Q200 284 218 256 Q200 266 182 256Z", fill: true, blush: 0.65 },
    surprised: { eye: "wide", lid: -0.1, brow: -8, mouth: "M194 262 a6 8 0 1 0 12 0 a6 8 0 1 0 -12 0Z", fill: true, blush: 0.3 },
    blush: { eye: "soft", lid: 0.35, brow: 3, mouth: "M190 262 Q200 258 210 262", blush: 1, lines: true },
    guarded: { eye: "half", lid: 0.45, brow: 6, mouth: "M188 264 L212 262", blush: 0.1 },
    melancholy: { eye: "half", lid: 0.35, brow: 8, mouth: "M188 266 Q200 260 212 266", blush: 0.2, tear: true },
    determined: { eye: "sharp", lid: 0.15, brow: 10, mouth: "M186 262 Q200 262 214 260", blush: 0.15 },
  };

  function eye(uid, cx, L, ex, side) {
    const ec = EYE_COLORS[L.eyeColor];
    const shapeW = L.eyeShape === "sharp" ? 25 : L.eyeShape === "soft" ? 22 : 23;
    const top = 192, h = L.eyeShape === "sharp" ? 22 : 28;
    const lash = "#2A1F2E";
    if (ex.eye === "closed") {
      return `<path d="M${cx - shapeW} ${top + 18} Q${cx} ${top + 4} ${cx + shapeW} ${top + 18}" fill="none" stroke="${lash}" stroke-width="5" stroke-linecap="round"/>`;
    }
    const lidDrop = Math.round(h * Math.max(0, ex.lid) * 0.9);
    const wide = ex.eye === "wide" ? 4 : 0;
    const outerLift = (L.eyeShape === "sharp" || ex.eye === "sharp") ? -6 : 0;
    const ox = side < 0 ? cx - shapeW : cx + shapeW;
    const ix = side < 0 ? cx + shapeW : cx - shapeW;
    const clip = `${uid}ec${side < 0 ? "l" : "r"}`;
    const eyePath = `M${ix} ${top + 12} C${ix} ${top - wide} ${ox} ${top - wide + outerLift} ${ox} ${top + 10 + outerLift} C${ox} ${top + h + wide} ${ix} ${top + h + wide} ${ix} ${top + 12}Z`;
    const irisR = ex.eye === "wide" ? 12 : 13.5;
    return `<clipPath id="${clip}"><path d="${eyePath}"/></clipPath>
<path d="${eyePath}" fill="#FFFDFB"/>
<g clip-path="url(#${clip})">
<ellipse cx="${cx + side * 1}" cy="${top + 16}" rx="${irisR}" ry="${irisR + 3}" fill="url(#${uid}iris)"/>
<ellipse cx="${cx + side * 1}" cy="${top + 17}" rx="6" ry="8" fill="${ec[0]}"/>
<ellipse cx="${cx + side * 1 - 5}" cy="${top + 9}" rx="4.5" ry="5.5" fill="#FFFFFF"/>
<circle cx="${cx + side * 1 + 5}" cy="${top + 24}" r="2.2" fill="#FFFFFF" opacity=".85"/>
<rect x="${cx - 40}" y="${top - 12}" width="80" height="${12 + lidDrop + 6}" fill="${SKIN_TONES[L.skin].base}"/>
</g>
<path d="M${ix} ${top + 12 + (lidDrop ? lidDrop - 2 : 0)} C${ix} ${top - wide + lidDrop} ${ox} ${top - wide + outerLift + lidDrop} ${ox + side * 4} ${top + 8 + outerLift + lidDrop * 0.6}" fill="none" stroke="${lash}" stroke-width="5.5" stroke-linecap="round"/>
<path d="M${ix + side * 4} ${top + h - 2 + wide} Q${cx} ${top + h + 3 + wide} ${ox - side * 4} ${top + h - 6 + wide}" fill="none" stroke="${lash}" stroke-width="1.6" opacity=".55"/>`;
  }

  function features(uid, L) {
    const ex = EXPR[L.expression] || EXPR.neutral;
    const sk = SKIN_TONES[L.skin];
    const hc = HAIR_COLORS[L.hairColor];
    const browY = 176;
    const t = ex.brow;
    const brows = `<path d="M148 ${browY + t * 0.2} Q165 ${browY - 8 + t * 0.1} 184 ${browY + t * 0.6}" fill="none" stroke="${hc[0]}" stroke-width="4" stroke-linecap="round"/>
<path d="M252 ${browY + t * 0.2} Q235 ${browY - 8 + t * 0.1} 216 ${browY + t * 0.6}" fill="none" stroke="${hc[0]}" stroke-width="4" stroke-linecap="round"/>`;
    const eyes = eye(uid, 166, L, ex, -1) + eye(uid, 234, L, ex, 1);
    const nose = `<path d="M200 230 Q197 240 201 244" fill="none" stroke="${sk.line}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
    const mouth = ex.fill
      ? `<path d="${ex.mouth}" fill="#C65A63" stroke="${sk.line}" stroke-width="1.6"/>`
      : `<path d="${ex.mouth}" fill="none" stroke="${sk.line}" stroke-width="3" stroke-linecap="round"/>`;
    const blush = ex.blush > 0
      ? `<ellipse cx="156" cy="244" rx="20" ry="9" fill="url(#${uid}blush)" opacity="${ex.blush}"/><ellipse cx="244" cy="244" rx="20" ry="9" fill="url(#${uid}blush)" opacity="${ex.blush}"/>`
      : "";
    const lines = ex.lines
      ? `<path d="M144 240 l6 -6 M152 242 l6 -6 M160 244 l6 -6 M240 240 l6 -6 M248 242 l6 -6 M256 244 l6 -6" stroke="#E0607A" stroke-width="2" stroke-linecap="round" opacity=".7"/>`
      : "";
    const tear = ex.tear ? `<path d="M252 226 q5 10 0 16 q-5 -6 0 -16z" fill="#BFE4F5" opacity=".9"/>` : "";
    return brows + eyes + nose + mouth + blush + lines + tear;
  }

  function frontHair(uid, L) {
    const f = `url(#${uid}hair)`;
    const hl = `url(#${uid}hairhl)`;
    let bangs;
    switch (L.hairStyle) {
      case "short":
      case "spiky":
        bangs = `<path d="M124 178 C118 120 160 84 204 86 C252 88 286 122 278 182 C266 160 258 150 248 146 L240 176 L226 140 L208 172 L196 136 L180 170 L170 138 L152 172 L148 146 C136 154 128 166 124 178Z" fill="${f}"/>`;
        if (L.hairStyle === "spiky") bangs += `<path d="M150 96 L136 62 L176 88 L196 50 L214 86 L252 58 L248 98Z" fill="${f}"/>`;
        break;
      case "bob":
        bangs = `<path d="M116 200 C108 124 156 82 204 84 C256 86 298 128 284 204 C272 178 262 168 252 160 L244 184 C230 160 220 150 210 146 L200 176 C190 156 176 150 164 150 L158 180 C146 172 132 182 116 200Z" fill="${f}"/>`;
        break;
      default:
        bangs = `<path d="M120 196 C108 122 158 80 204 82 C254 84 296 126 280 198 C270 170 258 158 246 152 L236 186 C226 160 214 148 204 144 L192 182 C184 158 172 150 160 152 L156 186 C144 172 130 180 120 196Z" fill="${f}"/>
<path d="M120 196 C116 236 120 270 126 300 C132 260 132 230 140 200Z M280 198 C284 238 280 270 274 300 C268 260 268 230 260 202Z" fill="${f}"/>`;
    }
    return bangs + `<path d="M150 112 C176 98 226 98 252 112" fill="none" stroke="${hl}" stroke-width="10" stroke-linecap="round" opacity=".8"/>`;
  }

  function accessory(uid, L) {
    switch (L.accessory) {
      case "glasses":
        return `<g fill="none" stroke="#3A3446" stroke-width="3"><rect x="138" y="190" width="54" height="38" rx="14"/><rect x="208" y="190" width="54" height="38" rx="14"/><path d="M192 206 Q200 200 208 206"/></g><rect x="142" y="194" width="20" height="6" rx="3" fill="#FFFFFF" opacity=".5"/>`;
      case "flower":
        return `<g transform="translate(262 128)"><circle r="9" cx="0" cy="-10" fill="#F3B9A9"/><circle r="9" cx="10" cy="-2" fill="#F3B9A9"/><circle r="9" cx="6" cy="10" fill="#E9A9B8"/><circle r="9" cx="-6" cy="10" fill="#E9A9B8"/><circle r="9" cx="-10" cy="-2" fill="#F3B9A9"/><circle r="5" fill="#F5D77E"/></g>`;
      case "earrings":
        return `<circle cx="132" cy="232" r="5" fill="#F4D59D"/><circle cx="268" cy="232" r="5" fill="#F4D59D"/><path d="M132 237 l0 14 M268 237 l0 14" stroke="#F4D59D" stroke-width="2"/><circle cx="132" cy="254" r="4" fill="#77D5DE"/><circle cx="268" cy="254" r="4" fill="#77D5DE"/>`;
      case "ribbon":
        return `<g transform="translate(200 84)"><path d="M0 0 L-34 -18 L-30 18Z M0 0 L34 -18 L30 18Z" fill="#E05D74"/><circle r="8" fill="#B8435A"/></g>`;
      case "headphones":
        return `<path d="M118 196 C110 110 290 110 282 196" fill="none" stroke="#344A55" stroke-width="10"/><rect x="104" y="184" width="24" height="44" rx="10" fill="#66C6C2"/><rect x="272" y="184" width="24" height="44" rx="10" fill="#66C6C2"/>`;
      case "circlet":
        return `<path d="M128 150 Q200 128 272 150" fill="none" stroke="#F4D59D" stroke-width="5"/><path d="M200 132 l9 12 -9 12 -9 -12z" fill="#77D5DE" stroke="#F4D59D" stroke-width="2"/>`;
      case "scarf":
        return `<path d="M156 330 C180 350 220 350 244 330 L256 360 C220 382 180 382 144 360Z" fill="#F28E75"/><path d="M220 360 L236 430 L214 424Z" fill="#E07A62"/>`;
      default:
        return "";
    }
  }

  let _uid = 0;
  function portrait(look, opts) {
    opts = opts || {};
    const L = normalizeLook(Object.assign({}, look || {}, opts.expression ? { expression: opts.expression } : {}));
    const uid = "dl" + (++_uid) + "_";
    const label = opts.label ? String(opts.label).replace(/[<>&"]/g, "") : "Character portrait";
    const glow = opts.glow || "#F7C96B";
    return `<svg class="dl-portrait-svg" viewBox="0 0 400 520" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" data-expression="${L.expression}">
${defs(uid, L)}
<ellipse cx="200" cy="300" rx="170" ry="220" fill="${glow}" opacity="${opts.noGlow ? 0 : 0.12}"/>
${backHair(uid, L)}
${torso(uid, L)}
${face(uid, L)}
${features(uid, L)}
${frontHair(uid, L)}
${accessory(uid, L)}
</svg>`;
  }

  window.DreamlifeArt = {
    portrait, normalizeLook, randomLook, hash, rng,
    EXPRESSIONS, HAIR_STYLES, HAIR_COLORS, SKIN_TONES, EYE_COLORS, OUTFITS, ACCESSORIES, OUTFIT_COLORS,
  };
})();
