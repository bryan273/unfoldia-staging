// Player portrait roles, localized like the rest of the sample copy.
const ROLES = [
  ["Observer", "观察者", "Người quan sát"],
  ["Keeper", "守护者", "Người canh giữ"],
  ["Messenger", "信使", "Sứ giả"],
  ["Delegate", "使节", "Đại diện"],
];
// The 45-second Dream Life trial. A standalone prelude that teaches inspect, react
// and decide. It borrows approved palace art (assetStory) but none of the palace
// plot, names or clues, so playing it never spoils "The Second Impression".
import { LANGS, getLang } from "./samples.js";

const W0 = "witness0",
  W1 = "witness1";
const S = {
  title: ["A Night Rehearsal", "夜的彩排", "Buổi Diễn Tập Ban Đêm"],
  premise: [
    "A short dream before any story begins. Look closely, listen, and make one choice that someone will remember.",
    "故事开始之前的一场短梦。仔细看，用心听，做一个会被人记住的选择。",
    "Một giấc mơ ngắn trước khi câu chuyện bắt đầu. Hãy nhìn kỹ, lắng nghe, và đưa ra một lựa chọn sẽ được ghi nhớ.",
  ],
  cast: [
    { name: ["The Stranger", "陌生人", "Người lạ"], role: ["Dream guide", "梦中向导", "Người dẫn mộng"] },
    { name: ["The Lamplighter", "点灯人", "Người thắp đèn"], role: ["Keeper of the hour", "守时人", "Người giữ giờ"] },
  ],
  clue: {
    label: ["folded paper crane", "纸鹤", "hạc giấy"],
    text: [
      "Inside the crane, in small careful writing: \"Whoever finds this is expected.\"",
      "纸鹤里写着一行工整的小字：“拾到它的人，早有人在等。”",
      "Bên trong con hạc, nét chữ nhỏ cẩn thận: \"Ai nhặt được thứ này đều đã được chờ đợi.\"",
    ],
  },
  beats: {
    arrival: [
      [
        "You wake on a bench in a courtyard you have never seen. Lanterns hang without strings, and the air smells of rain that has not fallen yet.",
        "你在一处从未见过的庭院长椅上醒来。灯笼无绳自悬，空气里是还没落下的雨的气味。",
        "Bạn tỉnh dậy trên một chiếc ghế dài trong khoảng sân chưa từng thấy. Đèn lồng treo lơ lửng không dây, không khí thoảng mùi cơn mưa chưa kịp rơi.",
      ],
      [
        "Somewhere a bell counts to forty-five and stops. This is a rehearsal, the courtyard seems to say. Nothing here is lost for good.",
        "远处的钟数到四十五便停了。庭院仿佛在说：这只是一场彩排，这里没有什么会真正失去。",
        "Đâu đó tiếng chuông đếm đến bốn mươi lăm rồi dừng. Khoảng sân như muốn nói: đây chỉ là buổi diễn tập, ở đây chẳng có gì mất đi mãi mãi.",
      ],
    ],
    search: [
      [
        "On the stone steps sits a folded paper crane, damp at one wing. Someone left it where only a careful person would look.",
        "石阶上放着一只纸鹤，一侧翅膀有些潮湿。有人把它留在了只有细心人才会看的地方。",
        "Trên bậc đá có một con hạc giấy, một bên cánh hơi ẩm. Ai đó đã để nó ở nơi chỉ người tinh ý mới nhìn thấy.",
      ],
    ],
    witness: [
      [
        "You found the crane and opened it. Good. Most people walk straight past it.",
        "你找到了纸鹤，还拆开了它。很好，大多数人都径直走过去了。",
        "Bạn đã tìm thấy con hạc và mở nó ra. Tốt lắm. Phần lớn mọi người đều bước qua nó.",
        { id: "recognized_clue", if: "clue", speaker: W0, e: "surprised" },
      ],
      [
        "Every story here asks the same thing of you. Will you speak plainly, or will you make a deal?",
        "这里的每个故事都会问你同一件事：你是直言不讳，还是做个交易？",
        "Mọi câu chuyện ở đây đều hỏi bạn cùng một điều. Bạn sẽ nói thẳng, hay sẽ thương lượng?",
        { speaker: W0 },
      ],
    ],
    hearing: [
      [
        "The Lamplighter raises a lantern between you. Whatever you choose, the light will remember it.",
        "点灯人在你们之间举起一盏灯。无论你选什么，这盏灯都会记住。",
        "Người thắp đèn nâng một chiếc đèn lồng giữa hai người. Dù bạn chọn gì, ánh sáng sẽ ghi nhớ.",
      ],
    ],
    testify: [
      [
        "Then say it out loud. People will follow someone who does not whisper.",
        "那就大声说出来。人们愿意跟随不低声细语的人。",
        "Vậy thì hãy nói thật to. Người ta sẽ theo ai không thì thầm.",
        { speaker: W0, e: "determined" },
      ],
    ],
    bargain: [
      [
        "A deal, then. Quiet, careful, and owed back one day.",
        "那就做个交易吧。安静，谨慎，总有一天要还。",
        "Vậy thì một cuộc thương lượng. Lặng lẽ, cẩn trọng, và sẽ có ngày phải trả.",
        { speaker: W0, e: "conflicted" },
      ],
    ],
  },
  choices: {
    testify: ["Speak plainly", "直言不讳", "Nói thẳng"],
    bargain: ["Offer a quiet deal", "悄悄做个交易", "Đề nghị một thỏa thuận kín"],
  },
  outcomes: {
    testify: ["The Lantern Brightens", "灯火更亮", "Ngọn đèn sáng hơn"],
    bargain: ["A Promise Kept Quiet", "无声的约定", "Lời hứa lặng thầm"],
  },
  ui: {
    inspect: ["Inspect", "查看", "Xem xét"],
    move: ["Move on", "继续前行", "Đi tiếp"],
    trust: ["Trust grew because you spoke plainly.", "你直言相告，信任因此增长。", "Niềm tin tăng lên vì bạn nói thẳng."],
    respect: ["Your deal earned quiet respect.", "你的交易赢得了无声的尊重。", "Thỏa thuận của bạn được tôn trọng lặng lẽ."],
    free: ["Practice never uses a free chapter.", "试玩不会消耗免费章节。", "Chơi thử không tốn chương miễn phí."],
    neutral: [
      "Neutral portrait shown. The reaction art is awaiting review.",
      "暂时显示中性立绘，表情图仍在审核中。",
      "Đang hiện chân dung trung tính. Ảnh biểu cảm đang chờ duyệt.",
    ],
  },
};

function build(lang) {
  const L = LANGS.indexOf(lang);
  const pick = (t) => t[L] || t[0];
  const art = "samples.sample_palace.";
  const plate = (i) => art + "scenes.sc" + i + "-wide";
  const cast = S.cast.map((c, i) => ({
    id: "witness" + i,
    name: pick(c.name),
    role: pick(c.role),
    gender: i ? "female" : "male",
    adult: true,
    romanceEligible: false,
    supportedRoutes: ["friendship", "alliance"],
    relationshipDimensions: ["trust", "respect"],
    portrait: art + "npc.witness" + i + ".neutral",
  }));
  const portraitOptions = ["f", "m"].flatMap((group) =>
    [1, 2, 3, 4].map((n) => ({
      id: group + n,
      label:
        (group === "f" ? "F" : "M") +
        n +
        " · " +
        pick(ROLES[n - 1]),
      src: art + "player." + group + n + ".portrait",
      attireNote: "dream robes",
    })),
  );
  function scene(sceneId, sceneType, index, extra = {}) {
    let auto = 0;
    const n = {
      sceneId,
      sceneType,
      title: pick(S.title),
      beats: S.beats[sceneId].map(([en, zh, vi, o = {}]) => {
        const beat = {
          id: o.id || sceneId + "_" + ++auto,
          text: pick([en, zh, vi]),
          speakerId: o.speaker || null,
          expression: o.e || "neutral",
        };
        if (o.if) beat.condition = { type: "hasItem", id: o.if };
        return beat;
      }),
      assetManifest: {
        background: plate(index),
        backgroundTall: art + "scenes.sc" + index + "-tall",
        lighting: ["dawn", "day", "dusk", "night"][index - 1],
        motion: "pan-slow",
        portraits: extra.speaker
          ? [art + "npc." + extra.speaker + "." + (extra.emotion || "neutral")]
          : [],
      },
      ...extra,
    };
    return n;
  }
  const search = scene("search", "exploration", 2, {
    nextSceneId: "witness",
    clue: pick(S.clue.label),
  });
  search.hotspots = [
    {
      id: "inspect",
      label: pick(S.clue.label),
      text: pick(S.clue.text),
      asset: art + "clue",
      once: true,
      effects: { items: ["clue"], knowledge: { [W0]: ["clue"] } },
    },
  ];
  const effects = {
    testify: { [W0]: { trust: 1 }, [W1]: { trust: 2, respect: 1 } },
    bargain: { [W0]: { respect: 1 }, [W1]: { respect: 1 } },
  };
  const scenes = [
    scene("arrival", "narrative", 1, { nextSceneId: "search" }),
    search,
    scene("witness", "dialogue", 3, {
      nextSceneId: "hearing",
      speaker: W0,
      emotion: "guarded",
    }),
    scene("hearing", "major_decision", 4, {
      choices: ["testify", "bargain"].map((id) => ({
        id,
        label: pick(S.choices[id]),
        targetSceneId: id,
        effects: { flags: [id], relationships: structuredClone(effects[id]) },
        outcome: pick(S.outcomes[id]),
      })),
    }),
    ...["testify", "bargain"].map((id) =>
      scene(id, "relationship", 1, {
        speaker: W0,
        emotion: id === "testify" ? "determined" : "conflicted",
        outcome: pick(S.outcomes[id]),
      }),
    ),
  ];
  for (const s of scenes) {
    s.camera = s.speaker ? "medium" : "wide";
    s.presence = s.speaker ? [s.speaker] : [];
    for (const beat of s.beats) {
      beat.delivery = beat.speakerId ? "spoken" : "narration";
      beat.shot = s.camera;
    }
  }
  return {
    id: "trial_prelude",
    assetStory: "sample_palace",
    title: pick(S.title),
    genre: "historical",
    defaultName: "Jun",
    plannedChapters: 1,
    premise: pick(S.premise),
    contentNotes: "",
    cover: art + "cover",
    hero: art + "hero-wide",
    heroTall: art + "hero-tall",
    back: art + "scenes.sc1-wide-soft",
    packageVersion: "1",
    visibility: "public",
    permitsRomance: false,
    isSampleDemo: true,
    status: "published",
    lang,
    flags: ["testify", "bargain"],
    items: ["clue"],
    facts: ["clue"],
    cast,
    portraitOptions,
    ui: Object.fromEntries(Object.entries(S.ui).map(([k, v]) => [k, pick(v)])),
    chapters: [
      {
        chapterId: "ch1",
        title: pick(S.title),
        order: 1,
        summary: pick(S.premise),
        startSceneId: "arrival",
        sceneIds: scenes.map((s) => s.sceneId),
        scenes,
        continuity: { clue: pick(S.clue.label), witnessIds: [W0, W1] },
        completionRule: {
          type: "confirmFinalBeat",
          terminals: scenes.filter((s) => s.outcome).map((s) => s.sceneId),
        },
      },
    ],
  };
}

const cache = new Map();
export function trialFor(lang = getLang()) {
  const key = LANGS.includes(lang) ? lang : "en";
  if (!cache.has(key)) cache.set(key, build(key));
  return structuredClone(cache.get(key));
}
