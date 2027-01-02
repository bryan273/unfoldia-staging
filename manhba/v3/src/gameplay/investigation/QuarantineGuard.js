/**
 * QuarantineGuard
 * Enforces Article II.2.3 main-mystery quarantine, UX microcopy compliance (Book 04 Sec 1.4.A),
 * and modern hotel vocabulary ban across save migration, quests, locales, and narrative triggers.
 */

export const QUARANTINE_CASE_IDS = Object.freeze([4, 5, 21, 25]);

export const FORBIDDEN_FACT_PHRASES = Object.freeze([
  'dấu cũ của chính trợ lý',
  'trong sổ của trợ lý',
  'dấu cũ của trợ lý',
  'hồ sơ của trợ lý',
  'người dùng nó hôm ấy có phải con không',
  'ngỡ người nhà tới đón',
  'chừa cửa cho con',
]);

export const FORBIDDEN_MICROCOPY_PHRASES = Object.freeze([
  'thu thập linh tức',
  'khơi mở nhân quả',
  'hoàn thành nghiệp duyên',
  'tiến hành luyện hóa',
  'dẫn độ vong hồn',
  'khôi phục sinh cơ',
  'tụ linh dưỡng dược',
  'linh canh đã viên mãn',
  'khách muốn làm gì tiếp theo',
  'thu tiền và trả phòng',
  'gia hạn tối đa',
  'trọn kỳ nghỉ',
]);

export const BANNED_MODERN_HOTEL_TERMS = Object.freeze([
  'lobby',
  'reception',
  'receptionist',
  'resepsionis',
  'check-in',
  'check-out',
  'checkout',
  'checkin',
  'hotel',
  'concierge',
  'guest room',
  'standard hotel room',
  'vip room',
  'kamar vip',
  'front desk',
  'housekeeping',
  'room service',
  'cafeteria',
  'restaurant',
  'khách sạn',
  'lễ tân',
  'trả phòng',
  'nhận phòng',
]);

export const ARCHIVE_KEEPER_FRAUD_FACT = 'fact_archive_keeper_fraud';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/investigation/QuarantineGuard',
  phase: 'VS-M1 / VS-M6',
  responsibility: 'Article II.2.3 main-mystery quarantine guards, fact sanitization, and microcopy audit',
});

export function createDefaultQuarantineState() {
  return {
    canonLocked: false,
    sealedDoorUnlocked: false,
    prologueHooks: {
      twoKnocks: true,
      reverseRain: true,
      missingFromRegister: true,
    },
    reservedSlots: {
      causeOfDeath: null,
      trueIdentity: null,
      coreNpcPastTies: null,
    },
  };
}

export function containsForbiddenFactPhrase(text) {
  if (typeof text !== 'string' || text.length === 0) return false;
  const normalized = text.normalize('NFC').toLowerCase();
  return FORBIDDEN_FACT_PHRASES.some((phrase) => normalized.includes(phrase));
}

export function containsForbiddenMicrocopy(text) {
  if (typeof text !== 'string' || text.length === 0) return false;
  const normalized = text.normalize('NFC').toLowerCase();
  return FORBIDDEN_MICROCOPY_PHRASES.some((phrase) => normalized.includes(phrase));
}

export function auditTextCompliance(text) {
  const violations = [];
  if (typeof text !== 'string') return { passed: true, violations };
  if (text.includes('\u2014')) {
    violations.push('EM_DASH_DETECTED');
  }
  const lower = text.normalize('NFC').toLowerCase();
  for (const phrase of FORBIDDEN_FACT_PHRASES) {
    if (lower.includes(phrase)) {
      violations.push(`QUARANTINE_SPOILER:${phrase}`);
    }
  }
  for (const phrase of FORBIDDEN_MICROCOPY_PHRASES) {
    if (lower.includes(phrase)) {
      violations.push(`FORBIDDEN_MICROCOPY:${phrase}`);
    }
  }
  for (const term of BANNED_MODERN_HOTEL_TERMS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<!\\w)${escaped}(?!\\w)`, 'iu');
    if (re.test(text)) {
      violations.push(`MODERN_HOTEL_TERM:${term}`);
    }
  }
  return {
    passed: violations.length === 0,
    violations,
  };
}

export function sanitizeQuarantineCaseFacts(caseId, facts = []) {
  const list = Array.isArray(facts) ? facts : [];
  const isQuarantinedCase = QUARANTINE_CASE_IDS.includes(Number(caseId));
  let hadViolation = false;
  const cleaned = [];

  for (const entry of list) {
    if (typeof entry === 'string' && containsForbiddenFactPhrase(entry)) {
      hadViolation = true;
      continue;
    }
    cleaned.push(entry);
  }

  if (isQuarantinedCase && hadViolation && !cleaned.includes(ARCHIVE_KEEPER_FRAUD_FACT)) {
    cleaned.push(ARCHIVE_KEEPER_FRAUD_FACT);
  }

  return cleaned;
}

export function enforceQuarantineState(rawState = null) {
  const hooks = rawState && typeof rawState.prologueHooks === 'object' ? rawState.prologueHooks : {};
  return {
    canonLocked: false,
    sealedDoorUnlocked: false,
    prologueHooks: {
      twoKnocks: hooks.twoKnocks !== undefined ? Boolean(hooks.twoKnocks) : true,
      reverseRain: hooks.reverseRain !== undefined ? Boolean(hooks.reverseRain) : true,
      missingFromRegister: hooks.missingFromRegister !== undefined ? Boolean(hooks.missingFromRegister) : true,
    },
    reservedSlots: {
      causeOfDeath: null,
      trueIdentity: null,
      coreNpcPastTies: null,
    },
  };
}

export function validateQuarantineConfig(config) {
  if (!config || typeof config !== 'object') {
    return { valid: false, reason: 'MISSING_CONFIG' };
  }
  if (config.canonLocked !== false) {
    return { valid: false, reason: 'CANON_LOCK_MUST_BE_FALSE' };
  }
  const slots = config.reservedSlots || {};
  if (
    slots.causeOfDeath !== null ||
    slots.trueIdentity !== null ||
    slots.coreNpcPastTies !== null
  ) {
    return { valid: false, reason: 'RESERVED_SLOTS_MUST_BE_NULL' };
  }
  return { valid: true, reason: 'OK' };
}

export async function loadQuarantineConfig(url = './assets/data/quarantine_config.json') {
  if (typeof fetch !== 'function') {
    return createDefaultQuarantineState();
  }
  try {
    const resp = await fetch(url, { cache: 'no-store' });
    if (!resp.ok) return createDefaultQuarantineState();
    const raw = await resp.json();
    const check = validateQuarantineConfig(raw);
    if (!check.valid) {
      return createDefaultQuarantineState();
    }
    return enforceQuarantineState(raw);
  } catch {
    return createDefaultQuarantineState();
  }
}

export function isTriggerAllowedByQuarantine(triggerDef, quarantineState) {
  if (!triggerDef) return false;
  if (triggerDef.requiresCanonLock && !quarantineState?.canonLocked) {
    return false;
  }
  const slots = triggerDef.setsReservedSlots;
  if (slots && !quarantineState?.canonLocked) {
    if (slots.causeOfDeath || slots.trueIdentity || slots.coreNpcPastTies) {
      return false;
    }
  }
  if (typeof triggerDef.viPreview === 'string' && containsForbiddenFactPhrase(triggerDef.viPreview)) {
    return false;
  }
  return true;
}
