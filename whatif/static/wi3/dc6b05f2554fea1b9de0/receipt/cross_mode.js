// Lane G: Curated Bidirectional Cross-Mode Recommendations (W2 Dreamlife <-> W1 Time Machine).
// Localized in en, vi, zh, id. Strictly filters W2 targets to comicReady stories.

export const DEFAULT_COMIC_READY_W2_IDS = Object.freeze([
  "story03",
  "w2_ct_03",
  "w2_ct_05",
  "w2_ct_02",
  "w2_ct_04",
  "w2_ct_06",
  "w2_w2_020",
  "w2_s06",
  "w2_s05",
  "w2_s01",
  "w2_w2_019",
]);

const SHELF_COPY = {
  en: {
    eyebrowW2ToW1: "CROSS-MODE BRIDGE · TIME MACHINE",
    headlineW2ToW1: "Loved the emotional crossroads in this story? Test a real-life version in Time Machine:",
    eyebrowW1ToW2: "CROSS-MODE BRIDGE · DREAMLIFE STORIES",
    headlineW1ToW2: "Finished weighing the real-world bill? Live a dramatic branching story with the same stakes:",
    ctaW1: "Enter Time Machine",
    ctaW2: "Open Comic Story",
    modeBadgeW1: "TIME MACHINE",
    modeBadgeW2: "INTERACTIVE COMIC",
  },
  vi: {
    eyebrowW2ToW1: "CẦU NỐI LIÊN CHẾ ĐỘ · CỖ MÁY THỜI GIAN",
    headlineW2ToW1: "Thích ngã rẽ cảm xúc trong truyện này? Thử phiên bản đời thực trong Cỗ Máy Thời Gian:",
    eyebrowW1ToW2: "CẦU NỐI LIÊN CHẾ ĐỘ · TRUYỆN DREAMLIFE",
    headlineW1ToW2: "Vừa cân đo cái giá ngoài đời thực? Bước vào một câu chuyện phân nhánh cùng mức cược:",
    ctaW1: "Mở Cỗ Máy Thời Gian",
    ctaW2: "Đọc Truyện Tương Tác",
    modeBadgeW1: "CỖ MÁY THỜI GIAN",
    modeBadgeW2: "TRUYỆN TƯƠNG TÁC",
  },
  id: {
    eyebrowW2ToW1: "JEMBATAN LINTAS MODE · MESIN WAKTU",
    headlineW2ToW1: "Suka persimpangan emosi di cerita ini? Uji versi kehidupan nyatanya di Mesin Waktu:",
    eyebrowW1ToW2: "JEMBATAN LINTAS MODE · CERITA DREAMLIFE",
    headlineW1ToW2: "Selesai menimbang harga di dunia nyata? Jalani cerita bercabang dramatis dengan taruhan serupa:",
    ctaW1: "Masuk Mesin Waktu",
    ctaW2: "Buka Komik Interaktif",
    modeBadgeW1: "MESIN WAKTU",
    modeBadgeW2: "KOMIK INTERAKTIF",
  },
  zh: {
    eyebrowW2ToW1: "跨模式推荐 · 人生时光机",
    headlineW2ToW1: "意犹未尽于故事里的情感岔路口？来时光机体验现实人生版本：",
    eyebrowW1ToW2: "跨模式推荐 · 梦境互动漫剧",
    headlineW1ToW2: "刚算完现实世界的代价？走进同样高 stakes 的分支剧情故事：",
    ctaW1: "进入时光机",
    ctaW2: "开启互动漫剧",
    modeBadgeW1: "时光机决策",
    modeBadgeW2: "互动漫剧",
  },
};

const W1_CATALOG_META = {
  ldr_move: {
    id: "ldr_move",
    cat: "love_relationships",
    title: {
      en: "Quit Your City for Cross-Country Love?",
      vi: "Rời thành phố vì tình yêu xa?",
      id: "Tinggalkan Kotamu demi Cinta Jarak Jauh?",
      zh: "为异地恋离开熟悉城市？",
    },
    reason: {
      en: "Same heart-vs-roots tension, tested with real rent, career runway, and relationship odds.",
      vi: "Cùng giằng xé giữa con tim và gốc rễ, thử nghiệm với chi phí sống và sự nghiệp thật.",
      id: "Ketegangan hati vs akar kehidupan yang sama, diuji lewat biaya hidup dan karier nyata.",
      zh: "同样的爱与归属拉扯，用真实房租、职业路径与关系概率来推演。",
    },
  },
  ex_return: {
    id: "ex_return",
    cat: "love_relationships",
    title: {
      en: "Your Ex Wants One More Season",
      vi: "Người cũ xin thêm một mùa nữa",
      id: "Mantanmu Meminta Satu Musim Lagi",
      zh: "前任想要再来一季",
    },
    reason: {
      en: "Second chances and unresolved longing, weighed against old patterns and emotional cost.",
      vi: "Cơ hội thứ hai và nỗi nhớ chưa dứt, đặt cạnh vết thương cũ và cái giá cảm xúc.",
      id: "Kesempatan kedua dan rindu yang belum usai, ditimbang bersama luka lama.",
      zh: "破镜重圆与未竟思念，在旧习惯与情感代价之间重新下注。",
    },
  },
  love_money: {
    id: "love_money",
    cat: "love_relationships",
    title: {
      en: "Deep Love, Incompatible Money Habits",
      vi: "Yêu sâu đậm nhưng lệch nhịp tiền bạc",
      id: "Cinta Dalam, Kebiasaan Uang Bertolak Belakang",
      zh: "深爱彼此，消费观却截然不同",
    },
    reason: {
      en: "When devotion meets daily bills, see how unspoken financial rules reshape trust.",
      vi: "Khi tình cảm chạm hóa đơn mỗi tháng, xem ranh giới tiền bạc định hình niềm tin ra sao.",
      id: "Saat cinta bertemu tagihan bulanan, lihat bagaimana aturan uang mengubah kepercayaan.",
      zh: "当深情遇上日常账单，看看金钱边界如何改写亲密关系。",
    },
  },
  emotional_gap: {
    id: "emotional_gap",
    cat: "love_relationships",
    title: {
      en: "Steady Partner, Lonely Nights",
      vi: "Người đồng hành vững vàng nhưng những đêm cô đơn",
      id: "Pasangan Stabil, Malam yang Sepi",
      zh: "伴侣可靠，夜晚却孤独",
    },
    reason: {
      en: "Security versus emotional spark: test whether silence can be bridged or quietly widens.",
      vi: "Sự an toàn đối đầu ngọn lửa đồng điệu: thử xem khoảng lặng có thể hàn gắn không.",
      id: "Rasa aman melawan percikan emosi: uji apakah jarak diam bisa dijembatani.",
      zh: "安稳与共鸣的博弈：测试沉默的裂隙是能弥合，还是悄然扩大。",
    },
  },
  brick_cafe: {
    id: "brick_cafe",
    cat: "ethics_dilemmas",
    title: {
      en: "Bet Your Life Savings on One Street Corner?",
      vi: "Đặt cược toàn bộ tiền tiết kiệm vào một góc phố?",
      id: "Pertaruhkan Tabungan Hidup di Satu Sudut Jalan?",
      zh: "把毕生积蓄押在街角小店？",
    },
    reason: {
      en: "Own-craft ambition meets lease math, local pride, and principle under pressure.",
      vi: "Khát vọng làm chủ chạm bài toán mặt bằng, nguyên tắc và áp lực dòng tiền.",
      id: "Ambisi membangun usaha sendiri bertemu hitungan sewa dan prinsip di bawah tekanan.",
      zh: "街角梦想遇上房租账本与坚守原则的现实考验。",
    },
  },
  career: {
    id: "career",
    cat: "career_power",
    title: {
      en: "Take the Offer Abroad or Stay Home?",
      vi: "Nhận lời mời ra nước ngoài hay ở lại?",
      id: "Ambil Tawaran di Luar Negeri atau Tetap di Rumah?",
      zh: "接下海外Offer还是留守家乡？",
    },
    reason: {
      en: "High-upside ambition against the safety net and people you built at home.",
      vi: "Bước nhảy sự nghiệp lớn đối đầu mạng lưới an toàn và gia đình nơi quê nhà.",
      id: "Ambisi karier besar melawan jaring pengaman dan orang-orang tercinta di rumah.",
      zh: "高回报职业跃迁与家乡安全网之间的真实权衡。",
    },
  },
  startup: {
    id: "startup",
    cat: "unexpected_situations",
    title: {
      en: "Quit Your Job or Build in Secret?",
      vi: "Nghỉ việc toàn thời gian hay âm thầm xây dựng?",
      id: "Resign Sekarang atau Bangun Diam-Diam?",
      zh: "裸辞创业还是下班暗中搭建？",
    },
    reason: {
      en: "Twelve months of runway to turn conviction into paying reality before cash hits zero.",
      vi: "Mười hai tháng tiền dự phòng để biến niềm tin thành sản phẩm trước khi cạn vốn.",
      id: "Dua belas bulan tabungan untuk mengubah keyakinan menjadi kenyataan sebelum habis.",
      zh: "用十二个月现金流，把孤注一掷的信念变成真实收入。",
    },
  },
  toxic_boss: {
    id: "toxic_boss",
    cat: "career_power",
    title: {
      en: "Your Boss Wants Control Over Everything",
      vi: "Sếp muốn kiểm soát mọi thứ",
      id: "Atasanmu Ingin Mengontrol Segalanya",
      zh: "上司想要掌控你的一切",
    },
    reason: {
      en: "Power dynamics and personal dignity tested against a golden paycheck.",
      vi: "Quyền lực nơi công sở và lòng tự trọng đặt cạnh mức lương khó bỏ.",
      id: "Dinamika kekuasaan dan harga diri diuji melawan gaji tinggi.",
      zh: "职场权力博弈与尊严边界，面对高薪诱惑如何抉择。",
    },
  },
  gap_reset: {
    id: "gap_reset",
    cat: "identity_life",
    title: {
      en: "One Promotion Away From Total Burnout",
      vi: "Cách chức mới một bước, cách kiệt sức nửa bước",
      id: "Satu Promosi Lagi Menuju Burnout Total",
      zh: "离晋升一步之遥，离彻底耗竭更近",
    },
    reason: {
      en: "High-pressure survival mode: push through the wall or step off before breaking.",
      vi: "Chế độ sinh tồn áp lực cao: cắn răng vượt ngưỡng hay dừng lại trước khi gục ngã.",
      id: "Mode bertahan hidup bertekanan tinggi: paksakan maju atau berhenti sebelum tumbang.",
      zh: "高压求生时刻：硬扛到底还是在崩溃前及时抽身？",
    },
  },
  debt_payoff: {
    id: "debt_payoff",
    cat: "money_survival",
    title: {
      en: "Wipe Out Debt Now or Guard Your Cash?",
      vi: "Xóa nợ ngay hay giữ tiền mặt phòng thân?",
      id: "Lunasi Utang Sekarang atau Jaga Cadangan Kas?",
      zh: "立刻清零债务还是留住现金流？",
    },
    reason: {
      en: "Tight margins and survival math where one unexpected shock changes everything.",
      vi: "Biên độ an toàn mỏng manh, nơi một cú sốc nhỏ có thể đảo ngược tất cả.",
      id: "Margin tipis dan hitungan bertahan hidup saat satu guncangan mengubah segalanya.",
      zh: "紧绷的生存账本，任何意外波动都会改写结局。",
    },
  },
  ai_pivot: {
    id: "ai_pivot",
    cat: "career_power",
    title: {
      en: "Cut Your Pay to Pivot Into AI?",
      vi: "Chấp nhận giảm lương để rẽ sang AI?",
      id: "Potong Gaji demi Beralih ke AI?",
      zh: "降薪转型进入 AI 赛道？",
    },
    reason: {
      en: "Adapt fast under uncertainty or double down on what you already mastered.",
      vi: "Thích nghi nhanh giữa biến động hay bám chắc sở trường hiện tại.",
      id: "Beradaptasi cepat di tengah ketidakpastian atau bertahan di keahlian lama.",
      zh: "在不确定浪潮中果断转型，还是守住既有护城河。",
    },
  },
  inlaw_boundary: {
    id: "inlaw_boundary",
    cat: "marriage_family",
    title: {
      en: "Two Families, One Wedding, Zero Boundaries",
      vi: "Hai gia đình, một đám cưới, không ranh giới",
      id: "Dua Keluarga, Satu Pernikahan, Tanpa Batas",
      zh: "两个家庭、一场婚礼、零边界",
    },
    reason: {
      en: "Court-style family politics in modern life: protect your partner or keep peace with elders.",
      vi: "Gia đấu thời hiện đại: bảo vệ ranh giới vợ chồng hay giữ hòa khí hai bên gia đình.",
      id: "Politik keluarga ala istana di dunia nyata: jaga pasangan atau redam tuntutan keluarga.",
      zh: "现代版家族博弈：守护伴侣边界，还是维持长辈体面？",
    },
  },
  family_support: {
    id: "family_support",
    cat: "marriage_family",
    title: {
      en: "How Much Do You Owe Your Family Each Month?",
      vi: "Bạn nợ gia đình bao nhiêu mỗi tháng?",
      id: "Seberapa Besar Kewajibanmu pada Keluarga Tiap Bulan?",
      zh: "你每月该为原生家庭承担多少？",
    },
    reason: {
      en: "Filial duty versus your own future: draw a line that does not break either side.",
      vi: "Chữ hiếu đối đầu tương lai riêng: kẻ ranh giới sao cho không bên nào đổ vỡ.",
      id: "Bakti keluarga melawan masa depanmu sendiri: tarik batas tanpa memutus ikatan.",
      zh: "亲情责任与个人未来的拉扯，寻找不崩盘的底线。",
    },
  },
  aging_parents: {
    id: "aging_parents",
    cat: "marriage_family",
    title: {
      en: "Your Parents Need You Home. Your Partner Can't Move.",
      vi: "Cha mẹ cần bạn về nhà, người thương không thể đi cùng",
      id: "Orang Tuamu Butuh Kamu Pulang, Pasangan Tak Bisa Pindah",
      zh: "父母需要你回家，伴侣却无法同行",
    },
    reason: {
      en: "Duty to the home that raised you collides head-on with the life you built.",
      vi: "Trách nhiệm với mái nhà xưa va chạm trực diện với cuộc sống bạn đang gây dựng.",
      id: "Tanggung jawab pada rumah asal berbenturan langsung dengan hidup yang kamu bangun.",
      zh: "养育之恩与当下小家正面相撞，每一边都难以割舍。",
    },
  },
  sam_board_coup: {
    id: "sam_board_coup",
    cat: "ethics_dilemmas",
    title: {
      en: "You Have 48 Hours Before the Board Ousts You",
      vi: "Bạn còn 48 giờ trước khi hội đồng phế truất",
      id: "Kamu Punya 48 Jam Sebelum Dewan Mendepakmu",
      zh: "董事会罢免前最后的 48 小时",
    },
    reason: {
      en: "Palace-coup urgency translated to a modern boardroom: alliances, leaks, and survival.",
      vi: "Nhịp điệu chính biến cung đình phiên bản phòng họp hiện đại: liên minh và sinh tồn.",
      id: "Ketegangan kudeta istana versi ruang direksi modern: aliansi, kebocoran, dan bertahan.",
      zh: "现代董事会版的宫廷政变：盟友、底牌与绝地翻盘。",
    },
  },
};

const W2_STORY_META = {
  story03: {
    id: "story03",
    tabNum: 1,
    title: {
      en: "The Empress's Last Night",
      vi: "Đêm Cuối Của Hoàng Hậu",
      id: "Malam Terakhir Sang Permaisuri",
      zh: "皇后的最后一夜",
    },
    reason: {
      en: "30 days to outwit a palace conspiracy where every alliance carries a steep hidden price.",
      vi: "30 ngày phá mưu phản chốn hậu cung, nơi mỗi liên minh đều mang cái giá đắt.",
      id: "30 hari menggagalkan konspirasi istana saat setiap aliansi membawa harga mahal.",
      zh: "重回三十天前破局宫廷阴谋，每一次结盟都暗藏高昂代价。",
    },
  },
  w2_ct_03: {
    id: "w2_ct_03",
    tabNum: 1,
    title: {
      en: "Wedding Night with My Mortal Enemy",
      vi: "Đêm Tân Hôn Với Kẻ Thù",
      id: "Malam Pengantin dengan Musuh",
      zh: "与宿敌的新婚之夜",
    },
    reason: {
      en: "Bound by decree to your five-year rival: trust, family duty, and blades behind silk curtains.",
      vi: "Thánh chỉ buộc cưới kẻ tử địch 5 năm: niềm tin, gia tộc và lưỡi dao sau bức rèm lụa.",
      id: "Terikat titah menikahi musuh 5 tahun: kepercayaan, kewajiban keluarga, dan intrik istana.",
      zh: "圣旨赐婚五年宿敌：信任、家族与暗夜博弈步步惊心。",
    },
  },
  w2_ct_05: {
    id: "w2_ct_05",
    tabNum: 1,
    title: {
      en: "Married to the Ailing Heir",
      vi: "Gả Nhầm Thế Tử Bệnh Nhược",
      id: "Menikah dengan Pewaris yang Rapuh",
      zh: "误嫁病弱世子",
    },
    reason: {
      en: "Reborn to rewrite a household betrayal and protect the one ally who risked everything for you.",
      vi: "Trọng sinh viết lại vận mệnh gia tộc và bảo vệ người duy nhất từng đánh đổi tất cả vì bạn.",
      id: "Terlahir kembali untuk membalik pengkhianatan keluarga dan melindungi sekutu sejati.",
      zh: "重生改写家族背叛，守护曾为你孤注一掷的唯一盟友。",
    },
  },
  w2_ct_02: {
    id: "w2_ct_02",
    tabNum: 2,
    title: {
      en: "Breaking the Vow for the Fallen Master",
      vi: "Phá Giới Cứu Sư Tôn",
      id: "Melanggar Sumpah demi Sang Guru",
      zh: "破戒救师尊",
    },
    reason: {
      en: "Honor strict sect law or shatter your oath to save the person who shaped you.",
      vi: "Giữ nghiêm môn quy hay phá giới cứu người đã dẫn dắt mình.",
      id: "Patuhi hukum sekte yang ketat atau langgar sumpah demi menyelamatkan gurumu.",
      zh: "守住森严戒律，还是破戒救下曾经庇护你的人。",
    },
  },
  w2_ct_04: {
    id: "w2_ct_04",
    tabNum: 2,
    title: {
      en: "Seven Days Before the Purge",
      vi: "Bảy Ngày Trước Khi Ma Tôn Đồ Tông",
      id: "Tujuh Hari Sebelum Pemusnahan",
      zh: "魔尊屠宗前七日",
    },
    reason: {
      en: "A ticking seven-day countdown where every preparation shifts who survives the storm.",
      vi: "Đếm ngược 7 ngày nghẹt thở, nơi từng nước đi quyết định ai sống sót qua cơn bão.",
      id: "Hitung mundur tujuh hari yang menegangkan, setiap langkah menentukan siapa yang selamat.",
      zh: "七日倒计时步步紧逼，每个抉择都在改写幸存者名单。",
    },
  },
  w2_ct_06: {
    id: "w2_ct_06",
    tabNum: 2,
    title: {
      en: "Three Lifetimes of a Borrowed Heart",
      vi: "Ba Kiếp Mượn Tim Yêu Thần",
      id: "Tiga Kehidupan Hati Pinjaman",
      zh: "三生借心妖神",
    },
    reason: {
      en: "Devotion across three lifetimes where every promise demands an unforgettable sacrifice.",
      vi: "Tình sâu ba kiếp, nơi mỗi lời hứa đều đòi hỏi sự đánh đổi khó quên.",
      id: "Pengabdian lintas tiga kehidupan saat setiap janji menuntut pengorbanan besar.",
      zh: "跨越三生的深情誓约，每一次承诺都伴随着刻骨代价。",
    },
  },
  w2_w2_020: {
    id: "w2_w2_020",
    tabNum: 1,
    title: {
      en: "Ten Years Waiting for the General",
      vi: "Mười Năm Chờ Tướng Quân Khải Hoàn",
      id: "Sepuluh Tahun Menanti Sang Jenderal",
      zh: "苦等将军凯旋十年",
    },
    reason: {
      en: "A decade of distance, loyalty, and unspoken longing tested the moment he returns.",
      vi: "Mười năm cách trở, thủy chung và nỗi nhớ bị thử thách ngay ngày chàng khải hoàn.",
      id: "Satu dekade jarak, kesetiaan, dan rindu yang diuji tepat saat ia kembali.",
      zh: "十年异地守望与隐忍深情，在凯旋那一刻迎来真正考验。",
    },
  },
  w2_s01: {
    id: "w2_s01",
    tabNum: 4,
    title: {
      en: "The Person I Wasn't Supposed to Love",
      vi: "Người Tôi Không Nên Yêu",
      id: "Orang yang Tak Seharusnya Kucintai",
      zh: "我不该爱上的人",
    },
    reason: {
      en: "Forbidden emotional gravity where every honest step risks what everyone expects of you.",
      vi: "Lực hút cảm xúc không nên có, nơi mỗi bước chân thật đều đánh cược kỳ vọng xung quanh.",
      id: "Daya tarik emosi terlarang saat setiap langkah jujur mempertaruhkan segalanya.",
      zh: "不该靠近的情感引力，每迈出一步都在挑战所有人的期待。",
    },
  },
  w2_s06: {
    id: "w2_s06",
    tabNum: 4,
    title: {
      en: "Before the Summer Ends",
      vi: "Trước Khi Mùa Hạ Khép Lại",
      id: "Sebelum Musim Panas Berakhir",
      zh: "在夏天结束之前",
    },
    reason: {
      en: "A final season to choose between the safe road and the bold leap you might regret missing.",
      vi: "Một mùa hạ cuối để chọn giữa lối đi an toàn và bước nhảy liều lĩnh sợ bỏ lỡ cả đời.",
      id: "Satu musim terakhir untuk memilih jalan aman atau lompatan berani sebelum terlambat.",
      zh: "在告别季做出抉择：稳妥前行，还是抓住可能错过一生的冒险。",
    },
  },
  w2_s05: {
    id: "w2_s05",
    tabNum: 6,
    title: {
      en: "Room 404: The People Who Never Left",
      vi: "Phòng 404: Những Người Chưa Từng Rời Đi",
      id: "Kamar 404: Mereka yang Tak Pernah Pergi",
      zh: "404室：从未离开的人",
    },
    reason: {
      en: "High-tension survival mystery where calm judgment under pressure decides your escape.",
      vi: "Bí ẩn sinh tồn căng thẳng, nơi sự tỉnh táo giữa áp lực quyết định lối thoát.",
      id: "Misteri bertahan hidup penuh tekanan saat ketenangan menentukan jalan keluar.",
      zh: "高压求生悬疑，危机下的冷静判断决定你能否脱身。",
    },
  },
  w2_w2_019: {
    id: "w2_w2_019",
    tabNum: 1,
    title: {
      en: "The Imperial Physician & The Poisoned Prince",
      vi: "Y Nữ Ngự Tiền & Độc Hoàng Tử",
      id: "Tabib Istana & Pangeran Beracun",
      zh: "御前女医与毒皇子",
    },
    reason: {
      en: "Duty, secret cures, and moral risk inside a court where mercy can be fatal.",
      vi: "Y đức, phương thuốc mật và rủi ro sinh tử giữa triều đình nơi lòng trắc ẩn rất đắt giá.",
      id: "Tugas, penawar rahasia, dan risiko moral di istana tempat belas kasihan bisa mematikan.",
      zh: "医者仁心与宫廷暗流交锋，每一次施救都押上生死筹码。",
    },
  },
};

function normLang(lang) {
  const s = String(lang || "en").toLowerCase().slice(0, 2);
  return SHELF_COPY[s] ? s : "en";
}

function pickLocalized(map, lang) {
  if (!map) return "";
  return map[lang] || map.en || map.vi || "";
}

function resolveW2ToW1Candidates({ storyId = "", tabNum = null }) {
  const sid = String(storyId || "").toLowerCase();
  const tab = Number(tabNum);

  // 1. Exact storyId thematic overrides
  if (sid === "w2_s01" || sid === "w2_s02" || sid === "w2_w2_020") {
    return ["ldr_move", "ex_return", "love_money", "emotional_gap"];
  }
  if (sid === "w2_s06" || sid === "w2_ct_09") {
    return ["brick_cafe", "career", "startup", "toxic_boss"];
  }
  if (sid === "w2_s05" || sid === "w2_s07") {
    return ["gap_reset", "debt_payoff", "ai_pivot"];
  }
  if (
    sid === "story03" ||
    /^w2_ct_0[2-8]$/.test(sid) ||
    /^w2_w2_01[6-9]$/.test(sid)
  ) {
    return ["inlaw_boundary", "family_support", "aging_parents", "sam_board_coup"];
  }

  // 2. Fallback by tabNum genre family
  if (tab === 3 || tab === 4 || tab === 5) {
    return ["ldr_move", "ex_return", "love_money", "emotional_gap"];
  }
  if (tab === 7 || tab === 8) {
    return ["brick_cafe", "career", "startup", "toxic_boss"];
  }
  if (tab === 6) {
    return ["gap_reset", "debt_payoff", "ai_pivot"];
  }
  if (tab === 1 || tab === 2 || tab === 10) {
    return ["inlaw_boundary", "family_support", "aging_parents", "sam_board_coup"];
  }

  return ["ldr_move", "career", "inlaw_boundary", "gap_reset"];
}

function resolveW1ToW2Candidates({ caseId = "", cat = "" }) {
  const cid = String(caseId || "").toLowerCase();
  const category = String(cat || "").toLowerCase();

  // Case-specific or category-based bridges to curated W2 stories
  if (
    category === "love_relationships" ||
    ["ldr_move", "ex_return", "love_money", "emotional_gap"].includes(cid)
  ) {
    return ["w2_w2_020", "w2_s01", "w2_ct_03", "w2_ct_06", "story03"];
  }
  if (
    category === "marriage_family" ||
    ["inlaw_boundary", "family_support", "aging_parents", "childfree_kids"].includes(cid)
  ) {
    return ["w2_ct_03", "story03", "w2_ct_05", "w2_w2_019"];
  }
  if (
    category === "career_power" ||
    ["career", "ai_pivot", "toxic_boss", "accounting_to_dev", "jaycent_elyssa", "manager_ic", "parttime_mba"].includes(cid)
  ) {
    return ["story03", "w2_s06", "w2_ct_04", "w2_ct_03"];
  }
  if (
    category === "money_survival" ||
    ["buy_rent", "debt_payoff", "freelance_leap", "elan_split_bet", "roommate_solo"].includes(cid)
  ) {
    return ["w2_s06", "w2_ct_05", "w2_s05", "story03"];
  }
  if (
    category === "ethics_dilemmas" ||
    ["sam_board_coup", "brick_cafe", "join_early", "cofounder_split", "bootstrap_vc"].includes(cid)
  ) {
    return ["story03", "w2_ct_02", "w2_w2_019", "w2_ct_03"];
  }
  if (
    category === "identity_life" ||
    ["masters", "phd_work", "double_major", "gap_reset", "late_bloom"].includes(cid)
  ) {
    return ["w2_s06", "w2_ct_02", "w2_s01", "w2_ct_06", "story03"];
  }
  if (
    category === "unexpected_situations" ||
    ["startup", "tier1_home", "civil_exam", "digital_nomad"].includes(cid)
  ) {
    return ["w2_s05", "w2_ct_04", "w2_w2_020", "story03"];
  }

  return ["story03", "w2_ct_03", "w2_w2_020", "w2_s06", "w2_s05", "w2_s01", "w2_w2_019"];
}

function buildReadySet(comicReadyIds) {
  if (comicReadyIds instanceof Set) return comicReadyIds;
  if (Array.isArray(comicReadyIds)) return new Set(comicReadyIds);
  return new Set(DEFAULT_COMIC_READY_W2_IDS);
}

export function getCrossModeRecommendations({
  fromMode = "w2",
  storyId = "",
  tabNum = null,
  caseId = "",
  cat = "",
  lang = "en",
  comicReadyIds = null,
  limit = 2,
} = {}) {
  const safeLang = normLang(lang);
  const copy = SHELF_COPY[safeLang];
  const maxItems = Math.max(1, Math.min(4, Number(limit) || 2));

  if (fromMode === "w1") {
    const readySet = buildReadySet(comicReadyIds);
    const primaryIds = resolveW1ToW2Candidates({ caseId, cat });
    const orderedIds = [];
    const seen = new Set();

    const pushIfReady = (id) => {
      if (seen.has(id)) return;
      if (!readySet.has(id)) return;
      if (!W2_STORY_META[id]) return;
      seen.add(id);
      orderedIds.push(id);
    };

    for (const id of primaryIds) pushIfReady(id);
    for (const id of DEFAULT_COMIC_READY_W2_IDS) pushIfReady(id);

    const items = orderedIds.slice(0, maxItems).map((id) => {
      const meta = W2_STORY_META[id];
      return {
        mode: "w2",
        id,
        storyId: id,
        tabNum: meta.tabNum,
        comicReady: true,
        title: pickLocalized(meta.title, safeLang),
        reason: pickLocalized(meta.reason, safeLang),
        ctaLabel: copy.ctaW2,
        modeBadge: copy.modeBadgeW2,
        route: `#/dreamlife/story/${encodeURIComponent(id)}`,
      };
    });

    return {
      fromMode: "w1",
      toMode: "w2",
      lang: safeLang,
      eyebrow: copy.eyebrowW1ToW2,
      headline: copy.headlineW1ToW2,
      items,
    };
  }

  // W2 -> W1
  const candidateIds = resolveW2ToW1Candidates({ storyId, tabNum });
  const items = candidateIds
    .filter((id) => Boolean(W1_CATALOG_META[id]))
    .slice(0, maxItems)
    .map((id) => {
      const meta = W1_CATALOG_META[id];
      return {
        mode: "w1",
        id,
        caseId: id,
        cat: meta.cat,
        title: pickLocalized(meta.title, safeLang),
        reason: pickLocalized(meta.reason, safeLang),
        ctaLabel: copy.ctaW1,
        modeBadge: copy.modeBadgeW1,
        route: `#/scenario/${encodeURIComponent(id)}`,
      };
    });

  return {
    fromMode: "w2",
    toMode: "w1",
    lang: safeLang,
    eyebrow: copy.eyebrowW2ToW1,
    headline: copy.headlineW2ToW1,
    items,
  };
}

export function renderCrossModeShelf({
  fromMode = "w2",
  storyId = "",
  tabNum = null,
  caseId = "",
  cat = "",
  lang = "en",
  comicReadyIds = null,
  onNavigate = null,
} = {}) {
  if (typeof document === "undefined") return null;
  if (document.head) {
    const href = new URL("./receipt.css", import.meta.url).href;
    if (!document.querySelector(`link[data-wi3-receipt-css], link[href="${href}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.wi3ReceiptCss = "1";
      document.head.appendChild(link);
    }
  }
  const rec = getCrossModeRecommendations({
    fromMode,
    storyId,
    tabNum,
    caseId,
    cat,
    lang,
    comicReadyIds,
    limit: 2,
  });

  const section = document.createElement("section");
  section.className = "wi3-cross-shelf";
  section.setAttribute("data-cross-from", rec.fromMode);
  section.setAttribute("data-cross-to", rec.toMode);
  section.setAttribute("data-lang", rec.lang);

  const head = document.createElement("div");
  head.className = "wi3-cross-shelf__head";
  head.innerHTML = `
    <p class="wi3-cross-shelf__eyebrow"></p>
    <h3 class="wi3-cross-shelf__headline"></h3>
  `;
  head.querySelector(".wi3-cross-shelf__eyebrow").textContent = rec.eyebrow;
  head.querySelector(".wi3-cross-shelf__headline").textContent = rec.headline;
  section.appendChild(head);

  const grid = document.createElement("div");
  grid.className = "wi3-cross-shelf__grid";

  for (const item of rec.items) {
    const card = document.createElement("a");
    card.className = `wi3-cross-card wi3-cross-card--${item.mode}`;
    card.href = item.route;
    card.setAttribute("data-target-mode", item.mode);
    card.setAttribute("data-target-id", item.id);

    card.innerHTML = `
      <span class="wi3-cross-card__badge"></span>
      <h4 class="wi3-cross-card__title"></h4>
      <p class="wi3-cross-card__reason"></p>
      <span class="wi3-cross-card__cta"></span>
    `;
    card.querySelector(".wi3-cross-card__badge").textContent = item.modeBadge;
    card.querySelector(".wi3-cross-card__title").textContent = item.title;
    card.querySelector(".wi3-cross-card__reason").textContent = item.reason;
    card.querySelector(".wi3-cross-card__cta").textContent = `${item.ctaLabel} ->`;

    if (typeof onNavigate === "function") {
      card.addEventListener("click", (ev) => {
        ev.preventDefault();
        onNavigate(item);
      });
    }

    grid.appendChild(card);
  }

  section.appendChild(grid);
  return section;
}
