/**
 * WangchuanMaterials
 * Dedicated procedural PBR textures, materials, dual-wave luminous GLSL water shader,
 * 3-tier turquoise-jade waterfall curtain shader, willow/bamboo wind-sway materials,
 * geometry batch-merging helper, and 4-language I18N_ENTRIES for Vong Xuyen Ha (reg_06_wangchuan).
 * Strictly isolated: shares zero textures, shaders, or meshes with other regions.
 */

import * as THREE from '../../../../vendor/three/three.module.min.js';
import { mergeGeometries } from '../../../../vendor/three/BufferGeometryUtils.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/06_wangchuan/WangchuanMaterials',
  phase: 'VS-M5',
  regionId: 'reg_06_wangchuan',
  responsibility: 'Luminous GLSL water shader, waterfall shader, procedural PBR textures, and 4-lang I18N_ENTRIES',
});

export const WANGCHUAN_PALETTE = Object.freeze({
  bioCyan: 0x1b4c5e,
  deepRiverBlue: 0x0b1b2c,
  abyssIndigo: 0x040911,
  smokyViolet: 0x0b1420,
  starSilver: 0x4b6d85,
  lotusAmber: 0xdf9440,
  jadeMist: 0x071019,
});

export const I18N_ENTRIES = Object.freeze({
  wangchuan_old_stone_pier: {
    vi: 'Bến Đá Cũ Vong Xuyên',
    'zh-CN': '忘川旧石渡',
    en: 'Old Stone Pier of Wangchuan',
    id: 'Dermaga Batu Tua Wangchuan',
  },
  wangchuan_willow_promontory: {
    vi: 'Mỏm Đá Liễu Rủ',
    'zh-CN': '垂柳石岬',
    en: 'Weeping Willow Promontory',
    id: 'Tanjung Batu Dedalu',
  },
  wangchuan_jade_falls: {
    vi: 'Thác Lam Ngọc Vong Xuyên',
    'zh-CN': '忘川翠玉瀑',
    en: 'Turquoise-Jade Cascade',
    id: 'Air Terjun Giok Biru',
  },
  wangchuan_salvage_mooring: {
    vi: 'Vùng Vớt Di Vật Trôi Dạt',
    'zh-CN': '漂流遗物捞取处',
    en: 'Drifting Relic Mooring',
    id: 'Tambatan Relik Hanyut',
  },
  wangchuan_board_ferry_fengdu: {
    vi: 'Lên Đò Người Lái Đò (Qua Sông Tới Bến Dốc Phong Đô)',
    'zh-CN': '乘摆渡人之舟（渡河往酆都石坡渡）',
    en: 'Board Ferryman Skiff (Cross River to Fengdu Slope Landing)',
    id: 'Naik Perahu Pendayung (Seberangi Sungai ke Dermaga Lereng Fengdu)',
  },
  wangchuan_board_ferry_willow: {
    vi: 'Đi Đò Tới Mỏm Đá Liễu Rủ',
    'zh-CN': '乘舟往垂柳石岬',
    en: 'Take Skiff to Weeping Willow Promontory',
    id: 'Naik Perahu ke Tanjung Dedalu',
  },
  wangchuan_board_ferry_south: {
    vi: 'Lên Đò Quay Về Bến Đá Cũ (Lối Rừng Trúc)',
    'zh-CN': '乘舟返旧石渡（竹林径口）',
    en: 'Board Skiff Back to Old Stone Pier (Bamboo Trail)',
    id: 'Naik Perahu Kembali ke Dermaga Batu Tua (Jalur Bambu)',
  },
  wangchuan_ferryman_title: {
    vi: 'Người Lái Đò Vong Xuyên',
    'zh-CN': '忘川摆渡人',
    en: 'Ferryman of Wangchuan',
    id: 'Pendayung Sungai Wangchuan',
  },
  path_06_bamboo_trail: {
    vi: 'Đường Rừng Trúc Tam Sinh (PATH_06)',
    'zh-CN': '三生竹林石径 (PATH_06)',
    en: 'Sansheng Misty Bamboo Trail (PATH_06)',
    id: 'Jalur Bambu Berkabut Sansheng (PATH_06)',
  },
  path_05_fengdu_slope: {
    vi: 'Dốc Bậc Đá Ven Thành Phong Đô (PATH_05)',
    'zh-CN': '酆都城外河坡石阶 (PATH_05)',
    en: 'Fengdu Riverbank Stepped Slope (PATH_05)',
    id: 'Lereng Tangga Batu Tepi Kota Fengdu (PATH_05)',
  },
  path_06_enter_wangchuan: {
    vi: 'Bước Qua Rừng Trúc Ra Bến Vong Xuyên Hà',
    'zh-CN': '穿竹林径前往忘川河渡口',
    en: 'Walk Bamboo Path to Wangchuan River Pier',
    id: 'Susuri Jalur Bambu menuju Dermaga Wangchuan',
  },
  path_06_return_inn: {
    vi: 'Theo Đường Rừng Trúc Về Tam Sinh Quán',
    'zh-CN': '沿竹林石径返回三生客栈',
    en: 'Follow Bamboo Trail Back to Sansheng Inn',
    id: 'Ikuti Jalur Bambu Kembali ke Penginapan Sansheng',
  },
  path_05_enter_fengdu: {
    vi: 'Leo Dốc Đá Vào Phong Đô Thành',
    'zh-CN': '登城外石阶入酆都城',
    en: 'Ascend Stepped Stone Slope into Fengdu City',
    id: 'Naiki Tangga Batu Masuk ke Kota Fengdu',
  },
  path_05_enter_wangchuan: {
    vi: 'Xuống Dốc Bậc Đá Ra Bờ Vong Xuyên Hà',
    'zh-CN': '下河坡石阶往忘川河北渡',
    en: 'Descend Stepped Stone Slope to Wangchuan Riverbank',
    id: 'Turuni Tangga Batu menuju Tepian Sungai Wangchuan',
  },
  path_05_wayside_tea: {
    vi: 'Quán Nước Nhỏ Đầu Dốc',
    'zh-CN': '坡头野茶棚',
    en: 'Slope-Head Wayside Tea Awning',
    id: 'Kedai Teh Tepi Lereng',
  },
  map_sandtable_title: {
    vi: 'Sa Bàn Địa Phủ & Sơ Đồ Quán',
    'zh-CN': '地府沙盘与客栈图',
    en: 'Underworld Sandtable & Inn Blueprint',
    id: 'Maket Alam Baka & Denah Penginapan',
  },
  map_tab_12_realms: {
    vi: 'Sa Bàn 12 Thế Giới 2.5D',
    'zh-CN': '十二冥域沙盘',
    en: '12 Realms 2.5D Sandtable',
    id: 'Maket 2.5D 12 Alam Baka',
  },
  map_tab_16_zones: {
    vi: 'Sơ Đồ 16 Khu Tam Sinh Quán',
    'zh-CN': '三生客栈十六区平面图',
    en: '16-Zone Sansheng Inn Floor Plan',
    id: 'Denah 16 Zona Penginapan Sansheng',
  },
  map_btn_fast_travel: {
    vi: 'Dịch Chuyển Nhanh',
    'zh-CN': '灵路速行',
    en: 'Fast Travel',
    id: 'Perjalanan Cepat',
  },
  map_lock_need_path_06: {
    vi: 'Phong Ấn Lộ Đồ: Cần trực tiếp đi bộ qua Đường Rừng Trúc (PATH_06) lần đầu để mở Dịch Chuyển Nhanh.',
    'zh-CN': '路途未启：需先亲自徒步穿过三生竹林石径 (PATH_06) 方可开启速行。',
    en: 'Pathway Sealed: You must physically walk the Misty Bamboo Trail (PATH_06) first to unlock Fast Travel.',
    id: 'Jalur Tersegel: Anda harus berjalan melewati Jalur Bambu (PATH_06) terlebih dahulu untuk membuka Perjalanan Cepat.',
  },
  map_lock_need_path_05: {
    vi: 'Phong Ấn Lộ Đồ: Cần đi đò qua Vong Xuyên Hà và đi bộ mở Dốc Bậc Đá (PATH_05) để mở Dịch Chuyển Nhanh.',
    'zh-CN': '路途未启：需先乘舟渡过忘川并徒步走通河坡石阶 (PATH_05) 方可开启速行。',
    en: 'Pathway Sealed: Cross Wangchuan by Ferryman skiff and walk the Stepped Stone Slope (PATH_05) to unlock Fast Travel.',
    id: 'Jalur Tersegel: Seberangi Sungai Wangchuan dengan perahu dan lalui Lereng Batu (PATH_05) untuk membuka Perjalanan Cepat.',
  },
  map_lock_fog_realm: {
    vi: 'Sương Mù Phong Ấn: Địa giới này còn ẩn sâu trong biển mây Địa Phủ, chưa mở đường kết nối.',
    'zh-CN': '冥雾封锁：此冥域仍隐于幽冥云海之中，尚未贯通路途。',
    en: 'Shrouded in Fog of War: This realm remains veiled beneath Underworld mist clouds.',
    id: 'Tertutup Kabut: Alam ini masih tersembunyi di balik lautan kabut Alam Baka.',
  },
  map_unlocked_ready: {
    vi: 'Lộ Đồ Đã Thông: Đã đi bộ khám phá tuyến vật lý, sẵn sàng Dịch Chuyển Nhanh.',
    'zh-CN': '灵路已通：已亲自踏勘连接路径，可随时速行前往。',
    en: 'Pathway Unlocked: Physical route traversed, ready for Fast Travel.',
    id: 'Jalur Terbuka: Rute fisik telah dijelajahi, siap untuk Perjalanan Cepat.',
  },
  map_desc_01_mortal: {
    vi: 'Phố cũ dưới màn mưa chiều nhân thế trước khắc biến cố âm dương.',
    'zh-CN': '阴阳变故前夕，烟雨朦胧的人间旧街巷。',
    en: 'Rain-slicked mortal streets in the twilight before the threshold crossing.',
    id: 'Jalanan kota fana yang basah oleh hujan senja.',
  },
  map_desc_02_huangquan: {
    vi: 'Vực sương không đáy và cánh đồng vạn đóa Bỉ Ngạn đỏ thẫm dưới trăng bạc.',
    'zh-CN': '无底冥雾深渊与银月下漫山遍野的赤红彼岸花海。',
    en: 'Bottomless mist abyss carpeted with crimson spider lilies beneath a silver moon.',
    id: 'Jurang kabut tak berdasar dengan hamparan bunga bakung merah.',
  },
  map_desc_03_guimen: {
    vi: 'Thành môn đồng đá sừng sững cùng hai tượng Hộ Pháp trấn giữ cửa ải âm giới.',
    'zh-CN': '铜石巨阙耸立、双护法巨像镇守的冥界入境雄关。',
    en: 'Monumental bronze-and-stone fortress gate flanked by colossal guardians.',
    id: 'Gerbang benteng batu-perunggu kolosal dengan patung penjaga.',
  },
  map_desc_04_fengdu: {
    vi: 'Đô thị kỳ ảo đa tầng rực sáng trăm ô cửa bên kênh đèn và sáu sạp chợ đêm.',
    'zh-CN': '依山临河、百窗灯火辉煌的多层冥都与六坊夜市。',
    en: 'Multi-tiered nocturnal metropolis aglow with hundreds of windows and six market stalls.',
    id: 'Kota bertingkat malam hari dengan ratusan jendela bercahaya dan pasar malam.',
  },
  map_desc_05_judgment: {
    vi: 'Cung điện bạch ngọc uy nghiêm soi bóng mặt hồ gương, nơi lưu giữ Sinh Tử Bộ.',
    'zh-CN': '白玉金阶倒映镜湖的威严法殿，生死簿典藏之所。',
    en: 'Celestial white-jade palace mirrored on still obsidian water, housing the Book of Life and Death.',
    id: 'Istana giok putih megah di atas danau cermin tempat Buku Kehidupan disimpan.',
  },
  map_desc_06_wangchuan: {
    vi: 'Dòng sông phát quang lam ngọc uốn quanh núi đá thác sáng, hoa đăng và con đò ký ức.',
    'zh-CN': '翠玉星河萦绕喀斯特灵瀑、漂流河灯与摆渡木舟的梦幻水境。',
    en: 'Bioluminescent cyan-jade river winding past karst waterfalls, lotus lanterns, and the Ferryman skiff.',
    id: 'Sungai bercahaya giok biru di antara tebing air terjun, lentera teratai, dan perahu.',
  },
  map_desc_07_sansheng_stone: {
    vi: 'Thánh địa rêu cổ hướng tâm, nơi khối đá ngọc khắc ấn nhân quả ba đời tỏa sóng đồng tâm.',
    'zh-CN': '古苔环绕的圣境，镌刻三生因果的巨石在水面漾开灵纹。',
    en: 'Ancient moss sanctuary where the Three Lives monolith radiates concentric ripples.',
    id: 'Taman suci berlumut tempat Batu Tiga Kehidupan memancarkan riak konsentris.',
  },
  map_desc_08_naihe: {
    vi: 'Cầu đá cẩm thạch trắng nhiều nhịp vòm dưới tán hoa đào nhạt, sân khấu nghi lễ tiễn biệt.',
    'zh-CN': '淡粉花影下横跨镜水的白玉多拱长桥，送别渡化之所。',
    en: 'Multi-arch white marble bridge framed by pale blossoms for farewell rites.',
    id: 'Jembatan marmer putih berlengkung di bawah bunga persik pucat.',
  },
  map_desc_09_wangxiang: {
    vi: 'Đài cao bán lộ thiên trên biển mây nhìn xuống năm lớp sương khói hoài niệm nhân gian.',
    'zh-CN': '云海绝顶的半露台阁，俯瞰五重烟霭下的人间故土。',
    en: 'High mountain cloud terrace framing five atmospheric layers of distant mortal memory.',
    id: 'Anjungan puncak gunung di atas lautan awan menghadap kenangan alam fana.',
  },
  map_desc_10_pavilion: {
    vi: 'Chính đình bát giác mái đao bay thanh tịnh bên hồ sen và rừng trúc, nơi sơ kiến Mạnh Bà.',
    'zh-CN': '莲池翠竹畔飞檐清雅的八角茶亭，初见孟婆习汤之道处。',
    en: 'Serene octagonal flying-eave tea pavilion beside lotus waters and bamboo.',
    id: 'Paviliun teh segi delapan yang tenang di tepi kolam teratai dan hutan bambu.',
  },
  map_desc_11_inn: {
    vi: 'Quần thể cổ quán Tứ Hợp Viện x Thủy Tạ 16 phân khu ấm đèn bên nhánh sông Vong Xuyên.',
    'zh-CN': '依傍忘川支流、十六分区回廊灯暖的四合院水榭古客栈。',
    en: 'Warm 16-zone courtyard-and-waterside ancient inn beside a branch of the Wangchuan River.',
    id: 'Penginapan kuno 16 zona yang hangat di tepi cabang Sungai Wangchuan.',
  },
  map_desc_12_archive: {
    vi: 'Giếng trời bát giác năm tầng kệ gỗ mun sâu hun hút với hàng trăm thẻ tre chữ vàng bay lơ lửng.',
    'zh-CN': '五层乌木书架直贯穹顶、金色古字竹简悬浮的秘境藏书阁。',
    en: 'Five-story octagonal ebony book-well with levitating golden bamboo slips.',
    id: 'Menara pustaka segi delapan lima lantai dengan bilah bambu emas melayang.',
  },
});

function createSeededRng(seed = 6061) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeDataTexture(size, fillFn, { srgb = true, repeatX = 1, repeatY = 1 } = {}) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      fillFn(x, y, size, data, idx);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function makeCanvasTexture(size, drawFn, { srgb = true, repeatX = 1, repeatY = 1 } = {}) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function mergeGeoBatch(geos) {
  if (!Array.isArray(geos) || geos.length === 0) return null;
  const clean = [];
  for (let i = 0; i < geos.length; i++) {
    const g = geos[i];
    if (!g || !g.attributes?.position) continue;
    const nonIdx = g.index ? g.toNonIndexed() : g.clone();
    if (!nonIdx.attributes.normal) {
      nonIdx.computeVertexNormals();
    }
    if (!nonIdx.attributes.uv) {
      const count = nonIdx.attributes.position.count;
      nonIdx.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const key of Object.keys(nonIdx.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') {
        nonIdx.deleteAttribute(key);
      }
    }
    clean.push(nonIdx);
  }
  if (clean.length === 0) return null;
  const merged = clean.length === 1 ? clean[0].clone() : mergeGeometries(clean, false);
  for (let i = 0; i < clean.length; i++) clean[i].dispose();
  return merged;
}

export function applyWorldTriplanarUVs(geo, scale = 0.35) {
  if (!geo?.attributes?.position) return geo;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  let uv = geo.attributes.uv;
  if (!uv || uv.count !== pos.count) {
    uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
    geo.setAttribute('uv', uv);
  }
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    if (ny >= nx && ny >= nz) {
      uv.setXY(i, px * scale, pz * scale);
    } else if (nx >= nz) {
      uv.setXY(i, pz * scale, py * scale);
    } else {
      uv.setXY(i, px * scale, py * scale);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

function createKarstLimestoneTextures() {
  const rng = createSeededRng(6101);
  const albedo = makeCanvasTexture(512, (ctx, sz) => {
    const grad = ctx.createLinearGradient(0, 0, 0, sz);
    grad.addColorStop(0, '#274350');
    grad.addColorStop(0.45, '#1c3342');
    grad.addColorStop(0.82, '#162938');
    grad.addColorStop(1, '#1f4f52');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, sz, sz);

    // Fluted vertical karst erosion channels + mossy cyan-jade strata
    for (let x = 0; x < sz; x += 6) {
      const shade = Math.floor(24 + rng() * 32);
      ctx.fillStyle = `rgba(${shade}, ${shade + 26}, ${shade + 34}, 0.28)`;
      ctx.fillRect(x, 0, 3 + rng() * 4, sz);
    }
    for (let y = 0; y < sz; y += 18) {
      const moss = rng() > 0.45;
      ctx.fillStyle = moss ? 'rgba(52, 178, 162, 0.16)' : 'rgba(12, 22, 34, 0.34)';
      ctx.fillRect(0, y, sz, 4 + rng() * 5);
    }
  }, { srgb: true, repeatX: 2, repeatY: 2 }) || makeDataTexture(64, (x, y, _sz, d, i) => {
    const band = (y % 12 < 3);
    const flute = (x % 8 < 2);
    d[i] = band ? 42 : (flute ? 22 : 30);
    d[i + 1] = band ? 108 : (flute ? 44 : 62);
    d[i + 2] = band ? 112 : (flute ? 58 : 78);
    d[i + 3] = 255;
  }, { srgb: true, repeatX: 2, repeatY: 2 });

  const rough = makeDataTexture(128, (x, y, _sz, d, i) => {
    const v = Math.max(95, Math.min(225, Math.round(162 + Math.sin(x * 0.22) * 28 + Math.cos(y * 0.31) * 24)));
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }, { srgb: false, repeatX: 2, repeatY: 2 });

  return { albedo, rough };
}

function createRiverSlateTexture() {
  const rng = createSeededRng(6102);
  return makeCanvasTexture(512, (ctx, sz) => {
    ctx.fillStyle = '#223344';
    ctx.fillRect(0, 0, sz, sz);
    const rows = 10;
    const cols = 6;
    const rh = sz / rows;
    const cw = sz / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + off + 2;
        const by = r * rh + 2;
        const base = Math.floor(46 + rng() * 24);
        ctx.fillStyle = `rgb(${base - 4}, ${base + 14}, ${base + 26})`;
        ctx.fillRect(bx, by, cw - 4, rh - 4);
        ctx.strokeStyle = 'rgba(20, 44, 54, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bx, by, cw - 4, rh - 4);
        if (rng() > 0.5) {
          ctx.fillStyle = 'rgba(64, 196, 178, 0.14)';
          ctx.fillRect(bx + 2, by + rh - 9, cw - 8, 4);
        }
      }
    }
  }, { srgb: true, repeatX: 2, repeatY: 2 }) || makeDataTexture(64, (x, y, _sz, d, i) => {
    const seam = (x % 16 < 2) || (y % 10 < 2);
    d[i] = seam ? 22 : 48;
    d[i + 1] = seam ? 46 : 68;
    d[i + 2] = seam ? 58 : 86;
    d[i + 3] = 255;
  }, { srgb: true, repeatX: 2, repeatY: 2 });
}

function createBoatCedarTexture() {
  const rng = createSeededRng(6103);
  return makeCanvasTexture(256, (ctx, sz) => {
    ctx.fillStyle = '#473325';
    ctx.fillRect(0, 0, sz, sz);
    for (let y = 0; y < sz; y += 32) {
      ctx.fillStyle = 'rgba(20, 12, 8, 0.55)';
      ctx.fillRect(0, y, sz, 2);
    }
    for (let x = 0; x < sz; x += 3) {
      const a = 0.05 + rng() * 0.08;
      ctx.fillStyle = rng() > 0.5 ? `rgba(116, 86, 62, ${a})` : `rgba(24, 16, 12, ${a})`;
      ctx.fillRect(x, 0, 2, sz);
    }
  }, { srgb: true, repeatX: 2, repeatY: 2 }) || makeDataTexture(64, (_x, y, _sz, d, i) => {
    const plank = y % 16 === 0;
    d[i] = plank ? 32 : 76;
    d[i + 1] = plank ? 22 : 54;
    d[i + 2] = plank ? 16 : 38;
    d[i + 3] = 255;
  }, { srgb: true, repeatX: 2, repeatY: 2 });
}

function createJointedBambooTexture() {
  return makeCanvasTexture(256, (ctx, sz) => {
    const grad = ctx.createLinearGradient(0, 0, sz, 0);
    grad.addColorStop(0, '#1e4d4a');
    grad.addColorStop(0.45, '#347d72');
    grad.addColorStop(0.75, '#469b8a');
    grad.addColorStop(1, '#1b4442');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, sz, sz);
    for (let y = 32; y < sz; y += 64) {
      ctx.fillStyle = '#132e2d';
      ctx.fillRect(0, y - 3, sz, 6);
      ctx.fillStyle = '#7ce0cb';
      ctx.fillRect(0, y + 3, sz, 2);
    }
  }, { srgb: true, repeatX: 1, repeatY: 2 }) || makeDataTexture(64, (_x, y, _sz, d, i) => {
    const ring = (y % 16 < 2);
    d[i] = ring ? 22 : 52;
    d[i + 1] = ring ? 48 : 128;
    d[i + 2] = ring ? 46 : 114;
    d[i + 3] = 255;
  }, { srgb: true, repeatX: 1, repeatY: 2 });
}

function createWaveNormalTexture() {
  return makeDataTexture(128, (x, y, sz, d, i) => {
    const u = (x / sz) * Math.PI * 2;
    const v = (y / sz) * Math.PI * 2;
    const nx = Math.sin(u * 4 + Math.cos(v * 3)) * 0.35 + Math.cos(u * 7 - v * 5) * 0.22;
    const ny = Math.cos(v * 4 - Math.sin(u * 3)) * 0.35 + Math.sin(v * 6 + u * 5) * 0.22;
    d[i] = Math.round((nx * 0.5 + 0.5) * 255);
    d[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
    d[i + 2] = 238;
    d[i + 3] = 255;
  }, { srgb: false, repeatX: 8, repeatY: 8 });
}

export function createWangchuanWaterMaterial(waveNormalTex) {
  const shoreAnchors = [
    new THREE.Vector4(0.0, 9.2, 5.8, 1.0),      // Old Stone Pier
    new THREE.Vector4(23.5, -16.5, 6.8, 1.05),  // Weeping Willow Promontory
    new THREE.Vector4(-18.0, -45.5, 6.2, 1.0),  // Fengdu North Stone Landing
    new THREE.Vector4(-13.5, -20.0, 3.4, 0.95), // West Misty Islet
    new THREE.Vector4(-7.5, -24.0, 3.0, 0.9),   // Moon-Arch Islet
    new THREE.Vector4(24.0, -70.0, 10.5, 1.35), // Turquoise-Jade Waterfall Plunge Pool
  ];

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uNormalMap: { value: waveNormalTex },
      uAbyssColor: { value: new THREE.Color(0x040911) },
      uDeepRiverColor: { value: new THREE.Color(0x0a1a2b) },
      uBioCyanColor: { value: new THREE.Color(0x184556) },
      uMistVioletColor: { value: new THREE.Color(0x07101a) },
      uStarSilverColor: { value: new THREE.Color(0x466880) },
      uMemoryGoldColor: { value: new THREE.Color(0xd28e3c) },
      uMoonDir: { value: new THREE.Vector3(0.18, 0.62, -0.76).normalize() },
      uBoatPos: { value: new THREE.Vector3(0.0, -0.32, 2.8) },
      uBoatDir: { value: new THREE.Vector2(0.0, -1.0) },
      uBoatSpeed: { value: 0.0 },
      uBoatMemoryBoost: { value: 0.62 },
      uShoreAnchors: { value: shoreAnchors },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vWaveHeight;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        // Dual-wave interference displacement across the river basin
        float w1 = sin(worldPos.x * 0.19 + uTime * 1.15) * cos(worldPos.z * 0.16 - uTime * 0.85) * 0.055;
        float w2 = sin((worldPos.x * 0.34 - worldPos.z * 0.28) + uTime * 1.65) * 0.032;
        worldPos.y += (w1 + w2);
        vWaveHeight = w1 + w2;
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uNormalMap;
      uniform vec3 uAbyssColor;
      uniform vec3 uDeepRiverColor;
      uniform vec3 uBioCyanColor;
      uniform vec3 uMistVioletColor;
      uniform vec3 uStarSilverColor;
      uniform vec3 uMemoryGoldColor;
      uniform vec3 uMoonDir;
      uniform vec3 uBoatPos;
      uniform vec2 uBoatDir;
      uniform float uBoatSpeed;
      uniform float uBoatMemoryBoost;
      uniform vec4 uShoreAnchors[6];

      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vWaveHeight;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float starLayer(vec2 p, float t) {
        vec2 id = floor(p);
        vec2 gv = fract(p) - 0.5;
        float rnd = hash21(id);
        if (rnd < 0.72) return 0.0;
        vec2 offset = (vec2(rnd, fract(rnd * 19.37)) - 0.5) * 0.56;
        float d = length(gv - offset);
        float twinkle = 0.55 + 0.45 * sin(t * (1.8 + rnd * 3.0) + rnd * 31.4);
        return smoothstep(0.16, 0.015, d) * twinkle;
      }

      void main() {
        vec2 p = vWorldPos.xz;

        // 1. 100% continuous floating-point multi-octave wave normals (zero 8-bit DataTexture quantization squares!)
        float camDist = length(cameraPosition - vWorldPos);
        float nearDetail = 1.0 - smoothstep(6.0, 46.0, camDist);

        float wA = sin(p.x * 0.23 + p.y * 0.14 + uTime * 0.95);
        float wB = cos(p.x * 0.17 - p.y * 0.29 - uTime * 0.82);
        float wC = sin(p.x * 0.51 - p.y * 0.43 + uTime * 1.35 + wA * 0.65);
        float wD = cos(p.x * 0.88 + p.y * 0.74 - uTime * 1.75 + wB * 0.55);
        float wMicro1 = sin(p.x * 1.85 - p.y * 1.55 + uTime * 2.45);
        float wMicro2 = cos(p.x * 2.65 + p.y * 2.15 - uTime * 2.85);

        float nx = wA * 0.085 + wC * 0.065 + wD * 0.045 + (wMicro1 * 0.038 + wMicro2 * 0.026) * nearDetail;
        float nz = wB * 0.085 - wC * 0.060 + wD * 0.048 + (wMicro2 * 0.038 - wMicro1 * 0.026) * nearDetail;

        vec3 N = normalize(vec3(nx, 1.0, nz));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.02, 1.0);
        float fresnel = pow(1.0 - ndotv, 3.1);

        // 2. Dark abyssal Underworld (Am Phu) obsidian-ink river gradient (no bright fairy-tale cyan)
        float currentSwirl = sin(p.x * 0.065 + sin(p.y * 0.05 + uTime * 0.32) * 2.2 + uTime * 0.24);
        float bioStream = smoothstep(-0.25, 0.88, currentSwirl) * 0.42;
        float dFallsMain = length(p - vec2(24.0, -68.0));
        float dFallsWest = length(p - vec2(-32.0, -73.0));
        float fallsGlow = exp(-dFallsMain * 0.045) * 0.48 + exp(-dFallsWest * 0.048) * 0.40;

        vec3 baseWater = mix(uAbyssColor, uDeepRiverColor, 0.48 + vWaveHeight * 2.2);
        baseWater = mix(baseWater, uBioCyanColor, clamp(bioStream * 0.34 + fallsGlow * 0.40, 0.0, 0.46));

        // 3. Faint submerged soul-sparks & dim ghostly memory threads deep in the dark abyss
        vec2 parallaxOffset = (V.xz / max(V.y + 0.32, 0.28));
        vec2 deepCoord1 = (p - parallaxOffset * 2.4) * 0.56;
        vec2 deepCoord2 = (p - parallaxOffset * 4.6) * 0.98;
        float stars = starLayer(deepCoord1 + vec2(uTime * 0.05, 0.0), uTime) * 0.42
                    + starLayer(deepCoord2 - vec2(0.0, uTime * 0.04), uTime * 1.2) * 0.28;

        vec2 memP = p - parallaxOffset * 1.85;
        float ribbonWaveA = sin(memP.y * 0.16 + memP.x * 0.22 - uTime * 0.65 + sin(memP.y * 0.09) * 1.8);
        float ribbonWaveB = cos(memP.x * 0.19 - memP.y * 0.14 + uTime * 0.52);
        float ribbonMask = smoothstep(0.86, 0.995, abs(ribbonWaveA * 0.65 + ribbonWaveB * 0.35));

        float distToBoat = length(p - uBoatPos.xz);
        float boatHalo = exp(-distToBoat * 0.16) * (0.35 + uBoatMemoryBoost * 0.55);
        float localMemThread = smoothstep(0.65, 0.99, sin(distToBoat * 1.65 - uTime * 2.4) * 0.5 + 0.5) * exp(-distToBoat * 0.20);

        vec3 submergedGlow = uStarSilverColor * (stars * 0.32)
                           + mix(uBioCyanColor, uMemoryGoldColor, 0.36 + boatHalo * 0.48)
                             * (ribbonMask * (0.16 + boatHalo * 0.52) + localMemThread * uBoatMemoryBoost * 0.38);

        float nearClarity = 1.0 + nearDetail * 0.22;
        vec3 col = baseWater + submergedGlow * (0.38 + 0.42 * ndotv) * nearClarity;

        // 4. Dark obsidian-mirror Fresnel reflection + smooth cold spectral moon sheen
        float reflRidge = sin(N.x * 9.0 + p.x * 0.05) * 0.5 + 0.5;
        vec3 skyReflect = mix(uMistVioletColor, uDeepRiverColor * 1.32, clamp(fresnel * 0.60 + fallsGlow * 0.16 + reflRidge * 0.08 * nearDetail, 0.0, 1.0));
        skyReflect = mix(skyReflect, uBioCyanColor, 0.16);
        col = mix(col, skyReflect, clamp(fresnel * (0.46 + nearDetail * 0.08), 0.0, 0.52));

        vec3 H = normalize(uMoonDir + V);
        float specBroad = pow(max(dot(N, H), 0.0), 36.0);
        float specCrisp = pow(max(dot(N, H), 0.0), 140.0) * (0.45 + nearDetail * 0.55);
        col += mix(uStarSilverColor, uBioCyanColor, 0.34) * (specBroad * 0.14 + specCrisp * 0.36);

        // 5. Pier/shoreline/islet foam & concentric ripple rings + Ferryman skiff wake
        float ringFoam = 0.0;
        for (int i = 0; i < 6; i++) {
          vec4 anchor = uShoreAnchors[i];
          float d = length(p - anchor.xy) - anchor.z;
          if (d > -1.5 && d < 7.5) {
            float shoreBand = smoothstep(1.3, 0.0, abs(d)) * 0.55;
            float ripples = sin(max(d, 0.0) * 3.4 - uTime * 2.2) * 0.5 + 0.5;
            float rippleFade = exp(-max(d, 0.0) * 0.36) * step(-0.3, d);
            ringFoam += (shoreBand + pow(ripples, 3.0) * rippleFade * 0.52) * anchor.w;
          }
        }

        // North & South shoreline mist/foam banks (Z near +14.5 and Z near -46.5)
        float southShoreD = abs(p.y - 14.5 + sin(p.x * 0.08) * 2.2);
        float northShoreD = abs(p.y + 47.0 + cos(p.x * 0.07) * 2.6);
        float bankEdge = exp(-southShoreD * 0.55) * 0.42 + exp(-northShoreD * 0.55) * 0.42;
        float bankRipple = (sin(southShoreD * 3.2 - uTime * 1.8) * 0.5 + 0.5) * exp(-southShoreD * 0.28) * 0.28
                         + (sin(northShoreD * 3.2 - uTime * 1.8) * 0.5 + 0.5) * exp(-northShoreD * 0.28) * 0.28;
        ringFoam += bankEdge + bankRipple;

        // Dynamic concentric oar/hull ripples & trailing V-wake around uBoatPos
        vec2 relBoat = p - uBoatPos.xz;
        float boatRing = pow(sin(distToBoat * 3.8 - uTime * 3.4) * 0.5 + 0.5, 3.0) * exp(-distToBoat * 0.26);
        vec2 bFwd = normalize(length(uBoatDir) > 0.001 ? uBoatDir : vec2(0.0, -1.0));
        float along = dot(relBoat, -bFwd);
        float perp = abs(dot(relBoat, vec2(-bFwd.y, bFwd.x)));
        float vWake = 0.0;
        if (along > 0.0 && along < 16.0) {
          float wakeLine = abs(perp - along * 0.36);
          vWake = smoothstep(0.85, 0.05, wakeLine) * exp(-along * 0.14) * clamp(uBoatSpeed * 0.35, 0.0, 1.0);
        }
        ringFoam += boatRing * (0.45 + clamp(uBoatSpeed * 0.2, 0.0, 0.45)) + vWake * 0.75;

        vec3 foamColor = mix(uBioCyanColor, uStarSilverColor, 0.46) * 0.68;
        col = mix(col, foamColor, clamp(ringFoam * 0.45, 0.0, 0.38));

        // Distance atmospheric dark death-mist blend at far basin edges
        float farDist = length(p) * 0.0045;
        vec3 horizonMist = mix(uAbyssColor, uMistVioletColor, 0.62);
        col = mix(col, horizonMist, clamp(smoothstep(0.55, 1.18, farDist), 0.0, 0.72));

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createWaterfallCurtainMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(0x6e94a6) },
      uJadeColor: { value: new THREE.Color(0x1c4a5c) },
      uDeepCyan: { value: new THREE.Color(0x071722) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying float vRib;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float midMask = sin(uv.y * 3.14159265);
        float rib = sin(uv.x * 22.0 + uv.y * 7.0 + uTime * 5.4) * 0.16
                  + cos(uv.x * 37.0 - uTime * 3.8 + uv.y * 12.0) * 0.09;
        vRib = rib;
        pos += normal * rib * midMask;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uJadeColor;
      uniform vec3 uDeepCyan;
      varying vec2 vUv;
      varying float vRib;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        // Multi-octave rushing water filaments & aerated foam streaks pouring downward (+uTime along +vUv.y)
        vec2 flowUv1 = vec2(vUv.x * 11.0, vUv.y * 4.5 + uTime * 2.35);
        vec2 flowUv2 = vec2(vUv.x * 24.0 + sin(vUv.y * 6.0) * 0.35, vUv.y * 9.0 + uTime * 3.85);
        float n1 = noise2D(flowUv1);
        float n2 = noise2D(flowUv2);
        float filaments = smoothstep(0.24, 0.88, n1 * 0.58 + n2 * 0.42 + vRib * 0.9);

        // Sparkling whitewater foam droplets & frothy lip/plunge-pool turbulence
        float foamCells = noise2D(vec2(vUv.x * 34.0, vUv.y * 16.0 + uTime * 5.2));
        float sparkleFoam = smoothstep(0.68, 0.96, filaments * 0.55 + foamCells * 0.55);
        float crestLip = smoothstep(0.80, 0.99, vUv.y) * (0.65 + n1 * 0.45);
        float plungeBoil = smoothstep(0.34, 0.0, vUv.y) * (0.72 + foamCells * 0.48);

        // Feathered irregular misty edges (never a hard flat strip!)
        float edgeJitter = (n1 - 0.5) * 0.09;
        float edgeMask = smoothstep(0.0, 0.20 + edgeJitter, vUv.x)
                       * smoothstep(1.0, 0.80 - edgeJitter, vUv.x);

        vec3 col = mix(uDeepCyan, uJadeColor, clamp(filaments * 0.92 + 0.12, 0.0, 1.0));
        float whiteFoam = clamp(plungeBoil * 0.85 + crestLip * 0.72 + sparkleFoam * 0.78, 0.0, 1.0);
        col = mix(col, uTopColor, whiteFoam);

        float alpha = edgeMask * clamp(0.46 + filaments * 0.38 + whiteFoam * 0.32, 0.0, 0.96);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createWaterfallMistSprayShaderMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uCoreMist: { value: new THREE.Color(0x527284) },
      uJadeMist: { value: new THREE.Color(0x122634) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vPhase;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vPhase = instanceMatrix[3][0] * 0.41 + instanceMatrix[3][1] * 0.73;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vPhase = 0.0;
          vec4 wp = modelMatrix * vec4(position, 1.0);
        #endif
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCoreMist;
      uniform vec3 uJadeMist;
      varying vec2 vUv;
      varying float vPhase;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float r = length(c);
        if (r > 1.0) discard;

        vec2 q = vUv * 3.2 + vec2(sin(uTime * 0.35 + vPhase) * 0.3, -uTime * 0.42 + vPhase);
        float wisp = noise2D(q) * 0.62 + noise2D(q * 2.1 + 1.7) * 0.38;
        float radial = pow(clamp(1.0 - r, 0.0, 1.0), 1.75);
        float alpha = smoothstep(0.14, 0.85, wisp * radial * 1.75) * 0.52;
        if (alpha < 0.012) discard;

        vec3 col = mix(uJadeMist, uCoreMist, clamp(wisp * 0.72 + radial * 0.35, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createWillowFrondMaterial() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0x56dec8,
    emissive: 0x1e8f82,
    emissiveIntensity: 0.78,
    roughness: 0.36,
    metalness: 0.04,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const timeUniform = { value: 0 };
  mat.userData.uTime = timeUniform;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader.replace(
      '#include <begin_vertex>',
      /* glsl */ `
        #include <begin_vertex>
        float hangFactor = clamp(1.0 - uv.y, 0.0, 1.0);
        float phase = float(gl_InstanceID) * 0.73;
        transformed.x += sin(uTime * 1.45 + phase + position.y * 1.4) * 0.22 * hangFactor;
        transformed.z += cos(uTime * 1.18 + phase * 1.3) * 0.18 * hangFactor;
      `
    );
  };
  return mat;
}

export function createWangchuanMaterialSet(scope = null) {
  const karst = createKarstLimestoneTextures();
  const riverSlateTex = createRiverSlateTexture();
  const boatCedarTex = createBoatCedarTexture();
  const bambooTex = createJointedBambooTexture();
  const waveNormalTex = createWaveNormalTexture();

  let obsidianRockTex = null;
  let obsidianSlateTex = null;
  if (typeof Image !== 'undefined' && typeof window !== 'undefined') {
    obsidianRockTex = new THREE.TextureLoader().load('./assets/textures/env/tex_wangchuan_wet_obsidian_rock.webp');
    obsidianRockTex.colorSpace = THREE.SRGBColorSpace;
    obsidianRockTex.wrapS = THREE.RepeatWrapping;
    obsidianRockTex.wrapT = THREE.RepeatWrapping;
    obsidianRockTex.repeat.set(3, 3);

    obsidianSlateTex = new THREE.TextureLoader().load('./assets/textures/env/tex_wangchuan_wet_obsidian_rock.webp');
    obsidianSlateTex.colorSpace = THREE.SRGBColorSpace;
    obsidianSlateTex.wrapS = THREE.RepeatWrapping;
    obsidianSlateTex.wrapT = THREE.RepeatWrapping;
    obsidianSlateTex.repeat.set(2, 2);
  }

  const textures = [
    karst.albedo,
    karst.rough,
    riverSlateTex,
    boatCedarTex,
    bambooTex,
    waveNormalTex,
    obsidianRockTex,
    obsidianSlateTex,
  ].filter(Boolean);

  const waterShader = createWangchuanWaterMaterial(waveNormalTex);
  const waterfallShader = createWaterfallCurtainMaterial();
  const mistSprayShader = createWaterfallMistSprayShaderMaterial();
  const willowFrond = createWillowFrondMaterial();

  const materials = {
    waterShader,
    waterfallShader,
    willowFrond,
    karstRock: new THREE.MeshStandardMaterial({
      map: obsidianRockTex || karst.albedo,
      roughnessMap: karst.rough,
      color: 0x7d8d9c,
      roughness: 0.72,
      metalness: 0.08,
    }),
    riverSlate: new THREE.MeshStandardMaterial({
      map: obsidianSlateTex || riverSlateTex,
      color: 0x8698a8,
      roughness: 0.56,
      metalness: 0.10,
    }),
    carvedStone: new THREE.MeshStandardMaterial({
      map: obsidianSlateTex || riverSlateTex,
      color: 0x6f8294,
      roughness: 0.62,
      metalness: 0.12,
    }),
    willowTimber: new THREE.MeshStandardMaterial({
      map: boatCedarTex,
      color: 0x4f5a66,
      roughness: 0.82,
      metalness: 0.04,
    }),
    boatCedar: new THREE.MeshStandardMaterial({
      map: boatCedarTex,
      color: 0x7c5a3f,
      roughness: 0.74,
      metalness: 0.05,
    }),
    wovenBamboo: new THREE.MeshStandardMaterial({
      map: boatCedarTex,
      color: 0x9b8256,
      roughness: 0.68,
      metalness: 0.04,
    }),
    bambooCulm: new THREE.MeshStandardMaterial({
      map: bambooTex,
      roughness: 0.44,
      metalness: 0.05,
    }),
    bambooLeaf: new THREE.MeshStandardMaterial({
      color: 0x3ea896,
      emissive: 0x103b38,
      emissiveIntensity: 0.35,
      roughness: 0.50,
      side: THREE.DoubleSide,
    }),
    spiritReed: new THREE.MeshStandardMaterial({
      color: 0x6ef2dc,
      emissive: 0x26b5a2,
      emissiveIntensity: 0.85,
      roughness: 0.32,
      side: THREE.DoubleSide,
    }),
    lotusPetal: new THREE.MeshStandardMaterial({
      color: 0xf7d69c,
      emissive: 0xd88838,
      emissiveIntensity: 0.52,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
    lotusCandle: new THREE.MeshStandardMaterial({
      color: 0xfff3cc,
      emissive: 0xffb347,
      emissiveIntensity: 1.55,
      roughness: 0.18,
    }),
    cyanLanternGlow: new THREE.MeshStandardMaterial({
      color: 0xc9fff6,
      emissive: 0x42e8d2,
      emissiveIntensity: 1.45,
      roughness: 0.16,
    }),
    eaveRoofSlate: new THREE.MeshStandardMaterial({
      color: 0x1e3346,
      roughness: 0.48,
      metalness: 0.16,
    }),
    mistSpray: mistSprayShader,
    ropeHemp: new THREE.MeshStandardMaterial({
      color: 0x9c835c,
      roughness: 0.88,
      metalness: 0.02,
    }),
    steleRune: new THREE.MeshStandardMaterial({
      color: 0x6ef7e2,
      emissive: 0x2cd4be,
      emissiveIntensity: 1.15,
      roughness: 0.25,
    }),
  };

  if (scope) {
    for (const tex of textures) {
      if (tex) scope.trackTexture(tex);
    }
    for (const mat of Object.values(materials)) {
      if (mat) scope.trackMaterial(mat);
    }
  }

  return {
    textures,
    materials,
    update(elapsedSec) {
      waterShader.uniforms.uTime.value = elapsedSec;
      waterfallShader.uniforms.uTime.value = elapsedSec;
      mistSprayShader.uniforms.uTime.value = elapsedSec;
      if (willowFrond.userData?.uTime) {
        willowFrond.userData.uTime.value = elapsedSec;
      }
    },
    dispose() {
      for (const mat of Object.values(materials)) {
        mat?.dispose?.();
      }
      for (const tex of textures) {
        tex?.dispose?.();
      }
    },
  };
}
