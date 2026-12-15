// Player-facing catalogue copy in EN / ZH / VI. Keys are the English text.
// Templates fill {name} slots. Zero em-dashes in every language.
import { lang } from "./quota.js";
const rows = {
  "Artwork unavailable": ["暂无插图", "Chưa có hình"],
  Previous: ["上一个", "Trước"],
  Next: ["下一个", "Tiếp"],
  "Who will you be?": ["你想成为谁？", "Bạn sẽ là ai?"],
  "Identity & romance": ["身份与恋爱", "Danh tính và tình cảm"],
  "Story preferences": ["故事偏好", "Tùy chọn truyện"],
  "Each story checks its cast against these preferences.": [
    "每个故事都会按这些偏好匹配角色。",
    "Mỗi truyện sẽ đối chiếu dàn nhân vật với các tùy chọn này.",
  ],
  "Choose an interest in the story preferences to enable a compatible route.": [
    "在故事偏好中选择感兴趣的对象，即可开启匹配的路线。",
    "Chọn đối tượng quan tâm trong tùy chọn truyện để mở tuyến phù hợp.",
  ],
  "{n} compatible romance routes.": [
    "{n} 条匹配的恋爱路线。",
    "{n} tuyến tình cảm phù hợp.",
  ],
  "Romance is off. You can still build trust and rivalries.": [
    "恋爱已关闭。你仍可建立信任与竞争关系。",
    "Đã tắt tình cảm. Bạn vẫn có thể xây dựng niềm tin và đối đầu.",
  ],
  Close: ["关闭", "Đóng"],
  "Content boundaries": ["内容边界", "Giới hạn nội dung"],
  "Private boundary": ["私人边界", "Giới hạn riêng"],
  "Save preferences": ["保存偏好", "Lưu tùy chọn"],
  "Preferences could not be saved. Retry.": [
    "偏好未能保存，请重试。",
    "Không lưu được tùy chọn. Hãy thử lại.",
  ],
  "Defaults apply to future runs.": [
    "默认设置适用于之后的游玩。",
    "Mặc định áp dụng cho các lượt chơi sau.",
  ],
  Cancel: ["取消", "Hủy"],
  "Allowance unavailable": ["额度暂不可用", "Chưa có lượt miễn phí"],
  "Coins unavailable": ["暂无金币", "Chưa có xu"],
  "Coins {n}": ["金币 {n}", "{n} xu"],
  Lobby: ["大厅", "Sảnh"],
  Library: ["书库", "Thư viện"],
  Create: ["创作", "Sáng tác"],
  "My stories": ["我的故事", "Truyện của tôi"],
  "Sample Story": ["试玩故事", "Truyện mẫu"],
  "Private story": ["私人故事", "Truyện riêng"],
  "{n} playable chapter · {m} planned": [
    "{n} 章可玩 · 计划 {m} 章",
    "{n} chương chơi được · dự kiến {m} chương",
  ],
  "Back to library": ["返回书库", "Về thư viện"],
  "Story unavailable": ["故事暂不可用", "Truyện chưa khả dụng"],
  "Meet the cast": ["认识角色", "Gặp gỡ nhân vật"],
  "Your relationship mode keeps this route platonic.": [
    "你的关系模式让这条路线保持柏拉图式。",
    "Kiểu quan hệ của bạn giữ tuyến này ở mức bạn bè.",
  ],
  "Your interest setting keeps this route platonic.": [
    "你的兴趣设置让这条路线保持柏拉图式。",
    "Đối tượng quan tâm của bạn giữ tuyến này ở mức bạn bè.",
  ],
  "Your boundaries keep this route platonic.": [
    "你的内容边界让这条路线保持柏拉图式。",
    "Giới hạn của bạn giữ tuyến này ở mức bạn bè.",
  ],
  "This character supports platonic paths.": [
    "这个角色只支持非恋爱路线。",
    "Nhân vật này chỉ có tuyến không lãng mạn.",
  ],
  "Romance Route Eligible": ["可走恋爱路线", "Có thể mở tuyến tình cảm"],
  romance: ["恋爱", "tình cảm"],
  friendship: ["友谊", "tình bạn"],
  alliance: ["同盟", "đồng minh"],
  rivalry: ["对手", "đối thủ"],
  neutral: ["中立", "trung lập"],
  "Your name": ["你的名字", "Tên của bạn"],
  "Start chapter 1": ["开始第 1 章", "Bắt đầu chương 1"],
  "Chapter could not be opened. Check your connection and try again. Your allowance was not used.": [
    "章节未能打开。请检查网络后重试。你的额度没有被使用。",
    "Không mở được chương. Kiểm tra kết nối rồi thử lại. Lượt miễn phí chưa bị dùng.",
  ],
  "Already unlocked. Resume free.": [
    "已解锁，可免费继续。",
    "Đã mở khóa. Tiếp tục miễn phí.",
  ],
  "Check allowance before starting.": [
    "开始前请先查看额度。",
    "Kiểm tra lượt miễn phí trước khi bắt đầu.",
  ],
  "Chapter service unavailable.": ["章节服务暂不可用。", "Dịch vụ chương chưa khả dụng."],
  Recent: ["最近", "Gần đây"],
  "Catalogue order": ["目录顺序", "Thứ tự danh mục"],
  All: ["全部", "Tất cả"],
  historical: ["历史", "Lịch sử"],
  fantasy: ["奇幻", "Kỳ ảo"],
  school: ["校园", "Học đường"],
  mystery: ["悬疑", "Bí ẩn"],
  scifi: ["科幻", "Khoa học viễn tưởng"],
  career: ["职场", "Sự nghiệp"],
  survival: ["生存", "Sinh tồn"],
  family: ["家庭", "Gia đình"],
  slice_of_life: ["日常", "Đời thường"],
  genre_romance: ["恋爱", "Lãng mạn"],
  "Hide stories with {note}": ["隐藏含有{note}的故事", "Ẩn truyện có {note}"],
  "{n} stories": ["{n} 个故事", "{n} truyện"],
  "Clear filters": ["清除筛选", "Xóa bộ lọc"],
  active: ["进行中", "Đang chơi"],
  completed: ["已完成", "Đã xong"],
  archived: ["已归档", "Đã lưu trữ"],
  looks: ["造型", "Trang phục"],
  "No saved {tab} yet.": ["还没有{tab}的存档。", "Chưa có bản lưu {tab}."],
  "Browse library": ["浏览书库", "Xem thư viện"],
  "Open legacy six-chapter story": ["打开旧版六章故事", "Mở truyện sáu chương bản cũ"],
  "End of playable sample": ["试玩结束", "Hết chương thử"],
  Continue: ["继续", "Tiếp tục"],
  "View story": ["查看故事", "Xem truyện"],
  "Story actions": ["故事操作", "Thao tác truyện"],
  "View episode": ["查看剧集", "Xem tập"],
  "Explore stories": ["探索故事", "Khám phá truyện"],
  Offline: ["离线", "Ngoại tuyến"],
  "Catalogue unavailable": ["目录暂不可用", "Danh mục chưa khả dụng"],
  Retry: ["重试", "Thử lại"],
  // Inline Dossier preferences
  "I am": ["我是", "Tôi là"],
  "Interested in": ["感兴趣的对象", "Quan tâm đến"],
  Mode: ["模式", "Chế độ"],
  "Quick preferences": ["快速偏好", "Tùy chọn nhanh"],
  "Saved for this story.": ["已为这个故事保存。", "Đã lưu cho truyện này."],
  // Dossier wardrobe
  Wardrobe: ["衣橱", "Tủ đồ"],
  "Look for Chapter 1: {look}": ["第 1 章造型：{look}", "Trang phục chương 1: {look}"],
};
export function tr(key, vars) {
  const i = { zh: 0, vi: 1 }[lang()];
  const out = (i != null && rows[key]?.[i]) || key;
  return vars ? out.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : out;
}
// Genre chips show a localized, capitalized label instead of a raw id.
// Romance the genre and romance the route translate differently.
export function genreLabel(id) {
  if (!id) return tr("All");
  const key = id === "romance" ? "genre_romance" : id,
    local = tr(key);
  if (local !== key) return local;
  if (id === "scifi") return "Sci-fi";
  const words = id.replaceAll("_", " ");
  return words[0].toUpperCase() + words.slice(1);
}
