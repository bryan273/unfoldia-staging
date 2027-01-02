export class Sound{
 start(volume){
 if(this.ctx){this.ctx.resume();return}
 let a=this.ctx=new AudioContext(),out=this.bus=a.createGain()
 out.gain.value=volume;out.connect(a.destination)
 this.meter=a.createAnalyser();out.connect(this.meter)
 let b=this.buffer=a.createBuffer(1,4*a.sampleRate,a.sampleRate)
 let x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1
 this.wind=this.noise(370,0,.52);this.rain=this.noise(4100,0,.13)
 this.next=4;this.chordAt=0;this.footSide=1
 }
 volume(v){if(this.bus)this.bus.gain.setTargetAtTime(v,this.ctx.currentTime,.05)}
 noise(f,d,g,q=.65,pan=0,delay=0){
 if(!this.ctx)return
 let a=this.ctx,t=a.currentTime+delay,s=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain(),p=a.createStereoPanner()
 s.buffer=this.buffer;filter.type='bandpass';filter.frequency.value=f;filter.Q.value=q;p.pan.value=pan
 s.connect(filter).connect(gain).connect(p).connect(this.bus)
 if(d){gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(g,t+d*.16);gain.gain.exponentialRampToValueAtTime(.0001,t+d)}
 else{s.loop=true;gain.gain.value=.001}
 s.start(t,Math.random()*2);if(d)s.stop(t+d+.01);return {gain:gain.gain,f:filter.frequency}
 }
 tone(f,d,g,delay=0,attack=.014){
 if(!this.ctx)return
 let a=this.ctx,t=a.currentTime+delay,s=a.createOscillator(),n=a.createGain();s.frequency.value=f;s.connect(n).connect(this.bus)
 n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(g,t+attack);n.gain.exponentialRampToValueAtTime(.0001,t+d)
 s.start(t);s.stop(t+d+.04)
 }
 bell(f=265,v=.09){
 for(let [k,d,a] of [[1,6,1],[1.006,4,.56],[2.72,3,.48],[4.15,1.6,.17],[5.7,.8,.11]])this.tone(f*k,d,v*a)
 this.tone(f,5,.022,.45,.25)
 }
 tap(){for(let i of [0,.38]){this.tone(775,.28,.064,i);this.tone(352,.19,.14,i);this.noise(1780,.081,.108,1.5,0,i)}}
 step(){
  this.footSide*=-1
  const pan=this.footSide*.23
  const pitch=1+Math.random()*.13
  this.noise(203*pitch,.14,.42,.62,pan)
  this.noise(1800*pitch,.104,.077,1.15,pan)
  this.tone(92*pitch,.119,.065)
  this.noise(4100,.29,.024,.7,-pan,.065)
 }
 collapse(){
  for(const time of [0,1.06,1.99,2.78,3.52,4.21]){
   this.tone(62,.29,.16,time,.032)
   this.tone(47,.26,.11,time+.18,.022)
   this.noise(120,.23,.33,.85,0,time)
  }
  this.tone(1270,4.7,.012,.21,2.2)
  this.noise(360,4.7,.39,.75,-.15,.42)
 }
 gasp(){
  this.noise(1100,.67,.24,.65,.02,.22)
  this.noise(620,1.12,.11,1.3,-.12,.94)
  this.noise(1290,.71,.08,.47,.1,3.4)
 }
 utter(spirit){
  this.noise(spirit?800:580,.5,.047,1.3,spirit?.43:-.2)
 }
 air(t){
  if(t<this.chordAt)return
  const notes=[146.83,220,261.63,196,164.81]
  const f=notes[Math.floor(t/8)%notes.length]
  this.tone(f,8,.026,0,1.9)
  this.tone(f*1.501,6,.013,.72,1.62)
  this.tone(f*.5,9,.034,.31,2.4)
  this.noise(420,6,.063,3,.47,.1)
  this.chordAt=t+8
 }
 whisper(){
 for(let [i,f] of [710,1350,2660].entries())for(let j=0;j<4;j++)this.noise(f+j*47,.56+(j%2)*.43,.121/(i+1),5+i,(j%2?.68:-.62),j*.36+i*.04)
 }
 update(t,rain,quiet){
 if(!this.ctx)return
 let a=this.ctx.currentTime
 this.rain.gain.setTargetAtTime(.096*rain,a,.4)
 this.wind.gain.setTargetAtTime(quiet?.023:(.19+.08*Math.sin(t*.77))*(1-rain*.82),a,.48)
 this.wind.f.setTargetAtTime(284+Math.sin(.39*t)*105,a,.3)
 if(!rain&&!quiet)this.air(t)
 if(t>this.next){this.next=t+11;if(!rain&&!quiet)this.bell(147,.045)}
 }
}

// A short plucked motif crosses from the river to the restored room.
// Individual notes ring and decay in the game mix, so pause also freezes the tails.
Sound.prototype.strike=function(frequency,velocity,pan=0,delay=0){
 const a=this.ctx
 if(!a)return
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
 this.noise(2210,.078,velocity*.26,.5,pan,delay)
}
Sound.prototype.room=function(time,id,key,reading){
 if(!this.ctx)return
 if(id!==this.roomId){
  this.roomId=id
  this.motifAt=time+.57;this.ambientAt=time+.9;this.bar=0
 }
 const inn=id.startsWith('A'),river=['H05','H06','H07','H08','H09'].includes(id)
 const warm=inn||id==='H09',kitchen=['A13','A15','A17'].includes(id)
 if(time>=this.ambientAt){
  this.ambientAt=time+2.4
  if(river){
   this.noise(551,3.7,.087,.68,.79)
   this.noise(1760,2.5,.029,.42,-.36,.72)
  }
  if(kitchen||key==='warm'||key==='after'){
   for(let j=0;j<5;j++){
    const when=j*.42+Math.random()*.18
    this.noise(1060+Math.random()*1700,.036,.072,1.2,.36,when)
    this.tone(300+Math.random()*142,.121,.014,when)
   }
   this.noise(860,3.12,.046,.6,.45)
  }
  if(id==='H02'){this.noise(380,.46,.034,.6,.68);this.tone(93,1.6,.013,.22)}
  if(id==='H07'){this.noise(1120,2.63,.048,.8,-.64);this.tone(196,2.36,.008,.48)}
  if(id==='A02'||key==='morning'){this.tone(834,.74,.016,.35);this.noise(322,.42,.038,.7,-.69,1.31)}
  if(id==='H04')this.noise(2100,.47,.045,1.02,-.65)
  if(id==='A10'){this.tone(920,.37,.019);this.tone(1210,.28,.014,.24)}
 }
 if(time<this.motifAt||id==='H07'||id==='H04')return
 this.motifAt=time+(reading?7.3:5.7)
 const phrases=warm?[[293.66,369.99,440],[554.37,493.88,440],[369.99,293.66,246.94],[220,293.66,329.63]]:[[146.83,220],[164.81,196],[146.83,293.66],[220,164.81]]
 const notes=phrases[this.bar++%phrases.length]
 notes.forEach((f,i)=>this.strike(f,(reading?.021:.031)/(1+.22*i),i%2?.37:-.31,[0,.78,1.18][i]))
}

