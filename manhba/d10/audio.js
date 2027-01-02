export class Sound{
 unlock(){
  if(!this.ctx||this.ctx.state!=='suspended')return
  this.ctx.resume().catch(()=>{})
 }
 _bindUnlock(){
  if(this._unlockedBound)return
  this._unlockedBound=true
  const wake=()=>{
   this.unlock()
   if(this.ctx&&this.ctx.state==='running'){
    for(const ev of ['pointerdown','touchend','click','keydown'])window.removeEventListener(ev,wake,true)
    this._unlockedBound=false
   }
  }
  for(const ev of ['pointerdown','touchend','click','keydown'])window.addEventListener(ev,wake,{capture:true,passive:true})
 }
 start(volume){
 this._bindUnlock()
 if(this.ctx){this.unlock();return}
 const AC=window.AudioContext||window.webkitAudioContext
 if(!AC)return
 let a=this.ctx=new AC(),out=this.bus=a.createGain()
 out.gain.value=volume;out.connect(a.destination)
 this.meter=a.createAnalyser();out.connect(this.meter)
 let b=this.buffer=a.createBuffer(1,4*a.sampleRate,a.sampleRate)
 let x=b.getChannelData(0),b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0
 for(let i=0;i<x.length;i++){
  const w=Math.random()*2-1
  b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852
  b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898
  x[i]=Math.max(-.9,Math.min(.9,(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.095))
  b6=w*.115926
 }
 this.wind=this._padBed();this.rain=this._breathBed()
 this.next=4;this.chordAt=0;this.dropAt=0;this.footSide=1
 this.unlock()
 }
 _padBed(){
 const a=this.ctx,gain=a.createGain(),filter=a.createBiquadFilter()
 gain.gain.value=.001
 filter.type='lowpass';filter.frequency.value=220;filter.Q.value=.5
 filter.connect(gain);gain.connect(this.bus)
 for(const [freq,level,type,throughFilter] of [[73.42,.15,'sine',false],[146.83,.14,'sine',false],[220,.08,'sine',false],[146.83,.09,'triangle',true]]){
  const osc=a.createOscillator(),g=a.createGain()
  osc.type=type;osc.frequency.value=freq;g.gain.value=level
  osc.connect(g).connect(throughFilter?filter:gain)
  osc.start()
 }
 const breath=a.createBufferSource(),bFilter=a.createBiquadFilter(),bGain=a.createGain()
 breath.buffer=this.buffer;breath.loop=true
 bFilter.type='lowpass';bFilter.frequency.value=190;bFilter.Q.value=.5
 bGain.gain.value=.018
 breath.connect(bFilter).connect(bGain).connect(gain)
 breath.start(0,Math.random()*2)
 return {gain:gain.gain,f:filter.frequency}
 }
 _breathBed(){
 const a=this.ctx,gain=a.createGain(),filter=a.createBiquadFilter(),scale=a.createGain(),src=a.createBufferSource()
 gain.gain.value=.0001;scale.gain.value=.028
 filter.type='lowpass';filter.frequency.value=210;filter.Q.value=.5
 src.buffer=this.buffer;src.loop=true
 src.connect(filter).connect(scale).connect(gain).connect(this.bus)
 src.start(0,Math.random()*2)
 return {gain:gain.gain,f:filter.frequency}
 }
 volume(v){if(this.bus)this.bus.gain.setTargetAtTime(v,this.ctx.currentTime,.05)}
 noise(f,d,g,q=.65,pan=0,delay=0){
 if(!this.ctx||this.ctx.state==='closed')return
 g*=Math.max(.0001,this.config?.[this.foot?'steps':'effects']??1)
 let a=this.ctx,t=a.currentTime+delay,s=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain(),p=a.createStereoPanner()
 const peak=Math.max(.0001,g)
 s.buffer=this.buffer;filter.type=d?'bandpass':'lowpass';filter.frequency.value=d?f:Math.min(f,240);filter.Q.value=d?q:.5;p.pan.value=pan
 s.connect(filter).connect(gain).connect(p).connect(this.bus)
 if(d){gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(peak,t+d*.16);gain.gain.exponentialRampToValueAtTime(.0001,t+d)}
 else{s.loop=true;gain.gain.value=Math.min(peak,.004)}
 s.start(t,Math.random()*2);if(d)s.stop(t+d+.01);return {gain:gain.gain,f:filter.frequency}
 }
 tone(f,d,g,delay=0,attack=.014,type='sine',cutoff=0){
 if(!this.ctx||this.ctx.state==='closed')return
 g*=Math.max(.0001,this.config?.[this.foot?'steps':'effects']??1)
 let a=this.ctx,t=a.currentTime+delay,s=a.createOscillator(),n=a.createGain()
 s.type=type;s.frequency.value=f
 if(cutoff>0){
  const lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=cutoff;lp.Q.value=.5
  s.connect(lp).connect(n).connect(this.bus)
 }else s.connect(n).connect(this.bus)
 n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(g,t+attack);n.gain.exponentialRampToValueAtTime(.0001,t+d)
 s.start(t);s.stop(t+d+.04)
 }
 pad(f,d,g,delay=0,attack=2){
 if(!this.ctx||this.ctx.state==='closed')return
 const scale=Math.max(.0001,this.config?.ambient??1)
 let a=this.ctx,t=a.currentTime+delay
 const playLayer=(freq,dur,amp,type,cutoff)=>{
  const s=a.createOscillator(),n=a.createGain()
  s.type=type;s.frequency.value=freq
  if(cutoff>0){
   const lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=cutoff;lp.Q.value=.5
   s.connect(lp).connect(n).connect(this.bus)
  }else s.connect(n).connect(this.bus)
  n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(amp*scale,t+attack);n.gain.exponentialRampToValueAtTime(.0001,t+dur)
  s.start(t);s.stop(t+dur+.04)
 }
 playLayer(f,d,g,'sine',0)
 playLayer(f*2,d*.85,g*.28,'triangle',240)
 }
 bell(f=265,v=.09){
 for(let [k,d,a] of [[1,6,1],[1.006,4,.56],[2.72,3,.48],[4.15,1.6,.17],[5.7,.8,.11]])this.tone(f*k,d,v*a)
 this.tone(f,5,.022,.45,.25)
 }
 tap(){for(let i of [0,.38]){this.tone(775,.28,.064,i);this.tone(352,.19,.14,i);this.noise(1780,.081,.09,1.5,0,i)}}
 step(){
  this.foot=true;this.footSide*=-1
  const pan=this.footSide*.23
  const pitch=1+Math.random()*.13
  this.noise(203*pitch,.14,.4,.62,pan)
  this.noise(1650*pitch,.095,.055,1.15,pan)
  this.tone(92*pitch,.119,.065)
  this.foot=false
 }
 collapse(){
  for(const time of [0,1.06,1.99,2.78,3.52,4.21]){
   this.tone(62,.29,.16,time,.032)
   this.tone(47,.26,.11,time+.18,.022)
   this.noise(120,.23,.28,.85,0,time)
  }
  this.tone(1270,4.7,.012,.21,2.2)
  this.noise(240,4.5,.16,.75,-.15,.42)
 }
 gasp(){
  this.noise(980,.58,.18,.65,.02,.22)
  this.noise(560,.95,.085,1.3,-.12,.94)
  this.noise(1120,.6,.06,.55,.1,3.4)
 }
 utter(spirit){
  this.noise(spirit?800:580,.5,.042,1.3,spirit?.43:-.2)
 }
 air(t){
  if(t<this.chordAt)return
  const notes=[146.83,220,261.63,196,164.81]
  const f=notes[Math.floor(t/8)%notes.length]
  this.pad(f,8.2,.024,0,2)
  this.tone(f*1.501,6.2,.012,.72,1.62)
  this.tone(f*.5,9,.028,.31,2.4)
  this.tone(f*2,2.8,.014,1.4,.012)
  this.tone(f*3,2,.006,4.2,.012)
  this.chordAt=t+8
 }
 whisper(){
 for(let [i,f] of [710,1350,2420].entries())for(let j=0;j<4;j++)this.noise(f+j*47,.52+(j%2)*.38,.095/(i+1),5+i,(j%2?.68:-.62),j*.36+i*.04)
 }
 update(t,rain,quiet){
 if(!this.ctx)return
 let a=this.ctx.currentTime
 this.rain.gain.setTargetAtTime(.08*rain,a,.4)
 this.wind.gain.setTargetAtTime(quiet?.035:.11*(1-rain*.45),a,.48)
 this.wind.f.setTargetAtTime(210,a,.3)
 if(rain>.15&&!quiet&&t>=this.dropAt){
  const drops=[587.33,659.25,880,987.77,1174.66]
  this.tone(drops[Math.floor(t*3)%drops.length],.38,.009*rain,0,.008)
  this.dropAt=t+1.1+Math.random()*.8
 }
 if(!rain&&!quiet)this.air(t)
 if(t>this.next){this.next=t+11;if(!rain&&!quiet)this.bell(147,.045)}
 }
}

