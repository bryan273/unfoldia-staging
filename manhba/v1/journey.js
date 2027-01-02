// Each choice records its mission, interaction and optional input. Replay derives all
// permissions and inventory from that single ordered history, including pending replies.
export const missions = {}
export const beats = {}
export const names = [
 'Vị Ương|Weiyang|未央','Vô Trần|Wuchen|无尘','Vong Xuyên|Wangchuan|忘川','Hoài An|Huai’an|怀安',
 'Mộ Bạch|Mubai|暮白','Sơ Hành|Chuxing|初行','Vân Quy|Yungui|云归','Thanh Hoài|Qinghuai|清怀',
 'Tịch Ngôn|Jiyan|寂言','Vô Ưu|Wuyou|无忧','Vãn Ninh|Wanning|晚宁','Tri Ý|Zhiyi|知意',
 'Mộ Tuyết|Muxue|暮雪','Sơ Nguyệt|Chuyue|初月','Vân Thư|Yunshu|云舒','Thanh Ly|Qingli|清璃','Tịch Nhiên|Jiran|寂然'
]
export function local(line,lang){
 if(!line)return ''
 const a=line.split('|')
 if(a.length===1)return line
 return a[lang==='vi'?0:lang==='zh-CN'?a.length-1:lang==='id'&&a.length===4?2:1]
}
export const alias=(v,lang)=>typeof v==='number'?local(names[v],lang):v
export const cleanName=v=>String(v).normalize('NFC').trim().replace(/\s+/gu,' ')
export const nameOK=v=>Number.isInteger(v)?v>=0&&v<names.length:
 typeof v==='string'&&v===cleanName(v)&&/^[\p{L}][\p{L}\p{M} ’'·-]{0,23}$/u.test(v)
let chapter,prior
function mission(id,place,title){
 chapter=missions[id]={id,place,title}
}
function beat(key,x,d,focus,prompt,...choices){
 const point=beats[key]={key,x,d,focus,prompt,choices,chapter,next:null}
 if(prior)prior.next=key
 prior=point
}
const choice=(title,line,change=null,to='')=>({title,line,change,to})
const retry=(title,line)=>({title,line,retry:true})
const flag=key=>s=>{s[key]=true}
const wait=retry('Đợi một lát|Wait a little|Tunggu sebentar|再等等','Cứ thong thả. Ta sẽ chờ.|Take your time. I’ll wait.|Pelan-pelan saja. Aku akan menunggu.|慢慢来。我会等。')
const yes='Đồng ý|Agree|Setuju|答应'
const observe='Quan sát|Watch|Amati|观察'
const back='Đặt xuống|Set down|Letakkan|放下'
const hush=retry(back,'Đã đặt lại chỗ cũ.|Back in its place.|Sudah dikembalikan.|已放回原处。')
const inn='Tam Sinh Quán|Sansheng Inn|Penginapan Sansheng|三生客栈'
const po='Mạnh Bà|Meng Po|孟婆'
const soul='Thẩm Tố Lăng|Shen Suling|沈素绫'
const guest='Cố Hoài Tín|Gu Huaixin|顾怀信'
export const people={po,soul,guest,judge:'Thôi Phán Quan|Judge Cui|Hakim Cui|崔判官',guard:'Ngưu Đầu|Ox-Head|Kepala Kerbau|牛头',guide:'Bạch Vô Thường|Bai Wuchang|白无常',seller:'Giang Vân Khê|Jiang Yunxi|江云溪'}
mission('H02','Quỷ Môn Quan|Guimen Gate|Gerbang Guimen|鬼门关','Người không thể khai tên|The missing name|Nama yang tertahan|报不出的名字')
beat('queue',0,2,'guard','Xem người đi trước qua cửa|Watch the spirit ahead|Amati arwah di depan|看前面的亡魂过关',
 choice(observe,'“Lục Nghi, thợ dệt.” Một dấu son. Cửa mở. “Người tiếp theo!”|“Lu Yi, weaver.” One red seal. The gate opens. “Next!”|“Lu Yi, penenun.” Satu cap merah. Gerbang terbuka. “Berikutnya!”|“陆仪，织工。”朱印落下，大门开启。“下一位！”',flag('witnessed')))
beat('name',0,5,'guard','Bước tới. “Tên cô là gì?”|Step up. “Your name?”|Maju. “Siapa namamu?”|向前。“你叫什么名字？”',
 choice('Thử xưng tên|Try to answer|Coba sebut nama|试着说出名字','Môi mình mấp máy. Chẳng có âm thanh nào. Mã Diện đặt bút xuống.|My lips move. No sound comes. Horse-Face lays down his brush.|Bibirku bergerak. Sunyi. Wajah Kuda meletakkan kuasnya.|嘴唇动了，却发不出声。马面搁下了笔。',flag('failedName')),
 retry('Đi qua|Cross|Lewati|通行','“Khoan. Ai cũng phải khai tên.”|“Wait. Everyone must give a name.”|“Tunggu. Semua wajib menyebut nama.”|“留步。人人都须报上姓名。”'))
beat('writ',0,5,'guide','Bạch Vô Thường chìa tờ giấy đón hồn.|Bai Wuchang holds out the summons.|Bai Wuchang mengulurkan surat jemput.|白无常递出拘魂牒。',
 choice('Nhìn dấu son|Examine the seal|Periksa cap|看朱印','“Giờ Tý. Dấu có thật, nhưng dòng tên bỏ trống. Theo ta đến điện.”|“Midnight. A genuine seal, yet the name is blank. Follow me to the court.”|“Tengah malam. Cap asli, kolom nama kosong. Ikuti aku ke balai.”|“子时。印是真的，姓名却空着。随我去判官殿。”',flag('writ')))
mission('H03','Phong Đô Thành|Fengdu|酆都城','Thành của người đã khuất|City of the departed|Kota para arwah|亡者之城')
beat('fork',0,4,'guide','Theo sứ giả tới ngã rẽ|Follow the envoy to the fork|Ikuti utusan ke simpang|跟随使者到岔路',
 choice('Dãy đèn bên trái|Left lanterns|Lentera kiri|左边灯巷','Bên trái, người ta treo tên lên từng ngọn đèn.|On the left, they hang a name on each lantern.|Di kiri, tiap lentera digantungi nama.|左边的每盏灯上都挂着名字。',s=>s.route=-1,'west'),
 choice('Bến thuyền bên phải|Right quay|Dermaga kanan|右边渡口','Tiếng mái chèo vọng từ dưới bậc đá.|Oars knock beneath the steps.|Kayuh beradu di bawah tangga.|石阶下传来桨声。',s=>s.route=1,'east'))
const arch=choice('Gọi người dẫn đường|Call the envoy|Panggil utusan|呼唤使者','“Cửa có rèm mực kia. Đừng lạc trong dòng người.”|“The doors with ink curtains. Stay close.”|“Pintu bertirai hitam itu. Tetap dekat.”|“墨帘后便是。跟紧我。”',flag('called'),'archive')
beat('west',-2.6,9,'guide','Rẽ trái, tìm sứ giả|Find the envoy on the left|Cari utusan di kiri|左转找到使者',arch)
beat('east',2.6,9,'guide','Rẽ phải, tìm sứ giả|Find the envoy on the right|Cari utusan di kanan|右转找到使者',arch)
beat('archive',0,14,'door','Đến cửa kho hồ sơ|Reach the archives|Capai gerbang arsip|前往档案门',
 choice('Vén rèm|Part the curtain|Singkap tirai|掀帘','Hàng nghìn trang giấy cùng lật.|A thousand pages turn at once.|Seribu halaman membalik serentak.|千页齐翻。'))
mission('H04','Phán Quan Điện|Hall of Judgment|Balai Pengadilan|判官殿','Sổ Sinh Tử|Register of Life and Death|Kitab Hidup dan Mati|生死簿')
beat('search',0,4,'judge','Thôi Phán Quan hỏi về điều cuối cùng cô nhớ.|Judge Cui asks what you remember last.|Hakim Cui menanyakan ingatan terakhirmu.|崔判官问起最后的记忆。',
 choice('Hai tiếng gõ|Two knocks|Dua ketukan|两声敲门','“Ta ghi lời cô. Giờ hãy đối chiếu giờ trên ấn với sổ.”|“I’ll record your words. Match the seal’s hour to the register.”|“Kucatat. Cocokkan jam pada cap dengan kitab.”|“记下了。用印上的时辰查簿。”',s=>s.memory='knock'),
 choice('Mưa ngược|Rising rain|Hujan terbalik|倒流的雨','“Mưa rơi lên trời ư? Xem giờ trên ấn.”|“Rain falling up? Check the hour on the seal.”|“Hujan naik ke langit? Periksa jam pada cap.”|“雨往天上落？看印上的时辰。”',s=>s.memory='rain'))
beat('seal',0,4,'book','Ấn ghi nửa đêm. Chọn trang sổ.|Midnight seal. Select the matching page.|Cap tengah malam. Pilih halaman yang cocok.|印记为午夜。翻到对应的一页。',
 retry('Ngọ · 12:00|Noon · 12:00|Siang · 12:00|午时 · 12:00','Trang này ghi lúc mặt trời đứng bóng.|This page records the midday sun.|Halaman ini mencatat matahari di atas kepala.|此页记的是正午。'),
 choice('Tý · 00:00|Midnight · 00:00|Tengah malam · 00:00|子时 · 00:00','“Đêm ấy có sáu người. Sáu tên đều đã đối chiếu. Chưa tìm được cô.”|“Six arrivals. All six accounted for. We haven’t found you.”|“Enam kedatangan, enam nama cocok. Kami belum menemukanmu.”|“当夜六人，均已核实。暂未查到你。”',flag('searched')))
beat('facts',0,4,'book','Điều nào có thể ghi là sự thật?|What can you record as fact?|Mana yang bisa dicatat sebagai fakta?|哪一项是事实？',
 choice('Chưa có tên khớp|No match found yet|Belum ada yang cocok|尚无匹配','Sổ tay mở ra. Có lẽ một dòng đã nhòe… đó chỉ là suy đoán.|Your journal opens. Perhaps a line blurred… only a guess.|Jurnal terbuka. Mungkin satu baris luntur… baru dugaan.|手记开启。也许有一行被水洇了……只是猜测。',flag('journal')),
 retry('Ta chưa từng tồn tại|I never existed|Aku tak pernah ada|我从未存在','“Đừng để một trang giấy quyết định điều đó.”|“Don’t let one page decide that.”|“Jangan biarkan selembar kertas menentukan itu.”|“莫让一页纸替你下定论。”'))
mission('H05','Vong Xuyên Hà|Wangchuan River|Sungai Wangchuan|忘川河','Bóng hình dưới nước|A late reflection|Bayang terlambat|水中身影')
beat('river',0,4,'reflect','Đến bờ, nhìn sang phải về phía nước|At the bank, turn right to the water|Di tepi, tengok ke kanan ke air|到岸边向右看水面',
 choice('Soi bóng|Look into the water|Tatap pantulan|凝视倒影','Mình đã dừng lại… sao bóng vẫn cử động?|I’ve stopped… why is my reflection still moving?|Aku sudah berhenti… mengapa bayanganku masih bergerak?|我已经停下了……水中的我怎么还在动？',flag('reflection')))
beat('bank',0,2,'path','Lùi khỏi mép nước|Step back from the water|Mundur dari tepi air|退离水边',
 choice('Rời bờ|Leave the bank|Tinggalkan tepian|离岸','Bóng tan vào ba vòng sóng.|Three ripples swallow the image.|Tiga riak menelan bayangan.|三道涟漪吞没了倒影。'))
mission('H06','Tam Sinh Thạch|Stone of Three Lives|Batu Tiga Kehidupan|三生石','Dấu vết của ba kiếp|Traces of three lives|Jejak tiga kehidupan|三世痕迹')
beat('stone',0,2,'stone','Xem một linh hồn đặt tay lên đá|Watch another soul touch the stone|Amati arwah menyentuh batu|看别人触碰三生石',
 choice(observe,'Ba vòng sáng. Một đứa trẻ, một mái nhà, một ngôi mộ.|Three rings of light. A child, a roof, a grave.|Tiga cincin cahaya. Anak, atap, nisan.|三圈光。幼童、屋檐、坟冢。',flag('rings')),
 retry('Chạm ngay|Touch now|Sentuh dulu|先触碰','Vẫn chưa đến lượt mình.|It’s not my turn yet.|Belum giliranku.|还没轮到我。'))
beat('touch',0,4.6,'stone','Áp tay lên Tam Sinh Thạch|Lay your hand on the stone|Tempelkan telapak ke batu|将手贴上三生石',
 choice('Chạm|Touch|Sentuh|触碰','Chỉ một vệt sáng đứt quãng. Tiếng gõ ấy… từ bên kia cánh cửa?|One broken arc. That knock… from the other side of the door?|Hanya satu lengkung patah. Ketukan itu… dari balik pintu?|只有一道断光。那敲门声……来自门的另一边吗？',flag('fragment')))
mission('H07','Nại Hà Kiều|Naihe Bridge|Jembatan Naihe|奈何桥','Bước qua Nại Hà|Across the river|Seberangi sungai|独渡奈何')
beat('span',0,7,'path','Tự bước tới trụ cầu đầu tiên|Walk alone to the first pillar|Berjalan sendiri ke pilar pertama|独自走到第一根桥柱',
 choice('Dừng chân|Stop|Berhenti|停步','Chỉ còn tiếng bước chân mình.|Only my footsteps remain.|Tinggal bunyi langkahku.|只剩我的脚步。',flag('pillar')))
beat('turn',0,7,'turn','Quay nhìn lại đoàn người|Look back at the procession|Tengok rombongan di belakang|回头望向人群',
 choice('Lắng nghe|Listen|Dengarkan|聆听','Không ai gọi tên mình.|No one calls my name.|Tak seorang pun memanggil namaku.|无人唤我的名字。',flag('alone')))
beat('cross',0,18,'path','Qua nốt nhịp cầu|Cross the far span|Seberangi sisa jembatan|走过最后一跨',
 choice('Bước xuống|Step off|Turun|下桥','Một ô cửa sáng lên bên kia mây.|A window lights beyond the clouds.|Jendela menyala di balik awan.|云外亮起一扇窗。'))
mission('H08','Vọng Hương Đài|Terrace of Last Glances|Anjungan Pulang|望乡台','Ngoảnh lại nhân gian|One last look home|Sekilas dunia fana|回望人间')
beat('home',0,4,'window','Từ lan can, nhìn sang trái tìm ánh đèn|At the rail, turn left to the light|Di pagar, tengok cahaya di kiri|到栏边向左寻找灯火',
 choice('Nhìn qua mây|Look through the clouds|Tatap balik awan|望穿云层','Cửa sổ ấy… vẫn có người để đèn cho mình sao?|That window… is someone still leaving a light for me?|Jendela itu… masih adakah yang menyalakan lampu untukku?|那扇窗……还有人在为我留灯吗？',flag('home')))
beat('farewell',0,4,'path','Khi nào sẵn lòng…|When you’re ready…|Saat kau siap…|等你愿意时……',
 choice('Quay đi|Turn away|Berpaling|转身','Mình sẽ giữ lại chút ánh sáng ấy.|I’ll carry that little light.|Akan kubawa secercah cahaya itu.|我会记住那一点光。'),wait)
mission('H09','Đình Mạnh Bà|Meng Po’s Pavilion|Paviliun Meng Po|孟婆亭','Một bát canh quên lãng|A bowl of forgetting|Semangkuk pelupa|一碗忘忧汤')
beat('ritual',0,2,'po','Xem Mạnh Bà tiễn khách|Watch Meng Po see a guest off|Amati Meng Po melepas tamu|看孟婆送客',
 choice(observe,'“Con đã sẵn lòng.” Khách uống cạn. Một đốm sáng bay qua sông.|“I’m ready.” The guest drinks. A light drifts across the water.|“Aku siap.” Tamu itu minum. Sekilas cahaya melintasi air.|“我愿意了。”客人饮尽，一点光飘过河面。',flag('ritual')))
beat('explain',0,4.6,'po','“Sứ giả nói con không có tên trong sổ.”|“The envoy says they couldn’t find your name.”|“Utusan bilang namamu belum ditemukan.”|“使者说，簿上没查到你的名字。”',
 choice('Bà biết con là ai không?|Do you know who I am?|Ibu tahu siapa aku?|您知道我是谁吗？','“Ta cũng chưa biết. Nếu con muốn, một ngụm nhỏ sẽ cho ta xem ký ức có chịu rời đi không.”|“I don’t know either. If you wish, one sip will show whether memory can let go.”|“Aku pun belum tahu. Jika kau mau, seteguk saja untuk melihat apakah ingatanmu bisa lepas.”|“我也不知。若你愿意，浅尝一口，看看记忆能否离去。”'))
beat('consent',0,4.6,'po','“Con có muốn thử không?”|“Would you like to try?”|“Maukah kau mencoba?”|“可愿一试？”',
 choice('Đón bát|Take the bowl|Terima mangkuk|接过碗','Bát sứ ấm đến tận đầu ngón tay.|Porcelain warms my fingertips.|Porselen menghangatkan ujung jariku.|瓷碗的暖意传到指尖。',flag('drinkConsent')),wait)
beat('sip',0,4.6,'sip','Tự nâng bát lên|Lift the bowl yourself|Angkat mangkuk sendiri|亲手举碗',
 choice('Nhấp một ngụm|Take a sip|Teguk sedikit|轻啜','Mưa. Hai tiếng gõ. Sợi dây đỏ trong tay… mình vẫn nhớ.|Rain. Two knocks. Red cord between my fingers… I still remember.|Hujan. Dua ketukan. Tali merah di jariku… aku masih ingat.|雨。两声敲门。指间的红绳……我还记得。',flag('drank')),wait)
beat('test',0,4.6,'po','“Cho ta xem Hồn Quang của con.”|“Let me see your soul light.”|“Izinkan aku melihat cahaya jiwamu.”|“让我看看你的魂光。”',
 choice(yes,'“Không thấy Hồn Quang. Cũng chẳng cảm nhận được chấp niệm. Đêm nay con ngủ ở đâu?”|“No soul light in sight. I sense no attachment either. Where will you sleep tonight?”|“Cahaya jiwa tak tampak. Keterikatan pun tak terasa. Malam ini kau tidur di mana?”|“看不见魂光，也察觉不到执念。今夜你在哪儿歇息？”',flag('examined')),wait)
beat('offer',0,4.6,'po','“Ở lại quán, giúp ta đón khách nhé?”|“Stay at my inn and help me welcome guests?”|“Mau tinggal di penginapanku dan membantu menyambut tamu?”|“留下住在客栈，帮我迎客，可好？”',
 choice('Con xin ở lại|Stay and help|Tinggal dan membantu|愿意留下','“Vậy từ nay con là trợ lý của ta. Đây là chìa khóa nhà.”|“Then you’re my assistant. Here’s the key to our home.”|“Kalau begitu, mulai kini kau asistensku. Ini kunci rumah kita.”|“从今往后，你就是我的助手了。这是家里的钥匙。”',flag('accepted')),wait)
mission('A01',inn,'Một cái tên mới|A borrowed name|Nama panggilan baru|新名字')
beat('alias',0,0,'alias','“Vị Ương… đêm còn dài. Hay con thích tên khác?”|“Weiyang… the night is young. Or would you prefer another name?”|“Weiyang… malam masih panjang. Kau lebih suka nama lain?”|“未央，长夜未尽。可有更喜欢的名字？”',
 choice('Xác nhận tên|Confirm name|Konfirmasi nama|确定名字','“{name}, về nhà thôi.”|“{name}, let’s go home.”|“{name}, mari pulang.”|“{name}，回家吧。”',(s,v)=>s.alias=v))
mission('A02',inn,'Nơi ngươi sẽ ở|A place to stay|Tempat tinggalmu|落脚之处')
beat('hall',0,3,'door','Tìm sơ đồ trong đại sảnh|Find the floor plan in the hall|Cari denah di aula|在大堂寻找平面图',
 choice('Mở bản đồ|Unfold the map|Buka denah|展开地图','Sảnh chính, hành lang phía đông, rồi phòng mình.|The hall, the east corridor, then my room.|Aula, selasar timur, lalu kamarku.|大堂，东廊，然后是我的房间。',flag('hall')))
beat('room',2.8,7,'room','Mở phòng ở cuối hành lang phải|Unlock the room on the right|Buka kamar di kanan|打开右侧的房间',
 choice('Dùng chìa khóa|Use the key|Gunakan kunci|用钥匙','Gió lùa qua khung cửa hỏng. Ở đây từng có người ngủ.|A draft through a broken screen. Someone slept here once.|Angin masuk lewat kisi rusak. Dahulu ada yang tidur di sini.|破窗漏风。曾有人在这里安睡。',flag('room')))
mission('A03',inn,'Những người không còn sống|Those who remain|Mereka yang tinggal|留下的人')
const ask=choice('Hỏi Mạnh Bà|Ask Meng Po|Tanya Meng Po|问孟婆','“Linh hồn mang theo cả những thói quen rất nhỏ.”|“Souls carry even their smallest habits with them.”|“Kebiasaan sekecil apa pun bisa terbawa arwah.”|“魂魄会带走生前最微小的习惯。”',flag('asked'),'watch')
const watch=choice('Nhìn tay khách|Watch her hands|Amati tangan tamu|观察客人的手','Nàng khâu vào khoảng không. Mỗi mũi, nàng lại nhìn ra cửa.|She sews the air. With every stitch she glances at the door.|Ia menjahit udara. Tiap tusukan, ia menoleh ke pintu.|她对空缝衣。每缝一针，就望一眼门。',flag('watched'),'ask')
beat('lesson',0,4,'soul','Quan sát khách và hỏi thầy|Watch the guest and ask your teacher|Amati tamu dan tanyai guru|观察客人，请教师父',ask,watch)
beat('watch',0,4,'soul','Thói quen nào còn lại?|Which habit stayed?|Kebiasaan mana yang tertinggal?|留下了什么习惯？',{...watch,to:'permission'})
beat('ask',0,4,'po','Hỏi về cử chỉ ấy|Ask about that gesture|Tanyakan gerak itu|询问这个动作',{...ask,to:'permission'})
mission('A04',inn,'Ánh sáng trong linh hồn|Light within|Cahaya dalam jiwa|魂中之光')
beat('permission',0,4,'soul','Mạnh Bà trao Hồn Kính. Xin phép khách.|Meng Po gives you the Soul Mirror. Ask permission.|Meng Po menyerahkan Cermin Jiwa. Minta izin tamu.|孟婆交给你魂镜。先征得同意。',
 choice('Tôi có thể soi không?|May I look?|Boleh aku melihat?|可以照一下吗？','“Được. Nhưng xin đừng nói thay tôi.”|“Yes. But please don’t speak for me.”|“Boleh. Tapi biarkan aku bicara sendiri.”|“好。但请别替我说话。”',flag('consent')),wait)
beat('focus',0,4,'mirror','Chỉnh Hồn Kính đến khi hai vòng trùng nhau|Align both rings in the Soul Mirror|Sejajarkan dua lingkaran Cermin Jiwa|调节魂镜使双环重合',
 choice('Ghi nhịp sáng|Record pulse|Catat denyut|记下节律','Hai nhịp ngắn, một khoảng trống. Ánh xanh tách đôi khi nàng nhìn ra cửa.|Two short pulses, a pause. Blue light splits when she looks at the door.|Dua denyut, jeda. Cahaya biru terbelah saat ia menoleh ke pintu.|两短一停。她望向门时蓝光分成两缕。',flag('pattern')),hush)
mission('A05',inn,'Ngọn đèn dẫn đường|The guiding lantern|Lentera penuntun|引魂灯')
beat('trail',0,4,'soul','“Ánh sáng hướng ra cửa. Cho tôi theo dấu nhé?”|“The light points to the door. May I follow it?”|“Cahaya menuju pintu. Boleh kutelusuri?”|“光指向门口。我能循迹看看吗？”',
 choice('Chờ nàng gật đầu|Wait for her nod|Tunggu anggukannya|等她点头','“Đến bậc cửa thôi nhé.”|“Only as far as the threshold.”|“Hanya sampai ambang pintu, ya.”|“只到门槛为止。”',flag('traceConsent')),
 retry('Đi ngay|Go now|Langsung pergi|立刻出发','Ngọn đèn không sáng. Mình chưa được phép.|The lantern stays dark. I haven’t asked permission.|Lentera tetap gelap. Aku belum mendapat izin.|灯没有亮。还未得到许可。'))
beat('light',0,4,'lamp','Thắp Dẫn Hồn Đăng|Light the Guiding Lantern|Nyalakan Lentera Penuntun|点燃引魂灯',
 choice('Châm lửa|Light wick|Sulut sumbu|点灯','Một sợi chỉ sáng nối ghế với bậc cửa.|A bright thread runs from the chair to the threshold.|Benang bercahaya menghubungkan kursi dan ambang pintu.|一根光线从椅边伸向门槛。',flag('lamp')),hush)
mission('A06',inn,'Những dấu vết thất lạc|A lost trail|Jejak yang hilang|失落的踪迹')
beat('thread',-2.5,5.5,'trace','Tìm sợi chỉ bên ghế trái|Find the thread by the left chair|Temukan benang di kursi kiri|查看左侧椅边的丝线',
 choice('Nhặt chỉ|Lift thread|Ambil benang|拾起丝线','Chỉ xanh thắt hai nút nhỏ.|Blue thread with two tiny knots.|Benang biru dengan dua simpul kecil.|蓝线打着两个小结。',flag('thread')))
beat('coat',2.7,7,'trace','So sánh đường khâu ở cửa|Compare the stitching by the door|Bandingkan jahitan dekat pintu|比对门边的针脚',
 choice('Ghép hai nút|Match the knots|Cocokkan simpul|对照双结','Hai nút y hệt trên tay áo trẻ con. Một bên tay còn dang dở.|The same two knots on a child’s sleeve. One cuff is unfinished.|Dua simpul sama di lengan baju anak. Satu ujung belum selesai.|小衣袖上有同样的双结。一边袖口还没缝完。',flag('coat')),
 retry('Chỉ so màu|Compare colour alone|Bandingkan warna saja|只看颜色','Trong quán có rất nhiều chỉ xanh.|There is blue thread all over the inn.|Banyak benang biru di penginapan.|客栈里蓝线随处可见。'))
mission('A07',inn,'Học cách lắng nghe|Learning to listen|Belajar mendengar|学会倾听')
beat('listen',0,4,'soul','“Có phải cô tìm thấy chiếc áo rồi không?”|“Did you find the little coat?”|“Kau menemukan baju kecil itu?”|“找到那件小衣裳了吗？”',
 choice('Ngồi yên bên nàng|Sit quietly beside her|Duduk menemaninya|静坐陪伴','“Ngày con lên thuyền, nó bảo đừng chờ. Tôi còn chưa kịp gật đầu.”|“When my child boarded the boat, he said not to wait. I didn’t even nod.”|“Saat naik perahu, putraku bilang jangan menunggu. Aku belum sempat mengangguk.”|“孩子上船时说别等。我连头都没来得及点。”',s=>s.listen='quiet'),
 choice('Cho nàng thêm thời gian|Give her time|Beri dia waktu|给她些时间','Nàng tự mở lời khi trà nguội. “Nó nói đừng chờ. Tôi chẳng đáp được.”|When the tea cools she speaks. “He said not to wait. I couldn’t answer.”|Saat teh dingin, ia bicara. “Ia bilang jangan menunggu. Aku tak sempat menjawab.”|茶凉了，她才开口。“他说别等。我没能回答。”',s=>s.listen='tea'))
beat('witness',-2,3,'guide','Hỏi người đã đưa nàng đến quán|Ask the one who brought her here|Tanya pengantarnya|询问送她来的人',
 choice('Hỏi về bến thuyền|Ask about the quay|Tanyakan dermaga|询问渡口','“Thuyền đã đi xa. Nàng vẫn đứng gật đầu mãi.”|“The boat was long gone. She stood there nodding.”|“Perahu sudah jauh. Dia masih berdiri mengangguk.”|“船早走远了。她还站着一遍遍点头。”',flag('witness')))
mission('A08',inn,'Điều chưa thể buông bỏ|What remains|Yang belum terlepas|未了的心愿')
beat('theory',0,4,'po','Nàng còn muốn làm gì?|What does she still want to do?|Apa yang masih ingin ia lakukan?|她还想做什么？',
 retry('May xong áo|Finish the coat|Selesaikan baju|缝完衣服','“Thế sao nàng gật đầu khi thuyền đi khuất? Hãy nghe lại lời nàng.”|“Why nod after the boat was gone? Recall her words.”|“Mengapa mengangguk saat perahu lenyap? Ingat kata-katanya.”|“船走了为何还点头？再想想她的话。”'),
 choice('Đáp lời con|Answer her child|Menjawab putranya|回应孩子','“Một giả thuyết thôi. Để chính nàng xác nhận.”|“A hypothesis. Let her confirm it herself.”|“Itu dugaan. Biarkan ia yang memastikan.”|“只是假设。让她亲口确认。”',flag('theory')))
mission('A09',inn,'Những trang hồ sơ|The case file|Berkas kasus|案卷')
beat('source',0,4,'book','Ai nhìn thấy nàng gật đầu?|Who saw her nod?|Siapa melihatnya mengangguk?|谁看见她点头？',
 choice('Người dẫn đường|The envoy|Utusan|使者','Lời chứng đã ghi. Bây giờ tách suy đoán khỏi vật chứng.|Witness recorded. Separate inference from evidence.|Saksi tercatat. Pisahkan dugaan dari barang bukti.|证词已录。分清推测和物证。',flag('source')),
 retry(po,'Bà chỉ nghe ta kể lại.|She only heard it from us.|Ia hanya mendengar cerita kita.|她只是听我们转述。'))
beat('file',0,4,'book','Chọn vật chứng cho hồ sơ|Select physical evidence|Pilih barang bukti|选择物证',
 retry('Lời đáp còn thiếu|An unsaid reply|Jawaban tertahan|未说的回答','Đó là suy đoán của mình.|That’s my inference.|Itu dugaanku.|这是推测。'),
 choice('Tay áo có hai nút|Double-knotted sleeve|Lengan bersimpul dua|双结衣袖','Hồ sơ tạm khép. Nàng muốn một đêm để suy nghĩ.|File drafted. She asks for one night to think.|Draf selesai. Ia meminta semalam untuk berpikir.|案卷初成。她想用一夜想清楚。',flag('file')))
mission('A10','Dược Viên|Herb Garden|Kebun Herbal|药园','Khu vườn sau quán|Behind the inn|Di balik penginapan|后院药圃')
beat('harvest',0,4,'garden','Tìm đóa đã nở, có ba lá bạc|Find an open flower with three silver leaves|Cari bunga mekar berdaun perak tiga|找盛开的三银叶花',
 retry('Búp bên trái|Left bud|Kuncup kiri|左边花苞','Nụ còn khép. Hãy để nó lớn.|Still closed. Let it grow.|Masih kuncup. Biarkan tumbuh.|花苞未开，留它生长。'),
 choice('Hoa bên phải|Right bloom|Bunga kanan|右边花朵','Cuống còn nguyên. Hương thanh mát đọng lại trên tay.|The stem remains. A cool fragrance lingers on your hand.|Tangkai tersisa. Aroma sejuk melekat di tangan.|花茎还在。手上留下清香。',s=>{s.harvest=true;s.petals=3}))
mission('A11','Dược phòng|Apothecary|Ruang Ramuan|药房','Nhận biết linh thảo|Herbal field guide|Mengenali tanaman|辨识灵草')
beat('catalog',0,4,'catalog','Đối chiếu mẫu với sách thảo dược|Match your sample to the herb book|Cocokkan sampel dengan katalog|将样本与图鉴对照',
 choice('Ba lá bạc · hương mát|Three silver leaves · cool|Tiga daun perak · sejuk|三银叶 · 清香','Ngân Diệp Hoa. Dùng hai cánh cho một lần chiết.|Silverleaf blossom. Two petals per infusion.|Bunga daun perak. Dua kelopak per racikan.|银叶花。每次浸取用两瓣。',flag('known')),
 retry('Năm lá · hương cay|Five leaves · spicy|Lima daun · pedas|五叶 · 辛香','Đếm lá trên cuống lần nữa.|Count the leaves again.|Hitung lagi daunnya.|再数数叶子。'))
mission('A12','Chợ Linh Giới|Spirit Market|Pasar Arwah|灵市','Chuyến đi chợ đầu tiên|First market visit|Pertama kali ke pasar|初逛灵市')
function post(s,id,currency,amount){
 if(s.ledger.some(item=>item.id===id)||s[currency]+amount<0)throw Error('Invalid transaction')
 s.ledger.push({id,currency,amount})
 s[currency]+=amount
}
beat('money',0,2,'po','“{name}, đây là tiền đi chợ.”|“{name}, here’s the market purse.”|“{name}, ini bekal untuk ke pasar.”|“{name}，这是买菜的钱。”',
 choice('Nhận túi tiền|Take purse|Terima pundi|接过钱袋','“Mười hai đồng tiền âm phủ từ quán. Dùng để mua nguyên liệu. Hôm nay cần củ sen.”|“Twelve coins from the inn for supplies. We need lotus root today.”|“Dua belas keping uang alam baka dari penginapan untuk bahan. Kita perlu akar teratai.”|“店里给你十二枚冥钱买食材。今日要藕。”',s=>post(s,'purse','coins',12)))
beat('market',0,5,'seller','Giang Vân Khê · xem giá trước khi trả|Jiang Yunxi · check the price|Jiang Yunxi · periksa harga|江云溪 · 先看价钱',
 retry('Rễ cổ · 18|Ancient root · 18|Akar tua · 18|古根 · 18','Không đủ tiền. Túi vẫn nguyên.|Not enough coins. Purse intact.|Uang kurang. Saldo tetap.|冥钱不足。钱袋未动。'),
 choice('Củ sen · 4|Lotus root · 4|Akar teratai · 4|莲藕 · 4','“Một củ sen mới đào. Xin kiểm lại tiền.”|“One fresh root. Count your change.”|“Satu akar segar. Periksa kembali uangmu.”|“新挖的莲藕。请点清余钱。”',s=>{post(s,'root','coins',-4);s.root=1}),hush)
mission('A13','Dược phòng|Apothecary|Ruang Ramuan|药房','Bài học pha chế|First infusion|Racikan pertama|初学调制')
beat('dose',0,4,'dose','Chọn số cánh hoa cho một lần chiết|Measure petals for one infusion|Takar kelopak untuk sekali racik|量取一次用的花瓣',
 choice('Nghiền và lọc|Grind and strain|Tumbuk dan saring|研磨过滤','Nước chuyển màu ngọc. Hương mát dịu lại.|A jade tint. The fragrance softens.|Air berubah hijau giok. Aromanya melembut.|药液泛青，清香渐柔。',s=>{s.petals-=2;s.extract=1}),hush)
mission('A14',inn,'Năm vị của một đời người|Five tastes of a life|Lima rasa kehidupan|人生五味')
export const flavors=[
 ['Ngọt|Sweet|Manis|甜','Niềm vui · bánh nóng chia đôi|Joy · sharing a warm cake|Bahagia · berbagi kue hangat|欢喜 · 分吃热糕'],
 ['Đắng|Bitter|Pahit|苦','Nỗi đau · đêm dài bên giường bệnh|Pain · a long bedside vigil|Sakit · malam panjang di sisi ranjang|痛楚 · 病榻长夜'],
 ['Chua|Sour|Asam|酸','Nuối tiếc · một lá thư chưa gửi|Regret · an unsent letter|Sesal · surat tak terkirim|遗憾 · 未寄的信'],
 ['Cay|Hot|Pedas|辣','Mãnh liệt · chạy theo con thuyền|Passion · chasing a boat|Gairah · mengejar perahu|激烈 · 追船'],
 ['Mặn|Salty|Asin|咸','Chia ly · nước mắt trên môi|Parting · tears on the lips|Perpisahan · air mata di bibir|离别 · 唇边的泪']
]
beat('taste',0,4,'taste','Nếm năm vị. Vị nào gợi chia ly?|Taste all five. Which recalls parting?|Cicipi kelimanya. Mana rasa perpisahan?|尝遍五味。离别是什么味道？',
 ...flavors.map(([title,line],i)=>choice(title,line,s=>s.tastes|=1<<i,'taste')))
beat('parting',0,4,'taste','Vị nào đọng lại sau lời từ biệt?|Which taste lingers after goodbye?|Rasa apa yang tersisa setelah perpisahan?|告别后留下什么味道？',
 ...flavors.map(([title,line],i)=>i===4?choice(title,line,flag('trained')):retry(title,line)))
mission('A15','Nhà bếp|Kitchen|Dapur|厨房','Bát canh đầu tiên|First bowl|Mangkuk pertama|第一碗汤')
beat('stock',0,4,'kitchen','Cho củ sen và nước chiết vào nồi|Add lotus root and infusion|Masukkan akar teratai dan sari bunga|下莲藕与药液',
 choice('Thêm nguyên liệu|Add ingredients|Masukkan bahan|下料','Những lát sen nổi lên. Giữ lửa vừa.|Lotus slices float. Keep a medium flame.|Irisan teratai mengapung. Jaga api sedang.|藕片浮起。保持中火。',s=>{s.root--;s.extract--;s.pot=true}))
beat('heat',0,4,'heat','Giữ lửa giữa hai vạch|Set heat between the marks|Jaga api di antara tanda|将火调到两线之间',
 choice('Giữ lửa|Set flame|Atur api|稳火','Bọt nhỏ nổi quanh mép nồi.|Small bubbles ring the pot.|Gelembung kecil muncul di tepi panci.|锅边起了细泡。',flag('heat')))
beat('stir',0,4,'stir','Khuấy tròn hai vòng rồi múc canh|Stir two circles, then ladle|Aduk dua putaran lalu tuang|搅两圈再盛汤',
 choice('Múc ra bát|Fill the bowl|Tuang ke mangkuk|盛汤','Hơi ấm quyện với mùi sen. Bát đầu tiên đã xong.|Warm steam smells of lotus. Your first bowl.|Uap hangat beraroma teratai. Mangkuk pertamamu siap.|莲香随热气升起。第一碗好了。',s=>{s.pot=false;s.bowl=1}))
mission('A16',inn,'Cách trao một bát canh|Offering a bowl|Menawarkan semangkuk sup|如何递汤')
beat('serve',0,4,'bowl','Mang bát đến. Để khách tự chọn.|Bring the bowl. Let her decide.|Bawa mangkuk. Biarkan tamu memilih.|端上汤。让客人自己决定。',
 choice('Mời nàng|Offer it|Tawarkan|递上','“Cho tôi thêm chút thời gian được không?” Nàng đặt tay lên tay áo.|“May I have a little longer?” Her hand rests on the sleeve.|“Beri aku sedikit waktu lagi, ya?” Ia menyentuh lengan baju.|“能再等我一会儿吗？”她抚着衣袖。',s=>s.served='offered'),
 choice('Đợi nàng lên tiếng|Wait for her to speak|Tunggu ia bicara|等她开口','“Cảm ơn đã chờ. Hãy ngồi với tôi một lát.”|“Thank you for waiting. Please sit with me.”|“Terima kasih sudah menunggu. Temani aku sebentar.”|“谢谢你等我。陪我坐坐吧。”',s=>s.served='waited'))
beat('rest',0,4,'bowl','“Tôi muốn tự nói lời ấy trước.”|“I want to say it myself first.”|“Izinkan aku mengatakannya dulu.”|“我想先亲口说出来。”',
 choice('Đặt bát xuống|Set the bowl down|Letakkan mangkuk|放下碗','Nàng gật đầu một lần. “Ừ, mẹ sẽ không chờ nữa.” Rồi tự tay nâng bát.|She nods once. “All right. I won’t wait any longer.” She lifts the bowl herself.|Ia mengangguk. “Ya, Nak. Ibu tak akan menunggu lagi.” Ia sendiri mengangkat mangkuk.|她点头。“好，娘不等了。”她亲手捧起碗。',s=>{s.bowl=0;s.released=true}),wait)
mission('A17',inn,'Thực hành dưới sự giám sát|Under her eye|Didampingi guru|师父在旁')
beat('apprentice',0,4,'guide','Ôn Thư Mặc xin hai bát. Mạnh Bà chờ con hỏi.|Wen Shumo asks for two bowls. Meng Po waits for your question.|Wen Shumo meminta dua mangkuk. Meng Po menunggu pertanyaanmu.|温书墨要两碗。孟婆等你开口。',
 choice('Bát kia dành cho ai?|Who is the other for?|Untuk siapa mangkuk kedua?|另一碗给谁？','“Anh ta từng ngồi đây. Cho tôi đặt lại bát của anh ấy nhé?”|“My brother used to sit here. May I put his bowl back?”|“Kakakku dulu duduk di sini. Boleh kutaruh mangkuknya lagi?”|“哥哥以前坐这里。能再摆一次他的碗吗？”',flag('interview')),
 retry('Rót ngay hai bát|Pour two immediately|Langsung tuang dua|直接盛两碗','“Khoan. Còn ai uống?”|“Wait. Who else will drink?”|“Tunggu. Siapa lagi yang minum?”|“慢着。还有谁喝？”'))
beat('proof',-2.4,5,'trace','Tìm dấu vết ở chỗ ngồi cũ|Look for evidence by the old seat|Cari bukti di tempat duduk lama|在旧座旁找线索',
 choice('Lật chiếc bát mẻ|Turn over the chipped bowl|Balik mangkuk retak|翻看缺口碗','Đáy khắc chữ “huynh”. Lòng bát sạch, khô từ lâu.|“Elder brother” etched underneath. Long dry inside.|Ukiran “Kakak” di bawah. Dalamnya lama kering.|碗底刻着“兄”。内壁早已干透。',flag('proof')))
beat('practice',0,4,'dose','Pha một phần trà sen. Mỗi phần một cánh.|One lotus tea. One petal per serving.|Racik satu teh teratai. Satu kelopak per porsi.|调一份莲茶。每份一瓣。',
 choice('Pha trà|Brew tea|Seduh teh|沏茶','Một phần vừa đủ. Chiếc bát mẻ vẫn còn khô.|One serving. The chipped bowl stays dry.|Satu porsi. Mangkuk retak masih kering.|刚好一份。缺口碗仍是空的。',s=>{s.petals--;s.bowl=1}))
beat('pair',0,4,'bowl','Sắp chỗ cho hai anh em|Set places for the brothers|Tata tempat untuk dua saudara|为兄弟二人摆碗',
 retry('Cất bát mẻ|Put the old bowl away|Simpan mangkuk retak|收起旧碗','“Ông ấy đã xin điều gì?”|“What did he ask for?”|“Apa yang dia minta?”|“他求的是什么？”'),
 choice('Một bát đầy, một bát trống|One full, one empty|Satu isi, satu kosong|一满一空','“Huynh, đệ về đây.” Mạnh Bà mỉm cười. “Con đã nghe được cả điều không nói.”|“Brother, I’m home.” Meng Po smiles. “You heard the unspoken part.”|“Kak, aku pulang.” Meng Po tersenyum. “Kau mendengar yang tak terucap.”|“哥哥，我回来了。”孟婆微笑。“你听见了他没说的话。”',s=>{s.bowl=0;s.closed=true}))
mission('A18',inn,'Công Đức của Tam Sinh Quán|Merit of the inn|Jasa penginapan|客栈功德')
beat('merit',0,4,'book','Đối chiếu vụ hai bát trong sổ Công Đức|Review the two bowls in the Merit ledger|Periksa kasus dua mangkuk di buku Jasa|核对功德簿中的双碗案',
 choice('Đóng dấu vụ án|Seal case|Cap kasus|结案盖印','“Sáu Công Đức cho một vụ trọn vẹn. Dùng để mở rộng quán.”|“Six Merit for a settled case. Spend it on the inn.”|“Enam Jasa untuk satu kasus tuntas. Gunakan untuk memperluas penginapan.”|“结一案得六功德。可用于修缮客栈。”',s=>post(s,'two-bowls','merit',6)))
mission('A19',inn,'Một giao dịch đặc biệt|A special exchange|Pertukaran khusus|特别的交易')
beat('trade',0,4,'seller','“Cho tôi chép lại cách pha trà, đổi lấy một Linh Thạch?”|“A Spirit Stone to copy your tea recipe?”|“Satu Batu Roh untuk menyalin resep tehmu?”|“用一枚灵石换抄茶方，如何？”',
 choice('Chỉ chia sẻ công thức|Share recipe only|Bagikan resep saja|只抄茶方','“Linh Thạch chỉ có từ giao dịch đặc biệt. Viên này giữ ấm cho căn phòng.”|“Spirit Stones come from special trades. This one will warm a room.”|“Batu Roh berasal dari transaksi khusus. Batu ini bisa menghangatkan kamar.”|“灵石来自特殊交易。这枚能给房间保暖。”',s=>post(s,'tea-copy','stone',1)),wait)
mission('A20',inn,'Căn phòng đã cũ|The old room|Kamar lama|旧房间')
beat('plan',0,4,'plan','Xem trước phòng · 6 tiền, 4 Công Đức, 1 Linh Thạch|Preview room · 6 coins, 4 Merit, 1 Spirit Stone|Pratinjau · 6 koin, 4 Jasa, 1 Batu Roh|预览房间 · 6冥钱、4功德、1灵石',
 choice('Lắp cửa và lò sưởi|Fit screens and heater|Pasang kisi dan pemanas|装窗与暖炉','Khung cửa đã kín. Đến phòng thử lò sưởi.|The screen fits snugly. Test the heater in the room.|Kisi telah rapat. Uji pemanas di kamar.|窗已补好。去房里试试暖炉。',s=>{
  post(s,'room-wood','coins',-6);post(s,'room-labour','merit',-4);post(s,'room-core','stone',-1);s.renovated=true
 }),hush)
beat('warm',2.8,7,'room','Vào phòng bên phải, thử lò|Enter the right room and test the heater|Masuki kamar kanan dan uji pemanas|进右边房间，试试暖炉',
 choice('Nhóm lò|Light the heater|Nyalakan pemanas|生火','Gió đã ngừng. Một vị khách có thể nghỉ ở đây đêm nay.|No more draft. Someone can stay here tonight.|Angin berhenti. Tamu bisa menginap di sini malam ini.|风止了。今夜能留宿一人。',flag('warm')))
mission('A21',inn,'Vị khách do ngươi phụ trách|A guest of your own|Tamu pertamamu sendiri|独自接客')
beat('arrival',0,3,'guest','Cố Hoài Tín ôm một chiếc diều giấy ướt.|Gu Huaixin cradles a wet paper kite.|Gu Huaixin mendekap layang-layang basah.|顾怀信抱着一只湿纸鸢。',
 choice('Xin phép xem diều|Ask to inspect the kite|Minta izin melihat layangan|请求查看纸鸢','“Chỉ sợi dây thôi. Đừng mở thư.”|“Just the string. Please leave the letter sealed.”|“Talinya saja. Jangan buka suratnya.”|“只看线。别拆信。”',s=>s.permission='string','string'),
 choice('Mời ngồi bên lò|Offer a seat by the fire|Tawarkan tempat di dekat api|请他烤火','“Cho tôi ở lại tới khi diều khô nhé? Mai là sinh nhật em gái.”|“May I stay until it dries? Tomorrow is my sister’s birthday.”|“Boleh aku menginap sampai kering? Besok ulang tahun adikku.”|“能住到纸鸢干吗？明天是妹妹的生辰。”',s=>s.permission='stay','decision'))
beat('string',-2.3,5,'trace','Chỉ kiểm tra phần được cho phép|Stay within his permission|Periksa sesuai izin|只看获准的部分',
 retry('Mở thư|Read letter|Buka surat|拆信','“Không.” Lá thư vẫn niêm phong.|“No.” The seal stays intact.|“Jangan.” Segel tetap utuh.|“不行。”封口完好。'),
 choice('Xem nút dây|Inspect knot|Lihat simpul|查看绳结','Dây bị cắt rất gọn. “Em tôi tự cắt. Nó bảo thả đi thì diều mới bay.”|A clean cut. “My sister cut it. She said it had to be free to fly.”|Potongannya rapi. “Adikku memotongnya. Katanya harus dilepas agar terbang.”|线断得很齐。“妹妹剪的。她说放开才飞得高。”',flag('kite')))
beat('decision',0,3,'guest','“Tôi có thể tự chọn không?”|“May I decide for myself?”|“Boleh aku memutuskan sendiri?”|“能让我自己选吗？”',
 choice('Đưa chìa khóa|Offer the key|Tawarkan kunci|递上钥匙','“Đêm nay, cho tôi mượn chút hơi ấm.” Chiếc diều hong bên lò.|“Let me borrow some warmth tonight.” The kite dries by the fire.|“Malam ini, pinjami aku kehangatan.” Layangan mengering dekat api.|“今夜借一点暖。”纸鸢在炉旁晾着。',s=>s.outcome='stay','finish'),
 choice('Mở cửa ra bến|Open the river door|Buka pintu ke dermaga|推开河边的门','“Đã đến lúc thả dây.” Khách bước đi. Lá thư vẫn còn nguyên.|“Time to let go.” He leaves. The letter is still sealed.|“Waktunya melepas.” Ia pergi. Surat masih tersegel.|“该松手了。”客人离去，信仍封好。',s=>{s.outcome='fly';post(s,'kite','merit',4)},'finish'))
beat('finish',0,3,'ending','Ghi kết quả vào sổ khách|Enter the result in the guest book|Catat hasil di buku tamu|记入客簿',
 choice('Khép sổ|Close ledger|Tutup buku|合上客簿','“{name}, con về rồi à?” Một ngọn đèn vẫn chờ mình.|“{name}, you’re home?” A lamp was left on for me.|“{name}, sudah pulang?” Ada yang menyalakan lampu untukku.|“{name}，回来啦？”有人为我留了一盏灯。',flag('done')))
beat('after',2.8,7,'ending','Trở về phòng · mở sổ xem kết quả|Return to your room · review the journal|Kembali ke kamar · lihat jurnal|回房查看手记')
export function initial(){
 return {key:'queue',scene:'H02',history:[],reply:false,alias:null,ledger:[],coins:0,merit:0,stone:0,petals:0,root:0,extract:0,bowl:0,tastes:0}
}
export const angleFor={reflect:-1.1,window:1.1,turn:Math.PI}
export const near=(p,b)=>Math.hypot(p.x-b.x,p.d-b.d)<(b.focus==='turn'?2:1.26)
export function aligned(yaw,b){
 const angle=angleFor[b.focus]
 return angle===undefined||Math.cos(yaw-angle)>.89
}
export function accepts(key,v){
 switch(key){
 case 'alias':return nameOK(v)
 case 'focus':return Number.isInteger(v)&&Math.abs(v-68)<=5
 case 'dose':return v===2
 case 'practice':return v===1
 case 'heat':return Number.isInteger(v)&&v>=43&&v<=60
 case 'stir':return v===8
 default:return v===null
 }
}
export function choose(s,i,v=null){
 const b=beats[s.key],c=b.choices[i]
 if(s.reply||!Number.isInteger(i)||!c||c.retry||!accepts(b.key,v))return false
 if(b.key==='taste'&&s.tastes&(1<<i))return false
 c.change?.(s,v)
 s.history.push([s.scene,b.key,i,v])
 s.reply=true
 return true
}
export function advance(s){
 if(!s.reply)return
 const [,key,i]=s.history.at(-1),b=beats[key]
 s.key=key==='taste'&&s.tastes===31?'parting':b.choices[i].to||b.next
 s.scene=beats[s.key].chapter.id
 s.reply=false
}
export function replay(history,reply){
 if(!Array.isArray(history)||history.length>100||typeof reply!=='boolean'||reply&&!history.length)return null
 const s=initial()
 for(const [j,entry] of history.entries()){
  if(!Array.isArray(entry)||entry.length!==4)return null
  const [scene,key,i,v]=entry
  if(scene!==s.scene||key!==s.key||!choose(s,i,v))return null
  if(j<history.length-1||!reply)advance(s)
 }
 return s
}
