import {T,group,grid,lathe,ball,mesh,box,line,batch,PI,TAU,lit,C,V,cos,sin,clamp,smooth,mix} from './form.js'
import {ink,bronze,amber,paper,rice,vermillion,gold,red,jade} from './inn.js'
// Four-footed guests use a hierarchy independent of the human skeleton.
// Forward is local +Z. Shoulder and croup have opposing phases.
export function companion(parent,species){
 const dog=species==='dog',fox=species==='fox',bunny=species==='rabbit'
 const size=bunny?.64:fox?.93:1.17
 const root=group(parent),base=group(root),spine=group(base),hip=group(spine,0,0,-.174),chest=group(spine,0,0,.154)
 const neck=group(chest,0,.061,.064),head=group(neck,0,.06,.074),snout=group(head,0,-.014,.084),jaw=group(snout,0,-.024,.035)
 const tail=group(hip,0,.031,-.075),ears=[],feet=[],eyes=[]
 const main=dog?0x292632:fox?0xf6e7d8:0xa69b98,low=dog?0x141421:fox?0xc39578:0x716675
 const fur=lit(main,{shininess:6}),soft=lit(0xf9e5d3),shade=lit(low),nose=lit(bunny?0xd2817b:0x191322),inside=lit(fox?0xc17e76:dog?0x583c41:0xc9878b)
 const coat=lit(0xffffff,{vertexColors:true,shininess:9})
 const length=bunny?.37:.563
 base.scale.setScalar(size)
 const body=mesh(spine,grid(40,30,(u,v)=>{
  const a=u*TAU,r=Math.pow(Math.max(0,sin(PI*v)),.69),k=bunny?1.27:1
  let x=sin(a)*.113*r*(.97+.1*cos(v*TAU))*k
  let y=cos(a)*r*.134*k+.025*cos(TAU*v)
  return [x,y,length*(v-.5),C(main).lerp(C(low),clamp(.39-.44*cos(a))).lerp(C(0xe5d5ca),smooth((v-.73)*5)*smooth(-2*cos(a)))]
 },true),coat)
 if(bunny){chest.position.z=.078;hip.position.z=-.091}
 const long=dog?.107:fox?.124:.041
 ball(head,fur,0,.013,0,.101,.114,bunny?.092:.11)
 ball(head,soft,0,-.046,.049,.083,.054,.066)
 ball(snout,soft,0,-.009,long*.46,.061,.045,long*.69)
 ball(snout,fur,0,.011,long*.45,.052,.033,long*.61)
 ball(snout,nose,0,.011,long*1.09,.026,.017,.019)
 ball(jaw,shade,0,-.01,long*.18,.042,.019,long*.59)
 const white=ball(chest,soft,0,-.023,.047,.075,bunny?.084:.113,.076)
 if(dog){
  lathe(neck,red,[[-.091,.133,.137],[-.054,.129,.126],[-.027,.101,.109]],36,9).rotation.x=.35
  ball(neck,red,.088,-.047,.071,.041,.042,.043)
  for(let i of [-1,1])ball(neck,vermillion,.118+i*.023,-.113,.077,.024,.069,.017).rotation.z=i*.41
 }
 for(let s of [-1,1]){
  let x=fox?.05:.059
  ball(head,nose,x*s,.021,.084,.015,.019,.014)
  ball(head,gold,x*s,.016,.096,.009,.01,.004)
  ball(head,ink,x*s,.018,.097,.006,.009,.005)
  ball(head,rice,x*s-.003,.025,.101,.0037)
  let lid=ball(head,fur,x*s,.033,.099,.019,.008,.008);lid.userData.live=true;eyes.push(lid)
  if(dog)ball(head,soft,x*s,.052,.076,.019,.006,.007).rotation.z=s*.32
  const a=group(head,s*.063,.082,-.029)
  const len=bunny?.274:fox?.136:.155
  lathe(a,dog?shade:fur,[[0,.036,.032],[len*.31,.048,.029],[len*.74,bunny?.035:dog?.041:.021,.022],[len,.002,.003]],22,12)
  if(!dog)lathe(a,inside,[[.009,.021,.018,.022],[len*.53,bunny?.026:.018,.016,.018],[len*.84,.001,.001,.011]],22,9)
  if(fox&&s===1)line(a,shade,[[-.017,.063,.031],[.014,.079,.025]],.0043)
  ears.push(a);batch(a)
  for(let front of [-1,1]){
   let upper=group(front===1?chest:hip,s*.079,-.029,front*.003)
   let calf=group(upper,0,-.123,0),foot=group(calf,0,-.116,.005)
   ball(upper,fur,0,-.039,0,.046,.105,front>0?.056:.076)
   ball(calf,fur,0,-.051,0,.029,.082,.031)
   ball(foot,fox?shade:fur,0,-.007,.016,.034,.03,bunny&&front<0?.091:.054)
   for(let i of [-1,0,1])ball(foot,fox?shade:soft,i*.016,-.011,.049,.011,.017,.014)
   feet.push({upper,calf,foot,s,front});batch(foot);batch(calf);batch(upper)
  }
 }
 if(bunny)ball(tail,soft,0,.028,0,.057,.054,.058)
 else{
  lathe(tail,fox?soft:shade,[[0,.017],[.113,fox?.059:.024],[.258,fox?.071:.029],[.397,.004]],24,18,([x,y,z])=>[x,y,z+.039*sin(y*9)]).rotation.x=-1.58
 }
 for(const g of [snout,head,neck,chest,hip,spine,tail,jaw])batch(g)
 function pose(t,mode='idle'){
  const prone=mode==='sleep'||mode==='rest',sniff=mode==='sniff'||mode==='push',walk=mode==='walk',up=mode==='alert'
  let pulse=sin(t*(prone?2.2:3.1)),stride=t*8.2
  spine.position.y=(prone?.134:bunny?.202:.301)+.005*pulse+(walk?.014*sin(stride*2):0)
  spine.rotation.x=sniff?.316:prone?.048:bunny?-.17:-.043
  chest.rotation.x=.028*pulse
  neck.rotation.x=prone?.97:sniff?.83+.057*sin(t*7):up?-.192:.026
  head.rotation.y=prone?.33:.23*sin(t*1.47)
  head.rotation.z=up?.167:.041*sin(t)
  jaw.rotation.x=.091+(up?.26:.023)*(1+sin(t*4))
  ears.forEach((a,i)=>{
   a.rotation.z=(i?-1:1)*(dog?(up?1.53:2.58):bunny&&!i?.86:.245)
   a.rotation.x=(dog?-.34:bunny?-.28:.07)+Math.pow(Math.max(0,sin(t*3+i)),10)*.31
   eyes[i].visible=prone||Math.pow(Math.max(0,sin(t*1.2)),65)>.47
   eyes[i].scale.y=.026;eyes[i].position.y=.019
  })
  tail.rotation.y=prone?1.5:(dog?.77:.35)*sin(t*3.21)
  tail.rotation.x=prone?-.21:dog?.319:-.29
  for(let {upper,calf,foot,s,front} of feet){
   let a=stride+(s*front>0?PI:0)
   upper.rotation.x=prone?front*.33:bunny?-.769:walk?.56*sin(a):front*.17
   calf.rotation.x=prone?-1.5:bunny?1.57:walk?.41*Math.max(0,cos(a)):-front*.27
   if(sniff&&front===1)upper.rotation.x-=bunny?.477:.309
   foot.rotation.x=-upper.rotation.x-calf.rotation.x-spine.rotation.x
  }
 }
 return {root,pose}
}
export function bird(p){
 let root=group(p),body=group(root,0,.15,0),wings=[],coat=lit(0x8c623e)
 ball(body,coat,0,0,0,.106,.104,.169)
 ball(body,tea(),0,-.024,.052,.082,.079,.13)
 ball(body,coat,0,.093,.117,.094,.09,.089)
 ball(body,gold,0,.082,.211,.039,.023,.057)
 for(let s of [-1,1]){
  ball(body,ink,s*.047,.113,.192,.014)
  ball(body,paper,s*.051,.119,.201,.005)
  line(body,rice,[[s*.036,.13,.189],[s*.056,.127,.187],[s*.081,.114,.126]],.005)
  line(body,bronze,[[s*.038,-.066,0],[s*.041,-.144,.019],[s*.043,-.144,.047]],.007)
  const wing=group(body,s*.067,.014,0)
  for(let i=0;i<7;i++)ball(wing,i>4?ink:coat,s*(.09+i*.007),0,.073-.033*i,.143,.015,.032).rotation.y=s*(.16+i*.087)
  wings.push(wing);batch(wing)
 }
 for(let i=-2;i<=2;i++)ball(body,ink,.022*i,.063,-.188,.017,.014,.117).rotation.x=.25
 batch(body)
 function tea(){return lit(0xd5a467)}
 return {root,pose(t,fly){wings.forEach((w,i)=>{w.rotation.z=(i?1:-1)*(fly?sin(17*t)*1.03:-1.06);w.rotation.y=(i?1:-1)*(fly?.05:1.06)});body.rotation.x=fly?.12:.043*sin(t*3)}}
}
