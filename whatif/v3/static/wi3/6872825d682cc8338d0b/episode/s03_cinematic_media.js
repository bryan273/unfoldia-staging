// Story 03 Cinematic Video & Reduced-Motion Poster Controller (W2-WIN-02).
// Lazy-loads verified VP9 .webm clips and _poster.webp fallbacks with strict
// MC/gender/locale/viewport/route gates and deterministic decoder disposal.

const VIDEO_BASE = "static/assets/story03/video/";

function mediaUrl(file) {
  return new URL(VIDEO_BASE + file, document.baseURI).href;
}

// Phase "ch1_hero" activates ONLY Chapter 1 cup, omen and Phoenix seal shots
// for isolated Batch 3A verification; "full" activates all 57 verified clips.
export let ACTIVE_CINE_PHASE = "full";
export function setCinePhase(phase) {
  ACTIVE_CINE_PHASE = phase;
}

// Ordered rules per nodeId. First rule passing all gates wins.
export const S03_CINE_RULES = Object.freeze({
  // ---------------- CHAPTER 1 HERO PROPS (BATCH 3A + MAC-NEW-01) ----------------
  "ch01.s01.n001": [
    { id: "CH01_SHOT_A_CUP_CALM_DESKTOP", slot: "insert", mode: "loop", viewport: "desktop", aspect: "16:9", phase: "ch1_hero" },
    { id: "CH01_SHOT_A_CUP_CALM_PORTRAIT", slot: "insert", mode: "loop", viewport: "portrait", aspect: "9:16", phase: "ch1_hero" },
  ],
  "ch01.s01.n005": [
    { id: "CH01_SHOT_B_CUP_OMEN_DESKTOP", slot: "insert", mode: "loop", viewport: "desktop", aspect: "16:9", phase: "ch1_hero" },
    { id: "CH01_SHOT_B_CUP_OMEN_LIGHT_A_WARM", slot: "insert", mode: "loop", viewport: "portrait", aspect: "9:16", phase: "ch1_hero" },
  ],
  "ch01.s02.n005": [
    { id: "CH01_SHOT_C_PHOENIX_SEAL_DESKTOP", slot: "insert", mode: "loop", viewport: "desktop", aspect: "16:9", phase: "ch1_hero" },
    { id: "CH01_SHOT_C_PHOENIX_SEAL_LIGHT_A_STUDY", slot: "insert", mode: "loop", viewport: "portrait", aspect: "9:16", phase: "ch1_hero" },
  ],

  // ---------------- FULL CAMPAIGN SHOTS (BATCH 3B: EARLY / MID / LATE / ENDINGS) ----------------
  // Chapter 1 opening & scenes (MAC-FIX-05 textless clean plate + Batch 2 repaired PERF_01 & PERF_13)
  "ch01.s01.n000": [
    { id: "SEQ_OPEN_01_CH01_LAST_NIGHT_PORTRAIT", slot: "bg", mode: "oneshot", lang: "en", viewport: "portrait", aspect: "9:16" },
    { id: "W2S03_P3_OPEN_ACT1_CLEAN_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_OPEN_ACT1_CLEAN_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch01.s01.n004": [
    { id: "PERF_01_MC_F01_EMPRESS_RESTRAINT", slot: "full", mode: "loop", mc: "MC_F01", viewport: "portrait", aspect: "9:16" },
  ],
  "ch01.s02.n000": [
    { id: "ENV_02_SUNLIT_TEA_HALL_CALM", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch01.s02.n004": [
    { id: "PERF_02_MC_F02_TEACUP_SUSPICION", slot: "full", mode: "loop", mc: "MC_F02", viewport: "portrait", aspect: "9:16" },
  ],
  "ch01.s03.n000": [
    { id: "ENV_04_SNOWY_CORRIDOR_LANTERNS", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch01.s03.n005": [
    { id: "PERF_13_NPC_HUO_XIAO_PROMISE_DEPARTURE", slot: "full", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],

  // Early Act I (Ch.2 - Ch.11)
  "ch02.s01.n002": [
    { id: "PERF_11_NPC_DOWAGER_CINING_VERDICT", slot: "full", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch02.s01.n003": [
    { id: "PAIR_02_RIGHT_TO_LEFT_MCF01_AND_DOWAGER", slot: "full", mode: "loop", mc: "MC_F01", viewport: "portrait", aspect: "9:16" },
    { id: "PERF_03_MC_F03_CRANE_CALCULATION", slot: "full", mode: "loop", mc: "MC_F03", viewport: "portrait", aspect: "9:16" },
  ],
  "ch02.s02.n000": [
    { id: "ENV_05_FROZEN_LOTUS_POND_NIGHT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch03.s01.n000": [
    { id: "ENV_03_IMPERIAL_STUDY_CANDLES", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch03.s01.n001": [
    { id: "INS_05_SILVER_JADE_PHOENIX_HAIRPIN", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch03.s01.n006": [
    { id: "PERF_06_MC_M02_SCHOLAR_DISCOVERY", slot: "full", mode: "loop", mc: "MC_M02", viewport: "portrait", aspect: "9:16" },
  ],
  "ch03.s01.n011": [
    { id: "W2S03_P3_PERF_XIAO_JINGXUAN_STUDY_HURT", slot: "full", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch03.s01.n012": [
    { id: "W2S03_P2_SETC_07_PHOENIX_WAX_STAMP_COOLING_RELIEF_DESKTOP", slot: "insert", mode: "oneshot", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETC_07_PHOENIX_WAX_STAMP_COOLING_RELIEF_PORTRAIT", slot: "insert", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],
  "ch03.s02.n000": [
    { id: "ENV_06_ROOFTOP_WATCHTOWER_SNOW", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch03.s02.n003": [
    { id: "PERF_08_MC_M04_SWORDSMAN_SNOW_VIGIL", slot: "full", mode: "loop", mc: "MC_M04", viewport: "portrait", aspect: "9:16" },
  ],
  "ch04.s01.n000": [
    { id: "ENV_07_BURNING_COURTYARD_COUP", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch04.s02.n000": [
    { id: "ENV_07_BURNING_COURTYARD_COUP", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch04.s03.n000": [
    { id: "ENV_02_SUNLIT_TEA_HALL_CALM", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch05.s01.n000": [
    { id: "ENV_02_SUNLIT_TEA_HALL_CALM", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch05.s01.n011": [
    { id: "INS_06_BLACK_IRON_WOLF_TALLY", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch05.s01.n016": [
    { id: "PAIR_01_LEFT_TO_RIGHT_SHEN_AND_MCF02", slot: "full", mode: "loop", mc: "MC_F02", viewport: "portrait", aspect: "9:16" },
  ],
  "ch05.s02.n000": [
    { id: "SEQ_OPEN_02_ACT2_NORTHERN_PASS", slot: "bg", mode: "oneshot", lang: "en", viewport: "portrait", aspect: "9:16" },
    { id: "W2S03_P4_OPEN_ACT2_WEST_POST_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_OPEN_ACT2_WEST_POST_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch06.s01.n000": [
    { id: "ENV_03_IMPERIAL_STUDY_CANDLES", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch06.s01.n002": [
    { id: "PERF_12_NPC_DUKE_ZHENGUO_OATH", slot: "full", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch06.s02.n000": [
    { id: "ENV_08_DRAGON_THRONE_COURT_MAJESTY", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch06.s02.n007": [
    { id: "PERF_05_MC_M01_SOVEREIGN_BURDEN", slot: "full", mode: "loop", mc: "MC_M01", viewport: "portrait", aspect: "9:16" },
  ],
  "ch06.s03.n000": [
    { id: "PAIR_03_DESKTOP_MCM01_AND_XIAOJINGXUAN", slot: "full", mode: "loop", mc: "MC_M01", viewport: "desktop", aspect: "16:9" },
  ],
  "ch07.s01.n000": [
    { id: "W2S03_P2_SETA_01_TATAMI_BAMBOO_SNOW_THRESHOLD_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_01_TATAMI_BAMBOO_SNOW_THRESHOLD_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch07.s03.n000": [
    { id: "W2S03_P2_SETA_01_TATAMI_BAMBOO_SNOW_THRESHOLD_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_01_TATAMI_BAMBOO_SNOW_THRESHOLD_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch07.s05.n000": [
    { id: "ENV_01_BEDCHAMBER_SNOW_THRESHOLD", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch07.s05.n001": [
    { id: "PERF_09_NPC_AQING_ENTRANCE_WARNING", slot: "full", mode: "oneshot_hold", holdAtSec: 3.9, viewport: "portrait", aspect: "9:16" },
  ],
  "ch07.s05.n002": [
    { id: "PAIR_04_URGENT_WHISPER_AQING_AND_MCF04", slot: "full", mode: "loop", mc: "MC_F04", viewport: "portrait", aspect: "9:16" },
  ],
  "ch08.s01.n000": [
    { id: "STORY_03_SECRET_APOTHECARY_SCALE", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch08.s01.n012": [
    { id: "W2S03_P2_SETC_08_SECRET_BAMBOO_SCROLL_WEIGHT_LOCK_DESKTOP", slot: "insert", mode: "oneshot", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETC_08_SECRET_BAMBOO_SCROLL_WEIGHT_LOCK_PORTRAIT", slot: "insert", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],
  "ch08.s02.n000": [
    { id: "STORY_03_SECRET_APOTHECARY_SCALE", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch08.s03.n000": [
    { id: "INS_07_COBALT_POISON_ELIXIR_VIAL", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch08.s05.n001": [
    { id: "PERF_11_NPC_DOWAGER_CINING_VERDICT", slot: "full", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch09.s01.n000": [
    { id: "W2S03_P3_ENV_WHITE_PINE_VALLEY_SNOW_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_WHITE_PINE_VALLEY_SNOW_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch09.s02.n005": [
    { id: "STORY_02_HOTSPOT_FOREST_AMBUSH_ARROW", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch09.s03.n000": [
    { id: "W2S03_P3_ENV_WHITE_PINE_VALLEY_SNOW_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_WHITE_PINE_VALLEY_SNOW_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch10.s01.n001": [
    { id: "W2S03_P4_ENV_SNOW_CAVE_EMBERS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "ENV_09_SNOW_CAVE_CAMPFIRE_REFUGE", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch10.s01.n006": [
    { id: "W2S03_P2_SETC_05_WOLF_CLOAK_CLASP_TIMBER_LAY_DESKTOP", slot: "insert", mode: "oneshot", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETC_05_WOLF_CLOAK_CLASP_TIMBER_LAY_PORTRAIT", slot: "insert", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],
  "ch10.s02.n000": [
    { id: "W2S03_P4_ENV_SNOW_CAVE_EMBERS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "ENV_09_SNOW_CAVE_CAMPFIRE_REFUGE", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch10.s03.n000": [
    { id: "W2S03_P4_ENV_SNOW_CAVE_EMBERS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "ENV_09_SNOW_CAVE_CAMPFIRE_REFUGE", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch10.s03.n004": [
    { id: "W2S03_P4_ENV_SNOW_CAVE_EMBERS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_ENV_SNOW_CAVE_EMBERS_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch10.s03.n005": [
    { id: "W2S03_P4_ENV_SNOW_CAVE_EMBERS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_ENV_SNOW_CAVE_EMBERS_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch10.s04.n000": [
    { id: "W2S03_P4_ENV_SNOW_CAVE_EMBERS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "ENV_09_SNOW_CAVE_CAMPFIRE_REFUGE", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch11.s01.n000": [
    { id: "STORY_05_MERIDIAN_GATE_WINTER_DAWN", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch11.s04.n000": [
    { id: "ENV_04_SNOWY_CORRIDOR_LANTERNS", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],

  // Middle Campaign (Ch.12 - Ch.25)
  "ch12.s01.n000": [
    { id: "STORY_04_IMPERIAL_STONE_DUNGEON", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch12.s01.n014": [
    { id: "W2S03_P4_CLIMAX_SHENXING_BRAZIER_IGNITE_DESKTOP", slot: "insert", mode: "oneshot", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_CLIMAX_SHENXING_BRAZIER_IGNITE_PORTRAIT", slot: "insert", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],
  "ch12.s02.n001": [
    { id: "INS_08_BLOODIED_ASTRAL_JADE_DISC", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch12.s03.n000": [
    { id: "ENV_01_BEDCHAMBER_SNOW_THRESHOLD", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch12.s04.n000": [
    { id: "ENV_06_ROOFTOP_WATCHTOWER_SNOW", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch13.s01.n000": [
    { id: "STORY_04_IMPERIAL_STONE_DUNGEON", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch13.s03.n000": [
    { id: "ENV_04_SNOWY_CORRIDOR_LANTERNS", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch13.s04.n000": [
    { id: "ENV_15_CONSORT_CHAMBER_LIGHT_GUST_TRANSITION", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch13.s04.n002": [
    { id: "W2S03_P2_SETB_04_SHEN_AND_MCM03_DELAYED_COUNTER_PROBE_DESKTOP", slot: "full", mode: "oneshot", mc: "MC_M03", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETB_04_SHEN_AND_MCM03_DELAYED_COUNTER_PROBE_PORTRAIT", slot: "full", mode: "oneshot", mc: "MC_M03", viewport: "portrait", aspect: "9:16" },
  ],
  "ch13.s04.n003": [
    { id: "INS_05_SILVER_JADE_PHOENIX_HAIRPIN", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch13.s04.n004": [
    { id: "PERF_10_NPC_CONSORT_SHEN_MASK_DROP", slot: "full", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch14.s01.n000": [
    { id: "ENV_15_CONSORT_CHAMBER_LIGHT_GUST_TRANSITION", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch14.s01.n002": [
    { id: "PERF_07_MC_M03_FAN_COURTIER_TURN", slot: "full", mode: "loop", mc: "MC_M03", viewport: "portrait", aspect: "9:16" },
  ],
  "ch14.s03.n000": [
    { id: "ENV_05_FROZEN_LOTUS_POND_NIGHT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch14.s04.n000": [
    { id: "ENV_01_BEDCHAMBER_SNOW_THRESHOLD", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch15.s01.n000": [
    { id: "W2S03_P2_SETA_06_DORMANT_ARMILLARY_STAR_OCULUS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_06_DORMANT_ARMILLARY_STAR_OCULUS_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch15.s01.n004": [
    { id: "W2S03_P2_SETB_06_VARAQ01_AND_MCF02_STARGAZER_LISTENING_LOOP_DESKTOP", slot: "full", mode: "loop", mc: "MC_F02", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETB_06_VARAQ01_AND_MCF02_STARGAZER_LISTENING_LOOP_PORTRAIT", slot: "full", mode: "loop", mc: "MC_F02", viewport: "portrait", aspect: "9:16" },
  ],
  "ch15.s03.n000": [
    { id: "W2S03_P2_SETA_06_DORMANT_ARMILLARY_STAR_OCULUS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_06_DORMANT_ARMILLARY_STAR_OCULUS_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch15.s03.n001": [
    { id: "INS_08_BLOODIED_ASTRAL_JADE_DISC", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch16.s04.n000": [
    { id: "ENV_03_IMPERIAL_STUDY_CANDLES", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch17.s02.n000": [
    { id: "ENV_06_ROOFTOP_WATCHTOWER_SNOW", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch17.s02.n005": [
    { id: "W2S03_P4_CLIMAX_PAVILION_GALE_STANDOFF_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_CLIMAX_PAVILION_GALE_STANDOFF_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch18.s01.n000": [
    { id: "W2S03_P2_SETA_02_BANQUET_HALL_CANDLE_SNOW_PORTAL_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_02_BANQUET_HALL_CANDLE_SNOW_PORTAL_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch18.s01.n006": [
    { id: "W2S03_P2_SETB_02_MCF03_AND_EMPEROR_INTERRUPTED_GESTURE_DESKTOP", slot: "full", mode: "oneshot", mc: "MC_F03", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETB_02_MCF03_AND_EMPEROR_INTERRUPTED_GESTURE_PORTRAIT", slot: "full", mode: "oneshot", mc: "MC_F03", viewport: "portrait", aspect: "9:16" },
  ],
  "ch18.s02.n003": [
    { id: "STORY_01_HOTSPOT_TWIN_POISON_CUPS", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch18.s03.n000": [
    { id: "W2S03_P2_SETA_02_BANQUET_HALL_CANDLE_SNOW_PORTAL_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_02_BANQUET_HALL_CANDLE_SNOW_PORTAL_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch18.s03.n002": [
    { id: "CONSEQ_01_BANQUET_TOAST_REFUSED", slot: "full", mode: "oneshot", mc: "MC_F01", viewport: "portrait", aspect: "9:16", requireFlag: "GAME18_A" },
  ],
  "ch18.s04.n007": [
    { id: "INS_07_COBALT_POISON_ELIXIR_VIAL", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch19.s01.n000": [
    { id: "ENV_08_DRAGON_THRONE_COURT_MAJESTY", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch20.s02.n000": [
    { id: "ENV_10_CITY_GATE_BLIZZARD_SIEGE", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch20.s03.n000": [
    { id: "ENV_08_DRAGON_THRONE_COURT_MAJESTY", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch20.s03.n001": [
    { id: "STORY_11_MAP_CAPITAL_NIGHT_SIEGE", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
  ],
  "ch21.s01.n000": [
    { id: "ENV_08_DRAGON_THRONE_COURT_MAJESTY", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch21.s02.n002": [
    { id: "W2S03_P4_CLIMAX_THRONE_COUP_BLAZE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_CLIMAX_THRONE_COUP_BLAZE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch21.s02.n013": [
    { id: "W2S03_P4_CLIMAX_THRONE_COUP_BLAZE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_CLIMAX_THRONE_COUP_BLAZE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch22.s02.n009": [
    { id: "INS_01_PHOENIX_SEAL_CRACKED", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch22.s03.n000": [
    { id: "STORY_05_MERIDIAN_GATE_WINTER_DAWN", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch22.s03.n002": [
    { id: "INS_01_PHOENIX_SEAL_CRACKED", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch23.s01.n000": [
    { id: "ENV_10_CITY_GATE_BLIZZARD_SIEGE", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch23.s01.n003": [
    { id: "INS_02_PHOENIX_SEAL_CLOVEN_CORE", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch23.s01.n005": [
    { id: "INS_02_PHOENIX_SEAL_CLOVEN_CORE", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch23.s02.n000": [
    { id: "W2S03_P2_SETA_06_DORMANT_ARMILLARY_STAR_OCULUS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_06_DORMANT_ARMILLARY_STAR_OCULUS_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch24.s01.n000": [
    { id: "W2S03_P2_SETA_06_DORMANT_ARMILLARY_STAR_OCULUS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_06_DORMANT_ARMILLARY_STAR_OCULUS_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch24.s05.n000": [
    { id: "ENV_04_SNOWY_CORRIDOR_LANTERNS", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch25.s01.n000": [
    { id: "INS_10_IMPERIAL_GOLDEN_EDICT", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch25.s01.n001": [
    { id: "ENV_03_IMPERIAL_STUDY_CANDLES", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch25.s01.n004": [
    { id: "W2S03_P3_PERF_XIAO_JINGXUAN_STUDY_HURT", slot: "full", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch25.s02.n001": [
    { id: "W2S03_P2_SETC_04_BAMBOO_SLIP_COVENANT_CRADLE_SETTLE_DESKTOP", slot: "insert", mode: "oneshot", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETC_04_BAMBOO_SLIP_COVENANT_CRADLE_SETTLE_PORTRAIT", slot: "insert", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],

  // Late Campaign & Climax (Ch.26 - Ch.40)
  "ch26.s05.n000": [
    { id: "ENV_02_SUNLIT_TEA_HALL_CALM", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch27.s03.n000": [
    { id: "W2S03_P3_ENV_WHITE_PINE_VALLEY_SNOW_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_WHITE_PINE_VALLEY_SNOW_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch27.s04.n000": [
    { id: "W2S03_P3_ENV_WHITE_PINE_VALLEY_SNOW_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_WHITE_PINE_VALLEY_SNOW_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch28.s01.n000": [
    { id: "W2S03_P2_SETA_03_WAR_TENT_MAP_LANTERN_DRAFT_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_03_WAR_TENT_MAP_LANTERN_DRAFT_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch28.s01.n002": [
    { id: "W2S03_P2_SETC_01_BRONZE_TIGER_SEAL_STAMP_DESKTOP", slot: "insert", mode: "oneshot", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETC_01_BRONZE_TIGER_SEAL_STAMP_PORTRAIT", slot: "insert", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],
  "ch28.s01.n004": [
    { id: "W2S03_P2_SETB_03_MCM02_AND_HUOXIAO_TACTICAL_HESITATION_DESKTOP", slot: "full", mode: "oneshot", mc: "MC_M02", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETB_03_MCM02_AND_HUOXIAO_TACTICAL_HESITATION_PORTRAIT", slot: "full", mode: "oneshot", mc: "MC_M02", viewport: "portrait", aspect: "9:16" },
    { id: "W2S03_P2_SETC_03_LACQUER_DISPATCH_TUBE_SLIDE_ARREST_DESKTOP", slot: "insert", mode: "oneshot", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETC_03_LACQUER_DISPATCH_TUBE_SLIDE_ARREST_PORTRAIT", slot: "insert", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],
  "ch28.s02.n000": [
    { id: "ENV_11_FRONTIER_ARMY_CAMP_NIGHT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch28.s02.n005": [
    { id: "PERF_04_MC_F04_FRONTIER_RESOLVE", slot: "full", mode: "loop", mc: "MC_F04", viewport: "portrait", aspect: "9:16" },
  ],
  "ch28.s02.n010": [
    { id: "CONSEQ_02_FRONTIER_TRUST_EARNED", slot: "full", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],
  "ch28.s03.n000": [
    { id: "ENV_11_FRONTIER_ARMY_CAMP_NIGHT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch28.s04.n000": [
    { id: "W2S03_P2_SETA_03_WAR_TENT_MAP_LANTERN_DRAFT_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_03_WAR_TENT_MAP_LANTERN_DRAFT_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch29.s01.n000": [
    { id: "STORY_06_GLACIAL_SNOW_LOTUS_PRECIPICE", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch29.s02.n000": [
    { id: "W2S03_P4_CLIMAX_XUELING_LOTUS_PRECIPICE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_CLIMAX_XUELING_LOTUS_PRECIPICE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch29.s02.n001": [
    { id: "INS_09_SNOW_LOTUS_FROST_BLOOM", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch29.s02.n002": [
    { id: "W2S03_P4_CLIMAX_XUELING_LOTUS_PRECIPICE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_CLIMAX_XUELING_LOTUS_PRECIPICE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch29.s02.n004": [
    { id: "W2S03_P4_CLIMAX_XUELING_LOTUS_PRECIPICE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_CLIMAX_XUELING_LOTUS_PRECIPICE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch30.s01.n000": [
    { id: "W2S03_P2_SETA_03_WAR_TENT_MAP_LANTERN_DRAFT_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_03_WAR_TENT_MAP_LANTERN_DRAFT_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch30.s02.n000": [
    { id: "ENV_11_FRONTIER_ARMY_CAMP_NIGHT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch30.s02.n009": [
    { id: "CONSEQ_02_FRONTIER_TRUST_EARNED", slot: "full", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],
  "ch30.s03.n000": [
    { id: "W2S03_P4_ENV_NORTHERN_AURORA_RIDGE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "ENV_12_AURORA_MOUNTAIN_PAVILION", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch30.s03.n004": [
    { id: "W2S03_P4_ENV_NORTHERN_AURORA_RIDGE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_ENV_NORTHERN_AURORA_RIDGE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch31.s02.n000": [
    { id: "W2S03_P3_ENV_NORTHERN_PASS_BARRICADE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_NORTHERN_PASS_BARRICADE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch31.s04.n000": [
    { id: "W2S03_P3_ENV_NORTHERN_PASS_BARRICADE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_NORTHERN_PASS_BARRICADE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch32.s01.n000": [
    { id: "W2S03_P3_ENV_NORTHERN_PASS_BARRICADE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_NORTHERN_PASS_BARRICADE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch32.s03.n000": [
    { id: "W2S03_P4_CLIMAX_ICE_PRISON_BREAK_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "STORY_07_ICE_BOUND_PORTCULLIS_GATE", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch32.s03.n003": [
    { id: "W2S03_P4_CLIMAX_ICE_PRISON_BREAK_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_CLIMAX_ICE_PRISON_BREAK_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch33.s01.n000": [
    { id: "W2S03_P2_SETA_04_BOMBARDED_SQUARE_FALLEN_LANTERN_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_04_BOMBARDED_SQUARE_FALLEN_LANTERN_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch33.s02.n000": [
    { id: "W2S03_P2_SETA_04_BOMBARDED_SQUARE_FALLEN_LANTERN_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_04_BOMBARDED_SQUARE_FALLEN_LANTERN_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch33.s04.n000": [
    { id: "W2S03_P2_SETA_03_WAR_TENT_MAP_LANTERN_DRAFT_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_03_WAR_TENT_MAP_LANTERN_DRAFT_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch34.s01.n000": [
    { id: "W2S03_P2_SETA_05_POST_BATTLE_DAWN_FOOTPRINTS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_05_POST_BATTLE_DAWN_FOOTPRINTS_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch34.s02.n000": [
    { id: "W2S03_P2_SETA_05_POST_BATTLE_DAWN_FOOTPRINTS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_05_POST_BATTLE_DAWN_FOOTPRINTS_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch34.s04.n000": [
    { id: "W2S03_P3_ENV_GREAT_WALL_DUSK_SIEGE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_GREAT_WALL_DUSK_SIEGE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch35.s01.n000": [
    { id: "W2S03_P3_ENV_GREAT_WALL_DUSK_SIEGE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_GREAT_WALL_DUSK_SIEGE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch35.s02.n000": [
    { id: "W2S03_P3_ENV_GREAT_WALL_DUSK_SIEGE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_GREAT_WALL_DUSK_SIEGE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch35.s02.n007": [
    { id: "W2S03_P4_INS_BRONZE_SPY_CYLINDER_SNOW_DESKTOP", slot: "insert", mode: "oneshot", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_INS_BRONZE_SPY_CYLINDER_SNOW_PORTRAIT", slot: "insert", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],
  "ch35.s03.n000": [
    { id: "W2S03_P3_ENV_GREAT_WALL_DUSK_SIEGE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_GREAT_WALL_DUSK_SIEGE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch36.s03.n000": [
    { id: "W2S03_P4_CLIMAX_COLD_PALACE_VERDICT_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_CLIMAX_COLD_PALACE_VERDICT_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch36.s04.n000": [
    { id: "STORY_08_RUINED_COLD_PALACE_MOONLIGHT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch36.s04.n004": [
    { id: "W2S03_P2_SETC_06_CHARRED_PEONY_SILK_STONE_DRIFT_DESKTOP", slot: "insert", mode: "oneshot", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETC_06_CHARRED_PEONY_SILK_STONE_DRIFT_PORTRAIT", slot: "insert", mode: "oneshot", viewport: "portrait", aspect: "9:16" },
  ],
  "ch37.s01.n000": [
    { id: "ENV_13_CHRONOS_HOURGLASS_SANCTUM", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch37.s01.n001": [
    { id: "INS_04_CHRONOS_ARMILLARY_HOURGLASS", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch37.s02.n000": [
    { id: "ENV_13_CHRONOS_HOURGLASS_SANCTUM", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch37.s02.n001": [
    { id: "STORY_12_MAP_CHRONOS_SANCTUM_CUTAWAY", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
  ],
  "ch38.s02.n000": [
    { id: "W2S03_P2_SETA_02_BANQUET_HALL_CANDLE_SNOW_PORTAL_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_02_BANQUET_HALL_CANDLE_SNOW_PORTAL_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch38.s03.n000": [
    { id: "ENV_13_CHRONOS_HOURGLASS_SANCTUM", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch39.s01.n000": [
    { id: "W2S03_P2_SETA_04_BOMBARDED_SQUARE_FALLEN_LANTERN_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_04_BOMBARDED_SQUARE_FALLEN_LANTERN_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch39.s04.n000": [
    { id: "STORY_09_MIDNIGHT_RITUAL_ASTROLABE_BELL", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch40.s01.n000": [
    { id: "STORY_09_MIDNIGHT_RITUAL_ASTROLABE_BELL", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch40.s02.n000": [
    { id: "W2S03_P4_CLIMAX_CHRONOS_CURSE_SHATTER_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "STORY_09_MIDNIGHT_RITUAL_ASTROLABE_BELL", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch40.s02.n001": [
    { id: "INS_03_PHOENIX_SEAL_AWAKENED", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
  "ch40.s02.n004": [
    { id: "W2S03_P4_CLIMAX_CHRONOS_CURSE_SHATTER_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_CLIMAX_CHRONOS_CURSE_SHATTER_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch40.s02.n011": [
    { id: "W2S03_P4_CLIMAX_CHRONOS_CURSE_SHATTER_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P4_CLIMAX_CHRONOS_CURSE_SHATTER_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],

  // Endings & Epilogues (Ch.41 - Ch.45, Endings 1-6: MAC-NEW-06 + Batch 2 Set A/B/C)
  "ch41.s02.n000": [
    { id: "SEQ_OPEN_03_FINALE_SOVEREIGN_DAWN", slot: "bg", mode: "oneshot", lang: "en", viewport: "portrait", aspect: "9:16" },
    { id: "W2S03_P3_ENV_CORULE_DAWN_HALL_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P3_ENV_CORULE_DAWN_HALL_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch41.s02.n002": [
    { id: "W2S03_P2_SETB_07_MCM01_AND_HUOXIAO_CORONATION_BURDEN_DESKTOP", slot: "full", mode: "oneshot", mc: "MC_M01", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETB_07_MCM01_AND_HUOXIAO_CORONATION_BURDEN_PORTRAIT", slot: "full", mode: "oneshot", mc: "MC_M01", viewport: "portrait", aspect: "9:16" },
  ],
  "ch42.s01.n000": [
    { id: "W2S03_P3_ENV_CORULE_DAWN_HALL_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9", requireEnding: 1 },
    { id: "W2S03_P3_ENV_CORULE_DAWN_HALL_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 1 },
  ],
  "ch42.s02.n000": [
    { id: "W2S03_P2_SETA_07_SPRING_GARDEN_EMERALD_BRIDGE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9", requireEnding: 1 },
    { id: "W2S03_P2_SETA_07_SPRING_GARDEN_EMERALD_BRIDGE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 1 },
  ],
  "ch42.s02.n001": [
    { id: "W2S03_P2_SETC_02_CELADON_BLOSSOM_GOBLET_SET_SLOSH_DESKTOP", slot: "insert", mode: "oneshot", viewport: "desktop", aspect: "16:9", requireEnding: 1 },
    { id: "W2S03_P2_SETC_02_CELADON_BLOSSOM_GOBLET_SET_SLOSH_PORTRAIT", slot: "insert", mode: "oneshot", viewport: "portrait", aspect: "9:16", requireEnding: 1 },
  ],
  "ch42.s05.n000": [
    { id: "W2S03_P4_END2_WEST_GATE_SUNLIT_SNOW_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9", requireEnding: 2 },
    { id: "W2S03_P4_END2_WEST_GATE_SUNLIT_SNOW_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 2 },
  ],
  "ch42.s05.n006": [
    { id: "W2S03_P4_END2_WEST_GATE_SUNLIT_SNOW_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9", requireEnding: 2 },
    { id: "W2S03_P4_END2_WEST_GATE_SUNLIT_SNOW_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 2 },
  ],
  "ch42.s06.n000": [
    { id: "W2S03_P3_ENV_NORTHERN_STEPPE_SUNRISE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9", requireEnding: 2 },
    { id: "W2S03_P3_ENV_NORTHERN_STEPPE_SUNRISE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 2 },
  ],
  "ch43.s01.n000": [
    { id: "W2S03_P3_ENV_SOVEREIGN_EMPRESS_HALL_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9", requireEnding: 3 },
    { id: "W2S03_P3_ENV_SOVEREIGN_EMPRESS_HALL_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 3 },
  ],
  "ch43.s02.n000": [
    { id: "W2S03_P3_ENV_SOVEREIGN_EMPRESS_HALL_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9", requireEnding: 3 },
    { id: "W2S03_P3_ENV_SOVEREIGN_EMPRESS_HALL_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 3 },
  ],
  "ch43.s03.n000": [
    { id: "W2S03_P3_ENV_CORULE_DAWN_HALL_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9", requireEnding: 3 },
    { id: "W2S03_P3_ENV_CORULE_DAWN_HALL_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 3 },
  ],
  "ch43.s04.n000": [
    { id: "ENV_07_BURNING_COURTYARD_COUP", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 4 },
  ],
  "ch43.s04.n002": [
    { id: "INS_11_IMPERIAL_DRAGON_DAGGER", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16", requireEnding: 4 },
  ],
  "ch43.s05.n000": [
    { id: "W2S03_P4_END4_ASHEN_THRONE_EMPIRE_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9", requireEnding: 4 },
    { id: "W2S03_P4_END4_ASHEN_THRONE_EMPIRE_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 4 },
  ],
  "ch43.s06.n000": [
    { id: "ENV_10_CITY_GATE_BLIZZARD_SIEGE", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 4 },
  ],
  "ch44.s02.n002": [
    { id: "W2S03_P4_END5_FALLING_SNOW_FAREWELL_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9", requireEnding: 5 },
    { id: "W2S03_P4_END5_FALLING_SNOW_FAREWELL_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 5 },
  ],
  "ch44.s03.n000": [
    { id: "ENV_05_FROZEN_LOTUS_POND_NIGHT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 5 },
  ],
  "ch44.s04.n005": [
    { id: "CH01_SHOT_B_CUP_OMEN_DESKTOP", slot: "insert", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "CH01_SHOT_B_CUP_OMEN_LIGHT_A_WARM", slot: "insert", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch44.s05.n001": [
    { id: "W2S03_P4_END6_REVERSE_SNOW_REWIND_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9", requireEnding: 6 },
    { id: "W2S03_P4_END6_REVERSE_SNOW_REWIND_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16", requireEnding: 6 },
  ],
  "ch44.s06.n000": [
    { id: "CH01_SHOT_A_CUP_CALM_DESKTOP", slot: "insert", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "CH01_SHOT_A_CUP_CALM_PORTRAIT", slot: "insert", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch45.s01.n000": [
    { id: "W2S03_P2_SETA_01_TATAMI_BAMBOO_SNOW_THRESHOLD_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_01_TATAMI_BAMBOO_SNOW_THRESHOLD_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch45.s02.n000": [
    { id: "W2S03_P2_SETA_08_TWILIGHT_TERRACE_ARMILLARY_CLOUDS_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "W2S03_P2_SETA_08_TWILIGHT_TERRACE_ARMILLARY_CLOUDS_PORTRAIT", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch45.s03.n000": [
    { id: "W2S03_P4_EPILOGUE_PEAR_SPRING_VERANDA_DESKTOP", slot: "bg", mode: "loop", viewport: "desktop", aspect: "16:9" },
    { id: "ENV_14_PEAR_BLOSSOM_SPRING_VERANDA", slot: "bg", mode: "loop", viewport: "portrait", aspect: "9:16" },
  ],
  "ch45.s03.n001": [
    { id: "INS_12_SPRING_PEAR_CELADON_TEA", slot: "insert", mode: "loop", viewport: "all", aspect: "9:16" },
  ],
});

export function resolveCineShot({ node, run, lang, width, isW2 }) {
  if (isW2 || !node || !run || run.status !== "active") return null;
  const rules = S03_CINE_RULES[node.nodeId];
  if (!rules) return null;
  const isDesktop = (width || window.innerWidth || 1024) >= 900;
  for (const r of rules) {
    if (ACTIVE_CINE_PHASE === "ch1_hero" && r.phase !== "ch1_hero") continue;
    if (r.mc && run.mcId !== r.mc) continue;
    if (r.lang && lang !== r.lang) continue;
    if (r.viewport === "desktop" && !isDesktop) continue;
    if (r.viewport === "portrait" && isDesktop) continue;
    if (r.requireFlag && !run.flags?.[r.requireFlag]) continue;
    if (r.requireEnding && Number(run.flags?.ENDING) !== r.requireEnding) continue;
    return {
      ...r,
      videoUrl: mediaUrl(r.id + ".webm"),
      posterUrl: mediaUrl(r.id + "_poster.webp"),
      boxedDesktopInsert: isDesktop && r.slot === "insert" && r.aspect === "9:16",
    };
  }
  return null;
}

export function disposeVideoElement(v) {
  if (!v) return;
  v.onloadeddata = v.onplaying = v.onerror = v.ontimeupdate = v.onended = v.onstalled = null;
  try { v.pause(); } catch {}
  v.removeAttribute("src");
  v.removeAttribute("poster");
  try { v.load(); } catch {}
  v.remove();
}

export function attachPalaceMapVideo(container, { reduced }) {
  if (!container || ACTIVE_CINE_PHASE === "ch1_hero") return () => {};
  if (reduced?.()) return () => {};
  const v = document.createElement("video");
  v.className = "s03-palace-video";
  v.muted = true;
  v.defaultMuted = true;
  v.loop = true;
  v.playsInline = true;
  v.preload = "metadata";
  v.dataset.cineId = "STORY_10_MAP_PALACE_COMPLEX_WINTER";
  v.poster = mediaUrl("STORY_10_MAP_PALACE_COMPLEX_WINTER_poster.webp");
  v.src = mediaUrl("STORY_10_MAP_PALACE_COMPLEX_WINTER.webm");
  v.onerror = () => disposeVideoElement(v);
  v.onloadeddata = () => {
    v.dataset.ready = "true";
    v.play().catch(() => {});
  };
  container.append(v);
  return () => disposeVideoElement(v);
}

export function createCinematicStage({ root, stage, bgLayer, place, signal, reduced }) {
  const bgCineHost = document.createElement("div");
  bgCineHost.className = "s03-cine-bg";
  bgLayer.append(bgCineHost);

  const fgCineHost = document.createElement("div");
  fgCineHost.className = "s03-cine-fg";
  stage.insertBefore(fgCineHost, place);

  let activeKey = "";
  let activeVideo = null;
  let activeRule = null;
  let mountTimer = null;
  let generation = 0;

  function clearStage() {
    generation++;
    if (mountTimer) {
      clearTimeout(mountTimer);
      mountTimer = null;
    }
    activeKey = "";
    activeRule = null;
    if (activeVideo) {
      disposeVideoElement(activeVideo);
      activeVideo = null;
    }
    bgCineHost.replaceChildren();
    fgCineHost.replaceChildren();
    delete stage.dataset.cineId;
    delete stage.dataset.cineSlot;
    delete stage.dataset.cineState;
    delete stage.dataset.cineHideActors;
  }

  function isPausedContext() {
    return Boolean(document.hidden || stage.dataset.paused === "true" || root.querySelector("dialog[open]"));
  }

  function syncPlaybackState() {
    if (!activeVideo) return;
    if (isPausedContext()) {
      try { activeVideo.pause(); } catch {}
      stage.dataset.cineState = "paused";
    } else if (activeVideo.dataset.held !== "true" && activeVideo.dataset.ended !== "true") {
      activeVideo.play().then(() => {
        if (activeVideo) stage.dataset.cineState = "playing";
      }).catch(() => {});
    }
  }

  function update({ node, run, lang }) {
    const still = Boolean(reduced?.());
    const shot = resolveCineShot({
      node,
      run,
      lang,
      width: window.innerWidth,
      isW2: root.dataset.w2 === "true",
    });
    if (!shot) {
      if (activeKey) clearStage();
      return null;
    }
    const nextKey = `${node.nodeId}|${shot.id}|${still ? "still" : "motion"}|${shot.boxedDesktopInsert ? "box" : "full"}`;
    if (nextKey === activeKey) {
      syncPlaybackState();
      return shot;
    }

    clearStage();
    const turn = generation;
    activeKey = nextKey;
    activeRule = shot;
    stage.dataset.cineId = shot.id;
    stage.dataset.cineSlot = shot.slot;
    stage.dataset.cineState = still ? "poster-still" : "loading";

    const host = shot.slot === "bg" ? bgCineHost : fgCineHost;
    const wrap = document.createElement("div");
    wrap.className = "s03-cine-frame";
    wrap.dataset.slot = shot.slot;
    wrap.dataset.boxed = String(Boolean(shot.boxedDesktopInsert));

    const poster = document.createElement("img");
    poster.className = "s03-cine-poster";
    poster.alt = "";
    poster.decoding = "async";
    poster.src = shot.posterUrl;
    poster.onload = () => {
      if (turn !== generation) return;
      wrap.dataset.posterReady = "true";
      if (shot.slot !== "bg") stage.dataset.cineHideActors = "true";
    };
    poster.onerror = () => {
      if (turn !== generation) return;
      poster.remove();
      if (still || !activeVideo) clearStage();
    };
    wrap.append(poster);

    if (!still) {
      const v = document.createElement("video");
      v.className = "s03-cine-video";
      v.muted = true;
      v.defaultMuted = true;
      v.playsInline = true;
      v.setAttribute("playsinline", "");
      v.setAttribute("webkit-playsinline", "");
      v.loop = shot.mode === "loop";
      v.preload = "auto";
      v.dataset.cineId = shot.id;
      v.dataset.mode = shot.mode;

      const failToFallback = () => {
        if (turn !== generation) return;
        disposeVideoElement(v);
        if (activeVideo === v) activeVideo = null;
        if (wrap.dataset.posterReady === "true") {
          stage.dataset.cineState = "fallback-poster";
        } else {
          clearStage();
        }
      };

      v.onerror = failToFallback;
      v.onloadeddata = () => {
        if (turn !== generation) return;
        v.dataset.ready = "true";
        wrap.dataset.videoReady = "true";
        if (shot.slot !== "bg") stage.dataset.cineHideActors = "true";
        if (!isPausedContext()) {
          v.play().then(() => {
            if (turn === generation) stage.dataset.cineState = "playing";
          }).catch(failToFallback);
        } else {
          stage.dataset.cineState = "paused";
        }
      };
      if (shot.mode === "oneshot_hold" && Number.isFinite(shot.holdAtSec)) {
        v.ontimeupdate = () => {
          if (turn !== generation || v.dataset.held === "true") return;
          if (v.currentTime >= shot.holdAtSec) {
            v.dataset.held = "true";
            try { v.pause(); } catch {}
            stage.dataset.cineState = "held";
          }
        };
      }
      v.onended = () => {
        if (turn !== generation) return;
        v.dataset.ended = "true";
        stage.dataset.cineState = "ended-hold";
      };

      activeVideo = v;
      wrap.append(v);
      mountTimer = setTimeout(() => {
        mountTimer = null;
        if (turn !== generation) return;
        v.src = shot.videoUrl;
      }, 65);
    }

    host.append(wrap);
    return shot;
  }

  function replay() {
    if (!activeVideo) return false;
    delete activeVideo.dataset.held;
    delete activeVideo.dataset.ended;
    try {
      activeVideo.currentTime = 0;
      if (!isPausedContext()) {
        activeVideo.play().then(() => {
          stage.dataset.cineState = "playing";
        }).catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  const obs = new MutationObserver(() => syncPlaybackState());
  obs.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
  document.addEventListener("visibilitychange", syncPlaybackState, { signal });
  window.addEventListener("resize", () => {
    if (activeRule && root.__s03?.run) {
      update({ node: { nodeId: root.dataset.nodeId }, run: root.__s03.run, lang: root.__s03.lang });
    }
  }, { signal });
  if (typeof matchMedia === "function") {
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => {
      if (activeRule && root.__s03?.run) {
        update({ node: { nodeId: root.dataset.nodeId }, run: root.__s03.run, lang: root.__s03.lang });
      }
    }, { signal });
  }
  signal.addEventListener("abort", () => {
    obs.disconnect();
    clearStage();
  }, { once: true });

  return {
    update,
    replay,
    clear: clearStage,
    syncPause: syncPlaybackState,
    get activeId() { return activeRule?.id || null; },
    get activeSlot() { return activeRule?.slot || null; },
    get videoElement() { return activeVideo; },
  };
}
