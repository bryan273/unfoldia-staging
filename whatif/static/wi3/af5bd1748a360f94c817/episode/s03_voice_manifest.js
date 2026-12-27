// Story 03 Voice Casting Manifest, Pronunciation Guide & Deterministic Coverage Metadata.
// Pure read-only metadata module. Zero runtime paid API calls and zero em-dashes.

export const PRONUNCIATION_BIBLE = Object.freeze({
  xiao_jingxuan: {
    zh: "萧景玄 (Xiāo Jǐngxuán)",
    en: "Shyow Jing-shwen",
    id: "Xiao Jing-xuan (x dibaca sy halus)",
    vi: "Tiêu Cảnh Huyền",
  },
  huo_xiao: {
    zh: "霍骁 (Huò Xiāo)",
    en: "Hwoh Shyow",
    id: "Huo Xiao",
    vi: "Hoắc Kiêu",
  },
  xiao_jingyi: {
    zh: "萧景逸 (Xiāo Jǐngyì)",
    en: "Shyow Jing-yee",
    id: "Xiao Jing-yi",
    vi: "Tiêu Cảnh Dật",
  },
  consort_shen: {
    zh: "沈贵妃 (Shěn Guìfēi)",
    en: "Consort Shen (Shun)",
    id: "Selir Shen",
    vi: "Thẩm Quý phi",
  },
  dowager_cining: {
    zh: "慈宁宫太后 (Cíníng-gōng Tàihòu)",
    en: "Empress Dowager Tsuh-ning",
    id: "Ibu Suri Cining (Ci-ning)",
    vi: "Thái hậu Từ Ninh",
  },
  a_qing: {
    zh: "阿青 (Ā-Qīng)",
    en: "Ah-Ching",
    id: "A-Qing (A-Cing)",
    vi: "A Thanh",
  },
  duke_of_zhenguo: {
    zh: "镇国公 (Zhènguó-gōng)",
    en: "Duke of Juhn-gwoh",
    id: "Adipati Zhenguo",
    vi: "Trấn Quốc Công",
  },
});

export const CASTING_ROLES = Object.freeze({
  narrator: {
    ageTone: "Mature literary narrator (30-40), poised, resonant mezzo/baritone",
    style: "Measured court prose cadence with 280-350ms clause pauses",
    voices: {
      id: "s03_id_narrator_literary_f",
      en: "s03_en_narrator_literary_f",
      vi: "s03_vi_narrator_literary_f",
      zh: "s03_zh_narrator_literary_f",
    },
  },
  mc_f: {
    ageTone: "Young court lead (21-25), clear, composed, emotionally agile",
    style: "Restrained aristocratic poise; inner thoughts intimate and close-mic",
    voices: {
      id: "s03_id_mc_female_lead",
      en: "s03_en_mc_female_lead",
      vi: "s03_vi_mc_female_lead",
      zh: "s03_zh_mc_female_lead",
    },
  },
  mc_m: {
    ageTone: "Young court lead (22-26), calm, incisive tenor-baritone",
    style: "Controlled breath, deliberate emphasis under political pressure",
    voices: {
      id: "s03_id_mc_male_lead",
      en: "s03_en_mc_male_lead",
      vi: "s03_vi_mc_male_lead",
      zh: "s03_zh_mc_male_lead",
    },
  },
  xiao_jingxuan: {
    ageTone: "Young Emperor (24-28), velvet low baritone, icy authority over hidden grief",
    style: "Quiet sovereign command; never shouting; sharp micro-pauses before verdicts",
    voices: {
      id: "s03_id_xiao_jingxuan",
      en: "s03_en_xiao_jingxuan",
      vi: "s03_vi_xiao_jingxuan",
      zh: "s03_zh_xiao_jingxuan",
    },
  },
  huo_xiao: {
    ageTone: "Northern General (25-29), grounded warm baritone, direct and protective",
    style: "Crisp military diction softening on private vows and quiet concern",
    voices: {
      id: "s03_id_huo_xiao",
      en: "s03_en_huo_xiao",
      vi: "s03_vi_huo_xiao",
      zh: "s03_zh_huo_xiao",
    },
  },
  a_qing: {
    ageTone: "Loyal attendant (18-21), bright earnest soprano, breathless when frightened",
    style: "Immediate emotional transparency, rapid urgency in danger, warm relief in safety",
    voices: {
      id: "s03_id_a_qing",
      en: "s03_en_a_qing",
      vi: "s03_vi_a_qing",
      zh: "s03_zh_a_qing",
    },
  },
  consort_shen: {
    ageTone: "Imperial Noble Consort (23-27), silky alto, honeyed poise with lethal edge",
    style: "Velvet court courtesy masking calculated threats; unhurried cadence",
    voices: {
      id: "s03_id_consort_shen",
      en: "s03_en_consort_shen",
      vi: "s03_vi_consort_shen",
      zh: "s03_zh_consort_shen",
    },
  },
  xiao_jingyi: {
    ageTone: "Seventh Prince (23-27), cultured light baritone, affable mask over ambition",
    style: "Scholarly grace in Act I shifting to taut calculation in Act II",
    voices: {
      id: "s03_id_xiao_jingyi",
      en: "s03_en_xiao_jingyi",
      vi: "s03_vi_xiao_jingyi",
      zh: "s03_zh_xiao_jingyi",
    },
  },
  dowager_cining: {
    ageTone: "Empress Dowager (52-60), commanding contralto, ceremonial iron",
    style: "Slow dynastic weight, austere articulation, zero wasted inflection",
    voices: {
      id: "s03_id_dowager_cining",
      en: "s03_en_dowager_cining",
      vi: "s03_vi_dowager_cining",
      zh: "s03_zh_dowager_cining",
    },
  },
  duke_of_zhenguo: {
    ageTone: "Veteran Duke & Father (50-58), weathered resonant bass-baritone",
    style: "Staunch paternal gravity, restrained pride and protective resolve",
    voices: {
      id: "s03_id_duke_of_zhenguo",
      en: "s03_en_duke_of_zhenguo",
      vi: "s03_vi_duke_of_zhenguo",
      zh: "s03_zh_duke_of_zhenguo",
    },
  },
});

export const VOICE_COVERAGE_SUMMARY = Object.freeze({
  voicedStoryNodes: 1924,
  totalRuntimeCueSlots: 9408,
  deduplicatedUniqueLines: 9362,
  playableMp3FilesOnDisk: 30,
  playableCueMappings: 32,
  byLanguage: {
    id: { playableFiles: 15, playableCues: 17, requiredCueSlots: 2349, uniqueLines: 2338, spokenChars: 562966 },
    en: { playableFiles: 5, playableCues: 5, requiredCueSlots: 2349, uniqueLines: 2338, spokenChars: 515863 },
    vi: { playableFiles: 5, playableCues: 5, requiredCueSlots: 2361, uniqueLines: 2349, spokenChars: 461177 },
    zh: { playableFiles: 5, playableCues: 5, requiredCueSlots: 2349, uniqueLines: 2337, spokenChars: 133287 },
  },
});
