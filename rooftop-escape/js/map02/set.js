import {rooms,byRoom,grade,bolts} from './plan.js';

// Local front points south. Solid dimensions and inspection heights are in metres.
export const sizes={
  drawerbank:[1.749,.836,2.32],spindle:[1.816,1.12,1.77],pulley:[1.98,.831,1.73],
  desk:[3.06,1.16,.89],shelf:[2.38,.59,2.51],screen:[2.62,.47,1.95],wardrobe:[1.62,.94,2.44],
  altar:[3.2,1.18,1],bed:[2.48,1.54,2.3],trunk:[.936,.55,.53],stack:[1.56,.81,1.26],
  stand:[1.46,.78,.84],stool:[.51,.43,.51],kiln:[1.83,1.23,1.46],brazier:[.93,.93,.86],
  rack:[2.94,.77,2.26],spool:[1.19,1.19,1.17],jar:[.66,.66,.8],ledge:[2.56,.65,.83],
  effigy:[.62,.59,1.73],well:[2.03,2.03,1.11],basin:[1.23,1.04,.82],sedan:[1.49,4.12,2.56],
  wheel:[1.74,.72,1.88],debris:[2.49,1.43,1.38],post:[.32,.32,4.1],shrine:[1.22,.61,2.08],
  tree:[.89,.89,5.8],locker:[1.69,.57,1.25],barge:[2.3,7.92,2.4],plinth:[1.08,.89,.72],bench:[1.74,.56,.49]
};
const props=[],spots=[],hiding=[],sconces=[];
export const fixtures={props,spots,hiding,sconces};
let id;
function place(type,x,z,turn=0,use='',dress=''){
  const [width,depth,height]=sizes[type],q=Math.abs(turn)%2===1;
  const o={id:'P'+props.length,room:id,type,x,z,turn,use,dress,width,depth,height,
    w:q?depth:width,d:q?width:depth,y:grade(x,z),angle:turn*Math.PI/2,
    fx:Math.round(Math.sin(turn*Math.PI/2)),fz:Math.round(Math.cos(turn*Math.PI/2))};
  props.push(o);
  if(['wardrobe','screen','altar'].includes(type)&&!dress.includes('sealed')){
    hiding.push({...o,id:'hide'+hiding.length,prop:o.id,
      ex:o.x+o.fx*(depth*.5+.49),ez:o.z+o.fz*(depth*.5+.49)});
  }
  if(use){
    const off=depth*.5-(type==='well'?.16:.23);
    const h=({drawerbank:1.448,spindle:1.12,pulley:1.06,wheel:1.07,shrine:1.26,rack:1.13,effigy:1.45,sedan:1.58,well:.94,barge:.74,kiln:1.23})[type]??height+.043;
    spots.push({id:use,room:id,prop:o.id,x:x+o.fx*off,y:o.y+h,z:z+o.fz*off,turn});
  }
  return o;
}
function lamp(x,z,y=2.28,power=12,shade='oil'){
  sconces.push({x,z,y:grade(x,z)+y,power,room:id,shade});
}
function begin(name){id=name;}
begin('office');
place('desk',-10.34,10.74,0,'tag','bowl');
place('drawerbank',-10.43,6.64,0,'drawer');
place('ledge',-6.94,6.78,0,'ledger','abacus');
place('wardrobe',-15.31,13.04,1);
place('stand',-4.79,8.92,-1,'restore','seal');
place('stack',-5.08,14.9,2);
place('stool',-12.45,10.54);
place('jar',-8.82,6.79);place('jar',-15.32,6.82);
place('bench',-8.82,15.42,2);
lamp(-11.64,10.5,2.21,13);lamp(-6.02,7.32,2.16,9);lamp(-14.71,8.76,2.4,10);
begin('stairs');lamp(-19.2,8.03,2.31,6);
begin('loft');
place('bed',-27.17,6.19,0,'','net');place('stand',-24.28,5.74,0,'portrait','photo');
place('trunk',-26.96,11.99,2,'key','clothes');
place('screen',-27.92,9.69,1);
place('locker',-22.62,13.46,2);place('jar',-28.38,13.33);
lamp(-24.77,6.99,2.08,10);lamp(-26.07,11.68,2.43,8,'blue');
begin('baggage');
place('rack',-9.77,2.56,-1,'cloak','coats');place('stack',-15.33,4.65,1);
place('wardrobe',-15.38,-1.77,1);place('bench',-10.06,-.96,-1);
place('jar',-12.91,-3.48);
lamp(-10.89,2.44);lamp(-14.82,.14,2.5,8,'blue');
begin('workshop');
place('desk',-20.11,1.35,1,'invoice','invoice');
place('stand',-23.49,-.19,1,'eyes','doll');
place('rack',-18.85,-4.49,0,'','bamboo');
place('effigy',-25.26,1.73,1);place('effigy',-24.84,2.59,1);
place('effigy',-25.18,-2.01,1);place('spool',-18.05,3.86);
place('wardrobe',-25.31,-3.76,1);place('bench',-22.71,4.37,2);
place('jar',-16.78,-3.74);
lamp(-19.16,1.42,2.23,12);lamp(-23.31,-.42,2.19,9);lamp(-23.86,-4.16,2.86,8,'blue');
begin('drying');
place('rack',-21.61,-8.84,0,'pattern','paper');place('rack',-24.91,-10.22,1,'','strips');
place('effigy',-23.75,-12.3);place('effigy',-22.94,-12.36);place('effigy',-22.12,-12.36);
place('screen',-18.19,-11.22,0);place('trunk',-16.98,-5.66,2);place('jar',-18.18,-5.66);
lamp(-21.8,-7.35,2.51,10);lamp(-17.51,-9.36,2.72,8,'blue');
begin('dyes');
place('desk',-12.88,-11.47,0,'pigment','ink');
place('kiln',-9.98,-10.52,-1);place('shelf',-14.99,-6.23,1,'','jars');
place('jar',-13.83,-4.83);place('jar',-13.11,-4.89);
lamp(-12.27,-10.71,2.11,10,'red');lamp(-10.39,-5.04);
begin('porch');
place('stand',-8.26,-.94,1,'offering','food');place('screen',-7.44,4.29,2);
place('jar',-4.61,-2.16);lamp(-7.52,-.51);lamp(-5.34,-6.97,2.54,8);
begin('court');
place('well',1.98,-.17,-1,'rope');place('tree',3.88,4.14);
place('jar',-3.25,4.91);place('jar',-2.48,5.17);
place('plinth',-.88,-5.6,0,'stone','tablet');
lamp(2.14,.11,2.76,7,'blue');lamp(-.94,-5.33,2.53,7);
begin('kitchen');
place('kiln',11.93,-4.81,-1,'rice','food');place('shelf',7.18,-7.57,0,'','jars');
place('desk',8.41,-2.38,2,'salt','food');place('jar',12.31,-6.83);
place('wardrobe',12.32,-.42,-1);lamp(10.87,-4.64);lamp(7.55,-3.12,2.27,9);
begin('hall');
place('altar',-1.89,-15.49,0,'rubbing','tablets');
place('shrine',-8.38,-13.72,1,'wages','tablet');
place('brazier',-2,-12.7);place('screen',3.32,-10.65,2);
for(const x of [-5.21,1.58])for(const z of [-15.7,-10.77])place('post',x,z);
for(const x of [-7.72,3.73]){place('bench',x+(x>0?.14:-.029),-16.76);place('jar',x,-9.08)}
lamp(-.47,-14.94,2.66,15,'red');lamp(-3.52,-15.12,2.71,14,'red');lamp(-7.37,-13.52);lamp(2.87,-13.64,3.32,9,'blue');
begin('inner');
place('stand',8.95,-16.5,0,'cups','cups');place('screen',11.75,-15,3);
place('shrine',6.68,-8.65,2);place('effigy',7.38,-17.28);lamp(8.32,-15.63,2.32,11,'red');lamp(11.76,-10.39,2.16,8,'red');
begin('suite');
place('bed',18.19,-16.78,0,'','wedding');place('trunk',19.99,-15.55);
place('desk',21.09,-10.57,-1,'contract','contract');
place('wardrobe',13.71,-15.46,1);place('screen',15.94,-13.47,0);
place('stool',19.26,-11.84);lamp(18.22,-15.38,2.53,13,'red');lamp(20.01,-10.11,2.21,11,'red');
begin('dowry');
place('trunk',21.28,-6.48,-1,'comb','clothes');place('shelf',22.34,-3.51,-1);
place('stand',13.82,-1.52,1,'mirror','photo');place('screen',16.54,-3.21);
place('jar',14.06,-6.88);lamp(20.24,-6.13,2.18,9,'red');lamp(14.69,-1.67,2.31,8);
begin('shrine');
place('sedan',27.94,-14.43,0,'thread');place('effigy',29.83,-12.55);place('effigy',25.99,-12.59);
place('altar',29.02,-9.84,2,'mourn','bowls');lamp(27.9,-11.93,2.95,16,'red');lamp(24.09,-9.13,2.31,7,'blue');
begin('descent');lamp(25.42,-5.68,2.6,6,'blue');
begin('cistern');
place('basin',31.11,3.63,2,'belongings','wet');place('spool',27.49,.72);place('debris',28.96,4.14);
place('jar',23.66,4.99);place('jar',24.36,4.91);place('locker',32.47,-.95,-1);
place('plinth',26.36,4.22,2,'badge','seal');lamp(30.45,2.4,2.35,9,'blue');lamp(26.21,3.29,2.25,8);
begin('alley');
place('debris',18.36,5.39,1);place('debris',21.94,9.42,1);place('rack',13.74,3.54,1,'','bamboo');
place('wardrobe',14.56,10.32,2);place('spool',15.61,5.51);
lamp(18.99,8.52,2.75,8,'blue');lamp(14.17,7.81,2.53,10);
begin('sluice');
place('wheel',5.73,4.83,1,'wheel');place('spool',9.64,6.06);
place('stand',11.15,1.86,0,'pin','tool');place('bench',10.74,10.33,2);
place('plinth',6.89,10.32,2,'chain','chain');lamp(6.73,4.47);lamp(10.58,2.51);lamp(7.19,9.35,2.34,9,'blue');
begin('quay');
place('brazier',-1.86,9.51,0,'burn');place('stand',2.35,14.26,2,'river','seal');
place('screen',2.43,10.52);place('jar',-3.36,14.99);lamp(-2.37,10.44);lamp(1.62,13.61,2.51,10);
begin('jetty');
place('barge',.54,25.66,2,'board');place('spool',-2.74,19.15);place('stack',3.77,18.2,-1);
lamp(-1.77,21.35,2.79,9);lamp(2.56,23.18,2.76,8,'blue');
begin('waiting');
place('stand',-5.14,21.8,-1,'breath','log');place('desk',-13.48,22.95,2,'heat','brass');
place('bench',-11.05,17.6);place('bench',-11.05,19.83);place('bench',-8.54,19.83);
place('stack',-15.34,17.36,1);place('wardrobe',-15.28,19.84,1);place('shelf',-8.18,23.49,2,'','ticket');
place('jar',-4.64,16.67);place('jar',-5.38,16.69);place('trunk',-5.45,23.31,2);
lamp(-5.85,21.73,2.4,11);lamp(-13.51,21.99,2.21,13);lamp(-9.89,17.91,2.8,8,'blue');
begin('bindery');
place('spindle',-31.43,-10.65,0,'binding');place('desk',-33.76,2.63,2,'weft','invoice');
place('rack',-32.18,-3.24,0,'','strips');place('rack',-29.19,-3.24,0,'','paper');
place('rack',-35.37,-6.41,1,'','bamboo');place('shelf',-33.94,-12.44,0);
place('effigy',-33.36,-9.82);place('effigy',-33.68,-10.89);place('effigy',-29.71,-10.74);
place('wardrobe',-27.89,-12.37,0);place('screen',-30.91,.46,2);
place('jar',-35.32,-11.78);place('jar',-35.33,-10.98);place('spool',-27.81,3.67);
place('stool',-34.74,1.26);place('stack',-35.36,-1.33,1);
lamp(-33.79,1.75,2.18,12);lamp(-31.61,-9.86,2.34,13);lamp(-27.14,-7.17,2.71,7,'blue');lamp(-27.64,2.09,2.36,8);
begin('annex');
place('stand',-8.13,-22.91,1,'oath','log');place('altar',.96,-26.43,0,'stele','incense');
place('screen',-3.56,-21.61,0);place('shrine',-7.07,-27.34,0);place('shrine',-5.56,-27.34,0);
for(const x of [-4.24,2.86])for(const z of [-24.26,-20.87])place('post',x,z);
place('brazier',-.21,-22.66);place('bench',-1.73,-18.78,2);
place('shelf',4.38,-23.11,-1,'','jars');place('jar',3.78,-27.09);place('jar',4.33,-26.4);
lamp(-7.63,-22.83,2.47,11);lamp(-5.57,-26.52,2.57,8,'red');lamp(.04,-25.41,2.53,11);lamp(2.11,-25.38,2.85,9,'red');lamp(2.42,-19.49,2.7,6,'blue');
begin('pit');
place('ledge',36.11,-1.69,0,'locker','log');place('desk',40.77,3.26,-1,'gather','lost');
place('spool',37.63,1.9);place('debris',35.1,4.91);place('locker',41.29,-.96,-1);
place('jar',39.06,-1.68);place('jar',38.39,-1.83);place('post',34.85,-.36);place('post',38.47,4.43);
lamp(35.98,-1.17,2.26,9);lamp(40.06,3.02,2.12,11,'blue');lamp(34.24,3.91,2.31,5,'blue');
begin('rigging');
place('stand',6.14,16.29,1,'tow','log');place('pulley',21.59,15.75,-1,'gatework');
place('wardrobe',11.39,18.08,2);place('spool',12.56,14.96);place('spool',14.04,15.11);
place('spool',13.29,13.7);place('rack',8.55,18.08,2,'','bamboo');
place('bench',16.61,18.13,2);place('stack',21.22,11.75);place('jar',22.23,17.93);place('jar',21.51,17.99);
place('post',10.84,13.21);place('post',16.24,13.21);place('post',16.24,16.73);
lamp(6.73,16.48,2.46,11);lamp(10.86,12.79,2.56,9,'blue');lamp(20.37,15.91,2.25,11);lamp(16.57,16.8,2.5,9);
for(const [name,p] of Object.entries(bolts)){
  if(!name.startsWith('bolt')&&!['beam','veil','ribbon'].includes(name))continue;
  const x=p.x-.19*p.dx,z=p.z-.19*p.dz;
  spots.push({id:name,x,y:1.24,z,room:p.from,turn:Math.atan2(-p.dx,-p.dz)*2/Math.PI,prop:name,bolt:true});
}
spots.push({id:'knock',room:'office',x:-4.197,y:1.582,z:12.1,turn:-1,prop:'boltOffice',bolt:true});
// Folded name slips attach to existing furniture. Drop is measured from the actual lintel.
export const slips=[
  ['ledgerCopy','waiting',-8.18,23.49,1.53,2,.341,1.958,'免渡','贰'],
  ['nightdress','loft',-27.17,6.19,1.389,0,.834,2.222,'夜差','壹'],
  ['lampblack','dyes',-9.98,-10.52,.826,-1,.662,1.012,'留火','叁'],
  ['escort','drying',-22.94,-12.36,1.137,0,.222,1.341,'勿言','肆'],
  ['unmarked','annex',-5.56,-27.34,1.39,0,.213,1.926,'无名','伍'],
  ['ashes','hall',-2,-12.7,.448,0,.464,.675,'沈氏','陆'],
  ['trousseau','suite',18.19,-16.78,1.371,0,.849,2.218,'新嫁','柒'],
  ['sisters','inner',6.68,-8.65,1.331,2,.22,1.926,'归妹','捌'],
  ['unmoor','alley',13.74,3.54,1.44,1,.44,2.154,'离岸','玖'],
  ['manifest','jetty',3.77,18.2,.766,-1,.393,.928,'归航','拾']
].map(([key,room,cx,cz,level,turn,depth,hook,letter,serial])=>{
  const parent=props.find(o=>o.room===room&&o.x===cx&&o.z===cz);
  const x=cx+depth*parent.fx,z=cz+depth*parent.fz,y=parent.y+level;
  const note={id:key,room,x,y,z,turn,prop:parent.id,wick:true,drop:hook-level,letter,serial};
  spots.push(note);return note;
});
export const stations=Object.fromEntries(spots.map(o=>[o.id,o]));
Object.assign(stations.mourn,{x:29.71,y:1.181,z:-10.073});
Object.assign(stations.stele,{y:1.54,z:-26.38});
Object.assign(stations.tag,{x:-9.85,y:1.043,z:10.981});
for(const r of rooms){
  r.props=props.filter(o=>o.room===r.id);r.spots=spots.filter(o=>o.room===r.id);
  r.lamps=sconces.filter(o=>o.room===r.id);r.hides=hiding.filter(o=>o.room===r.id);
}

