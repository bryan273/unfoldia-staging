// Non-destructive runtime Vietnamese script hygiene cleaner for W2 stories.
// Fixes verified joined-word typos, leaked CJK characters, stray U+2014 em dashes,
// and leaked raw AI image-generation negative-prompt strings without mutating
// pack JSON files, node IDs, choice IDs, or graph topology.

export const VI_TYPO_TOKEN_FIXES = Object.freeze([
  // Multi-token / context-sensitive fixes MUST run before shorter substrings
  ["lại驿 quán", "lại dịch quán"],
  ["驿 quán", "dịch quán"],
  [".至于", ". Còn về"],
  ["!至于", "! Còn về"],
  ["至于", "Còn về"],
  ["như栽 (ngã gục)", "như ngã gục"],
  ["như栽", "như ngã"],
  ["sẽ撐 (chống đỡ)", "sẽ chống đỡ"],
  ["sẽ撐", "sẽ chống đỡ"],
  ["mắt哀 gia (ai gia)", "mắt ai gia"],
  ["mắt哀", "mắt ai"],
  ["tự tay điém lại", "tự tay giém lại"],

  // Canonical joined-word Vietnamese typos
  ["lạnhban", "lạnh ban"],
  ["Lạnhban", "Lạnh ban"],
  ["đenđêm", "đen đêm"],
  ["Đenđêm", "Đen đêm"],
  ["Hốiộ", "Hối Lộ"],
  ["lyvà", "ly và"],
  ["dùngTỳ", "dùng Tỳ"],
  ["Phongạp", "Phong Lạp"],
  ["LụcTrì", "Lục Trì"],
  ["TốngThanhDã", "Tống Thanh Dã"],
  ["HứaNiệm", "Hứa Niệm"],

  // Verified CJK-fused token leaks from vi_typo_fixes.json
  ["đại氅", "đại sưởng"],
  ["người抬", "người khiêng"],
  ["mây覆mưa", "mây mưa"],
  ["không躁", "không vội"],
  ["Quỷ夜Hành", "Quỷ Dạ Hành"],
  ["Châu抵nợ", "Châu gán nợ"],
  ["băng逝", "băng thệ"],
  ["chó丧gia", "chó tang gia"],
  ["mạc戈bích", "mạc qua bích"],
  ["hiệu催", "hiệu thôi"],
  ["tên丧", "tên táng"],
  ["lửa艾", "lửa ngải"],
  ["khắc漏", "khắc lậu"],
  ["Khắc漏", "Khắc lậu"],
  ["Đại氅", "Đại sưởng"],
  ["long涎", "long diên"],
  ["C舅", "Cậu"],
  ["安 Thần", "An Thần"],
]);

// Standalone word-level fallback for "điém" -> "giém"
const DIEM_WORD_RE = /(?<![\p{L}\p{N}_])điém(?![\p{L}\p{N}_])/gu;

// Runtime em-dash sanitizer (uses \u2014 escape so source contains zero literal U+2014)
const EM_DASH_RE = /\s*\u2014\s*/g;

// Detects leaked raw English/bilingual AI image-generation negative-prompt strings
// (e.g. w2_w2_020 ch40.s08.n009 and ch40.s08.n011).
const PROMPT_LEAK_WHOLE_RE =
  /(?:cyberpunk\s+lighting|synthwave\s+sky|washed-out\s+flat\s+colors|deformed\s+hands,\s*extra\s+fingers|3D\s+plastic\s+doll\s+render|purple\/pink\/cyan\s+neon\s+gradients|Mọi\s+prompt\s+mặc\s+định\s+khóa\s+chặt\s+text-free)/i;

const PROMPT_LEAK_INLINE_RE =
  /(?:Tuyệt\s+đối\s+KHÔNG\s+dùng\s+dải\s+màu\s+neon[\s\S]*?text-free\.?|(?:neon\s+purple,\s*neon\s+pink,\s*bright\s+cyan\s+glow,\s*)?cyberpunk\s+lighting,\s*synthwave\s+sky,\s*washed-out\s+flat\s+colors[\s\S]*?(?:cluttered\s+UI\s+overlay|$))/gi;

// Detects leaked AI production-spec / design-bible appendix nodes in W2 packs.
// Carefully avoids matching legitimate in-world prose (e.g. lowercase "thong so ky thuat").
const PRODUCTION_SPEC_APPENDIX_RE =
  /(?:^\s*[-*]?\s*(?:Dự\s+án|DỰ\s+ÁN)\s*:\s*WHAT\s+IF\?|\b(?:Midjourney|Imagen\s*3|Flux\.?1|Stable\s+Diffusion)\b|--ar\s+\d+:\d+|--v\s+\d|\bMJ\s+v\d\b|text-free\s*\(|^\s*[-*]?\s*(?:Tài\s+liệu\s+thiết\s+kế|TÀI\s+LIỆU\s+THIẾT\s+KẾ|BẢNG\s+THIẾT\s+KẾ|HỒ\s+SƠ\s+THIẾT\s+KẾ|MASTER\s+STORY\s+BIBLE|QUY\s+CHUẨN\s+ĐỊNH\s+HƯỚNG\s+MỸ\s+THUẬT|Quy\s+Tắc\s+Cấm\s*&\s*Chuỗi\s+Negative\s+Prompt|Chuỗi\s+Negative\s+Prompt)|^\s*[-*]?\s*(?:Tựa\s+Truyện|TỰA\s+TRUYỆN)\s*:\s*(?:Story\b|[A-Z0-9-]+)|^\s*[-*]?\s*(?:Mã\s+truyện|MÃ\s+TRUYỆN)\s*:|\bAnime(?:-inspired)?\s+Cinematic\s+2\.5D\/3D\b|^\s*(?:Tên\s+Màu\s*\(|Nhóm\s+Tài\s+Sản\s*·|\d+\.\d+\.\s*Bảng\s+Màu\s+Khóa\s+Cứng|UI\s+Tags\s*:|\d+\s+BGMs\s*:|\d+\s+SFXs\s*:))/iu;

const PRODUCTION_SPEC_UPPER_HEADER_RE = /^\s*[-*]?\s*THÔNG\s+SỐ\s+KỸ\s+THUẬT\b/u;
const STANDALONE_MINIGAME_SPEC_RE = /^\s*\[?\s*MINI[-\s]?GAME\s*:/iu;

/**
 * Returns true if raw node text is a leaked AI production-spec, prompt-bible,
 * or standalone non-interactive MINI-GAME design-specification header.
 *
 * @param {string} text
 * @returns {boolean}
 */
export function isProductionSpecAppendixText(text) {
  if (typeof text !== "string") return false;
  const s = text.trim();
  if (!s) return false;
  return (
    PRODUCTION_SPEC_APPENDIX_RE.test(s) ||
    PRODUCTION_SPEC_UPPER_HEADER_RE.test(s) ||
    STANDALONE_MINIGAME_SPEC_RE.test(s) ||
    PROMPT_LEAK_WHOLE_RE.test(s)
  );
}

/**
 * Clean a W2 Vietnamese script string non-destructively at runtime.
 * Idempotent: cleanW2VietnameseText(cleanW2VietnameseText(s)) === cleanW2VietnameseText(s).
 *
 * @param {string} text
 * @param {{ storyId?: string, key?: string }} [opts]
 * @returns {string}
 */
export function cleanW2VietnameseText(text, opts = {}) {
  if (typeof text !== "string" || !text) return text;
  let out = text;

  // 1. Strip leaked raw AI image-generation negative prompts
  if (PROMPT_LEAK_WHOLE_RE.test(out)) {
    const stripped = out.replace(PROMPT_LEAK_INLINE_RE, "").trim();
    if (!stripped || PROMPT_LEAK_WHOLE_RE.test(stripped)) {
      return "";
    }
    out = stripped;
  }

  // 2. Apply verified joined-word and CJK-leak replacements in priority order
  for (let i = 0; i < VI_TYPO_TOKEN_FIXES.length; i++) {
    const [bad, good] = VI_TYPO_TOKEN_FIXES[i];
    if (out.includes(bad)) {
      out = out.split(bad).join(good);
    }
  }

  // 3. Standalone word-level typo fix
  if (out.includes("điém")) {
    out = out.replace(DIEM_WORD_RE, "giém");
  }

  // 4. Replace any stray U+2014 em dash cleanly with " - "
  if (out.includes("\u2014")) {
    out = out.replace(EM_DASH_RE, " - ").trim();
  }

  return out;
}

export const cleanVietnameseScriptText = cleanW2VietnameseText;
