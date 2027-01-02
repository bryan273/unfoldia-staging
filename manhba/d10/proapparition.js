import {VRMHumanoid} from './provrm.js'
import {dress} from './rig.js'
import {T,sin,cos,smooth} from './proform.js'
export function apparition(room){
 const actor=dress(room,'C',{height:1.88,background:true}),g=actor.root
 actor.pose(0,{speed:0,down:.24})
 g.updateMatrixWorld(true)
 const binds={hips:'pelvis',spine:'spine_01',chest:'spine_02',neck:'neck_01',head:'head'}
 for(const [side,key] of [['left','l'],['right','r']])for(const [part,name] of Object.entries({Shoulder:'clavicle',UpperArm:'upperarm',LowerArm:'lowerarm',Hand:'hand',UpperLeg:'thigh',LowerLeg:'calf',Foot:'foot',Toes:'ball'}))binds[side+part]=name+'_'+key
 const human=new VRMHumanoid(Object.fromEntries(Object.entries(binds).map(([k,n])=>[k,{node:actor.map[n]}])))
 g.add(human.normalizedHumanBonesRoot)
 const m=actor.sk.material=new T.MeshPhongMaterial({color:0x101222,emissive:0x0a1020,specular:0x3d466d,shininess:10,transparent:true,side:T.FrontSide})
 const rot=(x,y=0,z=0)=>({rotation:new T.Quaternion().setFromEuler(new T.Euler(x,y,z)).toArray()})
 return t=>{
 g.visible=t>10&&t<24
 if(!g.visible)return
 const a=Math.min(1,Math.max(0,(t-10)/10)),d=2.43*smooth(a),p=2*Math.PI*d/.89,w=4*a*(1-a),turn=smooth((t-17)/3)
 g.position.set(1.45-d,.016*w*(1-cos(2*p)),-3.14)
 g.rotation.y=-1.51+1.36*turn
 m.opacity=(.88+.07*sin(t*2.4))*smooth((t-10)/1.65)*(1-smooth((t-21.55)/2.45))
 const pose={hips:rot(0,.091*sin(p)*w,.027*cos(p)*w),chest:rot(.04+.011*sin(t*2),-.11*sin(p)*w),head:rot(.13-.12*turn,.54*sin(Math.PI*turn),-.08*turn)}
 for(const [s,f] of [['left',1],['right',-1]]){
 const k=f*sin(p)*w
 pose[s+'UpperLeg']=rot(-.27*k)
 pose[s+'LowerLeg']=rot(.39*Math.max(0,f*cos(p))*w)
 pose[s+'UpperArm']=rot(.18*k-.08*turn,0,-f*.04)
 pose[s+'LowerArm']=rot(-.09-.18*turn)
 }
 human.setNormalizedPose(pose);human.update()
 }
}
