import {loadInk,drawScroll,numberOf} from './scroll.js?v=gulungan1';
import {byRoom,dist,open} from './plan.js';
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
    if(distance<.62&&next.to===room.id)return {message:'chartAim'};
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

export function wayfinding(root,keys,text){
  const get=q=>root.querySelector(q);
  const panel=get('#ferryChart'),canvas=get('#ferryChart canvas');
  const mapToggle=get('#ferryMapToggle'),guideToggle=get('#ferryGuideToggle');
  const heading=get('#ferryDirection'),mapCue=get('#ferryChartDetails .logCue');
  const scope=get('.chartScope'),index=get('.logIndex'),pages=get('#logPages');
  const directory=get('.chartRooms'),others=get('.chartOtherTasks');
  const direction=guidePath();
  let expanded=false,guided=true,world=false,available=false,wide=false;
  let nextUpdate=0,planKey='',listKey='',focus='',boxes=[],bearingAngle=0;
  const mapOpen=()=>available&&(expanded||!!keys.Tab);
  function label(el,value){if(el.textContent!==value)el.textContent=value;}
  function invalidate(){planKey='';nextUpdate=0;}
  loadInk(invalidate);
  document.fonts.ready.then(invalidate);
  function toggleMap(){
    expanded=!expanded;
    if(expanded&&document.pointerLockElement)document.exitPointerLock();
    invalidate();
  }
  function toggleGuide(){
    guided=!guided;
    for(const button of [guideToggle,get('.logDirections')])button.setAttribute('aria-pressed',String(guided));
    invalidate();
  }
  function showIndex(open){
    pages.hidden=!open;
    index.setAttribute('aria-expanded',String(open));
    if(!open)focus='';
    invalidate();
  }
  function select(id){
    focus=focus===id?'':id;
    showIndex(!!focus);
    if(!focus)index.focus({preventScroll:true});
  }
  mapToggle.addEventListener('click',toggleMap);
  guideToggle.addEventListener('click',toggleGuide);
  get('.logDirections').addEventListener('click',toggleGuide);
  index.addEventListener('click',()=>showIndex(pages.hidden));
  directory.addEventListener('click',event=>{
    const option=event.target.closest('button');
    if(option)select(option.dataset.room);
  });
  scope.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    world=button.dataset.scope==='all';
    for(const option of scope.children)option.setAttribute('aria-pressed',String(option===button));
    showIndex(false);
  });
  panel.addEventListener('click',event=>{
    // A click on the map must not recapture the game's mouse.
    event.stopPropagation();
    if(!wide&&event.target!==mapToggle&&!mapToggle.contains(event.target))toggleMap();
    else if(wide&&event.target===canvas){
      const {offsetX:x,offsetY:y}=event;
      const hit=boxes.find(b=>x>=b.l&&x<=b.l+b.w&&y>=b.t&&y<=b.t+b.h);
      if(hit)select(hit.r.id);
    }
  });
  guideToggle.addEventListener('click',e=>e.stopPropagation());
  // Keep hold-Tab as a quick glance. A pinned chart supports keyboard browsing.
  panel.addEventListener('keydown',event=>{
    if(!expanded)return;
    if(['Enter','Space','NumpadEnter'].includes(event.code))event.stopPropagation();
    if(event.code==='Tab'){
      event.stopPropagation();event.preventDefault();
      const buttons=[...panel.querySelectorAll('button')].filter(b=>b.offsetWidth);
      const i=buttons.indexOf(document.activeElement);
      buttons[(i+(event.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
    }
    if(event.code==='Escape'){
      event.stopPropagation();event.preventDefault();
      if(!pages.hidden){showIndex(false);index.focus();}
      else toggleMap();
    }
  });
  function key(code,repeat){
    if(!available||!['KeyM','KeyI'].includes(code))return false;
    if(!repeat){if(code==='KeyM')toggleMap();else toggleGuide();}
    return true;
  }
  function update(state,pose,room,objective,item,now,enabled){
    available=enabled;
    const large=mapOpen();
    panel.hidden=!enabled;
    get('section').hidden=large;
    guideToggle.hidden=!enabled||large;
    get('#ferryTarget').hidden=!enabled;
    get('#ferryLesson').hidden=!enabled||large||state.chapter!==1||!!state.flags.tag;
    if(!enabled){expanded=false;wide=false;invalidate();return;}
    if(large!==wide||panel.classList.contains('expanded')!==large){
      wide=large;panel.classList.toggle('expanded',large);
      scope.hidden=!large;
      mapToggle.setAttribute('aria-expanded',String(large));
      panel.setAttribute('role',large?'dialog':'region');
      showIndex(false);
      if(large&&expanded){
        if(document.pointerLockElement)document.exitPointerLock();
        mapToggle.focus({preventScroll:true});
      }else if(!large&&panel.contains(document.activeElement))document.activeElement.blur();
    }
    if(now<nextUpdate)return;
    nextUpdate=now+.08;
    const target=destination(state,objective),tasks=order(state);
    const targets=[...new Set([target,...tasks.map(id=>stations[id]?.room)].filter(Boolean))];
    const choice=!target&&tasks.length>1;
    const title=text(target||(choice?'chartChoiceTitle':'chartCurrentTask'));
    for(const seal of root.querySelectorAll('.logSeal'))label(seal,(byRoom[target]||room).sign);
    label(get('#ferryTarget'),title);
    label(get('header'),['I','II','III','IV','V'][state.chapter-1]+' · '+text(target===room.id?'c'+state.chapter:room.id));
    label(heading.querySelector('strong'),title);
    panel.setAttribute('aria-label',text('chartMap'));
    mapToggle.setAttribute('aria-label',text(large?'chartBack':'chartExpand')+' (M)');
    guideToggle.setAttribute('aria-label',text('chartGuide')+' (I)');
    guideToggle.setAttribute('aria-describedby',guided?'ferryDirection':'');
    heading.hidden=!guided;
    mapCue.hidden=!guided;
    let blocked=false;
    if(guided){
      const current=!choice&&item&&item.id===objective.id;
      const cue=current?{message:item.wick?item.text:'chartReady'}:direction(state,pose,room,objective,now);
      const {message,turn,distance,to}=cue;
      blocked=message==='chartNoRoute';
      const moving=turn!==undefined;
      const cap=moving?text(to!==room.id?'chartDoor':'chartApproach'):
        text(blocked?'chartBlocked':choice?'chartChoiceTitle':'chartArrived');
      const detail=moving?(to!==room.id?text(to):text(message)):text(message);
      if(moving)bearingAngle+=Math.atan2(Math.sin(turn-bearingAngle),Math.cos(turn-bearingAngle));
      for(const el of [heading,mapCue]){
        el.classList.toggle('has-bearing',moving);
        el.classList.toggle('blocked',blocked);
        el.classList.toggle('choice',choice);
        el.querySelector('i').style.transform=moving?'rotate('+bearingAngle+'rad)':'';
        label(el.querySelector('small'),cap);
        label(el.querySelector('b'),detail);
        label(el.querySelector('.ferryGuideDistance'),distance===undefined?'':' · '+Math.max(1,Math.round(distance))+' m');
        el.setAttribute('aria-label',[cap,detail,moving&&to!==room.id?text(message):'',el.querySelector('.ferryGuideDistance').textContent].filter(Boolean).join(' '));
      }
    }
    const steps=guided&&!blocked?chartRoute(room,state,target):[];
    const area=large&&world?reachableRooms(room,state):chartRooms(room,state,target||targets[0]);
    const visible=[...new Set([...area,...steps.map(s=>s.room),...targets.map(id=>byRoom[id])])];
    if(large){
      label(get('.watchTitle'),['I','II','III','IV','V'][state.chapter-1]+' · '+text('c'+state.chapter));
      label(get('#ferryChart h2'),title);
      label(get('.chartTask'),text(objective.key));
      label(get('.chartHere'),text(room.id));
      label(get('.indexHere'),text(room.id));
      label(get('.chartTo'),targets.map(text).join(' / ')||text('chartChoice'));
      label(get('#logPages p'),watchNote(state,text));
      const alternatives=tasks.filter(id=>id!==objective.id).map(id=>text(id==='boltOffice'?'o_choice':'o_'+id));
      const key=JSON.stringify([room.id,targets,visible.map(r=>text(r.id)),alternatives]);
      if(key!==listKey){
        listKey=key;
        directory.replaceChildren(...visible.map(part=>{
          const entry=document.createElement('li'),button=document.createElement('button'),number=document.createElement('span');
          button.type='button';button.dataset.room=part.id;
          number.textContent=numberOf(part);
          entry.dataset.here=String(part===room);
          entry.dataset.target=String(targets.includes(part.id));
          button.append(number,text(part.id));entry.append(button);
          return entry;
        }));
        others.hidden=!alternatives.length;
        others.replaceChildren(...alternatives.map(value=>{
          const entry=document.createElement('li');entry.textContent=value;return entry;
        }));
      }
      if(!pages.hidden){
        if(!visible.includes(byRoom[focus]))focus=room.id;
        const links=byRoom[focus].links.filter(link=>visible.includes(byRoom[link.to]));
        const exits=links.map(link=>text(link.to)+' ('+text(open(link.p,state)?'chartOpen':'chartShut')+')');
        label(get('.logLinks'),text(focus)+' → '+(exits.join(' · ')||text('chartBlocked')));
        for(const b of directory.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.room===focus));
      }
    }
    const key=JSON.stringify([large,world,focus,room.id,objective.id,targets,state.flags,steps.map(s=>s.door.index),
      pose.x.toFixed(2),pose.z.toFixed(2),pose.yaw.toFixed(2),canvas.clientWidth,canvas.clientHeight,
      document.documentElement.lang,document.fonts.status]);
    if(key!==planKey){
      planKey=key;
      boxes=drawScroll(canvas,visible,steps,state,pose,room,targets,text,!large,focus,target===room.id?objective:null);
    }
  }
  return {update,key,mapOpen};
}
