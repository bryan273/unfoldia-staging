// Procedural variants from the project's skinned meshes. Dimensions in metres.
// IDs stay constant between the queue, table, appointment and history.
import {T,V,C,group,mesh,line,lit,ball,lathe,batch,grid,clamp,smooth,cos,sin,PI,TAU} from './form.js'
import {plumCostume} from './crimson.js'
import {regulars} from './day.js'
// base, height, shoulder, jaw, profile delta, hair, tailoring, trim, headpiece, warmth, facial hair
export const looks={
 weaver:['E',1.577,1.052,1.158,-.006,0xb6ac9f,0x396464,0xc4a664,'sagebun',.29,0],
 emissary:['C',1.784,.987,1.046,-.006,0x373244,0x383144,0xdec49b,'guard',.31,.034],
 frost:['A',1.679,.986,1.054,.003,0x171521,0x658466,0xcca15b,'sagebun',.1,0],
 coc:['C',1.659,1.227,1.125,.002,0x85807d,0x694139,0xb3896e,'potter',.27,.073],
 shop:['E',1.67,.99,.98,.003,0x3a2a2c,0x2f6356,0xe3c283,'herbalist',.16,0],
 smith:['A',1.71,1.06,1.04,-.002,0x241d29,0x4f3a5c,0xf0be6f,'artisan',.24,0],
 vendor0:['A',1.63,1.02,1.01,.002,0x422a2e,0x8e3d54,0xf0c988,'plum',.18,0],
 vendor1:['E',1.665,1.04,1.03,-.003,0x2d2436,0x5e4278,0xd8c39b,'traveller',.21,0],
 vendor2:['C',1.70,1.08,1.05,.003,0x3b312d,0x38585a,0xd8b174,'boat',.29,.038],
 vendor3:['D',1.735,1.03,1.02,-.004,0x594d4a,0x793d3d,0xe8c47e,'sage',.22,.052],
 return0:['C',1.69,1.01,1.00,.002,0x352c36,0x475a74,0xc9d2de,'boat',.14,.018],
 return1:['E',1.62,.98,.99,-.003,0x4a3b42,0x7b4c63,0xead4be,'sagebun',.12,0],
 return2:['A',1.66,1.00,.98,.001,0x26202c,0x4a6966,0xd7c89e,'indigo',.15,0],
 case26:['E',1.705,1.01,1.119,-.005,0x5e4844,0x527283,0xe0d1b6,'wood',.22,0],
 case27:['C',1.695,.97,.998,.005,0x302123,0x656573,0xbb8964,'tail',.1,0],
 case28:['A',1.591,1.048,1.039,.001,0x362725,0x956234,0xe8b782,'leaf',.265,0],
 case29:['C',1.631,1.111,1.181,-.002,0x523a36,0x7f3129,0xe4b78a,'guard',.26,.026],
 case30:['C',1.723,1.123,1.061,-.008,0x7a6b60,0x494657,0xd0b4a2,'boat',.196,.042],
 tin:['C',1.688,.963,.949,.004,0x25191c,0xb8542f,0xe1bb68,'tail',.03,0],

 case21:['C',1.691,1.055,.958,.002,0x42383b,0x645958,0x977559,'potter',.142,.022],
 case23:['E',1.611,1.123,1.062,.007,0x56424a,0x792e55,0xcfa88d,'plum',.3,0],
 man23:['A',1.659,1.045,.995,-.003,0x4f4749,0x3d6075,0xcab29a,'sagebun',.25,0],
 case24:['C',1.756,.936,1.006,-.007,0x675651,0x204a46,0x9fb597,'sage',.27,.063],
 case25:['C',1.727,1.155,1.17,-.008,0x2b2825,0x68604a,0xbc9b67,'boat',.39,.013],

 case17:['C',1.799,1.237,1.275,.007,0x655955,0x513932,0xb99059,'tail',.46,.068],
 case19:['C',1.627,1.023,.956,.006,0xadaa9e,0x375251,0xdda44b,'sage',.22,.099],
 r8:['A',1.661,1.118,.973,.009,0x412636,0x825239,0x7fd4b6,'leaf',.32,0],

 case11:['E',1.544,1.11,1.145,-.007,0xd2c7b2,0x445868,0xa3a6a0,'sagebun',.3,0],
 case12:['E',1.68,1.12,1.092,.007,0x46332e,0x9a694b,0xe8cda1,'plum',.21,0],
 case13:['C',1.681,1.061,1.022,.003,0x8d8072,0x334465,0x8a7d62,'sage',.31,.034],
 case14:['C',1.76,1.131,1.078,-.005,0x241b26,0x813725,0xc98353,'potter',.31,.023],
 case15:['E',1.52,.954,.996,.006,0xada5a0,0x625372,0xc19865,'wood',.175,0],

 case6:['E',1.647,1.075,1.06,-.002,0x6b5850,0x742a42,0xc68864,'plum',.14,0],
 case7:['A',1.71,1.02,1.12,.004,0x31262c,0xae4325,0xe6ae75,'wood',.29,0],
 case8:['D',1.675,.958,.96,-.003,0x291b28,0xaf2031,0xf0bf83,'wedding',.09,0],
 case9:['E',1.675,1.21,1.22,-.004,0x635455,0x875236,0xf0ca81,'sagebun',.27,0],
 case10:['A',1.605,1.055,1.087,.003,0xb4a69b,0x938a80,0x8e2b35,'leaf',.06,0],

 case2:['C',1.687,1.23,1.22,.006,0x5a443c,0x6d4127,0xe59d64,'potter',.56,.033],
 case3:['E',1.659,.98,.946,.006,0x3a3840,0x416078,0xa8c8be,'wood',.15,0],
 case4:['A',1.68,.968,1.02,-.003,0x35252a,0x794331,0xb83335,'leaf',.33,0],
 case5:['C',1.77,.994,.95,-.002,0x272632,0x47465c,0xa79da5,'tail',.253,0],
 r0:['C',1.77,1.07,1.13,.006,0x342626,0x344960,0xc09b6e,'boat',.37,.019],
 r1:['E',1.61,1.16,1.12,-.005,0x573730,0x983e53,0xf4b198,'plum',.1,0],
 r2:['C',1.71,1.16,1.02,-.002,0x2a2024,0x89452f,0xf2d5a0,'potter',.56,0],
 r3:['E',1.68,.97,.94,.007,0x332122,0x2e694e,0xe0c48e,'leaf',.21,0],
 r4:['C',1.83,1.13,1.05,.002,0x2a1b1b,0x642e30,0xc89a63,'guard',.28,.062],
 r5:['A',1.72,1.03,1.09,-.003,0x251d2c,0x254365,0x9ac5db,'indigo',.2,0],
 r6:['E',1.69,1.02,.94,-.004,0x58383a,0x793c4b,0xd8a76a,'traveller',.28,0],
 r7:['E',1.65,.97,.94,.006,0x362725,0x435957,0xe2c783,'books',0,0],
 van:['E',1.635,1.055,1.03,.001,0x645353,0x675575,0x925b39,'wood',.22,0],
 ha:['E',1.56,1.17,1.07,-.006,0xc7bfc0,0x658f9d,0xe4e7db,'sagebun',.12,0],
 general:['C',1.814,1.22,1.21,.003,0x837573,0x31394a,0xaf9b70,'guard',.34,.079],
 teacher:['C',1.7,1.05,1.1,.002,0x9a9187,0x665346,0xc8b899,'sage',.25,.119],
 herbal:['A',1.69,.98,.97,.002,0x473130,0x386957,0xb9dfac,'leaf',.1,0],
 scholar:['C',1.82,.97,.98,.003,0x28202d,0x304164,0xd6d6ce,'books',.05,0],
 pier:['C',1.79,1.14,1.20,.006,0x29232b,0x464e50,0xc96a50,'tail',.31,0]
}
// Private Craft models retain their own face, hair, outfit and rest shape.
export const originals={
 red:['A',1.75,0xd89e91,0xefb7a5],
 r8:['DuocVien2',1.661,0xd29b87,0xe0ab9a],
 r4:['R4',1.83,0xab7157,0xc58968],
 r6:['R6',1.69,0xba856f,0xd29b86],
 case30:['Case30',1.723,0xb58067,0xcc927a],
 r5:['R5',1.72,0xcf9884,0xe1ac95],
 case27:['Case27',1.695,0xc48a76,0xdc9f8a],
 case28:['Case28',1.591,0xc78b74,0xdd9d85],
 case29:['Case29',1.631,0xb77d65,0xcf967a],
 case26:['Case26',1.705,0xc89076,0xdaa08a],
 case21:['Case21',1.691,0xb17c65,0xd39879],
 case23:['Case23',1.611,0xc3846f,0xdd9986],
 case19:['Case19',1.627,0xb5816a,0xcd9887],
 case7:['Case7',1.71,0xc38a74,0xdc9e83],
 case24:['Case24',1.756,0xbd836d,0xd59985],
 case25:['Case25',1.727,0xb57863,0xc98875],
 case17:['Case17',1.799,0xa96950,0xc38569],
 case15:['Case15',1.52,0xc59076,0xdd9f8b],
 case12:['Case12',1.68,0xc98e77,0xdca18e],
 case13:['Case13',1.681,0xbf7e68,0xd8937e],
 case14:['Case14',1.76,0xae7057,0xc5876b],
 case10:['Case10',1.605,0xc68f7e,0xdea490],
 case11:['Case11',1.544,0xc38b74,0xd99c87],
 case6:['Case6',1.647,0xc88f7c,0xdfa391],
 case8:['Case8',1.675,0xd79e91,0xebac9a],
 case9:['Case9',1.675,0xb47764,0xca8973],
 ha:['HoHa',1.564,0xcf937b,0xe4a092],
 case2:['Case2',1.714,0xb07456,0xc08165],
 case3:['Case3',1.648,0xc78b72,0xdc9785],
 case4:['Case4',1.683,0xcd937a,0xdfa791],
 case5:['Case5',1.736,0xac6e55,0xc9826e],
 herbal:['JadeBloom',1.69,0xd69f8f,0xeeb09f],
 scholar:['InkCloud',1.829,0xd09a88,0xe7ac9c],
 pier:['RiverMist',1.796,0xb98068,0xd79983],
 r2:['HaKhang',1.738,0xae7058,0xcb8877],
 r3:['YenChi',1.679,0xd59984,0xda9b90],
 van:['TaVan',1.635,0xcf907d,0xe1a294],
 general:['KhuongNghi',1.814,0xad725b,0xc68970],
 r1:['ToDao',1.612,0xc9886e,0xe5a38e],r0:['ThoiHanh',1.764,0xa66850,0xb47761]}
export const roleModel=id=>originals[id]||looks[id]
export const initialModels=(ids=['herbal','scholar','pier'])=>['B','D','C','A','E',...ids.filter(id=>originals[id]).map(id=>originals[id][0])]
export function sculpt(m,id){
 if(originals[id]&&m.kind===originals[id][0]){
  if(id==='red')plumCostume(m)
  m.role=id;m.root.name=/^r[0-8]$/.test(id)?regulars[+id.slice(1)][0]:id
  return
 }
 const spec=looks[id]
 if(!spec)throw Error('Unknown guest look: '+id)
 const [base,height,shoulder,jaw,profile,hairColor,dye,edge,style,warm,beard]=spec
 if(base==='B')throw Error('No remodelling the original protagonist')
 const k=height/1.75,material=m.sk.material,d=material.userData.garment
 d.tint.value.set(dye);d.strength.value=.96;d.hairColor.value.set(hairColor)
 d.sunburn.value=warm;d.height.value=k
 m.role=id;m.root.name=/^r[0-8]$/.test(id)?regulars[+id.slice(1)][0]:id
 // Move the rest positions, while retaining the original UVs and joint weights.
 const geo=m.sk.geometry,rest=geo.attributes.origin,position=geo.attributes.position
 const restPoint=(x,y,z)=>m.sk.applyBoneTransform(0,V(x,y,z)).applyMatrix4(m.sk.matrixWorld)
 const zero=restPoint(0,0,0)
 const basis=new T.Matrix4().makeBasis(restPoint(1,0,0).sub(zero),restPoint(0,1,0).sub(zero),restPoint(0,0,1).sub(zero))
 const inv=new T.Matrix3().setFromMatrix4(basis).invert()
 const pt=V()
 for(let i=0;i<rest.count;i++){
  const x=rest.getX(i)/k,y=rest.getY(i)/k,z=rest.getZ(i)/k,h=y-m.p.head.y/k
  const near=smooth((h+.09)/.075)*(1-smooth((h-.03)/.09))*smooth((z+.015)/.09)
  const trunk=smooth((y-.1)/.8)*(1-smooth((y-1.335)/.125))*(1-smooth((Math.abs(x)-.16)/.28))
  const dl=Math.exp(-((x/.026)**2+((h-.023)/.032)**2))
  pt.set(x*((jaw-1)*near+(shoulder-1)*trunk),-.038*(jaw-1)*near,profile*near*(.26+dl)+z*(shoulder-1)*trunk)
  if(base==='C'&&style!=='books'){
   // Shape a tied knot at the nape instead of the long tail of the clerk.
   let fall=smooth((-z-.073)/.052)*smooth((y-.92)/.22)*(1-smooth((y-1.33)/.12))*(1-smooth((Math.abs(x)-.062)/.05))
   pt.y+=.057*fall
  }
  pt.multiplyScalar(k).applyMatrix3(inv)
  position.setXYZ(i,position.getX(i)+pt.x,position.getY(i)+pt.y,position.getZ(i)+pt.z)
 }
 position.needsUpdate=true;geo.computeBoundingSphere()
 const hat=group(m.head);hat.scale.setScalar(1000*k)
 const cloth=lit(dye),trim=lit(edge),hair=lit(hairColor,{shininess:7}),gold=lit(0xd49b58),shadow=lit(C(dye).multiplyScalar(.43))
 const weave=lit(0xffffff,{vertexColors:true,shininess:7})
 function fabric(parent,arr,color,count=24,depth=.002){
  lathe(parent,weave,arr,112,18,([x,y,z],a,v)=>{
   const f=sin(count*a+v*2),g=sin(count*a*.5-v*3),l=.79+.1*f+.057*g+.054*sin(v*34)
   return [x+depth*sin(a)*f,y+.003*g,z+depth*cos(a)*f,C(color).multiplyScalar(l)]
  })
 }
 const band=(y,rx,rz,m,h=.008)=>lathe(hat,m,[[y,rx,rz],[y+h,rx,rz]],56,2)
 function flower(x,y,z,size){
  for(let i=0;i<6;i++){
   let a=i*TAU/6
   ball(hat,trim,x+sin(a)*size,y+cos(a)*size,z,size*.74,size*.96,size*.42).rotation.z=-a
  }
  ball(hat,gold,x,y,z+.007,size*.57)
 }
 if(beard){
  for(let j=-16;j<=16;j++){
   let f=j/16,a=Math.abs(f),u=.05*f,len=beard*(1-.76*a*a)*(.93+.07*cos(4*j))
   let z=.08-.043*a*a+.005*jaw
   line(hat,hair,[[u,-.027+.031*a*a,z-.024],[u*.93,-.04+.024*a*a,z-.004],[u*.73,-.048-len+.026*a*a,z-.004-len*.23]],.0038,6,6)
  }
  for(let side of [-1,1])for(let j=0;j<4;j++)
   line(hat,hair,[[.001*side,.003+j*.001,.112],[side*.018,.001+j*.001,.105],[side*.039,-.012-j*.001,.086]],.0022,8)
 }
 if(['boat','potter','tail','guard','sage'].includes(style)){
  const boat=style==='boat',y=boat?.108:.103
  if(style==='potter'){
   ball(hat,hair,0,.196,-.056,.079,.062,.084)
   lathe(hat,cloth,[[.125,.092,.133,-.016],[.135,.094,.135,-.016],[.151,.091,.129,-.017]],52,4)
  }else if(style!=='tail'){
   fabric(hat,[[y,.109,.138],[y+.025,.11,.144],[y+.052,.092,.12],[.199,.087,.113,-.029],[.241,.049,.081,-.037],[.25,.001,.001,-.042]],style==='sage'?0x676159:dye)
   band(y+.006,.114,.146,trim,.004)
   if(style==='guard'){
    band(y+.029,.11,.143,gold)
    ball(hat,gold,0,y+.024,.143,.019,.024,.006)
   }
   if(boat||style==='potter'){
    ball(hat,cloth,.092,.14,-.094,.039,.03,.031)
    for(let s of [-1,1])line(hat,cloth,[[.092,.14,-.094],[.127+.024*s,.057,-.139],[.112+.02*s,-.124,-.166]],.013)
   }
  }else{
   for(let i=-7;i<=7;i++){
    const x=i*.005
    line(hat,hair,[[x,.18,-.054],[x,.214,-.146],[x+.018,.124,-.202],[x-.03,-.025,-.214],[x*.61,-.177,-.228]],.016,22)
   }
   ball(hat,hair,0,.202,-.052,.079,.061,.081);lathe(hat,trim,[[.184,.08,.086,-.054],[.201,.082,.088,-.054]],42,3)
  }
 }
 if(style==='traveller'){
  fabric(hat,[[.101,.246,.244,-.034],[.12,.225,.223,-.033],[.236,.086,.104,-.061],[.277,.042,.05,-.072],[.289,.001,.001,-.07]],0xc88951,44)
  for(let i=0;i<4;i++)lathe(hat,i?trim:shadow,[[.096+.009*i,.25-i*.01,.249-i*.01,-.034],[.1+.009*i,.249-i*.01,.248-i*.01,-.034]],50,2)
 }
 if(style==='indigo'||style==='plum'){
  if(style==='indigo')fabric(hat,[[.083,.136,.133],[.167,.151,.154,-.012],[.214,.118,.156,-.033],[.265,.087,.094,-.076],[.274,.004,.005,-.07]],dye)
  else ball(hat,hair,0,.069,-.153,.102,.08,.089)
  for(let i=0;i<3;i++)flower(-.091-i*.013,.134+.018*i,.077-.007*i,.014-i*.002)
  line(hat,gold,[[-.086,.093,.047],[-.097,.017,.031],[-.097,-.013,.031]],.0014);for(let i=0;i<4;i++)ball(hat,trim,-.097,.016-.01*i,.031,.005)
 }
 if(style==='leaf'||style==='books'){
  let side=style==='leaf'?1:-1
  if(id==='r7')hat.position.set(31,-44,-5)
  line(hat,trim,[[side*.159,.215,-.077],[side*.071,.182,-.072],[-side*.087,.135,-.059]],.004)
  for(let i=0;i<3;i++)ball(hat,trim,side*(.106+i*.012),.207+i*.012,-.053,.012,.03,.008).rotation.z=side*(.7-i*.73)
  line(hat,gold,[[side*.138,.211,-.063],[side*.138,.151,-.054],[side*.139,.111,-.041]],.0013)
  ball(hat,trim,side*.139,.106,-.041,.007,.016,.007)
  if(style==='leaf'){
   const braid=group(hat)
   braid.position.set(.116,.068,-.068)
   for(let i=-3;i<=3;i++)line(braid,hair,[[.005*i,0,0],[.016+i*.006,-.131,.108],[.022+i*.005,-.22,.207],[.036+i*.002,-.332,.252]],.009)
   batch(braid)
   for(let i=0;i<12;i++)ball(hat,hair,.129+.009*sin(i*2),.049-i*.028,-.069+.024*i,.03-.0009*i,.04,.032)
   ball(hat,trim,.144,-.256,.194,.02)
  }
 }
 if(style==='wood'||style==='sagebun'||style==='herbalist'){
  ball(hat,hair,0,.128,-.146,.082,.083,.086)
  line(hat,trim,[[.144,.202,-.095],[.04,.16,-.117],[-.131,.094,-.133]],.0058)
  ball(hat,trim,.142,.202,-.095,.012,.016,.011)
  if(style==='herbalist'){
   const leafMat=lit(0x4d9a8d,{shininess:28})
   line(hat,gold,[[-.126,.179,-.105],[-.02,.152,-.123],[.106,.116,-.136]],.004)
   for(let i=0;i<3;i++)ball(hat,leafMat,-.124-.011*i,.183+.012*i,-.104,.014,.024,.007).rotation.z=.5-i*.45
  }
 }
 if(style==='artisan'){
  ball(hat,hair,0,.198,-.054,.074,.059,.076)
  lathe(hat,gold,[[.178,.076,.081,-.054],[.198,.078,.083,-.054]],42,3)
  line(hat,trim,[[-.132,.205,-.052],[0,.198,-.054],[.132,.205,-.052]],.005)
  ball(hat,lit(0x4d9a8d,{shininess:40}),.132,.205,-.052,.015,.015,.011)
 }
 if(style==='wedding'){
  fabric(hat,[[.139,.165,.167],[.21,.132,.112],[.27,.092,.081],[.282,.002,.001]],0xb83228,32,.0015)
  for(let i=-6;i<=6;i++){
   const a=i*.25,x=.166*sin(a),z=.171*cos(a)
   line(hat,gold,[[x,.14,z],[x*.91,.187,z*.88],[x*.71,.231+.011*cos(i),z*.65]],.004)
   ball(hat,gold,x*.71,.231+.011*cos(i),z*.65,.012)
   if(Math.abs(i)===4)mesh(hat,new T.TorusGeometry(.011,.002,5,15),gold,x,.129,z)
   else for(let j=0;j<5+Math.abs(i);j++)ball(hat,trim,x,.139-j*.009,z,.0045)
  }
 }
 batch(hat)
 // Accessories follow the pelvis, so cloth and knots are carried into the seat.
 const belt=group(m.root)
 belt.scale.set(k*(1+(shoulder-1)*.55),k,k*(1+(shoulder-1)*.45))
 if(['potter','leaf','plum','boat','herbalist','artisan','guard','tail'].includes(style)||id==='frost'){
  belt.position.y=.105;fabric(belt,[[-.046,.182,.153],[0,.178,.149],[.021,.175,.147]],style==='potter'?0xbe8e57:dye,24)
  if(style==='boat'||style==='guard')for(let i=0;i<4;i++)lathe(belt,style==='guard'?gold:trim,[[-.041+i*.012,.184,.158],[-.034+i*.012,.184,.158]],36,2)
  if(style==='herbalist'){
   ball(belt,lit(0xb57b3d),-.168,-.052,.114,.041,.049,.041)
   ball(belt,lit(0xb57b3d),-.168,-.108,.114,.052,.059,.052)
   line(belt,lit(0x9e192c),[[-.142,.015,.098],[-.168,-.018,.122],[-.181,.005,.084]],.005)
  }else if(style==='artisan'||style==='guard'||id==='frost'){
   const charm=style==='guard'?gold:lit(0x4d9a8d,{shininess:40})
   mesh(belt,new T.BoxGeometry(.024,.092,.058),charm,-.169,-.066,.116)
   line(belt,gold,[[-.142,.016,.098],[-.169,-.018,.122],[-.181,.006,.084]],.005)
  }else{
   ball(belt,shadow,-.167,-.078,.117,.054,.087,.06)
   ball(belt,trim,-.167,-.026,.117,.058,.01,.051)
   line(belt,gold,[[-.141,.017,.098],[-.166,-.025,.127],[-.185,.007,.082]],.005)
  }
 }
 batch(belt)
 if(id==='case4')for(let j=0;j<4;j++){
  mesh(m.arms[1].wrist,new T.TorusGeometry(29+j,2.4,6,32),trim,0,6*j+5,0).rotation.x=PI*.5
 }
 m.wardrobe=()=>{
  const off=V(0,.091*k,-.021)
  if(m.hip){belt.quaternion.copy(m.hip);off.applyQuaternion(m.hip)}
  belt.position.copy(m.root.worldToLocal(m.map.pelvis.getWorldPosition(V()))).add(off)
 }
}
export function costume(target,id){
 if(typeof target==='string'&&typeof id==='function'){
  const spec=roleModel(target),[kind,height,skin,nail]=spec
  const m=id('guest-'+target,kind,height,true,skin,nail)
  if(!m.role)sculpt(m,target)
  return m
 }
 if(!target.role)sculpt(target,id)
 return target
}

