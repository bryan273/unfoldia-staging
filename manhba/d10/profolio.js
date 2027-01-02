import {flavors} from './projourney.js'
const names=['喜','痛','憾','烈','別']
const dyes=['#da9952','#5c4450','#9eb456','#df5849','#93c7d4']
const stamp=s=>'<span class="seal">'+s+'</span>'
const plate=(content,type='')=>'<div class="folio '+type+'">'+content+'</div>'
function sample(i){
 const color=dyes[i]
 return '<svg viewBox="0 0 100 94" aria-hidden="true"><ellipse cx="49" cy="74" rx="34" ry="7" fill="#230d0b55"/><path d="M10 31Q15 65 39 70V74H61V70Q85 65 90 31" fill="url(#ivory)" stroke="#b59162"/><path d="M18 48Q50 68 82 48M23 56Q50 72 77 56" fill="none" stroke="#458790" stroke-width="1.8"/><ellipse cx="50" cy="30" rx="40" ry="18" fill="#d0b596" stroke="#ffeed8" stroke-width="3"/><ellipse cx="50" cy="33" rx="35" ry="14" fill="'+color+'"/><path d="M20 33Q26 23 48 23" fill="none" stroke="#fff9d899" stroke-width="2.5"/><path d="M60 38q0-10 14-11Q71 39 60 38" fill="#fbdfa0"/></svg>'
}
function herb(){
 const leaf='<path d="M0 0Q-23-60-90-43Q-78-11 0 0" fill="#548177" stroke="#31555a" stroke-width="2"/><path d="M0 0Q-42-29-84-41" stroke="#d1cc9a" stroke-width="2"/>'
 return '<svg viewBox="0 0 220 200" class="botany"><g transform="translate(112 190)"><path d="M0 0Q12-70-5-124" fill="none" stroke="#556341" stroke-width="4"/><g transform="translate(3 -35)">'+leaf+'</g><g transform="translate(5 -56) scale(-1 1)">'+leaf+'</g><g transform="translate(1 -82) scale(.78)">'+leaf+'</g></g><g transform="translate(108 61)">'+Array.from({length:12},(_,i)=>'<ellipse cy="-24" rx="10" ry="23" fill="#fffbe5ec" stroke="#a68c56" transform="rotate('+i*30+')"/>').join('')+'<circle r="15" fill="#cf8136"/></g></svg>'
}
const title={
 file:'Vật chứng|Evidence|Bukti|物证',source:'Lời chứng|Testimony|Kesaksian|证言',theory:'Giả thuyết|Hypothesis|Dugaan|假说',
 knot:'Hai nút thắt|Two knots|Dua simpul|双结',nod:'Một cái gật đầu|A nod|Sebuah anggukan|点头',
 answer:'Lời chưa nói|Unspoken reply|Jawaban tertahan|未说的话',
 herb:'Ngân Diệp Hoa|Silverleaf|Bunga Daun Perak|银叶花',
 aroma:'Hương mát|Cool scent|Aroma sejuk|清香',sealed:'Đã ghi|Filed|Tercatat|已录'
}
export function folio(s,l){
 const k=s.key
 if(k==='taste'||k==='parting'){
  const recent=s.reply?s.history.at(-1)[2]:-1
  return plate('<svg width="0" height="0" aria-hidden="true"><defs><linearGradient id="ivory"><stop stop-color="#e7dcc0"/><stop offset=".64" stop-color="#fff9e3"/><stop offset="1" stop-color="#a49992"/></linearGradient></defs></svg>'+flavors.map(([text],i)=>'<div class="cup '+(recent===i?'chosen':'')+'">'+stamp(names[i])+sample(i)+'<span>'+(s.tastes&(1<<i)?'✓ ':'')+l(text)+'</span></div>').join(''),'flavours')
 }
 if(k==='catalog')return plate(herb()+'<div>'+stamp('草')+'<h3>'+(s.known?l(title.herb):'⁂　·　⁂')+'</h3>'+l(title.aroma)+'</div>','botanical')
 if(['source','file'].includes(k))return plate(['source','file','theory'].map((key,i)=>'<section>'+stamp(['言','物','疑'][i])+'<b>'+l(title[key])+'</b><div>'+l(title[['nod','knot','answer'][i]])+'</div><small>'+(s[key]&&i!==2?'✓ '+l(title.sealed):'◇')+'</small></section>').join(''),'caseNotes')
 return ''
}
