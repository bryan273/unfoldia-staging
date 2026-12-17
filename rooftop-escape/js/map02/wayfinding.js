import {byRoom,dist,open,portals} from './plan.js';
import {stations} from './set.js';
import {bearing,order,spotFor} from './passages.js';
import {clear,route} from './navigation.js';

// Only revisit discoveries that are already in the crew's shared record.
// Exclude puzzle instructions, combinations and the final choice.
const journal=[
  ['tag','portrait','key','ledger','nightdress','knock','cloak'],
  ['invoice','escort','binding','eyes'],
  ['stone','rice','wages','unmarked','stele','rubbing'],
  ['cups','comb','mirror','trousseau','gather','badge','sisters','contract'],
  ['beam','unmoor','gatework','manifest']
];
export function watchNote(state,text){
  const found=journal[state.chapter-1].findLast(id=>state.flags[id]);
  if(found==='wages'&&state.flags.witnessPaid&&state.flags.ledger&&state.flags.stone)return text('w_note');
  if(found==='badge'&&state.flags.witnessPaid&&state.flags.wages)return text('w_echo');
  if(found==='contract'&&state.flags.witnessPaid&&state.flags.wages)return text('w_contract');
  if(found)return text('d_'+found);
  if(state.chapter===1)return text('film01')+' '+text('film02');
  return text('film'+(state.chapter-1)+'1');
}

export function destination(state,objective){
  if(state.chapter===5&&order(state).length>1)return null;
  return objective.to||stations[objective.id]?.room;
}

// Guide to an open doorway, never a puzzle hotspot. At the first desk, the
// approach teaches the interaction distance before the player knows the keys.
export function nextLeg(state,pose,room,objective){
  const to=destination(state,objective);
  if(!to)return {message:'chartChoice'};
  if(to===room.id){
    if(objective.id==='tag')return {to,point:spotFor('tag',state.flags)};
    return {message:'chartNearby'};
  }
  const exit=bearing(state,pose);
  if(!exit||exit.index===undefined||!open(exit,state))return {message:'chartNoRoute'};
  const sign=exit.from===room.id?1:-1;
  return {
    to:sign===1?exit.to:exit.from,
    point:{x:exit.x+sign*exit.dx*.49,z:exit.z+sign*exit.dz*.49}
  };
}

// Reuse the collision grid for furniture and corners. Replan only if the player
// leaves the path or the doorway changes, never on idle frames.
export function guidePath(){
  let leg,path=[],retry=0;
  return function direction(state,pose,room,objective,now){
    const next=nextLeg(state,pose,room,objective);
    if(next.message)return next;
    const target=next.point;
    if(!target)return {message:'chartNoRoute'};
    if(dist(pose,target)<.22)return {message:'chartAim'};
    if(!leg||dist(leg,target)>.01){
      leg=target;
      path=[];
      retry=0;
    }
    if(clear(pose,target,state.flags,.31))path=[target];
    else if(!path.length||!clear(pose,path[0],state.flags,.31)){
      if(now<retry)return {message:'chartNoRoute'};
      path=route(pose,target,state.flags,.31);
      retry=now+.25;
    }
    while(path.length>1&&clear(pose,path[1],state.flags,.31))path.shift();
    if(!path.length)return {message:'chartNoRoute'};
    const angle=Math.atan2(path[0].x-pose.x,pose.z-path[0].z)+pose.yaw;
    const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
    const message=Math.abs(turn)<.32?'chartForward':Math.abs(turn)>2.64?'chartTurnBack':
      turn<0?'chartTurnLeft':'chartTurnRight';
    return {message,turn,to:next.to};
  };
}

export function reachableRooms(room,state){
  const area=new Set([room]);
  for(const part of area){
    for(const link of part.links){
      if(open(link.p,state))area.add(byRoom[link.to]);
    }
  }
  return [...area];
}

// Frame the current wing and its open entrances. Zoom out to the connected
// house if the player backtracks far enough to lose the destination.
export function chartRooms(room,state,to){
  const area=reachableRooms(room,state);
  const wing=area.filter(part=>part.ch===room.ch||part.links.some(link=>
    byRoom[link.to].ch===room.ch&&open(link.p,state)));
  if(!to||!wing.includes(byRoom[to]))return area;
  return wing;
}

function roomLabel(ctx,label,x,y,w,h,playerY){
  const fits=line=>ctx.measureText(line).width<=w-18;
  const lines=[];
  for(const word of label.split(' ')){
    const joined=lines.length?lines.at(-1)+' '+word:word;
    if(lines.length&&fits(joined))lines[lines.length-1]=joined;
    else lines.push(word);
  }
  if(lines.length>2||!lines.every(fits))return;
  const span=lines.length*26;
  if(span+14>h)return;
  if(playerY!==null&&Math.abs(playerY-y)<span/2+24){
    y+=Math.sign(y-playerY||1)*(h/2-span/2-9);
    if(Math.abs(playerY-y)<span/2+20)return;
  }
  lines.forEach((line,i)=>ctx.fillText(line,x,y+(i+.5)*26-span/2));
}

function drawChart(canvas,state,pose,room,to,text,compact){
  const ctx=canvas.getContext('2d');
  const area=chartRooms(room,state,to);
  const left=Math.min(...area.map(r=>r.l)),right=Math.max(...area.map(r=>r.r));
  const top=Math.min(...area.map(r=>r.n)),bottom=Math.max(...area.map(r=>r.s));
  const scale=Math.min((canvas.width-54)/(right-left),(canvas.height-52)/(bottom-top));
  const x=u=>canvas.width/2+(u-(left+right)/2)*scale;
  const z=v=>canvas.height/2+(v-(top+bottom)/2)*scale;
  const ink='#473423',red='#962e20',blue='#174c52',paper='#eed8ad';
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='600 23px "Segoe UI",sans-serif';
  for(const part of area){
    const w=part.w*scale,h=part.d*scale;
    ctx.fillStyle=part.id===to?'#ad402c27':'#fcf0ce5e';
    ctx.fillRect(x(part.l),z(part.n),w,h);
    ctx.lineWidth=3;
    ctx.strokeStyle=ink;
    ctx.strokeRect(x(part.l),z(part.n),w,h);
    if(part.id===to){
      ctx.strokeStyle=red;
      ctx.strokeRect(x(part.l)+6,z(part.n)+6,w-12,h-12);
    }
    const label=text(part.id);
    if(compact)continue;
    if(part.id==='stairs'||part.id==='descent'){
      const wide=w>h;
      ctx.fillStyle=ink;
      for(let i=1;i<7;i++){
        const ox=wide?w*i/7:5,oz=wide?5:h*i/7;
        ctx.fillRect(x(part.l)+ox,z(part.n)+oz,wide?2:w-10,wide?h-10:2);
      }
    }else{
      ctx.fillStyle=part.id===to?red:ink;
      roomLabel(ctx,label,x(part.x),z(part.z),w,h,part===room?z(pose.z):null);
    }
  }
  for(const door of portals){
    if(!area.includes(byRoom[door.from])||!area.includes(byRoom[door.to])||!open(door,state))continue;
    ctx.save();
    ctx.translate(x(door.x),z(door.z));
    if(door.east)ctx.rotate(Math.PI/2);
    const width=door.width*scale;
    ctx.fillStyle=paper;
    ctx.fillRect(-width/2,-9,width,18);
    ctx.fillStyle=ink;
    ctx.fillRect(-width/2-2,-7,4,14);
    ctx.fillRect(width/2-2,-7,4,14);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x(pose.x),z(pose.z));
  ctx.rotate(-pose.yaw);
  ctx.beginPath();
  ctx.moveTo(0,-21);
  ctx.lineTo(15,15);
  ctx.lineTo(0,8);
  ctx.lineTo(-15,15);
  ctx.closePath();
  ctx.strokeStyle='#fff5ce';
  ctx.lineWidth=5;
  ctx.stroke();
  ctx.fillStyle=blue;
  ctx.fill();
  ctx.restore();
}

export function wayfinding(root,keys,text){
  const panel=root.querySelector('#ferryChart');
  const canvas=panel.querySelector('canvas');
  const details=panel.querySelector('#ferryChartDetails');
  const mapToggle=panel.querySelector('#ferryMapToggle');
  const heading=root.querySelector('#ferryDirection');
  const arrow=heading.querySelector('i');
  const line=heading.querySelector('span');
  const shortcuts=root.querySelector('#ferryKeys');
  const guideToggle=shortcuts.querySelector('#ferryGuideToggle');
  const lesson=root.querySelector('#ferryLesson');
  const direction=guidePath();
  let redraw=0,nextGuide=0,expanded=false,guided=true,wide=false,available=false;
  const mapOpen=()=>available&&(expanded||!!keys.Tab);
  function toggleMap(){expanded=!expanded;redraw=0;}
  function toggleGuide(){guided=!guided;nextGuide=0;guideToggle.setAttribute('aria-pressed',String(guided));}
  mapToggle.addEventListener('click',toggleMap);
  guideToggle.addEventListener('click',toggleGuide);
  function key(code,repeat){
    if(!available||!['KeyM','KeyI'].includes(code))return false;
    if(!repeat){if(code==='KeyM')toggleMap();else toggleGuide();}
    return true;
  }
  function update(state,pose,room,objective,item,now,enabled){
    available=enabled;
    const large=mapOpen();
    if(large!==wide){wide=large;redraw=0;nextGuide=0;}
    shortcuts.hidden=!enabled;
    lesson.hidden=!enabled||large||state.chapter!==1||!!state.flags.tag;
    heading.hidden=!enabled||large||!guided;
    panel.hidden=!enabled;
    panel.classList.toggle('expanded',large);
    details.hidden=!large;
    mapToggle.setAttribute('aria-expanded',String(large));
    if(enabled&&now>=redraw){
      redraw=now+(large ? .075 : .15);
      const to=destination(state,objective);
      if(large){
        panel.querySelector('h2').textContent=text('c'+state.chapter);
        panel.querySelector('.chartHere').textContent=text(room.id);
        panel.querySelector('.chartTo').textContent=text(to||'chartChoice');
        panel.querySelector('p').textContent=watchNote(state,text);
      }
      drawChart(canvas,state,pose,room,to,text,!large);
    }else if(!enabled)redraw=0;
    if(heading.hidden){nextGuide=0;return;}
    if(now<nextGuide)return;
    nextGuide=now+.08;
    const {message,turn,to}=item?.id===objective.id?{message:'chartReady'}:direction(state,pose,room,objective,now);
    arrow.hidden=turn===undefined;
    if(!arrow.hidden)arrow.style.transform='rotate('+turn+'rad)';
    const label=text(message)+(to?' · '+text(to):'');
    if(line.textContent!==label)line.textContent=label;
  }
  return {update,key,mapOpen};
}
