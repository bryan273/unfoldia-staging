const keys="intent decision cost both see fiction story skip tm dl help change promise support real dream explore stories try menu account settings timelines saved language sign replay pricing close back next practice gain pay risk unavailable retry sound motion knowledge enter resume saves".split(" ");
const rows={
 en:"What brings you here?|A real decision|Weigh the cost|Just exploring|See both worlds|Another life|Enter a story|Skip intro|Time Machine|Dream Life|How it works|Change door|What if you chose differently?|Explore the cost of a real decision or live a story shaped by your choices.|Test a real choice against possible outcomes.|Choose a character and shape a fictional life.|Explore decisions|Explore stories|Try 45s|Menu|Account|Settings|My timelines|My stories|Language|Sign in|Replay tutorial|Pricing|Close|Back|Next|Practice|Gain|Cost|Uncertainty|Unavailable|Retry|Sound|Reduce motion|How real experiences inform simulations|Enter|Resume|All saves",
 zh:"你为何而来？|现实抉择|权衡代价|随处看看|探索两个世界|另一种人生|进入故事|跳过开场|时光机|梦想人生|玩法|重新选门|如果当时选了另一条路？|衡量现实选择的代价，或亲手改写故事。|看看一个真实选择可能带来的结果。|选择角色，塑造虚构人生。|探索抉择|探索故事|试玩 45 秒|菜单|账户|设置|我的时间线|我的故事|语言|登录|重玩教程|价格|关闭|返回|下一步|练习|收获|代价|不确定性|暂不可用|重试|声音|减少动态效果|真实经历如何启发模拟|进入|继续|全部存档",
 vi:"Điều gì đưa bạn đến đây?|Quyết định thật|Cân nhắc cái giá|Khám phá|Xem cả hai thế giới|Đời khác|Vào truyện|Bỏ qua|Cỗ máy thời gian|Cuộc đời mơ ước|Cách chơi|Đổi cửa|Nếu bạn chọn khác đi?|Cân nhắc cái giá của quyết định thật hoặc bước vào câu chuyện do bạn định hình.|Thử một lựa chọn và xem kết quả có thể xảy ra.|Chọn nhân vật và định hình cuộc sống hư cấu.|Thử quyết định|Khám phá truyện|Thử 45s|Menu|Tài khoản|Cài đặt|Dòng thời gian|Truyện của tôi|Ngôn ngữ|Đăng nhập|Chơi lại|Giá|Đóng|Quay lại|Tiếp|Tập chơi|Lợi ích|Cái giá|Bất định|Chưa khả dụng|Thử lại|Âm thanh|Giảm chuyển động|Trải nghiệm thực trong mô phỏng|Vào|Tiếp tục|Tất cả bản lưu",
 id:"Apa tujuanmu?|Pilihan nyata|Timbang biaya|Jelajahi|Lihat keduanya|Hidup lain|Masuk cerita|Lewati|Mesin Waktu|Hidup Impian|Cara bermain|Ganti pintu|Jika pilihanmu berbeda?|Uji keputusan nyata atau jalani cerita pilihanmu.|Lihat kemungkinan hasil keputusanmu.|Pilih tokoh dan bentuk kisahnya.|Uji pilihan|Lihat cerita|Coba 45d|Menu|Akun|Pengaturan|Linimasa saya|Cerita saya|Bahasa|Masuk|Ulangi panduan|Harga|Tutup|Kembali|Lanjut|Latihan|Manfaat|Biaya|Ketidakpastian|Belum tersedia|Coba lagi|Suara|Kurangi gerakan|Pengalaman nyata dalam simulasi|Masuk|Lanjutkan|Semua simpanan",
 ja:"何を探していますか？|現実の選択|代償を考える|探索する|両方の世界へ|別の人生|物語に入る|スキップ|タイムマシン|夢の人生|遊び方|扉を変える|別の道を選んでいたら？|現実の決断の代償を探るか、選択で変わる物語を生きる。|実際の選択の結果を試す。|人物を選び物語を紡ぐ。|決断を試す|物語を探す|45秒体験|メニュー|アカウント|設定|タイムライン|私の物語|言語|ログイン|再体験|料金|閉じる|戻る|次へ|練習|利点|代償|不確実性|利用不可|再試行|音声|動きを減らす|実体験とシミュレーション|入る|続きから|すべてのセーブ",
 ko:"어떤 이유로 오셨나요?|현실 선택|대가 따지기|둘러보기|두 세계 보기|다른 삶|이야기 시작|건너뛰기|타임머신|꿈의 삶|이용 방법|문 변경|다르게 선택했다면?|현실의 결정을 시험하거나 선택으로 이야기를 만들어 보세요.|현실의 선택이 낳을 결과를 살펴보세요.|인물을 골라 가상의 삶을 그려 보세요.|결정 탐색|이야기 탐색|45초 체험|메뉴|계정|설정|내 타임라인|내 이야기|언어|로그인|다시 체험|가격|닫기|뒤로|다음|연습|이득|대가|불확실성|사용 불가|다시 시도|소리|동작 줄이기|실제 경험과 시뮬레이션|입장|이어하기|모든 저장",
 es:"¿Qué te trae aquí?|Decidir|Sopesa el coste|Explorar|Ambos mundos|Otra vida|Vive un relato|Saltar|Máquina del tiempo|Vida soñada|Cómo jugar|Cambiar puerta|¿Y si eligieras otro camino?|Evalúa una decisión real o vive una historia que tú decides.|Prueba una decisión y sus posibles resultados.|Elige personaje y dale forma a su vida.|Ver decisiones|Ver relatos|Probar 45s|Menú|Cuenta|Ajustes|Mis líneas de tiempo|Mis relatos|Idioma|Entrar|Repetir tutorial|Precios|Cerrar|Atrás|Seguir|Práctica|Ganancia|Coste|Incertidumbre|No disponible|Reintentar|Sonido|Reducir movimiento|Experiencias reales en las simulaciones|Entrar|Continuar|Todas las partidas",
 fr:"Que cherchez-vous ?|Un choix réel|Peser le coût|Explorer|Les deux mondes|Autre vie|Vivre un récit|Passer|Machine à remonter le temps|Vie rêvée|Guide|Changer de porte|Et si vous choisissiez autrement ?|Pesez une décision réelle ou vivez un récit façonné par vos choix.|Testez un choix et ses effets possibles.|Choisissez un personnage et façonnez sa vie.|Voir les choix|Voir les récits|Essai 45s|Menu|Compte|Réglages|Mes parcours|Mes récits|Langue|Connexion|Rejouer le guide|Tarifs|Fermer|Retour|Suite|Essai|Gain|Coût|Incertitude|Indisponible|Réessayer|Son|Réduire le mouvement|Expériences réelles et simulations|Entrer|Reprendre|Toutes les sauvegardes",
 de:"Was führt dich her?|Eine Wahl|Kosten prüfen|Erkunden|Beide Welten|Neues Leben|Zur Geschichte|Überspringen|Zeitmaschine|Traumleben|Spielhilfe|Tür wechseln|Was wäre, wenn du anders wählst?|Prüfe eine echte Entscheidung oder gestalte eine Geschichte.|Teste eine Wahl und ihre möglichen Folgen.|Wähle eine Figur und bestimme ihr Leben.|Wahl erkunden|Geschichten|45s testen|Menü|Konto|Einstellungen|Meine Zeitlinien|Meine Geschichten|Sprache|Anmelden|Anleitung erneut spielen|Preise|Schließen|Zurück|Weiter|Übung|Gewinn|Kosten|Unsicherheit|Nicht verfügbar|Erneut versuchen|Ton|Bewegung reduzieren|Echte Erfahrungen in Simulationen|Weiter|Fortsetzen|Alle Spielstände"
};
// First-class languages: full story, catalogue and shell coverage, offered
// on the landing page, the Story Hub and inside chapters. The rest stay in Settings.
export const firstClass=["vi","en","zh","id"];
export const languageNames={vi:"Tiếng Việt",en:"English",zh:"中文",id:"Bahasa Indonesia",
  ja:"日本語",ko:"한국어",es:"Español",fr:"Français",de:"Deutsch"};
export const shortNames={vi:"VI",en:"EN",zh:"中文",id:"ID"};
// A compact VI / EN / ZH / ID switch. setLang persists through the app profile.
export function langQuick(current,setLang,label){
  const nav=document.createElement("nav");
  nav.className="lang-quick";nav.setAttribute("aria-label",label);
  for(const id of firstClass){
    const b=document.createElement("button");
    b.type="button";b.textContent=shortNames[id];b.title=languageNames[id];
    b.lang=id==="zh"?"zh-CN":id;b.dataset.langOption=id;
    b.setAttribute("aria-pressed",String(current===id));
    b.onclick=()=>setLang(id);
    nav.append(b);
  }
  return nav;
}
export function translate(vm) {
  const words=(rows[vm.lang]||rows.en).split("|");
  return (key,args)=>words[keys.indexOf(key)]||vm.t(key,args);
}
