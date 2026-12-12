import {template} from "./shell/scenes.js";
import {show} from "./shell/account.js";

const clone=structuredClone;
const E=window.WhatIfEngine;
export async function mountPractice(host,track,context) {
  const {t,signal,media,returnEl}=context;
  const dl=track==="dl";
  if(dl && !context.canPractice)throw Error("Episode reducer unavailable");
  const dialog=template("trial");
  const find=s=>dialog.querySelector(s),content=find(".trial-content"),output=find("output");
  const [back,replay,next]=dialog.querySelectorAll("footer button");
  const controller=new AbortController();
  const state={track,step:0,history:[],seed:73};
  let data={},cases,story,scenes,reducer,practice;
  find("h2").textContent=t(track);find("header span").textContent=t("practice");
  find("header button").textContent=t("skip");back.textContent=t("back");replay.textContent=t("replay");
  find("ol").ariaLabel=t("practice");
  host.append(dialog);
  const outlet=document.getElementById("wi3-outlet"),previous=outlet.dataset.view;
  outlet.dataset.view="practice";
  const close=show(dialog,context,returnEl,()=>{
    controller.abort();state.history.length=0;outlet.dataset.view=previous;
  });
  find("header button").onclick=close;
  replay.hidden=back.hidden=next.hidden=true;
  output.textContent=t("practice")+" …";
  try {
    if(dl){
      const catalogue=await import("./catalogue/packages.js");
      reducer=await import("./episode/reducer.js");
      story=clone(catalogue.getStory("sample_palace"));
      scenes=Object.fromEntries(story.chapters[0].scenes.map(s=>[s.sceneId,s]));
    } else {
      const lang=["zh","vi"].includes(context.lang)?context.lang:"en";
      cases=await Promise.all(["accounting_to_dev","inlaw_boundary"].map(async id=>{
        const res=await fetch(new URL("static/data/"+lang+"/"+id+".json",document.baseURI),{signal:controller.signal});
        if(!res.ok)throw Error();
        return res.json();
      }));
    }
    if(signal.aborted || controller.signal.aborted)return;
    replay.hidden=false;render();
  } catch { if(!controller.signal.aborted) output.textContent=t("unavailable"); }
  return close;

  function add(tag,text,fn) {
    const node=document.createElement(tag);node.textContent=text;
    if(fn)node.onclick=fn;
    content.append(node);return node;
  }
  function advance(patch={}) {
    state.history.push(clone(data));data={...data,...patch};render();
  }
  function render() {
    state.step=state.history.length;
    dialog.dataset.step=state.step;
    const progress=find("ol");progress.replaceChildren();
    for(let i=0;i<=state.step;i++){
      const li=document.createElement("li");li.ariaLabel=String(i+1);
      if(i===state.step)li.ariaCurrent="step";
      progress.append(li);
    }
    content.replaceChildren();content.scrollTop=0;output.textContent="";
    next.hidden=true;back.hidden=false;
    back.onclick=()=>{
      if(!state.step)return close();
      data=state.history.pop();
      if(practice){
        if(!data.snapshot)practice=null;
        else {
          practice.previous();
          if(state.step===4)practice.previous();
        }
      }
      render();
    };
    replay.onclick=()=>{practice=null;data={};state.history=[];render();};
    if(dl)palace();else temporal();
    if(state.step)(content.querySelector("button") || (next.hidden?back:next)).focus({preventScroll:true});
  }
  function proceed(fn,finish=false) {
    next.hidden=false;next.textContent=t(finish?"enter":"next");
    next.onclick=fn;
  }
  function finish(){
    // No preference write on a skipped, replayed or completed practice.
    close();context.navigate(dl?"#/dreamlife":"#/world1");
  }
  function plate(id,actor) {
    const picture=find("picture"),performers=find(".performers");
    picture.replaceChildren();performers.replaceChildren();
    for(const [box,key] of [[picture,id],[performers,actor]])if(key){
      const img=new Image();img.alt="";img.src=media.resolve(key).src;box.append(img);
    }
  }
  function temporal(){
    plate("shell.landing-real-side");
    if(!state.step){
      add("h3",t("explore"));
      for(const k of cases)add("button",k.title,()=>advance({k:clone(k),run:E.startRun(clone(k),"A",{},{seed:state.seed})}));
      return;
    }
    const {k,run,before}=data;
    if(!before){
      const event=E.currentEvent(k,run);
      add("h3",event.title);add("p",event.prompt||event.narrative);
      for(const choice of E.visibleChoices(k,run)){
        add("button",choice.label,()=>advance({before:run,run:E.choose(clone(k),clone(run),choice.id)})).dataset.choice=choice.id;
      }
      return;
    }
    const changes=k.indicators.filter(i=>run.vars[i.id]!==before.vars[i.id]);
    const line=i=>i.label+" "+before.vars[i.id]+" → "+run.vars[i.id];
    output.textContent="Partial simulation · Illustrative indices";
    if(state.step===2){
      add("h3",t("practice"));
      for(const i of changes)add("p",line(i)).dataset.indicator=i.id;
      proceed(()=>advance());return;
    }
    const bill=E.buildPriceReceipt(k,clone(run));
    for(const [key,positive] of [["gain",true],["pay",false]]){
      const rows=changes.filter(i=>(run.vars[i.id]>before.vars[i.id])===positive);
      add("p",t(key)+" · "+(rows.map(line).join(", ") || bill[key][0]?.label || "0"));
    }
    add("p",t("risk")+" · "+(bill.risksRemaining[0]?.label||bill.estimateDisclaimer));
    proceed(finish,true);
  }
  function cast(portraitId) {
    if(reducer.practiceAdapter){
      practice=reducer.practiceAdapter(story,{portraitId});
      advance({snapshot:practice.read()});
    } else {
      // Earlier practice ports accept the projected scene directly.
      advance({snapshot:{storyId:story.id,chapterId:"ch1",portraitId,sceneId:"arrival",inventory:[]}});
    }
  }
  function decide(choice) {
    try {
      if(practice){
        // One trial screen combines the witness reaction and the hearing choice.
        if(practice.read().sceneId==="witness")practice.step();
        advance({snapshot:practice.step(choice)});
        return;
      }
      const action=state.step===3?{type:"choose",id:choice}:
        choice==="inspect"?{type:"inspect",id:choice}:{type:"advance"};
      const result=reducer.reduceEpisode(story,clone(data.snapshot),action);
      if(!result?.event || !result.state || !scenes[result.state.sceneId])throw Error();
      advance({snapshot:result.state});
    } catch { output.textContent=t("unavailable"); }
  }
  function palace() {
    const {snapshot}=data;
    const scene=scenes[snapshot?.sceneId||"arrival"];
    const actor="samples.sample_palace.npc.witness0.";
    let expression;
    if(state.step===3)expression=snapshot.inventory.includes("clue")?"surprised":"guarded";
    if(state.step===4)expression=scene.sceneId==="testify"?"determined":"conflicted";
    if(expression){
      try { media.resolve(actor+expression); }
      catch {
        expression="neutral";
        output.textContent="Neutral portrait shown. The reaction art is awaiting review.";
      }
    }
    plate(scene.assetManifest.background,expression?actor+expression:null);
    if(!state.step){
      add("h3",story.title);
      for(const p of story.portraitOptions){
        const b=add("button",p.label,()=>cast(p.id));
        b.dataset.portrait=p.id;
        const img=new Image();img.src=media.resolve(p.src,"sm").src;img.alt="";b.prepend(img);
      }
    } else if(state.step===1){
      add("p",scene.beats[0].text);proceed(()=>decide());
    } else if(state.step===2){
      add("p",scene.beats[0].text);
      add("button","Inspect",()=>decide("inspect"));
      add("button","Move on",()=>decide("move"));
    } else if(state.step===3){
      add("p",scene.beats[snapshot.inventory.includes("clue")?0:1].text);
      for(const c of scenes.hearing.choices.slice(0,2))add("button",c.label,()=>decide(c.id));
    } else {
      add("p",scene.beats[0].text);
      add("p",snapshot.relationships.witness0.trust?"Trust grew through testimony.":"Negotiation earned respect.");
      output.textContent="Practice never uses a free chapter.";
      proceed(finish,true);
    }
  }
}
