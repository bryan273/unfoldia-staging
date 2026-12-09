const temporalModes={rewind:'past',now:'present',future:'future'};
const curated={rewind:['career','masters','ex_return','aging_parents','buy_rent','gap_reset'],future:['freelance_leap','parttime_mba','tier1_home','childfree_kids','bootstrap_vc','digital_nomad']};
const dataLang=()=>['en','zh','vi'].includes(language)?language:'en';
const worldUrl=(mode,id)=>'#/world1/'+mode+'/'+encodeURIComponent(id);
const temporalCategories={
  education:['masters','parttime_mba','gap_reset','double_major','phd_work','civil_exam'],
  relocation:['tier1_home','ldr_move','career'],
  relationships:['ex_return','emotional_gap','love_money','elan_split_bet','jaycent_elyssa'],
  family:['aging_parents','childfree_kids','family_support','inlaw_boundary'],
  housing:['buy_rent','debt_payoff','roommate_solo'],
  enterprise:['bootstrap_vc','brick_cafe','startup','cofounder_split','sam_board_coup'],
  lifestyle:['late_bloom','digital_nomad']
};
function timelineLibrary(catalog){
  catalog=catalog.map(c=>({...c,topic:Object.keys(temporalCategories).find(key=>temporalCategories[key].includes(c.id))||'work'}));
  return [...catalog.map(c=>({...c,mode:'now'})),...Object.entries(curated).flatMap(([mode,ids])=>ids.map(id=>({...catalog.find(c=>c.id===id),mode,minutes:mode==='rewind'?4:6})))];
}
function temporalNode(parent,tag,content,attrs={}){
  const node=document.createElement(tag);
  if(content!=null)node.textContent=stripEmDash(localTimeText(content));
  Object.assign(node,attrs);parent.append(node);return node;
}
const T=temporalNode;
function action(parent,label,click){return T(parent,'button',label,{onclick:click});}
function field(parent,title,values){
  const select=T(T(parent,'label',title),'select');
  values.forEach(([value,label])=>T(select,'option',label,{value}));
  return select;
}
function group(parent,title){const box=T(parent,'article');T(box,'h3',title);return box;}
function timeLibraryUI(root,cards,initial){
  T(root,'h1',rt('world1'));T(T(root,'h2'),'a',rt('library'),{href:'#/world1/library'});
  const filters=T(root,'div'), search=T(filters,'input',null,{type:'search',placeholder:rt('search')});
  const all=[['',rt('all')]],mode=field(filters,rt('world1'),all.concat(Object.entries(temporalModes).map(([m,k])=>[m,rt(k)])));
  mode.value=initial||'';
  const cat=field(filters,'Category',all.concat([...new Set(cards.map(c=>c.topic))].map(v=>[v,rt('topic_'+v)])));
  const duration=field(filters,'Play time',all.concat([['short','≤ 6 min'],['long','> 6 min']]));
  const evidence=field(filters,'Evidence',all.concat(['sourced','template'].map(k=>[k,rt(k)])));
  const saved=T(T(filters,'label',rt('bookmarks')),'input',null,{type:'checkbox'});
  const custom=T(root,'div',null,{className:'chips'});
  Object.entries(temporalModes).forEach(([m,k])=>T(custom,'a',rt('customMoment')+' · '+rt(k),{href:worldUrl(m,'custom')}));
  const list=T(root,'div',null,{className:'features'});
  function draw(){
    list.replaceChildren();
    for(const c of cards){
      const id=c.mode+'/'+c.id,marked=state().bookmarks?.[id],source=c.mode==='now'?'sourced':'template';
      if((mode.value&&mode.value!==c.mode)||(cat.value&&cat.value!==c.topic)||(duration.value&&duration.value!==(c.minutes<=6?'short':'long'))||(evidence.value&&evidence.value!==source)||(saved.checked&&!marked)||!(c.title+' '+c.category+' '+rt('topic_'+c.topic)).toLocaleLowerCase().includes(search.value.toLocaleLowerCase()))continue;
      const box=T(list,'article',null,{className:'feature'});
      T(box,'small',rt(temporalModes[c.mode])+' · '+c.minutes+' min · '+rt(source));
      T(T(box,'h3'),'a',c.title,{href:worldUrl(c.mode,c.id)});
      action(box,marked?'★':'☆',()=>{temporalSave(uid,'bookmarks',id,marked?null:c);draw();}).setAttribute('aria-label',rt('bookmarks')+' '+c.title);
    }
  }
  filters.oninput=draw;draw();
}
function sensitivity(values,lane,horizon){
  const weights=[[1,2,3],[3,2,1],[2,3,1]][lane];
  // A longer experiment places more weight on sustained energy and available support.
  weights[1]+=horizon/10;
  weights[2]+=horizon/5;
  const score=values.reduce((sum,v,i)=>sum+v*weights[i],0)/weights.reduce((sum,w)=>sum+w,0);
  return {score:Number(score.toFixed(2)),weak:weights.reduce((weak,w,i)=>(10-values[i])*w>(10-values[weak])*weights[weak]?i:weak,0),strained:score<4+horizon/10};
}
async function temporalRoute(sub,id){
  main.innerHTML='<div class="wrap temporal"></div>';
  const root=main.firstChild, mode=Object.hasOwn(temporalModes,sub)?sub:null;
  try{
    const base='static/data/'+dataLang()+'/';
    const read=async name=>{const r=await fetch(base+name+'.json');if(!r.ok)throw Error();return r.json();};
    const cards=timelineLibrary(await read('index'));
    if(!root.isConnected)return;
    if(!mode||!id||(!cards.some(c=>c.id===id&&c.mode===mode)&&id!=='custom')){
      timeLibraryUI(root,cards,mode||Object.keys(temporalModes).find(k=>temporalModes[k]===sub));return;
    }
    const custom=id==='custom';
    const c=custom?null:await read(id);if(!root.isConnected)return;
    let title=c?.title||rt('customMoment');
    T(root,'a',rt('library'),{href:'#/world1/library'});
    const heading=T(root,'h1',rt(temporalModes[mode]));
    const host=T(root,'div',null,{className:'stage timeline-stage '+mode});
    stage=new TemporalWorld01Stage3D(host,mode);
    const scene=stage, body=T(root,'section'), runId=crypto.randomUUID();
    document.body.dataset.wiWorld='w1-'+temporalModes[mode];
    function save(box,section,text,kind){
      action(box,rt('save')+' · '+rt(section),e=>{
        temporalSave(uid,section,runId,{mode,id,title,kind,text:typeof text==='function'?text():text,updatedAt:Date.now()});
        e.currentTarget.disabled=true;
      });
    }
    function reflection(box,key,subject){
      const d=T(box,'details');T(d,'summary',rt(key));T(d,'small',rt('imaginative'));
      const text=rt('imaginative')+'\n'+title+'\n'+subject;T(d,'p',text);save(d,'memories',text,key);
    }
    function launch(paths){
      heading.textContent=stripEmDash(title);
      const args={body,paths,scene,save,reflection,c,mode,question:title,cid:runId};
      if(mode==='now'&&c)presentMode(args);
      else if(mode==='future')futureMode(args);
      else if(mode==='rewind')rewindMode(args);
      else customNow(args);
    }
    if(!custom){launch(c.paths);return;}
    const entry=T(body,'form'),input=T(T(entry,'label',rt('customMoment')),'textarea',null,{required:true,maxLength:1600});
    const submit=T(entry,'button',rt('continue'));
    entry.onsubmit=async e=>{
      e.preventDefault();title=input.value.trim();if(!title)return;
      submit.disabled=true;input.readOnly=true;
      const request={cid:runId,question:title,lang:language};
      const intake=await temporalAI('intake',request);
      const response=intake?.halt?intake:await temporalAI('roads',{...request,stakes:intake?.stakes||''});
      if(!root.isConnected)return;
      body.replaceChildren();
      if(response?.halt){T(body,'p',crisisSupport[language],{role:'alert'});return;}
      const paths=Array.isArray(response)?response.filter(r=>r.t==='road'&&typeof r.title==='string'&&typeof r.summary==='string').map(r=>({title:r.title,summary:r.summary,best:[r.best],costs:[r.cost],assumptions:[r.assume]})):[];
      launch(paths.length>=2?paths:templatePaths());
    };
  }catch{if(root.isConnected){T(root,'p','Scenario unavailable.');action(root,rt('replay'),render);}}
}
function templatePaths(){
  const copy=customCopy[language];
  return [0,4,8].map(i=>({title:copy[i],summary:copy[i+1],best:[copy[i+1]],costs:[copy[i+2]],assumptions:[copy[i+3]]}));
}
function rewindMilestone(path,index){
  return [path.summary,path.assumptions?.[0],path.costs?.[0],path.best?.[0]][index]||path.summary;
}
function rewindMode({body,paths,c,scene,save,reflection}){
  const orig=paths[0],context=group(body,'Decision Context');
  const milestones=new Map();
  if(c){
    for(const path of paths){
      const engine=window.WhatIfEngine;
      let run=engine.startRun(c,path.id,{}, {seed:27});
      const snapshots=[path.summary];
      while(run.status==='active'&&snapshots.length<4){
        const choice=engine.visibleChoices(c,run)[0];
        run=engine.choose(c,run,choice.id);
        const consequence=run.history.at(-1);
        snapshots.push([choice.label,consequence?.outcomeText||choice.tradeoff].filter(Boolean).join(' → '));
      }
      milestones.set(path,snapshots);
    }
  }
  [c?.question||orig.summary,orig.assumptions?.[0],orig.costs?.[0]].forEach((v,i)=>{
    const label=T(context,'label',rt(['known','unknown','constrained'][i]));
    if(c)T(label,'p',v);else T(label,'textarea',null,{value:v||''});
  });
  const select=field(body,rt('alternate'),paths.slice(1).map((p,i)=>[String(i+1),p.title]));
  const marks=['turning','year1','year3','today'], scrub=T(T(body,'label','Timeline Scrubber'),'input',null,{type:'range',min:0,max:3,value:0});
  const out=T(body,'section');
  function draw(){
    out.replaceChildren();const n=+scrub.value,alt=paths[+select.value];scene.amount=(n+1)/4;
    T(out,'h2',rt(marks[n]));
    const comparison=T(out,'div',null,{className:'features'});
    for(const [i,p] of [orig,alt].entries()){
      const box=group(comparison,rt(i?'alternate':'original')+' · '+p.title);
      T(box,'p',milestones.get(p)?.[n]||rewindMilestone(p,n));
      T(box,'small',['High confidence · stated context','Medium confidence · assumption','Low confidence · imagined consequence','Low confidence · imagined consequence'][n]);
    }
    const ledger=group(out,rt('ledger'));
    [alt.best?.[0],alt.costs?.[0],orig.best?.[0]].forEach((v,i)=>T(ledger,'p',rt(['gains','costs','hidden'][i])+' · '+v));
    save(out,'timelines',()=>context.innerText+'\n'+[...context.querySelectorAll('textarea')].map(el=>el.value).join('\n')+'\n'+out.innerText.split(rt('save'))[0]);
    reflection(out,'letter',rt('reflectionPath',{path:alt.title})+' '+alt.summary);
  }
  scrub.oninput=select.onchange=draw;draw();
}
function futureMode({body,paths,scene,reflection,save}){
  const horizon=field(body,'Projection horizon',[1,5,10].map(v=>[String(v),v+'Y']));
  const names=['Market / Execution Tailwind','Energy & Burnout Guard','Runway / Support Buffer'];
  const sliders=names.map(n=>{
    const label=T(body,'label',n),slider=T(label,'input',null,{type:'range',min:0,max:10,value:5});
    const value=T(label,'output',slider.value);slider.addEventListener('input',()=>value.value=slider.value);
    return slider;
  });
  const signals=group(body,rt('indicators'));
  [30,90,180].forEach(days=>T(T(signals,'label',days+'d · '+rt('signal'+days)),'input',null,{type:'checkbox'}));
  const out=T(body,'section');
  function draw(){
    out.replaceChildren();const values=sliders.map(s=>+s.value);
    scene.amount=values.reduce((a,b)=>a+b,0)/20;
    paths.slice(0,3).forEach((p,i)=>{
      const result=sensitivity(values,i,+horizon.value),box=group(out,localTimeText(['Conservative','Ambitious','Alternative'][i])+' · '+p.title);
      for(const year of [1,5,10].filter(y=>y<=+horizon.value)){
        const projected=sensitivity(values,i,year);
        T(box,'p',year+'Y · '+(projected.strained?p.costs?.[0]:year===1?p.summary:p.best?.[0]));
        T(box,'small',localTimeText(names[projected.weak])+' · '+values[projected.weak]+'/10');
      }
      T(box,'p',rt('must')+' · '+(p.assumptions?.[0]||p.summary));
      T(box,'small',localTimeText('Illustrative fit')+' '+result.score+'/10 · '+localTimeText(result.strained?'Bottleneck':'Monitor')+' · '+localTimeText(names[result.weak]));
    });
    save(out,'timelines',()=>horizon.value+'Y · '+values.join(' / ')+'\n'+out.innerText.split(rt('save'))[0]+'\n'+[...signals.querySelectorAll('input:checked')].map(el=>el.parentNode.textContent).join('\n'));reflection(out,'message',rt('reflectionHorizon',{years:horizon.value})+' '+paths[0].summary);
  }
  sliders.forEach(s=>s.oninput=draw);horizon.onchange=draw;draw();
}
function provenance(box,c){
  const d=T(box,'details');T(d,'summary','Evidence & provenance');
  T(d,'h3','Sourced Experience');
  const sources=T(d,'div');
  const seen=new Set();
  function cite(e){
    let url;try{url=new URL(e.source_url||e.url);}catch{return;}
    if(url.protocol!=='https:'||!/(^|\.)zhihu\.com$/i.test(url.hostname)||seen.has(url.href))return;
    seen.add(url.href);
    const item=T(sources,'p');
    T(item,'a',e.source_title||e.title||url.hostname,{href:url.href,target:'_blank',rel:'noopener noreferrer'});
    T(item,'small',' · '+[e.author_name||e.author,e.published_at||e.date].filter(Boolean).join(' · '));
    T(item,'span',' '+(e.excerpt||e.claim||''));
  }
  (c.evidence||[]).forEach(cite);
  function halt(result){
    if(!d.isConnected)return true;
    if(!result?.halt)return false;
    box.replaceChildren();T(box,'p',crisisSupport[language],{role:'alert'});return true;
  }
  if(window.WHATIF_AI&&window.WHATIF_AI!=='none'){
    action(d,rt('moreSources'),async e=>{
      const button=e.currentTarget;button.disabled=true;
      const response=await temporalAI('sources',{cid:c.id,lang:language,question:c.question,queries:c.queries});
      if(halt(response))return;
      (response?.items||[]).forEach(cite);button.disabled=false;
    });
    const form=T(d,'form'),question=T(T(form,'label',rt('askScene')),'input',null,{required:true,maxLength:1000});
    const submit=T(form,'button',rt('continue')),reply=T(form,'p');
    form.onsubmit=async event=>{
      event.preventDefault();submit.disabled=true;
      const response=await temporalAI('ask',{lang:language,question:question.value,scene:c.question,sources:(c.evidence||[]).map(e=>({title:e.source_title,url:e.source_url}))});
      if(halt(response))return;
      reply.textContent=stripEmDash(response?.answer?localTimeText('AI Synthesis')+' · '+response.answer:rt('unavailableAI'));
      submit.disabled=false;
    };
  }
  for(const [label,detail] of [['AI Synthesis',c.multiCaseSynthesis?.commonPatterns?.[0]?.pattern||localTimeText('No synthesis attached.')],['Reasoned Bridge',c.paths[0].assumptions?.[0]],['Hypothetical Scenario',c.question]])T(d,'p',localTimeText(label)+' · '+(detail||''));
}
function presentMode({body,c,paths,scene,save}){
  const E=window.WhatIfEngine;
  provenance(body,c);
  const setup=group(body,rt('inventory'));
  const goal=field(setup,rt('goals'),[['','Skip'],['immediate','Near-term stability'],['long_term','Long-term growth']]);
  const limit=field(setup,rt('limits'),[['','Skip'],['health_sleep','Health'],['family_time','Family time'],['financial_floor','Debt ceiling']]);
  const axes=['Financial runway','Time capacity','Human support','Capability','Energy/resilience','Flexibility'];
  const inventory=axes.map(a=>field(setup,a,[['','Skip'],['low','Low'],['medium','Medium'],['high','High']]));
  const play=T(body,'section');
  paths.forEach((p,i)=>action(play,p.title,()=>{
    const profile={gain:{horizon:goal.value},protect:{nonNegotiables:limit.value?[limit.value]:[]},have:{runwayBand:({low:'short',high:'long'})[inventory[0].value],networkStrength:({low:'limited',high:'strong'})[inventory[2].value]}};
    let run=E.startRun(c,p.id,profile,{seed:27});
    const axesMatch=[/cash|runway|money/,/time|capacity/,/support|trust|network/,/skill|capability/,/energy|wellbeing|resilience/,/flexibility|option/];
    inventory.forEach((input,index)=>{
      const indicator=c.indicators.find(item=>axesMatch[index].test(item.id));
      if(input.value&&indicator){
        const start=Math.max(0,Math.min(100,run.vars[indicator.id]+({low:-10,medium:0,high:10})[input.value]));
        run.vars[indicator.id]=run.startVars[indicator.id]=start;
      }
    });
    const map=[];setup.hidden=true;scene.target=(i-1)*1.4;
    function draw(){
      play.replaceChildren();
      if(map.length){const causal=group(play,'Causal Decision Map');map.forEach(x=>T(causal,'p',x));}
      if(run.status==='active'){
        const ev=E.currentEvent(c,run);T(play,'h2',ev.title);T(play,'p',ev.narrative);
        E.visibleChoices(c,run).forEach((opt,j)=>action(play,opt.label,()=>{
          run=E.choose(c,run,opt.id);scene.target=(j-1)*1.6+(map.length%2?.35:-.35);
          map.push(opt.label+' → '+(run.history.at(-1)?.outcomeText||opt.tradeoff||ev.title));draw();
        }));return;
      }
      const receipt=E.buildPriceReceipt(c,run,{lang:dataLang()}),box=group(play,rt('receipt'));
      const describe=xs=>(xs||[]).map(x=>x.explanation||x.label||x.description||x).join(' · ');
      const rows=[['Choice',p.title],['Date',new Date().toLocaleDateString(language)],[rt('gains'),describe(receipt.gain)],[rt('costs'),describe(receipt.pay)],['Opportunity costs',paths.find(other=>other!==p)?.best?.[0]],['Resources consumed / protected',c.indicators.map(ind=>ind.label+' '+(run.vars[ind.id]-run.startVars[ind.id])).join(' · ')],['Key risks',describe(receipt.risksRemaining)],['What makes it viable',p.assumptions?.[0]],['Neutral reflection',receipt.headline]];
      rows.forEach(([k,v])=>T(box,'p',localTimeText(k)+' · '+(v||p.summary)));save(play,'timelines',box.innerText);
    } draw();
  }));
}
function customNow({body,paths,scene,save,question,cid}){
  const box=group(body,'Hypothetical Scenario'), base={cid,lang:language,question};
  const guarded=response=>{
    if(!body.isConnected)return true;
    if(!response?.halt)return false;
    body.replaceChildren();T(body,'p',crisisSupport[language],{role:'alert'});return true;
  };
  paths.forEach((p,i)=>action(box,p.title,async()=>{
    const history=[];scene.target=i-1;
    async function round(){
      box.replaceChildren();T(box,'h3',p.title);
      const moment=await temporalAI('moment',{...base,title:p.title,summary:p.summary,n:history.length+1,story:history.join(' > ')});
      if(guarded(moment))return;
      T(box,'p',moment?.narrative||p.assumptions[0]);
      const choices=moment?.choices?.length>=2?moment.choices:[
        {label:customCopy[language][history.length?14:12],tradeoff:p.best[0]},
        {label:customCopy[language][history.length?15:13],tradeoff:p.costs[0]}];
      choices.forEach((option,j)=>action(box,option.label,async()=>{
        box.replaceChildren();history.push(option.label+' → '+(option.tradeoff||p.summary));scene.target=j-1+history.length*.4;
        if(history.length<3){await round();return;}
        const end=await temporalAI('conclude',{...base,road:p.title,story:history.join(' > ')});
        if(guarded(end))return;
        T(box,'h2',rt('receipt'));
        const other=paths.find(path=>path!==p);
        const rows=[['Choice',p.title],['Date',new Date().toLocaleDateString(language)],[rt('gains'),p.best[0]],
          [rt('costs'),p.costs[0]],['Opportunity costs',other.best[0]],['Resources consumed / protected',history.join(' · ')],
          ['Key risks',p.costs[0]],['What makes it viable',p.assumptions[0]],['Neutral reflection',end?.headline||p.summary]];
        rows.forEach(([label,value])=>T(box,'p',localTimeText(label)+' · '+(value||p.summary)));
        save(body,'timelines',box.innerText);
      }));
    }
    await round();
  }));
}
