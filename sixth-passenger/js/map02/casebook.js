import {evidenceDesk} from './testimony.js';
import {jobs,pages} from './passages.js';
// Contact-print coordinates, in percent. The original image remains visible around the glass.
const proofs={
  breath:[[44.8,66.1,7.9,6],[84.6,70.8,10,12]],
  pattern:[[56,29.4,6.2,10],[24.4,56.1,6.4,10],[43.2,65.2,8.4,22]],
  rope:[[28.1,59,8.2,8],[49.8,31.8,6.6,12.4]],
  wages:[[30.7,68.2,9.8,6],[61.4,67.4,8.4,13.6],[82.6,76.5,8.6,11]],
  comb:[[32.2,40.6,6,9],[74.1,56.7,16,11.8]],
  badge:[[33.2,41.5,8.1,13.2],[70.5,29.4,8.5,6.4],[29.2,76.6,14.1,7]],
  tow:[[25.6,70.9,10,5.7],[35.7,36.5,7,9.3],[81.8,61.4,9.1,12]]
};
const response={drawer:'drawerOpens',heat:'warmInk',stele:'smokeThree',binding:'freed',gather:'foundBadge',gatework:'mended',wheel:'clearWater',river:'d_river'};
const reference={drawer:'warmed',mirror:'portrait',binding:'weft',stele:'oath',gather:'locker',gatework:'tow',wheel:'wheel',eyes:'pattern',restore:'badge',river:'handle'};
const details={
  drawer:[...'安舟红山工客月水米'].map((v,i)=>[v,28.6+(i%3)*20.4,25+Math.floor(i/3)*22,18,19]),
  binding:[['lf',31.6,68,10,12],['rf',66.2,68,10,12],['ls',27.4,23.1,10,12],['rs',70.2,23.1,10,12],
    ['lc',29.1,49.2,10,12],['rc',68.2,49.2,10,12]],
  stele:[['short',44,29,5.2,29],['middle',49.06,27.2,4.8,31],['long',54.2,25,5.2,33]],
  gather:[['shoe',39,50.6,16,24],['beads',41.2,27.9,23,19],['comb',67.5,34.9,23,25],['bangle',55.6,52.4,15,24],['brass',70,64,17,24]],
  gatework:[['pin',42.8,85,26,10],['axle',49.7,43.6,14,20]],
  river:[['bell',48.9,48,32,42]]
};
export function casebook(text,send,release,sound){
  const root=document.createElement('section');
  root.id='ferryStudy';root.hidden=true;
  root.innerHTML=`<article><figure></figure><aside><header></header><h2></h2><p></p>
  <output id="caseHint" aria-live="polite"></output>
  <footer><button id="caseSpecial" class="action"></button><button id="caseClose"></button></footer></aside></article>`;
  document.body.append(root);
  const [fig,label,title,story,hint,special,close]=['figure','header','h2','p','output','#caseSpecial','#caseClose'].map(q=>root.querySelector(q));
  let id='',job,cache='',selected='',state,live=false,down=false,pressed=0,advice=0,mask,attempted=new Set();
  const url=key=>'url("assets/map02/archive/'+key+'.webp")';
  const move=val=>{if(live)send('mark',id,String(val));};
  function quit(){if(id)send('close',id);}
  const add=(tag,cls)=>{
    const o=document.createElement(tag);o.className=cls;fig.append(o);return o;
  };
  const put=(o,x,y)=>{o.style.left=x+'%';o.style.top=y+'%';return o;};
  function button(cls,key,x,y,click){
    const o=put(add('button',cls),x,y);
    o.dataset.mark=key;o.setAttribute('aria-label',text('a_'+id));o.onclick=()=>click(key,o);return o;
  }
  function region(ev){
    const rect=fig.getBoundingClientRect();
    return [(ev.clientX-rect.left)/rect.width,(ev.clientY-rect.top)/rect.height];
  }
  let glass=null,focusAt=null,bandage=null;
  function magnify(x,y){
    if(!glass)return;
    const u=Math.max(0,Math.min(100,x)),v=Math.max(0,Math.min(100,y));
    focusAt=[u,v];
    put(glass,u,v);
    // Keep the detected point under the optical axis even next to a page edge.
    glass.style.setProperty('--cx',u+'%');glass.style.setProperty('--cy',v+'%');
    glass.firstChild.style.transform='translate('+(-u)+'%,'+(-v)+'%)';
    glass.hidden=false;
  }
  function expose(x,y){
    const coords=proofs[id],trace=state.trials[id]?.trace||[],seq=jobs[id][1].split(' ');
    const i=coords.findIndex(([u,v,a,b])=>((x-u)/a)**2+((y-v)/b)**2<=1);
    magnify(x,y);
    if(i>=0&&trace.includes(seq[i])){sound.cue('fold',null,.069,1.04);return;}
    move(seq[i]||'other');
  }
  function buildGlass(trace,plate){
    const areas=proofs[id];
    for(let i=0;i<trace.length;i++){
      const [x,y,w,h]=areas[i],ring=put(add('i','graphite'),x,y);
      ring.style.width=(w*1.56)+'%';ring.style.height=(h*1.61)+'%';
      ring.style.setProperty('--lean',(i%2?8:-12)+'deg');
    }
    if(!live)return;
    const n=trace.length,[x,y,w,h]=areas[n];
    if(state.trials[id]?.misses>=2){
      bandage=put(add('i','witnessGlint'),x,y);
      bandage.style.width=(w*1.8)+'%';bandage.style.height=(h*1.8)+'%';
    }
    glass=add('span','loupe');glass.hidden=true;
    const magnified=document.createElement('i');
    magnified.style.backgroundImage=url(plate);glass.append(magnified);
    if(focusAt)magnify(...focusAt);
  }
  fig.onpointerleave=()=>{if(glass)glass.hidden=true;focusAt=null;};
  function wipe(ev){
    if(!live||job!=='wipe')return;
    const [x,y]=region(ev),[left,top,width,height]=band();
    const n=Math.floor((x*100-left)*10/width);
    if(n<0||n>=10||y*100<top-4||y*100>top+height+4||attempted.has(n))return;
    attempted.add(n);move(n);
    if(n%3===1)sound.cue('ink',null,.134);
  }
  const band=()=>id==='heat'?[34,54,21,13]:id==='ledger'?[8,75,84,10.6]:[57,52,36,19];
  function action(ev){
    if(!live)return;
    if(job==='expose'){const [x,y]=region(ev);expose(100*x,100*y);return;}
    if(job==='wipe'){wipe(ev);return;}
    if(job==='hold'){pressed=performance.now();sound.cue('burn',null,.283);return;}
    if(job==='pull'){
      const [x,y]=region(ev);
      const ok=id==='contract'?x>.21&&x<.46&&y>.665&&y<.966:ev.target.dataset.mark==='blue';
      if(ok){pressed=performance.now();sound.cue('fold',null,.186);}else wrong();
    }
    if(job==='pick'||job==='dot'){
      const [x,y]=region(ev);
      if(id==='tag'&&x>.787&&x<.968&&y>.116&&y<.86)move(6);
      else if(id==='portrait'&&x>.393&&x<.594&&y>.13&&y<.822)move('pilot');
      else if(id==='mirror'&&Math.hypot((x-.591)*1.29,y-.326)<.075)move('sixth');
      else if(id==='eyes'&&Math.hypot((x-(x<.5?.408:.592))*1.33,y-.455)<.081)move(x<.5?'left':'right');
      else wrong();
    }
  }
  function finishTouch(){
    // A delayed animation frame must not undo a completed press.
    if(pressed&&job==='hold'&&performance.now()-pressed>=1260)move('ash');
    if(pressed&&job==='pull')move(id==='contract'?'seal':'blue');
    pressed=0;down=false;
  }
  fig.onpointerdown=e=>{
    if(e.button!==0||!live||root.dataset.witness)return;
    down=true;
    if(['wipe','hold','pull'].includes(job))fig.setPointerCapture?.(e.pointerId);
    action(e);
  };
  fig.onpointermove=e=>{
    if(glass&&live){const [x,y]=region(e);magnify(x*100,y*100);}
    else if(down)wipe(e);
  };
  fig.onpointerup=finishTouch;fig.onpointercancel=()=>{pressed=0;down=false;};
  close.onclick=quit;
  function wrong(){
    if(!id)return;
    hint.textContent=text(job==='expose'?'lensMiss':'try');hint.className='fail';advice=performance.now()+1090;
    sound.cue('ink',null,.127,.67);
  }
  function base(){
    label.textContent=['I','II','III','IV','V'][state.chapter-1]+'  /  '+text('c'+state.chapter);
    title.textContent=text('a_'+id);story.textContent=text('d_'+id);
    hint.className='';advice=0;
    const help=state.trials[id]?.misses>=2&&['pigment','eyes','offering','binding','stele','drawer','restore','gatework','gather'].includes(id);
    hint.textContent=live&&jobs[id]&&job!=='choice'?text((help?'h_':'p_')+id):live?'':text(response[id]||'correct');
    if(job==='expose'&&live){
      const n=state.trials[id]?.trace?.length||0;
      story.textContent=text('n_'+id+n);hint.textContent=text('p_'+id+(n||''));
      if(state.trials[id]?.misses>=2)hint.textContent+=' '+text('lensNext');
      label.textContent+='   ·   '+(n+1)+' / '+proofs[id].length;
    }else if(job==='expose'){
      hint.textContent=text('lensTrail')+'   '+proofs[id].length+' / '+proofs[id].length;
    }
    close.innerHTML='<kbd>E</kbd>';close.append(text(job==='choice'?'turnBack':'close'));
  }
  function paint(){
    delete root.dataset.witness;
    glass=null;bandage=null;
    fig.replaceChildren();fig.classList.remove('comparing');special.hidden=true;mask=null;
    special.onkeydown=special.onkeyup=special.onblur=null;
    special.onpointerdown=special.onpointerup=special.onpointercancel=special.onpointerleave=special.onclick=null;
    const plate=id==='heat'&&!live?'warmed':id==='restore'&&!live?'restore':id==='burn'&&!live?'burn':pages[id];
    fig.style.backgroundImage=url(plate);
    fig.style.cursor=live&&job!=='swap'?'crosshair':'auto';
    base();
    const trial=state.trials[id],trace=trial?.trace||[];
    if(!live&&evidenceDesk({fig,root,label,title,story,hint,close},state,id,text,send))return;
    if(!live&&id==='contract'&&state.flags.witnessPaid)hint.textContent=text('w_contract');
    if(job==='expose'){buildGlass(trace,plate);return;}
    if(id==='rubbing')put(add('span','rubbing'),57.1,52.1).textContent='沈玉娘';
    if(id==='eyes')for(const eye of trace)put(add('span','drop'),eye==='left'?40.8:59.2,45.5);
    if(!live){
      if(!response[id]&&!['eyes','portrait','mirror','burn','contract'].includes(id))add('span','stamp').textContent='已验';
      return;
    }
    if(reference[id]){
      special.hidden=false;special.textContent=text('compare');
      const ref=reference[id];
      const compare=()=>{
        if(!live)return;
        fig.classList.add('comparing');fig.style.backgroundImage=url(ref);
        story.textContent=text(ref==='warmed'?'warmInk':ref==='handle'?'d_river':ref==='wheel'?'turnWheel':'d_'+ref);
        sound.cue('fold',null,.1,.93);
      };
      const restore=()=>{fig.classList.remove('comparing');fig.style.backgroundImage=url(plate);story.textContent=text('d_'+id);};
      special.onpointerdown=compare;special.onpointerup=special.onpointerleave=special.onpointercancel=restore;
      special.onkeydown=e=>{if(e.key==='Enter')compare();};special.onkeyup=special.onblur=restore;
    }
    if(job==='touch'){
      for(const [key,x,y,w,h] of details[id]){
        const o=button('inspect',key,x,y,move);
        o.style.width=w+'%';o.style.height=h+'%';
        o.setAttribute('aria-label',id==='drawer'?key:text('a_'+id)+' '+(1+details[id].findIndex(v=>v[0]===key)));
        if(trace.includes(key)){o.classList.add('inked');o.disabled=true;}
      }
    }
    if(job==='swap'){
      const arrangement=trial?.order||'dbeac';
      fig.style.backgroundImage='none';
      [...arrangement].forEach((letter,j)=>{
        const o=button('part',String(j),j*20,0,(key,current)=>{
          if(selected!==''){
            if(selected!==key){move(selected+key);sound.cue('fold',null,.187);}
            for(const x of fig.children)x.classList.remove('lifted');
            selected='';return;
          }
          selected=key;current.classList.add('lifted');sound.cue('fold',null,.143,1.26);
        });
        o.style.backgroundImage=url('invoice');o.style.backgroundPosition=(letter.charCodeAt(0)-97)*25+'% 0';
      });
    }else if(job==='wipe'){
      const [left,top,width,height]=band();
      for(let i=0;i<10;i++){
        if(id==='heat'){
          if(trace.includes(String(i))){
            const o=add('span','cleared');
            o.style.backgroundImage=url('warmed');
            o.style.clipPath='inset(50% '+(100-left-width*.1*(i+1)-.13)+'% 30% '+(left+width*.1*i-.13)+'%)';
          }
          continue;
        }
        if(trace.includes(String(i)))continue;
        const o=put(add('i','soot'),left+i*width*.1,top);
        o.style.width=width*.105+'%';o.style.height=height+'%';
        o.style.backgroundPosition=(left+i*11)+'% 56%';
      }
    }else if(job==='items'){
      jobs[id][2].split(' ').forEach((key,j)=>{
        const o=button('packet',key,17+22*(j%2),id==='pigment'?45+22*Math.floor(j/2):id==='restore'?35+j*13:74,move);
        o.textContent=id==='restore'?key:text(key);o.setAttribute('aria-label',o.textContent);
        if(trace.includes(key))o.classList.add('done');
      });
    }else if(job==='knots'){
      for(const [key,x] of [['west',8],['east',40]]){
        const o=button('knots',key,x,67,move);o.textContent=text(key);
        if(trace.includes(key))o.classList.add('done');
      }
    }else if(job==='pull'){
      if(id==='cloak')button('seam','blue',10,61,()=>{});
      else{
        const seal=button('hit','seal',24,71,()=>{});
        seal.style.width='17%';seal.style.height='24%';seal.style.opacity='.78';seal.style.cursor='grab';
      }
    }else if(job==='turn'){
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        const o=button('inspect rivet',String(j),49+24.1*Math.sin(a),46.9-32.1*Math.cos(a),move);
        o.setAttribute('aria-label',text('a_wheel')+' '+(j+1));
        if(j===trace.length)o.classList.add('next');
        if(trace.includes(String(j))){o.classList.add('inked');o.disabled=true;}
      }
    }else if(job==='hold')mask=add('i','scar');
    else if(job==='choice'){
      special.hidden=false;special.textContent=text('debtor');special.onclick=()=>move('debt');
    }
  }
  function show(next){
    glass=null;focusAt=null;bandage=null;
    release();id=next||'';cache='';pressed=0;attempted.clear();selected='';down=false;advice=0;
    root.hidden=!id;root.dataset.id=id;root.setAttribute('role','dialog');
    if(!id){delete root.dataset.witness;fig.replaceChildren();fig.style.backgroundImage='';return;}
    if(document.pointerLockElement)document.exitPointerLock?.();
    sound.cue('fold',null,.25);job=jobs[id]?.[0]||'read';
  }
  function update(s,next){
    state=s;if(next!==id)show(next);
    if(!id)return;
    live=!s.flags[id];
    const record=s.trials[id],stamp=id+'|'+live+'|'+(record?.rev||0)+'|'+!!s.flags.witnessPaid+'|'+document.documentElement.lang;
    if(cache!==stamp){cache=stamp;paint();}
    if(advice&&performance.now()>advice)base();
    if(mask&&live){
      const value=pressed?Math.min(1,(performance.now()-pressed)/1260):0;
      mask.style.height=value*100+'%';
      if(value>=1){pressed=0;move('ash');}
    }
  }
  return {get id(){return id;},update,wrong,quit,dispose:()=>root.remove()};
}
