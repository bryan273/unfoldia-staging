import {validInn} from './innBridge.js'
import {replay,beats} from './journey.js'
const prefix='MB-N7-20261222/'
export const fresh=style=>({v:2,style,step:-1,x:0,d:0,yaw:0,facing:Math.PI,side:false,scene:'MAP00'})
export const safe=[0,0,0,0,7,11,29,42]
export function access(s){
 const j=s.trip||{}
 return {title:!!j.accepted,realName:false,alias:j.alias!=null,apprentice:!!j.accepted,market:!!j.ledger?.length,kitchen:!!j.trained,case:!!j.closed}
}
const verified=new WeakMap()
export function validTrip(s){
 if(s.v!==2||s.step!==7||s.scene!==s.trip.scene||![0,1,2].includes(s.style)||typeof s.side!=='boolean')return false
 if(!['x','d','yaw','facing'].every(k=>Number.isFinite(s[k]))||Math.abs(s.x)>4.21||s.d<0||s.d>19.51)return false
 const stamp=JSON.stringify(s.trip)
 if(verified.get(s.trip)===stamp)return true
 try{
  const rebuilt=replay(s.trip.history,s.trip.reply)
  if(!rebuilt||JSON.stringify(rebuilt)!==stamp||!beats[rebuilt.key])return false
  verified.set(s.trip,stamp)
  return true
 }catch{return false}
}
export function valid(s){
 if(s?.trip)return validTrip(s)&&validInn(s)
 if(!s||s.v!==2||!Number.isInteger(s.step)||s.step < -1||s.step>7||s.step===7&&s.d<41.9||![0,1,2].includes(s.style)||!['x','d','yaw','facing'].every(k=>Number.isFinite(s[k]))||typeof s.side!=='boolean'||s.scene!==(s.step===-1?'MAP00':'H01'))return false
 if(Object.keys(s).some(k=>!Object.hasOwn(fresh(0),k)))return false
 return s.x>=-2.1&&s.x<=5.1&&s.d>=0&&s.d<=42.1&&s.d<=[0,0,0,0,9,13,31,42.1,42.1][s.step+1]&&(!s.side||s.step>=5)
}
export function read(k){
 try{let a=JSON.parse(localStorage.getItem(prefix+k));return valid(a)?a:null}catch{return null}
}
export const latest=()=>read('auto')||read('previous')
export function write(k,s){
 if(!valid(s))return false
 try{
 let value=JSON.stringify(s),prev=read('auto')
 if(k==='auto'&&prev&&JSON.stringify(prev)!==value)localStorage.setItem(prefix+'previous',JSON.stringify(prev))
 localStorage.setItem(prefix+k,value);return true
 }catch{return false}
}
export function prefs(p){
 try{if(p)return localStorage.setItem(prefix+'prefs',JSON.stringify(p));return JSON.parse(localStorage.getItem(prefix+'prefs'))||{}}catch{return {}}
}
