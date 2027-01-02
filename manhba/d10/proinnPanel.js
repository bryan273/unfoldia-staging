import {guests} from './proguests.js'
import {copy} from './proinnWords.js'
import {options,price,dishes} from './proshift.js'

export function innView(s,lang){
 const idx=['vi','id','en','zh-CN'].indexOf(lang)
 const t=key=>(copy[key]??key).split('|')[idx]
 const p=s.phase,g=s.guest,r=s.recipe,c=guests[g],d=dishes[r]
 const day=lang==='zh-CN'?t('day').replace('{n}',s.day):t('day')+' '+s.day
 const name=i=>t(guests[i].name)
 const balances=['cash','merit','stone'].map(k=>t(k)+'\u00a0'+s[k]).join('  ·  ')
 const inventory=s.pantry.map((n,i)=>t('item'+i)+' × '+n).join('  ·  ')
 const dish=i=>t('dish'+i)+'  ·  '+t('item'+i)
 const bill=t('cash')+' +'+s.earned+' / −'+s.spent+'   ·   '+t('stone')+' +'+s.stoneIn+' / −'+s.stoneOut+'   ·   '+t('merit')+' +'+s.meritIn
 const install=k=>t(k)+'  ·  5 '+t('cash')+' + 1 '+t('stone')
 const loop=c&&s.visiting
 const earlier=s.last[g]
 const returnLine=loop&&(earlier==='rested'?t('waitedBack'):earlier==='served'&&g===1?t(c.again):t(c.back))
 const guestLabel=i=>name(i)+'  ·  '+t(guests[i].title)+(s.visits[i]?'  /  '+t('returning'):'')
 function label(a){
  if(a==='guess')return t(c.question)
  if(a==='hear')return t(c.answer)
  if(a==='shelf'||a==='hearth')return install(a)
  const i=Number(a.slice(-1)),k=a.slice(0,-1)
  switch(k){
   case 'guest':return guestLabel(i)
   case 'ingredient':return t('item'+i)+'  × '+s.pantry[i]
   case 'dish':return dish(i)
   case 'pick':return t(k)+' '+t('item'+i)+'  +'+(s.upgrades[0]?2:1)
   case 'buy':return t(k)+' '+t('item'+i)+'  −'+price(s,i)
   case 'sell':return t(k)+' '+t('item'+i)+'  +1'
   default:return t(a)
  }
 }
 const title=({plan:'recipe',pot:'recipe',taste:'recipe'})[p]||p
 let heading=copy[title]?t(title):c?name(g):t('morning')
 const lines=[]
 const entry=x=>lines.push(x)
 switch(p){
 case 'morning':entry(t('intro'));break
 case 'choose':entry(t('chooseHint'));break
 case 'welcome':entry(returnLine||t(c.title));break
 case 'listen':entry(t(c.listen));break
 case 'consent':case 'tool':entry(t(c.permit));break
 case 'rest':entry(t('restText'));break
 case 'clue':entry(t(c.clue));break
 case 'wish':case 'recipe':entry(t(c.wish));break
 case 'measure':heading=t('dish'+r);entry(t('measureHint'));break
 case 'plan':case 'pot':case 'taste':
  heading=dish(r)
  entry(t('turns')+' '+s.turns+' / '+d.turns+'   ·   '+t('heat'+d.heat))
  if(p==='plan')entry(inventory)
  break
 case 'garden':case 'market':case 'supply':
  if(r>=0)entry(dish(r))
  entry(inventory);entry(t(p+'Hint'));break
 case 'refusal':entry(t(c.refuse));break
 case 'result':entry(s.outcome==='served'?t(c.end):t(s.outcome));break
 case 'accounts':case 'summary':
  entry(name(g)+'  ·  '+t(s.outcome));entry(bill)
  if(p==='summary')entry(t('tomorrow'))
  break
 case 'rooms':
  for(const [i,k] of ['shelf','hearth'].entries())entry(t(k)+'  ·  '+(s.upgrades[i]?t('built'):t(k+'Hint')))
  break
 case 'hearth':case 'shelf':entry(install(p));entry(t(p+'Hint'));break
 case 'trade':heading=t('dish'+r);entry(t('copyTerms'));break
 default:throw Error('Unknown shift phase '+p)
 }
 const note=s.feedback?label(s.feedback):''
 const buttons=options(s).filter(id=>id!=='stir'&&!(id==='swirl'&&s.turns===d?.turns)).map(id=>({id,text:label(id)}))
 return {day,balances,heading,lines,note,buttons,revision:s.revision}
}

// Render only trusted localized strings via DOM text nodes. Callback must
// re-check the revision against the current save before committing.
export function innPanel(host,s,lang,act){
 const v=innView(s,lang)
 const node=(tag,text,parent,cls)=>{
  const el=document.createElement(tag)
  if(cls)el.className=cls
  el.textContent=text;parent.append(el);return el
 }
 const box=document.createElement('section')
 box.className='n7-shift';box.lang=lang;box.setAttribute('aria-label',v.day)
 node('small',v.day+'   ✦   '+v.balances,box)
 const live=node('div','',box,'n7-story')
 live.setAttribute('aria-live','polite')
 node('h2',v.heading,live)
 for(const line of v.lines)node('p',line,live)
 if(v.note)node('p',v.note,live,'n7-note')
 const row=node('div','',box,'n7-actions')
 for(const {id,text} of v.buttons){
  const button=node('button',text,row)
  button.type='button';button.dataset.shift=id
  button.onclick=e=>{e.stopPropagation();act(id,v.revision,e)}
 }
 host.replaceChildren(box)
 return box
}
