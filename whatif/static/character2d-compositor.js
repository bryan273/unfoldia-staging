(() => {
  "use strict";
  const words = (s) => s.split(" ");
  const palette = (keys, colors) =>
    Object.fromEntries(words(keys).map((k, i) => [k, "#" + words(colors)[i]]));
  const SWATCHES = {
    skin: palette(
      "porcelain peach warm_ivory honey_tan golden_amber deep_espresso",
      "FCEAE3 F7D5C6 F2D7B6 D9A173 B97A4B 7A4B34",
    ),
    hairColor: palette(
      "chestnut obsidian honey_blonde silver sakura cobalt auburn violet",
      "845339 393145 D9AF70 BEC4D5 DF96AA 5077B4 AC5542 886898",
    ),
    eyeColor: palette(
      "amber hazel sapphire emerald violet ruby",
      "D89940 947842 517ACE 529A80 9773C0 C25E74",
    ),
    outfit: palette(
      "school romance historical fantasy scifi lifestyle astral_coat sakura_haori imperial_brocade sunset_gala",
      "536E91 DB9BAB 447E70 645578 A7BBCF D5B59C 41436E DC9AAE 367065 AB676E",
    ),
  };
  const WARDROBES = Object.keys(SWATCHES.outfit).slice(6);
  const OPTIONS = Object.fromEntries(
    Object.entries(SWATCHES).map(([k, v]) => [k, Object.keys(v)]),
  );
  OPTIONS.expression = words(
    "neutral smile joy surprised blush guarded melancholy determined",
  );
  OPTIONS.accessory = words(
    "none glasses ribbon flower headphones earrings scarf star_pin halo",
  );
  const aliases = {
    skin: {
      ivory: "warm_ivory",
      warm: "warm_ivory",
      tan: "honey_tan",
      honey: "honey_tan",
      olive: "honey_tan",
      amber: "golden_amber",
      brown: "deep_espresso",
      deep: "deep_espresso",
      ebony: "deep_espresso",
      umber: "golden_amber",
    },
    hairColor: {
      ink: "obsidian",
      honey: "honey_blonde",
      rose: "sakura",
      sky: "cobalt",
      plum: "violet",
      ember: "auburn",
      jade: "cobalt",
    },
    eyeColor: {
      jade: "emerald",
      sky: "sapphire",
      rose: "ruby",
      cyan: "sapphire",
    },
    accessory: { circlet: "halo" },
  };
  const cache = new Map(),
    pending = new Map(),
    resources = new Map();
  const W = 384,
    H = 512;
  function canvas(w = W, h = H) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  function memo(key, fn) {
    if (!resources.has(key))
      resources.set(
        key,
        Promise.resolve()
          .then(fn)
          .catch((e) => {
            resources.delete(key);
            throw e;
          }),
      );
    return resources.get(key);
  }
  function image(url) {
    return memo(url, async () => {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    });
  }
  function pixels(url) {
    return memo("pixels:" + url, async () => {
      const img = await image(url),
        ctx = canvas().getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, W, H);
      return ctx.getImageData(0, 0, W, H);
    });
  }
  function spec(l = {}, o = {}) {
    const base = new URL(o.basePath || "static/assets2d/v2/", document.baseURI);
    if (!["http:", "https:", "file:"].includes(base.protocol))
      throw Error("Invalid asset path");
    const root = base.href.replace(/\/?$/, "/"),
      v = {};
    for (const [k, opts] of Object.entries(OPTIONS)) {
      const t = (k === "expression" ? o.expression : null) || l[k];
      v[k] = opts.includes(t)
        ? t
        : (Object.hasOwn(aliases[k] || {}, t) ? aliases[k][t] : null) ||
          { skin: "peach", hairColor: "obsidian" }[k] ||
          opts[0];
    }
    let style =
      l.bodyType ||
      l.silhouette ||
      l.baseRig ||
      o.baseRig ||
      (/^protagonist_[fmn]$/.test(o.charId) ? o.charId : null) ||
      l.preset ||
      l.pronouns ||
      "f";
    const id = o.charId || "",
      npc = /^npc_[a-z0-9_]+$/.test(id) || (o.isNpc && /^[a-z0-9_]+$/.test(id));
    const rig = npc
      ? id
      : "protagonist_" +
        (/^((protagonist_)?m$|he\/him|masculine)/.test(style)
          ? "m"
          : /^((protagonist_)?n$|they\/them|neutral)/.test(style)
            ? "n"
            : "f");
    const dir = root + "paperdoll/",
      url =
        (rig === "protagonist_n" ? dir : root + "characters/") +
        rig +
        ({ neutral: "", melancholy: "_sad" }[v.expression] ??
          "_" + v.expression) +
        ".webp";
    return {
      ...v,
      rig,
      npc,
      dir,
      url: npc ? window.WhatIfAssetsV2?.portraitFor(id, v.expression) || url : url,
      key: encodeURIComponent([root, rig, ...Object.values(v)].join("|")),
    };
  }
  const tables = new Map();
  function ramp(color, mid) {
    const key = color + mid;
    if (tables.has(key)) return tables.get(key);
    const table = new Uint8Array(768);
    for (let j = 0; j < 3; j++) {
      const c = parseInt(color.slice(1 + j * 2, 3 + j * 2), 16);
      for (let i = 0; i < 256; i++)
        table[i * 3 + j] = Math.round(
          i <= mid
            ? c * (0.12 + (0.88 * i) / mid)
            : c + ((255 - c) * 0.8 * (i - mid)) / (255 - mid),
        );
    }
    tables.set(key, table);
    return table;
  }
  // OpenCV LAB uses L in [0,255]. Match proof.py's reference L=209 and slope=.85.
  const linear = Float64Array.from({ length: 256 }, (_, i) => {
    const v = i / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  function lightness(r, g, b) {
    const y =
      0.2126729 * linear[r] + 0.7151522 * linear[g] + 0.072175 * linear[b];
    return Math.round(
      2.55 * (y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y),
    );
  }
  function skinRamp(color) {
    if (tables.has(color)) return tables.get(color);
    const [r, g, b] = color
      .slice(1)
      .match(/../g)
      .map((c) => linear[parseInt(c, 16)]);
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116),
      inv = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
    const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
    const a = Math.round(
      500 * (f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047) - y),
    );
    const bStar = Math.round(
      200 * (y - f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883)),
    );
    const table = new Uint8ClampedArray(768),
      srgb = (t) =>
        255 *
        (t <= 0.0031308 ? 12.92 * t : 1.055 * Math.pow(t, 1 / 2.4) - 0.055);
    for (let i = 0; i < 256; i++) {
      const L = Math.floor(
        Math.min(
          250,
          Math.max(7, Math.round((116 * y - 16) * 2.55) + (i - 209) * 0.85),
        ),
      );
      const fy = (L / 2.55 + 16) / 116,
        X = 0.95047 * inv(fy + a / 500),
        Y = inv(fy),
        Z = 1.08883 * inv(fy - bStar / 200);
      table.set(
        [
          srgb(3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z),
          srgb(-0.969266 * X + 1.8760108 * Y + 0.041556 * Z),
          srgb(0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z),
        ],
        3 * i,
      );
    }
    tables.set(color, table);
    return table;
  }
  function sourceLightness(url) {
    return memo("lightness:" + url, async () => {
      const { data } = await pixels(url),
        map = new Uint8Array(W * H);
      for (let i = 0; i < map.length; i++)
        map[i] = lightness(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
      return map;
    });
  }
  function prepare(s) {
    const acc = s.accessory;
    return Promise.all([
      pixels(s.url),
      pixels(s.dir + "masks_" + s.rig + ".png"),
      pixels(s.dir + "masks2_" + s.rig + ".png"),
      memo(s.dir + "anchors", async () => {
        const r = await fetch(s.dir + "anchors.json");
        if (!r.ok) throw Error("Missing anchors");
        return r.json();
      }),
      acc === "none" ? null : image(s.dir + "acc_" + acc + ".webp"),
      sourceLightness(s.url),
    ]);
  }
  // Keep independent pigment layers for the recently used expression sheets.
  // All palettes are prepared from the same source, independent of the selected look.
  const sheets = new Map();
  function pigmentSheet(base, mask, detail, light) {
    const p = base.data,
      m = mask.data,
      d = detail.data;
    const counts = new Uint32Array(4),
      types = new Int8Array(W * H);
    for (let i = 0; i < p.length; i += 4) {
      const layer = !p[i + 3]
        ? -1
        : d[i]
          ? 2
          : m[i]
            ? 0
            : m[i + 1]
              ? 1
              : m[i + 2]
                ? 3
                : -1;
      types[i >> 2] = layer;
      if (layer >= 0) counts[layer]++;
    }
    const groups = Array.from(counts, (n) => new Uint32Array(n));
    counts.fill(0);
    for (let i = 0; i < types.length; i++) {
      const k = types[i];
      if (k >= 0) groups[k][counts[k]++] = i;
    }
    return groups.map((indices, layer) => {
      const variants = {};
      const kind = ["skin", "hairColor", "eyeColor", "outfit"][layer];
      function pigment(key) {
        if (variants[key]) return variants[key];
        const color = SWATCHES[kind][key];
        const result = new Uint32Array(indices.length),
          rgba = new Uint8ClampedArray(result.buffer);
        const primary =
          layer === 0 ? skinRamp(color) : ramp(color, [0, 75, 78, 163][layer]);
        const sig = WARDROBES.indexOf(key),
          accent = ramp(
            ["#E6C782", "#FFE4CE", "#DBB866", "#F4C3A0"][sig] || "#CFB8A7",
            140,
          );
        for (let k = 0; k < indices.length; k++) {
          const pixel = indices[k],
            i = pixel * 4,
            tone =
              3 *
              (layer === 0
                ? light[pixel]
                : (54 * p[i] + 183 * p[i + 1] + 19 * p[i + 2]) >> 8);
          const weight =
            (layer === 2 ? d[i] : m[i + (layer === 3 ? 2 : layer)]) / 255;
          const blend = layer === 3 ? d[i + 1] / 255 : 0;
          const trim =
            blend &&
            sig >= 0 &&
            ((pixel % W) + Math.floor(pixel / W) * 2) % 37 < 2
              ? 16
              : 0;
          for (let j = 0; j < 3; j++) {
            const value = primary[tone + j];
            rgba[k * 4 + j] =
              p[i + j] +
              weight *
                (value + blend * (accent[tone + j] - value + trim) - p[i + j]);
          }
          rgba[k * 4 + 3] = p[i + 3];
        }
        return (variants[key] = result);
      }
      return { indices, pigment, kind };
    });
  }
  function accessoryLayer(s, anchors, overlay) {
    const ctx = canvas().getContext("2d", { willReadFrequently: true }),
      acc = s.accessory;
    {
      const pts = anchors[s.rig],
        head = pts.head_width.scale * W;
      if (acc === "earrings") {
        for (const [j, tag] of ["ear_l", "ear_r"].entries()) {
          const p = pts[tag];
          ctx.drawImage(
            overlay,
            j ? 432 : 16,
            181,
            64,
            144,
            p.x * W - head * 0.045,
            p.y * H,
            head * 0.09,
            head * 0.19,
          );
        }
      } else {
        const tag =
            anchors.accessories?.[acc] ||
            { glasses: "eyes_center", halo: "crown_top" }[acc] ||
            "hair_side_r",
          pt = pts[tag],
          size =
            acc === "glasses"
              ? (pts.eye_span.scale * W * 256) / 117
              : head *
                {
                  headphones: 0.88,
                  scarf: 0.93,
                  halo: 0.94,
                  ribbon: 0.49,
                  flower: 0.36,
                  star_pin: 0.44,
                }[acc];
        ctx.translate(
          pt.x * W,
          pt.y * H + head * ({ scarf: 0.045, halo: -0.1 }[acc] || 0),
        );
        if (acc === "glasses")
          ctx.rotate((-Math.PI * (s.rig.endsWith("f") ? 5 : 4)) / 180);
        ctx.drawImage(overlay, -size / 2, -size / 2, size, size);
      }
    }

    const src = ctx.getImageData(0, 0, W, H).data;
    let count = 0;
    for (let i = 3; i < src.length; i += 4) if (src[i]) count++;
    const indices = new Uint32Array(count),
      colors = new Uint32Array(count),
      packedSrc = new Uint32Array(src.buffer);
    for (let i = 0, k = 0; i < packedSrc.length; i++)
      if (src[i * 4 + 3]) {
        indices[k] = i * 4;
        colors[k++] = packedSrc[i];
      }
    return { indices, data: new Uint8Array(colors.buffer) };
  }
  let lastSource;
  async function sources(s, prepareAll = false) {
    if (
      lastSource?.url === s.url &&
      lastSource.accessory === s.accessory &&
      (!prepareAll || lastSource.all)
    )
      return lastSource.inputs;
    const [base, mask, detail, anchors, overlay, light] = await prepare(s);
    let sheet = sheets.get(s.url);
    if (!sheet) {
      sheet = pigmentSheet(base, mask, detail, light);
      if (sheets.size >= 4) sheets.delete(sheets.keys().next().value);
    }
    sheets.delete(s.url);
    sheets.set(s.url, sheet);
    const adorn = overlay
      ? await memo("overlay:" + s.dir + s.rig + s.accessory, () =>
          accessoryLayer(s, anchors, overlay),
        )
      : null;
    if (prepareAll)
      for (const group of sheet)
        for (const color of OPTIONS[group.kind]) group.pigment(color);
    const inputs = { base, sheet, adorn };
    lastSource = {
      url: s.url,
      accessory: s.accessory,
      all: prepareAll,
      inputs,
    };
    return inputs;
  }
  let workContext, workFrame, packed;
  async function paint(s) {
    const { base, sheet, adorn } = await sources(s);
    workContext ??= canvas().getContext("2d", { willReadFrequently: true });
    workFrame ??= workContext.createImageData(W, H);
    packed ??= new Uint32Array(workFrame.data.buffer);
    const ctx = workContext,
      out = workFrame;
    out.data.set(base.data);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const { indices, pigment, kind } of sheet) {
      const colors = pigment(s[kind]);
      for (let k = 0; k < indices.length; k++) packed[indices[k]] = colors[k];
    }
    if (adorn) {
      const src = adorn.data,
        dst = out.data;
      for (let k = 0; k < adorn.indices.length; k++) {
        const i = adorn.indices[k],
          offset = k * 4;
        const alpha = src[offset + 3] / 255,
          baseAlpha = ((1 - alpha) * dst[i + 3]) / 255,
          total = alpha + baseAlpha;
        for (let j = 0; j < 3; j++)
          dst[i + j] =
            (src[offset + j] * alpha + dst[i + j] * baseAlpha) / total;
        dst[i + 3] = total * 255;
      }
    }
    ctx.putImageData(out, 0, 0);
    return encodeBitmap(out);
  }
  // A top-down BITMAPV4 image preserves alpha without synchronous PNG compression.
  function bitmapHeader() {
    const bytes = new Uint8Array(126),
      v = new DataView(bytes.buffer);
    v.setUint16(0, 0x4d42, true);
    for (const [offset, n] of [
      [2, 126 + W * H * 4],
      [10, 126],
      [14, 108],
      [18, W],
      [22, -H],
      [30, 3],
      [34, W * H * 4],
      [54, 0xff],
      [58, 0xff00],
      [62, 0xff0000],
      [66, 0xff000000],
      [70, 0x73524742],
    ])
      v.setUint32(offset, n, true);
    v.setUint16(26, 1, true);
    v.setUint16(28, 32, true);
    return base64(bytes);
  }
  function base64(bytes) {
    if (bytes.toBase64) return bytes.toBase64();
    const chunks = [];
    for (let i = 0; i < bytes.length; i += 24576)
      chunks.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24576))));
    return chunks.join("");
  }
  let header;
  function encodeBitmap(frame) {
    header ??= bitmapHeader();
    const bytes = new Uint8Array(
      frame.data.buffer,
      frame.data.byteOffset,
      frame.data.byteLength,
    );
    return "data:image/bmp;base64," + header + base64(bytes);
  }
  function urlFor(s) {
    if (cache.has(s.key)) {
      const url = cache.get(s.key);
      cache.delete(s.key);
      cache.set(s.key, url);
      return Promise.resolve(url);
    }
    if (!pending.has(s.key))
      pending.set(
        s.key,
        paint(s)
          .then((url) => {
            const entry = { url };
            cache.set(s.key, entry);
            if (cache.size > 96) {
              const oldest = cache.keys().next().value;
              cache.delete(oldest);
            }
            for (const el of document.querySelectorAll(
              '[data-char2d-pending="' + s.key + '"]',
            )) {
              el.src = url;
              el.dataset.char2d = s.key;
              delete el.dataset.char2dPending;
            }
            return entry;
          })
          .finally(() => pending.delete(s.key)),
      );
    return pending.get(s.key);
  }
  const esc = (s) =>
    String(s ?? "").replace(
      /[&"<>]/g,
      (c) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[c],
    );
  function renderHtml(l, o = {}) {
    const s = spec(l, o),
      hit = cache.has(s.key);
    if (!s.npc) urlFor(s).catch(console.error);
    return (
      '<img class="dl-portrait-img ' +
      esc(o.className || "") +
      (o.glow ? " dl-portrait-glow" : "") +
      '" src="' +
      (cache.get(s.key)?.url || esc(s.url)) +
      '" alt="' +
      esc(o.label) +
      '" data-char2d' +
      (hit || s.npc ? "" : "-pending") +
      '="' +
      esc(s.key) +
      '">'
    );
  }
  window.WhatIfChar2D = {
    renderHtml,
    SWATCHES,
    OPTIONS,
    WARDROBES,
    prepare: (l, o) => sources(spec(l, o), true).then(() => undefined),
    prewarm: (l, o) => urlFor(spec(l, o)).then((entry) => entry.url),
    renderToDataUrl: (l, expr) =>
      urlFor(spec(l, { expression: expr })).then((entry) => entry.url),
  };
})();
