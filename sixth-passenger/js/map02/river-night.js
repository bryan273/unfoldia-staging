// The far bank and moving reflections share the same moon and gust direction.
export function riverNight(k,root){
  const {T}=k;
  const clock={value:0},storm={value:0};
  const common=`
    uniform float clock;
    uniform float flashStorm;
    varying vec3 vWorld;
    float hash(vec2 p){
      vec3 a=fract(vec3(p.xyx)*vec3(.11369,.13787,.13711));
      a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);
    }
    float n2(vec2 p){
      vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
    }
    float cloud(vec2 p){
      float f=0.;float gain=.57;
      for(int j=0;j<5;j++){
        f+=n2(p)*gain;
        p=mat2(1.62,-1.28,1.28,1.62)*p+vec2(17.62,7.03);gain*=.49;
      }return f;
    }
    vec3 lunar=normalize(vec3(-.372,.409,1.));
    vec3 sky(vec3 d){
      float angle=length(lunar-d);
      vec2 uv=d.xz/max(.075,d.y+.12)*1.16;
      float veil=cloud(uv+vec2(.008*clock,.001*clock));
      float rag=cloud(uv*2.7+vec2(.012*clock,3.61));
      float gaps=smoothstep(.27,.88,.83*veil+.38*rag);
      float haze=exp(-3.5*max(0.,d.y));
      float glow=.21*exp(-angle*5.)+.5*exp(-angle*28.)+.71*(1.-smoothstep(.023,.026,angle));
      vec3 air=mix(vec3(.003,.007,.014),vec3(.054,.097,.155),haze);
      vec3 tint=vec3(.61,.78,1.);
      vec3 clouds=mix(air*(.54+rag*.48),air*.09+vec3(.003,.006,.011),gaps);
      return clouds+tint*glow*(1.-gaps*.947)+flashStorm*tint*(.023+.24*(1.-gaps));
    }
  `;
  function shader(body,side){
    return k.keep(new T.ShaderMaterial({
      uniforms:{clock,flashStorm:storm},side,
      vertexShader:`varying vec3 vWorld;
        void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:common+'\nvoid main(){\n'+body+`
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    }));
  }
  const dome=k.mesh(root,new T.SphereGeometry(48,48,24),shader(`
    vec3 d=normalize(vWorld-cameraPosition);gl_FragColor=vec4(sky(d),1.);
  `,T.BackSide),.5,0,23,false);
  dome.renderOrder=3;
  const mat=shader(`
    vec2 st=vWorld.xz;float t=clock;
    float roll=n2(st*vec2(.84,3.31)+vec2(-.19,.21)*t);
    float ripples=n2(st*vec2(2.84,18.73)+vec2(.47,.98)*t+roll);
    float sparkle=n2(st*vec2(14.36,45.3)-vec2(t,1.26*t)+ripples);
    vec3 normal=normalize(vec3((roll-.5)*.236+(sparkle-.5)*.139,1.,(ripples-.53)*.253+(sparkle-.5)*.174));
    vec3 eye=normalize(vWorld-cameraPosition);
    vec3 reflectRay=reflect(eye,normal);
    float fresnel=.086+.914*pow(1.-max(0.,dot(-eye,normal)),4.);
    vec3 river=mix(vec3(.002,.008,.009),sky(reflectRay)*.73,fresnel);
    vec3 toLamp=normalize(vec3(-1.77,2.48,21.35)-vWorld);
    float lamp=pow(max(0.,dot(toLamp,reflectRay)),97.);
    float spec=pow(max(0.,dot(reflectRay,lunar)),211.)*(.09+sparkle*.34);
    float range=distance(vWorld,cameraPosition);
    float under=1.-smoothstep(.94,1.83,abs(st.x-.54))*(1.);
    under*=smoothstep(20.96,22.87,st.y)*(1.-smoothstep(28.9,31.,st.y));
    river+=vec3(.71,.85,1.)*spec+vec3(.76,.32,.08)*lamp;
    river*=1.-.72*under;
    gl_FragColor=vec4(mix(river,vec3(.018,.035,.051),smoothstep(6.,32.,range)*.61),1.);
  `,T.DoubleSide);
  const sheet=k.mesh(root,new T.PlaneGeometry(89,48,2,2),mat,.5,-.528,40,false);
  sheet.rotation.x=-Math.PI/2;
  return (t,f)=>{clock.value=t;storm.value=f;};
}
