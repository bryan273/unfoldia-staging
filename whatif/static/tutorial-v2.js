(() => {
  "use strict";
  const COPY = {
    en: [
      "Two worlds",
      "Time Machine simulates past, present and future crossroads. Dreamlife takes you into branching anime stories.",
      "Character Studio",
      "Choose skin, hair, eyes, clothes, accessories and 8 expressions in painted 2D.",
      "Choices have consequences",
      "Finish every ending free. Friends remember promises across 6 chapters. Spend 1 Coin to rewind and preview another path.",
      "Secrets and profile",
      "3 Coins unlock a 10-beat secret episode and downloadable Event CG. Open your avatar or Coins for language, sound, account and plans.",
      "Skip",
      "Back",
      "Next",
      "Play",
    ],
    zh: [
      "两个世界",
      "时光机模拟过去、现在和未来的人生抉择。梦境人生带你走进多线动漫故事。",
      "角色工坊",
      "为手绘二维角色选择肤色、发色、眼睛、服装、饰品和八种表情。",
      "选择与羁绊",
      "免费体验所有结局。伙伴在六章中记得你的承诺。花一枚金币回溯并预览另一条路线。",
      "秘密与个人菜单",
      "三枚金币解锁十幕秘闻和可下载的事件插画。点击头像或金币设置语言、声音、账户和方案。",
      "跳过",
      "上一步",
      "下一步",
      "开始",
    ],
    vi: [
      "Hai thế giới",
      "Cỗ máy thời gian mô phỏng ngã rẽ quá khứ, hiện tại và tương lai. Dreamlife mở ra truyện anime phân nhánh.",
      "Xưởng nhân vật",
      "Chọn da, tóc, mắt, trang phục, phụ kiện và 8 biểu cảm vẽ tay 2D.",
      "Lựa chọn và tình cảm",
      "Mọi kết thúc đều miễn phí. Bạn bè nhớ lời hứa suốt 6 chương. Dùng 1 xu để quay lại và xem trước nhánh khác.",
      "Bí mật và hồ sơ",
      "3 xu mở ngoại truyện 10 cảnh và tranh sự kiện để tải về. Chạm ảnh đại diện hoặc xu để chọn ngôn ngữ, âm thanh, tài khoản và gói.",
      "Bỏ qua",
      "Lùi",
      "Tiếp",
      "Chơi",
    ],
    id: [
      "Dua dunia",
      "Time Machine menyimulasikan persimpangan masa lalu, kini, dan depan. Dreamlife mengajakmu menjalani cerita anime bercabang.",
      "Studio karakter",
      "Pilih kulit, rambut, mata, busana, aksesori, dan 8 ekspresi dalam potret anime 2D.",
      "Pilihan dan hubungan",
      "Tamatkan semua akhir gratis. Teman mengingat janjimu sepanjang 6 bab. Pakai 1 Koin untuk mundur dan mengintip jalur lain.",
      "Rahasia dan profil",
      "3 Koin membuka episode rahasia 10 adegan dan ilustrasi yang bisa diunduh. Ketuk avatar atau Koin untuk bahasa, suara, akun, dan paket.",
      "Lewati",
      "Kembali",
      "Lanjut",
      "Main",
    ],
    ja: [
      "二つの世界",
      "タイムマシンで過去・現在・未来の分岐点を体験。ドリームライフではアニメの物語が選択で分岐します。",
      "キャラクター工房",
      "手描きの2Dキャラに肌、髪、瞳、服、アクセサリー、8つの表情を選べます。",
      "選択と絆",
      "すべての結末まで無料。仲間は全6章で約束を覚えています。1コインで巻き戻して別の道を確認。",
      "秘密とプロフィール",
      "3コインで全10場面の秘密編と保存できるイベントCGを解放。アバターかコインから言語、音、アカウント、プランを設定。",
      "スキップ",
      "戻る",
      "次へ",
      "遊ぶ",
    ],
    ko: [
      "두 세계",
      "타임머신에서 과거와 현재, 미래의 갈림길을 만나요. 드림라이프에서는 선택에 따라 애니 이야기가 달라져요.",
      "캐릭터 스튜디오",
      "손으로 그린 2D 캐릭터의 피부, 머리, 눈, 옷, 액세서리와 표정 8가지를 골라요.",
      "선택과 관계",
      "모든 결말은 무료예요. 친구들은 여섯 장에 걸쳐 약속을 기억해요. 코인 1개로 되감고 다른 길을 미리 보세요.",
      "비밀과 프로필",
      "코인 3개로 열 장면의 비밀 이야기와 저장 가능한 이벤트 CG를 열어요. 아바타나 코인을 눌러 언어, 소리, 계정과 요금제를 확인하세요.",
      "건너뛰기",
      "이전",
      "다음",
      "시작",
    ],
    es: [
      "Dos mundos",
      "Time Machine simula encrucijadas del pasado, presente y futuro. Dreamlife te lleva a historias de anime ramificadas.",
      "Estudio de personajes",
      "Elige piel, pelo, ojos, ropa, accesorios y 8 expresiones dibujadas en 2D.",
      "Decisiones y vínculos",
      "Todos los finales son gratis. Tus amigos recuerdan promesas durante 6 capítulos. Usa 1 moneda para retroceder y explorar otra ruta.",
      "Secretos y perfil",
      "3 monedas abren un episodio secreto de 10 escenas y una ilustración descargable. Toca el avatar o las monedas para idioma, sonido, cuenta y planes.",
      "Omitir",
      "Atrás",
      "Siguiente",
      "Jugar",
    ],
    fr: [
      "Deux mondes",
      "Time Machine simule les choix du passé, du présent et du futur. Dreamlife propose des récits animés à embranchements.",
      "Atelier de personnages",
      "Choisissez peau, cheveux, yeux, tenues, accessoires et 8 expressions peintes en 2D.",
      "Choix et relations",
      "Toutes les fins sont gratuites. Vos amis se souviennent des promesses pendant 6 chapitres. Une pièce permet de remonter le temps et de découvrir une autre voie.",
      "Secrets et profil",
      "3 pièces débloquent un épisode secret de 10 scènes et une illustration à télécharger. Touchez votre avatar ou les pièces pour la langue, le son, le compte et les offres.",
      "Passer",
      "Retour",
      "Suite",
      "Jouer",
    ],
    de: [
      "Zwei Welten",
      "Time Machine simuliert Wendepunkte in Vergangenheit, Gegenwart und Zukunft. In Dreamlife erlebst du verzweigte Anime-Geschichten.",
      "Figurenstudio",
      "Wähle Haut, Haare, Augen, Kleidung, Accessoires und 8 gemalte 2D-Ausdrücke.",
      "Entscheidungen und Beziehungen",
      "Alle Enden sind kostenlos. Freunde merken sich Versprechen über 6 Kapitel. Mit 1 Münze spulst du zurück und erkundest andere Wege.",
      "Geheimnisse und Profil",
      "3 Münzen öffnen eine geheime Folge mit 10 Szenen und ein Eventbild zum Download. Avatar oder Münzen öffnen Sprache, Ton, Konto und Tarife.",
      "Überspringen",
      "Zurück",
      "Weiter",
      "Spielen",
    ],
  };
  const targets = [
    '[data-tour="worlds"],.w2-hub-worlds,nav',
    '[data-tour="dreamlife"],.dl-studio-preview',
    '[data-tour="choices"],.dl-choices',
    '[data-tour="profile"],[data-profile-btn],[data-coins-btn]',
  ];
  let dialog, ring, step, previous, paused, copy;
  function position() {
    if (!dialog) return;
    const r = document.querySelector(targets[step])?.getBoundingClientRect();
    ring.style.cssText =
      "position:fixed;pointer-events:none;border:3px solid #f5c769;border-radius:16px;box-shadow:0 0 0 200vmax #26182e99;z-index:2147483645;" +
      (r
        ? "left:" +
          r.left +
          "px;top:" +
          r.top +
          "px;width:" +
          r.width +
          "px;height:" +
          r.height +
          "px"
        : "inset:50%;");
    dialog.style.top = r && r.bottom > innerHeight * 0.55 ? "12px" : "auto";
    dialog.style.bottom = dialog.style.top === "auto" ? "12px" : "auto";
  }
  function show(n) {
    step = n;
    dialog.innerHTML =
      `<div class="wi-tour-head"><span class="wi-tour-dots" aria-hidden="true">
        ${[0,1,2,3].map(i => `<i class="${i <= n ? "filled" : ""}"></i>`).join("")}
      </span><small class="wi-menu-pill">${n+1} / 4</small></div>
      <h2 id="wi-tour-title">${copy[n*2]}</h2><p>${copy[n*2+1]}</p>
      <div class="wi-tour-actions"><button>${copy[n ? 9 : 8]}</button>
      <button>${copy[n === 3 ? 11 : 10]}</button></div>`;
    const [back, next] = dialog.querySelectorAll("button");
    back.onclick = () => (n ? show(n - 1) : close());
    next.onclick = () => (n === 3 ? close() : show(n + 1));
    position();
    next.focus();
  }
  function close() {
    if (!dialog) return;
    dialog.close();
    dialog.remove();
    ring.remove();
    dialog = null;
    window.__WI_3D_PAUSED = paused;
    window.dispatchEvent(new Event("wi:3d-pause-check"));
    try {
      localStorage.setItem("wi_v2_tutorial_seen", "1");
    } catch {}
    previous?.focus();
  }
  function open(lang) {
    if (dialog) return;
    copy = COPY[lang || document.documentElement.lang.split("-")[0]] || COPY.en;
    previous = document.activeElement;
    paused = window.__WI_3D_PAUSED;
    window.__WI_3D_PAUSED = true;
    window.dispatchEvent(new Event("wi:3d-pause-check"));
    ring = document.createElement("div");
    dialog = document.createElement("dialog");
    dialog.setAttribute("aria-labelledby", "wi-tour-title");
    dialog.style.cssText =
      "position:fixed;margin:0 auto;padding:22px;width:min(26rem,80vw);max-height:75vh;border:2px solid #d0a35b;border-radius:18px;background:#fff5df;color:#382636;box-shadow:0 8px 34px #38263655";
    document.body.append(ring, dialog);
    dialog.showModal();
    dialog.oncancel = (e) => {
      e.preventDefault();
      close();
    };
    dialog.onkeydown = (e) => {
      if (e.key === "ArrowLeft" && step) show(step - 1);
      if (e.key === "ArrowRight" && step < 3) show(step + 1);
    };
    show(0);
  }
  function init() {
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-tutorial-btn]")) open();
    });
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    try {
      if (
        !navigator.webdriver &&
        new URLSearchParams(location.search).get("qa") !== "1" &&
        !localStorage.getItem("wi_v2_tutorial_seen")
      )
        open();
    } catch {}
  }
  window.WhatIfTutorialV2 = { open, close, COPY };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
