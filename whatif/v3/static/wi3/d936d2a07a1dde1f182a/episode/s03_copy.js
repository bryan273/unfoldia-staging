// Story 03 interface copy in VI / EN / ZH / ID. Story text itself comes from
// the Slice A locale tables; this file only covers chrome. Zero em-dashes.
const rows = {
  //                    en, zh, vi, id
  Chapter: ["Chapter {n}", "第 {n} 章", "Chương {n}", "Bab {n}"],
  Continue: ["Continue", "继续", "Tiếp tục", "Lanjut"],
  Bonds: ["Bonds", "关系", "Quan hệ", "Ikatan"],
  Gallery: ["CG Gallery", "CG 画廊", "Thư viện CG", "Galeri CG"],
  Settings: ["Settings", "设置", "Cài đặt", "Pengaturan"],
  Language: ["Language", "语言", "Ngôn ngữ", "Bahasa"],
  Pause: ["Pause", "暂停", "Tạm dừng", "Jeda"],
  Resume: ["Resume", "继续", "Tiếp tục", "Lanjutkan"],
  Exit: ["Exit & Save", "保存并退出", "Lưu và thoát", "Simpan & keluar"],
  Close: ["Close", "关闭", "Đóng", "Tutup"],
  Cancel: ["Cancel", "取消", "Hủy", "Batal"],
  Retry: ["Retry", "重试", "Thử lại", "Coba lagi"],
  Back: ["Back to library", "返回书库", "Về thư viện", "Kembali ke pustaka"],
  Saved: ["Saved on this device", "已保存在本机", "Đã lưu trên thiết bị", "Tersimpan di perangkat ini"],
  Narration: ["Narration", "旁白", "Dẫn truyện", "Narasi"],
  You: ["You", "你", "Bạn", "Kamu"],
  Restored: ["Restored", "已复原", "Đã phục hồi", "Dipulihkan"],
  Credibility: ["Credibility", "可信度", "Độ tin cậy", "Kredibilitas"],
  Public_Image: ["Reputation", "声望", "Danh tiếng", "Reputasi"],
  MC_Fatigue: ["Fatigue", "疲劳", "Mệt mỏi", "Kelelahan"],
  Safety: ["Safety", "安全", "An toàn", "Keselamatan"],
  Rebuttals: ["Rebuttals", "反驳", "Phản bác", "Sanggahan"],
  "Scene art": ["Bonus scene", "特别画面", "Cảnh đặc biệt", "Adegan bonus"],
  "Choose": ["Choose", "选择", "Chọn", "Pilih"],
  Court_Power: ["Court Power", "朝堂权势", "Quyền lực triều đình", "Kuasa Istana"],
  Truth_Progress: ["Truth Progress", "真相进度", "Tiến độ sự thật", "Kemajuan Kebenaran"],
  Affection: ["Affection", "好感", "Tình cảm", "Kasih"],
  Trust: ["Trust", "信任", "Tin tưởng", "Percaya"],
  Suspicion: ["Suspicion", "怀疑", "Nghi ngờ", "Curiga"],
  Respect: ["Respect", "敬重", "Tôn trọng", "Hormat"],
  Tension: ["Tension", "紧张", "Căng thẳng", "Ketegangan"],
  Route: ["Route", "路线", "Tuyến", "Jalur"],
  EMPEROR_CO_RULE: ["Co-Rule with the Emperor", "与帝王共治", "Đồng trị cùng Hoàng đế", "Memerintah Bersama Kaisar"],
  GENERAL_NORTHERN_CAMPAIGN: ["The General's Northern Campaign", "随将军北伐", "Bắc chinh cùng Tướng quân", "Kampanye Utara Sang Jenderal"],
  BECOME_EMPRESS: ["Rule as Empress", "自立为后", "Trở thành Hoàng hậu", "Menjadi Permaisuri"],
  "Route locked": ["Route locked: {route}", "路线已锁定：{route}", "Đã khóa tuyến: {route}", "Jalur terkunci: {route}"],
  // MC selector
  "Who wakes in the palace?": ["Who wakes in the palace?", "谁在宫中醒来？", "Ai thức giấc trong cung?", "Siapa yang terbangun di istana?"],
  "Choose your look. The six court figures keep their own routes.": [
    "Choose your look. The six court figures keep their own routes.",
    "选择你的样貌。六位宫廷人物各有独立路线。",
    "Chọn diện mạo của bạn. Sáu nhân vật trong cung vẫn giữ tuyến riêng.",
    "Pilih penampilanmu. Enam tokoh istana tetap punya jalur masing-masing.",
  ],
  Female: ["Female", "女性", "Nữ", "Perempuan"],
  Male: ["Male", "男性", "Nam", "Laki-laki"],
  "Your name (optional)": ["Your name (optional)", "你的名字（可选）", "Tên của bạn (không bắt buộc)", "Namamu (opsional)"],
  "Begin Chapter 1": ["Begin Chapter 1", "开始第 1 章", "Bắt đầu chương 1", "Mulai Bab 1"],
  "Portrait coming soon": ["Portrait coming soon", "立绘即将上线", "Chân dung sắp ra mắt", "Potret segera hadir"],
  "Choose a look to begin.": ["Choose a look to begin.", "请先选择一个样貌。", "Hãy chọn một diện mạo để bắt đầu.", "Pilih penampilan untuk mulai."],
  // Economy
  "Coin choice": ["Coin choice", "金币选项", "Lựa chọn xu", "Pilihan koin"],
  "{n} coins": ["{n} coins", "{n} 金币", "{n} xu", "{n} koin"],
  "Free path": ["Free path", "免费路线", "Lối miễn phí", "Jalur gratis"],
  "Unlocks {cg}": ["Unlocks {cg}", "解锁 {cg}", "Mở khóa {cg}", "Membuka {cg}"],
  "Confirm coin choice": ["Confirm coin choice", "确认金币选项", "Xác nhận lựa chọn xu", "Konfirmasi pilihan koin"],
  "Spend {n} coins on this choice? Balance after: {after}.": [
    "Spend {n} coins on this choice? Balance after: {after}.",
    "为此选项花费 {n} 金币？剩余：{after}。",
    "Dùng {n} xu cho lựa chọn này? Số dư còn lại: {after}.",
    "Pakai {n} koin untuk pilihan ini? Saldo tersisa: {after}.",
  ],
  "The free paths stay open and lead to a full ending.": [
    "The free paths stay open and lead to a full ending.",
    "免费路线始终开放，同样通往完整结局。",
    "Các lối miễn phí luôn mở và dẫn tới một kết thúc trọn vẹn.",
    "Jalur gratis tetap terbuka dan menuju akhir yang utuh.",
  ],
  "Spend {n} coins": ["Spend {n} coins", "花费 {n} 金币", "Dùng {n} xu", "Pakai {n} koin"],
  "Not enough coins.": ["Not enough coins.", "金币不足。", "Không đủ xu.", "Koin tidak cukup."],
  "Balance {n}": ["{n} coins", "{n} 金币", "{n} xu", "{n} koin"],
  "Receipt saved": ["Receipt saved · -{n} coins", "已保存收据 · -{n} 金币", "Đã lưu biên nhận · -{n} xu", "Struk tersimpan · -{n} koin"],
  "Chapter complete": ["Chapter complete", "本章完成", "Hoàn thành chương", "Bab selesai"],
  "Next chapter": ["Next chapter", "下一章", "Chương sau", "Bab berikutnya"],
  "Free chapters today: {n} of {m}": [
    "Free chapters today: {n} of {m}",
    "今日免费章节：{n} / {m}",
    "Chương miễn phí hôm nay: {n} / {m}",
    "Bab gratis hari ini: {n} dari {m}",
  ],
  "Open free": ["Open free (uses 1 of today's {m})", "免费开启（使用今日 {m} 次中的 1 次）", "Mở miễn phí (dùng 1 trong {m} lượt hôm nay)", "Buka gratis (pakai 1 dari {m} hari ini)"],
  "Unlock now for {n} coins": ["Unlock now for {n} coins", "用 {n} 金币立即解锁", "Mở ngay với {n} xu", "Buka sekarang dengan {n} koin"],
  "Today's free chapters are used. Come back after midnight or read ahead with coins.": [
    "Today's free chapters are used. Come back after midnight or read ahead with coins.",
    "今日免费章节已用完。午夜后再来，或用金币提前阅读。",
    "Đã dùng hết chương miễn phí hôm nay. Quay lại sau nửa đêm hoặc dùng xu để đọc trước.",
    "Bab gratis hari ini sudah habis. Kembali setelah tengah malam atau baca lebih dulu dengan koin.",
  ],
  "Demo coins stay on this device.": [
    "Demo coins stay on this device. They cannot be bought, sold or transferred.",
    "体验币仅保存在此设备上，不能购买、出售或转让。",
    "Xu thử chỉ lưu trên thiết bị này, không thể mua, bán hay chuyển nhượng.",
    "Koin demo hanya ada di perangkat ini dan tidak bisa dibeli, dijual, atau dipindahkan.",
  ],
  "The end": ["The story is complete", "故事已完结", "Câu chuyện đã khép lại", "Kisah telah selesai"],
  "Play again": ["Play again", "再玩一次", "Chơi lại", "Main lagi"],
  // Gameplay modals
  "Time left": ["Time left", "剩余时间", "Thời gian còn lại", "Sisa waktu"],
  "Choose quickly": ["Choose before the bar runs out.", "在时间条耗尽前做出选择。", "Hãy chọn trước khi thanh thời gian cạn.", "Pilih sebelum waktunya habis."],
  "The moment passes.": ["The moment passes.", "时机已逝。", "Khoảnh khắc đã trôi qua.", "Kesempatan berlalu."],
  "Present evidence": ["Present evidence", "呈上证据", "Trình bằng chứng", "Ajukan bukti"],
  "Select every piece that proves it.": [
    "Select every piece that proves it.",
    "选出所有能证明此事的证据。",
    "Chọn mọi bằng chứng chứng minh điều đó.",
    "Pilih setiap bukti yang membuktikannya.",
  ],
  Inspect: ["Inspect", "查看", "Xem xét", "Periksa"],
  Selected: ["Selected", "已选", "Đã chọn", "Dipilih"],
  "Commit route": ["Commit to this route", "确定这条路线", "Chọn tuyến này", "Pilih jalur ini"],
  "Choose a position on the map.": ["Choose a position on the map.", "在地图上选择一个位置。", "Chọn một vị trí trên bản đồ.", "Pilih posisi di peta."],
  Success: ["It holds.", "成功了。", "Thành công.", "Berhasil."],
  Partial: ["Most of the court believes you.", "大多数人已信以为真。", "Phần lớn triều thần đã tin bạn.", "Sebagian besar istana memercayaimu."],
  Fail: ["Not quite. The story goes on.", "差了一点，故事继续。", "Chưa đúng. Câu chuyện vẫn tiếp diễn.", "Belum tepat. Kisah berlanjut."],
  Locked: ["Locked", "未解锁", "Chưa mở", "Terkunci"],
  "{n} of {m} unlocked": ["{n} of {m} unlocked", "已解锁 {n} / {m}", "Đã mở {n} / {m}", "{n} dari {m} terbuka"],
  "Story data unavailable": [
    "The palace is still being prepared. Story 03 chapters arrive soon.",
    "宫殿仍在筹备中，第三个故事的章节即将上线。",
    "Cung điện vẫn đang được chuẩn bị. Các chương của Truyện 03 sắp ra mắt.",
    "Istana masih disiapkan. Bab Cerita 03 segera hadir.",
  ],
  "Could not save": ["Could not save. Your place is unchanged.", "未能保存，进度没有改变。", "Không lưu được. Vị trí của bạn giữ nguyên.", "Gagal menyimpan. Posisimu tidak berubah."],
  Featured: ["Flagship story", "旗舰故事", "Truyện chủ lực", "Cerita unggulan"],
  "22 chapters": ["22 chapters · 3 endings", "22 章 · 3 个结局", "22 chương · 3 kết thúc", "22 bab · 3 akhir"],
  "Enter the palace": ["Enter the palace", "进入宫殿", "Vào cung", "Masuk istana"],
  "Continue Chapter {n}": ["Continue Chapter {n}", "继续第 {n} 章", "Tiếp tục chương {n}", "Lanjutkan Bab {n}"],
  "Meet the court": ["Meet the court", "宫廷人物", "Gặp gỡ triều đình", "Kenali istana"],
  Story: ["Story", "故事", "Truyện", "Cerita"],
  Mute: ["Mute sound", "静音", "Tắt âm thanh", "Matikan suara"],
  Unmute: ["Unmute sound", "开启声音", "Bật âm thanh", "Nyalakan suara"],
  "Restart warning": ["Choose a new lead. Starting Chapter 1 replaces this run. Your gallery and balance stay with you.",
    "重新选择主角。开始第一章后将替换当前进度。画廊和余额将保留。",
    "Chọn nhân vật mới. Bắt đầu Chương 1 sẽ thay thế lượt chơi này. Thư viện và số dư vẫn được giữ lại.",
    "Pilih tokoh baru. Memulai Bab 1 akan menggantikan progres ini. Galeri dan saldo tetap tersimpan."],
  "New lead": ["Choose a new lead", "重选主角", "Chọn nhân vật mới", "Pilih tokoh baru"],
  Round: ["Round {n} of 3", "第 {n} 回合，共三回合", "Lượt {n} trong 3", "Putaran {n} dari 3"],
  "Next round": ["Next round", "下一回合", "Lượt kế", "Putaran berikutnya"],
  "Previous round": ["Previous round", "上一回合", "Lượt trước", "Putaran sebelumnya"],
  Relics: ["Relics examined · {n}/3", "已查看遗物 · {n}/3", "Đã xem · {n}/3 di vật", "Relik diperiksa · {n}/3"],
  "Palace map": ["Palace map", "皇宫全图", "Bản đồ hoàng cung", "Peta istana"],
  Zoom: ["View full artwork", "查看大图", "Xem toàn cảnh", "Lihat gambar penuh"],
  "First half": ["Part I · Finale", "上篇 · 终章", "Hồi kết · Phần I", "Akhir Bagian I"],
  "Highest bond": ["Strongest bond", "羁绊最深", "Gắn bó nhất", "Ikatan terkuat"],
  Affinity: ["Affinity", "契合度", "Tương hợp", "Kecocokan"],
  Recommended: ["Recommended", "推荐", "Đề xuất", "Disarankan"],
  "Your path": ["Your path", "你的选择", "Lựa chọn của bạn", "Pilihanmu"],
  Restart: ["Start over", "重新开始", "Bắt đầu lại", "Mulai ulang"],
  Log: ["Story Log", "记录", "Nhật ký", "Catatan"],
};
const LANG_INDEX = { en: 0, zh: 1, vi: 2, id: 3 };
export const LANG_NAMES = Object.freeze({
  vi: "Tiếng Việt",
  en: "English",
  zh: "中文",
  id: "Bahasa Indonesia",
});
export const LANG_SHORT = Object.freeze({ vi: "VI", en: "EN", zh: "中文", id: "ID" });
export function s03t(lang) {
  const i = LANG_INDEX[lang] ?? 0;
  return (key, vars) => {
    const row = rows[key];
    let out = row ? row[i] || row[0] : key;
    if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
    return out;
  };
}
export const NPC_FALLBACK = Object.freeze({
  xiao_jingxuan: ["Xiao Jingxuan", "萧景玄", "Tiêu Cảnh Huyền", "Xiao Jingxuan"],
  huo_xiao: ["Huo Xiao", "霍骁", "Hoắc Kiêu", "Huo Xiao"],
  xiao_jingyi: ["Xiao Jingyi", "萧景逸", "Tiêu Cảnh Dật", "Xiao Jingyi"],
  consort_shen: ["Consort Shen", "沈贵妃", "Thẩm Quý phi", "Selir Shen"],
  dowager_cining: ["Dowager of Cining Palace", "慈宁宫太后", "Thái hậu Từ Ninh", "Ibu Suri Cining"],
  a_qing: ["A Qing", "阿青", "A Thanh", "A Qing"],
});
export function npcFallback(id, lang) {
  return NPC_FALLBACK[id]?.[LANG_INDEX[lang] ?? 0] || id;
}
export const keys = () => Object.keys(rows);
export const allRows = () => rows;
