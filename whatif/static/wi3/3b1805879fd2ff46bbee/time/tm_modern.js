/* What If? V3 Mode 1 Time Machine Modernizer
 * Progressive enhancement module for world1, explore, scenario, end (.receipt-shell), compare, and own.
 * Non-destructive: preserves all V1/V2 Alpine DOM bindings and protected E2E selectors. */

export const V3_W1_DATA_LANGS = Object.freeze(["en", "zh", "vi", "id"]);
export const OWN_DRAFT_STORAGE_KEY = "wi3:own:draft";

const BANNED_COMPARE_PHRASES = [
  /\bbest choice\b/gi,
  /\brecommended path\b/gi,
  /\bwinner\b/gi,
];

function normLang(lang) {
  const raw = String(lang || "en").trim().toLowerCase().split(/[-_]/)[0];
  return V3_W1_DATA_LANGS.includes(raw) ? raw : "en";
}

function cleanName(name) {
  return String(name || "")
    .trim()
    .replace(/^\/+/, "")
    .replace(/\.json$/i, "");
}

function formatVersionQuery(versionQuery) {
  const v = String(versionQuery || "").trim();
  if (!v) return "";
  return v.startsWith("?") ? v : `?${v}`;
}

/**
 * Resolves ordered W1 data fetch URLs with V3 language fallbacks:
 * - id: static/data/id/<name>.json -> static/data/en/<name>.json
 * - vi: static/data/vi_v3/<name>.json -> static/data/vi/<name>.json -> static/data/en/<name>.json
 * - zh: static/data/zh/<name>.json -> static/data/en/<name>.json
 * - en (or other): static/data/en/<name>.json
 */
export function resolveW1DataUrls(lang, caseOrCatalogName, versionQuery = "") {
  const l = normLang(lang);
  const name = cleanName(caseOrCatalogName);
  const v = formatVersionQuery(versionQuery);
  if (!name) return [];
  if (l === "id") {
    return [
      `static/data/id/${name}.json${v}`,
      `static/data/en/${name}.json${v}`,
    ];
  }
  if (l === "vi") {
    return [
      `static/data/vi_v3/${name}.json${v}`,
      `static/data/vi/${name}.json${v}`,
      `static/data/en/${name}.json${v}`,
    ];
  }
  if (l === "zh") {
    return [
      `static/data/zh/${name}.json${v}`,
      `static/data/en/${name}.json${v}`,
    ];
  }
  return [`static/data/en/${name}.json${v}`];
}

export function resolveW1DataFetchUrl(lang, caseOrCatalogName, versionQuery = "") {
  const urls = resolveW1DataUrls(lang, caseOrCatalogName, versionQuery);
  return urls[0] || "";
}

export async function fetchW1DataWithFallback(lang, caseOrCatalogName, versionQuery = "", fetchImpl = globalThis.fetch) {
  const urls = resolveW1DataUrls(lang, caseOrCatalogName, versionQuery);
  let lastResp = null;
  for (const url of urls) {
    try {
      const resp = await fetchImpl(url);
      if (resp && resp.ok) return { url, response: resp };
      lastResp = resp;
    } catch {
      // Try next fallback URL
    }
  }
  return { url: urls[urls.length - 1] || "", response: lastResp };
}

/**
 * Curated 4-language Question-First Stakes Registry for Mode 1 spotlight scenarios.
 */
export const QUESTION_FIRST_STAKES_REGISTRY = Object.freeze({
  ai_pivot: {
    minutes: 5,
    en: {
      question: "Take a 25% pay cut to join a hands-on AI team, lead AI inside your current domain, or build an AI portfolio after hours?",
      sacrifice: "You trade immediate salary, seniority comfort, or evening recovery time for long-term AI leverage.",
    },
    zh: {
      question: "降薪 25% 进入一线 AI 产品团队，在原行业主导 AI 落地，还是下班后打造公开 AI 作品集？",
      sacrifice: "你必须用眼前的薪资、资历安全感或下班后的精力，换取长期的 AI 竞争力。",
    },
    vi: {
      question: "Chấp nhận giảm 25% lương để vào đội AI thực chiến, dẫn dắt AI trong ngành hiện tại, hay tự xây hồ sơ AI ngoài giờ làm?",
      sacrifice: "Bạn phải đánh đổi thu nhập trước mắt, vị thế quen thuộc hoặc thời gian nghỉ buổi tối để lấy đòn bẩy nghề nghiệp.",
    },
    id: {
      question: "Terima potong gaji 25% demi masuk tim AI inti, pimpin AI di bidangmu sekarang, atau bangun portofolio AI sepulang kerja?",
      sacrifice: "Kamu menukar gaji saat ini, rasa aman senioritas, atau waktu istirahat malam demi daya ungkit karier jangka panjang.",
    },
  },
  ldr_move: {
    minutes: 5,
    en: {
      question: "Relocate cities and restart your career network for a long-distance partner, ask them to move, or set a 12-month deadline?",
      sacrifice: "Every option puts either your local career momentum, your partner's rootedness, or the relationship's trust on the table.",
    },
    zh: {
      question: "为了异地伴侣换城重启职场人脉，请对方搬来你的城市，还是共同定下 12 个月的最后期限？",
      sacrifice: "每条路都意味着一方要放弃熟悉的发展轨道，或让感情承受明确倒计时的压力。",
    },
    vi: {
      question: "Chuyển thành phố và dựng lại mạng lưới sự nghiệp vì người yêu xa, đề nghị họ chuyển đến, hay đặt hạn chót 12 tháng?",
      sacrifice: "Mỗi lựa chọn đều đặt đà thăng tiến tại chỗ, sự ổn định của đối phương hoặc niềm tin giữa hai người lên bàn cân.",
    },
    id: {
      question: "Pindah kota dan mulai ulang jejaring karier demi pasangan LDR, minta dia yang pindah, atau pasang batas waktu 12 bulan?",
      sacrifice: "Setiap jalan mempertaruhkan momentum karier lokalmu, kenyamanan pasangan, atau kepercayaan dalam hubungan.",
    },
  },
  buy_rent: {
    minutes: 5,
    en: {
      question: "Lock 65% of your liquid savings into a down payment now, or keep renting and investing through market uncertainty?",
      sacrifice: "You choose between housing certainty with thin cash runway, or liquid flexibility while facing rent and price swings.",
    },
    zh: {
      question: "现在把 65% 的流动存款锁进首付买房，还是继续租房并把资金留在波动的市场里投资？",
      sacrifice: "你在居住确定性与现金流弹性之间二选一，任何一方都附带真实的机会成本。",
    },
    vi: {
      question: "Khóa 65% tiền tiết kiệm linh hoạt vào khoản trả trước mua nhà ngay bây giờ, hay tiếp tục thuê và đầu tư giữa thị trường biến động?",
      sacrifice: "Bạn chọn giữa sự an cư nhưng mỏng dòng tiền, hoặc sự linh hoạt tài chính nhưng đối mặt rủi ro giá nhà và tiền thuê.",
    },
    id: {
      question: "Kunci 65% tabungan likuid untuk uang muka rumah sekarang, atau tetap menyewa sambil berinvestasi di tengah pasar yang tidak pasti?",
      sacrifice: "Kamu memilih antara kepastian tempat tinggal dengan cadangan kas tipis, atau fleksibilitas dana menghadapi naik turunnya harga.",
    },
  },
  brick_cafe: {
    minutes: 5,
    en: {
      question: "Sign a 3-year lease for a neighborhood coffee shop, test a low-cost pop-up counter first, or stay employed while funding a partner?",
      sacrifice: "Fixed rent and 70-hour weeks can drain both savings and family dinners if foot traffic lags.",
    },
    zh: {
      question: "签下三年街边咖啡馆租约，先借店中店试水快闪，还是保住本职工作只做合伙出资人？",
      sacrifice: "固定房租与每周七十小时的投入，一旦客流不及预期，会同时消耗存款与家庭时间。",
    },
    vi: {
      question: "Ký hợp đồng thuê 3 năm mở quán cà phê, thử nghiệm quầy nhỏ chi phí thấp trước, hay giữ việc chính và góp vốn cùng cộng sự?",
      sacrifice: "Tiền thuê cố định và lịch làm 70 giờ mỗi tuần có thể bào mòn cả tiền tiết kiệm lẫn bữa cơm gia đình.",
    },
    id: {
      question: "Tanda tangani sewa 3 tahun untuk kedai kopi, uji coba konter pop-up hemat dulu, atau tetap bekerja sambil mendanai rekan?",
      sacrifice: "Sewa tetap dan kerja 70 jam per minggu bisa menguras tabungan sekaligus waktu makan malam bersama keluarga.",
    },
  },
  startup: {
    minutes: 5,
    en: {
      question: "Leave a steady paycheck to build your startup full-time, validate nights and weekends first, or join an early-stage founder as #2?",
      sacrifice: "You weigh equity upside and speed against personal runway, health, and the cost of moving too slowly.",
    },
    zh: {
      question: "辞去稳定高薪全职创业，先利用业余时间验证需求，还是作为二号人物加入早期团队？",
      sacrifice: "你在股权上限与推进速度之间权衡个人现金流、健康以及错过窗口期的代价。",
    },
    vi: {
      question: "Nghỉ công việc lương ổn định để khởi nghiệp toàn thời gian, kiểm chứng vào buổi tối cuối tuần, hay làm người thứ hai cho nhà sáng lập khác?",
      sacrifice: "Bạn cân nhắc phần thưởng cổ phần và tốc độ trước quỹ dự phòng cá nhân, sức khỏe và nguy cơ chậm nhịp.",
    },
    id: {
      question: "Tinggalkan gaji tetap untuk bangun startup penuh waktu, validasi di malam dan akhir pekan dulu, atau gabung jadi tangan kanan founder?",
      sacrifice: "Kamu menimbang potensi ekuitas dan kecepatan melawan cadangan kas pribadi, kesehatan, dan risiko tertinggal pasar.",
    },
  },
  career: {
    minutes: 5,
    en: {
      question: "Switch into a higher-growth role with steeper uncertainty, push for promotion inside, or step back to rebuild your skill stack?",
      sacrifice: "Each path asks you to pay with either short-term status, political energy, or slower income growth.",
    },
    zh: {
      question: "跳槽到高增长但更不稳定的赛道，在公司内部争取晋升，还是放慢脚步重塑核心技能？",
      sacrifice: "每条路都要你付出代价：或是眼前头衔，或是内部博弈精力，或是短期收入增速。",
    },
    vi: {
      question: "Chuyển sang vị trí tăng trưởng nhanh nhưng rủi ro cao, phấn đấu thăng tiến nội bộ, hay lùi một bước để tái tạo bộ kỹ năng?",
      sacrifice: "Mỗi hướng đi đòi hỏi một cái giá khác nhau: chức danh trước mắt, năng lượng nội bộ hoặc tốc độ tăng thu nhập.",
    },
    id: {
      question: "Pindah ke peran bertumbuh cepat dengan ketidakpastian tinggi, kejar promosi internal, atau mundur sejenak untuk mengasah keahlian?",
      sacrifice: "Tiap jalan menuntut bayaran berbeda: status jangka pendek, energi politik kantor, atau pertumbuhan gaji yang melambat.",
    },
  },
  masters: {
    minutes: 5,
    en: {
      question: "Spend two years and major savings on a full-time master's degree, study part-time while working, or skip the degree for direct experience?",
      sacrifice: "Tuition and two years of forgone income compete directly against credential doors and career pivot speed.",
    },
    zh: {
      question: "花两年时间和大笔存款全日制读研，边工作边读在职项目，还是放弃学位直接积累实战履历？",
      sacrifice: "学费与两年的机会成本，直接与学历门槛和转行速度正面博弈。",
    },
    vi: {
      question: "Dành hai năm và khoản tiết kiệm lớn học thạc sĩ toàn thời gian, vừa làm vừa học, hay bỏ qua bằng cấp để lấy kinh nghiệm thực tế?",
      sacrifice: "Học phí và hai năm thu nhập bị bỏ lỡ đối đầu trực tiếp với cánh cửa bằng cấp và tốc độ chuyển hướng.",
    },
    id: {
      question: "Habiskan dua tahun dan tabungan besar untuk S2 penuh waktu, kuliah sambil kerja, atau lewatkan gelar demi pengalaman langsung?",
      sacrifice: "Biaya kuliah dan dua tahun penghasilan yang hilang berhadapan langsung dengan peluang gelar dan kecepatan pindah jalur.",
    },
  },
  accounting_to_dev: {
    minutes: 5,
    en: {
      question: "Leave a predictable accounting track to retrain as a software engineer, automate inside finance, or freelance on the side first?",
      sacrifice: "You risk trading hard-won domain stability for a steep junior learning curve and an uncertain hiring market.",
    },
    zh: {
      question: "离开稳定的财务轨道转行做软件开发，在财务部门内部做自动化，还是先靠业余接单试水？",
      sacrifice: "你要拿多年积累的行业稳定度，去换陡峭的新手学习曲线与不确定的招聘市场。",
    },
    vi: {
      question: "Rời ngành kế toán ổn định để chuyển sang lập trình phần mềm, tự động hóa ngay trong mảng tài chính, hay làm dự án phụ trước?",
      sacrifice: "Bạn đánh đổi sự ổn định đã gây dựng lấy giai đoạn học việc đầy áp lực và thị trường tuyển dụng khó lường.",
    },
    id: {
      question: "Tinggalkan jalur akuntansi yang stabil untuk beralih ke rekayasa perangkat lunak, bangun otomasi di tim keuangan, atau coba proyek sampingan dulu?",
      sacrifice: "Kamu mempertaruhkan stabilitas bidang yang sudah mapan demi kurva belajar junior yang curam dan pasar kerja yang ketat.",
    },
  },
  ex_return: {
    minutes: 5,
    en: {
      question: "Give a returning ex a structured second chance, keep strict distance to protect your peace, or talk once for closure without reuniting?",
      sacrifice: "Reopening old history risks repeating unresolved patterns, while walking away closes a door you still wonder about.",
    },
    zh: {
      question: "给回头的前任一次有边界的重新开始，彻底保持距离保护平静，还是只谈一次求个了断而不复合？",
      sacrifice: "重新打开旧关系可能重演未解的矛盾，而转身离开也会留下难以验证的遗憾。",
    },
    vi: {
      question: "Cho người yêu cũ một cơ hội thứ hai có ranh giới rõ ràng, giữ khoảng cách để bảo vệ sự bình yên, hay nói chuyện một lần để khép lại?",
      sacrifice: "Mở lại chuyện cũ dễ lặp lại vết nứt chưa lành, còn bước đi lại khép cánh cửa bạn vẫn còn băn khoăn.",
    },
    id: {
      question: "Beri mantan yang kembali kesempatan kedua dengan batas jelas, jaga jarak demi ketenangan, atau bicara sekali untuk penutupan tanpa balikan?",
      sacrifice: "Membuka lagi cerita lama berisiko mengulang pola yang belum selesai, sementara pergi menutup pintu yang masih membuatmu penasaran.",
    },
  },
  inlaw_boundary: {
    minutes: 5,
    en: {
      question: "Set a firm boundary with in-laws now, ask your partner to mediate privately, or compromise on living arrangements for a fixed trial?",
      sacrifice: "Protecting household autonomy can spark short-term family friction, while staying silent erodes partner trust over time.",
    },
    zh: {
      question: "现在就与长辈划清清晰边界，请伴侣私下出面协调，还是设定一个有期限的折中磨合期？",
      sacrifice: "守住小家庭边界会带来眼前摩擦，而长期隐忍则会慢慢消耗伴侣间的信任。",
    },
    vi: {
      question: "Đặt ranh giới rõ ràng với gia đình chồng/vợ ngay lúc này, để bạn đời đứng ra hòa giải riêng, hay thỏa hiệp thử trong một thời hạn cố định?",
      sacrifice: "Giữ quyền tự chủ gia đình nhỏ dễ gây va chạm trước mắt, còn im lặng chịu đựng lại làm mòn niềm tin vợ chồng.",
    },
    id: {
      question: "Pasang batas tegas dengan mertua sekarang, minta pasangan menengahi secara pribadi, atau kompromi untuk masa uji coba terbatas?",
      sacrifice: "Menjaga kemandirian rumah tangga bisa memicu gesekan awal, sementara diam terus-menerus mengikis kepercayaan pasangan.",
    },
  },
});

const UI_COPY = Object.freeze({
  en: {
    qKicker: "Real-Life Dilemma",
    qTime: "~{m} min playable",
    qSacrificePrefix: "What is on the line:",
    rcSig: "You made the choice. Now here's the bill.",
    rcBadge: "V3 Decision Receipt",
    pGained: "What You Gained",
    pPaid: "What You Paid",
    pRisk: "Hidden Risk",
    pOpp: "Opportunity Cost",
    pLong: "Long-Term Trajectory",
    provTitle: "3-Tier Epistemic Provenance Key",
    prov1Badge: "Sourced Real-World",
    prov1Title: "1. Community / Sourced Zhihu Experiences",
    prov1Body: "{n} sourced real-world posts informed this scenario's trade-offs.",
    prov1Empty: "No external community posts attached to this custom run.",
    prov2Badge: "Reasoned Synthesis",
    prov2Title: "2. Your Dossier Assumptions",
    prov2Body: "Inputs shaping this run: {items}.",
    prov2Empty: "Baseline scenario defaults used (no custom dossier overrides).",
    prov3Badge: "Hypothetical Simulation",
    prov3Title: "3. Simulated Model Projection",
    prov3Body: "Exploratory simulation only. Illustrative trade-off model, never a real-world prediction.",
    cloneBtn: "Try Another Path From Here",
    shareFriendsBtn: "Play With Friends (1080x1920 Card)",
    cmpTitle: "Parallel Lives Divergence Digest",
    cmpNeutral: "Neutral trade-off view",
    cmpFirstSplit: "First Divergence Point:",
    cmpTopDiffs: "Top 3 Consequential Differences",
    cmpNoSplitYet: "Play a second road to compare where your timelines split.",
    ownRestoreMsg: "You have an unsaved custom dilemma draft from earlier.",
    ownRestoreBtn: "Restore",
    ownDiscardBtn: "Discard",
    ownRetryBtn: "Retry Safely",
    ownChipsTitle: "4-Language Editable Starter Dilemmas (tap to edit, never auto-submits)",
    ownAssumeTitle: "Pre-Start Assumption Review",
    ownPrivateBadge: "Private by default on your device",
    ownAssumeEmpty: "Type your dilemma above to preview the assumptions that will shape the simulation.",
    ownAssumeSummary: "Language: {lang} | Guardrails: {nn} | Words: {words}",
    ownRedactTitle: "Safe share preview (PII stripped):",
    ownNoGuardrails: "None selected",
  },
  zh: {
    qKicker: "真实人生抉择",
    qTime: "约 {m} 分钟体验",
    qSacrificePrefix: "核心代价：",
    rcSig: "你做出了选择。现在，这是账单。",
    rcBadge: "V3 决策账单",
    pGained: "你获得了什么",
    pPaid: "你付出了什么",
    pRisk: "潜在风险",
    pOpp: "机会成本",
    pLong: "长期走势",
    provTitle: "三层信息来源标识",
    prov1Badge: "真实来源",
    prov1Title: "1. 社区与知乎真实经历来源",
    prov1Body: "共参考 {n} 条真实社区分享与出处链接。",
    prov1Empty: "当前自定义模拟未附带外部社区帖子。",
    prov2Badge: "推理综合",
    prov2Title: "2. 你的个人档案假设",
    prov2Body: "本次模拟采用的个人前提：{items}。",
    prov2Empty: "使用默认基线前提（未填写自定义档案）。",
    prov3Badge: "假设模拟",
    prov3Title: "3. 模拟模型推演",
    prov3Body: "仅用于探索权衡的模拟推演，绝非对现实结果的预测。",
    cloneBtn: "从这里试试另一条路",
    shareFriendsBtn: "和朋友一起玩（1080x1920 卡片）",
    cmpTitle: "平行人生分叉摘要",
    cmpNeutral: "中立权衡对比",
    cmpFirstSplit: "首次分叉点：",
    cmpTopDiffs: "三大关键结果差异",
    cmpNoSplitYet: "再体验一条不同路线，即可对比两条时间线的分叉点。",
    ownRestoreMsg: "检测到一份此前未提交的自定义抉择草稿。",
    ownRestoreBtn: "恢复草稿",
    ownDiscardBtn: "丢弃",
    ownRetryBtn: "安全重试",
    ownChipsTitle: "四语可编辑示例抉择（点击填入编辑，不会自动提交）",
    ownAssumeTitle: "开始前假设核对",
    ownPrivateBadge: "默认仅保存在你的设备本地",
    ownAssumeEmpty: "输入你的问题后，这里会实时汇总将影响推演的前提假设。",
    ownAssumeSummary: "语言：{lang} | 底线边界：{nn} | 字数：{words}",
    ownRedactTitle: "安全分享预览（已自动隐藏隐私信息）：",
    ownNoGuardrails: "未设置",
  },
  vi: {
    qKicker: "Lựa chọn đời thực",
    qTime: "Khoảng {m} phút chơi",
    qSacrificePrefix: "Cái giá đặt lên bàn cân:",
    rcSig: "Bạn đã chọn. Và đây là hóa đơn.",
    rcBadge: "Hóa đơn Quyết định V3",
    pGained: "Điều bạn đạt được",
    pPaid: "Cái giá bạn đã trả",
    pRisk: "Rủi ro tiềm ẩn",
    pOpp: "Chi phí cơ hội",
    pLong: "Quỹ đạo dài hạn",
    provTitle: "Khóa nguồn tri thức 3 tầng",
    prov1Badge: "Nguồn thực tế",
    prov1Title: "1. Trải nghiệm cộng đồng / nguồn Zhihu",
    prov1Body: "{n} bài viết trải nghiệm thực tế có nguồn dẫn đã định hình các đánh đổi này.",
    prov1Empty: "Lượt chơi tùy chỉnh này chưa gắn bài viết cộng đồng bên ngoài.",
    prov2Badge: "Tổng hợp lập luận",
    prov2Title: "2. Giả định từ hồ sơ của bạn",
    prov2Body: "Dữ liệu bạn nhập cho lượt này: {items}.",
    prov2Empty: "Đang dùng thiết lập mặc định của kịch bản.",
    prov3Badge: "Mô phỏng giả định",
    prov3Title: "3. Dự phóng mô phỏng",
    prov3Body: "Chỉ là mô phỏng khám phá đánh đổi, không phải dự đoán tương lai thực tế.",
    cloneBtn: "Thử lối rẽ khác từ đây",
    shareFriendsBtn: "Chơi cùng bạn bè (Thẻ 1080x1920)",
    cmpTitle: "Tóm tắt phân nhánh Cuộc đời Song song",
    cmpNeutral: "So sánh trung lập",
    cmpFirstSplit: "Điểm phân nhánh đầu tiên:",
    cmpTopDiffs: "3 khác biệt tác động lớn nhất",
    cmpNoSplitYet: "Hãy thử thêm một lối rẽ khác để so sánh điểm tách nhánh.",
    ownRestoreMsg: "Bạn có một bản nháp câu hỏi chưa gửi từ phiên trước.",
    ownRestoreBtn: "Khôi phục",
    ownDiscardBtn: "Xóa nháp",
    ownRetryBtn: "Thử lại an toàn",
    ownChipsTitle: "Gợi ý tình huống 4 ngôn ngữ (chạm để sửa, không tự gửi)",
    ownAssumeTitle: "Tóm tắt giả định trước khi bắt đầu",
    ownPrivateBadge: "Mặc định riêng tư trên thiết bị của bạn",
    ownAssumeEmpty: "Nhập câu hỏi của bạn để xem trước các giả định sẽ định hình mô phỏng.",
    ownAssumeSummary: "Ngôn ngữ: {lang} | Giới hạn: {nn} | Số từ: {words}",
    ownRedactTitle: "Xem trước chia sẻ an toàn (đã ẩn thông tin cá nhân):",
    ownNoGuardrails: "Chưa chọn",
  },
  id: {
    qKicker: "Dilema Hidup Nyata",
    qTime: "Sekitar {m} menit main",
    qSacrificePrefix: "Yang dipertaruhkan:",
    rcSig: "Kamu sudah memilih. Ini tagihannya.",
    rcBadge: "Struk Keputusan V3",
    pGained: "Yang Kamu Dapatkan",
    pPaid: "Yang Kamu Bayar",
    pRisk: "Risiko Tersembunyi",
    pOpp: "Biaya Peluang",
    pLong: "Arah Jangka Panjang",
    provTitle: "Kunci Sumber Epistemik 3 Tingkat",
    prov1Badge: "Sumber Nyata",
    prov1Title: "1. Pengalaman Komunitas / Sumber Zhihu",
    prov1Body: "{n} kisah nyata bersumber membantu menyusun kompromi skenario ini.",
    prov1Empty: "Tidak ada tautan komunitas eksternal pada sesi kustom ini.",
    prov2Badge: "Sintesis Terarah",
    prov2Title: "2. Asumsi Profil Pilihanmu",
    prov2Body: "Masukan yang membentuk simulasi ini: {items}.",
    prov2Empty: "Menggunakan asumsi dasar skenario (tanpa profil kustom).",
    prov3Badge: "Simulasi Hipotetis",
    prov3Title: "3. Proyeksi Model Simulasi",
    prov3Body: "Hanya simulasi eksploratif untuk melihat konsekuensi, bukan ramalan dunia nyata.",
    cloneBtn: "Coba Jalur Lain Dari Sini",
    shareFriendsBtn: "Main Bareng Teman (Kartu 1080x1920)",
    cmpTitle: "Ringkasan Perpisahan Kehidupan Paralel",
    cmpNeutral: "Perbandingan netral",
    cmpFirstSplit: "Titik Perpisahan Pertama:",
    cmpTopDiffs: "3 Perbedaan Paling Berdampak",
    cmpNoSplitYet: "Mainkan satu jalur lagi untuk membandingkan titik perpisahan linimasa.",
    ownRestoreMsg: "Ada draf dilema kustom yang belum sempat dikirim.",
    ownRestoreBtn: "Pulihkan",
    ownDiscardBtn: "Buang",
    ownRetryBtn: "Coba Ulang Aman",
    ownChipsTitle: "Contoh Dilema 4 Bahasa (ketuk untuk ubah, tidak langsung kirim)",
    ownAssumeTitle: "Ringkasan Asumsi Sebelum Mulai",
    ownPrivateBadge: "Privat secara bawaan di perangkatmu",
    ownAssumeEmpty: "Tulis dilemamu di atas untuk melihat ringkasan asumsi simulasi.",
    ownAssumeSummary: "Bahasa: {lang} | Batas prinsip: {nn} | Jumlah kata: {words}",
    ownRedactTitle: "Pratinjau bagikan aman (data pribadi disamarkan):",
    ownNoGuardrails: "Belum dipilih",
  },
});

export const OWN_EXAMPLE_CHIPS = Object.freeze({
  en: [
    "Should I take a 25% pay cut to join a hands-on AI team, or stay for my current bonus?",
    "Should I relocate cities for my long-distance partner and restart my local career network?",
    "Should I leave my stable job to launch a startup while supporting my family?",
    "Should I put 65% of my savings into a home down payment now or keep renting and investing?",
  ],
  zh: [
    "我该降薪 25% 加入一线 AI 团队，还是留在原岗位拿今年奖金？",
    "我该为了异地伴侣换城重启职场人脉，还是请对方搬来我的城市？",
    "有家庭开销的情况下，我该辞职创业还是先业余试水一年？",
    "现在该把 65% 存款拿去付买房首付，还是继续租房保持现金流？",
  ],
  vi: [
    "Tôi có nên giảm 25% lương để vào đội AI thực chiến hay ở lại giữ mức thu nhập hiện tại?",
    "Tôi có nên chuyển thành phố vì người yêu xa và gây dựng lại sự nghiệp từ đầu?",
    "Đang có trách nhiệm gia đình, tôi nên nghỉ việc khởi nghiệp hay làm song song buổi tối?",
    "Tôi nên dùng 65% tiền tiết kiệm trả trước mua nhà ngay hay tiếp tục thuê và đầu tư?",
  ],
  id: [
    "Haruskah saya menerima potong gaji 25% demi masuk tim AI inti atau bertahan demi bonus tahun ini?",
    "Haruskah saya pindah kota demi pasangan LDR dan membangun ulang jejaring karier dari awal?",
    "Dengan tanggungan keluarga, apakah saya resign untuk startup atau uji coba paruh waktu dulu?",
    "Haruskah saya kunci 65% tabungan untuk DP rumah sekarang atau tetap menyewa sambil investasi?",
  ],
});

function copyFor(lang) {
  return UI_COPY[normLang(lang)] || UI_COPY.en;
}

function fmt(tpl, vars = {}) {
  return String(tpl || "").replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ""));
}

function sanitizeNeutralText(text) {
  let out = String(text || "").replace(/\u2014/g, " - ");
  for (const rx of BANNED_COMPARE_PHRASES) {
    out = out.replace(rx, "distinct trade-off");
  }
  return out;
}

export function getQuestionFirstStakes(caseId, lang, kase) {
  const l = normLang(lang);
  const entry = QUESTION_FIRST_STAKES_REGISTRY[caseId];
  if (entry) {
    const loc = entry[l] || entry.en;
    return {
      caseId,
      question: loc.question,
      sacrifice: loc.sacrifice,
      minutes: Number(kase?.minutes) || entry.minutes || 5,
    };
  }
  const title = String(kase?.question || kase?.title || caseId || "").replace(/\u2014/g, " - ");
  const blurb = String(kase?.blurb || "").replace(/\u2014/g, " - ");
  return {
    caseId: String(caseId || ""),
    question: title.endsWith("?") ? title : (blurb || title),
    sacrifice: blurb && blurb !== title ? blurb : copyFor(l).qSacrificePrefix,
    minutes: Number(kase?.minutes) || 5,
  };
}

/**
 * Strips emails, phone numbers, @handles, and account/ID numbers from share preview text.
 */
export function redactOwnSharePreview(text) {
  let out = String(text || "");
  if (!out) return "";
  // Emails
  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]");
  // @handles (avoid matching already-redacted tokens)
  out = out.replace(/(^|[\s(])@[A-Za-z0-9_.-]{2,32}\b/g, "$1[redacted-handle]");
  // Explicit account / card / IBAN / SSN / ID references
  out = out.replace(/\b(?:acct|account|iban|swift|routing|card|ssn|nik|ktp|cccd|id)\s*(?:no\.?|number|#|:)?\s*[A-Z0-9-]{4,24}\b/gi, "[redacted-id]");
  // Phone numbers (international or grouped local digits, >= 8 digits total)
  out = out.replace(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]\d{3,4}\b/g, "[redacted-phone]");
  // Raw long numeric IDs / account numbers (9+ consecutive digits)
  out = out.replace(/\b\d{9,20}\b/g, "[redacted-id]");
  return out.replace(/\u2014/g, " - ").trim();
}

export function saveOwnDraft(draft, storage = globalThis.localStorage) {
  if (!storage || !draft) return false;
  const q = String(draft.q || "");
  if (!q.trim()) {
    try { storage.removeItem(OWN_DRAFT_STORAGE_KEY); } catch {}
    return false;
  }
  const payload = {
    q: q.slice(0, 2000),
    lang: normLang(draft.lang),
    context: String(draft.context || "").slice(0, 400),
    nonNegotiables: Array.isArray(draft.nonNegotiables) ? draft.nonNegotiables.slice(0, 8) : [],
    failed: Boolean(draft.failed),
    updatedAt: Number(draft.updatedAt) || Date.now(),
  };
  try {
    storage.setItem(OWN_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadOwnDraft(storage = globalThis.localStorage) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(OWN_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !String(parsed.q || "").trim()) return null;
    return {
      q: String(parsed.q),
      lang: normLang(parsed.lang),
      context: String(parsed.context || ""),
      nonNegotiables: Array.isArray(parsed.nonNegotiables) ? parsed.nonNegotiables : [],
      failed: Boolean(parsed.failed),
      updatedAt: Number(parsed.updatedAt) || 0,
    };
  } catch {
    return null;
  }
}

export function clearOwnDraft(storage = globalThis.localStorage) {
  if (!storage) return;
  try { storage.removeItem(OWN_DRAFT_STORAGE_KEY); } catch {}
}

function formatSlugPart(raw, { capitalizeFirst = false } = {}) {
  const s = String(raw || "")
    .replace(/(\d+)_(\d+)/g, "$1-$2")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return "";
  return capitalizeFirst ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export function humanizeReceiptItemText(raw) {
  const input = String(raw || "").replace(/\u2014/g, " - ");
  if (!input) return "";
  // Preserve http(s) URLs untouched while humanizing key=value and snake_case tokens
  const urlSplit = /(https?:\/\/[^\s)]+)/gi;
  return input
    .split(urlSplit)
    .map((segment, idx) => {
      if (idx % 2 === 1) return segment;
      let out = segment.replace(/\b([a-z][a-z0-9_]*)=([a-z0-9_]+)\b/gi, (_, key, val) => {
        return `${formatSlugPart(key, { capitalizeFirst: true })}: ${formatSlugPart(val)}`;
      });
      out = out.replace(/\b([a-z0-9]+(?:_[a-z0-9]+)+)\b/gi, (tok) => formatSlugPart(tok));
      return out;
    })
    .join("")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function summarizeProfileAssumptions(run) {
  const prof = run?.profile;
  if (!prof || typeof prof !== "object") return [];
  const items = [];
  const add = (val) => {
    const s = humanizeReceiptItemText(String(val || "").trim());
    if (s && s !== "prefer not" && !items.includes(s)) items.push(s);
  };
  if (prof.have?.runwayBand) add(`runway: ${prof.have.runwayBand}`);
  if (prof.have?.networkStrength) add(`network: ${prof.have.networkStrength}`);
  if (Array.isArray(prof.have?.obligations)) prof.have.obligations.forEach(add);
  if (Array.isArray(prof.protect?.nonNegotiables)) prof.protect.nonNegotiables.forEach(add);
  if (prof.trade?.riskTolerance) add(`risk: ${prof.trade.riskTolerance}`);
  for (const [k, v] of Object.entries(prof)) {
    if (["_meta", "have", "protect", "trade", "gain", "profileNotes"].includes(k)) continue;
    if (typeof v === "string") add(`${k}: ${v}`);
  }
  return items.slice(0, 6);
}

export function buildDecisionReceiptModel(kase, run, receipt, lang) {
  const c = copyFor(lang);
  const rc = receipt || {};
  const gainItems = (rc.gain || []).slice(0, 3).map((g) => humanizeReceiptItemText(g.label + (g.magnitude ? ` (${g.magnitude})` : "")));
  const payItems = (rc.pay || []).slice(0, 3).map((p) => humanizeReceiptItemText(p.label + (p.estimate ? `: ${p.estimate}` : "")));
  const riskItems = []
    .concat((rc.risksOccurred || []).slice(0, 2).map((r) => humanizeReceiptItemText(r.label)))
    .concat((rc.risksRemaining || []).slice(0, 2).map((r) => humanizeReceiptItemText(r.label)));

  const unchosenPaths = (kase?.paths || []).filter((p) => p && p.id !== run?.pathId);
  const oppItems = unchosenPaths.slice(0, 3).map((p) => humanizeReceiptItemText(`${p.title}: ${p.summary || ""}`.trim()));
  const longItems = (rc.remains || []).slice(0, 2).map((rm) => humanizeReceiptItemText(rm.label + (rm.detail ? ` - ${rm.detail}` : "")));
  if (rc.unexpectedPrice?.description) {
    longItems.unshift(humanizeReceiptItemText(rc.unexpectedPrice.description));
  }

  const evidenceList = Array.isArray(kase?.evidence) ? kase.evidence : [];
  const sourcedPosts = evidenceList
    .filter((e) => e && (e.source_url || e.author_name || e.source_title))
    .slice(0, 3)
    .map((e) => ({
      title: String(e.source_title || e.claim || e.id || "Sourced post").replace(/\u2014/g, " - "),
      author: String(e.author_name || "").replace(/\u2014/g, " - "),
      url: String(e.source_url || ""),
    }));

  const assumptions = summarizeProfileAssumptions(run);

  return {
    signatureHeader: c.rcSig,
    badge: c.rcBadge,
    pillars: [
      { key: "gained", title: c.pGained, items: gainItems.length ? gainItems : [rc.headline || "Timeline completed"] },
      { key: "paid", title: c.pPaid, items: payItems.length ? payItems : ["Time and opportunity invested in this path"] },
      { key: "risk", title: c.pRisk, items: riskItems.length ? riskItems : ["Ongoing uncertainty remains open"] },
      { key: "opportunityCost", title: c.pOpp, items: oppItems.length ? oppItems : ["Alternative roads remain unplayed"] },
      { key: "longTerm", title: c.pLong, items: longItems.length ? longItems : ["Long-term effects depend on your next moves"] },
    ],
    provenance: {
      title: c.provTitle,
      community: {
        badge: c.prov1Badge,
        title: c.prov1Title,
        body: sourcedPosts.length ? fmt(c.prov1Body, { n: evidenceList.length }) : c.prov1Empty,
        posts: sourcedPosts,
      },
      dossier: {
        badge: c.prov2Badge,
        title: c.prov2Title,
        body: assumptions.length ? fmt(c.prov2Body, { items: assumptions.join(", ") }) : c.prov2Empty,
        assumptions,
      },
      simulation: {
        badge: c.prov3Badge,
        title: c.prov3Title,
        body: c.prov3Body,
      },
    },
  };
}

/**
 * Safely clones a sibling run from the scenario crossroads/start into vm.store.runs
 * without modifying or overwriting the completed run and its receipt.
 */
export function cloneBranchRunFromReceipt(vm, kase, completedRun, targetPathId = null) {
  if (!vm || !kase || !completedRun) return null;
  if (!vm.store || typeof vm.store !== "object") vm.store = {};
  if (!vm.store.runs || typeof vm.store.runs !== "object") vm.store.runs = {};

  const paths = Array.isArray(kase.paths) ? kase.paths : [];
  const altPath = (targetPathId && paths.find((p) => p.id === targetPathId))
    || paths.find((p) => p.id !== completedRun.pathId)
    || paths[0];
  if (!altPath) return null;

  const clonedProfile = completedRun.profile ? JSON.parse(JSON.stringify(completedRun.profile)) : {};
  let siblingRun = null;
  const E = typeof window !== "undefined" ? window.WhatIfEngine : null;
  if (E && typeof E.startRun === "function") {
    siblingRun = E.startRun(kase, altPath.id, clonedProfile, { mode: "branch_here", stress: Boolean(vm.stress) });
  } else {
    const startVars = {};
    for (const ind of (kase.indicators || [])) {
      startVars[ind.id] = (altPath.start && altPath.start[ind.id] !== undefined) ? altPath.start[ind.id] : (ind.start ?? 50);
    }
    siblingRun = {
      id: "r_clone_" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4),
      caseId: kase.id,
      pathId: altPath.id,
      eventId: altPath.start_event,
      status: "active",
      vars: Object.assign({}, startVars),
      startVars,
      history: [],
      flags: [],
      statusMap: {},
      delayedQueue: [],
      profile: clonedProfile,
    };
  }

  // Guarantee unique ID distinct from completedRun.id
  while (!siblingRun.id || siblingRun.id === completedRun.id || vm.store.runs[siblingRun.id]) {
    siblingRun.id = "r_clone_" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }
  siblingRun.clonedFrom = completedRun.id;
  siblingRun.updatedAt = Date.now();

  vm.store.runs[siblingRun.id] = siblingRun;
  if (typeof vm.save === "function") vm.save();

  const dest = `#/roads/${encodeURIComponent(kase.id)}`;
  if (typeof vm.go === "function") vm.go(dest);
  else if (typeof location !== "undefined") location.hash = dest;

  return siblingRun;
}

/**
 * Computes First Divergence Point and Top 3 Most Consequential Differences
 * across compared runs (or played run vs scenario paths), strictly neutral.
 */
export function buildCompareDivergenceDigest(kase, runs, lang) {
  const c = copyFor(lang);
  const list = Array.isArray(runs) ? runs.filter(Boolean) : [];
  const pathMap = Object.fromEntries((kase?.paths || []).map((p) => [p.id, p]));
  const indList = Array.isArray(kase?.indicators) ? kase.indicators : [];

  let firstDivergence = c.cmpNoSplitYet;
  if (list.length >= 2) {
    const [r1, r2] = list;
    if (r1.pathId !== r2.pathId) {
      const p1 = pathMap[r1.pathId]?.title || r1.pathId || "Path 1";
      const p2 = pathMap[r2.pathId]?.title || r2.pathId || "Path 2";
      firstDivergence = `Crossroads road selection: "${p1}" vs "${p2}".`;
    } else {
      const h1 = Array.isArray(r1.history) ? r1.history : [];
      const h2 = Array.isArray(r2.history) ? r2.history : [];
      const maxLen = Math.max(h1.length, h2.length);
      let splitStep = -1;
      for (let i = 0; i < maxLen; i++) {
        if (h1[i]?.choiceId !== h2[i]?.choiceId || h1[i]?.eventId !== h2[i]?.eventId) {
          splitStep = i;
          break;
        }
      }
      if (splitStep >= 0) {
        const c1 = h1[splitStep]?.choiceLabel || h1[splitStep]?.choiceId || "Branch A";
        const c2 = h2[splitStep]?.choiceLabel || h2[splitStep]?.choiceId || "Branch B";
        firstDivergence = `Step ${splitStep + 1}: "${c1}" vs "${c2}".`;
      } else {
        firstDivergence = `Same choices along "${pathMap[r1.pathId]?.title || r1.pathId}" with different world outcomes.`;
      }
    }
  } else if (list.length === 1 && (kase?.paths || []).length >= 2) {
    const r1 = list[0];
    const p1 = pathMap[r1.pathId]?.title || r1.pathId || "Played road";
    const alt = (kase.paths || []).find((p) => p.id !== r1.pathId);
    if (alt) {
      firstDivergence = `Crossroads road selection: played "${p1}" vs unplayed "${alt.title}".`;
    }
  }

  const topDifferences = [];
  if (list.length >= 2 && indList.length) {
    const scored = indList.map((ind) => {
      const vals = list.map((r) => {
        const sv = r.startVars?.[ind.id] ?? ind.start ?? 50;
        const ev = r.vars?.[ind.id] ?? sv;
        return {
          pathLabel: pathMap[r.pathId]?.title || r.pathId || r.id,
          finalVal: Number(ev),
          delta: Number(ev) - Number(sv),
        };
      });
      const finals = vals.map((v) => v.finalVal);
      const spread = Math.max(...finals) - Math.min(...finals);
      return {
        id: ind.id,
        label: sanitizeNeutralText(ind.label || ind.id),
        spread,
        vals,
      };
    });
    scored.sort((a, b) => b.spread - a.spread);
    for (const item of scored.slice(0, 3)) {
      topDifferences.push(item);
    }
  } else if (list.length === 1 && indList.length) {
    const r1 = list[0];
    const scored = indList.map((ind) => {
      const sv = Number(r1.startVars?.[ind.id] ?? ind.start ?? 50);
      const ev = Number(r1.vars?.[ind.id] ?? sv);
      const delta = ev - sv;
      return {
        id: ind.id,
        label: sanitizeNeutralText(ind.label || ind.id),
        spread: Math.abs(delta),
        vals: [
          { pathLabel: pathMap[r1.pathId]?.title || r1.pathId || "Run", finalVal: ev, delta },
          { pathLabel: "Baseline", finalVal: sv, delta: 0 },
        ],
      };
    });
    scored.sort((a, b) => b.spread - a.spread);
    for (const item of scored.slice(0, 3)) {
      topDifferences.push(item);
    }
  }

  return {
    title: sanitizeNeutralText(c.cmpTitle),
    neutralBadge: sanitizeNeutralText(c.cmpNeutral),
    firstDivergenceLabel: sanitizeNeutralText(c.cmpFirstSplit),
    firstDivergence: sanitizeNeutralText(firstDivergence),
    topDiffsLabel: sanitizeNeutralText(c.cmpTopDiffs),
    topDifferences,
  };
}

function ensureStylesheet(doc = document) {
  if (!doc || !doc.head) return;
  const href = new URL("./tm_modern.css", import.meta.url).href;
  if (doc.querySelector(`link[data-wi3-tm-css="1"], link[href="${href}"]`)) return;
  const link = doc.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.wi3TmCss = "1";
  doc.head.appendChild(link);
}

function el(doc, tag, cls, attrs = {}) {
  const node = doc.createElement(tag);
  if (cls) node.className = cls;
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null) continue;
    if (k === "text") node.textContent = String(v);
    else node.setAttribute(k, String(v));
  }
  return node;
}

const activeInstances = new WeakMap();

/**
 * Idempotent reactive progressive-enhancement controller for Mode 1 Time Machine.
 * Observes vm.route & DOM updates without breaking Alpine bindings or protected selectors.
 */
export function mountTimeMachineModernizer(vm, options = {}) {
  if (!vm || typeof document === "undefined") {
    return { sync() {}, unmount() {} };
  }

  const existing = activeInstances.get(vm);
  if (existing) {
    existing.updateOptions(options);
    existing.sync();
    return existing.handle;
  }

  const doc = options.document || document;
  const storage = options.storage || globalThis.localStorage;
  ensureStylesheet(doc);

  let opts = Object.assign({}, options);
  let destroyed = false;
  let scheduled = false;
  let ownBannerDismissed = false;

  function renderQuestionBanner() {
    const routeName = vm.route?.name;
    // Never mount a single-scenario banner on directory routes (#/explore, #/world1)
    if (!["scenario", "setup", "roads"].includes(routeName)) {
      doc.querySelectorAll?.("[data-wi3-tm-question]")?.forEach?.((n) => n.remove());
      return;
    }
    const lang = normLang(vm.lang);
    const c = copyFor(lang);

    const kase = vm.kase || (vm.route?.id && typeof vm.caseById === "function" ? vm.caseById(vm.route.id) : null);
    const caseId = kase?.id || vm.route?.id || null;
    const host =
      doc.querySelector(".ed-detail-hero .wrap") ||
      doc.querySelector(".ed-stakes-sec .wrap") ||
      doc.querySelector(".roads-wrap") ||
      doc.querySelector("main .wrap:not(.wi3-create)");
    const insertBefore = null;
    if (!host || !caseId) {
      doc.querySelectorAll?.("[data-wi3-tm-question]")?.forEach?.((n) => n.remove());
      return;
    }

    doc.querySelectorAll?.("[data-wi3-tm-question]")?.forEach?.((n) => {
      if (n.parentElement !== host) n.remove();
    });

    const sig = `${routeName}|${caseId}|${lang}`;
    const prev = host.querySelector('[data-wi3-tm-question]');
    if (prev && prev.dataset.wi3Sig === sig) return;
    if (prev) prev.remove();

    const stakes = getQuestionFirstStakes(caseId, lang, kase);
    const banner = el(doc, "aside", "wi3-tm-question-banner", {
      "data-wi3-tm-root": "1",
      "data-wi3-tm-question": caseId,
      "data-wi3-sig": sig,
      "aria-label": c.qKicker,
    });

    const head = el(doc, "div", "wi3-tm-q-kicker-row");
    head.appendChild(el(doc, "span", "wi3-tm-q-kicker", { text: c.qKicker }));
    head.appendChild(el(doc, "span", "wi3-tm-q-time", { text: fmt(c.qTime, { m: stakes.minutes }) }));
    banner.appendChild(head);

    banner.appendChild(el(doc, "p", "wi3-tm-q-title", { text: stakes.question }));
    const sac = el(doc, "p", "wi3-tm-q-sacrifice");
    sac.appendChild(el(doc, "strong", "", { text: c.qSacrificePrefix + " " }));
    sac.appendChild(doc.createTextNode(stakes.sacrifice));
    banner.appendChild(sac);

    if (insertBefore && insertBefore.parentElement === host) {
      host.insertBefore(banner, insertBefore);
    } else {
      host.appendChild(banner);
    }
  }

  function renderDecisionReceipt() {
    const shell = doc.querySelector(".receipt-shell");
    if (!shell) return;
    const run = vm.run;
    const kase = vm.kase;
    if (!run || !kase) return;
    const lang = normLang(kase.custom ? kase.lang : vm.lang);
    const c = copyFor(lang);
    const sig = `${kase.id}|${run.id}|${run.status}|${lang}|${(run.history || []).length}`;
    const prev = shell.querySelector('[data-wi3-decision-receipt]');
    if (prev && prev.dataset.wi3Sig === sig) return;
    if (prev) prev.remove();

    const receipt = typeof vm.activePriceReceipt === "function"
      ? vm.activePriceReceipt()
      : (typeof window !== "undefined" && window.WhatIfEngine?.buildPriceReceipt
        ? window.WhatIfEngine.buildPriceReceipt(kase, run, { lang })
        : null);
    const model = buildDecisionReceiptModel(kase, run, receipt, lang);

    const wrap = el(doc, "section", "wi3-tm-receipt", {
      "data-wi3-tm-root": "1",
      "data-wi3-decision-receipt": run.id,
      "data-wi3-sig": sig,
      "aria-label": model.badge,
    });

    const head = el(doc, "div", "wi3-tm-receipt-head");
    head.appendChild(el(doc, "h4", "wi3-tm-receipt-sig", { text: model.signatureHeader }));
    head.appendChild(el(doc, "span", "wi3-tm-receipt-badge", { text: model.badge }));
    wrap.appendChild(head);

    const grid = el(doc, "div", "wi3-tm-pillars");
    for (const pillar of model.pillars) {
      const card = el(doc, "article", "wi3-tm-pillar", { "data-pillar": pillar.key });
      card.appendChild(el(doc, "span", "wi3-tm-pillar-label", { text: pillar.title }));
      const ul = el(doc, "ul", "wi3-tm-pillar-list");
      for (const item of pillar.items) {
        ul.appendChild(el(doc, "li", "", { text: String(item).replace(/\u2014/g, " - ") }));
      }
      card.appendChild(ul);
      grid.appendChild(card);
    }
    wrap.appendChild(grid);

    // 3-Tier Epistemic Provenance Key
    const prov = el(doc, "div", "wi3-tm-provenance", { "data-wi3-provenance-key": "3-tier" });
    prov.appendChild(el(doc, "p", "wi3-tm-prov-title", { text: model.provenance.title }));
    const pGrid = el(doc, "div", "wi3-tm-prov-grid");

    const t1 = el(doc, "div", "wi3-tm-prov-tier", { "data-tier": "community" });
    t1.appendChild(el(doc, "span", "wi3-tm-prov-badge", {
      "data-prov-tone": "sourced",
      text: model.provenance.community.badge,
    }));
    t1.appendChild(el(doc, "strong", "", { text: model.provenance.community.title }));
    t1.appendChild(el(doc, "span", "wi3-tm-prov-body", { text: model.provenance.community.body }));
    if (model.provenance.community.posts.length) {
      const links = el(doc, "div", "wi3-tm-prov-links");
      for (const post of model.provenance.community.posts) {
        if (post.url) {
          links.appendChild(el(doc, "a", "wi3-tm-prov-link", {
            href: post.url,
            target: "_blank",
            rel: "noopener noreferrer",
            text: post.author ? `${post.author}` : post.title,
          }));
        }
      }
      t1.appendChild(links);
    }
    pGrid.appendChild(t1);

    const t2 = el(doc, "div", "wi3-tm-prov-tier", { "data-tier": "dossier" });
    t2.appendChild(el(doc, "span", "wi3-tm-prov-badge", {
      "data-prov-tone": "synthesis",
      text: model.provenance.dossier.badge,
    }));
    t2.appendChild(el(doc, "strong", "", { text: model.provenance.dossier.title }));
    t2.appendChild(el(doc, "span", "wi3-tm-prov-body", { text: model.provenance.dossier.body }));
    pGrid.appendChild(t2);

    const t3 = el(doc, "div", "wi3-tm-prov-tier", { "data-tier": "simulation" });
    t3.appendChild(el(doc, "span", "wi3-tm-prov-badge", {
      "data-prov-tone": "simulation",
      text: model.provenance.simulation.badge,
    }));
    t3.appendChild(el(doc, "strong", "", { text: model.provenance.simulation.title }));
    t3.appendChild(el(doc, "span", "wi3-tm-prov-body", { text: model.provenance.simulation.body }));
    pGrid.appendChild(t3);

    prov.appendChild(pGrid);
    wrap.appendChild(prov);

    // Actions: Clone Branch + Optional Play With Friends (Lane G slot)
    const actions = el(doc, "div", "wi3-tm-receipt-actions");
    const cloneBtn = el(doc, "button", "wi3-tm-btn wi3-tm-btn-primary", {
      type: "button",
      "data-wi3-clone-branch": kase.id,
      text: c.cloneBtn,
    });
    cloneBtn.addEventListener("click", () => {
      cloneBranchRunFromReceipt(vm, kase, run);
    });
    actions.appendChild(cloneBtn);

    const shareBtn = el(doc, "button", "wi3-tm-btn wi3-tm-btn-secondary", {
      type: "button",
      "data-wi3-share-friends": kase.id,
      text: c.shareFriendsBtn,
    });
    shareBtn.addEventListener("click", () => {
      if (typeof opts.onOpenShareCard === "function") {
        opts.onOpenShareCard({ kase, run, receipt, model });
      } else {
        window.dispatchEvent(new CustomEvent("wi3:open-share-card", {
          detail: { caseId: kase.id, runId: run.id, receipt, model },
        }));
      }
    });
    actions.appendChild(shareBtn);
    wrap.appendChild(actions);

    // Dedicated Cross-Mode W2 Recommendations slot
    const crossSlot = el(doc, "div", "wi3-tm-crossmode-slot", { "data-wi3-cross-mode-slot": kase.id });
    if (typeof opts.renderCrossModeSlot === "function") {
      try {
        opts.renderCrossModeSlot(crossSlot, { kase, run, receipt, model, lang });
      } catch {}
    }
    wrap.appendChild(crossSlot);

    const anchor = shell.querySelector(".rc-sim-note") || shell.querySelector(".receipt-masthead");
    if (anchor && anchor.parentElement === shell) {
      anchor.insertAdjacentElement("afterend", wrap);
    } else {
      shell.prepend(wrap);
    }
  }

  function renderCompareDigest() {
    if (vm.route?.name !== "compare" || !vm.kase) return;
    const grid = doc.querySelector(".cmp-paths-grid");
    const host = grid?.parentElement || doc.querySelector(".cmp-paths-wrap");
    if (!host) return;

    const kase = vm.kase;
    const lang = normLang(kase.custom ? kase.lang : vm.lang);
    const runs = (typeof vm.cmpRuns === "function" && vm.cmpRuns().length)
      ? vm.cmpRuns()
      : (typeof vm.runsOf === "function" ? vm.runsOf(kase.id) : Object.values(vm.store?.runs || {}).filter((r) => r && r.caseId === kase.id));
    const sig = `${kase.id}|${lang}|${runs.map((r) => `${r.id}:${(r.history || []).length}`).join(",")}`;
    const prev = host.querySelector('[data-wi3-compare-digest]');
    if (prev && prev.dataset.wi3Sig === sig) return;
    if (prev) prev.remove();

    const digest = buildCompareDivergenceDigest(kase, runs, lang);
    const box = el(doc, "section", "wi3-tm-compare-digest", {
      "data-wi3-tm-root": "1",
      "data-wi3-compare-digest": kase.id,
      "data-wi3-sig": sig,
      "aria-label": digest.title,
    });

    const head = el(doc, "div", "wi3-tm-cmp-head");
    head.appendChild(el(doc, "h3", "wi3-tm-cmp-title", { text: digest.title }));
    head.appendChild(el(doc, "span", "wi3-tm-cmp-neutral", { text: digest.neutralBadge }));
    box.appendChild(head);

    const split = el(doc, "div", "wi3-tm-cmp-split");
    split.appendChild(el(doc, "strong", "", { text: digest.firstDivergenceLabel + " " }));
    split.appendChild(doc.createTextNode(digest.firstDivergence));
    box.appendChild(split);

    if (digest.topDifferences.length) {
      const diffs = el(doc, "div", "wi3-tm-cmp-diffs");
      for (const diff of digest.topDifferences) {
        const card = el(doc, "article", "wi3-tm-cmp-diff-card");
        card.appendChild(el(doc, "strong", "", { text: diff.label }));
        const vals = el(doc, "div", "wi3-tm-cmp-diff-vals");
        for (const v of diff.vals) {
          const sign = v.delta > 0 ? `+${v.delta}` : String(v.delta);
          vals.appendChild(el(doc, "span", "wi3-tm-cmp-pill", {
            text: `${v.pathLabel}: ${v.finalVal} (${sign})`,
          }));
        }
        card.appendChild(vals);
        diffs.appendChild(card);
      }
      box.appendChild(diffs);
    }

    if (grid && grid.parentElement === host) {
      host.insertBefore(box, grid);
    } else {
      host.prepend(box);
    }
  }

  function renderOwnEnhancements() {
    if (vm.route?.name !== "own") return;
    const textarea = doc.getElementById("ownq");
    const form = textarea?.closest("form");
    if (!textarea || !form) return;

    const uiLang = normLang(vm.own?.lang || vm.lang);
    const c = copyFor(uiLang);

    // Bind draft auto-save once per textarea DOM instance
    if (!textarea.dataset.wi3DraftBound) {
      textarea.dataset.wi3DraftBound = "1";
      textarea.addEventListener("input", () => {
        saveOwnDraft({
          q: textarea.value,
          lang: vm.own?.lang || vm.lang,
          nonNegotiables: vm.own?.nonNegotiables || [],
          failed: Boolean(vm.own?.err),
        }, storage);
        updateOwnAssumptionsBox(form);
      });
    }

    // Persist failure flag if network error happened
    if (vm.own?.err && vm.own?.q) {
      saveOwnDraft({
        q: vm.own.q,
        lang: vm.own.lang || vm.lang,
        nonNegotiables: vm.own.nonNegotiables || [],
        failed: true,
      }, storage);
    }

    // 1. Draft Recovery Banner
    const savedDraft = loadOwnDraft(storage);
    const curQ = String(vm.own?.q || textarea.value || "").trim();
    const shouldShowRecovery = Boolean(
      savedDraft
      && !ownBannerDismissed
      && (savedDraft.q.trim() !== curQ || savedDraft.failed || Boolean(vm.own?.err))
    );
    let banner = form.querySelector('[data-wi3-own-draft-banner]');
    if (shouldShowRecovery) {
      if (!banner) {
        banner = el(doc, "div", "wi3-tm-own-banner", {
          "data-wi3-tm-root": "1",
          "data-wi3-own-draft-banner": "1",
          role: "status",
        });
        form.prepend(banner);
      }
      banner.textContent = "";
      banner.appendChild(el(doc, "span", "", { text: c.ownRestoreMsg }));
      const acts = el(doc, "div", "wi3-tm-own-banner-actions");

      const restoreBtn = el(doc, "button", "wi3-tm-btn wi3-tm-btn-primary", {
        type: "button",
        "data-wi3-own-restore": "1",
        text: c.ownRestoreBtn,
      });
      restoreBtn.addEventListener("click", () => {
        const d = loadOwnDraft(storage);
        if (d) {
          if (vm.own) {
            vm.own.q = d.q;
            vm.own.lang = d.lang;
            if (Array.isArray(d.nonNegotiables)) vm.own.nonNegotiables = d.nonNegotiables.slice();
            vm.own.err = "";
          }
          textarea.value = d.q;
          textarea.dispatchEvent(new Event("input", { bubbles: true }));
        }
        ownBannerDismissed = true;
        banner.remove();
        updateOwnAssumptionsBox(form);
      });
      acts.appendChild(restoreBtn);

      if (savedDraft.failed || vm.own?.err) {
        const retryBtn = el(doc, "button", "wi3-tm-btn wi3-tm-btn-secondary", {
          type: "button",
          "data-wi3-own-retry": "1",
          text: c.ownRetryBtn,
        });
        retryBtn.addEventListener("click", () => {
          if (vm.own) vm.own.err = "";
          if (typeof vm.buildOwn === "function") vm.buildOwn();
        });
        acts.appendChild(retryBtn);
      }

      const discardBtn = el(doc, "button", "wi3-tm-btn wi3-tm-btn-ghost", {
        type: "button",
        "data-wi3-own-discard": "1",
        text: c.ownDiscardBtn,
      });
      discardBtn.addEventListener("click", () => {
        clearOwnDraft(storage);
        ownBannerDismissed = true;
        banner.remove();
      });
      acts.appendChild(discardBtn);

      banner.appendChild(acts);
    } else if (banner) {
      banner.remove();
    }

    // 2. 4-Language Editable Starter Dilemma Chips
    const chipsSig = `chips|${uiLang}`;
    let chipsBox = form.querySelector('[data-wi3-own-chips]');
    if (!chipsBox || chipsBox.dataset.wi3Sig !== chipsSig) {
      if (chipsBox) chipsBox.remove();
      chipsBox = el(doc, "div", "wi3-tm-own-chips-box", {
        "data-wi3-tm-root": "1",
        "data-wi3-own-chips": uiLang,
        "data-wi3-sig": chipsSig,
      });
      const head = el(doc, "div", "wi3-tm-own-chips-head");
      head.appendChild(el(doc, "span", "", { text: c.ownChipsTitle }));
      chipsBox.appendChild(head);

      const list = el(doc, "div", "wi3-tm-own-chips-list");
      const examples = OWN_EXAMPLE_CHIPS[uiLang] || OWN_EXAMPLE_CHIPS.en;
      examples.forEach((promptText, idx) => {
        const chip = el(doc, "button", "wi3-tm-own-chip", {
          type: "button",
          "data-wi3-own-chip": String(idx),
          text: promptText,
        });
        chip.addEventListener("click", () => {
          if (vm.own) vm.own.q = promptText;
          textarea.value = promptText;
          textarea.dispatchEvent(new Event("input", { bubbles: true }));
          textarea.focus();
        });
        list.appendChild(chip);
      });
      chipsBox.appendChild(list);
      const charBar = form.querySelector(".char-bar");
      if (charBar) charBar.insertAdjacentElement("afterend", chipsBox);
      else textarea.insertAdjacentElement("afterend", chipsBox);
    }

    // 3. Pre-Start Assumption Review Summary + Private-by-Default Notice
    updateOwnAssumptionsBox(form);
  }

  function updateOwnAssumptionsBox(form) {
    const textarea = doc.getElementById("ownq");
    if (!form || !textarea) return;
    const uiLang = normLang(vm.own?.lang || vm.lang);
    const c = copyFor(uiLang);
    const qText = String(vm.own?.q || textarea.value || "").trim();
    const nns = Array.isArray(vm.own?.nonNegotiables) ? vm.own.nonNegotiables : [];
    const words = qText ? qText.split(/\s+/).filter(Boolean).length : 0;

    let box = form.querySelector('[data-wi3-own-assumptions]');
    if (!box) {
      box = el(doc, "div", "wi3-tm-own-assumptions", {
        "data-wi3-tm-root": "1",
        "data-wi3-own-assumptions": "1",
      });
      const chipsBox = form.querySelector('[data-wi3-own-chips]');
      if (chipsBox) chipsBox.insertAdjacentElement("afterend", box);
      else textarea.insertAdjacentElement("afterend", box);
    }

    box.textContent = "";
    const top = el(doc, "div", "wi3-tm-own-assumptions-top");
    top.appendChild(el(doc, "strong", "", { text: c.ownAssumeTitle }));
    top.appendChild(el(doc, "span", "wi3-tm-privacy-badge", {
      "data-wi3-private-badge": "1",
      text: c.ownPrivateBadge,
    }));
    box.appendChild(top);

    const summaryText = qText
      ? fmt(c.ownAssumeSummary, {
        lang: uiLang.toUpperCase(),
        nn: nns.length ? nns.map((x) => String(x).replace(/_/g, " ")).join(", ") : c.ownNoGuardrails,
        words,
      })
      : c.ownAssumeEmpty;
    box.appendChild(el(doc, "div", "", { text: summaryText }));

    if (qText) {
      const redacted = redactOwnSharePreview(qText);
      const prevEl = el(doc, "div", "wi3-tm-redact-preview", { "data-wi3-redacted-preview": "1" });
      prevEl.appendChild(el(doc, "strong", "", { text: c.ownRedactTitle + " " }));
      prevEl.appendChild(doc.createTextNode(redacted));
      box.appendChild(prevEl);
    }
  }

  function isElementVisible(node) {
    if (!node) return false;
    if (node.hidden) return false;
    if (node.style && node.style.display === "none") return false;
    const view = node.ownerDocument?.defaultView;
    if (view && typeof view.getComputedStyle === "function") {
      try {
        const cs = view.getComputedStyle(node);
        if (cs && (cs.display === "none" || cs.visibility === "hidden")) return false;
      } catch {}
    }
    return true;
  }

  function syncEndedOverlayState() {
    const overlays = doc.querySelectorAll(".play3d-overlay");
    if (!overlays.length) return;
    const isPlayRoute = vm.route?.name === "play";
    const isEndedRun = vm.run?.status === "ended";
    for (const overlay of overlays) {
      const endReceipt = overlay.querySelector(".end .receipt-shell");
      const endSection = endReceipt?.closest(".end");
      const activeChoice = overlay.querySelector(".choice");
      const hasVisibleChoice = Boolean(activeChoice && isElementVisible(activeChoice));
      const hasVisibleReceipt = Boolean(
        endReceipt
        && isElementVisible(endReceipt)
        && (!endSection || isElementVisible(endSection))
      );
      const shouldExpand = Boolean(isPlayRoute && isEndedRun && hasVisibleReceipt && !hasVisibleChoice);
      if (shouldExpand) {
        if (overlay.getAttribute("data-wi3-tm-ended") !== "true") {
          overlay.setAttribute("data-wi3-tm-ended", "true");
        }
      } else if (overlay.hasAttribute("data-wi3-tm-ended")) {
        overlay.removeAttribute("data-wi3-tm-ended");
      }
    }
  }

  function sync() {
    if (destroyed) return;
    renderQuestionBanner();
    renderDecisionReceipt();
    syncEndedOverlayState();
    renderCompareDigest();
    renderOwnEnhancements();
  }

  function scheduleSync() {
    if (destroyed || scheduled) return;
    scheduled = true;
    const run = () => {
      scheduled = false;
      sync();
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(run);
    else setTimeout(run, 16);
  }

  const onHashChange = () => {
    ownBannerDismissed = false;
    doc.querySelectorAll('.play3d-overlay[data-wi3-tm-ended]').forEach((n) => {
      n.removeAttribute("data-wi3-tm-ended");
    });
    scheduleSync();
  };

  let observer = null;
  if (typeof MutationObserver !== "undefined") {
    observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        const target = m.target && m.target.nodeType === 1 ? m.target : m.target?.parentElement;
        if (target && target.closest && target.closest('[data-wi3-tm-root]')) continue;
        scheduleSync();
        return;
      }
    });
    const observeRoot = doc.getElementById("main") || doc.body;
    if (observeRoot) observer.observe(observeRoot, { childList: true, subtree: true });
  }

  if (typeof window !== "undefined") {
    window.addEventListener("hashchange", onHashChange);
  }

  const handle = {
    sync,
    unmount() {
      destroyed = true;
      if (observer) observer.disconnect();
      if (typeof window !== "undefined") window.removeEventListener("hashchange", onHashChange);
      doc.querySelectorAll('.play3d-overlay[data-wi3-tm-ended]').forEach((n) => {
        n.removeAttribute("data-wi3-tm-ended");
      });
      doc.querySelectorAll('[data-wi3-tm-root]').forEach((n) => n.remove());
      activeInstances.delete(vm);
    },
  };

  activeInstances.set(vm, {
    handle,
    sync,
    updateOptions(nextOpts) {
      opts = Object.assign({}, opts, nextOpts || {});
    },
  });

  sync();
  return handle;
}
