import {advance,startInn} from './proshift.js'

// Append only. Positions identify saved inputs in version 1.
const actions=('open supplies guest0 guest1 guest2 listen ask agree wait rest '+
 'mirror lamp hear guess recipes dish0 dish1 dish2 prepare garden market '+
 'pick0 pick1 pick2 buy0 buy1 buy2 sell0 sell1 sell2 stir heat0 heat1 heat2 '+
 'reset offer retry accept confirm settle rooms trade summary shelf hearth sleep back measure ingredient0 ingredient1 ingredient2 swirl').split(' ')
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const code=new Map(actions.map((a,i)=>[a,alphabet[i]]))
const keyOf=({cash,merit,stone})=>[cash,merit,stone].join('/')
// Checksum catches truncated strings and accidental damage, including when a
// changed action would still be legal. Never trust stored rewards or balances.
function append(check,char){
 return Math.imul(check^char.charCodeAt(0),16777619)>>>0
}
function initial(key){
 let n=2166136261
 for(const char of key)n=append(n,char)
 return n
}
function snapshot(key,path,check,value){
 for(const part of Object.values(value)){
  if(!Array.isArray(part)||Object.isFrozen(part))continue
  for(const row of part)if(typeof row==='object')Object.freeze(row)
  Object.freeze(part)
 }
 return Object.freeze({key,record:Object.freeze({v:1,path,check}),value:Object.freeze(value)})
}
// The caller supplies the already validated A21 balances. A missing record
// is different from starting a new shift after the credits.
export function newShift(seed){
 const key=keyOf(seed)
 return snapshot(key,'',initial(key),startInn(seed))
}
export function resumeShift(seed,record){
 if(!record||record.v!==1||typeof record.path!=='string'||!Number.isInteger(record.check)||
    Object.keys(record).length!==3)return null
 const key=keyOf(seed)
 let check=initial(key)
 for(const char of record.path)check=append(check,char)
 if(check!==record.check)return null
 let value=startInn(seed)
 for(const char of record.path){
  const act=actions[alphabet.indexOf(char)]
  if(!act)return null
  // Old alpha recordings used a single combined button.
  if(act==='prepare'&&value.phase==='plan'&&value.pantry[value.recipe]){
   value={...value,phase:'pot',turns:0,feedback:'',revision:value.revision+1};continue
  }
  const next=advance(value,act,value.revision)
  if(next===value)return null
  value=next
 }
 return snapshot(key,record.path,check,value)
}
// Publish the returned snapshot only after saving its record successfully.
export function stepShift(current,action,revision){
 const c=code.get(action)
 if(!c)return current
 const value=advance(current.value,action,revision)
 if(value===current.value)return current
 const {path,check}=current.record
 return snapshot(current.key,path+c,append(check,c),value)
}
