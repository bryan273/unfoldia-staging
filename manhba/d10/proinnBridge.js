import {newShift,resumeShift,stepShift} from './proinnSave.js'

// Only use after progress.js has replayed and validated the campaign itself.
// Keep its original ending immutable so either route can still be reviewed.
const verified=new WeakMap()
function seedFor(p){
 const j=p?.trip
 if(!j||p.scene!=='A21'||j.scene!=='A21'||j.key!=='after'||j.reply||
  !j.done||!j.accepted||!j.trained||!j.closed||!j.renovated||!j.warm||
  !['stay','fly'].includes(j.outcome))return null
 return {cash:j.coins,merit:j.merit,stone:j.stone}
}
export function readInn(p){
 const seed=seedFor(p)
 const record=p?.inn
 if(!seed||!record||typeof record!=='object')return null
 const cached=verified.get(record)
 if(cached&&cached.key===[seed.cash,seed.merit,seed.stone].join('/'))return cached
 const snapshot=resumeShift(seed,record)
 if(!snapshot)return null
 Object.freeze(record)
 verified.set(record,snapshot)
 return snapshot
}
export function validInn(p){
 return !Object.hasOwn(p,'inn')||!!readInn(p)
}
function attach(p,snapshot){
 verified.set(snapshot.record,snapshot)
 return {...p,inn:snapshot.record}
}
export function enterInn(p){
 const seed=seedFor(p)
 if(!seed||Object.hasOwn(p,'inn'))return p
 return attach(p,newShift(seed))
}
export function playInn(p,action,revision){
 const snapshot=readInn(p)
 if(!snapshot)return p
 const result=stepShift(snapshot,action,revision)
 return result===snapshot?p:attach(p,result)
}
