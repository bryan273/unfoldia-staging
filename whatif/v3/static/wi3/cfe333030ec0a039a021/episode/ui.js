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
};
export const translate = (lang) => (s) =>
  labels[s]?.[{ zh: 0, vi: 1 }[lang]] || s;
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
