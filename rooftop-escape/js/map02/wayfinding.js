import {byRoom,dist,open,portals,rooms} from './plan.js';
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
    if(stations[objective.id])return {to,point:spotFor(objective.id,state.flags)};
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
    const distance=dist(pose,target);
    if(distance<.62)return {message:'chartAim'};
    if(!leg||dist(leg,target)>.01){
      leg=target;
      path=[];
      retry=0;
    }
    if(clear(pose,target,state.flags,.31))path=[target];
    else if(!path.length||!clear(pose,path[0],state.flags,.31)){
      if(now<retry)return {message:'chartNoRoute',to:next.to};
      path=route(pose,target,state.flags,.31);
      retry=now+.25;
    }
    while(path.length>1&&clear(pose,path[1],state.flags,.31))path.shift();
    if(!path.length)return {message:'chartNoRoute',to:next.to};
    const angle=Math.atan2(path[0].x-pose.x,pose.z-path[0].z)+pose.yaw;
    const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
    const message=Math.abs(turn)<.32?'chartForward':Math.abs(turn)>2.64?'chartTurnBack':
      turn<0?'chartTurnLeft':'chartTurnRight';
    return {message,turn,to:next.to,distance};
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

function chartRoute(room,state,to){
  if(!to||room.id===to)return [];
  const queue=[{room,steps:[]}],seen=new Set([room.id]);
  for(const {room:part,steps} of queue){
    for(const {to:next,p:door} of part.links){
      if(seen.has(next)||!open(door,state))continue;
      const path=[...steps,{door,room:byRoom[next]}];
      if(next===to)return path;
      seen.add(next);queue.push({room:byRoom[next],steps:path});
    }
  }
  return [];
}

const roomNumber=part=>rooms.indexOf(part)+1;

function drawRoomName(ctx,label,px,py,width,height,featured){
  const font=Math.min(27,Math.floor(height*.31));
  if(font<16||width<52)return false;
  ctx.font=`${featured?750:650} ${font}px system-ui,sans-serif`;
  const limit=width-12;
  if(ctx.measureText(label).width<=limit){ctx.fillText(label,px,py);return true;}
  const words=label.split(' '),split=Math.ceil(words.length/2);
  const lines=[words.slice(0,split).join(' '),words.slice(split).join(' ')];
  if(!lines[1]||font*2.5>height||lines.some(line=>ctx.measureText(line).width>limit))return false;
  ctx.fillText(lines[0],px,py-font*.57);ctx.fillText(lines[1],px,py+font*.57);
  return true;
}

function drawChart(canvas,state,pose,room,to,targets,text,compact,world){
  const ctx=canvas.getContext('2d');
  const steps=chartRoute(room,state,to);
  const mapped=world?reachableRooms(room,state):chartRooms(room,state,to);
  const area=[...new Set([...mapped,...steps.map(step=>step.room),...targets.map(id=>byRoom[id])])];
  const left=Math.min(...area.map(r=>r.l)),right=Math.max(...area.map(r=>r.r));
  const top=Math.min(...area.map(r=>r.n)),bottom=Math.max(...area.map(r=>r.s));
  const scale=Math.min((canvas.width-54)/(right-left),(canvas.height-52)/(bottom-top));
  const x=u=>canvas.width/2+(u-(left+right)/2)*scale;
  const z=v=>canvas.height/2+(v-(top+bottom)/2)*scale;
  const wall='#a78b64',gold='#ffcc70',teal='#7be5dc',doorway='#26261f';
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='700 23px "Segoe UI",sans-serif';
  for(const part of area){
    const w=part.w*scale,h=part.d*scale;
    const objective=targets.includes(part.id);
    ctx.fillStyle=objective?'#5a421d':part===room?'#254745':'#393329';
    ctx.fillRect(x(part.l),z(part.n),w,h);
    ctx.lineWidth=3;
    ctx.strokeStyle=objective?gold:part===room?teal:wall;
    ctx.strokeRect(x(part.l),z(part.n),w,h);
  }
  for(const door of portals){
    if(!area.includes(byRoom[door.from])||!area.includes(byRoom[door.to])||!open(door,state))continue;
    ctx.save();
    ctx.translate(x(door.x),z(door.z));
    if(door.east)ctx.rotate(Math.PI/2);
    const width=door.width*scale;
    ctx.fillStyle=doorway;
    ctx.fillRect(-width/2,-9,width,18);
    ctx.fillStyle=wall;
    ctx.fillRect(-width/2-2,-7,4,14);
    ctx.fillRect(width/2-2,-7,4,14);
    ctx.restore();
  }
  if(steps.length){
    ctx.save();ctx.beginPath();ctx.moveTo(x(pose.x),z(pose.z));
    for(const {door,room:part} of steps){ctx.lineTo(x(door.x),z(door.z));ctx.lineTo(x(part.x),z(part.z));}
    ctx.lineCap='round';ctx.strokeStyle=gold;ctx.lineWidth=compact?9:5;ctx.setLineDash([10,9]);ctx.stroke();ctx.restore();
  }
  for(const part of area){
    const objective=targets.includes(part.id);
    if(compact&&!objective)continue;
    const width=part.w*scale,height=part.d*scale;
    const px=x(part.x),py=z(part.z)-(height>70?Math.min(height*.24,20):0);
    ctx.fillStyle=objective?gold:part===room?teal:'#f2e1c3';
    if(!compact&&drawRoomName(ctx,text(part.id),px,py,width,height,objective||part===room))continue;
    ctx.fillStyle=objective?gold:part===room?teal:'#211d17';
    ctx.beginPath();ctx.arc(px,py,compact?18:Math.min(15,width*.34,height*.38),0,Math.PI*2);ctx.fill();
    if(!compact){
      ctx.fillStyle=objective||part===room?'#171815':'#f5e6ce';
      ctx.font=`700 ${Math.min(20,width*.45,height*.56)}px "Segoe UI",sans-serif`;
      ctx.fillText(roomNumber(part),px,py);
    }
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
  ctx.strokeStyle='#152826';
  ctx.lineWidth=5;
  ctx.stroke();
  ctx.fillStyle=teal;
  ctx.fill();
  ctx.restore();
  return area;
}

export function wayfinding(root,keys,text){
  const panel=root.querySelector('#ferryChart');
  const canvas=panel.querySelector('canvas');
  const details=panel.querySelector('#ferryChartDetails');
  const mapToggle=panel.querySelector('#ferryMapToggle');
  const heading=root.querySelector('#ferryDirection');
  const arrow=heading.querySelector('i');
  const destinationLabel=heading.querySelector('strong');
  const line=heading.querySelector('.ferryGuideDetail');
  const distanceLabel=heading.querySelector('.ferryGuideDistance');
  const directory=panel.querySelector('.chartRooms');
  const otherTasks=panel.querySelector('.chartOtherTasks');
  const scope=panel.querySelector('.chartScope');
  const scopes=[...scope.querySelectorAll('button')];
  const shortcuts=root.querySelector('#ferryKeys');
  const guideToggle=shortcuts.querySelector('#ferryGuideToggle');
  const lesson=root.querySelector('#ferryLesson');
  const direction=guidePath();
  let redraw=0,nextGuide=0,bearingAngle=0,expanded=false,guided=true,wide=false,world=false,available=false,directoryKey='';
  const mapOpen=()=>available&&(expanded||!!keys.Tab);
  function toggleMap(){expanded=!expanded;redraw=0;}
  function toggleGuide(){guided=!guided;nextGuide=0;guideToggle.setAttribute('aria-pressed',String(guided));}
  mapToggle.addEventListener('click',toggleMap);
  guideToggle.addEventListener('click',toggleGuide);
  scope.addEventListener('click',event=>{
    const button=event.target.closest('button[data-scope]');
    if(!button)return;
    world=button.dataset.scope==='all';
    for(const option of scopes)option.setAttribute('aria-pressed',String(option===button));
    redraw=0;
  });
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
    scope.hidden=!large;
    mapToggle.setAttribute('aria-expanded',String(large));
    if(enabled&&now>=redraw){
      redraw=now+(large ? .075 : .15);
      const to=destination(state,objective);
      const objectives=order(state);
      const targets=[...new Set([to,...objectives.map(id=>stations[id]?.room)].filter(Boolean))];
      const visibleRooms=drawChart(canvas,state,pose,room,to,targets,text,!large,large&&world);
      if(large){
        panel.querySelector('h2').textContent=text('c'+state.chapter);
        panel.querySelector('.chartTask').textContent=text(objective.key);
        panel.querySelector('.chartHere').textContent=text(room.id);
        panel.querySelector('.chartTo').textContent=targets.map(text).join(' / ')||text('chartChoice');
        panel.querySelector('p').textContent=watchNote(state,text);
        const names=visibleRooms.map(part=>text(part.id));
        const alternatives=objectives.filter(id=>id!==objective.id).map(id=>text(id==='boltOffice'?'o_choice':'o_'+id));
        const key=JSON.stringify([room.id,targets,names,alternatives]);
        if(directoryKey!==key){
          directoryKey=key;
          directory.replaceChildren(...visibleRooms.map((part,index)=>{
            const entry=document.createElement('li'),number=document.createElement('span');
            number.textContent=roomNumber(part);
            entry.dataset.here=String(part===room);
            entry.dataset.target=String(targets.includes(part.id));
            entry.append(number,names[index]);
            return entry;
          }));
          otherTasks.hidden=!alternatives.length;
          otherTasks.replaceChildren(...alternatives.map(label=>{
            const entry=document.createElement('li');entry.textContent=label;return entry;
          }));
        }
      }
    }else if(!enabled)redraw=0;
    if(heading.hidden){nextGuide=0;return;}
    if(now<nextGuide)return;
    nextGuide=now+.08;
    const currentItem=item&&item.id===objective.id;
    const {message,turn,to,distance}=currentItem?{message:item.wick?item.text:'chartReady'}:direction(state,pose,room,objective,now);
    const target=destination(state,objective);
    heading.classList.toggle('has-bearing',turn!==undefined);
    if(turn!==undefined){
      bearingAngle+=Math.atan2(Math.sin(turn-bearingAngle),Math.cos(turn-bearingAngle));
      arrow.style.transform='rotate('+bearingAngle+'rad)';
    }else arrow.style.transform='';
    const place=text(target||(message==='chartChoice'?'chartChoiceTitle':'chartCurrentTask'));
    const instruction=turn===undefined?text(message):to&&to!==target?text('chartVia')+' '+text(to):text('chartApproach');
    distanceLabel.hidden=distance===undefined;
    if(distance!==undefined)distanceLabel.textContent=Math.max(1,Math.round(distance))+' m';
    if(destinationLabel.textContent!==place)destinationLabel.textContent=place;
    if(line.textContent!==instruction)line.textContent=instruction;
  }
  return {update,key,mapOpen};
}
