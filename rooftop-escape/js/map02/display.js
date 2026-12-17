import {goal,hiding} from './passages.js';
import {cell} from './plan.js';
import {wayfinding} from './wayfinding.js?v=gulungan1';

export function display(api,sim,text){
  const root=document.createElement('div');
  root.id='ferryHUD';
  const cue=`<i aria-hidden="true"></i><span class="cueText"><small></small><b class="ferryGuideDetail"></b><span class="ferryGuideDistance"></span></span>`;
  root.innerHTML=`<div id="ferryShade"></div>
    <section>
      <div class="logTitle"><span class="logSeal" lang="zh" aria-hidden="true"></span>
        <div><header></header><strong id="ferryTarget"></strong></div>
      </div>
      <div id="ferryObjective" aria-live="polite"></div>
      <button type="button" id="ferryGuideToggle" aria-controls="ferryDirection" aria-pressed="true">
        <span id="ferryDirection" class="logCue"><strong class="logSR"></strong>${cue}</span>
        <span class="logOff" data-word="chartOff"></span><kbd>I</kbd>
      </button>
    </section>
    <div id="ferryLesson" hidden>
      <span><kbd>WASD</kbd> <span data-word="chartWalk"></span></span>
      <span data-word="chartLook"></span>
      <span><kbd>E</kbd> <span data-word="chartInteract"></span></span>
    </div>
    <i id="ferryAim"></i><div id="ferryPrompt"></div><div id="ferryCaption" aria-live="polite"></div>
    <div id="ferryBreath"></div>
    <aside id="ferryChart" hidden>
      <div class="logPaper">
        <div class="chartViewport">
          <canvas aria-hidden="true"></canvas>
          <div class="chartScope" hidden>
            <button type="button" data-scope="local" aria-pressed="true" data-word="chartLocal"></button>
            <button type="button" data-scope="all" aria-pressed="false" data-word="chartAll"></button>
          </div>
        </div>
        <div id="ferryChartDetails">
          <div class="logEntry">
            <span class="logSeal" lang="zh" aria-hidden="true"></span>
            <div class="watchTitle"></div><h2></h2>
            <div class="chartTask"></div><ul class="chartOtherTasks" hidden></ul>
          </div>
          <div class="logCue" role="status">${cue}</div>
          <div class="logRiver" aria-hidden="true"></div>
          <div class="logFoot">
            <div class="logLegend">
              <span><i aria-hidden="true">➤</i><span class="chartHere"></span></span>
              <span><i aria-hidden="true">◈</i><span data-word="chartPin"></span></span>
              <span><i aria-hidden="true">◿</i><span data-word="chartOpen"></span></span>
              <span><i aria-hidden="true">⊗</i><span data-word="chartShut"></span></span>
            </div>
            <div class="logActions">
              <button type="button" id="ferryMapToggle" aria-controls="ferryChartDetails" aria-expanded="false">
                <span class="logMiniLabel" data-word="chartMap"></span>
                <span class="logBack" data-word="chartBack"></span> <kbd>M</kbd>
              </button>
              <button type="button" class="logIndex" aria-controls="logPages" aria-expanded="false" data-word="chartIndex"></button>
              <button type="button" class="logDirections" aria-pressed="true"><kbd>I</kbd> <span data-word="chartGuide"></span></button>
            </div>
          </div>
        </div>
        <div id="logPages" hidden>
          <div><b data-word="chartHere"></b> · <span class="indexHere"></span></div>
          <div><b data-word="chartDestination"></b> · <span class="chartTo"></span></div>
          <h3 data-word="chartRooms"></h3><ol class="chartRooms"></ol>
          <div class="logLinks" role="status"></div>
          <h3 data-word="chartJournal"></h3><p></p>
        </div>
      </div>
      <div class="logRod"></div><div class="logRod right"></div>
    </aside>

    <div id="ferryContinue" hidden><article><h2></h2><button></button><button></button></article></div>`;
  document.body.append(root);
  const [title,objective,aim,prompt,caption,shade,continueBox,breath]=['header','#ferryObjective','#ferryAim',
    '#ferryPrompt','#ferryCaption','#ferryShade','#ferryContinue','#ferryBreath'].map(q=>root.querySelector(q));
  const controls=document.getElementById('ctrlList'),previous=controls.innerHTML;
  const [resume,fresh]=continueBox.querySelectorAll('button');
  const chart=wayfinding(root,api.KEY,text);
  let due=0,now=0,decision=false,chapter=0,language,aimUntil=0,lastRoom;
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

    const g=goal(s);
    const key=!sim.connected?'link':s.lost?'lost':down?'down':hide?'hideIn':onboard?'aboard':g.key;
    const line=text(key);
    if(objective.textContent!==line)objective.textContent=line;
    if(key!==g.key)title.textContent=lastRoom?text(lastRoom.id):'';
    chart.update(s,pose,lastRoom,g,item,now,!!lastRoom&&key===g.key&&view.travel<.02);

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
