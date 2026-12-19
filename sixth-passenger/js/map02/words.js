// A single key per row keeps the four readings aligned and auditable.
const rows=String.raw`
w_title A Doubtful Witness|存疑的证词|Saksi yang Meragukan|Lời chứng đáng ngờ
w_voice “Ask the clerk. He sold five tickets.” Her father never said how many people got on the boat.|“不信就问账房，只卖了五张客票。”父亲没说那晚到底上了几个人。|“Tanya saja juru tulis. Cuma lima tiket yang terjual.” Ayahnya tak pernah bilang berapa orang yang naik perahu.|“Cứ hỏi người ghi sổ. Chỉ bán có năm vé.” Cha cô không hề nói đã có bao nhiêu người xuống đò.
w_open Unfold both records. Look for the sixth payment.|展开两份旧档，查第六笔钱。|Buka kedua berkas. Cari pembayaran keenam.|Mở cả hai tờ. Tìm khoản tiền thứ sáu.
w_one Check the other record.|再查另一份。|Periksa berkas satunya.|Xem tờ còn lại.
w_paper Evening paper|晚报剪报|Koran sore|Báo chiều
w_book Crossing register|渡口账簿|Buku penyeberangan|Sổ bến đò
w_line Five passengers made it ashore. The Shens denied there was a sixth passenger.|五客生还。沈家坚称并无第六名乘客。|Lima penumpang mencapai tepi. Keluarga Shen menyangkal ada penumpang keenam.|Năm hành khách lên được bờ. Nhà họ Thẩm phủ nhận có khách thứ sáu.
w_sum Five fares of two copper coins each. On the sixth line, six coins left the till.|五名客人各交二文。第六笔，从钱箱支出六文。|Lima ongkos, masing-masing dua keping. Pada baris keenam, enam keping keluar dari laci.|Năm tiền vé, mỗi vé hai đồng. Dòng thứ sáu ghi sáu đồng lấy ra khỏi ngăn kéo.
w_count Where do the six coins belong? Choose a tray.|这六文钱该落在哪一盘？|Enam keping itu milik siapa? Pilih wadahnya.|Sáu đồng ấy thuộc về ai? Chọn một khay.
w_fare Fare box|收进客钱|Laci ongkos|Ngăn tiền vé
w_pay Boat crew’s wages|付给船工|Upah awak perahu|Tiền công lái đò
w_wrong The till would hold sixteen coins. The clerk counted four. Who took the other six?|这样钱箱里该有十六文。账房只数出四文。那六文给了谁？|Seharusnya ada enam belas keping di laci. Juru tulis menghitung empat. Siapa yang menerima enam keping tadi?|Trong ngăn phải có mười sáu đồng. Người ghi sổ chỉ đếm được bốn. Ai đã nhận sáu đồng kia?
w_retry The ink runs down the wrong column. Move the coins again.|墨迹在错栏中洇开。再挪一次。|Tinta merembes di kolom yang salah. Pindahkan kepingnya lagi.|Mực nhòe sang cột sai. Hãy chuyển tiền lần nữa.
w_paid Ten coins came in. Six went out. The sixth slip was a pay receipt. Her father signed for her.|收十文，付六文。第六张是领工钱的凭单。代领人正是她父亲。|Sepuluh keping masuk. Enam keluar. Sobekan keenam itu tanda terima upah. Ayahnya menandatangani atas namanya.|Thu mười đồng. Chi sáu đồng. Mảnh giấy thứ sáu là biên nhận tiền công. Cha cô đã ký nhận thay.
w_stamp The red seal reads “Received on her behalf.”|红印浮出四字：沈氏代收。|Cap merah itu berbunyi “Diterima atas namanya.”|Dấu son hiện rõ bốn chữ “Họ Thẩm nhận thay”.
w_echo The badge fits the sixth line. Father could swear there were only five passengers. He had counted his daughter as crew.|工牌正合第六栏。父亲敢说只有五名乘客，因为女儿在船工那一栏。|Lencana itu pas di baris keenam. Ayah berani bersumpah penumpangnya cuma lima. Putrinya ia hitung sebagai awak.|Tấm thẻ vừa khít dòng thứ sáu. Cha dám thề chỉ có năm hành khách vì con gái ông ở cột người lái đò.
w_rethink I made the same mistake as the paper. I counted tickets. Her badge belongs with the wages.|我跟报纸犯了同一个错，只数客票。她的工牌该对着那笔工钱。|Aku salah hitung seperti koran itu. Aku cuma menghitung tiket. Lencananya cocok dengan catatan upah.|Tôi đã nhầm như tờ báo. Tôi chỉ đếm vé. Tấm thẻ của chị khớp với sổ lương.
w_contract Her father took her wages. They took the seal from her badge. Neither asked her.|父亲代领了工钱，他们又盗用了工牌印。没人问过她。|Ayah mengambil upahnya. Mereka mencuri cap dari lencananya. Tak ada yang bertanya padanya.|Cha lấy tiền công của chị. Họ lấy con dấu trên thẻ. Chẳng ai hỏi ý chị.
w_note Five paid to cross. The sixth worked the crossing. Her father received her wages.|五人付钱渡河。第六个人撑船，父亲代领了她的工钱。|Lima orang membayar untuk menyeberang. Orang keenam mengemudikan perahu. Ayahnya menerima upahnya.|Năm người trả tiền qua đò. Người thứ sáu lái đò. Cha chị lĩnh tiền công thay.
w_put Set aside|暂时收起|Simpan dulu|Cất lại
w_fold Unfold|展开|Buka|Mở
w_case Witness statement|证词|Kesaksian|Lời khai
w_anchor The sixth slip|第六张凭单|Sobekan keenam|Mảnh thứ sáu
loadFailed Could not open the ferry house. Please try again.|渡口加载失败，请重试。|Rumah penyeberangan gagal dimuat. Coba lagi.|Không thể tải nhà đò. Vui lòng thử lại.
go1 Use the key on the workshop door across the corridor.|用钥匙打开走廊对面的作坊门。|Masuk ke bengkel di seberang lorong.|Qua hành lang, mở cửa xưởng bằng chìa khóa.
go2 Cross the dye store to the open veranda.|穿过香料房，进回廊。|Lewati gudang pewarna ke serambi.|Băng qua kho thuốc nhuộm ra hiên.
go3 Leave by the far side of the hall. Follow the red silk.|从祠堂另一侧出去，跟着红绸走。|Keluar lewat sisi jauh balai. Ikuti sutra merah.|Ra cửa bên kia từ đường. Theo dải lụa đỏ.
go4 Get out through the dowry room into the alley.|穿过妆奁，逃到后巷。|Lewati ruang seserahan dan lari ke gang.|Chạy qua gian hồi môn ra ngõ sau.
c1 The Relief Watch|夜班接渡|Giliran Jaga Malam|Ca Trực Đêm
c2 The Paper Workshop|扎纸作坊|Bengkel Boneka Kertas|Xưởng Hàng Mã
c3 Rain in the Ancestral Hall|祠堂夜雨|Hujan di Balai Leluhur|Mưa Đêm Từ Đường
c4 The Crimson Chamber|冥婚喜房|Kamar Pengantin Merah|Phòng Cưới Đỏ
c5 The Sixth Crossing|第六渡|Penyeberangan Keenam|Chuyến Đò Thứ Sáu
office Ticket office|票房|Loket tiket|Phòng vé
stairs Night stairs|更梯|Tangga jaga|Cầu thang gác
loft Clerk’s loft|更房|Loteng juru tulis|Gác của thư ký
baggage Rain cloaks|蓑衣廊|Lorong mantel|Hành lang áo tơi
workshop Paper workshop|扎纸作坊|Bengkel kertas|Xưởng hàng mã
drying Drying gallery|晾纸楼|Ruang penjemuran|Gian phơi giấy
dyes Dye store|香料房|Gudang pewarna|Kho thuốc nhuộm
porch Veranda|回廊|Serambi|Hiên nhà
hall Ancestral hall|沈氏宗祠|Balai leluhur|Từ đường họ Thẩm
court Rain court|天井|Pelataran|Sân trong
kitchen Servants’ kitchen|灶间|Dapur pelayan|Bếp gia nhân
inner Wedding hall|合卺堂|Balai pernikahan|Gian hợp cẩn
suite Bridal suite|喜房|Kamar pengantin|Phòng cưới
dowry Dowry alcove|妆奁|Ruang seserahan|Gian hồi môn
shrine Sedan shrine|纸轿堂|Kuil tandu|Điện kiệu giấy
descent Water stairs|水梯|Tangga air|Thang xuống bể
cistern Cistern|沉井|Bak bawah tanah|Bể ngầm
alley Back alley|后巷|Gang belakang|Ngõ sau
sluice Sluice house|闸房|Rumah pintu air|Nhà cống
quay River gate|水门|Gerbang sungai|Cửa sông
jetty Ferry landing|渡埠|Dermaga|Bến đò
controls WASD Walk · Mouse or arrow keys Look · Shift Run · E Use or hide · Left mouse Focus or inspect · M Expand map · I Toggle directions · Esc Pause|WASD 行走 · 鼠标或方向键 环顾 · Shift 跑 · E 交互或躲藏 · 鼠标左键 聚光或查验 · M 展开地图 · I 开关方向指引 · Esc 暂停|WASD Jalan · Mouse atau tombol panah Lihat sekeliling · Shift Lari · E Pakai atau sembunyi · Klik kiri Fokus atau periksa · M Besarkan peta · I Tampilkan atau sembunyikan arah · Esc Jeda|WASD Đi · Chuột hoặc phím mũi tên Nhìn xung quanh · Shift Chạy · E Dùng hoặc trốn · Chuột trái Soi hoặc xem · M Mở rộng bản đồ · I Bật hoặc tắt chỉ đường · Esc Tạm dừng
chartExpand Open map|打开地图|Buka peta|Mở bản đồ
chartBack Back|返回|Kembali|Quay lại
chartOff Directions off|指引已关|Arah nonaktif|Đã tắt chỉ đường
chartDoor Next door|下一道门|Pintu berikutnya|Cửa tiếp theo
chartArrived Arrived|已到达|Sudah tiba|Đã đến
chartBlocked No open route|暂无通路|Jalur tertutup|Không có lối mở
chartPin Task|任务|Tugas|Việc
chartOpen Open|开|Buka|Mở
chartShut Shut|关|Tutup|Đóng
chartIndex Log|手记|Catatan|Nhật ký
chartMap Map|地图|Peta|Bản đồ
chartGuide Directions|方向|Arah|Chỉ đường
chartReady Press [E] to interact.|按 [E] 交互。|Tekan [E] untuk berinteraksi.|Nhấn [E] để tương tác.
chartHere Here|所在位置|Posisimu|Bạn ở đây
chartDestination Destination|目的地|Tujuan|Nơi đến
chartCurrentTask Current objective|当前目标|Tugas sekarang|Mục tiêu hiện tại
chartRooms Rooms on this map|地图房间|Ruangan di peta|Các phòng trên bản đồ
chartLocal Nearby rooms|附近区域|Area sekitar|Khu vực gần
chartAll All open areas|全部可达区域|Semua area terbuka|Tất cả khu vực đã mở
chartApproach Follow the marker|跟随标记|Ikuti penanda|Đi theo dấu chỉ
chartVia Via|经由|Lewat|Qua
chartChoiceTitle Choose a destination|选择目的地|Pilih tujuan|Chọn điểm đến
chartJournal Watch notes|守夜手记|Catatan jaga|Nhật ký trực
chartWalk Move|移动|Jalan|Đi
chartLook Look with mouse or ↑ ↓ ← →|用鼠标或 ↑ ↓ ← → 环顾|Lihat dengan mouse atau ↑ ↓ ← →|Dùng chuột hoặc ↑ ↓ ← → để nhìn
chartInteract Interact|交互|Interaksi|Tương tác
chartAim Move closer and aim until [E] appears.|靠近物件，对准它，直到出现 [E]。|Dekati dan bidik objek sampai [E] muncul.|Đến gần, nhắm vào vật cho đến khi thấy [E].
chartNearby You're in the right room. Look for the interaction prompt.|已到正确房间，寻找交互提示。|Kamu sudah di ruangan yang tepat. Cari tanda interaksi.|Bạn đã đến đúng phòng. Hãy tìm dấu tương tác.
chartForward Straight ahead|向前|Lurus|Đi thẳng
chartTurnLeft Turn left|向左转|Belok kiri|Rẽ trái
chartTurnRight Turn right|向右转|Belok kanan|Rẽ phải
chartTurnBack Turn around|向后转|Balik badan|Quay lại
chartChoice Choose your course.|去留由你决定。|Pilih jalanmu.|Hãy chọn lối đi.
chartNoRoute Check the open doorways on the map.|查看地图上已开的门。|Lihat pintu terbuka di peta.|Xem các cửa đã mở trên bản đồ.
escape Pause|暂停|Jeda|Tạm dừng
skip Skip|跳过|Lewati|Bỏ qua
sound Enable sound|开启声音|Nyalakan suara|Bật âm thanh
watch Watch|观看|Tonton|Xem
wait Waiting for the crew|等同伴看完|Menunggu awak lain|Chờ đồng đội
menu Back to menu|回到主菜单|Kembali ke menu|Về trình đơn
resume Continue watch|继续守夜|Lanjut berjaga|Tiếp tục ca trực
fresh Begin a new watch|重新守夜|Mulai giliran baru|Bắt đầu ca mới
saved Chapter saved|本章已存档|Bab tersimpan|Đã lưu chương
close Close|合上|Tutup|Đóng
turn Turn over|翻面|Balik|Lật mặt
inspect Inspect|查验|Periksa|Kiểm tra
leftMouse Left mouse|鼠标左键|Klik kiri|Chuột trái
nextMark Keep the wick pointed at it.|灯芯要一直对准它。|Arahkan sumbu terus padanya.|Luôn chĩa đèn về phía nó.
readAgain Read again|再读|Baca lagi|Đọc lại
hideWardrobe Hide in the wardrobe|躲进衣柜|Masuk lemari|Trốn trong tủ
hideAltar Slip under the altar|钻到供桌下|Masuk ke kolong altar|Nấp dưới bàn thờ
hideScreen Hide behind the screen|躲到屏风后|Berlindung di balik sekat|Nấp sau bình phong
hideIn Stay still. Listen for the footsteps.|别动，听脚步。|Diam. Dengarkan langkahnya.|Đừng động. Nghe tiếng bước chân.
leave Leave hiding place|离开藏身处|Keluar dari persembunyian|Rời chỗ nấp
held Hold E|按住 E|Tahan E|Giữ E
revive Help your crewmate up|扶起同伴|Tolong awak yang jatuh|Đỡ đồng đội dậy
down Wait for a crewmate to lift you.|等同伴来扶你。|Tunggu awak lain menolongmu.|Chờ đồng đội đỡ bạn dậy.
lost Water fills your lungs.|河水灌进肺里。|Air memenuhi paru-parumu.|Nước tràn vào phổi.
retry The watch begins again.|这一更又开始了。|Giliran jaga terulang.|Ca trực bắt đầu lại.
aboard You are aboard. Wait for the others.|你已上船，等同伴登船。|Kamu di perahu. Tunggu awak lainnya.|Bạn đã lên đò. Hãy đợi đồng đội.
link Rejoining the crew|正在与同伴会合|Bergabung lagi dengan awak|Đang hội ngộ đồng đội
gather The crew is gathering at the next door.|同伴正在下一扇门集合。|Awak berkumpul di pintu berikutnya.|Đồng đội đang tập hợp ở cửa kế tiếp.
focus Hold the left mouse button to steady the lantern.|按住鼠标左键稳住灯光。|Tahan klik kiri untuk menstabilkan lentera.|Giữ chuột trái để ổn định ánh đèn.
watcher Light pins the paper witnesses in place.|灯照着它们，纸人才不动。|Sorot boneka kertas agar mereka diam.|Soi đèn để giữ hình nhân đứng yên.
porter The bell hears running. Walk or hide.|铜铃听得见跑步声。慢走或藏好。|Lonceng mendengar langkah lari. Jalan atau sembunyi.|Chuông nghe thấy tiếng chạy. Đi chậm hoặc trốn.
bride She saw you. Break her sight before hiding.|她看见你了。绕过拐角再藏。|Dia melihatmu. Putuskan pandangannya sebelum bersembunyi.|Cô ta đã thấy bạn. Khuất tầm mắt rồi hãy trốn.
quiet She has stopped singing.|她不唱了。|Nyanyiannya terhenti.|Cô ta ngừng hát.
otherSide The bar lifts from the other side.|门闩在另一边。|Palangnya ada di sisi seberang.|Then cài ở phía bên kia.
bar Lift the bar|抬起门闩|Angkat palang|Nhấc then cửa
barred The lock bears a wet handprint.|锁上有一道湿手印。|Ada cap tangan basah di kunci.|Ổ khóa in một dấu tay ướt.
taken Someone else is inside.|已经有人躲在里面。|Sudah ada orang di dalam.|Có người đang nấp bên trong.
late The others have gone ahead.|同伴已经先走了。|Awak lain sudah berangkat.|Đồng đội đã đi trước.
correct The paper warms under your hand.|掌下的纸渐渐发热。|Kertas menghangat di telapak tanganmu.|Tờ giấy ấm dần dưới tay.
try The ink runs. Try again.|墨散了，再试一次。|Tintanya luntur. Coba lagi.|Mực nhòe rồi. Hãy thử lại.
release True Release|送渡归名|Terbebas|Siêu thoát
debt Sixth Seat Debt|第六席水债|Utang Kursi Keenam|Nợ ghế thứ sáu
releaseEnd At dawn the sixth bowl is empty. The ferrywoman has been paid.|天明，第六只碗空了。她终于领到了工钱。|Fajar tiba. Mangkuk keenam kosong. Upah juru mudi sudah lunas.|Bình minh lên, bát thứ sáu trống không. Người lái đò đã nhận đủ tiền công.
debtEnd There is a new name on the contract. Yours.|婚书有了新名字。是你的。|Ada nama baru di surat itu. Namamu.|Hôn thư có thêm một cái tên. Tên bạn.
title The Sixth Passenger|纸轿渡 · 第六位渡客|Penumpang Keenam|Hành Khách Thứ Sáu
where Shen Ferry · Hunan · 1934|湖南 · 沈家渡 · 民国二十三年|Penyeberangan Shen · Hunan · 1934|Bến đò họ Thẩm · Hồ Nam · 1934
film01 My father said there were five on the last crossing.|爹说，末班船只渡了五个客。|Kata Ayah, penumpang terakhir cuma lima.|Cha bảo chuyến đò cuối chỉ có năm khách.
film02 He left six bowls out in the rain.|他却在雨里摆了六只碗。|Tapi enam mangkuk dia taruh di bawah hujan.|Vậy mà cha đặt sáu chiếc bát ngoài mưa.
film03 Someone tied the tiller to her wrist.|有人把舵绳系在了她的手腕上。|Seseorang mengikat tali kemudi ke pergelangan tangannya.|Ai đó đã buộc dây lái vào cổ tay cô ấy.
film04 When the rope broke, all five reached the bank.|绳断了。五个客都上了岸。|Talinya putus. Kelima penumpang sampai di tepi sungai.|Dây đứt. Cả năm người khách đều lên được bờ.
film05 That night they ordered a wedding chair.|那一夜，家里订了一顶花轿。|Malam itu keluarga memesan tandu pengantin.|Đêm đó, gia đình đặt một cỗ kiệu hoa.
film06 I have come to take her watch.|今夜，我来替她守渡。|Malam ini aku menggantikan giliran jaganya.|Đêm nay tôi đến trực thay cô ấy.
film11 Two little escorts. One chair. No groom.|一对纸童，一顶花轿，没有新郎。|Dua pengiring, satu tandu. Tanpa mempelai pria.|Hai hình nhân, một kiệu hoa. Chẳng có chú rể.
film12 Leave their eyes unfinished.|别给引路的点睛。|Jangan beri mata pada para pengiring.|Đừng điểm mắt cho kẻ dẫn đường.
film21 The cook hid a second ledger.|灶间藏着另一本账。|Juru masak menyembunyikan buku upah lain.|Người nấu bếp giấu một quyển sổ khác.
film22 At the second bell he walks again.|第二声铃响，门房又要巡夜了。|Saat lonceng kedua, penjaga kembali berkeliling.|Đến hồi chuông thứ hai, người gác lại đi tuần.
film31 They called her wages a bride price.|他们把她的工钱写成了聘金。|Upahnya mereka tulis sebagai mahar.|Họ ghi tiền công của cô ấy thành sính lễ.
film32 The voice is coming from beneath the floor.|哭声从地板下面传上来。|Tangisan itu datang dari bawah lantai.|Tiếng khóc vọng lên từ dưới sàn.
film41 The flood has lifted the back gate.|水冲开了后门。|Banjir membuka pintu belakang.|Nước lũ đã xô bật cửa sau.
film42 The sluice still holds. Pull the iron pin.|水闸还锁着。拔掉铁销。|Pintu air terkunci. Cabut pasak besinya.|Cửa cống còn khóa. Rút chốt sắt.
film51 Shen Yuniang. Six years at the tiller.|沈玉娘。掌舵六年。|Shen Yuniang. Enam tahun memegang kemudi.|Thẩm Ngọc Nương. Sáu năm cầm lái.
film52 We owe you six coins.|我们欠你六文钱。|Kami berutang enam keping padamu.|Chúng tôi nợ chị sáu đồng.
film53 This time she sets her own course.|这一次，往哪儿渡，她自己说了算。|Kali ini dia sendiri yang memilih arah.|Lần này chính chị chọn bờ để đến.
film61 Nobody asked to see my ticket.|没人查我的票。|Tak ada yang memeriksa tiketku.|Không ai hỏi vé của tôi.
film62 Then the sixth seat creaked.|这时，第六个座位响了一声。|Lalu kursi keenam berderit.|Rồi chiếc ghế thứ sáu kêu cót két.
film63 Your turn at the tiller.|该你掌舵了。|Giliranmu memegang kemudi.|Đến lượt bạn cầm lái.


a_tag The sixth bowl|第六只碗|Mangkuk keenam|Bát thứ sáu
o_tag Check the sixth bowl on the ticket desk.|查验票桌上的第六只碗。|Periksa mangkuk keenam di loket.|Xem bát thứ sáu trên bàn vé.
d_tag Five tickets say 客, passenger. Someone cut a sixth for a worker.|五张票写着客。还有一张是给船工的。|Lima tiket bertanda 客 untuk penumpang. Satu lagi milik awak.|Năm vé ghi chữ 客, khách. Vé còn lại dành cho người làm công.
p_tag Lift the slip marked 工.|拿起写着工的那一张。|Angkat tiket bertanda 工.|Nhấc thẻ có chữ 工.
a_portrait Family at the landing|渡口合影|Keluarga di dermaga|Chân dung gia đình ở bến
o_portrait Take the stairs beside the desk. Find the family portrait.|从票桌旁的楼梯上楼找合影。|Naik tangga di samping meja. Cari foto keluarga.|Lên cầu thang cạnh bàn vé, tìm ảnh gia đình.
d_portrait Sixth day of the sixth month. Father insisted she leave the oar out of the picture. She refused.|六月初六。爹不许她带着桨照相。她偏要带。|Tanggal enam bulan enam. Ayah memintanya menaruh dayung sebelum difoto. Dia menolak.|Mùng sáu tháng sáu. Cha bảo chị bỏ mái chèo xuống trước khi chụp. Chị không chịu.
p_portrait Touch the person with the oar.|点出拿桨的人。|Sentuh orang yang memegang dayung.|Chạm vào người cầm mái chèo.
a_key Drawer key|账匣钥匙|Kunci laci|Chìa khóa ngăn kéo
o_key Search the chest across the loft.|在更房另一头的箱里找钥匙。|Cari kunci di peti seberang loteng.|Tìm chìa trong rương bên kia gác.
d_key The drawer key was sewn into her spare cuff. Wet footprints lead downstairs.|备用袖口里缝着钥匙。湿脚印下楼去了。|Kunci laci dijahit di ujung lengan bajunya. Jejak basah menuruni tangga.|Chìa khóa khâu trong cổ tay áo. Dấu chân ướt dẫn xuống thang.
a_ledger Crossing register|过河簿|Buku penyeberangan|Sổ qua sông
o_ledger Open the book beside the abacus.|翻开算盘旁的渡簿。|Buka buku di samping sempoa.|Mở sổ cạnh bàn tính.
d_ledger The passengers each paid two coins. The last entry paid six coins out. The name has been washed away.|每位客人收二文。末行却是付六文，名字被水洗掉了一个字。|Setiap penumpang membayar dua keping. Baris terakhir mencatat upah enam keping. Sebagian namanya luntur.|Mỗi khách trả hai đồng. Dòng cuối chi sáu đồng. Một chữ trong tên đã bị nước xóa mất.
p_ledger Wipe the silt off the final entry.|擦去末行淤泥。|Usap lumpur di baris terakhir.|Lau bùn trên dòng cuối.
a_cloak A blue sleeve|蓝布衣袖|Lengan biru|Tay áo xanh
o_cloak The baggage door is unbarred. Check the rain cloaks.|行李房开了。查查蓑衣。|Pintu bagasi terbuka. Periksa deretan mantel.|Cửa phòng hành lý đã mở. Xem những chiếc áo tơi.
d_cloak Three straw raincoats. Only the blue coat has sleeves. The workshop key is sewn into its collar.|三领蓑衣。只有蓝布那件有袖。作坊钥匙缝在衣领里。|Ada tiga mantel jerami. Hanya mantel biru yang berlengan. Kunci bengkel dijahit di kerahnya.|Ba áo tơi. Chỉ chiếc áo vải xanh có tay. Chìa xưởng khâu trong cổ áo.
p_cloak Pull the blue thread from the seam.|从缝里抽出蓝线。|Tarik benang biru dari jahitan.|Kéo sợi chỉ xanh khỏi đường may.
a_invoice A torn order|撕碎的收据|Pesanan yang disobek|Biên nhận bị xé
o_invoice Piece together the receipt on the workshop desk.|拼好作坊桌上的收据。|Susun sobekan kuitansi di meja bengkel.|Ghép biên nhận trên bàn trong xưởng.
d_invoice A red chair, two escorts, one bride. The order was placed on the night of the drowning.|一顶红轿，一对纸童，一个纸新娘。下单那天正是她落水的夜晚。|Satu tandu merah, dua pendamping, satu pengantin. Pesanan masuk pada malam dia tenggelam.|Một kiệu đỏ, hai hình nhân, một cô dâu. Đơn được đặt ngay đêm chị chết đuối.
p_invoice Select two strips to swap them. Mend the photograph.|点选两条纸片互换，把照片拼好。|Pilih dua potongan untuk ditukar. Satukan fotonya.|Chọn hai dải giấy để đổi chỗ. Ghép lại bức ảnh.
a_pattern The eye painter’s rule|点睛旧规|Aturan penitik mata|Lời dặn khi điểm nhãn
o_pattern Follow the hanging paper into the drying gallery.|沿着垂下的纸条去晾纸楼。|Ikuti kertas gantung ke ruang penjemuran.|Theo dải giấy treo tới gian phơi.
d_pattern Leave the escorts blind. Dot the seated figure’s left eye first, then the right. Keep the escorts in the light.|引路的不可点睛。坐着的先左眼，后右眼。灯别离开纸童。|Biarkan pengiring buta. Titik mata kiri dulu, lalu kanan pada yang duduk. Terus sorot pengiringnya.|Đừng điểm mắt kẻ dẫn đường. Hình nhân ngồi thì điểm trái trước, phải sau. Luôn soi đèn vào bọn hộ tống.
a_pigment Lampblack|点睛墨|Tinta jelaga|Mực muội đèn
o_pigment Mix eye ink in the dye store beyond the drying racks.|到晾架后面的香料房调墨。|Racik tinta di gudang pewarna di balik jemuran.|Pha mực trong kho sau giàn phơi.
d_pigment The master’s note says to wet the soot before sealing the surface with oil. Vermilion is for the lips.|师傅说先把灯灰调湿，末了用油封面。朱砂只画嘴。|Catatan perajin menyebut jelaga harus dibasahi sebelum diberi minyak. Merah hanya untuk bibir.|Thợ dặn làm ướt muội trước khi phủ dầu. Chu sa chỉ để vẽ môi.
p_pigment Mix the three ingredients for the eyes.|调合三味点睛墨。|Campur tiga bahan tinta mata.|Trộn ba nguyên liệu làm mực điểm nhãn.
a_eyes Dot the eyes|点睛|Titik kedua mata|Điểm nhãn
o_eyes Return to the two heads on the workshop bench.|回到作坊摆着两颗纸头的矮桌。|Kembali ke meja dua kepala di bengkel.|Trở lại bàn có hai đầu giấy trong xưởng.
d_eyes The hollow sockets drink the ink. Something folds itself upright behind you.|空眼窝吸干了墨。身后有东西一折一折地站了起来。|Rongga mata menyerap tinta. Sesuatu di belakangmu melipat diri, lalu berdiri.|Hốc mắt hút cạn mực. Sau lưng bạn, thứ gì đó gập mình rồi đứng dậy.
p_eyes Follow the master’s drawing. Dot both eyes.|照师傅的图点上双眼。|Ikuti petunjuk sang guru. Titik kedua mata.|Theo bản vẽ của thầy, điểm cả hai mắt.
a_stone The evening paper|沅江晚报|Koran sore|Báo chiều
o_stone Cross the veranda. Read the clipping on the courtyard stone.|穿过回廊，读天井石台上的剪报。|Seberangi serambi. Baca koran di batu pelataran.|Qua hiên, đọc mẩu báo trên bệ đá giữa sân.
d_stone Five passengers saved. One person missing. A broken comb washed ashore. The family denied there was a sixth passenger.|五名乘客得救，一人失踪。岸上找到半把木梳。沈家说没有第六位客。|Lima penumpang selamat. Satu orang hilang. Separuh sisir terdampar. Keluarga menyangkal ada penumpang keenam.|Năm khách được cứu. Một người mất tích. Nửa chiếc lược dạt vào bờ. Gia đình phủ nhận có hành khách thứ sáu.
a_rope A confession|井边供词|Pengakuan di sumur|Lời khai bên giếng
o_rope Search the rim of the courtyard well.|查天井里的井栏。|Periksa bibir sumur di pelataran.|Tìm trên thành giếng ngoài sân.
d_rope I stayed in the kitchen cupboard till the bell passed. I saved her supper. Salt on the table. Rice by the stove.|我躲在灶间柜子里，等铃声过去。她的晚饭我留了。桌上有盐，灶边有饭。|Aku bersembunyi di lemari dapur sampai lonceng berlalu. Kusisakan makan malamnya. Garam di meja, nasi di tungku.|Tôi trốn trong tủ bếp đến khi chuông đi xa. Tôi để phần cơm tối cho chị. Muối trên bàn, cơm cạnh bếp.
a_salt Coarse salt|粗盐|Garam kasar|Muối hạt
o_salt Take salt from the kitchen table.|到灶间桌上取粗盐。|Ambil garam di meja dapur.|Lấy muối trên bàn bếp.
d_salt The grains are dry. A single wet fingerprint lies in the salt.|盐粒是干的。上面只有一个湿指印。|Butirannya kering. Ada satu sidik jari basah di garam.|Muối vẫn khô. Giữa những hạt muối là một dấu tay ướt.
a_rice The last supper|剩饭|Nasi terakhir|Bát cơm cuối
o_rice Take the rice by the kitchen stove.|到灶边取米饭。|Ambil nasi di sisi tungku.|Lấy cơm cạnh bếp lò.
d_rice Still warm. Someone has been keeping the fire alive.|饭还是热的。有人一直守着灶火。|Masih hangat. Ada yang terus menjaga api.|Cơm vẫn ấm. Ai đó vẫn giữ lửa.
a_offering The unpaid meal|欠下的一餐|Jamuan yang tertunda|Bữa cơm còn nợ
o_offering Carry supper back to the veranda altar.|把供饭送到回廊的香案上。|Bawa makanan ke altar di serambi.|Mang cơm về bàn cúng ngoài hiên.
d_offering The porter used to eat first. Tonight he can wait. Serve the woman who brought the boat back.|往常是门房先吃。今晚让他等。先敬掌舵的人。|Biasanya penjaga makan dulu. Malam ini dia harus menunggu. Dahulukan perempuan yang membawa perahu pulang.|Mọi khi người gác ăn trước. Đêm nay cứ để hắn chờ. Hãy mời người phụ nữ đưa đò về trước.
p_offering Put down the salt first. Follow with rice.|先放盐，再奉饭。|Letakkan garam lebih dulu, lalu nasi.|Đặt muối trước, sau đó dâng cơm.
a_wages Hidden wages|私藏工钱账|Catatan upah rahasia|Sổ công giấu kín
o_wages Find the pay book in the side niche of the hall.|在祠堂侧龛里找工钱册。|Cari buku upah di relung samping balai.|Tìm sổ công trong hốc bên hông từ đường.
d_wages Six years. Every sixth day Shen Yuniang signed here. This month her father took the money as a bride price.|整整六年，每逢初六沈玉娘都在这里签名。这个月，父亲把她的工钱改作了聘礼。|Enam tahun, setiap tanggal enam Shen Yuniang menandatangani buku ini. Bulan ini ayahnya mengambil upahnya sebagai mahar.|Suốt sáu năm, cứ mùng sáu Thẩm Ngọc Nương ký tên ở đây. Tháng này cha chị lấy tiền công làm sính lễ.
a_rubbing A name in the wood|木背留名|Nama di balik kayu|Tên khắc sau gỗ
o_rubbing Rub the back of the tablets on the main altar.|拓下正中供桌上牌位背面的字。|Gosok belakang papan arwah di altar utama.|Chà mặt sau bài vị trên bàn thờ chính.
d_rubbing Beneath the varnish, three characters. They laid her tablet face down to hide the boatwoman’s name.|漆下有三个字。他们把牌位倒扣，藏起女船工的姓名。|Ada tiga aksara di bawah pernis. Papan arwah dibalik untuk menyembunyikan nama juru mudi.|Dưới lớp sơn có ba chữ. Họ úp bài vị xuống để giấu tên người lái đò.
p_rubbing Rub the charcoal across all three characters.|用炭擦出三个字。|Gosokkan arang pada ketiga aksara.|Chà than để hiện đủ ba chữ.


a_cups The wedding cups|合卺酒|Cawan pernikahan|Chén hợp cẩn
o_cups Examine the twin cups in the wedding hall.|查合卺堂里的两只酒杯。|Periksa dua cawan di balai pernikahan.|Xem đôi chén trong gian hợp cẩn.
d_cups One cup holds tea. The other is full of river water and a broken comb tooth.|一杯是茶，一杯是河水。水里有根断掉的梳齿。|Satu cawan berisi teh. Satu lagi berisi air sungai dan patahan gigi sisir.|Một chén trà. Chén kia đựng nước sông và một răng lược gãy.
a_comb Half a comb|半把木梳|Separuh sisir|Nửa chiếc lược
o_comb Go through the red room to the dowry chest.|穿过喜房，找妆奁里的箱子。|Lewati kamar merah. Cari peti seserahan.|Qua phòng cưới, tìm rương hồi môn.
d_comb Her father kept half. The other half went down with her. Blue thread binds the teeth together.|父亲留下半把木梳。另一半随她沉了水。梳齿上缠着蓝线。|Ayahnya menyimpan separuh sisir. Separuh lagi tenggelam bersamanya. Benang biru mengikat giginya.|Cha giữ nửa chiếc lược. Nửa còn lại chìm theo chị. Chỉ xanh buộc các răng lược.
a_mirror An extra face|多出的一张脸|Wajah tambahan|Gương mặt thừa
o_mirror Compare the photograph across from the dowry chest.|对照妆奁另一头的照片。|Bandingkan foto di seberang peti.|Đối chiếu bức ảnh phía đối diện rương.
d_mirror We used to stand five across. I remember the sun in that gap between my sisters.|那天并肩的只有五个人。我记得，阳光从姐妹中间照过来。|Dulu kami berlima berdiri sejajar. Aku ingat matahari bersinar di antara kedua saudariku.|Hôm ấy chỉ năm người đứng cạnh nhau. Tôi nhớ nắng lọt qua khe giữa hai chị em.
p_mirror Find the face missing from the first print.|找出原照里没有的脸。|Temukan wajah yang tak ada di foto pertama.|Tìm gương mặt chưa từng có trong ảnh cũ.
compare Hold to compare|按住对照|Tahan untuk membandingkan|Giữ để đối chiếu
a_veil The sedan’s seal|纸轿封条|Segel tandu|Niêm phong kiệu
o_veil Open the sealed passage beside the wedding bed.|解开喜床旁的封门。|Buka pintu bersegel di dekat ranjang pengantin.|Mở lối niêm phong cạnh giường cưới.
d_veil The latch is tied to a red silk train. A trail of water runs down the stairs behind the chair.|门闩缠着红绸。轿后的水痕沿着台阶往下。|Palang terikat sutra merah. Jejak air menuruni tangga di balik tandu.|Then cửa buộc dải lụa đỏ. Vệt nước sau kiệu chảy xuống cầu thang.
p_veil Untie the western knot before the eastern one.|先解西扣，再解东扣。|Buka simpul barat, lalu timur.|Tháo nút phía tây rồi nút phía đông.
a_thread Blue knot|蓝线结|Simpul biru|Nút chỉ xanh
o_thread Follow the red silk to the sedan chair.|循红绸找到纸花轿。|Ikuti sutra merah ke tandu.|Theo dải lụa đỏ tới kiệu hoa.
d_thread Her comb thread is caught in the footrest. The other end trails down the water stairs.|轿踏上挂着她梳子的蓝线。另一头垂进水梯。|Benang sisirnya tersangkut di pijakan tandu. Ujungnya menjuntai ke tangga air.|Chỉ trên lược mắc ở bậc kiệu. Đầu kia rủ xuống thang dẫn tới bể.
a_belongings The boatwoman’s bundle|沉水的包袱|Bungkusan juru mudi|Bọc đồ người lái đò
o_belongings Descend by the sedan. Search the basin in the cistern.|从纸轿旁下水梯，查沉井里的水盆。|Turun di samping tandu. Periksa baskom di bak bawah tanah.|Xuống cạnh kiệu, tìm trong chậu ở bể ngầm.
d_belongings The basin holds a single broken tooth. A blue thread runs through the door beneath the water.|盆里只有一根断梳齿，蓝线沿水底穿过门缝。|Hanya ada satu gigi sisir patah di baskom. Benang biru melintas di bawah pintu, terendam air.|Trong chậu chỉ có một răng lược gãy. Sợi chỉ xanh luồn qua khe cửa dưới nước.
a_badge Boatwoman’s badge|掌舵工牌|Lencana juru mudi|Thẻ người lái đò
o_badge Find her brass badge on the low stone ledge.|到低矮石台上找她的铜工牌。|Cari lencana kuningan di batu rendah.|Tìm thẻ đồng trên bệ đá thấp.
d_badge Shen Yuniang. Night pilot. Two rope marks on the back. The same seal is on the wedding papers upstairs.|沈玉娘，夜渡掌舵。背有两道绳痕。楼上的婚书也盖着这枚印。|Shen Yuniang. Juru mudi malam. Dua bekas tali di belakang. Cap yang sama ada di surat nikah di atas.|Thẩm Ngọc Nương, lái đò đêm. Hai vết dây hằn phía sau. Hôn thư trên lầu mang cùng con dấu.
a_contract Marriage of the dead|冥婚婚书|Pernikahan arwah|Hôn thư âm phủ
o_contract Take the red contract on the bridal desk upstairs.|上楼取喜房桌上的红婚书。|Naik. Ambil surat merah di meja kamar pengantin.|Lên lầu lấy hôn thư đỏ trên bàn phòng cưới.
d_contract They took the stamp from her work badge and married her to the river. The next name here will pay her debt.|他们偷盖工牌印，把她嫁给了河。下一位签名的人替她还水债。|Mereka mencuri cap kerjanya dan menikahkannya dengan sungai. Nama berikutnya akan menanggung utang itu.|Họ lấy dấu trên thẻ để gả chị cho dòng sông. Người ký tên tiếp theo sẽ gánh món nợ.
p_contract Tear away the false seal.|撕下冒用的印记。|Sobek cap palsu itu.|Xé bỏ con dấu giả.
a_beam Storm bar|挡水闩|Palang banjir|Then chắn lũ
o_beam Lift the heavy bar at the end of the alley.|抬起后巷尽头的木闩。|Angkat palang di ujung gang.|Nhấc then gỗ cuối ngõ.
d_beam The sluice is taking the weight of the whole river.|水闸承着整条河的重量。|Pintu air menahan seluruh arus sungai.|Cửa cống đang gánh sức nước cả dòng sông.
a_pin Upper pin|上销|Pasak atas|Chốt trên
o_pin Pull the upper pin near the sluice entrance.|拔掉闸房入口旁的上销。|Cabut pasak atas di dekat pintu masuk.|Rút chốt trên cạnh cửa vào nhà cống.
d_pin The chain slackens across the room.|对面的铁链松了。|Rantai di seberang mengendur.|Xích phía bên kia đã chùng.
a_chain Lower chain|底链|Rantai bawah|Xích dưới
o_chain Release the lower chain across the sluice house.|解开闸房另一头的底链。|Lepaskan rantai di seberang ruang pintu air.|Tháo xích dưới bên kia nhà cống.
d_chain The chain drags back towards a winch in the rope room.|底链被缆绳间的绞盘拖住了。|Rantai tertarik menuju kerekan di ruang tali.|Xích kéo ngược về tời trong gian dây neo.
a_wheel Sluice wheel|闸轮|Roda pintu air|Bánh van
o_wheel Turn the brass wheel on the sluice wall.|转动闸房墙上的铜轮。|Putar roda kuningan di dinding.|Quay bánh van bằng đồng trên tường.
d_wheel The landing is clear. The office lies behind the barred side door at the quay. Her record is still there.|渡埠露出来了。水门旁闩着的门通票房，渡簿还在。|Dermaga terlihat. Pintu samping berpalang di gerbang sungai menuju loket. Catatannya masih di sana.|Bến đã lộ ra. Cửa bên có then tại cửa sông dẫn về phòng vé. Sổ vẫn còn đó.
p_wheel Start at the top. Tap the brass studs clockwise.|从正上方起，顺时针逐个按下铜钉。|Mulai dari atas. Tekan paku kuningan searah jarum jam.|Từ trên cùng, bấm đinh đồng theo chiều kim đồng hồ.
a_restore Correct the register|归还姓名|Perbaiki daftar|Sửa lại sổ
o_restore Optional · Lift the side bar and restore her name in the office.|可选 · 拉开侧门闩，回票房还她姓名。|Opsional · Buka palang samping. Pulihkan namanya di loket.|Tùy chọn · Mở then bên, trả tên chị vào sổ phòng vé.
d_restore The clerk left a blank space under crew. Her name on the badge fits it exactly.|船工栏空了一格。工牌上的名字刚好填得下。|Kolom awak dibiarkan kosong. Nama di lencananya pas di situ.|Cột người làm công bỏ trống. Tên trên thẻ vừa khít chỗ đó.
p_restore Copy the pilot’s name from the badge.|照工牌写回掌舵人的姓名。|Salin nama juru mudi dari tanda kerjanya.|Chép tên người lái đò trên thẻ.
a_burn Return the ashes|焚书告水|Kembalikan abu|Trả tro về sông
o_burn Burn the false contract in the brazier by the river gate.|在水门边的火盆里烧掉婚书。|Bakar surat palsu di anglo gerbang sungai.|Đốt hôn thư giả trong lò cạnh cửa sông.
d_burn The register bears her name again. Hold the contract over the coals until the red paper is gone.|真名已经归簿。让红纸在炭火上烧尽。|Namanya sudah kembali. Tahan surat di atas bara sampai kertas merah habis.|Tên chị đã về sổ. Giữ hôn thư trên than cho đến khi cháy hết.
p_burn Hold the paper over the flame.|按住红纸，直到烧尽。|Tahan kertas di atas api.|Giữ giấy trên lửa.
a_river Ferry bell|渡铃|Lonceng feri|Chuông đò
o_river Ring the ferry bell beside the river gate.|摇响水门旁的渡铃。|Bunyikan lonceng dekat gerbang sungai.|Rung chuông bên cửa sông.
d_river The boat is waiting. Only those aboard at departure can cross.|船在等。开船那一刻还在岸上的人就过不去了。|Perahu menunggu. Hanya yang sudah naik saat berangkat bisa menyeberang.|Đò đang đợi. Ai còn trên bờ lúc rời bến sẽ lỡ chuyến.
a_board Board the ferry|上船|Naik perahu|Lên đò
o_board Walk down the jetty and board the ferry.|走到渡埠尽头，上船。|Susuri dermaga dan naik perahu.|Đi đến cuối bến và lên đò.
d_board You can still turn back. Without her name in the register and the contract in ashes, the river will claim another pilot.|还来得及回头。若不还名焚书，河会再要一位掌舵人。|Masih bisa kembali. Jika namanya belum pulih dan surat belum terbakar, sungai akan menagih juru mudi lain.|Vẫn còn kịp quay lại. Nếu chưa trả tên và đốt hôn thư, dòng sông sẽ đòi người lái khác.
debtor Cross with the debt|背债过河|Menyeberang dengan utang|Qua sông mang nợ
turnBack Go back|回头|Kembali|Quay lại
o_choice Free her in the office or ring the bell to leave.|回票房还她自由，或鸣铃离开。|Bebaskan dia di loket atau bunyikan lonceng untuk pergi.|Giải thoát chị ở phòng vé hoặc rung chuông để đi.
soot Soot|灯灰|Jelaga|Muội
oil Tung oil|桐油|Minyak tung|Dầu trẩu
water Water|井水|Air|Nước
red Vermilion|朱砂|Merah|Chu sa
west West|西|Barat|Tây
east East|东|Timur|Đông
salt Salt|盐|Garam|Muối
rice Rice|饭|Nasi|Cơm
press Press|按下|Tekan|Nhấn
solved Continue|继续|Lanjut|Tiếp tục
p_touch Press and move the pointer.|按住并移动鼠标。|Tahan dan geser kursor.|Giữ và di chuột.
shift The other five bowls are bleeding.|另外五只碗在渗血。|Lima mangkuk lainnya berdarah.|Năm chiếc bát kia đang rỉ máu.
locked Close the register before leaving the desk.|离开前请合上渡簿。|Tutup buku sebelum meninggalkan meja.|Đóng sổ trước khi rời bàn.
a_breath Night instructions|夜班须知|Pesan jaga malam|Lời dặn ca đêm
o_breath Enter the waiting room. Check the small table.|去候船室，查看小桌。|Masuk ke ruang tunggu. Periksa meja kecil.|Vào phòng chờ, xem chiếc bàn nhỏ.
d_breath If a worker comes through, turn their ticket over by the lamp. Match the stamps on the office drawers. Keep the wage book out of Father’s hands.|遇船工，取渡牌翻过来照灯，依印开票房钥柜。工钱册别让爹拿走。|Kalau awak datang, balik karcisnya di dekat lampu. Cocokkan cap dengan laci di loket. Jangan sampai buku upah jatuh ke tangan Ayah.|Khi có người lái đò, soi mặt sau thẻ dưới đèn. Đối chiếu dấu với ngăn kéo ở quầy vé. Đừng để cha lấy sổ công.
a_heat The back of the ticket|渡牌背面|Balik karcis|Mặt sau tấm thẻ
o_heat Warm the ticket at the long table across the benches.|到长凳对面的长桌上烘渡牌。|Hangatkan karcis di meja panjang seberang bangku.|Hơ thẻ ở bàn dài phía bên kia dãy ghế.
d_heat Her thumb left a trace of wax. The same clerk always passed her the key, then slipped it back in her cuff.|她拇指上有蜡。每回都是同一位账房把钥匙递给她，再塞回她的袖口。|Ada bekas lilin dari ibu jarinya. Juru tulis yang sama selalu menyerahkan kunci padanya, lalu menyelipkannya ke mansetnya.|Ngón cái cô để lại vết sáp. Vẫn người giữ sổ ấy trao chìa khóa cho cô, rồi giấu lại trong cổ tay áo.
p_heat Rub across the red strip under the tickets.|擦过票根下方的红纸条。|Usap kertas merah di bawah karcis.|Chà lên dải giấy đỏ dưới các vé.
warmInk Moon, boat, worker. 月 舟 工|月、舟、工。|Bulan, perahu, pekerja. 月 舟 工|Trăng, thuyền, người làm công. 月 舟 工
a_drawer Nine drawers|九格钥柜|Sembilan laci|Chín ngăn kéo
o_drawer Take the key downstairs to the drawers under the ferry sign.|带钥匙下楼，找渡口匾额下的钥柜。|Bawa kunci turun ke laci di bawah papan nama feri.|Mang chìa khóa xuống tủ ngăn kéo dưới biển bến đò.
d_drawer Only three locks have been oiled. Someone has folded a pay slip small enough to fit inside a keyhole.|只有三处锁眼上了油。有人把工钱单折得只剩锁眼大小。|Hanya tiga lubang kunci yang dilumasi. Seseorang melipat slip upah sekecil lubang kunci.|Chỉ ba ổ khóa được tra dầu. Có người gấp phiếu công nhỏ vừa một lỗ khóa.
p_drawer Match the three marks on the warmed ticket, reading from the left.|对照烘热的渡牌，从左往右找出三个印。|Cocokkan tiga cap di karcis hangat dari kiri ke kanan.|Tìm ba dấu trên tấm thẻ đã hơ, từ trái sang phải.
h_drawer Press 月, 舟, then 工.|按月、舟、工的次序开柜。|Tekan 月, 舟, lalu 工.|Bấm 月, 舟 rồi 工.
a_weft The apprentice’s sketch|徒弟的扎骨图|Sketsa si murid|Bản vẽ của người học việc
o_weft Go past the two heads. Find the binding room desk.|走过两颗纸头，找扎骨间的长桌。|Lewati dua kepala kertas. Cari meja di ruang pengikatan.|Đi qua hai đầu người giấy, tìm bàn trong gian buộc khung.
d_weft Father made me tie her to the frame. When I take her down I’ll start with her feet, then her shoulders. I want her heart to beat a little longer.|爹逼我把她绑在架子上。放她下来时，我先松脚，再松肩。我想让她的心多跳一会儿。|Ayah memaksaku mengikatnya pada rangka. Saat kulepas nanti, mulai dari kaki, lalu bahu. Aku ingin jantungnya berdetak sedikit lebih lama.|Cha bắt tôi trói chị vào khung. Khi gỡ, tôi sẽ bắt đầu ở chân rồi đến vai. Tôi muốn tim chị đập thêm một lúc.
a_binding The bride’s frame|新娘纸骨|Rangka pengantin|Khung cô dâu
o_binding Return to the binding room. Untie the frame behind the racks.|回扎骨间，解开晾架后的纸骨。|Kembali ke ruang pengikatan. Lepas ikatan rangka di balik rak.|Trở lại gian buộc khung. Gỡ dây trên khung sau giàn phơi.
d_binding The cord is warm. Each time a knot comes loose, the paper children standing behind the frame turn a little further towards me.|绳是暖的。每松一结，架后那两个纸童的脸就向我多转过来一点。|Talinya hangat. Tiap simpul yang lepas membuat wajah anak-anak kertas di balik rangka makin menghadapku.|Dây vẫn ấm. Mỗi lần một nút tuột ra, hai đứa trẻ giấy sau khung lại quay mặt về phía tôi thêm một chút.
p_binding Follow the sketch. Untie each pair from left to right.|照徒弟的图解绳，每一对都先左后右。|Ikuti sketsa. Lepas tiap pasang simpul dari kiri ke kanan.|Làm theo bản vẽ. Gỡ từng cặp từ trái sang phải.
h_binding Bottom pair, top pair, then middle. Left first.|下、上、中，每排先左后右。|Bawah, atas, lalu tengah. Selalu dari kiri.|Dưới, trên, rồi giữa. Luôn bắt đầu bên trái.
a_oath Incense register|香火簿|Catatan dupa|Sổ hương khói
o_oath Find the small table in the incense room behind the main altar.|到正中供桌后面的香堂找小桌。|Cari meja kecil di ruang dupa di balik altar utama.|Tìm bàn nhỏ trong gian hương phía sau bàn thờ chính.
d_oath The longest stick is for the pilot. The child takes the middle one. Father gets the stub. Three bowls for the living, and all the incense for our dead.|最长的敬掌舵人。孩子分到中间那炷。爹只剩香头。三碗饭给活人，三炷香都给了死人。|Dupa terpanjang untuk juru mudi. Yang sedang untuk anak itu. Ayah kebagian sisanya. Tiga mangkuk untuk yang hidup, semua dupa untuk yang mati.|Nén dài nhất dành cho người lái đò. Đứa trẻ nhận nén vừa. Cha chỉ còn mẩu ngắn. Ba bát cơm cho người sống, cả ba nén hương cho người chết.
a_stele Three offerings|三炷香|Tiga persembahan|Ba nén hương
o_stele Light the sticks at the back of the incense room.|到香堂深处点香。|Nyalakan dupa di ujung ruang dupa.|Thắp hương ở cuối gian thờ.
d_stele Her father took her first wages. All she ever asked of him was to let her light the first stick for her mother.|她头一份工钱被父亲拿走了。她只求过父亲一件事，让她给娘上头一炷香。|Upah pertamanya diambil sang ayah. Dia hanya pernah meminta satu hal, menyalakan dupa pertama untuk ibunya.|Cha lấy tháng công đầu của cô. Cô chỉ xin cha một điều, được thắp nén hương đầu cho mẹ.
p_stele Honour the pilot, the child, then the father.|依次敬掌舵人、孩子、父亲。|Hormati juru mudi, si anak, lalu ayahnya.|Kính người lái đò, đứa trẻ, rồi người cha.
h_stele Light the tallest first and the shortest last.|先点最长的，最后点最短的。|Mulai dari yang terpanjang. Akhiri dengan yang terpendek.|Thắp từ nén dài nhất đến nén ngắn nhất.
a_locker Unclaimed effects|失物招领|Barang tak bertuan|Đồ thất lạc
o_locker Follow the water through the low doorway to the lost property shelf.|沿水穿过矮门，查失物架。|Susuri air melewati pintu rendah menuju rak barang hilang.|Theo dòng nước qua cửa thấp tới kệ đồ thất lạc.
d_locker I found her shoe in the reeds, then her prayer beads on the line. Half a comb came up in the net. Someone had already been here for her badge.|我在芦苇里捡到绣鞋，又从绳上解下念珠。后来网起了半把木梳。有人抢先取走了她的工牌。|Kutemukan sepatunya di antara gelagah, lalu tasbihnya tersangkut tali. Separuh sisir terjaring. Seseorang sudah lebih dulu mengambil tanda kerjanya.|Tôi tìm thấy hài trong bụi sậy, rồi tràng hạt mắc trên dây. Sau đó lưới vớt được nửa chiếc lược. Có người đã lấy thẻ làm công của cô.
a_gather Her last possessions|沉井遗物|Peninggalannya|Di vật cuối cùng
o_gather Inspect the recovered objects at the far end of the flooded room.|查水室尽头捞出的遗物。|Periksa barang temuan di ujung ruangan yang tergenang.|Xem những vật vớt được ở cuối phòng ngập nước.
d_gather The clerk photographed everything before her father came. He left the bangle behind. That one was mine.|父亲赶来之前，账房给遗物拍了照。他把镯子留下了。那只本来就是我的。|Juru tulis memotret semuanya sebelum ayahnya datang. Gelang itu ditinggalkannya. Itu milikku.|Người giữ sổ chụp lại mọi thứ trước khi cha đến. Ông bỏ lại chiếc vòng. Nó vốn là của tôi.
p_gather Pick out her three things in the order they were found.|依打捞的先后找出她的三件东西。|Pilih tiga barangnya sesuai urutan ditemukan.|Chọn ba món của cô theo thứ tự tìm thấy.
h_gather Touch the shoe, the string of beads, then the comb.|先点绣鞋，再点念珠，最后点木梳。|Pilih sepatu, untaian manik, lalu sisir.|Chạm vào hài, tràng hạt rồi lược.
a_tow The sluice keeper’s note|守闸手记|Pesan penjaga pintu air|Lời dặn của người giữ cống
o_tow Enter the rope room beside the chain. Find the keeper’s note.|从底链旁进缆绳间，找守闸人的手记。|Masuk ruang tali di samping rantai. Cari pesan penjaga.|Vào gian dây neo cạnh xích, tìm lời dặn người giữ cống.
d_tow I left the pin at the foot of the winch. Fit it into the axle. If it slips, the river will take your fingers before you hear the teeth catch.|我把销子放在绞盘脚下了。装进轴心。若是滑了，没等听见咬合声，河就先把你的手指卷走了。|Pasak kutaruh di kaki kerekan. Pasang di pusat poros. Kalau lepas, jarimu akan terseret sebelum roda terdengar mengunci.|Tôi để chốt dưới chân tời. Gắn vào tâm trục. Nếu trượt, dòng nước sẽ cuốn mất ngón tay trước khi nghe tiếng bánh răng khớp.
a_gatework Mooring winch|系缆绞盘|Kerekan tambat|Tời dây neo
o_gatework Repair the winch at the opposite end of the rope room.|修好缆绳间另一头的绞盘。|Perbaiki kerekan di ujung ruang tali.|Sửa tời ở đầu kia gian dây neo.
d_gatework Two hands worked this winch. One wore a jade bangle. The other has left a child’s bloody thumbprint in the grease.|两只手动过绞盘。一只戴着玉镯。另一只在油泥里留下了小孩的血指印。|Dua tangan menggerakkan kerekan ini. Satu mengenakan gelang giok. Satunya meninggalkan cap ibu jari anak berlumur darah di pelumas.|Hai bàn tay từng quay tời. Một đeo vòng ngọc. Tay kia để lại dấu ngón cái đẫm máu của trẻ con trong mỡ máy.
p_gatework Secure the axle as the keeper instructed.|照手记固定轮轴。|Kunci poros sesuai pesan penjaga.|Cố định trục theo lời người giữ cống.
h_gatework Pick up the pin below the wheel. Press the hub.|捡起轮下的销子，按入轮心。|Ambil pasak di bawah roda. Tekan bagian tengah roda.|Nhặt chốt dưới bánh xe rồi ấn vào tâm.
p_river Strike the brass bell once.|敲一下渡铃。|Bunyikan lonceng sekali.|Gõ chuông đồng một lần.
h_pigment Add soot, water, then tung oil.|依次加入灯灰、井水、桐油。|Masukkan jelaga, air, lalu minyak tung.|Cho muội, nước rồi dầu trẩu.
h_eyes Touch the left eye on the page, then the right.|先点画面左眼，再点右眼。|Pilih mata di kiri layar, lalu di kanan.|Điểm mắt bên trái màn hình rồi bên phải.
h_offering Salt first. Rice last.|先放盐，再奉饭。|Letakkan garam dulu, baru nasi.|Đặt muối trước, sau đó dâng cơm.
h_restore Return the three characters in order, 沈 玉 娘.|依次写回沈、玉、娘三个字。|Susun kembali tiga aksara 沈 玉 娘.|Điền lần lượt ba chữ 沈 玉 娘.
waiting Waiting room|候船室|Ruang tunggu|Phòng chờ
bindery Binding room|扎骨间|Ruang pengikatan|Gian buộc khung
annex Incense room|香堂|Ruang dupa|Gian hương
pit Lost property vault|水牢|Gudang barang hilang|Kho đồ thất lạc
rigging Rope room|缆绳间|Ruang tali|Gian dây neo
turnWheel The keeper’s drawing starts at the very top, where the rim meets the vertical spoke.|守闸人的图从最上面的轮钉起，顺水转动。|Gambar penjaga dimulai di puncak lingkaran, tepat di ujung jari-jari yang tegak.|Sơ đồ bắt đầu ở đỉnh, nơi nan dọc gặp vành bánh xe.
mended The centre pin catches. The ropes begin to move.|轮心的销子扣住了，缆绳开始动了。|Pasak terkunci. Tali mulai bergerak.|Chốt đã khớp. Dây neo bắt đầu chuyển động.
foundBadge The bare hook in the photograph points back to the stone shelf.|照片里的空钩，正对着来路的石台。|Kait kosong di foto mengarah kembali ke pijakan batu.|Cái móc trống trong ảnh chỉ về bệ đá bên kia.
smokeThree Three trails bend towards the tablets. The porter bows. Go now.|三缕香烟飘向牌位。守门人低头了，快走。|Asap mengarah ke papan arwah. Penjaga menunduk. Cepat pergi.|Ba làn khói hướng về bài vị. Người gác cúi đầu. Đi ngay.
freed Something shifts its weight on the floor behind you.|你身后的地板忽然一沉。|Lantai di belakangmu mendadak berderit tertimpa sesuatu.|Ván sàn sau lưng chợt trĩu xuống.
drawerOpens A brass key turns in the book beside the abacus.|算盘旁的簿锁弹开了。|Kunci buku di samping sempoa terbuka.|Khóa cuốn sổ cạnh bàn tính bật mở.
clearWater The doors to the quay swing open.|通往水门的门扇打开了。|Pintu menuju gerbang sungai terbuka.|Cửa ra bến đã mở.
a_knock Knock at the river gate|叩水门|Ketuk pintu sungai|Gõ cửa sông
o_knock Try the chained gate on the river side of the office.|去票房临河那扇挂铁链的门。|Periksa pintu berantai di sisi sungai loket tiket.|Thử cánh cửa xích bên phía sông của phòng vé.
d_knock I knocked once. Two knocks came back. Behind me, the baggage door opened.|我敲了一下。里面回了两下。身后的行李房开了。|Aku mengetuk sekali. Dua ketukan membalas. Pintu bagasi di belakangku terbuka.|Tôi gõ một lần. Hai tiếng gõ đáp lại. Cửa phòng hành lý sau lưng mở ra.
a_mourn Lay her stolen seal in the sixth bowl|把盗印放进第六只碗|Taruh cap curian di mangkuk keenam|Đặt dấu giả vào bát thứ sáu
o_mourn Draw her away. Put the seal on the altar behind the red chair.|引开她。把假印放到红轿后的供桌上。|Alihkan dia. Taruh cap di altar di balik tandu merah.|Dụ cô ấy đi. Đặt dấu lên bàn thờ sau kiệu đỏ.
d_mourn The sound of brass draws her to the chair. I have a few seconds.|铜片敲响了碗。她往纸轿去了。我只有几息。|Bunyi logam memancingnya ke tandu. Waktuku tinggal beberapa detik.|Tiếng đồng dụ cô ấy về phía kiệu. Tôi chỉ còn vài giây.
a_ribbon Tear the mourning ribbon|扯断红绳|Putuskan pita perkabungan|Giật đứt dải băng tang
o_ribbon Break the red tie on the alley door in the dowry room.|到妆奁，扯开通往后巷的红绳。|Putuskan pita merah di pintu gang di ruang seserahan.|Giật dải băng đỏ trên cửa ra ngõ trong gian hồi môn.
d_ribbon The knot comes apart like wet hair.|红结像湿发一样散开。|Simpulnya terurai seperti rambut basah.|Nút thắt bung ra như mớ tóc ướt.
p_breath Click the key on the worker’s ticket.|点工牌上的钥匙。|Klik kunci di kartu pekerja.|Chạm vào chìa khóa trên thẻ người làm.
p_breath1 Now examine the red seal beside the photograph.|再看照片旁的红印。|Sekarang periksa cap merah di samping foto.|Xem con dấu đỏ bên cạnh tấm ảnh.
n_breath0 Five white tickets, each with a fare. A sixth slip, red, held down with brass.|白票五张，各收一船钱。第六张是红的，上面压着一把铜钥匙。|Lima tiket putih, semuanya bertarif. Kertas keenam merah, ditindih sebatang kunci kuningan.|Năm vé trắng, vé nào cũng ghi giá. Tờ thứ sáu màu đỏ, có chìa khóa đồng đè lên.
n_breath1 “I leave my key with whoever takes the next watch. If Father comes, show him the seal.”|“接班的人收好钥匙。爹要是来了，让他认认印。”|“Kutitipkan kunci pada penjaga berikutnya. Kalau Ayah datang, tunjukkan capnya.”|“Tôi gửi chìa khóa cho người trực ca sau. Nếu cha đến, hãy cho ông xem con dấu.”
p_pattern Find the only light still burning.|找出唯一亮着的灯。|Cari satu-satunya lampu yang masih menyala.|Tìm ngọn đèn duy nhất còn sáng.
p_pattern1 Inspect the mouth of the shorter attendant.|看看矮个纸童的嘴。|Periksa mulut pengiring yang lebih pendek.|Xem miệng hình nhân thấp hơn.
p_pattern2 Look between them. Who sits inside?|看他们中间。谁坐在轿里？|Lihat di antara mereka. Siapa di dalam tandu?|Nhìn giữa hai đứa. Ai đang ngồi trong kiệu?
n_pattern0 “I was told to shut the workshop at sunset. When I came back the lamp was warm.”|“师父吩咐我天黑收铺。我回来时，那盏灯还烫着。”|“Guru menyuruhku menutup bengkel saat senja. Ketika aku kembali, lampunya masih hangat.”|“Thầy bảo tôi đóng xưởng lúc chạng vạng. Khi tôi về, đèn vẫn còn ấm.”
n_pattern1 “We used to paint smiles. The little one asked for a needle.”|“从前都是画个笑脸。这回小的开口讨了根针。”|“Dulu kami melukis senyum. Si pendek malah meminta jarum.”|“Trước kia chúng tôi vẽ miệng cười. Lần này đứa nhỏ xin một cây kim.”
n_pattern2 “I sewed his mouth shut. Someone behind the curtain kept answering me.”|“我把他的嘴缝住了。轿帘后头还是有人应我。”|“Kujahit mulutnya rapat. Dari balik tirai masih ada yang menjawabku.”|“Tôi khâu kín miệng nó. Sau rèm kiệu vẫn có người đáp lời tôi.”
p_wages Inspect the empty scale pan.|看看空秤盘。|Periksa piring timbangan yang kosong.|Xem đĩa cân trống.
p_wages1 Find where the money went.|找出收银的箱子。|Cari peti tempat uang itu disimpan.|Tìm chiếc rương đựng tiền.
p_wages2 Check whose seal closed the account.|看看是谁盖印结账。|Periksa cap yang menutup pembukuan.|Xem ai đóng dấu tất toán.
n_wages0 “My daughter has been paid in full.” The words are in her father’s hand.|“小女工银已清。”这行字是沈老爷写的。|“Upah putriku sudah lunas.” Tulisan tangan ayahnya.|“Con gái tôi đã nhận đủ tiền công.” Chính cha cô viết dòng này.
n_wages1 The scale stood empty. Beside his elbow the clasp was still open.|秤盘空着。胳膊肘边的箱子还没上锁。|Timbangan itu kosong. Di dekat siku ayahnya, pengait peti masih terbuka.|Đĩa cân trống trơn. Chiếc rương bên khuỷu tay ông vẫn chưa cài khóa.
n_wages2 The family kept the silver. The clerk left just enough space for one thumbprint.|银子留在沈家。账房只留了一个指印的位置。|Keluarga Shen menyimpan peraknya. Juru tulis menyisakan ruang untuk satu cap jempol.|Nhà họ Thẩm giữ bạc. Người ghi sổ chỉ chừa chỗ cho một dấu tay.
p_rope Find the hand closest to the chest.|看看离箱子最近的手。|Cari tangan yang paling dekat dengan peti.|Tìm bàn tay gần chiếc rương nhất.
p_rope1 Inspect the strip covering his face.|细看挡住脸的黄纸。|Periksa kertas yang menutupi wajahnya.|Xem lá bùa che mặt ông ta.
n_rope0 “I saw him from a crack in the door. He counted the supper bowls twice.”|“我从门缝里看见他。他把饭碗数了两遍。”|“Aku melihatnya dari celah pintu. Dua kali ia menghitung mangkuk makan malam.”|“Tôi thấy ông ta qua khe cửa. Ông ta đếm bát cơm hai lần.”
n_rope1 “His hand stopped on my hiding place. The paper turned towards the sound of my breath.”|“他的手停在我藏身的地方。那张纸顺着我的喘气声转过来了。”|“Tangannya berhenti di tempatku bersembunyi. Kertas itu berpaling ke arah napasku.”|“Ông ta dừng tay ngay chỗ tôi nấp. Lá bùa quay về phía hơi thở của tôi.”
p_tow Find the loose brass pin below the wheel.|找轮子下面掉下的铜销。|Cari pasak kuningan yang lepas di bawah roda.|Tìm chốt đồng rơi bên dưới bánh xe.
p_tow1 Where should the pin fit?|销子该插在哪儿？|Di mana pasak itu harus dipasang?|Phải cắm chốt vào đâu?
p_tow2 What did the keeper hear after the water fell?|退水之后，守闸人听见什么？|Apa yang didengar penjaga setelah air surut?|Nước rút rồi, người gác nghe thấy gì?
n_tow0 “She pulled the pin herself. The sixth rope was wrapped around her oar.”|“铜销是她自己拔的。第六根绳缠在她的桨上。”|“Ia sendiri yang mencabut pasaknya. Tali keenam melilit dayungnya.”|“Chính cô ấy rút chốt. Sợi dây thứ sáu quấn quanh mái chèo.”
n_tow1 A streak of blue runs all the way to the axle.|一道蓝印直通轮轴。|Garis biru itu berakhir di poros roda.|Một vệt xanh kéo dài đến tận trục bánh xe.
n_tow2 “When the wheel stopped, I heard the boarding call. There was no one left to ring it.”|“轮子停了，渡铃才响。那时岸上已经没人了。”|“Saat roda berhenti, terdengar panggilan naik perahu. Tak ada orang lagi yang bisa membunyikannya.”|“Bánh xe ngừng quay, chuông xuống đò vang lên. Trên bờ đâu còn ai để gióng chuông.”
p_comb Look for the earring on her cheek.|看她脸侧的耳坠。|Periksa anting di sisi wajahnya.|Xem chiếc khuyên bên má cô.
p_comb1 Where are the matching teeth?|找找同样花纹的梳齿。|Cari gigi sisir yang bercorak sama.|Tìm những răng lược cùng hoa văn.
n_comb0 “I gave my sister one gold drop. She gave me one end of a thread.”|“我送姐姐一只金坠。她把一根线的一头交给我。”|“Kuberi Kakak sebelah anting emas. Ia memberiku ujung seutas benang.”|“Tôi tặng chị một chiếc khuyên vàng. Chị đưa tôi một đầu sợi chỉ.”
n_comb1 “I was still holding it when they shut the doors. The other end was caught between the teeth.”|“他们关上门时我还攥着线。另一头卡在梳齿间。”|“Saat mereka menutup pintu aku masih menggenggamnya. Ujung satunya terjepit di gigi sisir.”|“Khi họ đóng cửa tôi vẫn nắm chặt. Đầu kia mắc giữa những răng lược.”
p_badge Check the face on the work permit.|先看工牌上的人像。|Periksa wajah di kartu kerja.|Xem gương mặt trên thẻ người làm.
p_badge1 Where was the cord attached to the badge?|找出工牌上穿绳的地方。|Di mana tali dikaitkan pada lencana?|Dây buộc vào chỗ nào trên tấm thẻ?
p_badge2 Find the name below the portrait.|指出照片下的姓名。|Temukan nama di bawah foto.|Tìm tên bên dưới chân dung.
n_badge0 The girl by the lantern. Here she is again, looking straight at the lens.|是灯边那个姑娘。这回她直望着镜头。|Gadis di dekat lentera itu. Kali ini ia menatap lurus ke lensa.|Cô gái bên đèn lồng. Lần này cô nhìn thẳng vào ống kính.
n_badge1 The number is six. The registry lists only five passengers. Why did she have a number?|工牌第六号。乘客只录了五人。她为何有号？|Angkanya enam. Daftar penumpang hanya berisi lima orang. Mengapa ia punya nomor?|Thẻ số sáu. Sổ chỉ ghi năm hành khách. Sao cô lại có số?
n_badge2 A knot hung from the loop. Beneath her portrait the ink has held, even under water.|铜环里还挂着绳结。泡了这么久，照片下的墨字还在。|Masih ada simpul di cincin lencana. Tulisan di bawah fotonya bertahan meski lama terendam.|Nút dây còn mắc trên khoen. Chữ dưới ảnh vẫn rõ dù đã ngâm nước bao lâu.
lensMiss Move the lens over the detail, then click.|移到相应的细节上，再按一下。|Arahkan kaca pembesar ke detailnya, lalu klik.|Đưa kính tới chi tiết cần tìm rồi nhấn.
lensTrail Developed|已显影|Terungkap|Đã hiện hình
lensNext Follow the reflection.|循着反光找。|Ikuti pantulan cahaya.|Nhìn theo ánh phản chiếu.
o_ledgerCopy Hold the lantern on the seal on the waiting room shelf.|用灯照住候船室架上的封签。|Sorot segel di rak ruang tunggu dengan lentera.|Giữ đèn soi vào ấn trên kệ phòng chờ.
d_ledgerCopy Six workers crossed free. One of them paid on the way back.|六名船工免渡。回来时有一人付了钱。|Enam awak menyeberang gratis. Saat pulang, satu orang membayar.|Sáu người làm công đi đò miễn phí. Lúc về có một người trả tiền.
o_nightdress Warm the seal over the bed in the loft.|照热阁楼床头的封签。|Hangatkan segel ranjang di loteng.|Hơ ấn trên giường gác.
d_nightdress The night shift is in her handwriting. She signed for me.|夜班是她填的。她替我签了名。|Tulisan di jadwal jaga malam itu miliknya. Dia menggantikan aku.|Ca đêm do chính tay chị ghi. Chị đã ký thay tôi.
o_lampblack Warm the seal on the dye kiln.|照热染坊炉前的封签。|Hangatkan segel tungku pewarna.|Hơ ấn trước lò nhuộm.
d_lampblack Lampblack for the pupils. Ash from her clothes for the whites.|灯烟点瞳，衣灰填白。烧的是她的衣裳。|Jelaga untuk pupil. Abu bajunya untuk bagian putih mata.|Bồ hóng làm con ngươi. Tro áo chị làm lòng trắng.
o_escort Warm the seal on the middle figure in the drying room.|照热晾纸间正中纸人胸前的封签。|Hangatkan segel boneka tengah di ruang pengering.|Hơ ấn trên hình nhân giữa phòng phơi.
d_escort They stitched our mouths shut before they gave us eyes.|还没点睛，他们先缝上了我们的嘴。|Mereka menjahit mulut kami sebelum memberi kami mata.|Họ khâu miệng chúng tôi trước khi vẽ mắt.
o_unmarked Warm the right shrine seal in the incense room.|照热香房右边神龛的封签。|Hangatkan segel altar kanan di ruang dupa.|Hơ ấn ở khám bên phải phòng hương.
d_unmarked The first tablet bore a name. Someone planed it smooth.|头一块牌位原有名字。有人用刨子刨平了。|Nama di papan pertama sudah diserut habis.|Bài vị đầu tiên từng mang tên người. Ai đó đã bào nhẵn.
o_ashes Warm the brazier seal in the ancestral hall.|照热祠堂火盆上的封签。|Hangatkan segel anglo di aula leluhur.|Hơ ấn trên lò than trong từ đường.
d_ashes Only the family name survived the fire. Shen.|火后只认得一个姓。沈。|Hanya nama keluarga yang selamat dari api. Shen.|Lửa chỉ chừa lại một chữ họ. Thẩm.
o_trousseau Warm the seal over the red marriage bed.|照热喜床上的封签。|Hangatkan segel ranjang pengantin.|Hơ ấn trên giường cưới đỏ.
d_trousseau Her wedding shoes still have the paper soles. She never walked in them.|绣鞋的纸底还在。她一步都没走过。|Sol kertas sepatu pengantinnya masih utuh. Tak pernah ia pakai.|Đế giấy của đôi hài cưới còn nguyên. Chị chưa đi bước nào.
o_sisters Warm the seal at the inner passage shrine.|照热内廊神龛上的封签。|Hangatkan segel altar lorong dalam.|Hơ ấn ở khám thờ hành lang trong.
d_sisters My sister could steer in fog by the sound of my bell.|起雾时，姐姐听着我的铃声也能掌舵。|Saat berkabut, kakakku bisa mengemudi hanya dengan mendengar loncengku.|Trời sương, chị tôi chỉ cần nghe chuông tôi là lái được đò.
o_unmoor Warm the seal on the alley rack.|照热后巷竹架上的封签。|Hangatkan segel rak di gang.|Hơ ấn trên giá tre trong hẻm.
d_unmoor I rang once to cast off. I should have rung twice to wait.|我只摇了一下，开船。我本该摇两下，等一等。|Kubunyikan sekali agar berangkat. Mestinya dua kali agar menunggu.|Tôi rung một tiếng cho đò đi. Lẽ ra phải rung hai tiếng để đợi.
o_manifest Warm the seal on the jetty cargo.|照热码头货箱上的封签。|Hangatkan segel peti di dermaga.|Hơ ấn trên kiện hàng ở bến.
d_manifest She paid for my passage home. The fare was her name.|她替我付了回程的船钱。用的是她的名字。|Dia membayar ongkos pulangku dengan namanya sendiri.|Chị trả tiền đò về cho tôi bằng chính tên chị.
a_ledgerCopy Hold LMB on the seal|按住鼠标左键照封签|Tahan klik kiri pada segel|Giữ chuột trái trên ấn
a_nightdress Hold LMB on the seal|按住鼠标左键照封签|Tahan klik kiri pada segel|Giữ chuột trái trên ấn
a_lampblack Hold LMB on the seal|按住鼠标左键照封签|Tahan klik kiri pada segel|Giữ chuột trái trên ấn
a_escort Hold LMB on the seal|按住鼠标左键照封签|Tahan klik kiri pada segel|Giữ chuột trái trên ấn
a_unmarked Hold LMB on the seal|按住鼠标左键照封签|Tahan klik kiri pada segel|Giữ chuột trái trên ấn
a_ashes Hold LMB on the seal|按住鼠标左键照封签|Tahan klik kiri pada segel|Giữ chuột trái trên ấn
a_trousseau Hold LMB on the seal|按住鼠标左键照封签|Tahan klik kiri pada segel|Giữ chuột trái trên ấn
a_sisters Hold LMB on the seal|按住鼠标左键照封签|Tahan klik kiri pada segel|Giữ chuột trái trên ấn
a_unmoor Hold LMB on the seal|按住鼠标左键照封签|Tahan klik kiri pada segel|Giữ chuột trái trên ấn
a_manifest Hold LMB on the seal|按住鼠标左键照封签|Tahan klik kiri pada segel|Giữ chuột trái trên ấn
nameAloud At the sound of her name, the bride stops. Burn the contract.|听见自己的名字，新娘停下了。快烧掉婚书。|Mendengar namanya, pengantin itu berhenti. Bakar suratnya.|Nghe thấy tên mình, cô dâu khựng lại. Đốt hôn thư đi.
`;
export const words=Object.fromEntries(rows.trim().split('\n').filter(Boolean).map(raw=>{
  const row=raw.normalize('NFC'),i=row.indexOf(' ');
  return [row.slice(0,i),row.slice(i+1).split('|')];
}));
export function installMingText(dict){
  ['en','zh','id','vi'].forEach((lang,i)=>{
    const d=dict[lang]??={};
    for(const [key,entry] of Object.entries(words))d['ming_'+key]=entry[i];
    d.film_js_intro=d.ming_title;
  });
}

