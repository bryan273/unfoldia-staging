export function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
export function btn(text, fn, cls = "hud") {
  const b = el("button", text, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
const labels = {
  Continue: ["继续", "Tiếp tục"],
  "Next page": ["下一页", "Trang sau"],
  Bonds: ["关系", "Quan hệ"],
  "Story Log": ["记录", "Nhật ký"],
  Save: ["保存", "Lưu"],
  Pause: ["暂停", "Tạm dừng"],
  Close: ["关闭", "Đóng"],
  Collect: ["收集", "Thu thập"],
  Inspect: ["查看", "Xem"],
  "Move on": ["离开", "Đi tiếp"],
  Wardrobe: ["衣橱", "Tủ đồ"],
  "Skip Cutscene": ["跳过动画", "Bỏ qua"],
  Resume: ["继续", "Tiếp tục"],
  Transcript: ["字幕", "Phụ đề"],
  "Finish chapter": ["结束本章", "Kết thúc"],
  "Return to story": ["返回故事", "Về truyện"],
  "Replay free": ["免费重玩", "Chơi lại"],
  "Exit & Save": ["保存并退出", "Lưu và thoát"],
  "End of playable sample": ["试玩结束", "Hết chương thử"],
  "Large type": ["大字", "Chữ lớn"],
  Restart: ["重新开始", "Chơi lại"],
  Cancel: ["取消", "Hủy"],
  Wear: ["穿上", "Mặc"],
  "Saved on this device": ["已保存在本机", "Đã lưu trên thiết bị"],
  Retry: ["重试", "Thử lại"],
  You: ["你", "Bạn"],
  "Trust growing": ["信任渐增", "Niềm tin tăng"],
  "Chapter complete": ["本章完成", "Hoàn thành chương"],
  Clues: ["线索", "Manh mối"],
  "Paths not taken": ["未走的路", "Lối chưa đi"],
  "Next chapter": ["下一章", "Chương sau"],
  "Your choices": ["你的选择", "Lựa chọn của bạn"],
  "Try another path": ["换条路试试", "Thử lối khác"],
  Trust: ["信任", "Tin tưởng"],
  Warmth: ["好感", "Ấm áp"],
  Respect: ["尊重", "Tôn trọng"],
  Suspicion: ["怀疑", "Nghi ngờ"],
  Loyalty: ["忠诚", "Trung thành"],
  Friction: ["摩擦", "Bất hòa"],
  Affection: ["好感", "Ấm áp"],
  Intimacy: ["亲密", "Thân mật"],
  // Visual-novel controls
  Back: ["回看", "Lùi lại"],
  Auto: ["自动", "Tự động"],
  Skip: ["快进", "Tua nhanh"],
  "Sound on": ["声音开", "Bật âm"],
  "Sound off": ["声音关", "Tắt âm"],
  Sound: ["声音", "Âm thanh"],
  "Episode tools": ["剧情工具", "Công cụ truyện"],
  "Reader controls": ["阅读控制", "Điều khiển đọc"],
  "Chapter progress": ["章节进度", "Tiến độ chương"],
  "Current passage": ["当前段落", "Đoạn hiện tại"],
  "Looking back": ["回看中", "Đang xem lại"],
  "Back to now": ["回到当前", "Về hiện tại"],
  Forward: ["向前", "Tới"],
  "Ch. {n}": ["第 {n} 章", "Chương {n}"],
  "Page {n}": ["第 {n} 页", "Trang {n}"],
  // Status and failure copy
  "Private preview": ["私人预览", "Xem trước riêng"],
  "Integration session": ["集成会话", "Phiên tích hợp"],
  Offline: ["离线", "Ngoại tuyến"],
  "Progress changed": ["进度已变更", "Tiến độ đã thay đổi"],
  "Could not continue": ["无法继续", "Không thể tiếp tục"],
  "Offline. Reconnect to save decisions.": [
    "已离线。重新连接后才能保存选择。",
    "Đang ngoại tuyến. Kết nối lại để lưu lựa chọn.",
  ],
  "Another session saved a new checkpoint.": [
    "另一个会话保存了新的进度。",
    "Một phiên khác đã lưu điểm mới.",
  ],
  "Artwork needs review. Your place is saved.": [
    "美术资源需要复核。你的进度已保存。",
    "Hình ảnh cần xem lại. Vị trí của bạn đã được lưu.",
  ],
  "Save pending. Reconnect to retry.": [
    "保存待完成。重新连接后重试。",
    "Đang chờ lưu. Kết nối lại để thử lại.",
  ],
  "This session cannot be saved.": [
    "此会话无法保存。",
    "Không thể lưu phiên này.",
  ],
  "No change confirmed. Check your connection and try again.": [
    "未确认任何更改。请检查网络后重试。",
    "Chưa xác nhận thay đổi. Kiểm tra kết nối rồi thử lại.",
  ],
  "Resume current": ["继续当前进度", "Tiếp tục bản hiện tại"],
  "Fork from saved checkpoint": ["从已存进度分支", "Rẽ nhánh từ điểm đã lưu"],
  "Saved on this device. Clearing browser data removes these saves. No cross-device sync.": [
    "已保存在本机。清除浏览器数据会删除这些存档。不会跨设备同步。",
    "Đã lưu trên thiết bị. Xóa dữ liệu trình duyệt sẽ xóa các bản lưu này. Không đồng bộ giữa thiết bị.",
  ],
  "Start a new free run and keep this one?": [
    "开始一局新的免费游戏，并保留当前这局？",
    "Bắt đầu lượt chơi miễn phí mới và giữ lượt này?",
  ],
  "Illustration under review": ["插图审核中", "Hình minh họa đang được xem lại"],
  // Story log
  "Your choice": ["你的选择", "Lựa chọn của bạn"],
  "Clue collected": ["已收集线索", "Đã thu thập manh mối"],
  Narration: ["旁白", "Dẫn truyện"],
  "Read again": ["重读这里", "Đọc lại"],
  // Bonds journal
  Characters: ["角色", "Nhân vật"],
  "Stood together": ["并肩而立", "Sát cánh bên nhau"],
  "Trust in question": ["信任动摇", "Niềm tin lung lay"],
  "At odds": ["意见相左", "Bất đồng"],
  "Mutual respect": ["彼此尊重", "Tôn trọng lẫn nhau"],
  "A spark": ["心动萌芽", "Chút rung động"],
  "First meeting": ["初次相遇", "Lần đầu gặp"],
  Unchanged: ["未变化", "Chưa đổi"],
  Weaker: ["减弱", "Giảm"],
  Growing: ["渐增", "Tăng dần"],
  Strong: ["强烈", "Mạnh"],
  "This chapter": ["本章", "Chương này"],
  Why: ["原因", "Vì sao"],
  // Wardrobe
  Classic: ["经典", "Cổ điển"],
  Evening: ["晚宴", "Dạ tiệc"],
  Gilded: ["鎏金", "Mạ vàng"],
  Constellation: ["星辰", "Chòm sao"],
  Looks: ["造型", "Trang phục"],
  Wearing: ["当前穿着", "Đang mặc"],
  Preview: ["预览", "Xem trước"],
  "Preview unavailable": ["暂无预览", "Chưa có bản xem trước"],
  "Review purchase": ["查看购买", "Xem lại giao dịch"],
  "Confirm purchase": ["确认购买", "Xác nhận mua"],
  Done: ["完成", "Xong"],
  Owned: ["已拥有", "Đã sở hữu"],
  Coin: ["币", "xu"],
  Coins: ["币", "xu"],
  Receipt: ["收据", "Biên nhận"],
  "Classic is free. Paid looks need a verified service.": [
    "经典造型免费。付费造型需要已验证的服务。",
    "Trang phục cổ điển miễn phí. Trang phục trả phí cần dịch vụ đã xác minh.",
  ],
  "Demo coins on this device": ["本机体验币", "Xu thử trên thiết bị này"],
  "Sample balance": ["示例余额", "Số dư mẫu"],
  "Short by {n}": ["还差 {n}", "Thiếu {n}"],
  "Price changed. Reopen to review.": [
    "价格已变化。请重新打开查看。",
    "Giá đã thay đổi. Mở lại để xem.",
  ],
  "Not confirmed. Reopen to check your balance.": [
    "未确认。请重新打开查看余额。",
    "Chưa xác nhận. Mở lại để kiểm tra số dư.",
  ],
  "Paid with demo coins saved on this device. Cosmetic only. Your choices and ending stay the same.": [
    "使用本机保存的体验币支付。仅改变外观，你的选择和结局不变。",
    "Thanh toán bằng xu thử lưu trên thiết bị này. Chỉ thay đổi ngoại hình, lựa chọn và kết thúc của bạn giữ nguyên.",
  ],
  "Paid looks open from the Pause menu inside the chapter.": [
    "付费造型可在章节内的暂停菜单中打开。",
    "Trang phục trả phí mở từ menu Tạm dừng trong chương.",
  ],
  "Cosmetic only. Your choices and ending stay the same.": [
    "仅改变外观，你的选择和结局不变。",
    "Chỉ thay đổi ngoại hình, lựa chọn và kết thúc của bạn giữ nguyên.",
  ],
};
// t("Page {n}", { n: 2 }) fills named slots after translating the template.
export const translate = (lang) => (s, vars) => {
  const out = labels[s]?.[{ zh: 0, vi: 1 }[lang]] || s;
  return vars ? out.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : out;
};
export function sheet(root, title, t, kind = "drawer") {
  const d = el("dialog", null, kind),
    head = el("header"),
    h = el("h2", title);
  h.id = kind + "-title";
  d.setAttribute("aria-labelledby", h.id);
  head.append(
    h,
    btn(t("Close"), () => d.close()),
  );
  d.append(head);
  const focus = document.activeElement;
  root.append(d);
  root.dataset.paused = "true";
  function restore() {
    d.onclose = null;
    d.remove();
    delete root.dataset.paused;
    if (focus?.isConnected) focus.focus();
  }
  d.onclose = restore;
  d.oncancel = (event) => {
    event.preventDefault();
    d.close();
    restore();
  };
  d.showModal();
  return d;
}
