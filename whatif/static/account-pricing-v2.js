(() => {
  "use strict";
  const keys =
    "profile coins redeem gallery preferences accounts language sound music speed battery saves replay logout pricing monthly yearly welcome popular best packs pay claim download weekly rewind wardrobe secret custom free include unlimited early allCG allWard twoWard code claimed invalid balance".split(
      " ",
    );
  const rows = {
    en: "Profile|Coins|Redeem|Gallery|Preferences|Accounts|Language|Sound|Music|Text speed|Battery saver|Saved games|Replay intro|Sign out|Plans|Monthly|Yearly (2 months free)|40% first-month welcome offer. No auto-renewal.|Most popular|Best value|Coins that never expire|Checkout|Staging Preview: Instant Claim (+25 Coins / Test Plan)|Download|15 free coins per week|Destiny Rewind and Butterfly Preview|Signature 2D Wardrobe|Secret episode: 10 beats, HD event art, NPC dossier and secret ending key|Custom 6-chapter world|34 scenarios and 6 free stories, 6 chapters and 3+ endings each|Coins per month|Unlimited rewinds|Early seasonal access|All Event CG keepsakes|All 4 wardrobes|2 signature wardrobes|Gift code|Claimed|Invalid or already used|Balance",
    id: "Profil|Koin|Tukar|Galeri|Preferensi|Akun|Bahasa|Suara|Musik|Kecepatan teks|Hemat baterai|Simpanan|Ulangi intro|Keluar|Paket|Bulanan|Tahunan (gratis 2 bulan)|Diskon sambutan 40%. Tanpa perpanjangan otomatis.|Terpopuler|Nilai terbaik|Koin tanpa kedaluwarsa|Bayar|Pratinjau staging: klaim instan (+25 Koin / paket uji)|Unduh|15 koin gratis per minggu|Putar balik dan pratinjau dampak pilihan|Busana khas 2D|Episode rahasia 10 adegan, ilustrasi HD, berkas NPC dan kunci akhir rahasia|Dunia kustom 6 bab|34 skenario dan 6 cerita gratis, masing-masing 6 bab dan 3+ akhir|Koin per bulan|Putar balik tanpa batas|Akses awal musiman|Semua ilustrasi acara|Semua 4 busana|2 busana khas|Kode hadiah|Berhasil diklaim|Tidak valid atau sudah dipakai|Saldo",
    zh: "个人资料|金币|兑换|画廊|偏好|账户|语言|声音|音乐|文字速度|省电|存档|重播介绍|退出|方案|每月|每年（免两个月）|首月优惠40%，不会自动续费。|最受欢迎|最划算|永久金币|结账|测试预览：立即领取25金币或测试方案|下载|每周15枚免费金币|命运回溯和分支预览|专属二维服装|十幕秘密篇、高清插画、人物档案与秘密结局钥匙|自定义六章世界|34个情景与6个免费故事，各有6章和至少3个结局|每月金币|无限回溯|抢先体验|所有事件插画|全部四套服装|两套服装|礼品码|已领取|无效或已用|余额",
    vi: "Hồ sơ|Xu|Đổi mã|Bộ sưu tập|Tùy chọn|Tài khoản|Ngôn ngữ|Âm thanh|Nhạc|Tốc độ chữ|Tiết kiệm pin|Bản lưu|Xem lại|Đăng xuất|Gói|Tháng|Năm (tặng 2 tháng)|Ưu đãi tháng đầu 40%. Không tự gia hạn.|Phổ biến|Tiết kiệm nhất|Xu vĩnh viễn|Thanh toán|Thử nghiệm: nhận 25 xu hoặc gói thử|Tải về|15 xu miễn phí mỗi tuần|Quay lại và xem trước lựa chọn|Trang phục 2D|Ngoại truyện 10 cảnh, tranh HD, hồ sơ NPC và chìa khóa kết thúc|Thế giới riêng 6 chương|34 kịch bản và 6 truyện miễn phí, mỗi truyện 6 chương và 3+ kết thúc|Xu mỗi tháng|Quay lại không giới hạn|Truy cập mùa sớm|Mọi tranh sự kiện|Cả 4 trang phục|2 trang phục|Mã quà|Đã nhận|Sai hoặc đã dùng|Số dư",
    ja: "プロフィール|コイン|交換|ギャラリー|設定|アカウント|言語|音声|音楽|文字速度|省電力|セーブ|紹介を再生|ログアウト|プラン|月額|年額（2か月無料）|初月40%割引。自動更新なし。|人気|おすすめ|無期限コイン|支払う|テスト用：25コインまたはプランを受け取る|保存|毎週15コイン無料|巻き戻しと分岐プレビュー|特別な2D衣装|全10場面の秘密編、HD画像、人物資料と秘密の結末の鍵|全6章のオリジナル世界|34のシナリオと無料の6作品、各6章と3種類以上の結末|毎月のコイン|無制限の巻き戻し|季節イベント先行体験|全イベントCG|全4衣装|衣装2着|ギフトコード|受取済み|無効または使用済み|残高",
    ko: "프로필|코인|코드 교환|갤러리|설정|계정|언어|소리|음악|텍스트 속도|절전|저장 목록|소개 다시 보기|로그아웃|요금제|월간|연간 (2개월 무료)|첫 달 40% 할인. 자동 갱신 없음.|인기|최고 혜택|영구 코인|결제|테스트 미리보기: 25코인 또는 체험 요금제 받기|다운로드|매주 무료 코인 15개|되감기 및 선택 미리보기|특별 2D 의상|10장면 비밀 편, HD 그림, 인물 기록과 비밀 결말 열쇠|6장 맞춤 세계|시나리오 34개와 무료 이야기 6편, 각 6장과 결말 3개 이상|월 코인|무제한 되감기|시즌 조기 이용|모든 이벤트 그림|의상 4벌|의상 2벌|선물 코드|받음|잘못되었거나 사용됨|잔액",
    es: "Perfil|Monedas|Canjear|Galería|Preferencias|Cuentas|Idioma|Sonido|Música|Velocidad de texto|Ahorro de batería|Partidas|Repetir intro|Salir|Planes|Mensual|Anual (2 meses gratis)|40% de bienvenida el primer mes. Sin renovación automática.|Más popular|Mejor valor|Monedas sin caducidad|Pagar|Prueba: recibir 25 monedas o plan de prueba|Descargar|15 monedas gratis por semana|Rebobinar y explorar alternativas|Vestuario 2D exclusivo|Episodio de 10 escenas, ilustración HD, expediente y llave del final secreto|Mundo personalizado de 6 capítulos|34 escenarios y 6 historias gratis con 6 capítulos y 3+ finales|Monedas al mes|Rebobinados ilimitados|Acceso anticipado|Todas las ilustraciones|Los 4 vestuarios|2 vestuarios|Código regalo|Canjeado|No válido o utilizado|Saldo",
    fr: "Profil|Pièces|Échanger|Galerie|Préférences|Comptes|Langue|Son|Musique|Vitesse du texte|Économie de batterie|Sauvegardes|Revoir l’intro|Déconnexion|Offres|Mensuel|Annuel (2 mois offerts)|40 % de bienvenue le premier mois. Sans renouvellement automatique.|Populaire|Meilleur prix|Pièces sans expiration|Payer|Test : recevoir 25 pièces ou un forfait test|Télécharger|15 pièces offertes par semaine|Retour et aperçu des choix|Tenue exclusive 2D|Épisode en 10 scènes, illustration HD, dossier et clé de fin secrète|Monde personnalisé en 6 chapitres|34 scénarios et 6 récits gratuits de 6 chapitres avec 3 fins ou plus|Pièces par mois|Retours illimités|Accès anticipé|Toutes les illustrations|Les 4 tenues|2 tenues|Code cadeau|Reçu|Invalide ou déjà utilisé|Solde",
    de: "Profil|Münzen|Einlösen|Galerie|Einstellungen|Konten|Sprache|Ton|Musik|Texttempo|Energiesparen|Spielstände|Intro wiederholen|Abmelden|Tarife|Monatlich|Jährlich (2 Monate gratis)|40 % Willkommensangebot im ersten Monat. Keine automatische Verlängerung.|Beliebt|Bester Preis|Unbegrenzt gültige Münzen|Bezahlen|Testvorschau: 25 Münzen oder Testtarif erhalten|Herunterladen|15 Gratismünzen pro Woche|Zurückspulen und Vorschau|Exklusive 2D-Garderobe|Geheimfolge mit 10 Szenen, HD-Bild, Figurenakte und Schlüssel zum geheimen Ende|Eigene Welt mit 6 Kapiteln|34 Szenarien und 6 kostenlose Geschichten mit je 6 Kapiteln und 3+ Enden|Münzen pro Monat|Unbegrenzt zurückspulen|Saisonaler Frühzugang|Alle Ereignisbilder|Alle 4 Outfits|2 Outfits|Geschenkcode|Eingelöst|Ungültig oder schon benutzt|Guthaben",
  };
  const COPY = Object.fromEntries(
    Object.entries(rows).map(([lang, row]) => [
      lang,
      Object.fromEntries(keys.map((k, i) => [k, row.split("|")[i]])),
    ]),
  );
  const currencies = ["USD", "IDR", "CNY", "VND"],
    methods = ["Card", "QRIS", "WeChat/Alipay", "VietQR"];
  const plans = {
    free: [[0, 0, 0, 0], [0, 0, 0, 0], 0],
    starter: [[1.99, 29000, 12, 45000], [3.49, 49000, 22, 79000], 60],
    plus: [[4.99, 79000, 32, 119000], [7.99, 129000, 52, 199000], 200],
    pro: [[9.99, 149000, 59, 229000], [15.99, 249000, 98, 389000], 500],
  };
  const packs = {
    25: [0.99, 10000, 5, 15000],
    60: [1.99, 20000, 10, 32000],
    150: [4.49, 45000, 22, 72000],
    400: [9.99, 99000, 48, 159000],
  };
  const outfits = [
      "astral_coat",
      "sakura_haori",
      "imperial_brocade",
      "sunset_gala",
    ],
    cgIds =
      "cliffside_summer floating_ruins jade_pavilion sakura_rooftop sky_harbor twilight_florist".split(
        " ",
      );
  const auth = () => window.WhatIfAuthV2 || window.UnfoldiaAccountV2 || {},
    user = () => auth().getCachedMe?.()?.user || {},
    accounts = () => auth().savedAccounts?.() || read("pe-accounts", []);
  function read(k, f) {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? f;
    } catch {
      return f;
    }
  }
  const stateKey = () => "wi_v2_account_" + (user().id || "guest");
  function state() {
    const local = {
      plan: "free",
      balance: 0,
      codes: [],
      gallery: [],
      wardrobes: [],
      ...read(stateKey(), {}),
    };
    if (local.planUntil && local.planUntil <= Date.now()) local.plan = "free";
    const wallet = read("wi_v2_wallet", null);
    if (
      wallet &&
      Number.isFinite(wallet.balance) &&
      (!wallet.owner || wallet.owner === stateKey())
    )
      local.balance = wallet.balance;
    const dream = read("wi_v2_dreamlife", {});
    local.gallery = [...new Set([...local.gallery,...(dream.unlockedCgs || []).map(k => k.replace(/^cg_/, ""))])];
    local.wardrobes = [...new Set([...local.wardrobes,...(dream.unlockedWardrobes || [])])];
    return local;
  }
  function save(s, label = "Account", freeCredit = 0) {
    let prior = read("wi_v2_wallet", {});
    if (prior.owner && prior.owner !== stateKey()) {
      localStorage.setItem(prior.owner, JSON.stringify({...read(prior.owner, {}), balance: prior.balance, wallet: prior}));
      prior = s.wallet || {};
    }
    const same = !prior.owner || prior.owner === stateKey();
    const diff = s.balance - (same ? prior.balance || 0 : 0);
    const ledger = same && Array.isArray(prior.ledger) ? prior.ledger : [];
    if (diff)
      ledger.unshift({
        ts: Date.now(),
        type: diff > 0 ? "credit" : "spend",
        label,
        amount: diff,
        balanceAfter: s.balance,
      });
    localStorage.setItem(
      "wi_v2_wallet",
      JSON.stringify({
        ...prior,
        owner: stateKey(),
        freeBalance: Math.min(s.balance, Math.max(0, (same ? prior.freeBalance || 0 : 0) + freeCredit + Math.min(0,diff))),
        balance: s.balance,
        ledger: ledger.slice(0, 80),
      }),
    );
    localStorage.setItem(stateKey(), JSON.stringify(s));
    window.dispatchEvent(new Event("wi:account-change"));
  }
  function balance() {
    const s = state(),
      week = Math.floor((Date.now() + 3 * 86400000) / 604800000);
    if (s.week !== week) {
      s.week = week;
      s.balance += 15;
      save(s, "Weekly free Coins", 15);
    }
    if (read("wi_v2_wallet", {}).owner !== stateKey()) save(s);
    return s.balance;
  }
  function redeem(code) {
    return locked(async () => {
      code = String(code).trim().toUpperCase();
      balance();
      const s = state();
      if (["UNFOLDIA-2026", "WHATIF-VIP", "DREAMLIFE-50"].includes(code)) {
        if (s.codes.includes(code)) return false;
        s.codes.push(code);
        s.balance += 50;
        save(s, "Gift code");
        return true;
      }
      if (!/^UNF-[A-Z0-9-]+$/.test(code) || !auth().getToken?.()) return false;
      const r = await fetch(auth().ACCOUNT_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-session": auth().getToken(),
        },
        body: JSON.stringify({
          op: "redeem",
          code,
          app: "whatif",
          visitor: auth().getVisitorId?.(),
        }),
      });
      if (!r.ok) return false;
      const result = await r.json();
      return result.ok === true;
    });
  }
  const locked = (fn) =>
    navigator.locks
      ? navigator.locks.request(stateKey(), fn)
      : Promise.resolve().then(fn);
  function unlock(kind, id) {
    return locked(() => {
      balance();
      const s = state(),
        ward = kind === "wardrobe",
        list = ward ? s.wardrobes : s.gallery,
        cost = ward ? 2 : 3;
      if (!(ward ? outfits : kind === "episode" ? cgIds : []).includes(id))
        return false;
      if (list.includes(id)) return true;
      if (s.balance < cost) return false;
      s.balance -= cost;
      list.push(id);
      save(s);
      return true;
    });
  }
  const staging = () => location.hostname === "staging.unfoldialab.com";
  let tab = "profile",
    curr = "USD",
    cycle = "monthly",
    pop,
    trigger,
    sheet,
    host,
    view,
    lang;
  const labels = () =>
    COPY[
      lang ||
        localStorage.getItem("wi_v2_lang") ||
        document.documentElement.lang.split("-")[0]
    ] || COPY.en;
  const escape = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const btn = (action, text, value = "") =>
    '<button type="button" data-wiap="' +
    action +
    '" value="' +
    escape(value) +
    (action === "tab" ? '" aria-pressed="' + (tab === value) : '') +
    '">' +
    escape(text) +
    "</button>";
  const name = () =>
    user().displayName ||
    auth().displayName?.(user().id ? user() : null) ||
    "Guest";
  const title = (s) => s[0].toUpperCase() + s.slice(1);
  function headerHtml() {
    const t = labels();
    return (
      '<button data-profile-btn aria-label="' +
      escape(t.profile) +
      '" style="border-radius:50%;aspect-ratio:1">' +
      escape(Array.from(name())[0].toUpperCase()) +
      "</button> <button data-coins-btn>" +
      balance() +
      " " +
      t.coins +
      "</button>"
    );
  }
  function price(id, c = curr, b = cycle, regular = false) {
    const i = currencies.indexOf(c);
    if (i < 0) throw Error("Unknown currency");
    const p = plans[id];
    return p
      ? p[b === "yearly" || regular ? 1 : 0][i] * (b === "yearly" ? 10 : 1)
      : packs[id][i];
  }
  const money = (n) =>
    new Intl.NumberFormat(
      { USD: "en-US", IDR: "id-ID", CNY: "zh-CN", VND: "vi-VN" }[curr],
      {
        style: "currency",
        currency: curr,
        minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
        maximumFractionDigits: 2,
      },
    ).format(n);
  function ladder() {
    const t = labels();
    return (
      "<dl>" +
      ["free", "rewind", "wardrobe", "secret", "custom"]
        .map(
          (k, i) =>
            "<dt>" +
            [0, 1, 2, 3, 5][i] +
            " " +
            t.coins +
            "</dt><dd>" +
            t[k] +
            (i === 0 ? " · " + t.weekly : "") +
            "</dd>",
        )
        .join("") +
      "</dl>"
    );
  }
  function currency() {
    return (
      '<select data-wiap-change="currency" aria-label="Currency">' +
      currencies
        .map(
          (c, i) =>
            "<option " +
            (curr === c ? "selected " : "") +
            'value="' +
            c +
            '">' +
            c +
            " " +
            methods[i] +
            "</option>",
        )
        .join("") +
      "</select>"
    );
  }
  function pricing() {
    const t = labels();
    return (
      "<h2>" +
      t.pricing +
      "</h2>" +
      currency() +
      btn("cycle", t.monthly, "monthly") +
      btn("cycle", t.yearly, "yearly") +
      '<p class="wi-welcome">' +
      t.welcome +
      "</p>" +
      '<div class="wi-plans">' + Object.entries(plans)
        .map(
          ([id, p], i) =>
            '<section data-plan="' + id + '"><h3>' +
            ({free:"Free", starter:"Starter Pass", plus:"Dreamer Plus", pro:"Multiverse Pro"}[id] || title(id)) +
            "</h3>" +
            (i >= 2 ? '<span class="wi-plan-label">' + [t.popular,t.best][i-2] + "</span>" : "") +
            "<strong>" +
            money(price(id)) +
            "</strong> " +
            (i && cycle === "monthly"
              ? "<small>(" + money(price(id, curr, cycle, true)) + ")</small>"
              : "") +
            "<p>" +
            (i ? p[2] + " " + t.include : t.weekly) +
            "</p><p>" +
            [
              t.free,
              t.unlimited + " · " + t.twoWard,
              t.allWard + " · " + t.allCG + " · " + t.custom,
              "∞ " + t.custom + " · " + t.early,
            ][i] +
            "</p>" +
            (id === state().plan ? "<button disabled>Current Plan</button>" : i ? btn("buy", t.pay, id) : "") +
            "</section>",
        )
        .join("") +
      "</div><h3>" +
      t.packs +
      '</h3><div class="wi-bundles">' +
      Object.keys(packs)
        .map((id) =>
          btn("buy", id + " " + t.coins + " · " + money(price(id)), id),
        )
        .join("") +
      '</div><h3>What 1 to 5 Coins Unlock</h3><div class="wi-showcase">' +
      [
        [1, "Destiny Rewind", "Revisit a decision and explore another outcome.", "covers/cover_sakura_rooftop"],
        [2, "Signature 2D Wardrobe", "Dress your character in a signature outfit.", "characters/protagonist_n"],
        [3, "Secret CG Episode", "Play the hidden episode and keep its event artwork.", "cgs/cg_twilight_florist"],
        [5, "Custom World", "Create a six-chapter adventure of your own.", "covers/cover_floating_ruins"],
      ].map(([cost, title, payoff, asset]) =>
        `<section><div class="wi-unlock-media"><img src="static/assets2d/v2/${asset}.webp" alt=""></div>
        <span class="wi-cost">${cost} ${cost === 1 ? "Coin" : "Coins"}</span><h3>${title}</h3><p>${payoff}</p></section>`
      ).join("") + "</div>" +
      '<details><summary>Do Forever Coins expire?</summary><p>Forever Coins stay in your wallet until spent.</p></details><details><summary>Does my pass renew automatically?</summary><p>No. Choose another pass when you want to continue.</p></details>'
    );
  }
  function languages() {
    return (
      "<details><summary>" +
      labels().language +
      '</summary><div style="display:grid;grid-template-columns:repeat(3,1fr)">' +
      Object.keys(rows)
        .map((k, i) =>
          btn(
            "lang",
            [
              "English",
              "中文",
              "Tiếng Việt",
              "Indonesia",
              "日本語",
              "한국어",
              "Español",
              "Français",
              "Deutsch",
            ][i],
            k,
          ),
        )
        .join("") +
      "</div></details>"
    );
  }
  function accountList() {
    return (
      accounts()
        .map((a, i) =>
          btn("switch", a.user?.handle || a.user?.username || a.id, i),
        )
        .join("") + (user().id ? btn("logout", labels().logout) : "")
    );
  }
  function pref(k) {
    return btn(
      "pref",
      (k === "sound" && labels() === COPY.en ? "Sound & Ambient Music" : labels()[k]) +
        " " +
        (localStorage.getItem(
          k === "battery" ? "wi_v2_3d_off" : "wi_v2_" + k,
        ) === "1"
          ? "✓"
          : "○"),
      k,
    );
  }
  function gallery() {
    const s = state(),
      d = read("wi_v2_dreamlife", {}),
      t = labels();
    return (
      "<h3>" +
      t.gallery +
      "</h3>" +
      cgIds.filter(id => !s.gallery.includes(id)).map(id => '<figure class="wi-locked"><img width="140" src="static/assets2d/v2/covers/cover_' + id + '.webp" alt=""><figcaption>Unlock in ' + escape(window.DreamlifeData.STORIES.find(s => s.id === id)?.title || id) + ' (3 Coins)</figcaption></figure>').join("") + s.gallery
        .filter((id) => cgIds.includes(id))
        .map((id) => {
          const src = "static/assets2d/v2/cgs/cg_" + id + ".webp";
          return (
            '<figure><button data-wiap="zoom" value="' +
            id +
            '"><img width="140" src="' +
            src +
            '" alt="' +
            id.replaceAll("_", " ") +
            '"></button><a download href="' +
            src +
            '">' +
            t.download +
            "</a></figure>"
          );
        })
        .join("") +
      "<h3>" +
      t.wardrobe +
      "</h3>" +
      s.wardrobes.map(escape).join(", ") +
      "<h3>" +
      t.saves +
      "</h3>" +
      (d.characters || [])
        .map(
          (ch) =>
            (window.WhatIfChar2D?.renderHtml(ch.look, { label: ch.name }) ||
              "") + escape(ch.name),
        )
        .join(" ") +
      (d.achievements || []).map((a) => "<p>" + escape(a) + "</p>").join("")
    );
  }
  const tabs = [
    "profile",
    "coins",
    "redeem",
    "gallery",
    "preferences",
    "accounts",
  ];
  function overview() {
    const dream = read("wi_v2_dreamlife", {});
    const active = Object.values(dream.runs || {}).filter(run => run?.status === "playing").length;
    return '<div class="wi-overview">' + [
      [balance(), "Coins Balance"],
      [cgIds.filter(id => state().gallery.includes(id)).length + " / 6", "Unlocked Event CGs"],
      [(dream.characters || []).length + " / " + active, "Saved 2D Characters / Active Runs"],
    ].map(([value,label]) => `<section><strong>${value}</strong><small>${label}</small></section>`).join("") + "</div>";
  }
  function account() {
    const t = labels();
    return (
      "<nav>" +
      tabs.map((k) => btn("tab", t===COPY.en ? ({coins:"Coins & History",gallery:"Collection & Event CGs",redeem:"Redeem Code"}[k] || t[k]) : t[k], k)).join("") +
      "</nav><article><h2>" +
      t[tab] +
      "</h2>" +
      {
        profile: () => '<b class="wi-initial">' + escape(Array.from(name())[0].toUpperCase()) + "</b><h3>" + escape(name()) + "</h3><p>" + escape(user().email || user().handle || "") + "</p>" + title(state().plan) + overview() + btn("signin", "Sign in / Switch Account"),
        coins: () => {
          const total = balance(), free = read("wi_v2_wallet", {}).freeBalance || 0;
          return "<strong>"+total+" "+t.coins+"</strong><p>Free Weekly · "+free+"</p><p>Forever Coins · "+(total-free)+'</p><a href="#/pricing">Get Plans &amp; Forever Coins →</a>';
        },
        redeem: () =>
          "<form data-wiap-redeem><label>" +
          t.code +
          ' <input required name="code" placeholder="e.g. DREAMLIFE-50"></label><button>' +
          t.redeem +
          '</button><output role="status"></output></form>',
        gallery,
        preferences: () =>
          languages() +
          pref("sound") +
          pref("battery") +
          "<label>" +
          t.speed +
          '<select data-wiap-change="speed">' + ["slow","normal","fast"].map(speed =>
            '<option value="'+speed+'" '+(speed === (localStorage.getItem("wi_v2_speed") || "normal") ? "selected" : "")+'>'+title(speed)+'</option>').join("") + '</select></label>' ,
        accounts: () => accountList() + btn("signin", "+ Add Account"),
      }[tab]() + "</article>"
    );
  }
  function mount(el, route = location.hash, section, language) {
    if (language) lang = language;
    if (route === "#/account") tab = tabs.includes(section) ? section : "profile";
    host = el;
    view = route;
    refresh();
  }
  function refresh() {
    if (host?.isConnected)
      host.innerHTML = view === "#/pricing" ? pricing() : account();
    document
      .querySelectorAll("[data-coins-btn]")
      .forEach((el) => (el.textContent = balance() + " " + labels().coins));
  }
  function close() {
    pop?.remove();
    pop = null;
    trigger?.setAttribute("aria-expanded", "false");
    trigger = null;
  }
  function menu(el) {
    if (trigger === el) {
      close();
      return;
    }
    close();
    trigger = el;
    trigger.setAttribute("aria-expanded", "true");
    const t = labels();
    pop = document.createElement("aside");
    pop.style.cssText =
      "position:fixed;right:12px;z-index:9999;padding:16px;border:1px solid #cead76;background:#fff7e5;color:#382636;border-radius:14px;max-width:min(360px,90vw);max-height:70vh;overflow:auto";
    pop.style.top =
      Math.min(el.getBoundingClientRect().bottom + 4, innerHeight * 0.25) +
      "px";
    pop.innerHTML = el.hasAttribute("data-coins-btn")
      ? balance() +
        " " +
        t.coins +
        ladder() +
        '<a href="#/pricing">' +
        t.pricing +
        "</a>"
      : "<strong>" +
        escape(name()) +
        " · " +
        title(state().plan) +
        "</strong>" +
        languages() +
        pref("sound") +
        ["saves", "account", "pricing"]
          .map(
            (k, i) =>
              '<p><a href="#/' +
              k +
              '">' +
              [t.saves, t.profile, t.pricing][i] +
              "</a></p>",
          )
          .join("") +
        btn("replay", t.replay) +
        ' <a href="https://unfoldialab.com">Unfoldia</a>' +
        accountList();
    document.body.append(pop);
  }
  function modal(html) {
    sheet?.remove();
    sheet = document.createElement("dialog");
    sheet.style.cssText =
      "max-width:90vw;max-height:85vh;background:#fff7e5;border:1px solid #cead76;border-radius:16px;padding:18px";
    sheet.innerHTML = btn("dismiss", "×") + html;
    const current = sheet;
    sheet.onclose = () => current.remove();
    document.body.append(sheet);
    sheet.showModal();
  }
  function checkout(id) {
    if (!Object.hasOwn(plans, id) && !Object.hasOwn(packs, id)) return;
    modal(
      "<h2>" +
        labels().pay +
        "</h2>" +
        currency() +
        "<p>" +
        escape(id) +
        " · " +
        money(price(id)) +
        "</p>" +
        (staging()
          ? btn("claim", labels().claim, id)
          : '<a href="https://unfoldialab.com/pay?' +
            new URLSearchParams({
              product: id,
              currency: curr,
              cycle: plans[id] ? cycle : "once",
              app: "whatif",
            }) +
            '">' +
            labels().pay +
            "</a>"),
    );
    sheet.dataset.product = id;
  }
  function battery() {
    document.documentElement.setAttribute(
      "data-wi-3d-off",
      localStorage.getItem("wi_v2_3d_off") === "1" ? "1" : "0",
    );
    window.dispatchEvent(new Event("wi:3d-pause-check"));
  }
  document.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-profile-btn],[data-coins-btn]");
    if (el) {
      menu(el);
      return;
    }
    if (pop && !pop.contains(e.target)) close();
    const b = e.target.closest("[data-wiap]");
    if (!b) return;
    const v = b.value;
    switch (b.dataset.wiap) {
      case "tab":
        location.hash = "#/account/" + v;
        return;
      case "cycle":
        cycle = v;
        break;
      case "buy":
        checkout(v);
        return;
      case "dismiss":
        sheet.close();
        return;
      case "claim":
        if (staging() && sheet?.open && sheet.dataset.product === v) {
          sheet.close();
          await locked(() => {
            balance();
            const s = state();
            s.balance += 25;
            if (plans[v]) {
              s.plan = v;
              s.balance += plans[v][2];
              s.planUntil =
                Date.now() + (cycle === "yearly" ? 365 : 30) * 86400000;
              s.wardrobes = [
                ...new Set([
                  ...s.wardrobes,
                  ...outfits.slice(0, v === "starter" ? 2 : 4),
                ]),
              ];
              if (v !== "starter") s.gallery = cgIds.slice();
            }
            save(s);
          });
        }
        break;
      case "zoom":
        if (state().gallery.includes(v) && cgIds.includes(v))
          modal(
            '<img style="max-width:82vw;max-height:74vh" alt="' +
              v +
              '" src="static/assets2d/v2/cgs/cg_' +
              v +
              '.webp">',
          );
        return;
      case "lang":
        lang = v;
        localStorage.setItem("wi_v2_lang", v);
        document.documentElement.lang = v;
        const root = document.querySelector("[x-data]");
        if (root && window.Alpine?.$data)
          window.Alpine.$data(root).setLang?.(v);
        window.dispatchEvent(new CustomEvent("wi:language", { detail: v }));
        close();
        break;
      case "pref": {
        const k = v === "battery" ? "wi_v2_3d_off" : "wi_v2_" + v;
        localStorage.setItem(k, localStorage.getItem(k) === "1" ? "0" : "1");
        if (v === "battery") battery();
        if (v === "sound")
          window.WhatIfAudioV2?.setEnabled(localStorage.getItem(k) === "1");
        window.dispatchEvent(
          new CustomEvent("wi:preference", {
            detail: { key: v, value: localStorage.getItem(k) },
          }),
        );
        if (!b.hasAttribute("data-wi-3d-off")) b.textContent =
          labels()[v] + " " + (localStorage.getItem(k) === "1" ? "✓" : "○");
        break;
      }
      case "signin":
        window.Alpine.$data(document.querySelector("[x-data]")).openUaModal();
        return;
      case "logout":
        await auth().signOut?.();
        location.reload();
        return;
      case "switch": {
        const a = accounts()[Number(v)];
        if (a?.token) {
          for (const k of ["pe-session", "unfoldia_session"])
            localStorage.setItem(k, a.token);
          document.cookie =
            "unfoldia_session=" +
            encodeURIComponent(a.token) +
            ";path=/;SameSite=Lax" +
            (location.protocol === "https:" ? ";Secure" : "");
          localStorage.setItem("pe-me", JSON.stringify({ user: a.user }));
          location.reload();
        }
        return;
      }
      case "replay":
        close();
        window.WhatIfTutorialV2?.open(lang);
        return;
    }
    refresh();
  });
  document.addEventListener("submit", async (e) => {
    if (!e.target.matches("[data-wiap-redeem]")) return;
    e.preventDefault();
    const f = e.target;
    try {
      f.querySelector("output").textContent =
        labels()[(await redeem(f.elements.code.value)) ? "claimed" : "invalid"];
    } catch {
      f.querySelector("output").textContent = labels().invalid;
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.dataset.wiapChange === "currency") {
      curr = e.target.value;
      if (sheet?.open) checkout(sheet.dataset.product);
      refresh();
    }
    if (e.target.dataset.wiapChange === "speed")
      localStorage.setItem("wi_v2_speed", e.target.value);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && pop) {
      trigger.focus();
      close();
    }
  });
  window.addEventListener("hashchange", () => {
    close();
    sheet?.close();
    
  });
  battery();
  window.WhatIfAccountPricingV2 = {
    COPY,
    plans,
    packs,
    price,
    state,
    balance,
    redeem,
    unlock,
    spend(action) {
      return locked(() => {
        const costs = { rewind: 1, custom: 5 };
        if (!Object.hasOwn(costs, action)) return false;
        balance();
        const s = state();
        const included =
          action === "rewind"
            ? s.plan !== "free"
            : ["plus", "pro"].includes(s.plan);
        const amount = included ? 0 : costs[action];
        if (s.balance < amount) return false;
        s.balance -= amount;
        save(s);
        return true;
      });
    },
    switcher: () => accounts().map((a,i) => btn("switch", a.user?.handle || a.user?.username || a.id, i)).join(""),
    headerHtml,
    mount,
    account,
    pricing,
    checkout,
  };
})();
