export class Sound{
 start(volume){
 if(this.ctx){if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});return}
 let a=this.ctx=new AudioContext(),out=this.bus=a.createGain()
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
 this.tone(f,d,g,delay,attack,'sine')
 this.tone(f*2,d*.85,g*.28,delay+.15,attack+.2,'triangle',240)
 }
 bell(f=265,v=.09){
 for(let [k,d,a] of [[1,6,1],[1.006,4,.56],[2.72,3,.48],[4.15,1.6,.17],[5.7,.8,.11]])this.tone(f*k,d,v*a)
 this.tone(f,5,.022,.45,.25)
 }
 tap(){for(let i of [0,.38]){this.tone(775,.28,.064,i);this.tone(352,.19,.14,i);this.noise(1780,.081,.09,1.5,0,i)}}
 step(){
  this.footSide*=-1
  const pan=this.footSide*.23
  const pitch=1+Math.random()*.13
  this.noise(203*pitch,.14,.4,.62,pan)
  this.noise(1650*pitch,.095,.055,1.15,pan)
  this.tone(92*pitch,.119,.065)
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
  this.strike(f*2,.015,.26,1.4)
  this.strike(f*3,.01,-.24,4.2)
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

// A short plucked motif crosses from the river to the restored room.
// Individual notes ring and decay in the game mix, so pause also freezes the tails.
Sound.prototype.strike=function(frequency,velocity,pan=0,delay=0){
 const a=this.ctx
 if(!a||a.state==='closed')return
 const start=a.currentTime+delay,send=a.createStereoPanner()
 send.pan.value=pan
 send.connect(this.bus)
 for(const [partial,level,decay] of [[1,1,3.6],[1.003,.36,2.9],[2.01,.5,1.37],[3.05,.23,.84],[5.1,.085,.45]]){
  const oscillator=a.createOscillator(),volume=a.createGain()
  oscillator.frequency.setValueAtTime(frequency*partial*1.019,start)
  oscillator.frequency.exponentialRampToValueAtTime(frequency*partial,start+.075)
  volume.gain.setValueAtTime(.00001,start)
  volume.gain.exponentialRampToValueAtTime(level*velocity,start+.009)
  volume.gain.exponentialRampToValueAtTime(.00001,start+decay)
  oscillator.connect(volume).connect(send)
  oscillator.start(start);oscillator.stop(start+decay+.01)
 }
}
Sound.prototype.room=function(time,id,key,reading){
 if(!this.ctx||this.ctx.state==='closed')return
 if(id!==this.roomId){
  this.roomId=id
  this.motifAt=time+.57;this.ambientAt=time+.9;this.bar=0
 }
 const inn=id.startsWith('A'),river=['H05','H06','H07','H08','H09'].includes(id)
 const warm=inn||id==='H09',kitchen=['A13','A15','A17'].includes(id)
 if(time>=this.ambientAt){
  this.ambientAt=time+3.2
  if(river){
   this.pad(146.83,3.8,.014,.1,1.2)
   this.tone(440,1.9,.006,.65,.04)
  }
  if(kitchen||key==='warm'||key==='after'||id==='H09'){
   this.pad(220,3.6,.016,0,1.1)
   this.tone(329.63,1.4,.007,.45,.03)
   this.tone(440,1.1,.005,1.35,.03)
  }
  if(id==='H02'){this.pad(98,2.8,.016,.15,.9);this.tone(196,1.6,.007,.45,.06)}
  if(id==='H03'){this.pad(130.81,2.9,.013,.15,.95);this.tone(261.63,1.7,.006,.5,.05)}
  if(id==='H04'){this.pad(110,3.1,.014,.15,1);this.tone(329.63,1.5,.006,.55,.04)}
  if(id==='H05'){this.tone(196,2.8,.009,.6,.2)}
  if(id==='H06'){this.tone(329.63,2.6,.012,.15,.4);this.tone(493.88,2.1,.008,.55,.35)}
  if(id==='H07'){this.tone(196,2.36,.008,.48,.2);this.tone(293.66,2.1,.006,1.1,.3)}
  if(id==='H08'){
   this.tone(440,2.2,.007,.25,.2)
   if(key==='home'||key==='keep')this.tone(220,2.5,.011,.3,.5)
  }
  if(id==='A02'||key==='morning'){this.tone(587.33,1.4,.012,.35,.04);this.tone(880,1.1,.007,.9,.03)}
  if(id==='A10'){this.tone(587.33,.9,.012,.1,.02);this.tone(880,.8,.009,.34,.02)}
 }
 if(time<this.motifAt||id==='H07'||id==='H04')return
 this.motifAt=time+(reading?7.3:5.7)
 const phrases=warm?[[293.66,369.99,440],[554.37,493.88,440],[369.99,293.66,246.94],[220,293.66,329.63]]:[[146.83,220],[164.81,196],[146.83,293.66],[220,164.81]]
 const notes=phrases[this.bar++%phrases.length]
 notes.forEach((f,i)=>this.strike(f,(reading?.021:.031)/(1+.22*i),i%2?.37:-.31,[0,.78,1.18][i]))
}

