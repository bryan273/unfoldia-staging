// Per-story visual identity, locked color palette theming, and deterministic
// 10-genre architectural stage plates, multi-silhouette character cutouts (6 expressions),
// two-character chiaroscuro CG cards, and story covers for W2 Dreamlife stories.
// Zero external fetches, zero 404 noise, zero raw debug codes, zero cross-story art drift.

const urlCache = new Map();
const MAX_URL_CACHE = 360;
const VI_FONT = "'Be Vietnam Pro','Segoe UI',system-ui,sans-serif";

function cachePut(key, val) {
  if (urlCache.has(key)) urlCache.delete(key);
  urlCache.set(key, val);
  if (urlCache.size > MAX_URL_CACHE) {
    const oldest = urlCache.keys().next().value;
    urlCache.delete(oldest);
  }
  return val;
}

function hash32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return (h >>> 0) & 0x7fffffff;
}

function escXml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function svgDataUri(svg) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return [158, 27, 50];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a, b, t) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const c = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return "#" + c(r1, r2) + c(g1, g2) + c(b1, b2);
}

function relLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ensureReadableAccent(hex) {
  let out = hex || "#D4AF37";
  for (let i = 0; i < 6 && relLuminance(out) < 0.44; i++) {
    out = mixHex(out, "#FFF3DC", 0.28);
  }
  return out;
}

function ensureDarkBase(hex, fallback = "#121621") {
  let out = hex || fallback;
  for (let i = 0; i < 5 && relLuminance(out) > 0.12; i++) {
    out = mixHex(out, "#090C14", 0.42);
  }
  return out;
}

function ensureMidDeep(hex, fallback = "#1C2B45") {
  let out = hex || fallback;
  if (relLuminance(out) > 0.28) out = mixHex(out, "#101828", 0.55);
  if (relLuminance(out) < 0.02) out = mixHex(out, fallback, 0.45);
  return out;
}

export function applyStoryVisualIdentity(el, meta) {
  if (!el || !meta) return;
  const pal = meta.palette || {};
  const primary = pal.primary || "#9E1B32";
  const dark = ensureDarkBase(pal.dark, "#121621");
  const accent = pal.accent || "#D4AF37";
  const readableAccent = ensureReadableAccent(accent);
  const light = relLuminance(pal.light || "#F5F0E6") > 0.5 ? (pal.light || "#F5F0E6") : "#F5F0E6";
  const deep = ensureMidDeep(pal.deep, "#1B2A4A");
  const [pr, pg, pb] = hexToRgb(primary);
  const [ar, ag, ab] = hexToRgb(readableAccent);
  el.style.setProperty("--w2-primary", primary);
  el.style.setProperty("--w2-primary-rgb", `${pr}, ${pg}, ${pb}`);
  el.style.setProperty("--w2-dark", dark);
  el.style.setProperty("--w2-accent", readableAccent);
  el.style.setProperty("--w2-accent-raw", accent);
  el.style.setProperty("--w2-accent-rgb", `${ar}, ${ag}, ${ab}`);
  el.style.setProperty("--w2-light", light);
  el.style.setProperty("--w2-deep", deep);
  if (meta.theme) el.dataset.w2Theme = meta.theme;
  if (meta.tabNum) el.dataset.w2Tab = String(meta.tabNum);
}

export function resolveEffectiveSetting(meta, info, bgId = "") {
  const tab = Number(meta?.tabNum || 1);
  const raw = info?.setting || "";
  const MODERN_SETTINGS = new Set([
    "hotel_corridor",
    "campus",
    "cozy_cafe",
    "modern_interior",
    "modern_city",
    "train_cabin",
  ]);
  if (tab === 1 || tab === 2) {
    if (raw && !MODERN_SETTINGS.has(raw) && raw !== "cathedral") return raw;
    const titleLower = String(info?.title || bgId).toLowerCase();
    if (/tân hôn|động phòng|hồng chúc|hoa đăng|bridal|wedding/.test(titleLower)) return "bridal";
    if (/thư phòng|ngự thư|án thư|tàng thư|y quán|dược|study/.test(titleLower)) return "study";
    if (/hồ|sông|liên trì|thủy đình|bến|lake|pond/.test(titleLower)) return "lake";
    if (/núi|đỉnh|vực|biên ải|tuyết|quan ải|rừng|trúc|mountain|cliff/.test(titleLower)) {
      return tab === 2 ? "mountain" : (hash32(String(bgId)) % 2 === 0 ? "mountain" : "forest_gothic");
    }
    const pool = tab === 1
      ? ["palace", "study", "lake", "mountain", "bridal"]
      : ["mountain", "palace", "lake", "forest_gothic", "study"];
    return pool[hash32(String(bgId || info?.title || meta?.storyId || "")) % pool.length];
  }
  if (tab === 10) {
    if (raw && !MODERN_SETTINGS.has(raw) && raw !== "palace") return raw;
    const pool10 = ["cathedral", "forest_gothic", "study", "lake", "bridal", "mountain"];
    return pool10[hash32(String(bgId || info?.title || meta?.storyId || "")) % pool10.length];
  }
  if (raw && raw !== "palace") return raw;
  const byTab = {
    1: "palace",
    2: "mountain",
    3: "modern_interior",
    4: "campus",
    5: "cozy_cafe",
    6: "hotel_corridor",
    7: "modern_interior",
    8: "modern_city",
    10: "forest_gothic",
  };
  return byTab[tab] || "modern_interior";
}

function buildSettingArchitectureSvg(setting, seed, cols) {
  const { pPrimary, pDark, pAccent, pLight, pDeep, silDark, silMid } = cols;
  const shift = (seed % 140) - 70;

  if (setting === "bridal") {
    return `
      <rect x="0" y="0" width="1600" height="900" fill="${pPrimary}" opacity="0.14"/>
      <path d="M0,0 Q250,250 115,610 L0,610 Z" fill="${mixHex(pPrimary, pDark, 0.38)}" opacity="0.9"/>
      <path d="M1600,0 Q1350,250 1485,610 L1600,610 Z" fill="${mixHex(pPrimary, pDark, 0.38)}" opacity="0.9"/>
      <path d="M120,0 Q440,155 800,58 Q1160,155 1480,0 L1480,68 Q1160,210 800,108 Q440,210 120,68 Z" fill="${pPrimary}" opacity="0.84"/>
      <rect x="210" y="365" width="14" height="145" rx="3" fill="${pPrimary}"/>
      <ellipse cx="217" cy="350" rx="9" ry="18" fill="${pAccent}"/>
      <circle cx="217" cy="348" r="42" fill="${pAccent}" opacity="0.16"/>
      <rect x="1376" y="365" width="14" height="145" rx="3" fill="${pPrimary}"/>
      <ellipse cx="1383" cy="350" rx="9" ry="18" fill="${pAccent}"/>
      <circle cx="1383" cy="348" r="42" fill="${pAccent}" opacity="0.16"/>
    `;
  }

  if (setting === "train_cabin") {
    const winLights = [];
    for (let i = 0; i < 4; i++) {
      const wx = 120 + i * 355;
      winLights.push(`
        <rect x="${wx}" y="128" width="295" height="270" rx="18" fill="${mixHex(pDeep, "#090D18", 0.35)}" stroke="${pAccent}" stroke-opacity="0.45" stroke-width="4"/>
        <line x1="${wx + 35}" y1="${235 + (i % 2) * 28}" x2="${wx + 240}" y2="${235 + (i % 2) * 28}" stroke="${pAccent}" stroke-opacity="0.32" stroke-width="5" stroke-linecap="round"/>
        <circle cx="${wx + 90 + ((seed >> i) % 110)}" cy="205" r="14" fill="${pLight}" opacity="0.18"/>
      `);
    }
    return `
      <rect x="0" y="0" width="1600" height="92" fill="${silDark}" opacity="0.92"/>
      <line x1="0" y1="92" x2="1600" y2="92" stroke="${pAccent}" stroke-opacity="0.38" stroke-width="3"/>
      ${winLights.join("")}
      <rect x="70" y="468" width="320" height="140" rx="16" fill="${mixHex(pPrimary, silDark, 0.55)}" stroke="${pAccent}" stroke-opacity="0.3"/>
      <rect x="1210" y="468" width="320" height="140" rx="16" fill="${mixHex(pPrimary, silDark, 0.55)}" stroke="${pAccent}" stroke-opacity="0.3"/>
      <ellipse cx="230" cy="436" rx="22" ry="13" fill="${pAccent}" opacity="0.72"/>
      <ellipse cx="1370" cy="436" rx="22" ry="13" fill="${pAccent}" opacity="0.72"/>
    `;
  }

  if (setting === "hotel_corridor") {
    return `
      <polygon points="0,0 520,195 520,565 0,760" fill="${silDark}" opacity="0.88"/>
      <polygon points="1600,0 1080,195 1080,565 1600,760" fill="${silDark}" opacity="0.88"/>
      <rect x="520" y="195" width="560" height="370" fill="${mixHex(pDeep, "#07090F", 0.55)}" stroke="${pAccent}" stroke-opacity="0.26" stroke-width="2"/>
      <rect x="705" y="255" width="190" height="310" rx="95" fill="${mixHex(pPrimary, "#06080D", 0.72)}" stroke="${pAccent}" stroke-opacity="0.36" stroke-width="2.5"/>
      <path d="M165,240 L165,595 M365,265 L365,575 M1235,265 L1235,575 M1435,240 L1435,595" stroke="${pAccent}" stroke-opacity="0.24" stroke-width="3"/>
      <circle cx="265" cy="295" r="10" fill="${pAccent}" opacity="0.78"/>
      <circle cx="265" cy="295" r="38" fill="${pAccent}" opacity="0.14"/>
      <circle cx="1335" cy="295" r="10" fill="${pAccent}" opacity="0.78"/>
      <circle cx="1335" cy="295" r="38" fill="${pAccent}" opacity="0.14"/>
      <polygon points="520,565 1080,565 1380,900 220,900" fill="${mixHex(pPrimary, silDark, 0.68)}" opacity="0.75"/>
    `;
  }

  if (setting === "cozy_cafe") {
    const bulbs = [260, 560, 1040, 1340].map((bx, i) => `
      <line x1="${bx}" y1="0" x2="${bx}" y2="${140 + (i % 2) * 32}" stroke="${pAccent}" stroke-opacity="0.48" stroke-width="2"/>
      <circle cx="${bx}" cy="${148 + (i % 2) * 32}" r="9" fill="${pLight}" opacity="0.9"/>
      <circle cx="${bx}" cy="${148 + (i % 2) * 32}" r="42" fill="${pAccent}" opacity="0.16"/>
    `).join("");
    return `
      <rect x="0" y="0" width="1600" height="58" fill="${mixHex("#3A2419", silDark, 0.5)}"/>
      <path d="M140,560 L140,210 Q320,88 500,210 L500,560 Z" fill="${mixHex(pDeep, pLight, 0.14)}" opacity="0.55" stroke="${pAccent}" stroke-opacity="0.42" stroke-width="3"/>
      <path d="M1100,560 L1100,210 Q1280,88 1460,210 L1460,560 Z" fill="${mixHex(pDeep, pLight, 0.14)}" opacity="0.55" stroke="${pAccent}" stroke-opacity="0.42" stroke-width="3"/>
      <line x1="320" y1="138" x2="320" y2="560" stroke="${pAccent}" stroke-opacity="0.28" stroke-width="2.5"/>
      <line x1="1280" y1="138" x2="1280" y2="560" stroke="${pAccent}" stroke-opacity="0.28" stroke-width="2.5"/>
      ${bulbs}
    `;
  }

  if (setting === "campus") {
    return `
      <rect x="85" y="105" width="430" height="390" rx="8" fill="${mixHex(pLight, pDeep, 0.35)}" opacity="0.24" stroke="${pAccent}" stroke-opacity="0.4" stroke-width="3"/>
      <line x1="300" y1="105" x2="300" y2="495" stroke="${pAccent}" stroke-opacity="0.32" stroke-width="3"/>
      <line x1="85" y1="300" x2="515" y2="300" stroke="${pAccent}" stroke-opacity="0.32" stroke-width="3"/>
      <rect x="1085" y="105" width="430" height="390" rx="8" fill="${mixHex(pLight, pDeep, 0.35)}" opacity="0.24" stroke="${pAccent}" stroke-opacity="0.4" stroke-width="3"/>
      <line x1="1300" y1="105" x2="1300" y2="495" stroke="${pAccent}" stroke-opacity="0.32" stroke-width="3"/>
      <line x1="1085" y1="300" x2="1515" y2="300" stroke="${pAccent}" stroke-opacity="0.32" stroke-width="3"/>
      <circle cx="1420" cy="140" r="145" fill="${mixHex(pPrimary, pAccent, 0.45)}" opacity="0.22"/>
      <circle cx="1310" cy="95" r="110" fill="${mixHex(pPrimary, pLight, 0.35)}" opacity="0.18"/>
    `;
  }

  if (setting === "modern_interior") {
    const mullions = [260, 530, 800, 1070, 1340].map((mx) =>
      `<line x1="${mx}" y1="75" x2="${mx}" y2="555" stroke="${pAccent}" stroke-opacity="0.24" stroke-width="3"/>`
    ).join("");
    const bokeh = [];
    for (let i = 0; i < 16; i++) {
      const bx = 130 + ((i * 97 + (seed % 59)) % 1340);
      const by = 310 + ((i * 41 + ((seed >> 2) % 47)) % 210);
      bokeh.push(`<circle cx="${bx}" cy="${by}" r="${4 + (i % 4) * 2.5}" fill="${i % 3 === 0 ? pPrimary : pAccent}" opacity="0.34"/>`);
    }
    return `
      <rect x="75" y="75" width="1450" height="480" fill="${mixHex(pDeep, "#0B101D", 0.32)}" opacity="0.48" stroke="${pAccent}" stroke-opacity="0.3" stroke-width="2.5"/>
      <path d="M75,455 L210,365 L320,365 L320,440 L485,315 L610,315 L610,450 L960,340 L1110,340 L1110,445 L1290,295 L1430,295 L1525,420 L1525,555 L75,555 Z" fill="${silDark}" opacity="0.68"/>
      ${bokeh.join("")}
      ${mullions}
      <path d="M0,0 L165,0 L110,565 L0,565 Z M1600,0 L1435,0 L1490,565 L1600,565 Z" fill="${silDark}" opacity="0.88"/>
    `;
  }

  if (setting === "modern_city") {
    const bars = [];
    for (let i = 0; i < 15; i++) {
      const bx = i * 110 + ((seed >> (i % 7)) % 18);
      const bh = 190 + (((seed >> (i % 9)) * 37 + i * 53) % 280);
      const bw = 70 + ((i * 17) % 34);
      bars.push(`<rect x="${bx}" y="${565 - bh}" width="${bw}" height="${bh}" fill="${i % 2 ? silDark : silMid}" opacity="0.88"/>`);
      for (let wy = 590 - bh; wy < 540; wy += 28) {
        if ((wy + i) % 3 !== 0) {
          bars.push(`<rect x="${bx + 14}" y="${wy}" width="${bw - 28}" height="5" fill="${pAccent}" opacity="0.34"/>`);
        }
      }
    }
    return bars.join("");
  }

  if (setting === "forest_gothic") {
    const trees = [];
    for (let i = 0; i < 13; i++) {
      const tx = 45 + i * 126 + (((seed >> (i % 6)) % 34) - 17);
      const th = 260 + ((i * 47 + (seed % 80)) % 190);
      const col = i % 2 === 0 ? silDark : silMid;
      trees.push(`
        <rect x="${tx - 9}" y="${580 - th * 0.45}" width="18" height="${th * 0.52}" fill="${silDark}"/>
        <polygon points="${tx},${560 - th} ${tx - 64},${585 - th * 0.35} ${tx + 64},${585 - th * 0.35}" fill="${col}" opacity="0.9"/>
        <polygon points="${tx},${515 - th} ${tx - 48},${545 - th * 0.52} ${tx + 48},${545 - th * 0.52}" fill="${col}" opacity="0.94"/>
      `);
    }
    return `
      <polygon points="730,380 760,195 782,265 805,150 828,265 852,195 880,380" fill="${silMid}" opacity="0.55"/>
      ${trees.join("")}
      <ellipse cx="800" cy="560" rx="760" ry="70" fill="${pLight}" opacity="0.07"/>
    `;
  }

  if (setting === "cathedral") {
    return `
      <path d="M150,575 L150,235 Q290,75 430,235 L430,575 Z" fill="${mixHex(pPrimary, silDark, 0.72)}" opacity="0.52" stroke="${pAccent}" stroke-width="3.5" stroke-opacity="0.55"/>
      <path d="M590,575 L590,195 Q800,28 1010,195 L1010,575 Z" fill="${mixHex(pDeep, silDark, 0.65)}" opacity="0.56" stroke="${pAccent}" stroke-width="4" stroke-opacity="0.65"/>
      <path d="M1170,575 L1170,235 Q1310,75 1450,235 L1450,575 Z" fill="${mixHex(pPrimary, silDark, 0.72)}" opacity="0.52" stroke="${pAccent}" stroke-width="3.5" stroke-opacity="0.55"/>
      <circle cx="800" cy="205" r="74" fill="none" stroke="${pAccent}" stroke-width="3" opacity="0.58"/>
      <circle cx="800" cy="205" r="36" fill="${pPrimary}" opacity="0.28" stroke="${pAccent}" stroke-width="2" stroke-opacity="0.5"/>
    `;
  }

  if (setting === "mountain" || setting === "lake") {
    return `
      <path d="M0,535 L230,${245 + (seed % 80)} L480,445 L750,${185 + ((seed >> 3) % 85)} L1040,425 L1330,${220 + ((seed >> 5) % 85)} L1600,485 L1600,660 L0,660 Z" fill="${silMid}" opacity="0.68"/>
      <path d="M0,580 L345,${335 + ((seed >> 2) % 70)} L665,508 L985,${315 + ((seed >> 4) % 80)} L1380,515 L1600,435 L1600,700 L0,700 Z" fill="${silDark}" opacity="0.86"/>
      <ellipse cx="800" cy="495" rx="720" ry="46" fill="${pLight}" opacity="0.09"/>
      ${setting === "lake" ? `<rect x="0" y="545" width="1600" height="355" fill="${mixHex(pDeep, pLight, 0.16)}" opacity="0.48"/><path d="M460,565 Q800,502 1140,565 L1180,586 Q800,532 420,586 Z" fill="${silDark}"/>` : ""}
    `;
  }

  if (setting === "study") {
    return `
      <rect x="95" y="88" width="360" height="465" fill="${silDark}" opacity="0.78" stroke="${pAccent}" stroke-opacity="0.32" stroke-width="2"/>
      <rect x="1145" y="88" width="360" height="465" fill="${silDark}" opacity="0.78" stroke="${pAccent}" stroke-opacity="0.32" stroke-width="2"/>
      <line x1="95" y1="205" x2="455" y2="205" stroke="${pAccent}" stroke-opacity="0.26" stroke-width="3"/>
      <line x1="95" y1="325" x2="455" y2="325" stroke="${pAccent}" stroke-opacity="0.26" stroke-width="3"/>
      <line x1="1145" y1="205" x2="1505" y2="205" stroke="${pAccent}" stroke-opacity="0.26" stroke-width="3"/>
      <line x1="1145" y1="325" x2="1505" y2="325" stroke="${pAccent}" stroke-opacity="0.26" stroke-width="3"/>
      <circle cx="800" cy="275" r="132" fill="${pLight}" opacity="0.09" stroke="${pAccent}" stroke-width="2.5" stroke-opacity="0.36"/>
    `;
  }

  // Historical East-Asian Palace / Courtyard (Tabs 1 & 2 only; columns pushed to outer wings so actors sit cleanly in front)
  const cx = 800 + shift * 0.35;
  return `
    <path d="M${cx - 560},248 Q${cx},156 ${cx + 560},248 L${cx + 615},218 Q${cx},108 ${cx - 615},218 Z" fill="${silDark}"/>
    <path d="M${cx - 410},178 Q${cx},104 ${cx + 410},178 L${cx + 460},154 Q${cx},72 ${cx - 460},154 Z" fill="${mixHex(pPrimary, silDark, 0.58)}"/>
    <rect x="${cx - 470}" y="244" width="22" height="325" fill="${mixHex(pPrimary, silDark, 0.45)}"/>
    <rect x="${cx + 448}" y="244" width="22" height="325" fill="${mixHex(pPrimary, silDark, 0.45)}"/>
    <circle cx="${cx - 459}" cy="292" r="13" fill="${pAccent}" opacity="0.82"/>
    <circle cx="${cx + 459}" cy="292" r="13" fill="${pAccent}" opacity="0.82"/>
  `;
}

export function synthesizeW2BgUrl(meta, bgId) {
  const key = `bg3:${meta.storyId}:${bgId}`;
  if (urlCache.has(key)) return urlCache.get(key);
  const pal = meta.palette || {};
  const info = meta.assetsMeta?.bgs?.[bgId] || {};
  const seed = hash32(key);
  const time = info.time || "night";
  const weather = info.weather || "clear";
  const setting = resolveEffectiveSetting(meta, info, bgId);

  const pPrimary = pal.primary || "#9E1B32";
  const pDark = ensureDarkBase(pal.dark, "#121621");
  const pAccent = ensureReadableAccent(pal.accent || "#D4AF37");
  const pLight = relLuminance(pal.light || "#F5F0E6") > 0.5 ? (pal.light || "#F5F0E6") : "#F5F0E6";
  const pDeep = ensureMidDeep(pal.deep, "#1B2A4A");

  let skyTop = pDark;
  let skyMid = pDeep;
  let skyHorizon = mixHex(pPrimary, pDeep, 0.62);
  let sunColor = mixHex(pAccent, "#FFF8E7", 0.45);
  if (time === "dawn") {
    skyTop = mixHex(pDeep, "#23213A", 0.5);
    skyMid = mixHex(pPrimary, "#7C4546", 0.55);
    skyHorizon = mixHex(pAccent, pDeep, 0.45);
  } else if (time === "day") {
    skyTop = mixHex(pDeep, "#27476E", 0.55);
    skyMid = mixHex(pDeep, "#456B90", 0.5);
    skyHorizon = mixHex(pDeep, pAccent, 0.28);
    sunColor = "#FFF7E2";
  } else if (time === "dusk") {
    skyTop = mixHex(pDark, pDeep, 0.45);
    skyMid = mixHex(pPrimary, "#5D2A46", 0.52);
    skyHorizon = mixHex(pAccent, "#9E5346", 0.52);
  }

  // Keep celestial orb high in the upper corner so it never overlaps character faces on 360x800 mobile
  const sunX = seed % 2 === 0 ? 220 + (seed % 180) : 1200 + (seed % 180);
  const sunY = 128 + (seed % 34);
  const sunR = time === "night" ? 40 : 54;

  const silDark = mixHex(pDark, "#080A10", 0.48);
  const silMid = mixHex(pDeep, pDark, 0.45);
  const archSvg = buildSettingArchitectureSvg(setting, seed, {
    pPrimary, pDark, pAccent, pLight, pDeep, silDark, silMid,
  });

  let fxSvg = "";
  if (weather === "rain") {
    const lines = [];
    for (let i = 0; i < 26; i++) {
      const rx = (i * 63 + (seed % 53)) % 1600;
      const ry = (i * 83 + ((seed >> 3) % 71)) % 720;
      lines.push(`<line x1="${rx}" y1="${ry}" x2="${rx - 20}" y2="${ry + 74}" stroke="${pLight}" stroke-opacity="0.2" stroke-width="1.5"/>`);
    }
    fxSvg = lines.join("");
  } else if (weather === "snow" || weather === "petals" || weather === "embers") {
    const dots = [];
    const col = weather === "embers" ? pAccent : weather === "petals" ? mixHex(pPrimary, pLight, 0.55) : pLight;
    for (let i = 0; i < 22; i++) {
      const dx = (i * 73 + (seed % 89)) % 1560 + 20;
      const dy = (i * 67 + ((seed >> 4) % 97)) % 680 + 20;
      const r = 2.2 + (i % 4) * 1.1;
      dots.push(`<circle cx="${dx}" cy="${dy}" r="${r}" fill="${col}" opacity="0.38"/>`);
    }
    fxSvg = dots.join("");
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skyTop}"/>
        <stop offset="58%" stop-color="${skyMid}"/>
        <stop offset="100%" stop-color="${skyHorizon}"/>
      </linearGradient>
      <radialGradient id="halo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${sunColor}" stop-opacity="0.34"/>
        <stop offset="55%" stop-color="${pAccent}" stop-opacity="0.1"/>
        <stop offset="100%" stop-color="${skyMid}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${silDark}" stop-opacity="0.12"/>
        <stop offset="46%" stop-color="${silDark}" stop-opacity="0.76"/>
        <stop offset="100%" stop-color="${pDark}" stop-opacity="0.96"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#sky)"/>
    <circle cx="${sunX}" cy="${sunY}" r="${sunR * 2.5}" fill="url(#halo)"/>
    <circle cx="${sunX}" cy="${sunY}" r="${sunR}" fill="${sunColor}" opacity="0.62"/>
    ${archSvg}
    <rect x="0" y="558" width="1600" height="342" fill="url(#floor)"/>
    <line x1="80" y1="575" x2="1520" y2="575" stroke="${pAccent}" stroke-opacity="0.2" stroke-width="1.4"/>
    ${fxSvg}
  </svg>`;
  return cachePut(key, svgDataUri(svg));
}

function buildCharacterParts(meta, actor, expression = "neutral", idPrefix = "c0") {
  const actorId = actor?.id || "npc";
  const pal = meta.palette || {};
  const seed = hash32(`${meta.storyId}:${actorId}`);
  const isFemale = actor?.gender === "female";
  const isMc = actorId.startsWith("MC_") || actorId === "mc";
  const tab = Number(meta.tabNum || 1);
  const eraHint = `${meta.theme || ""} ${meta.trope || ""} ${Object.keys(meta.assetsMeta?.bgs || {}).slice(0, 6).join(" ")}`;
  const historical = tab === 1 || tab === 2 || /ancient|regent|palace|dynasty|cổ đại|vương gia|triều đình|hoàng cung/i.test(eraHint);
  const westernRoyal = tab === 10;

  const pPrimary = pal.primary || "#9E1B32";
  const pDark = ensureDarkBase(pal.dark, "#121621");
  const pAccent = ensureReadableAccent(pal.accent || "#D4AF37");
  const pLight = relLuminance(pal.light || "#F5F0E6") > 0.5 ? (pal.light || "#F5F0E6") : "#F5F0E6";
  const pDeep = ensureMidDeep(pal.deep, "#1B2A4A");

  const outfitPool = [
    pPrimary,
    pDeep,
    mixHex(pDark, pPrimary, 0.44),
    mixHex(pDeep, "#2C4257", 0.5),
    mixHex(pPrimary, "#482D54", 0.48),
    mixHex("#263547", pAccent, 0.24),
  ];
  const outfitMain = isMc
    ? mixHex(pPrimary, pDeep, isFemale ? 0.24 : 0.52)
    : outfitPool[seed % outfitPool.length];
  const outfitShadow = mixHex(outfitMain, "#07080D", 0.48);
  const outfitTrim = pAccent;
  const outfitInner = pLight;

  const hairPalette = [
    "#151822", "#271B1E", "#192536", "#38221E", "#282132",
    (tab === 2 || tab === 10) ? "#D5DCE8" : "#2F231C",
  ];
  const hairCol = hairPalette[seed % hairPalette.length];
  const hairHi = mixHex(hairCol, outfitTrim, 0.36);

  const skinTones = ["#FCE2CF", "#F7D7BF", "#FDE6D6", "#F1CCB1"];
  const skin = skinTones[(seed >>> 1) % skinTones.length];
  const skinShade = mixHex(skin, "#BC7D67", 0.32);
  const irisPalette = [pPrimary, pDeep, "#6E473B", "#2E5B78", "#5B3E6E", "#8A5A2E"];
  const irisBase = irisPalette[(seed >>> 2) % irisPalette.length];
  const irisDeep = mixHex(irisBase, "#090B11", 0.55);

  let browL = "M256,288 Q278,280 301,286";
  let browR = "M339,286 Q362,280 384,288";
  let eyeH = isFemale ? 12.6 : 10.8;
  let lidLift = 0;
  let mouth = "M307,385 Q320,389 333,385";
  let blush = "";
  let tear = "";
  let headTilt = ((seed % 5) - 2) * 0.45;

  if (expression === "warm") {
    browL = "M256,287 Q278,276 301,285";
    browR = "M339,285 Q362,276 384,287";
    eyeH -= 1.2;
    mouth = "M302,382 Q320,396 338,382";
    blush = `<ellipse cx="268" cy="353" rx="18" ry="8" fill="#E97B88" opacity="0.28"/><ellipse cx="372" cy="353" rx="18" ry="8" fill="#E97B88" opacity="0.28"/>`;
  } else if (expression === "cold") {
    browL = "M256,288 L302,293";
    browR = "M338,293 L384,288";
    eyeH -= 2.4;
    lidLift = 1.8;
    mouth = "M307,387 L333,386";
  } else if (expression === "angry") {
    browL = "M255,280 L303,297";
    browR = "M337,297 L385,280";
    eyeH -= 1.0;
    mouth = "M305,390 Q320,380 335,390";
  } else if (expression === "shocked") {
    browL = "M256,274 Q278,264 301,276";
    browR = "M339,276 Q362,264 384,274";
    eyeH += 2.6;
    mouth = "M312,386 A8,9.5 0 1,0 328,386 A8,9.5 0 1,0 312,386";
  } else if (expression === "vulnerable") {
    browL = "M256,294 Q278,286 301,280";
    browR = "M339,280 Q362,286 384,294";
    eyeH -= 1.4;
    mouth = "M307,389 Q320,383 333,389";
    tear = `<circle cx="294" cy="333" r="3.6" fill="#E0F2FF" opacity="0.92"/><circle cx="366" cy="334" r="3" fill="#E0F2FF" opacity="0.82"/>`;
    headTilt += isFemale ? 2.2 : 1.5;
  }

  // Distinct jaw shapes per character seed so cast faces never look cloned
  const jawVariant = (seed >>> 3) % 3;
  const jawW = isFemale ? (77 + jawVariant * 2) : (82 + jawVariant * 2.5);
  const chinY = isFemale ? (422 + jawVariant * 3) : (426 + jawVariant * 3);
  const jawPath = `M${320 - jawW},282 C${320 - jawW - 2},200 ${320 - 46},184 320,184 C${320 + 46},184 ${320 + jawW + 2},200 ${320 + jawW},282 C${320 + jawW - 3},348 ${320 + 42},395 335,${chinY - 8} Q320,${chinY} 305,${chinY - 8} C${320 - 42},395 ${320 - jawW + 3},348 ${320 - jawW},282 Z`;

  const earsSvg = isFemale
    ? `<ellipse cx="${320 - jawW - 2}" cy="326" rx="8.5" ry="17" fill="${skinShade}"/>
       <ellipse cx="${320 + jawW + 2}" cy="326" rx="8.5" ry="17" fill="${skinShade}"/>
       ${seed % 2 === 0 ? `<circle cx="${320 - jawW - 3}" cy="348" r="4" fill="${outfitTrim}"/><circle cx="${320 + jawW + 3}" cy="348" r="4" fill="${outfitTrim}"/>` : ""}`
    : `<ellipse cx="${320 - jawW - 2}" cy="324" rx="9.5" ry="19" fill="${skinShade}"/>
       <ellipse cx="${320 + jawW + 2}" cy="324" rx="9.5" ry="19" fill="${skinShade}"/>`;

  const ornStyle = (seed >>> 2) % 3;
  const hairOrnament = historical
    ? (isFemale
        ? `<path d="M266,178 Q320,126 374,178 Q346,188 320,184 Q294,188 266,178 Z" fill="url(#${idPrefix}_hairG)"/>
           <path d="M278,174 Q320,142 362,174" fill="none" stroke="${outfitTrim}" stroke-width="4.2"/>
           <circle cx="320" cy="148" r="8" fill="${outfitTrim}"/>
           ${ornStyle !== 1 ? `<line x1="232" y1="170" x2="410" y2="158" stroke="${outfitTrim}" stroke-width="3.2" stroke-linecap="round"/><circle cx="412" cy="158" r="5" fill="${outfitTrim}"/><line x1="412" y1="163" x2="412" y2="196" stroke="${outfitTrim}" stroke-width="1.8"/><circle cx="412" cy="199" r="3.2" fill="${outfitInner}"/>` : ""}`
        : `<rect x="292" y="144" width="56" height="42" rx="15" fill="url(#${idPrefix}_hairG)"/>
           <path d="M288,162 Q320,152 352,162 L350,175 Q320,167 290,175 Z" fill="${outfitTrim}"/>`)
    : westernRoyal && ornStyle === 0
      ? `<polygon points="282,176 296,148 310,168 320,140 330,168 344,148 358,176" fill="${outfitTrim}" opacity="0.9"/>`
      : "";

  const backStyle = (seed >>> 4) % 4;
  const backHair = isFemale
    ? (backStyle === 0
        ? `<path d="M210,258 C172,495 186,735 204,865 Q264,885 320,880 Q376,885 436,865 C454,735 468,495 430,258 Z" fill="url(#${idPrefix}_hairG)"/>`
        : backStyle === 1
          ? `<path d="M216,258 C196,390 206,515 232,575 Q276,595 320,590 Q364,595 408,575 C434,515 444,390 424,258 Z" fill="url(#${idPrefix}_hairG)"/>`
          : backStyle === 2
            ? `<path d="M222,256 C210,340 218,415 244,442 L396,442 C422,415 430,340 418,256 Z" fill="url(#${idPrefix}_hairG)"/>
               <path d="M372,235 C435,265 452,430 418,585 C396,485 392,350 364,272 Z" fill="url(#${idPrefix}_hairG)"/>`
            : `<path d="M214,258 C192,435 202,625 226,725 Q272,745 320,740 Q368,745 414,725 C438,625 448,435 426,258 Z" fill="url(#${idPrefix}_hairG)"/>`)
    : historical
      ? `<path d="M230,268 C204,495 212,690 226,810 L414,810 C428,690 436,495 410,268 Z" fill="url(#${idPrefix}_hairG)"/>`
      : backStyle === 0
        ? `<path d="M226,252 C216,322 226,382 244,404 L396,404 C414,382 424,322 414,252 Z" fill="url(#${idPrefix}_hairG)"/>`
        : `<path d="M224,246 C210,330 220,412 240,446 L400,446 C420,412 430,330 416,246 Z" fill="url(#${idPrefix}_hairG)"/>`;

  const bangStyle = seed % 5;
  const frontHair = bangStyle === 0
    ? `<path d="M222,304 C220,180 268,174 320,174 C372,174 420,180 418,304 C400,242 374,230 358,232 L345,286 C334,246 324,232 316,232 L301,290 C286,242 272,232 258,238 C238,248 228,274 222,304 Z" fill="url(#${idPrefix}_hairG)"/>`
    : bangStyle === 1
      ? `<path d="M222,304 C220,180 268,174 320,174 C372,174 420,180 418,304 C394,232 352,222 332,230 C316,268 298,288 278,298 C282,254 268,236 254,238 C236,248 226,276 222,304 Z" fill="url(#${idPrefix}_hairG)"/>`
      : bangStyle === 2
        ? `<path d="M222,302 C220,180 268,174 320,174 C372,174 420,180 418,302 C402,244 378,234 366,234 C354,274 338,288 326,294 C320,250 318,246 312,294 C296,286 284,272 274,234 C254,238 232,256 222,302 Z" fill="url(#${idPrefix}_hairG)"/>`
        : bangStyle === 3
          ? `<path d="M222,302 C220,180 268,174 320,174 C372,174 420,180 418,302 C408,256 392,236 372,232 C360,256 352,272 344,282 C332,238 308,238 296,282 C286,268 278,252 268,232 C246,238 230,260 222,302 Z" fill="url(#${idPrefix}_hairG)"/>`
          : `<path d="M222,300 C220,180 268,174 320,174 C372,174 420,180 418,300 C395,245 362,226 320,226 C278,226 245,245 222,300 Z" fill="url(#${idPrefix}_hairG)"/>`;

  const sideLocks = isFemale
    ? `<path d="M226,276 C206,382 214,492 234,565 C240,470 243,368 248,290 Z M414,276 C434,382 426,492 406,565 C400,470 397,368 392,290 Z" fill="url(#${idPrefix}_hairG)"/>`
    : `<path d="M232,278 C224,344 232,394 242,416 C244,356 246,314 248,290 Z M408,278 C416,344 408,394 398,416 C396,356 394,314 392,290 Z" fill="${hairCol}"/>`;

  // Tapered natural shoulders, separated outer sleeves/arms, and sculpted waist (zero boxy rectangles!)
  let torsoSvg = "";
  if (historical) {
    const sh = isFemale ? 176 : 210;
    const w = isFemale ? 112 : 142;
    torsoSvg = `
      <path d="M${320 - sh - 34},960 C${320 - sh - 22},740 ${320 - sh - 8},575 ${320 - sh + 22},520 Q${320 - 92},462 284,446 L320,596 L356,446 Q${320 + 92},462 ${320 + sh - 22},520 C${320 + sh + 8},575 ${320 + sh + 22},740 ${320 + sh + 34},960 Z" fill="url(#${idPrefix}_robeG)"/>
      <path d="M${320 - sh + 26},538 L${320 - w},685 L${320 - w - 18},960 M${320 + sh - 26},538 L${320 + w},685 L${320 + w + 18},960" fill="none" stroke="${outfitShadow}" stroke-width="5" opacity="0.72"/>
      <path d="M278,444 L320,586 L362,444 L344,442 L320,546 L296,442 Z" fill="${outfitInner}"/>
      <path d="M266,450 L342,676" fill="none" stroke="${outfitTrim}" stroke-width="9" stroke-linecap="round"/>
      <path d="M374,450 L308,608" fill="none" stroke="${outfitTrim}" stroke-width="7" stroke-linecap="round" opacity="0.88"/>
      <path d="M${320 - w},674 Q320,690 ${320 + w},674 L${320 + w + 4},712 Q320,728 ${320 - w - 4},712 Z" fill="${outfitShadow}" stroke="${outfitTrim}" stroke-width="2"/>
      <circle cx="320" cy="696" r="14" fill="${outfitTrim}"/>
      <circle cx="320" cy="696" r="8" fill="${outfitMain}"/>
      <line x1="320" y1="710" x2="320" y2="780" stroke="${outfitTrim}" stroke-width="2.8" opacity="0.82"/>
    `;
  } else {
    const sh = isFemale ? 158 : 196;
    const w = isFemale ? 114 : 148;
    const modernStyle = (seed >> 1) % 3;
    torsoSvg = `
      <path d="M${320 - sh - 22},960 L${320 - sh - 6},670 Q${320 - sh},548 ${320 - sh + 24},512 Q${320 - 88},462 284,448 L320,585 L356,448 Q${320 + 88},462 ${320 + sh - 24},512 Q${320 + sh},548 ${320 + sh + 6},670 L${320 + sh + 22},960 Z" fill="url(#${idPrefix}_robeG)"/>
      <path d="M${320 - sh + 34},548 L${320 - w},695 L${320 - w - 10},960 M${320 + sh - 34},548 L${320 + w},695 L${320 + w + 10},960" fill="none" stroke="${outfitShadow}" stroke-width="6" opacity="0.78"/>
      <polygon points="284,446 320,618 356,446" fill="${outfitInner}"/>
      ${isFemale
        ? (modernStyle === 0
            ? `<path d="M302,506 Q320,526 338,506 L328,582 Q320,596 312,582 Z" fill="${outfitTrim}" opacity="0.9"/><circle cx="320" cy="506" r="6" fill="${outfitMain}" stroke="${outfitTrim}" stroke-width="1.8"/>`
            : `<path d="M292,472 Q320,502 348,472" fill="none" stroke="${outfitTrim}" stroke-width="2.4"/><circle cx="320" cy="496" r="4.5" fill="${outfitTrim}"/>`)
        : `<polygon points="313,488 327,488 333,632 320,656 307,632" fill="${outfitTrim}" opacity="0.9"/>
           <polygon points="311,474 329,474 326,492 314,492" fill="${outfitShadow}"/>`}
      <path d="M268,452 L244,536 L276,554 L318,628 Z M372,452 L396,536 L364,554 L322,628 Z" fill="${outfitShadow}" opacity="0.85"/>
    `;
  }

  const lipFill = expression === "shocked" ? "#8E3B46" : isFemale ? "rgba(206, 98, 114, 0.34)" : "none";
  const lipStroke = isFemale ? "#B85262" : "#9E535C";

  const defs = `
    <linearGradient id="${idPrefix}_skinG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${skin}"/>
      <stop offset="76%" stop-color="${mixHex(skin, skinShade, 0.28)}"/>
      <stop offset="100%" stop-color="${skinShade}"/>
    </linearGradient>
    <linearGradient id="${idPrefix}_hairG" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="${mixHex(hairCol, hairHi, 0.34)}"/>
      <stop offset="42%" stop-color="${hairCol}"/>
      <stop offset="100%" stop-color="${mixHex(hairCol, "#06070B", 0.56)}"/>
    </linearGradient>
    <linearGradient id="${idPrefix}_robeG" x1="0.15" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="${mixHex(outfitMain, outfitInner, 0.18)}"/>
      <stop offset="50%" stop-color="${outfitMain}"/>
      <stop offset="100%" stop-color="${outfitShadow}"/>
    </linearGradient>
    <linearGradient id="${idPrefix}_irisG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${irisDeep}"/>
      <stop offset="62%" stop-color="${irisBase}"/>
      <stop offset="100%" stop-color="${mixHex(irisBase, "#FFF4DF", 0.48)}"/>
    </linearGradient>
  `;

  const group = `
    <g transform="rotate(${headTilt} 320 420)">
      ${backHair}
      <path d="M294,394 L292,470 Q320,486 348,470 L346,394 Z" fill="${skinShade}"/>
      <path d="M296,396 L344,396 L340,428 Q320,444 300,428 Z" fill="${mixHex(skinShade, "#6E3F32", 0.42)}"/>
      ${torsoSvg}
      ${earsSvg}
      <path d="${jawPath}" fill="url(#${idPrefix}_skinG)" stroke="${mixHex(skinShade, "#8C5647", 0.35)}" stroke-width="1.4"/>
      ${hairOrnament}
      ${frontHair}
      <path d="M250,236 Q285,220 320,224 Q355,220 390,236" fill="none" stroke="${hairHi}" stroke-width="4" opacity="0.42" stroke-linecap="round"/>
      ${sideLocks}
      <path d="${browL}" fill="none" stroke="${hairCol}" stroke-width="${isFemale ? 3.2 : 4.1}" stroke-linecap="round"/>
      <path d="${browR}" fill="none" stroke="${hairCol}" stroke-width="${isFemale ? 3.2 : 4.1}" stroke-linecap="round"/>
      <path d="M265,${307 + lidLift} Q281,${300 + lidLift} 298,${308 + lidLift}" fill="none" stroke="${skinShade}" stroke-width="1.4" opacity="0.65"/>
      <path d="M342,${308 + lidLift} Q359,${300 + lidLift} 375,${307 + lidLift}" fill="none" stroke="${skinShade}" stroke-width="1.4" opacity="0.65"/>
      <ellipse cx="281" cy="${320 + lidLift}" rx="18.5" ry="${eyeH}" fill="#FCFAF7"/>
      <circle cx="283" cy="${320 + lidLift}" r="${Math.min(11, eyeH - 0.6)}" fill="url(#${idPrefix}_irisG)" stroke="${irisDeep}" stroke-width="1.2"/>
      <circle cx="283" cy="${320 + lidLift}" r="4.6" fill="#0B0D14"/>
      <circle cx="277.5" cy="${315.5 + lidLift}" r="3.6" fill="#FFFFFF"/>
      <circle cx="288.5" cy="${324.5 + lidLift}" r="1.8" fill="#FFFFFF" opacity="0.88"/>
      <path d="M259,${317 + lidLift} Q281,${303 + lidLift} 302,${317 + lidLift}" fill="none" stroke="#12131A" stroke-width="${isFemale ? 3.8 : 3.4}" stroke-linecap="round"/>
      <ellipse cx="359" cy="${320 + lidLift}" rx="18.5" ry="${eyeH}" fill="#FCFAF7"/>
      <circle cx="357" cy="${320 + lidLift}" r="${Math.min(11, eyeH - 0.6)}" fill="url(#${idPrefix}_irisG)" stroke="${irisDeep}" stroke-width="1.2"/>
      <circle cx="357" cy="${320 + lidLift}" r="4.6" fill="#0B0D14"/>
      <circle cx="351.5" cy="${315.5 + lidLift}" r="3.6" fill="#FFFFFF"/>
      <circle cx="362.5" cy="${324.5 + lidLift}" r="1.8" fill="#FFFFFF" opacity="0.88"/>
      <path d="M338,${317 + lidLift} Q359,${303 + lidLift} 381,${317 + lidLift}" fill="none" stroke="#12131A" stroke-width="${isFemale ? 3.8 : 3.4}" stroke-linecap="round"/>
      ${blush}
      ${tear}
      <path d="M320,326 L317.5,355 Q320,360 324.5,356" fill="none" stroke="${mixHex(skinShade, "#8E5545", 0.36)}" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="320" cy="392" rx="9" ry="3.5" fill="${skinShade}" opacity="0.32"/>
      <path d="${mouth}" fill="${lipFill}" stroke="${lipStroke}" stroke-width="3" stroke-linecap="round"/>
    </g>
  `;
  return { defs, group, outfitMain };
}

export function synthesizeW2CharacterUrl(meta, actor, expression = "neutral", isThumb = false) {
  const actorId = actor?.id || "npc";
  const key = `ch3:${meta.storyId}:${actorId}:${expression}:${isThumb ? 1 : 0}`;
  if (urlCache.has(key)) return urlCache.get(key);
  const pal = meta.palette || {};
  const { defs, group, outfitMain } = buildCharacterParts(meta, actor, expression, "p");
  const vb = isThumb ? "148 120 344 368" : "0 0 640 960";
  const wAttr = isThumb ? 344 : 640;
  const hAttr = isThumb ? 368 : 960;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${wAttr}" height="${hAttr}">
    <defs>${defs}</defs>
    ${isThumb ? `<rect x="148" y="120" width="344" height="368" rx="28" fill="${mixHex(ensureDarkBase(pal.dark), outfitMain, 0.36)}"/>` : ""}
    ${group}
  </svg>`;
  return cachePut(key, svgDataUri(svg));
}

export function synthesizeW2CgUrl(meta, cgId) {
  const key = `cg3:${meta.storyId}:${cgId}`;
  if (urlCache.has(key)) return urlCache.get(key);
  const pal = meta.palette || {};
  const info = meta.assetsMeta?.cgs?.[cgId] || {};
  const rawTitle = (info.title && !/^CG_[A-Z0-9_]+$/i.test(info.title))
    ? info.title
    : (meta.title?.vi || "");
  const cleanTitle = rawTitle.replace(/\bCG_[A-Za-z0-9_]+\b/g, "").replace(/\s*[-·:]\s*$/, "").trim();
  const caption = escXml(cleanTitle.length > 86 ? cleanTitle.slice(0, 83) + "..." : cleanTitle);

  const pPrimary = pal.primary || "#9E1B32";
  const pDark = ensureDarkBase(pal.dark, "#121621");
  const pAccent = ensureReadableAccent(pal.accent || "#D4AF37");
  const pLight = relLuminance(pal.light || "#F5F0E6") > 0.5 ? (pal.light || "#F5F0E6") : "#F5F0E6";
  const pDeep = ensureMidDeep(pal.deep, "#1B2A4A");
  const silDark = mixHex(pDark, "#07090F", 0.5);
  const silMid = mixHex(pDeep, pDark, 0.45);
  const seed = hash32(key);

  const setting = resolveEffectiveSetting(meta, info, cgId);
  const archSvg = buildSettingArchitectureSvg(setting, seed, {
    pPrimary, pDark, pAccent, pLight, pDeep, silDark, silMid,
  });

  // Compose two genuine illustrated character busts (MC + lead NPC) in dramatic close-up framing!
  const mcActor = meta.mcPresets?.[0] || { id: "MC_F01", gender: "female" };
  const leadNpc = meta.cast?.[seed % Math.max(1, (meta.cast || []).length)] || { id: "lead_npc", gender: "male" };
  const charA = buildCharacterParts(meta, mcActor, seed % 2 === 0 ? "vulnerable" : "cold", "cga");
  const charB = buildCharacterParts(meta, leadNpc, seed % 3 === 0 ? "warm" : "cold", "cgb");

  const particles = [];
  for (let i = 0; i < 20; i++) {
    const px = 110 + ((i * 89 + (seed % 71)) % 1380);
    const py = 95 + ((i * 73 + ((seed >> 3) % 83)) % 650);
    const pr = 2 + (i % 4) * 1.4;
    particles.push(`<circle cx="${px}" cy="${py}" r="${pr}" fill="${i % 2 ? pAccent : pLight}" opacity="0.4"/>`);
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
    <defs>
      <linearGradient id="cgbg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${pDark}"/>
        <stop offset="50%" stop-color="${pDeep}"/>
        <stop offset="100%" stop-color="${mixHex(pPrimary, pDark, 0.42)}"/>
      </linearGradient>
      <radialGradient id="cgspot" cx="50%" cy="46%" r="50%">
        <stop offset="0%" stop-color="${pAccent}" stop-opacity="0.36"/>
        <stop offset="54%" stop-color="${pPrimary}" stop-opacity="0.2"/>
        <stop offset="100%" stop-color="${pDark}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="shaft" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${pAccent}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${pPrimary}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="cgvign" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pDark}" stop-opacity="0.1"/>
        <stop offset="76%" stop-color="${pDark}" stop-opacity="0"/>
        <stop offset="100%" stop-color="${pDark}" stop-opacity="0.88"/>
      </linearGradient>
      ${charA.defs}
      ${charB.defs}
    </defs>
    <rect width="1600" height="900" fill="url(#cgbg)"/>
    <g opacity="0.55">${archSvg}</g>
    <polygon points="160,0 560,0 1120,900 620,900" fill="url(#shaft)"/>
    <circle cx="800" cy="410" r="520" fill="url(#cgspot)"/>
    <g transform="translate(275, 42) scale(1.06)">${charA.group}</g>
    <g transform="translate(650, 14) scale(1.1)">${charB.group}</g>
    ${particles.join("")}
    <rect width="1600" height="900" fill="url(#cgvign)"/>
    <rect x="36" y="32" width="1528" height="836" rx="14" fill="none" stroke="${pAccent}" stroke-opacity="0.46" stroke-width="2"/>
    ${caption ? `<text x="800" y="828" text-anchor="middle" fill="${pLight}" font-family="${VI_FONT}" font-size="23" font-weight="600">${caption}</text>` : ""}
  </svg>`;
  return cachePut(key, svgDataUri(svg));
}

export function synthesizeW2MapUrl(meta, mapId) {
  const key = `map3:${meta.storyId}:${mapId}`;
  if (urlCache.has(key)) return urlCache.get(key);
  const pal = meta.palette || {};
  const p2 = ensureDarkBase(pal.dark, "#121621");
  const p3 = ensureReadableAccent(pal.accent || "#D4AF37");
  const p4 = relLuminance(pal.light || "#F5F0E6") > 0.5 ? (pal.light || "#F5F0E6") : "#F5F0E6";
  const p5 = ensureMidDeep(pal.deep, "#1B2A4A");
  const p1 = pal.primary || "#9E1B32";
  const rawMapTitle = meta.assetsMeta?.maps?.[mapId]?.title || (meta.title?.vi || "Bản Đồ Chiến Lược");
  const mapTitle = escXml(rawMapTitle.replace(/\bMAP_[A-Za-z0-9_]+\b/g, "").trim());

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
    <rect width="1600" height="900" fill="${p2}"/>
    <rect x="44" y="44" width="1512" height="812" rx="12" fill="${mixHex(p2, p5, 0.45)}" stroke="${p3}" stroke-width="3" stroke-opacity="0.65"/>
    <path d="M220,640 Q520,380 810,450 T1380,260" fill="none" stroke="${p3}" stroke-width="4" stroke-dasharray="12 8" opacity="0.75"/>
    <path d="M310,270 Q680,290 960,560 T1320,640" fill="none" stroke="${p1}" stroke-width="3" opacity="0.65"/>
    <circle cx="220" cy="640" r="18" fill="${p1}" stroke="${p4}" stroke-width="3"/>
    <circle cx="540" cy="430" r="16" fill="${p3}" stroke="${p2}" stroke-width="3"/>
    <circle cx="810" cy="450" r="22" fill="${p1}" stroke="${p3}" stroke-width="4"/>
    <circle cx="1110" cy="360" r="16" fill="${p3}" stroke="${p2}" stroke-width="3"/>
    <circle cx="1380" cy="260" r="20" fill="${p1}" stroke="${p4}" stroke-width="3"/>
    <text x="800" y="116" text-anchor="middle" fill="${p3}" font-family="${VI_FONT}" font-size="28" font-weight="600">${mapTitle}</text>
  </svg>`;
  return cachePut(key, svgDataUri(svg));
}

export function synthesizeW2CoverUrl(storyEntry) {
  const key = `cover3:${storyEntry.storyId}`;
  if (urlCache.has(key)) return urlCache.get(key);
  const pal = storyEntry.palette || {};
  const pPrimary = pal.primary || "#9E1B32";
  const pDark = ensureDarkBase(pal.dark, "#121621");
  const pAccent = ensureReadableAccent(pal.accent || "#D4AF37");
  const pLight = relLuminance(pal.light || "#F5F0E6") > 0.5 ? (pal.light || "#F5F0E6") : "#F5F0E6";
  const pDeep = ensureMidDeep(pal.deep, "#1B2A4A");
  const silDark = mixHex(pDark, "#080A10", 0.48);
  const silMid = mixHex(pDeep, pDark, 0.45);
  const seed = hash32(storyEntry.storyId);
  const tab = Number(storyEntry.tabNum || 1);

  const setting = resolveEffectiveSetting({ tabNum: tab }, {});
  const archSvg = buildSettingArchitectureSvg(setting, seed, {
    pPrimary, pDark, pAccent, pLight, pDeep, silDark, silMid,
  });
  const leadChar = buildCharacterParts(
    { storyId: storyEntry.storyId, tabNum: tab, palette: pal },
    { id: `lead_${storyEntry.storyId}`, gender: seed % 2 === 0 ? "female" : "male" },
    seed % 3 === 0 ? "warm" : "cold",
    "cvc",
  );

  // Compose genre architecture + right-aligned dramatic character bust (leaving left side clean for Hub typography, zero watermark collision!)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 640" width="960" height="640">
    <defs>
      <linearGradient id="cv" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${pDark}"/>
        <stop offset="55%" stop-color="${pDeep}"/>
        <stop offset="100%" stop-color="${mixHex(pPrimary, pDark, 0.36)}"/>
      </linearGradient>
      <radialGradient id="cvglow" cx="72%" cy="42%" r="48%">
        <stop offset="0%" stop-color="${pAccent}" stop-opacity="0.38"/>
        <stop offset="55%" stop-color="${pPrimary}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${pDark}" stop-opacity="0"/>
      </radialGradient>
      ${leadChar.defs}
    </defs>
    <rect width="960" height="640" fill="url(#cv)"/>
    <g transform="scale(0.6, 0.71)" opacity="0.65">${archSvg}</g>
    <circle cx="690" cy="270" r="320" fill="url(#cvglow)"/>
    <g transform="translate(415, 22) scale(0.76)">${leadChar.group}</g>
    <rect x="14" y="14" width="932" height="612" rx="14" fill="none" stroke="${pAccent}" stroke-opacity="0.36" stroke-width="1.6"/>
  </svg>`;
  return cachePut(key, svgDataUri(svg));
}

export function synthesizeW2PropUrl(meta, propId) {
  const key = `prop1:${meta.storyId}:${propId}`;
  if (urlCache.has(key)) return urlCache.get(key);
  const pal = meta.palette || {};
  const pPrimary = pal.primary || "#9E1B32";
  const pDark = ensureDarkBase(pal.dark, "#121621");
  const pAccent = ensureReadableAccent(pal.accent || "#D4AF37");
  const pDeep = ensureMidDeep(pal.deep, "#1B2A4A");
  const seed = hash32(`${meta.storyId}:${propId}`);
  const rot = (seed % 7) - 3;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width="640" height="640">
    <defs>
      <radialGradient id="pg" cx="50%" cy="50%" r="46%">
        <stop offset="0%" stop-color="${pAccent}" stop-opacity="0.32"/>
        <stop offset="68%" stop-color="${pDeep}" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="${pDark}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="320" cy="320" r="248" fill="url(#pg)"/>
    <g transform="rotate(${rot} 320 320)">
      <rect x="168" y="208" width="304" height="224" rx="18" fill="${mixHex(pDark, pDeep, 0.55)}" stroke="${pAccent}" stroke-width="3.5"/>
      <rect x="188" y="228" width="264" height="184" rx="10" fill="none" stroke="${pAccent}" stroke-opacity="0.52" stroke-width="1.5"/>
      <circle cx="320" cy="320" r="44" fill="${pPrimary}" stroke="${pAccent}" stroke-width="3"/>
      <path d="M294,320 L320,294 L346,320 L320,346 Z" fill="${pAccent}" opacity="0.88"/>
    </g>
  </svg>`;
  return cachePut(key, svgDataUri(svg));
}
