import {directions} from './dictionary.js'
const langs=['vi','id','en','zh-CN']
let lang=0
export const setLang=x=>lang=Math.max(0,langs.indexOf(x))
const labels={...directions,'Sổ chân dung':['Galeri tokoh','Portraits','人物图鉴'],'Thử bát':['Coba mangkuk','Bowl','试碗'],
'Canh Hồi Ảnh':['Sup Kilas Balik','Recall Soup','回影汤'],'Phiếu Qua Cầu':['Segel Menyeberang','Crossing Pass','过桥牒'],'Giấy chuyển phạt':['Surat Hukuman','Penalty Transfer','移罚文书'],
'Đã qua cầu đầu thai':['Telah menyeberang','Crossed the bridge','已过桥投胎'],'Đã chuyển nhận phạt':['Telah dipindahkan','Transferred','已移交受罚'],
'Chơi mới':['Game baru','New game','新游戏'],'Tiếp tục':['Lanjut','Continue','继续'],'Tùy chọn':['Pengaturan','Options','设置'],'Lưu':['Simpan','Save','保存'],'Tải':['Muat','Load','读取'],'Chọn trợ lý':['Pilih asisten','Choose assistant','选择助手'],'Nữ':['Wanita','Woman','女'],'Nam':['Pria','Man','男'],'Xoay':['Putar','Turn','旋转'],'Đi thử':['Coba jalan','Walk','试走'],'Bắt đầu':['Mulai','Begin','开始'],'Quay lại':['Kembali','Back','返回'],'Ra bến':['Ke dermaga','Go to the pier','前往渡口'],'Đóng':['Tutup','Close','关闭'],'Túi':['Tas','Bag','背包'],'Sổ':['Catatan','Journal','手记'],'Bản đồ':['Peta','Map','地图'],'Nghỉ':['Jeda','Pause','暂停'],'Đến đây':['Ke sini','Walk here','前往'],'Tương tác':['Interaksi','Interact','互动'],'Lưu trò chơi':['Simpan game','Save game','存档'],'Về bìa':['Menu utama','Title screen','主菜单'],'Ngày':['Hari','Day','天'],'Trợ giúp':['Bantuan','Help','帮助'],'Để sau':['Nanti','Later','稍后'],'Trò chuyện':['Bicara','Talk','交谈'],'Âm thanh':['Suara','Audio','声音'],'Bước chân':['Langkah','Footsteps','脚步'],'Không gian':['Suasana','Ambience','环境'],'Hiệu ứng':['Efek','Effects','效果'],'Cỡ chữ':['Ukuran teks','Text size','字号'],'Chất lượng':['Kualitas','Quality','画质'],'Xác nhận':['Konfirmasi','Confirm','确认'],'Hủy':['Batal','Cancel','取消'],'Ngủ':['Tidur','Sleep','睡觉'],'Mua hạt':['Beli benih','Buy seeds','买种子'],'Mua nguyên liệu':['Beli bahan','Buy ingredients','买食材'],'Bán':['Jual','Sell','出售'],'Khuấy':['Aduk','Stir','搅拌'],'Thêm nước':['Tambah air','Add water','加水'],'Múc canh':['Tuang sup','Ladle soup','盛汤'],'Lửa nhỏ':['Kecil','Low','小火'],'Lửa vừa':['Sedang','Medium','中火'],'Lửa lớn':['Besar','High','大火'],'Nhận đơn':['Terima','Take order','接单'],'Thu tiền':['Terima uang','Collect','收钱'],'Tưới':['Siram','Water','浇水'],'Thu hoạch':['Panen','Harvest','收获'],'Cất sổ':['Tutup','Close','合上'],'Tiếp':['Lanjut','Next','下一步'],'Đọc tiếp':['Lanjut baca','Read on','继续阅读'],'Tên gọi':['Nama','Name','称呼'],'Gợi ý tên':['Acak','Suggest','随机'],'Bản tự lưu':['Otomatis','Autosave','自动保存'],'Bản dự phòng':['Cadangan','Backup','备份'],'Chỗ lưu':['Slot','Slot','存档位'],'Qua cửa':['Lewati pintu','Go through door','穿门']}
export const tr=k=>lang?labels[k]?.[lang-1]||k:k
export const $=id=>document.getElementById(id)
export const safe=s=>String(s).replace(/[&<>"']/g,i=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[i]))
export const handlers={}
export function btn(id,title,fn,css='',disabled=false){
 handlers[id]=fn
 return `<button data-k="${id}" class="${css}" ${disabled?'disabled':''}>${tr(title)}</button>`
}
export const gold=(id,title,fn,disabled=false)=>btn(id,title,fn,'primary',disabled)
export const row=(...items)=>'<div class="row">'+items.join('')+'</div>'
export const grid=(...items)=>'<div class="grid">'+items.join('')+'</div>'
export const icon=i=>`<i class="ico" style="--x:${i%3*50}%;--y:${Math.floor(i/3)*50}%"></i>`
export const pouchIcon=()=>'<svg class="pouchIco" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#e7b462" stroke="#ffe5a3" stroke-width="1.3" d="M8 6c0-2 8-2 8 0l-1.5 2.4c3 1.4 4.5 4.4 4.5 8.1 0 3.2-2.7 5-7 5s-7-1.8-7-5c0-3.7 1.5-6.7 4.5-8.1L8 6z"/><path fill="none" stroke="#6f3e1d" stroke-width="1.5" d="M8.5 8.4h7"/><text x="12" y="16.8" text-anchor="middle" font-size="7.5" font-weight="bold" fill="#4f2912">錢</text></svg>'
export const token=i=>`<i class="ico token" style="--x:${[69,80,93.5][i]}%;--y:85%"></i>`
export const counter=(i,n,label)=>`<span class="stat">${token(i)} ${n} ${label}</span>`
export const plant=i=>i===0?icon(1):`<svg width="42" height="42" viewBox="0 0 48 48" aria-hidden="true"><rect x="1" y="1" rx="6" width="46" height="46" fill="#1d1520"/>${[
 '', '<path fill="#d59b4d" stroke="#f7d492" stroke-width="2" d="M9 32Q5 23 16 24L14 11Q20 5 24 12L25 19Q36 9 39 20L32 27Q43 29 36 36L25 32Q16 43 9 32"/><path d="M15 23l8 -3m-1 12 3 -8m5 -7 5 7" fill="none" stroke="#986134"/>',
 '<path d="M21 17L16 39Q24 44 32 38L27 18" fill="#ffdead"/><ellipse cx="24" cy="22" rx="19" ry="7" fill="#e9b984"/><path d="M5 21Q10 2 25 6Q39 7 43 21Q23 27 5 21" fill="#a35434"/><path d="M18 11l14 7m-3 -8 -9 9" stroke="#ffda97" stroke-width="2"/>',
 '<path d="M24 41Q-3 25 8 14Q15 11 17 19Q13 3 24 4Q34 5 31 19Q42 5 43 24Q39 34 24 41" fill="#79b571"/><path d="M24 41V12M10 19L24 35L39 21" stroke="#ebdf94" stroke-width="2" fill="none"/>'
 ][i]}</svg>`
export const langChoice=()=>`<select id="language" aria-label="Language">${langs.map((x,i)=>`<option value="${x}" ${lang===i?'selected':''}>${['Tiếng Việt','Indonesia','English','简体中文'][i]}</option>`).join('')}</select>`
export const fallback=()=>''
