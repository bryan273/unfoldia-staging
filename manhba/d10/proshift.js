// Independent day rules. Each legal input changes the revision once.
// Replaying from the campaign balances also verifies consent and transactions.
export const dishes=[
 {ingredient:0,heat:0,turns:2},
 {ingredient:1,heat:2,turns:3},
 {ingredient:2,heat:1,turns:1}
]
const trio=()=>[0,0,0]
const dawn=(day=1)=>({day,phase:'morning',guest:-1,recipe:-1,turns:0,
 plots:trio(),stock:[1,1,1],sales:trio(),earned:0,spent:0,stoneIn:0,stoneOut:0,meritIn:0,
 outcome:'',feedback:'',visiting:false,consent:false,examined:false,solved:false})
export function startInn({cash,merit,stone}){
 if(![cash,merit,stone].every(x=>Number.isSafeInteger(x)&&x>=0))throw Error('balances')
 return {...dawn(),cash,merit,stone,pantry:trio(),upgrades:[false,false],
 visits:trio(),last:['','',''],copies:trio(),ledger:[],recaps:[],revision:0}
}
const all=(verb)=>[0,1,2].map(i=>verb+i)
export function options(s){
 const {phase:p,guest:g,recipe:r}=s
 switch(p){
 case 'morning':return ['open','supplies']
 case 'choose':return [...all('guest'),'back']
 case 'welcome':return ['listen','back']
 case 'listen':return ['ask','back']
 case 'consent':return [g===2?'wait':'agree','rest','back']
 case 'tool':return ['mirror','lamp','rest','back']
 case 'clue':return [g===1?'hear':'guess',g===1?'guess':'hear','back']
 case 'wish':return ['recipes','rest','back']
 case 'recipe':return [...all('dish'),'back']
 case 'plan':return ['supplies',...(s.pantry[r]?['measure']:[]),'back']
 case 'supply':return ['garden','market','back']
 case 'garden':return [...all('pick').filter((_,i)=>!s.plots[i]),'back']
 // Never sell the final measure after a bed has been harvested. A player
 // can change guest or recipe later without losing the free path to a dish.
 case 'market':return [...all('buy').filter((_,i)=>s.stock[i]),...all('sell').filter((_,i)=>!s.sales[i]&&s.pantry[i]>Number(s.plots[i]||r===i)),'back']
 case 'measure':return [...all('ingredient'),'back']
 case 'pot':return ['swirl','stir',...all('heat'),'reset','back']
 case 'taste':return ['offer','retry','back']
 case 'refusal':return ['accept']
 case 'rest':return ['confirm','back']
 case 'result':return ['settle']
 case 'accounts':return ['rooms',...(s.outcome==='served'&&!s.copies[r]?['trade']:[]),'summary']
 case 'rooms':return [...['shelf','hearth'].filter((_,i)=>!s.upgrades[i]),'back']
 case 'trade':case 'shelf':case 'hearth':return ['confirm','back']
 case 'summary':return ['sleep','back']
 default:throw Error(p)
 }
}
export const price=(s,i)=>2+Number((s.day+i)%3===0)
export function advance(s,action,revision){
 if(!s||s.revision!==revision||!options(s).includes(action))return s
 const b={...s,revision:revision+1,feedback:''}
 const g=s.guest,r=s.recipe,p=s.phase,i=Number(action.slice(-1))
 function go(phase,feedback=''){b.phase=phase;b.feedback=feedback;return b}
 const set=(k,index,value)=>{b[k]=s[k].slice();b[k][index]=value}
 function entry(kind,cash,stone=0,merit=0){
  b.cash+=cash;b.stone+=stone;b.merit+=merit
  b.earned+=Math.max(0,cash);b.spent+=Math.max(0,-cash)
  b.stoneIn+=Math.max(0,stone);b.stoneOut+=Math.max(0,-stone);b.meritIn+=merit
  b.ledger=[...s.ledger,{day:s.day,kind,cash,stone,merit,id:revision}].slice(-48)
 }
 const result=outcome=>{b.outcome=outcome;return go('result')}
 if(action==='back'){
  if(p==='welcome')Object.assign(b,{guest:-1,visiting:false})
  if(p==='plan')b.recipe=-1
  if(p==='pot')b.turns=0
  if(p==='tool')b.consent=false
  if(p==='clue')b.examined=false
  if(p==='wish')b.solved=false
  return go(({choose:'morning',welcome:'choose',listen:'welcome',consent:'listen',tool:'consent',
   clue:'tool',wish:'clue',recipe:'wish',plan:'recipe',supply:r<0?'morning':'plan',
   market:'supply',garden:'supply',measure:'plan',pot:'measure',taste:'pot',rest:s.restFrom,summary:'accounts',
   rooms:'accounts',trade:'accounts',hearth:'rooms',shelf:'rooms'})[p])
 }
 if(action.startsWith('guest')){
  b.guest=i;b.visiting=!!s.visits[i];return go('welcome')
 }
 if(action.startsWith('dish')){
  b.recipe=i;return go('plan',i===g?'match':'mismatch')
 }
 if(action.startsWith('pick')){
  set('plots',i,1);set('pantry',i,s.pantry[i]+(s.upgrades[0]?2:1))
  return go('garden',action)
 }
 if(action.startsWith('buy')){
  const cost=price(s,i)
  if(s.cash<cost)return go(p,'poor')
  set('stock',i,0);set('pantry',i,s.pantry[i]+1)
  entry(action,-cost);return go(p,action)
 }
 if(action.startsWith('sell')){
  set('sales',i,1);set('pantry',i,s.pantry[i]-1)
  entry(action,1);return go(p,action)
 }
 if(action.startsWith('ingredient')){
  if(i!==dishes[r].ingredient)return go(p,'wrongItem')
  b.turns=0;return go('pot')
 }
 if(action.startsWith('heat')){
  const d=dishes[r]
  if(s.turns!==d.turns)return go(p,s.turns<d.turns?'thin':'thick')
  if(i!==d.heat&&!s.upgrades[1])return go(p,i<d.heat?'cold':'hot')
  return go('taste',i!==d.heat?'regulated':'ready')
 }
 switch(action){
 case 'open':return go('choose')
 case 'ask':return go('consent')
 case 'wait':case 'agree':b.consent=true;return go('tool')
 case 'mirror':case 'lamp':
  if(action!==(g===1?'lamp':'mirror'))return go('tool','boundary')
  b.examined=true;return go('clue')
 case 'guess':return go('clue','again')
 case 'hear':b.solved=true;return go('wish')
 case 'recipes':return go('recipe')
 case 'supplies':return go('supply')
 case 'reset':b.turns=0;return go('pot')
 case 'stir':
  b.turns=Math.min(4,s.turns+1)
  return go('pot',b.turns>dishes[r].turns?'thick':b.turns===dishes[r].turns?'smooth':'thin')
 case 'swirl':
  b.turns=dishes[r].turns
  return go('pot','smooth')
 case 'retry':b.recipe=-1;b.turns=0;return go('recipe')
 case 'offer':
  if(r!==g)return go('taste','mismatch')
  set('pantry',r,s.pantry[r]-1)
  if(g===1&&!s.visits[g])return go('refusal')
  return result('served')
 case 'accept':return result('waited')
 case 'rest':b.restFrom=p;return go('rest')
 case 'settle':{
  const served=s.outcome==='served'
  entry(s.outcome,served?5:2,0,served?1:0)
  set('last',g,s.outcome);set('visits',g,s.visits[g]+1)
  return go('accounts')
 }
 case 'confirm':
  if(p==='rest')return result('rested')
  if(p==='trade'){
   set('copies',r,1)
   entry('copy'+r,0,1);return go('accounts','traded')
  }
  if(s.cash<5)return go(p,'poor')
  if(s.stone<1)return go(p,'needStone')
  entry(p,-5,-1);set('upgrades',p==='shelf'?0:1,true);return go('rooms',p)
 case 'sleep':{
  const {day,guest,outcome,earned,spent,stoneIn,stoneOut,meritIn}=s
  b.recaps=[...s.recaps,{day,guest,outcome,earned,spent,stoneIn,stoneOut,meritIn}].slice(-14)
  delete b.restFrom
  return Object.assign(b,dawn(day+1))
 }
 default:return go(action)
 }
}
export function replayInn(seed,actions){
 let s=startInn(seed)
 for(const action of actions){
  const next=advance(s,action,s.revision)
  if(s===next)throw Error('Invalid inn action '+action)
  s=next
 }
 return s
}
