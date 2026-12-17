import {goal,hiding} from './passages.js';
import {cell} from './plan.js';
import {wayfinding} from './wayfinding.js?v=atlas2';

export function display(api,sim,text){
  const root=document.createElement('div');
  root.id='ferryHUD';
  root.innerHTML=`<div id="ferryShade"></div>
    <section>
      <header></header>
      <div id="ferryObjective" aria-live="polite"></div>
      <div id="ferryKeys" hidden>
        <button type="button" id="ferryGuideToggle" aria-controls="ferryDirection" aria-pressed="true"><kbd>I</kbd> <span data-word="chartGuide"></span></button>
      </div>
    </section>
    <div id="ferryDirection" hidden>
      <span class="ferryBearing" aria-hidden="true"><i></i></span>
      <div><strong></strong><span class="ferryGuideDetail"></span></div><span class="ferryGuideDistance" hidden></span>
    </div>
    <div id="ferryLesson" hidden>
      <span><kbd>WASD</kbd> <span data-word="chartWalk"></span></span>
      <span data-word="chartLook"></span>
      <span><kbd>E</kbd> <span data-word="chartInteract"></span></span>
    </div>
    <i id="ferryAim"></i><div id="ferryPrompt"></div><div id="ferryCaption" aria-live="polite"></div>
    <div id="ferryBreath"></div>
    <aside id="ferryChart" hidden>
      <button type="button" id="ferryMapToggle" aria-controls="ferryChartDetails" aria-expanded="false"><span data-word="chartMap"></span> <kbd>M</kbd></button>
      <div class="ferryChartBody">
        <div class="chartViewport">
          <canvas width="780" height="440" aria-hidden="true"></canvas>
          <div class="chartScope" hidden>
            <button type="button" data-scope="local" aria-pressed="true" data-word="chartLocal"></button>
            <button type="button" data-scope="all" aria-pressed="false" data-word="chartAll"></button>
          </div>
        </div>
        <div id="ferryChartDetails" hidden>
          <header><span data-word="chartMap"></span> <h2></h2></header>
          <div class="chartObjective"><small data-word="chartCurrentTask"></small><strong class="chartTask"></strong><ul class="chartOtherTasks" hidden></ul></div>
          <div class="chartLegend">
            <div><small data-word="chartHere"></small><strong class="chartHere"></strong></div>
            <div><small data-word="chartDestination"></small><strong class="chartTo"></strong></div>
          </div>
          <small data-word="chartRooms"></small><ol class="chartRooms"></ol>
          <details><summary data-word="chartJournal"></summary><p></p></details>
        </div>
      </div>
    </aside>
    <div id="ferryContinue" hidden><article><h2></h2><button></button><button></button></article></div>`;
  document.body.append(root);
  const [area,title,objective,aim,prompt,caption,shade,continueBox,breath]=['section','header','#ferryObjective','#ferryAim',
    '#ferryPrompt','#ferryCaption','#ferryShade','#ferryContinue','#ferryBreath'].map(q=>root.querySelector(q));
  const controls=document.getElementById('ctrlList'),previous=controls.innerHTML;
  const [resume,fresh]=continueBox.querySelectorAll('button');
  const chart=wayfinding(root,api.KEY,text);
  let due=0,start=0,now=0,decision=false,chapter=0,language,aimUntil=0,lastRoom;
  function missedUse(){
    if(sim.state.chapter===1&&!sim.state.flags.tag)aimUntil=now+3;
  }
  function say(key,time=3.33){
    caption.textContent=text(key);due=now+time;
  }
  function update(s,pose,item,view,blocked,dt){
    const {me}=sim;now+=dt;
    root.hidden=blocked&&!s.decision;
    if(s.decision){
      if(!decision){
        continueBox.hidden=false;decision=true;
        continueBox.querySelector('h2').textContent=text('c'+s.decision);
        resume.textContent=text('resume');fresh.textContent=text('fresh');
        resume.onclick=()=>sim.decide(true);fresh.onclick=()=>sim.decide(false);
      }
      return;
    }
    continueBox.hidden=true;
    if(blocked)return;
    if(language!==document.documentElement.lang){
      language=document.documentElement.lang;
      for(const label of root.querySelectorAll('[data-word]'))label.textContent=text(label.dataset.word);
      controls.textContent=text('controls');
    }
    if(chapter!==s.chapter){
      if(s.chapter>1&&!api.G.mp)say('saved',1.96);
      chapter=s.chapter;
    }
    const room=cell(pose.x,pose.z),down=s.down[me],hide=hiding(s,me),onboard=s.boarded.includes(me);
    lastRoom=room||lastRoom;
    const place=room?text(room.id):'';
    const name=['I','II','III','IV','V'][s.chapter-1]+'    /    '+place;
    if(title.textContent!==name)title.textContent=name;
    const g=goal(s);
    const key=!sim.connected?'link':s.lost?'lost':down?'down':hide?'hideIn':onboard?'aboard':g.key;
    const line=text(key);
    if(objective.textContent!==line){objective.textContent=line;start=now;}
    chart.update(s,pose,lastRoom,g,item,now,!!lastRoom&&key===g.key&&view.travel<.02);
    area.style.opacity=now-start>7&&!chart.mapOpen()?'.82':'1';
    let next='';
    if(item&&view.travel<.02||item?.id==='leave'&&view.travel>.96){
      const rescue=item.id==='revive',by=s.reviving[item.who];
      next=(item.id==='locked'||item.wick?'':rescue?text('held')+'   ':'[E]   ')+text(item.text);
      if(rescue&&by)next+='   '+Math.floor(by.frames*100/57)+'%';
      aimUntil=0;
    }else if(now<aimUntil&&!s.flags.tag){
      next=text('chartAim');
    }
    if(prompt.textContent!==next)prompt.textContent=next;
    if(now>due&&caption.textContent)caption.textContent='';
    aim.hidden=!!(s.lost||down||onboard||view.travel>.5);
    aim.classList.toggle('on',!!item&&item?.id!=='locked');
    shade.style.opacity=String(Math.min(.97,.33+view.stress*.26+view.travel*.275+(s.damage[me]||0)*.22));
    shade.classList.toggle('hurt',!!s.damage[me]);shade.classList.toggle('lost',!!s.lost);
    breath.style.opacity=String(Math.max(view.hurt||0,s.lost?1:0));
  }
  function remove(){root.remove();controls.innerHTML=previous;}
  return {say,update,remove,missedUse,key:chart.key,mapOpen:chart.mapOpen};
}
