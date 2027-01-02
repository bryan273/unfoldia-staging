// Only occluding scenery uses this material. Actors and their clothing stay opaque.
// The lens always points along -Z in view space. A feathered oval around that ray
// exposes the player through foreground wood without fading the same wood behind them.
import {T} from './form.js'
export function clearView(scene){
 const distance={value:0},copies=new Map()
 function stencil(base){
  if(copies.has(base))return copies.get(base)
  const m=base.clone()
  copies.set(base,m)
  m.customProgramCacheKey=()=> 'inn-sight-1'
  m.onBeforeCompile=shader=>{
   shader.uniforms.subjectDepth=distance
   shader.vertexShader='varying vec3 lensPoint;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n lensPoint=mvPosition.xyz;')
   shader.fragmentShader='varying vec3 lensPoint;\nuniform float subjectDepth;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    float depth=-lensPoint.z;
    if(subjectDepth>0.0 && depth < subjectDepth-.32) {
     vec2 offset=lensPoint.xy * vec2(1.15, .83);
     float width=.29 + depth * .24;
     float cover=1.-smoothstep(.7,1.,length(offset)/width);
     cover *= smoothstep(.32,.61,subjectDepth-depth);
     float cell=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
     if(cover>cell) discard;
    }
   `)
  }
  return m
 }
 scene.traverse(root=>{
  if(!root.userData.occluder)return
  root.traverse(o=>{
   if(!o.isMesh||o.material.transparent||(!o.material.isMeshPhongMaterial&&!o.material.isMeshBasicMaterial))return
   o.material=stencil(o.material)
  })
 })
 return (camera,focus,enabled)=>{distance.value=enabled?camera.position.distanceTo(focus):0}
}

