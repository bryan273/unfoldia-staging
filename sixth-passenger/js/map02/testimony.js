// Two receipts, one till. Only the host accepts moves, and only from a
// crew member still looking at the physical book or badge.
export function canCompare(flags,key){
  return (key==='wages'||key==='badge')&&flags[key]&&flags.wages&&flags.stone&&flags.ledger;
}
export function weigh(s,key,value){
  const f=s.flags;
  if(!canCompare(f,key)||f.witnessPaid)return false;
  const r=s.trials[key]??={trace:[],rev:0};
  if(value==='paper'||value==='book'){
    const name=value==='paper'?'paperRead':'bookRead';
    if(r[name])return false;
    r[name]=true;
  }else if(!r.bookRead||!r.paperRead)return false;
  else if(value==='fare'){
    if(r.returned)return false;
    f.witnessMistake=r.returned=true;
  }else if(value==='pay'){
    f.witnessPaid=true;r.collected=true;
  }else return false;
  r.rev++;
  return true;
}
export function evidenceDesk(view,s,id,text,send) {
  const {fig,root,label,title,story,hint,close}=view;
  const trial=s.trials[id]||{};
  const f=s.flags;
  if(!canCompare(f,id))return false;
  if(id==='badge'&&f.witnessPaid&&!trial.collected){
    root.dataset.witness='echo';
    story.textContent=text('d_badge');
    hint.textContent=text(f.witnessMistake?'w_rethink':'w_echo');
    return false;
  }
  label.textContent=(id==='badge'?'IV':'III')+'  /  '+text('w_case');
  title.textContent=text('w_title');
  const el=(tag,cls,where,copy)=>{
    const node=document.createElement(tag);
    node.className=cls;
    if(copy)node.textContent=copy;
    where.append(node);return node;
  };
  const mark=(node,key)=>{
    node.type='button';
    node.dataset.weigh=key;
    node.onclick=()=>send('weigh',id,key);
  };
  const paid=f.witnessPaid;
  const open=trial.paperRead&&trial.bookRead;
  root.dataset.witness=paid?'paid':trial.returned?'returned':open?'weigh':'read';
  if(paid){
    if(id==='badge')fig.style.backgroundImage='url("assets/map02/archive/wages.webp")';
    story.textContent=text('w_paid');
    hint.textContent=text('w_stamp');
    const slip=el('div','wReceipt',fig);
    el('small','',slip,'陸   ·   '+text('w_anchor'));
    el('strong','',slip,'付六文   /   掌舵');
    el('i','',slip,'沈氏代收').lang='zh';
    el('span','wHand',fig).setAttribute('aria-hidden','true');
    return true;
  }
  fig.style.backgroundImage='none';
  const area=el('div','wDesk',fig);
  for(const [key,plate,read,body] of [['paper','news',trial.paperRead,'w_line'],['book','ledger',trial.bookRead,'w_sum']]){
    const note=el(read?'section':'button','wDoc '+key+(read?' opened':''),area);
    if(!read)mark(note,key);
    const image=el('div','wOriginal',note);
    image.style.backgroundImage='url("assets/map02/archive/'+plate+'.webp")';
    el('strong','',note,text('w_'+key));
    if(read)el('span','',note,text(body));
    else el('small','',note,text('w_fold')+'  ↗');
  }
  if(!open){
    story.textContent=text('d_'+id);
    hint.textContent=text(trial.paperRead||trial.bookRead?'w_one':'w_open');
  }else{
    story.textContent=text(trial.returned?'w_wrong':'w_voice');
    hint.textContent=text(trial.returned?'w_retry':'w_count');
    const coins=el('div','wCoins',area);
    coins.setAttribute('aria-label','6');
    for(let i=0;i<6;i++){
      const coin=el('i','',coins);
      coin.style.setProperty('--n',i);
      coin.setAttribute('aria-hidden','true');
    }
    for(const key of ['fare','pay']){
      const tray=el('button','wTray '+key,area);
      mark(tray,key);
      el('span','',tray,key==='fare'?'收':'付').lang='zh';
      el('strong','',tray,text('w_'+key));
      if(key==='fare'&&trial.returned)tray.disabled=true;
    }
  }
  close.innerHTML='<kbd>E</kbd>';close.append(text('w_put'));
  return true;
}
