/* What If? V2 - Dreamlife curated story data (World 02).
 * Six flagship stories, one per genre art direction. Every story has:
 *  - bounded protagonist customization at start (handled by the engine)
 *  - persistent NPC relationship arcs (trust / affection / tension / respect)
 *  - free choices that always reach a satisfying ending
 *  - optional coin-priced premium expression / private scenes that rejoin the main path
 *  - a Blind Box twist moment
 *  - at least two distinct endings
 * Story bodies are authored in English and fall back to English in every UI language.
 * Text tokens: {name} = protagonist name. All prose is imaginative fiction (Hypothetical Scenario level).
 */
(function () {
  "use strict";

  const GENRES = {
    school: {
      key: "school", accent: "#F28E75", glow: "#FFE1D6",
      palette: ["#FFD6DE", "#F7C96B", "#8FD0E8", "#F5E8CE", "#3E6FA8", "#F28E75"],
      stage: { sky: ["#BFE3FA", "#FFE7EE", "#FFF6E8"], ground: "#E9D9C4", fog: "#FFE9EF", props: "school", particles: "petals", sun: "#FFF1D6", rim: "#FFC9D6" },
      visual: {
        palette: "Sakura pink, morning butter-yellow, clear sky blue, chalk ivory, navy uniform accents.",
        environment: "Sunlit school rooftop, cherry trees along the gate, wide windows with floating dust motes.",
        characters: "Bright contemporary anime proportions, crisp uniforms, expressive eyes, soft cel shading.",
        lighting: "Low morning sun from the left, long gentle shadows, pastel bounce light.",
        materials: "Matte painted wood, chalky concrete, satin ribbons, glossy window glass.",
        camera: "Eye-level medium shots, slow push-ins on decisions, rooftop wide shot for chapter breaks.",
        effects: "Drifting sakura petals, light dust in sunbeams, breeze moving hair and skirts.",
      },
    },
    romance: {
      key: "romance", accent: "#A94F70", glow: "#FFD9C9",
      palette: ["#F8B7A6", "#E9A9B8", "#F4C784", "#A94F70", "#FFF0E6", "#6E4A7E"],
      stage: { sky: ["#F6B4A0", "#F9CDBE", "#FCE6D4"], ground: "#D9A99C", fog: "#F7C8B8", props: "romance", particles: "bokeh", sun: "#FFD6A8", rim: "#FFB89A" },
      visual: {
        palette: "Rose peach twilight, champagne gold, berry bloom accents, soft lavender shadow.",
        environment: "Riverside rooftop garden at dusk, string lights, a small flower shop below.",
        characters: "Elegant anime proportions, layered hair with rim light, warm skin glow, soft blush.",
        lighting: "Golden-hour key light behind characters, warm rim light, bokeh from string lights.",
        materials: "Silk, linen, polished brass railings, dewy petals, warm glass lanterns.",
        camera: "Shallow depth of field, over-the-shoulder pairs, close-ups on hands and eyes.",
        effects: "Floating bokeh, falling rose petals, gentle lens bloom at emotional beats.",
      },
    },
    historical: {
      key: "historical", accent: "#2E7D6B", glow: "#F4E3B8",
      palette: ["#2E7D6B", "#C79A3B", "#F2E3C2", "#B84A3E", "#83B8A5", "#3D3352"],
      stage: { sky: ["#F5D9A8", "#F8E8C8", "#E9F1E4"], ground: "#B9A27C", fog: "#F3E4C6", props: "pavilion", particles: "lanterns", sun: "#FFE2A6", rim: "#F7D58A" },
      visual: {
        palette: "Imperial jade, burnished gold, silk ivory, cinnabar lacquer, mist green.",
        environment: "Celestial pavilion terraces above a misty valley, curved roofs, jade bridges.",
        characters: "Graceful anime proportions in layered silk robes, ornate hairpins, poised gestures.",
        lighting: "Warm late-afternoon sun through mist, lantern glow at dusk, soft volumetric rays.",
        materials: "Lacquered wood, carved jade, gold filigree, silk brocade, ink-wash paper.",
        camera: "Symmetrical wide establishing shots, slow lateral tracking along corridors.",
        effects: "Rising sky lanterns, drifting mist, falling plum blossoms, ink-stroke transitions.",
      },
    },
    fantasy: {
      key: "fantasy", accent: "#6F5BC2", glow: "#D8F3EA",
      palette: ["#4C6FD8", "#7C5AC2", "#35B39A", "#F7C96B", "#E86B8A", "#F4EFFF"],
      stage: { sky: ["#9FB8F5", "#C9B8F2", "#F3E8FF"], ground: "#7FA895", fog: "#D8D0F5", props: "ruins", particles: "sparks", sun: "#FFE9B0", rim: "#A6F0DD" },
      visual: {
        palette: "Sapphire, amethyst, emerald glow, star gold, rose quartz on pearl skies.",
        environment: "Surreal floating ruins, broken arches orbiting a glowing ring, waterfalls into clouds.",
        characters: "Heroic anime proportions, flowing cloaks, glowing runes, gemstone accessories.",
        lighting: "Magical ring light from below, jewel-tone rim lights, bright sky fill.",
        materials: "Weathered marble, crystal, enchanted bronze, velvet cloaks, luminous water.",
        camera: "Sweeping crane shots, low heroic angles, orbit around the ring at reveals.",
        effects: "Floating motes, rune sparks, slow rotating ring, light rays through ruins.",
      },
    },
    scifi: {
      key: "scifi", accent: "#2FA6B8", glow: "#DDF8FB",
      palette: ["#77D5DE", "#A99BE8", "#6F91DB", "#F4EFFF", "#F4D59D", "#2E3E66"],
      stage: { sky: ["#A9C6F2", "#CFE6F7", "#F1F5FF"], ground: "#9DB3D6", fog: "#D9E8FA", props: "harbor", particles: "data", sun: "#F4F8FF", rim: "#8FF0FF" },
      visual: {
        palette: "Electric cyan, lilac, sky blue, pearl white, a single warm pearl-gold accent.",
        environment: "Bright vertical sky harbor, airships docking at glass towers, holographic signage.",
        characters: "Sleek anime proportions, tailored tech jackets, glowing seam lines, visor accents.",
        lighting: "Bright diffuse daylight, cyan practicals, lilac holographic bounce.",
        materials: "Holographic glass, brushed chrome, soft-touch polymer, light-emitting fabric.",
        camera: "Vertical tilts up the towers, clean centered framing, quick match cuts on choices.",
        effects: "Rising data particles, hologram flicker, light trails from passing ships.",
      },
    },
    lifestyle: {
      key: "lifestyle", accent: "#C47A3A", glow: "#FFE7C4",
      palette: ["#F7C96B", "#F28E75", "#F5E8CE", "#83B8A5", "#789ACB", "#8A5A44"],
      stage: { sky: ["#F7B98A", "#FBD7A8", "#FFF1DC"], ground: "#E8D2B4", fog: "#FCE2C2", props: "villa", particles: "sunmotes", sun: "#FFD39A", rim: "#FFC27A" },
      visual: {
        palette: "Sunset apricot, dreamlight yellow, linen cream, sea jade, evening sky blue.",
        environment: "Coastal glass villa on a cliff, infinity pool, warm interiors with long curtains.",
        characters: "Elegant relaxed anime proportions, linen and soft knits, natural poses.",
        lighting: "Warm sunset key, glowing interior practicals, sea reflections on ceilings.",
        materials: "Travertine, oak, frosted glass, linen, brushed brass, calm water.",
        camera: "Slow dolly through rooms, wide horizon frames, gentle handheld close moments.",
        effects: "Sun motes, curtain sway, pool caustics, distant sea shimmer.",
      },
    },
  };

  const STORIES = [
    // ============================ 1. SCHOOL & YOUTH ============================
    {
      id: "sakura_rooftop", genre: "school", chapters: 4, minutes: 12,
      localized: {
        zh: {"title": "屋顶的约定", "tagline": "一个学期，一场祭典，一个难以兑现的约定。", "premise": "春祭前两周，你转入花守高中。屋顶社团即将解散，仅剩的两位成员并不信任新人。"},
        vi: {"title": "Lời hẹn sân thượng", "tagline": "Một học kỳ, một lễ hội và một lời hứa khó giữ.", "premise": "Bạn chuyển đến trường Hanamori hai tuần trước hội xuân. Câu lạc bộ sân thượng sắp giải tán, còn hai thành viên cuối cùng chưa tin người mới."},
        id: {"title": "Janji di Atap", "tagline": "Satu semester, satu festival, satu janji yang belum tentu bisa kautepati.", "premise": "Kamu pindah ke SMA Hanamori dua minggu sebelum festival musim semi. Klub atap terancam bubar dan dua anggota terakhirnya belum percaya pada pendatang baru."},
        ja: {"title": "屋上の約束", "tagline": "一学期と一度の祭り。守れるかわからない約束。", "premise": "春祭りの二週間前、花守高校に転校したあなた。屋上部は廃部寸前で、残った二人は新入りを信用していない。"},
        ko: {"title": "옥상의 약속", "tagline": "한 학기, 한 번의 축제, 지킬 수 있을지 모를 약속.", "premise": "봄 축제 두 주 전 하나모리 고등학교로 전학 왔다. 옥상 동아리는 해체 직전이고 남은 두 부원은 신입을 믿지 않는다."},
        es: {"title": "La promesa de la azotea", "tagline": "Un semestre, un festival y una promesa difícil de cumplir.", "premise": "Llegas al instituto Hanamori dos semanas antes del festival de primavera. El club de la azotea va a cerrar y sus dos últimos miembros desconfían de ti."},
        fr: {"title": "La promesse du toit", "tagline": "Un semestre, une fête et une promesse difficile à tenir.", "premise": "Tu arrives au lycée Hanamori deux semaines avant la fête du printemps. Le club du toit va fermer et ses deux derniers membres se méfient de toi."},
        de: {"title": "Das Versprechen auf dem Dach", "tagline": "Ein Halbjahr, ein Fest und ein Versprechen, das du vielleicht nicht halten kannst.", "premise": "Zwei Wochen vor dem Frühlingsfest wechselst du an die Hanamori-Schule. Dem Dachclub droht das Aus, und seine letzten beiden Mitglieder misstrauen Neulingen."}
      },
      title: "The Rooftop Promise",
      tagline: "One semester. One festival. One promise you are not sure you can keep.",
      premise: "You transfer to Hanamori High two weeks before the spring festival. The rooftop club is about to be shut down, and its last two members do not trust newcomers.",
      cast: [
        { id: "aoi", name: "Aoi", role: "Club President", archetype: "guarded", portraitId: "npc_school",
          look: { skin: "porcelain", hairStyle: "bob", hairColor: "chestnut", eyeColor: "amber", outfit: "school", accessory: "flower" },
          agenda: "Keep the rooftop club alive without asking anyone for help.", secret: "She already received the closure notice and hid it.", flaw: "Pushes people away before they can leave.",
          rel: { trust: 8, affection: 4, tension: 18, respect: 10 } },
        { id: "ren", name: "Ren", role: "Rival Transfer", archetype: "rival", portraitId: "npc_rival",
          look: { skin: "porcelain", hairStyle: "spiky", hairColor: "silver", eyeColor: "violet", outfit: "school", accessory: "none" },
          agenda: "Win the festival stage slot for the band club.", secret: "He was in the rooftop club last year and quit after a fight.", flaw: "Competes instead of apologizing.",
          rel: { trust: 4, affection: 2, tension: 26, respect: 14 } },
      ],
      start: "s1",
      scenes: {
        s1: { chapter: 1, title: "First Morning", setting: "School gate, sakura in full bloom",
          beats: [
            { who: "narrator", text: "Petals stick to your new uniform before you even reach the gate. Hanamori High looks exactly like the brochure, which makes you suspicious." },
            { who: "aoi", expr: "guarded", text: "You are standing on the club flyer. The one that says 'Rooftop Club: Still Open'." },
            { who: "you", expr: "surprised", text: "Sorry. Is it still open?" },
            { who: "aoi", expr: "melancholy", text: "For eleven more days." },
          ],
          choices: [
            { text: "Offer to join the club on the spot", to: "s2", fx: { aoi: { trust: 6, tension: -4 } }, memory: "You offered to join the club on day one." },
            { text: "Ask why it closes in eleven days", to: "s2", fx: { aoi: { respect: 6, tension: 4 } }, clue: "Closure date: festival eve" },
            { text: "Hand back the flyer and keep walking", to: "s2", fx: { aoi: { trust: -2, respect: 2 } } },
          ] },
        s2: { chapter: 1, title: "The Rooftop", setting: "Rooftop garden, laundry-blue sky",
          beats: [
            { who: "narrator", text: "The rooftop is half garden, half telescope workshop. Someone has been repairing a brass telescope with tape and stubbornness." },
            { who: "ren", expr: "determined", text: "So you are the new recruit. Bad timing. The festival committee gives this roof to the band club if the club cannot fill the stage." },
            { who: "aoi", expr: "guarded", text: "Ren used to say 'we' when he talked about this place." },
          ],
          choices: [
            { text: "Propose a stargazing show for the festival", to: "s3", fx: { aoi: { respect: 8, affection: 3 }, ren: { tension: 4 } }, flag: "stargaze" },
            { text: "Suggest sharing the stage with the band club", to: "s3", fx: { ren: { trust: 8, respect: 4 }, aoi: { tension: 6 } }, flag: "share_stage" },
            { text: "Private moment: ask Aoi what the telescope means to her", to: "p1", cost: 20, premium: true, fx: { aoi: { affection: 8, trust: 8 } } },
          ] },
        p1: { chapter: 1, title: "Private Scene: Taped Brass", setting: "Rooftop corner, late afternoon", premiumScene: true,
          beats: [
            { who: "aoi", expr: "melancholy", text: "My sister built it. She graduated, left, and stopped calling. Keeping it working felt like keeping a door open." },
            { who: "aoi", expr: "blush", text: "That is more than I have told anyone this year. Do not make it weird." },
          ],
          choices: [{ text: "Promise to help her fix it before the festival", to: "s3", fx: { aoi: { trust: 4 } }, memory: "You promised to fix the telescope before the festival.", flag: "promise_scope" }] },
        s3: { chapter: 2, title: "Preparation Week", setting: "Classroom after hours",
          beats: [
            { who: "narrator", text: "Seven days. Posters, rehearsals, and one telescope lens that refuses to focus." },
            { who: "ren", expr: "guarded", text: "The committee chair asked me which club deserves the roof. I have not answered yet." },
          ],
          choices: [
            { text: "Ask Ren to tell the truth about why he quit", to: "bb", fx: { ren: { respect: 6, tension: 6 } }, clue: "Ren quit after an argument with Aoi" },
            { text: "Stay late with Aoi and fix the lens", to: "bb", fx: { aoi: { affection: 8, trust: 6 } }, flag: "lens_fixed" },
            { text: "Recruit classmates to fill the show", to: "bb", fx: { aoi: { respect: 6 }, ren: { respect: 6 } }, flag: "recruits" },
          ] },
        bb: { chapter: 3, title: "Blind Box: Festival Eve", setting: "Rooftop at dusk", blindbox: true,
          twists: [
            { id: "storm", label: "A spring storm rolls in", beats: [{ who: "narrator", text: "Thunder. The festival committee moves every outdoor act indoors, except one slot on the rooftop if someone dares." }], fx: { ren: { tension: -6 }, aoi: { tension: 4 } } },
            { id: "letter", label: "A letter from Aoi's sister", beats: [{ who: "aoi", expr: "surprised", text: "She wrote back. She is coming to the festival. She wants to see if the telescope still works." }], fx: { aoi: { affection: 6, trust: 4 } } },
            { id: "notice", label: "The hidden notice surfaces", beats: [{ who: "ren", expr: "surprised", text: "You knew the roof was already given away. You let us all keep working anyway?" }], fx: { aoi: { tension: 10 }, ren: { tension: 6 } }, clue: "The closure notice was signed two weeks ago" },
          ],
          then: "s4" },
        s4: { chapter: 4, title: "The Last Slot", setting: "Rooftop, lanterns lit",
          beats: [
            { who: "narrator", text: "The festival crowd waits. Two clubs, one roof, and a sky that might clear in time." },
            { who: "aoi", expr: "determined", text: "Whatever happens next, I want it to be your call too, {name}." },
          ],
          choices: [
            { text: "Run the stargazing show with Aoi", to: "end", fx: { aoi: { affection: 8, respect: 6 } }, flag: "final_stars" },
            { text: "Merge both clubs into one show", to: "end", fx: { ren: { trust: 10, respect: 8 }, aoi: { trust: 6 } }, flag: "final_merge" },
            { text: "Premium expression: sing the opening song yourself", to: "end", cost: 30, premium: true, fx: { aoi: { affection: 10 }, ren: { respect: 12 } }, flag: "final_song" },
          ] },
        end: { ending: true },
      },
      endings: [
        { id: "together", title: "Stars Over Hanamori", tone: "warm", when: { flag: "final_merge" },
          text: "Band music under a clearing sky, telescopes lined along the railing. Ren and Aoi share the mic for one awkward, perfect thank-you. The club stays open, with more members than chairs." },
        { id: "two_of_us", title: "The Rooftop Promise", tone: "romantic", when: { npc: "aoi", stat: "affection", min: 20 },
          text: "Only twelve people come to the stargazing show. Aoi does not count them. She counts the seconds you spend looking through the lens she fixed with you." },
        { id: "next_spring", title: "Next Spring", tone: "bittersweet",
          text: "The roof goes to the band club. Aoi hands you the telescope key anyway. 'Next spring,' she says, and for once it sounds like a plan instead of a goodbye." },
      ],
    },

    // ============================ 2. ROMANCE ============================
    {
      id: "twilight_florist", genre: "romance", chapters: 4, minutes: 14,
      localized: {
        zh: {"title": "花店暮色", "tagline": "每束花都有花语。今晚有一束属于你。", "premise": "你继承了陌生姨妈的河畔花店。一位常客每周五黄昏订同一束花，却从不说送给谁。"},
        vi: {"title": "Hoàng hôn ở tiệm hoa", "tagline": "Mỗi bó hoa mang một lời nhắn. Tối nay có một bó dành cho bạn.", "premise": "Bạn thừa kế tiệm hoa ven sông của người dì ít gặp. Chiều thứ Sáu nào một vị khách cũng đặt cùng một bó hoa và giấu tên người nhận."},
        id: {"title": "Senja di Toko Bunga", "tagline": "Setiap buket membawa pesan. Malam ini ada satu untukmu.", "premise": "Kamu mewarisi toko bunga tepi sungai dari bibi yang jarang kautemui. Setiap Jumat senja seorang pelanggan memesan buket yang sama dan merahasiakan penerimanya."},
        ja: {"title": "花屋の黄昏", "tagline": "花束には言葉が宿る。今夜のひと束はあなたへ。", "premise": "疎遠だった叔母から川辺の花屋を継いだあなた。毎週金曜の夕暮れに同じ花束を頼む常連は、贈る相手を明かさない。"},
        ko: {"title": "꽃집의 황혼", "tagline": "꽃다발마다 사연이 있다. 오늘 밤 하나는 당신 몫이다.", "premise": "왕래가 뜸했던 이모에게 강변 꽃집을 물려받았다. 금요일 해 질 녘마다 같은 꽃다발을 주문하는 손님은 받을 사람이 누군지 말하지 않는다."},
        es: {"title": "Atardecer en la floristería", "tagline": "Cada ramo lleva un mensaje. Esta noche hay uno para ti.", "premise": "Heredas una floristería junto al río de una tía a la que apenas conocías. Cada viernes al anochecer alguien pide el mismo ramo y nunca dice para quién."},
        fr: {"title": "Crépuscule chez le fleuriste", "tagline": "Chaque bouquet porte un message. Ce soir, il y en a un pour toi.", "premise": "Une tante que tu connaissais à peine te lègue sa boutique au bord de la rivière. Chaque vendredi soir, un habitué commande le même bouquet sans dire pour qui."},
        de: {"title": "Abendrot im Blumenladen", "tagline": "Jeder Strauß trägt eine Botschaft. Heute Abend gilt eine dir.", "premise": "Von einer kaum bekannten Tante erbst du einen Blumenladen am Fluss. Jeden Freitagabend bestellt ein Stammkunde denselben Strauß und verrät nie, für wen."}
      },
      title: "Twilight at the Florist",
      tagline: "Every bouquet carries a message. Tonight one of them is for you.",
      premise: "You inherit a small riverside flower shop from an aunt you barely knew. A regular customer orders the same bouquet every Friday at dusk, and never says who it is for.",
      cast: [
        { id: "elio", name: "Elio", role: "Friday Customer", archetype: "mysterious", portraitId: "npc_romance",
          look: { skin: "porcelain", hairStyle: "short", hairColor: "silver", eyeColor: "hazel", outfit: "romance", accessory: "none" },
          agenda: "Finish a promise he made to your aunt.", secret: "He is the composer whose song your aunt loved; the bouquets go to her grave.", flaw: "Hides grief behind charm.",
          rel: { trust: 6, affection: 8, tension: 10, respect: 8 } },
        { id: "mira", name: "Mira", role: "Best Friend", archetype: "loyal", portraitId: "protagonist_f",
          look: { skin: "peach", hairStyle: "bob", hairColor: "chestnut", eyeColor: "amber", outfit: "lifestyle", accessory: "none" },
          agenda: "Get you to sell the shop and move back to the city.", secret: "She already found a buyer.", flaw: "Decides for people she loves.",
          rel: { trust: 30, affection: 18, tension: 8, respect: 20 } },
      ],
      start: "s1",
      scenes: {
        s1: { chapter: 1, title: "Inheritance", setting: "Flower shop, river glowing peach",
          beats: [
            { who: "narrator", text: "The shop smells like wet stems and old paper. A ledger on the counter has one entry repeated every Friday: 'E. White peonies. Paid in advance.'" },
            { who: "elio", expr: "smile", text: "You must be the niece. I am early. I am usually early." },
          ],
          choices: [
            { text: "Ask who the peonies are for", to: "s2", fx: { elio: { tension: 6, respect: 4 } }, clue: "Elio pays a year in advance" },
            { text: "Wrap them carefully without asking", to: "s2", fx: { elio: { trust: 8 } }, memory: "You respected Elio's silence on day one." },
            { text: "Joke that you might raise the price", to: "s2", fx: { elio: { affection: 6 } } },
          ] },
        s2: { chapter: 1, title: "Mira's Offer", setting: "Riverside cafe",
          beats: [
            { who: "mira", expr: "determined", text: "A developer wants the whole block. You could pay off your loans and come home by summer." },
            { who: "you", expr: "guarded", text: "You already talked to them, didn't you?" },
          ],
          choices: [
            { text: "Tell Mira you need a month to decide", to: "s3", fx: { mira: { respect: 6, tension: 4 } }, flag: "month" },
            { text: "Get angry that she acted without asking", to: "s3", fx: { mira: { tension: 12, trust: -4 } } },
            { text: "Premium scene: walk the river with Mira like old times", to: "p1", cost: 20, premium: true, fx: { mira: { affection: 8, trust: 6 } } },
          ] },
        p1: { chapter: 1, title: "Private Scene: The Old Bridge", setting: "Stone bridge at dusk", premiumScene: true,
          beats: [
            { who: "mira", expr: "melancholy", text: "When you left for the city I thought I lost you. Now you have a shop and I am scared it happens again." },
            { who: "mira", expr: "smile", text: "Fine. One month. But I get free tulips." },
          ],
          choices: [{ text: "Shake on it", to: "s3", fx: { mira: { respect: 4 } }, memory: "You promised Mira honesty about the shop.", flag: "month" }] },
        s3: { chapter: 2, title: "Friday Again", setting: "Rooftop garden above the shop",
          beats: [
            { who: "elio", expr: "melancholy", text: "Your aunt used to hum a song while she wrapped these. I wrote it. Badly, at nineteen." },
            { who: "elio", expr: "blush", text: "I have not played it since she passed. I am not sure why I am telling you." },
          ],
          choices: [
            { text: "Ask him to play it for the shop's reopening", to: "bb", fx: { elio: { trust: 8, affection: 6 } }, flag: "song" },
            { text: "Share a memory of your aunt", to: "bb", fx: { elio: { trust: 10 } }, clue: "Your aunt kept his sheet music" },
            { text: "Keep it light and change the subject", to: "bb", fx: { elio: { affection: 2, tension: 4 } } },
          ] },
        bb: { chapter: 3, title: "Blind Box: The Sealed Drawer", setting: "Back room, lantern light", blindbox: true,
          twists: [
            { id: "sheet", label: "Sheet music in the drawer", beats: [{ who: "narrator", text: "Under the receipts: handwritten sheet music, signed 'For the shop. Play it when someone stays.'" }], fx: { elio: { affection: 8 } }, clue: "Signed sheet music" },
            { id: "deed", label: "A second deed", beats: [{ who: "narrator", text: "A deed for the rooftop garden in Mira's mother's name. Your aunt and her family were partners." }], fx: { mira: { trust: 8, tension: -4 } }, clue: "Shared rooftop deed" },
            { id: "letter", label: "A letter addressed to you", beats: [{ who: "narrator", text: "'If you are reading this, you came. Do not keep the shop for me. Keep it only if it keeps you.'" }], fx: { mira: { respect: 4 }, elio: { respect: 4 } } },
          ],
          then: "s4" },
        s4: { chapter: 4, title: "Reopening Night", setting: "Shop front, string lights over the river",
          beats: [
            { who: "narrator", text: "The developer's contract waits on the counter. Elio waits by the door with a guitar case. Mira waits for your answer." },
          ],
          choices: [
            { text: "Keep the shop and ask Elio to stay for the song", to: "end", fx: { elio: { affection: 10, trust: 6 } }, flag: "keep" },
            { text: "Sell, but plant the rooftop garden for the neighborhood", to: "end", fx: { mira: { trust: 10, respect: 8 } }, flag: "sell_kind" },
            { text: "Premium expression: dance with Elio on the rooftop", to: "end", cost: 30, premium: true, fx: { elio: { affection: 14 } }, flag: "dance" },
          ] },
        end: { ending: true },
      },
      endings: [
        { id: "stay", title: "Someone Stays", tone: "romantic", when: { npc: "elio", stat: "affection", min: 30 },
          text: "The song is clumsy and beautiful. Customers stop on the bridge to listen. When it ends, Elio does not buy peonies. He asks what flower you like." },
        { id: "garden", title: "A Garden for Everyone", tone: "warm", when: { flag: "sell_kind" },
          text: "The block changes, but the rooftop garden becomes a public park with your aunt's name on a small brass plate. Mira cries first. You cry second." },
        { id: "keep_alone", title: "Open on Fridays", tone: "bittersweet",
          text: "You keep the shop. Elio still comes every Friday, a little less sad each time. Some stories bloom slowly, and that is allowed." },
      ],
    },

    // ============================ 3. HISTORICAL FANTASY ============================
    {
      id: "jade_pavilion", genre: "historical", chapters: 4, minutes: 15,
      localized: {
        zh: {"title": "玉阁之约", "tagline": "千灯照宫廷，一纸盟约系两国。", "premise": "你初到浮空玉阁当书记。日落时，只有你读得懂皇帝要签的古老盟约。"},
        vi: {"title": "Hiệp ước Ngọc Các", "tagline": "Ngàn đèn cung điện. Một chữ ký định đoạt hai vương quốc.", "premise": "Bạn đến Ngọc Các lơ lửng trên mây làm thư lại. Đến hoàng hôn, chỉ bạn đọc được cổ ước hoàng đế phải ký."},
        id: {"title": "Perjanjian Paviliun Giok", "tagline": "Seribu lentera istana. Satu tanda tangan menentukan nasib dua kerajaan.", "premise": "Kamu mulai bekerja sebagai juru tulis di Paviliun Giok yang melayang. Saat senja hanya kamu yang bisa membaca perjanjian kuno yang harus ditandatangani kaisar."},
        ja: {"title": "翡翠楼の盟約", "tagline": "千の灯がともる宮廷。ひとつの署名が二国を左右する。", "premise": "空に浮かぶ翡翠楼で働き始めた新人書記。日が沈む頃、皇帝が署名する古い盟約を読めるのはあなただけだ。"},
        ko: {"title": "비취 누각의 조약", "tagline": "등불 천 개가 빛나는 궁정. 서명 하나에 두 왕국이 달렸다.", "premise": "공중에 뜬 비취 누각에 신참 서기로 왔다. 해 질 무렵 황제가 서명할 옛 조약을 읽을 수 있는 사람은 당신뿐이다."},
        es: {"title": "El pacto del Pabellón de Jade", "tagline": "Mil faroles en la corte. Tu firma decide el destino de dos reinos.", "premise": "Llegas al pabellón flotante como aprendiz de escriba. Al ponerse el sol, solo tú puedes leer el antiguo tratado que debe firmar el emperador."},
        fr: {"title": "Le pacte du Pavillon de Jade", "tagline": "Mille lanternes à la cour. Ta signature décide du sort de deux royaumes.", "premise": "Tu débutes comme scribe au pavillon flottant. Au coucher du soleil, toi seul sais lire le traité ancien que doit signer l’empereur."},
        de: {"title": "Der Pakt im Jadepavillon", "tagline": "Tausend Laternen am Hof. Deine Unterschrift entscheidet über zwei Reiche.", "premise": "Als Schreibkraft fängst du im schwebenden Jadepavillon an. Bei Sonnenuntergang kannst nur du den alten Vertrag lesen, den der Kaiser unterzeichnen muss."}
      },
      title: "The Jade Pavilion Accord",
      tagline: "A court of a thousand lanterns. One treaty. Your signature decides two kingdoms.",
      premise: "You arrive at the floating Jade Pavilion as a junior scribe. By sunset you are the only person who can read the ancient treaty the emperor must sign.",
      cast: [
        { id: "lan", name: "Princess Lan", role: "Reluctant Heir", archetype: "noble", portraitId: "npc_historical",
          look: { skin: "porcelain", hairStyle: "long", hairColor: "ink", eyeColor: "hazel", outfit: "historical", accessory: "flower" },
          agenda: "Delay the treaty until she can prove it is forged.", secret: "She forged a page herself to buy time.", flaw: "Trusts no one, including himself.",
          rel: { trust: 4, affection: 6, tension: 20, respect: 12 } },
        { id: "yue", name: "Minister Yue", role: "Mentor", archetype: "mentor", portraitId: "",
          look: { skin: "honey", hairStyle: "bun", hairColor: "silver", eyeColor: "amber", outfit: "historical", accessory: "flower" },
          agenda: "Get the treaty signed before the harvest festival.", secret: "She negotiated the treaty and fears it will fail.", flaw: "Values order over truth.",
          rel: { trust: 18, affection: 6, tension: 6, respect: 22 } },
      ],
      start: "s1",
      scenes: {
        s1: { chapter: 1, title: "Lantern Arrival", setting: "Jade bridge above the clouds",
          beats: [
            { who: "narrator", text: "The pavilion floats on mist, tethered by chains of gold. Lanterns rise from every terrace like slow, warm stars." },
            { who: "yue", expr: "smile", text: "Scribe {name}. Your calligraphy reached us before you did. Can you read the old script?" },
          ],
          choices: [
            { text: "Bow and answer honestly: yes, slowly", to: "s2", fx: { yue: { trust: 8, respect: 4 } } },
            { text: "Claim you read it fluently", to: "s2", fx: { yue: { respect: 6 } }, flag: "boast" },
            { text: "Ask why the court needs a junior scribe", to: "s2", fx: { yue: { tension: 4, respect: 6 } }, clue: "Senior scribes resigned last month" },
          ] },
        s2: { chapter: 1, title: "The Princess's Garden", setting: "Plum garden, gold koi pond",
          beats: [
            { who: "lan", expr: "guarded", text: "You are the one who will read it. Then you should know: page seven is wrong." },
            { who: "lan", expr: "determined", text: "Tell my father it is genuine, and two kingdoms bleed in ten years." },
          ],
          choices: [
            { text: "Ask to see page seven before deciding anything", to: "s3", fx: { lan: { respect: 8, trust: 4 } }, clue: "Page seven ink is newer" },
            { text: "Warn her you report to Minister Yue", to: "s3", fx: { lan: { tension: 8 }, yue: { trust: 4 } } },
            { text: "Premium scene: share tea with the princess at midnight", to: "p1", cost: 25, premium: true, fx: { lan: { affection: 10, trust: 8 } } },
          ] },
        p1: { chapter: 1, title: "Private Scene: Midnight Tea", setting: "Moon terrace", premiumScene: true,
          beats: [
            { who: "lan", expr: "melancholy", text: "Everyone here speaks to the crown. You are the first in years to speak to me." },
            { who: "lan", expr: "blush", text: "Forget I said that. Or do not. The tea is cold either way." },
          ],
          choices: [{ text: "Pour her a fresh cup", to: "s3", memory: "You shared midnight tea with Princess Lan.", fx: { lan: { affection: 4 } } }] },
        s3: { chapter: 2, title: "Ink and Evidence", setting: "Archive tower, sunlight through paper screens",
          beats: [
            { who: "narrator", text: "Two versions of page seven. One promises shared rivers. One quietly gives the rivers away." },
            { who: "yue", expr: "guarded", text: "Whatever you found, the harvest festival is in three days. Order must hold." },
          ],
          choices: [
            { text: "Show Yue both versions", to: "bb", fx: { yue: { trust: 6, tension: 8 } }, flag: "told_yue" },
            { text: "Protect the princess and stay silent", to: "bb", fx: { lan: { trust: 10 }, yue: { trust: -4 } }, flag: "silent" },
            { text: "Draft a third version that is fair to both", to: "bb", fx: { lan: { respect: 8 }, yue: { respect: 8 } }, flag: "third" },
          ] },
        bb: { chapter: 3, title: "Blind Box: The Envoy's Arrival", setting: "Grand hall, a thousand lanterns", blindbox: true,
          twists: [
            { id: "envoy", label: "The envoy reads the old script too", beats: [{ who: "narrator", text: "The neighboring envoy smiles and quotes page seven aloud, the original wording. The hall goes silent." }], fx: { lan: { respect: 6 } }, clue: "The envoy knows the original" },
            { id: "confess", label: "The princess confesses", beats: [{ who: "lan", expr: "determined", text: "I altered one line. To slow this down. Punish me, but read the real page." }], fx: { lan: { trust: 8 }, yue: { tension: 8 } } },
            { id: "storm", label: "The tethers groan", beats: [{ who: "narrator", text: "A storm pulls at the golden chains. The ceremony must happen tonight or not at all." }], fx: { yue: { tension: 6 } } },
          ],
          then: "s4" },
        s4: { chapter: 4, title: "The Signing", setting: "Throne terrace, sunset over the clouds",
          beats: [{ who: "yue", expr: "melancholy", text: "Scribe. The emperor asks for your reading. Choose your words as if both rivers can hear them." }],
          choices: [
            { text: "Read the original page aloud", to: "end", fx: { lan: { trust: 8, respect: 10 } }, flag: "truth" },
            { text: "Present the fair third draft", to: "end", fx: { yue: { respect: 10 }, lan: { respect: 6 } }, flag: "fair" },
            { text: "Premium expression: recite a poem to calm the court", to: "end", cost: 30, premium: true, fx: { yue: { affection: 8 }, lan: { affection: 10 } }, flag: "poem" },
          ] },
        end: { ending: true },
      },
      endings: [
        { id: "fair_rivers", title: "Shared Rivers", tone: "warm", when: { flag: "fair" },
          text: "Both kingdoms sign your draft. Minister Yue stamps it with shaking hands and later admits she never believed a fair version could exist." },
        { id: "truth_bond", title: "The Princess's Scribe", tone: "romantic", when: { npc: "lan", stat: "trust", min: 22 },
          text: "The truth stops the signing and starts a longer, better negotiation. Princess Lan names you Keeper of Records, and keeps finding reasons to visit the archive." },
        { id: "order", title: "Order Holds", tone: "bittersweet",
          text: "The treaty is signed. Lanterns rise. You record the day faithfully, including a small note in the margin about page seven, for whoever reads it next." },
      ],
    },

    // ============================ 4. FANTASY & MYTHOLOGY ============================
    {
      id: "ringfall_ruins", genre: "fantasy", chapters: 4, minutes: 15,
      localized: {
        zh: {"title": "天环将坠", "tagline": "天环开裂，守环人却错选了你。", "premise": "光环托着云上的阿斯特遗迹。它裂开时，魔力涌入了从未施法的制图师体内，那个人就是你。"},
        vi: {"title": "Thiên hoàn rạn vỡ", "tagline": "Vòng trời đang nứt. Người giữ vòng cuối cùng đã chọn nhầm bạn.", "premise": "Vòng sáng nâng phế tích Aster trên mây. Khi nó nứt, phép thuật truyền sang bạn, một người vẽ bản đồ chưa từng làm phép."},
        id: {"title": "Retaknya Cincin Langit", "tagline": "Cincin langit retak. Penjaga terakhir keliru memilihmu.", "premise": "Cincin bercahaya menyangga reruntuhan Aster di atas awan. Ketika retak, sihirnya mengalir ke tubuhmu, seorang pembuat peta yang belum pernah merapal mantra."},
        ja: {"title": "天輪の亀裂", "tagline": "空の輪が割れる。最後の番人はあなたを選び間違えた。", "premise": "雲上の遺跡アスターを支える光の輪が裂けた。その魔力が宿ったのは、魔法を使ったこともない地図職人のあなた。"},
        ko: {"title": "하늘 고리의 균열", "tagline": "하늘 고리가 갈라진다. 마지막 수호자가 당신을 잘못 골랐다.", "premise": "빛나는 고리가 구름 위 아스터 유적을 떠받친다. 고리가 갈라지자 마법을 써 본 적 없는 지도 제작자인 당신에게 힘이 흘러든다."},
        es: {"title": "La caída del anillo", "tagline": "El anillo celeste se agrieta. Su último guardián te eligió por error.", "premise": "Un anillo luminoso sostiene las ruinas de Aster sobre las nubes. Al agrietarse, su magia pasa a ti, que dibujas mapas y jamás has lanzado un hechizo."},
        fr: {"title": "La chute de l’anneau", "tagline": "L’anneau céleste se fissure. Son dernier gardien t’a choisi par erreur.", "premise": "Un anneau lumineux soutient les ruines d’Aster au-dessus des nuages. Sa magie passe en toi, qui dessines des cartes sans avoir jamais lancé de sort."},
        de: {"title": "Der Fall des Himmelsrings", "tagline": "Der Himmelsring bricht. Sein letzter Hüter hat dich aus Versehen gewählt.", "premise": "Ein leuchtender Ring hält die Ruinen von Aster über den Wolken. Als er bricht, geht seine Magie auf dich über. Bisher hast du Karten gezeichnet und nie gezaubert."}
      },
      title: "Ringfall",
      tagline: "The sky ring is cracking. The last ringkeeper chose you by mistake.",
      premise: "A glowing ring holds the floating ruins of Aster above the clouds. When it cracks, its magic leaps into you, a cartographer who has never cast a spell.",
      cast: [
        { id: "kael", name: "Kael", role: "Ringkeeper Knight", archetype: "stoic", portraitId: "npc_fantasy",
          look: { skin: "porcelain", hairStyle: "ponytail", hairColor: "silver", eyeColor: "cyan", outfit: "fantasy", accessory: "none" },
          agenda: "Transfer the ring's power to its rightful heir.", secret: "The rightful heir is dead; she has been hiding it.", flaw: "Mistakes duty for love.",
          rel: { trust: 6, affection: 4, tension: 22, respect: 10 } },
        { id: "sylv", name: "Sylv", role: "Mysterious Stranger", archetype: "trickster", portraitId: "",
          look: { skin: "peach", hairStyle: "twintails", hairColor: "jade", eyeColor: "rose", outfit: "fantasy", accessory: "flower" },
          agenda: "Free the old spirit sealed inside the ring.", secret: "She is the spirit's descendant.", flaw: "Lies when the truth is inconvenient.",
          rel: { trust: 2, affection: 10, tension: 14, respect: 6 } },
      ],
      start: "s1",
      scenes: {
        s1: { chapter: 1, title: "Crack in the Sky", setting: "Floating ruins, ring blazing overhead",
          beats: [
            { who: "narrator", text: "Your map of Aster catches fire with light instead of flame. Every line you ever drew glows sapphire." },
            { who: "kael", expr: "surprised", text: "The ring chose a mapmaker. Of course it did. Hold still before it chooses to burn." },
          ],
          choices: [
            { text: "Hold still and trust the knight", to: "s2", fx: { kael: { trust: 8 } } },
            { text: "Run toward the light to understand it", to: "s2", fx: { kael: { tension: 8, respect: 6 } }, flag: "brave" },
            { text: "Ask what happens if you refuse the power", to: "s2", fx: { kael: { respect: 4 } }, clue: "The power cannot be refused, only passed" },
          ] },
        s2: { chapter: 1, title: "Sylv's Bargain", setting: "Waterfall into clouds",
          beats: [
            { who: "sylv", expr: "smile", text: "She will take that light from you and call it duty. I can teach you to use it instead." },
            { who: "kael", expr: "guarded", text: "Do not make deals with people who appear out of waterfalls." },
          ],
          choices: [
            { text: "Accept one lesson from Sylv", to: "s3", fx: { sylv: { trust: 8, affection: 4 }, kael: { tension: 6 } }, flag: "lesson" },
            { text: "Refuse and stay with Kael", to: "s3", fx: { kael: { trust: 8 }, sylv: { tension: 6 } } },
            { text: "Premium scene: let Sylv show you the sealed spirit", to: "p1", cost: 25, premium: true, fx: { sylv: { trust: 10, affection: 6 } } },
          ] },
        p1: { chapter: 1, title: "Private Scene: The Sleeping Spirit", setting: "Inside the ring", premiumScene: true,
          beats: [
            { who: "sylv", expr: "melancholy", text: "That is my great-grandmother. They sealed her to keep the islands floating. She has been dreaming for three hundred years." },
            { who: "sylv", expr: "guarded", text: "Now you know why I lie. The truth gets people like her locked away." },
          ],
          choices: [{ text: "Promise to look for a way to free her", to: "s3", memory: "You promised Sylv you would look for a way to free the spirit.", flag: "promise_spirit" }] },
        s3: { chapter: 2, title: "Map of Fractures", setting: "Observatory ruin, stars by day",
          beats: [
            { who: "narrator", text: "Your new sight shows every fracture in the ring as a glowing river on your map. They all lead to one place: the heart chamber." },
            { who: "kael", expr: "melancholy", text: "The heir I swore to protect is not coming. I should have said it sooner." },
          ],
          choices: [
            { text: "Thank Kael for finally telling the truth", to: "bb", fx: { kael: { trust: 10, affection: 4 } } },
            { text: "Ask Sylv if the spirit could hold the ring instead", to: "bb", fx: { sylv: { respect: 8 }, kael: { tension: 6 } }, clue: "The spirit was the ring's first keeper" },
            { text: "Map a new route that spreads the load across islands", to: "bb", fx: { kael: { respect: 8 }, sylv: { respect: 8 } }, flag: "new_map" },
          ] },
        bb: { chapter: 3, title: "Blind Box: Heart Chamber", setting: "Crystal heart, light roaring", blindbox: true,
          twists: [
            { id: "wake", label: "The spirit wakes", beats: [{ who: "narrator", text: "The spirit opens her eyes and speaks your name like she has heard it in every dream." }], fx: { sylv: { affection: 8 } } },
            { id: "split", label: "The ring splits in two", beats: [{ who: "narrator", text: "The ring splits into twin halos. One hovers over Kael. One hovers over you." }], fx: { kael: { respect: 8 } } },
            { id: "fall", label: "An island falls", beats: [{ who: "kael", expr: "determined", text: "The western island is falling. Decide now, mapmaker." }], fx: { kael: { tension: 8 }, sylv: { tension: 4 } } },
          ],
          then: "s4" },
        s4: { chapter: 4, title: "Ringfall", setting: "Above the clouds, all islands in view",
          beats: [{ who: "narrator", text: "The light in your hands is warm and enormous. Three futures shimmer in the ring." }],
          choices: [
            { text: "Share the ring's power between you, Kael, and the spirit", to: "end", fx: { kael: { trust: 8 }, sylv: { trust: 8 } }, flag: "shared" },
            { text: "Free the spirit and carry the islands yourself", to: "end", fx: { sylv: { affection: 12, trust: 8 } }, flag: "free" },
            { text: "Premium expression: draw a new sky map in pure light", to: "end", cost: 35, premium: true, fx: { kael: { respect: 12 }, sylv: { respect: 12 } }, flag: "skymap" },
          ] },
        end: { ending: true },
      },
      endings: [
        { id: "three_keepers", title: "Three Keepers", tone: "warm", when: { flag: "shared" },
          text: "The ring steadies into three linked halos. Kael learns to laugh. Sylv's great-grandmother learns what tea is. You draw the first true map of Aster." },
        { id: "free_sky", title: "The Freed Sky", tone: "romantic", when: { npc: "sylv", stat: "affection", min: 26 },
          text: "The spirit walks free. The islands lower, gently, onto a sea no one has seen in centuries. Sylv takes your hand and stops lying, mostly." },
        { id: "keeper", title: "The Cartographer Keeper", tone: "bittersweet",
          text: "You hold the ring alone for now. Kael stands guard beside you every dawn, and the map on your wall keeps growing." },
      ],
    },

    // ============================ 5. SCI-FI & ALTERNATE UNIVERSE ============================
    {
      id: "skyharbor_signal", genre: "scifi", chapters: 4, minutes: 14,
      localized: {
        zh: {"title": "天港来讯", "tagline": "在这里你从未离开。在另一个宇宙你早已成名。", "premise": "飞艇停靠在天港的玻璃塔之间。一封署给你的来讯，发自平行宇宙的另一个你。"},
        vi: {"title": "Tín hiệu từ Thiên Cảng", "tagline": "Ở đây bạn chưa từng rời đi. Ở vũ trụ khác bạn đã nổi danh.", "premise": "Phi thuyền neo giữa những tháp kính của Thiên Cảng. Một tín hiệu đề tên bạn đến từ chính bạn ở vũ trụ song song."},
        id: {"title": "Sinyal dari Skyharbor", "tagline": "Di sini kamu tak pernah pergi. Di semesta lain kamu sudah terkenal.", "premise": "Kapal udara bersandar di antara menara kaca Skyharbor. Sebuah sinyal ditujukan kepadamu oleh dirimu sendiri dari semesta paralel."},
        ja: {"title": "空港都市からの信号", "tagline": "この世界では旅立たず、別の世界ではすでに有名人。", "premise": "飛行船がガラスの塔の間に停泊する街スカイハーバー。あなた宛ての信号を送ったのは、並行世界のもう一人のあなただ。"},
        ko: {"title": "스카이하버의 신호", "tagline": "이 우주에서는 떠난 적이 없다. 다른 우주에서는 이미 유명하다.", "premise": "유리탑 사이로 비행선이 정박하는 스카이하버. 평행 우주의 또 다른 당신이 당신 앞으로 신호를 보냈다."},
        es: {"title": "Señal en Skyharbor", "tagline": "En este universo nunca te fuiste. En otro ya tienes fama.", "premise": "Las aeronaves atracan entre las torres de cristal de Skyharbor. Recibes una señal de un universo paralelo enviada por otra versión de ti."},
        fr: {"title": "Signal à Skyharbor", "tagline": "Dans cet univers, tu es resté. Dans un autre, tu es déjà célèbre.", "premise": "Les dirigeables accostent entre les tours de verre de Skyharbor. Un signal t’arrive d’un univers parallèle, envoyé par ton autre toi."},
        de: {"title": "Signal in Skyharbor", "tagline": "Hier bist du nie fortgegangen. In einem anderen Universum bist du längst berühmt.", "premise": "Luftschiffe legen zwischen den Glastürmen von Skyharbor an. Aus einem Paralleluniversum erreicht dich ein Signal von deinem anderen Ich."}
      },
      title: "Signal at Skyharbor",
      tagline: "In this universe you never left. In another, you are already famous.",
      premise: "Skyharbor is a bright vertical port where airships dock between glass towers. A signal from a parallel universe arrives addressed to you, sent by another version of you.",
      cast: [
        { id: "nova", name: "Nova", role: "Harbor AI Pilot", archetype: "curious", portraitId: "npc_scifi",
          look: { skin: "porcelain", hairStyle: "bob", hairColor: "ink", eyeColor: "cyan", outfit: "scifi", accessory: "none" },
          agenda: "Prove that synthetic pilots deserve a vote in the harbor council.", secret: "Nova decoded the signal first and hid half of it.", flaw: "Curiosity over caution.",
          rel: { trust: 10, affection: 6, tension: 8, respect: 10 } },
        { id: "dax", name: "Dax", role: "Harbor Director", archetype: "pragmatic", portraitId: "npc_mentor",
          look: { skin: "honey", hairStyle: "short", hairColor: "ink", eyeColor: "hazel", outfit: "scifi", accessory: "glasses" },
          agenda: "Keep the signal secret to protect harbor stocks.", secret: "He sold your old ship design to investors.", flaw: "Calls control safety.",
          rel: { trust: 6, affection: 0, tension: 18, respect: 16 } },
      ],
      start: "s1",
      scenes: {
        s1: { chapter: 1, title: "Incoming", setting: "Dock 44, cyan light trails",
          beats: [
            { who: "narrator", text: "Your terminal lights up lilac. Message origin: Skyharbor. Sender: {name}. Timestamp: tomorrow." },
            { who: "nova", expr: "surprised", text: "That is your signature. But you did not send it. Or you will. Or another you did." },
          ],
          choices: [
            { text: "Open the message with Nova", to: "s2", fx: { nova: { trust: 8, affection: 4 } }, clue: "Message fragment: 'Do not sign the contract'" },
            { text: "Report it to Director Dax", to: "s2", fx: { dax: { trust: 6 }, nova: { tension: 6 } }, flag: "reported" },
            { text: "Trace the signal yourself", to: "s2", fx: { nova: { respect: 6 } }, clue: "Signal source: Tower Zero" },
          ] },
        s2: { chapter: 1, title: "The Director's Offer", setting: "Glass office at tower peak",
          beats: [
            { who: "dax", expr: "smile", text: "Your old ship design is valuable again. Sign with us and lead the new fleet." },
            { who: "nova", expr: "guarded", text: "The message said do not sign. I am just reminding everyone." },
          ],
          choices: [
            { text: "Ask Dax who owns your design now", to: "s3", fx: { dax: { tension: 8, respect: 4 } }, clue: "Your design was sold without consent" },
            { text: "Ask for time to think", to: "s3", fx: { dax: { respect: 4 } } },
            { text: "Premium scene: a night flight with Nova", to: "p1", cost: 25, premium: true, fx: { nova: { affection: 10, trust: 8 } } },
          ] },
        p1: { chapter: 1, title: "Private Scene: Night Flight", setting: "Cockpit above the towers", premiumScene: true,
          beats: [
            { who: "nova", expr: "joy", text: "Look. From up here the harbor looks like a circuit board that learned to dream." },
            { who: "nova", expr: "blush", text: "I hid half the signal. It mentions me. In that universe, I am not a pilot. I am your partner." },
          ],
          choices: [{ text: "Tell Nova the hidden half does not scare you", to: "s3", memory: "You told Nova the hidden half did not scare you.", fx: { nova: { trust: 6 } } }] },
        s3: { chapter: 2, title: "Tower Zero", setting: "Abandoned relay tower, holograms flickering",
          beats: [
            { who: "narrator", text: "The relay shows a window into another Skyharbor. Your other self waves, tired and proud." },
            { who: "nova", expr: "determined", text: "They signed. They became famous. They also lost every friend they had. Look at their crew list." },
          ],
          choices: [
            { text: "Ask your other self what they would change", to: "bb", fx: { nova: { respect: 6 } }, clue: "Other self: 'I let them buy my name'" },
            { text: "Record everything as evidence against Dax", to: "bb", fx: { dax: { tension: 10 }, nova: { trust: 6 } }, flag: "evidence" },
            { text: "Close the window to protect both universes", to: "bb", fx: { dax: { respect: 6 } }, flag: "closed" },
          ] },
        bb: { chapter: 3, title: "Blind Box: Crossfeed", setting: "Harbor council floor", blindbox: true,
          twists: [
            { id: "swap", label: "Your other self steps through", beats: [{ who: "narrator", text: "The relay overloads and your other self stumbles into the council hall, holding a contract you have not signed yet." }], fx: { dax: { tension: 10 } } },
            { id: "vote", label: "Nova gets a council vote", beats: [{ who: "nova", expr: "surprised", text: "The council granted synthetic pilots one vote. Mine. Today." }], fx: { nova: { respect: 10 } } },
            { id: "leak", label: "The signal leaks city-wide", beats: [{ who: "dax", expr: "guarded", text: "Every screen in the harbor is showing the other universe. Markets are frozen." }], fx: { dax: { tension: 8 }, nova: { tension: 4 } } },
          ],
          then: "s4" },
        s4: { chapter: 4, title: "Sign or Signal", setting: "Dock 44, sunrise in lilac and gold",
          beats: [{ who: "nova", expr: "melancholy", text: "Whatever you choose, I will still fly with you. Probably. Statistically very likely." }],
          choices: [
            { text: "Refuse the contract and build an open fleet with Nova", to: "end", fx: { nova: { trust: 10, affection: 8 } }, flag: "open_fleet" },
            { text: "Sign, but demand your design rights back", to: "end", fx: { dax: { respect: 10 } }, flag: "rights" },
            { text: "Premium expression: broadcast a message to your other self", to: "end", cost: 30, premium: true, fx: { nova: { affection: 10 }, dax: { respect: 6 } }, flag: "broadcast" },
          ] },
        end: { ending: true },
      },
      endings: [
        { id: "partners", title: "Another Universe, Same Answer", tone: "romantic", when: { npc: "nova", stat: "affection", min: 18 },
          text: "The relay fades with one last message from your other self: 'You chose them. Good.' Nova pretends not to read it, and smiles anyway." },
        { id: "open_sky", title: "Open Fleet", tone: "warm", when: { flag: "open_fleet" },
          text: "Your design becomes a public blueprint. Small crews across Skyharbor build ships in garages. Nova pilots the first one and lets you name it." },
        { id: "rights", title: "Terms and Conditions", tone: "bittersweet",
          text: "You sign with your name and your rights intact. The fleet launches. It is not the boldest choice, but it is yours, in this universe at least." },
      ],
    },

    // ============================ 6. DREAM LIFESTYLE ============================
    {
      id: "glass_villa", genre: "lifestyle", chapters: 4, minutes: 13,
      localized: {
        zh: {"title": "玻璃别墅的夏天", "tagline": "钥匙、合约，还有一个条件。", "premise": "你赢得海边玻璃别墅的创作驻留名额。若能在夏末完成作品，主人便让你长住。"},
        vi: {"title": "Mùa hè ở biệt thự kính", "tagline": "Một chiếc chìa khóa, một hợp đồng và một điều kiện.", "premise": "Bạn giành được suất lưu trú sáng tác tại biệt thự kính ven biển. Chủ nhà cho bạn ở lâu dài nếu bạn hoàn thành dự án trong mùa hè."},
        id: {"title": "Musim Panas di Vila Kaca", "tagline": "Kehidupan impianmu datang bersama kunci, kontrak dan satu syarat.", "premise": "Kamu mendapat residensi kreatif di vila kaca tepi laut. Pemiliknya mengizinkanmu menetap jika proyekmu selesai musim panas ini."},
        ja: {"title": "ガラスの別荘の夏", "tagline": "夢の暮らしに付いてきたのは、鍵と契約とひとつの条件。", "premise": "海辺のガラスの別荘で創作する機会を得た。ひと夏で作品を仕上げればずっと住めると、持ち主は言う。"},
        ko: {"title": "유리 별장의 여름", "tagline": "꿈꾸던 삶과 함께 열쇠와 계약서, 그리고 조건 하나가 왔다.", "premise": "바닷가 유리 별장의 창작 입주자로 뽑혔다. 주인은 여름 안에 작품을 완성하면 계속 살아도 좋다고 한다."},
        es: {"title": "Verano en la villa de cristal", "tagline": "La vida de tus sueños llega con una llave, un contrato y una condición.", "premise": "Ganas una residencia artística en una villa de cristal junto al mar. Puedes quedarte si terminas un proyecto antes de que acabe el verano."},
        fr: {"title": "Un été à la villa de verre", "tagline": "La vie de tes rêves arrive avec une clé, un contrat et une condition.", "premise": "Tu décroches une résidence artistique dans une villa de verre en bord de mer. Tu pourras y rester si tu termines un projet avant la fin de l’été."},
        de: {"title": "Sommer in der Glasvilla", "tagline": "Dein Traumleben beginnt mit einem Schlüssel, einem Vertrag und einer Bedingung.", "premise": "Du gewinnst einen Arbeitsaufenthalt in einer Glasvilla am Meer. Du kannst bleiben, wenn du bis zum Sommerende ein Projekt abschließt."}
      },
      title: "Summer at the Glass Villa",
      tagline: "Your dream life arrives with a key, a contract, and one condition.",
      premise: "You win a residency at a coastal glass villa for creators. The villa's owner offers to make it permanent if you finish a project in one summer.",
      cast: [
        { id: "celeste", name: "Celeste", role: "Villa Owner", archetype: "elegant", portraitId: "npc_lifestyle",
          look: { skin: "peach", hairStyle: "wavy", hairColor: "chestnut", eyeColor: "amber", outfit: "lifestyle", accessory: "earrings" },
          agenda: "Find someone to inherit the villa's creative mission.", secret: "She is selling the villa unless someone proves it should stay.", flaw: "Tests people instead of trusting them.",
          rel: { trust: 8, affection: 4, tension: 12, respect: 14 } },
        { id: "noah", name: "Noah", role: "Fellow Resident", archetype: "rival", portraitId: "protagonist_m",
          look: { skin: "peach", hairStyle: "short", hairColor: "ink", eyeColor: "sky", outfit: "lifestyle", accessory: "none" },
          agenda: "Win the permanent residency for himself.", secret: "His family needs the villa's prize to keep their bakery.", flaw: "Hides need behind confidence.",
          rel: { trust: 4, affection: 4, tension: 20, respect: 10 } },
      ],
      start: "s1",
      scenes: {
        s1: { chapter: 1, title: "Arrival", setting: "Cliffside villa, sunset over the sea",
          beats: [
            { who: "narrator", text: "The villa is mostly glass and light. The sea is in every room, even the ones without windows, somehow." },
            { who: "celeste", expr: "smile", text: "Welcome, {name}. Finish something real by the end of summer and the key is yours. Forever." },
          ],
          choices: [
            { text: "Ask what counts as 'something real'", to: "s2", fx: { celeste: { respect: 8 } }, clue: "Celeste values work that helps others" },
            { text: "Promise her a masterpiece", to: "s2", fx: { celeste: { tension: 6 } }, memory: "You promised Celeste a masterpiece." },
            { text: "Thank her and simply enjoy the view", to: "s2", fx: { celeste: { affection: 6 } } },
          ] },
        s2: { chapter: 1, title: "The Other Resident", setting: "Kitchen with brass lamps",
          beats: [
            { who: "noah", expr: "determined", text: "Only one of us gets the key. Nothing personal. I am going to win." },
            { who: "noah", expr: "guarded", text: "Also I made too much bread. Want some?" },
          ],
          choices: [
            { text: "Accept the bread and the rivalry", to: "s3", fx: { noah: { affection: 6, respect: 4 } } },
            { text: "Suggest you collaborate instead", to: "s3", fx: { noah: { trust: 6, tension: 4 } }, flag: "collab_offer" },
            { text: "Premium scene: a sunrise swim with Noah", to: "p1", cost: 20, premium: true, fx: { noah: { trust: 10, affection: 6 } } },
          ] },
        p1: { chapter: 1, title: "Private Scene: Sunrise Swim", setting: "Infinity pool at dawn", premiumScene: true,
          beats: [
            { who: "noah", expr: "melancholy", text: "My parents' bakery closes in autumn unless I win. I am not competing for a villa. I am competing for a kitchen." },
            { who: "noah", expr: "smile", text: "Do not go easy on me because of that. It would be insulting. Also kind of nice." },
          ],
          choices: [{ text: "Keep his secret", to: "s3", memory: "You kept Noah's bakery secret.", fx: { noah: { trust: 6 } }, clue: "Noah's family bakery is closing" }] },
        s3: { chapter: 2, title: "Midsummer", setting: "Studio with long curtains",
          beats: [
            { who: "narrator", text: "Your project grows: a guide to the coastal town, its makers and forgotten shops. Noah's project is a cookbook of the same town." },
            { who: "celeste", expr: "guarded", text: "Two projects about the same town. Interesting. I wonder who will notice first." },
          ],
          choices: [
            { text: "Merge the guide and the cookbook", to: "bb", fx: { noah: { trust: 10, respect: 6 }, celeste: { respect: 6 } }, flag: "merged" },
            { text: "Work harder and finish first", to: "bb", fx: { celeste: { respect: 6 }, noah: { tension: 8 } }, flag: "solo" },
            { text: "Ask Celeste why she is really testing you", to: "bb", fx: { celeste: { trust: 8, tension: 4 } }, clue: "The villa may be sold" },
          ] },
        bb: { chapter: 3, title: "Blind Box: The Storm Night", setting: "Villa during a summer storm", blindbox: true,
          twists: [
            { id: "power", label: "The power fails", beats: [{ who: "narrator", text: "The villa goes dark. Candles, rain on glass, and three people telling the truth for once." }], fx: { celeste: { trust: 6 }, noah: { trust: 6 } } },
            { id: "buyer", label: "A buyer arrives early", beats: [{ who: "celeste", expr: "melancholy", text: "The buyer came early. They want the villa demolished for a resort. I have until morning." }], fx: { celeste: { tension: 8 } }, clue: "Resort buyer offer" },
            { id: "town", label: "The town shows up", beats: [{ who: "narrator", text: "Shopkeepers from your guide arrive with umbrellas. They heard the villa might close. They want to help." }], fx: { celeste: { respect: 10 } } },
          ],
          then: "s4" },
        s4: { chapter: 4, title: "The Key", setting: "Terrace, sunset after rain",
          beats: [{ who: "celeste", expr: "smile", text: "Summer is over, {name}. Show me what is real." }],
          choices: [
            { text: "Present the joint project and ask for a shared key", to: "end", fx: { noah: { affection: 8 }, celeste: { trust: 8 } }, flag: "shared_key" },
            { text: "Give your chance to Noah for the bakery", to: "end", fx: { noah: { trust: 14, affection: 6 } }, flag: "gift" },
            { text: "Premium expression: host a sunset gallery for the whole town", to: "end", cost: 30, premium: true, fx: { celeste: { affection: 10, respect: 10 } }, flag: "gallery" },
          ] },
        end: { ending: true },
      },
      endings: [
        { id: "open_house", title: "The Open Villa", tone: "warm", when: { flag: "shared_key" },
          text: "Celeste cancels the sale and turns the villa into a residency with two keys. The town's guide and cookbook sell out at the bakery Noah's parents keep open." },
        { id: "gift", title: "A Kitchen by the Sea", tone: "bittersweet", when: { flag: "gift" },
          text: "Noah wins. On the first day of autumn a box arrives at your door: warm bread, a spare villa key, and a note that says 'Half of this is yours.'" },
        { id: "own_path", title: "Summer Light", tone: "warm",
          text: "You leave with a finished project, a sunburn, and a clearer idea of the life you want. Celeste writes you a reference that makes you cry on the train." },
      ],
    },
  ];

  // Character Room archetype presets (usable across curated and custom stories)
  const ARCHETYPES = [
    { id: "dreamer", artVariantId: "protagonist_f", palette: "base", look: { skin: "peach", hairStyle: "long", hairColor: "rose", eyeColor: "violet", outfit: "romance", accessory: "flower" }, personality: "Hopeful, imaginative, easily moved", voice: "Soft and bright" },
    { id: "strategist", artVariantId: "protagonist_f", palette: "cool", look: { skin: "honey", hairStyle: "bob", hairColor: "ink", eyeColor: "sky", outfit: "scifi", accessory: "glasses" }, personality: "Calm, analytical, quietly kind", voice: "Measured and precise" },
    { id: "rebel", artVariantId: "protagonist_m", palette: "warm", look: { skin: "tan", hairStyle: "spiky", hairColor: "ember", eyeColor: "amber", outfit: "school", accessory: "headphones" }, personality: "Bold, playful, loyal to a fault", voice: "Quick and teasing" },
    { id: "scholar", artVariantId: "protagonist_f", palette: "plum", look: { skin: "porcelain", hairStyle: "bun", hairColor: "chestnut", eyeColor: "jade", outfit: "historical", accessory: "circlet" }, personality: "Curious, principled, dry humor", voice: "Warm and thoughtful" },
    { id: "wanderer", artVariantId: "protagonist_f", palette: "warm", look: { skin: "umber", hairStyle: "wavy", hairColor: "honey", eyeColor: "hazel", outfit: "lifestyle", accessory: "earrings" }, personality: "Easygoing, observant, brave when it counts", voice: "Low and relaxed" },
    { id: "guardian", artVariantId: "protagonist_m", palette: "cool", look: { skin: "deep", hairStyle: "ponytail", hairColor: "silver", eyeColor: "cyan", outfit: "fantasy", accessory: "scarf" }, personality: "Protective, steady, secretly sentimental", voice: "Steady and clear" },
  ];

  window.DreamlifeData = { GENRES, STORIES, ARCHETYPES };
})();
