import{j as L}from"./radix-BVL6keBY.js";import{r as be}from"./react-BgcBOwvf.js";import{W as uo,S as vo,A as po,a as fo,b as mo,G as Z,h as K,e as Y,r as $t,t as $,V as J,B as Pe,v as Ie,f as Ce,C as d,g as v,i as at,q as Jt,E as oo,w as Qt,n as eo,M as Ge}from"./three.module-BfaFR_vw.js";const he=["learn","decide","explore","generate"],nt=`
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    float core = smoothstep(0.72, 0.16, d);
    float halo = exp(-d * d * 3.8) * 0.52;
    float intensity = core * 0.96 + halo;
    vec3 col = mix(vColor, vec3(0.98, 0.99, 1.0), core * 0.58);
    float alpha = clamp(intensity * vAlpha, 0.0, 1.0);
    gl_FragColor = vec4(col * (0.85 + core * 0.55), alpha);
  }
`,ho=`
  uniform float uTime;
  uniform float uWaveAmp;
  uniform float uSeed;
  uniform vec2 uCursor;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vDepth;

  void main() {
    vUv = uv;
    vec3 p = position;
    if (uWaveAmp > 0.001) {
      float w = sin(uv.x * 18.84955 + uTime * 1.45 + uSeed * 6.2831) * uWaveAmp;
      p += normalize(p + vec3(0.0001)) * w;
      p.xy += uCursor * 0.05 * sin(uv.x * 6.2831 + uSeed);
    }
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    vDepth = smoothstep(8.8, 2.6, -mvPos.z);
    gl_Position = projectionMatrix * mvPos;
  }
`,wo=`
  uniform float uTime;
  uniform float uBlend;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uSpeed;
  uniform float uSeed;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vDepth;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float centerGlow = pow(clamp(abs(dot(N, V)), 0.0, 1.0), 0.75);

    float p1 = fract(vUv.x * 1.4 - uTime * uSpeed + uSeed);
    float p2 = fract(vUv.x * 2.2 + uTime * (uSpeed * 0.65) + uSeed * 1.7);
    float pulse1 = exp(-pow(min(p1, 1.0 - p1) * 6.5, 2.0));
    float pulse2 = exp(-pow(min(p2, 1.0 - p2) * 8.5, 2.0)) * 0.65;
    float energy = clamp(pulse1 + pulse2, 0.0, 1.3);

    vec3 baseCol = mix(uColorA, uColorB, 0.5 + 0.5 * sin(vUv.x * 6.28318 + uSeed * 3.5));
    vec3 col = mix(baseCol, vec3(0.96, 0.99, 1.0), clamp(centerGlow * 0.35 + energy * 0.7, 0.0, 1.0));
    float depthFactor = mix(0.28, 1.0, vDepth);
    float alpha = (uOpacity + energy * 0.68) * (0.55 + 0.45 * centerGlow) * depthFactor * uBlend;
    gl_FragColor = vec4(col * (1.0 + energy * 0.45), clamp(alpha, 0.0, 0.98));
  }
`,ao=`
  vec3 displaceMembrane(vec3 pos, vec2 uv, float layerId, float t, vec2 cursor, float pulse) {
    float u = uv.x;
    float v = uv.y;
    float edgeMask = smoothstep(0.04, 0.96, v);
    float ruffle = sin(u * 18.84955 + t * 0.95 + layerId * 1.8) * 0.11 * edgeMask
                 + cos(u * 12.56637 - t * 1.25 + v * 4.2 + layerId) * 0.085 * edgeMask;
    float harmonic = sin(v * 6.28318 - t * 1.1 + layerId * 2.3) * 0.095;
    float curl = sin(pos.x * 2.3 + t * 0.85) * cos(pos.y * 2.1 - t * 0.75) * 0.085;

    vec3 nDir = normalize(pos + vec3(0.0001));
    vec3 displaced = pos + nDir * (ruffle + harmonic + pulse * 0.08 * edgeMask);
    displaced.x += curl * 0.85 + cursor.x * 0.16 * edgeMask;
    displaced.y += sin(u * 6.28318 + t * 0.7 + layerId) * 0.08 * edgeMask + cursor.y * 0.14 * edgeMask;
    displaced.z += cos(u * 9.42477 - t * 0.82 + layerId * 1.4) * 0.10 * edgeMask;
    return displaced;
  }
`,go=`
  attribute float aLayer;

  uniform float uTime;
  uniform float uPulse;
  uniform vec2 uCursor;

  varying vec2 vUv;
  varying float vLayer;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vDepth;

  ${ao}

  void main() {
    vUv = uv;
    vLayer = aLayer;
    vec3 p = displaceMembrane(position, uv, aLayer, uTime, uCursor, uPulse);
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    vDepth = smoothstep(8.2, 3.0, -mvPos.z);
    gl_Position = projectionMatrix * mvPos;
  }
`,yo=`
  uniform float uTime;
  uniform float uBlend;

  varying vec2 vUv;
  varying float vLayer;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vDepth;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float ndotv = abs(dot(N, V));
    float fresnel = pow(1.0 - clamp(ndotv, 0.0, 1.0), 2.0);
    float rimGlow = smoothstep(0.76, 1.0, vUv.y);
    float innerWarmth = smoothstep(0.55, 0.08, vUv.y);

    vec3 cCyan   = vec3(0.24, 0.88, 1.00);
    vec3 cIndigo = vec3(0.36, 0.42, 0.98);
    vec3 cViolet = vec3(0.68, 0.36, 0.98);
    vec3 cRose   = vec3(0.96, 0.44, 0.72);
    vec3 cCoral  = vec3(1.00, 0.58, 0.36);

    float hueWave = fract(vUv.x * 1.15 + vLayer * 0.21 + uTime * 0.04);
    vec3 col = mix(cCyan, cIndigo, smoothstep(0.0, 0.32, hueWave));
    col = mix(col, cViolet, smoothstep(0.28, 0.62, hueWave));
    col = mix(col, cRose, smoothstep(0.58, 0.88, hueWave));
    col = mix(col, cCyan, smoothstep(0.86, 1.0, hueWave));

    col = mix(col, cCoral, innerWarmth * 0.48);
    col += vec3(0.92, 0.97, 1.0) * (rimGlow * 0.56 + fresnel * 0.36);

    float grid = 0.85 + 0.15 * sin(vUv.x * 180.0) * sin(vUv.y * 90.0);
    float alpha = (0.09 + fresnel * 0.24 + rimGlow * 0.32 + innerWarmth * 0.09) * grid * mix(0.45, 1.0, vDepth) * uBlend;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), clamp(alpha, 0.0, 0.64));
  }
`,Mo=`
  attribute vec2 aUv;
  attribute float aLayer;
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPulse;
  uniform float uPixelRatio;
  uniform float uBlend;
  uniform vec2 uCursor;

  varying vec3 vColor;
  varying float vAlpha;

  ${ao}

  void main() {
    vec3 p;
    float alpha;
    if (aLayer < 0.0) {
      float t = uTime * 0.38 + aSeed * 6.28318;
      p = position;
      p.x += sin(t * 1.3 + aSeed * 9.0) * 0.16 + uCursor.x * 0.12;
      p.y += cos(t * 1.1 + aSeed * 7.0) * 0.16 + uCursor.y * 0.12;
      p.z += sin(t * 0.9 + aSeed * 11.0) * 0.14;
      alpha = (0.42 + 0.55 * pow(0.5 + 0.5 * sin(uTime * 2.6 + aSeed * 25.0), 2.0)) * uBlend;
    } else {
      p = displaceMembrane(position, aUv, aLayer, uTime, uCursor, uPulse);
      float rimBoost = smoothstep(0.68, 1.0, aUv.y);
      float shimmer = 0.74 + 0.26 * sin(uTime * 2.0 + aUv.x * 24.0 + aSeed * 12.0);
      alpha = (0.52 + rimBoost * 0.46) * shimmer * uBlend;
    }

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    float depthFade = smoothstep(8.6, 2.8, -mvPos.z);
    vColor = aColor;
    vAlpha = clamp(alpha * mix(0.32, 1.0, depthFade), 0.0, 1.0);

    float pt = aSize * uPixelRatio * (4.8 / max(1.8, -mvPos.z));
    gl_PointSize = clamp(pt, 1.2, 7.2);
    gl_Position = projectionMatrix * mvPos;
  }
`,xo=`
  uniform float uTime;
  uniform float uSpeed;
  uniform float uSeed;
  uniform float uWaveAmp;
  uniform float uTaperBoost;
  uniform vec2 uCursor;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vDepth;
  varying float vPhase;

  void main() {
    vUv = uv;
    float phase = fract(uv.x - uTime * uSpeed + uSeed);
    vPhase = phase;

    // Smoothly plump the glowing leading head and taper the tail to a fine thread
    float headMask = smoothstep(0.18, 0.94, phase) * smoothstep(1.0, 0.945, phase);
    vec3 p = position + normal * (uTaperBoost * (headMask - 0.38));

    if (uWaveAmp > 0.001) {
      float w = sin(uv.x * 18.84955 + uTime * 1.35 + uSeed * 6.2831) * uWaveAmp;
      p += normalize(p + vec3(0.0001)) * w;
      p.xy += uCursor * 0.045 * sin(uv.x * 6.2831 + uSeed);
    }

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    vDepth = smoothstep(8.6, 2.6, -mvPos.z);
    gl_Position = projectionMatrix * mvPos;
  }
`,bo=`
  uniform float uBlend;
  uniform vec3 uColorTail;
  uniform vec3 uColorHead;
  uniform float uBaseOpacity;
  uniform float uTrailLen;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vDepth;
  varying float vPhase;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float coreMask = pow(clamp(abs(dot(N, V)), 0.0, 1.0), 0.72);

    // Leading head sits around vPhase = 0.95, smoothly fading tail behind it
    float tailStart = 1.0 - uTrailLen;
    float trail = smoothstep(tailStart, 0.945, vPhase) * smoothstep(1.0, 0.955, vPhase);
    float head = pow(smoothstep(0.76, 0.955, vPhase) * smoothstep(1.0, 0.955, vPhase), 2.2);

    vec3 col = mix(uColorTail, uColorHead, clamp(trail * 0.75 + head * 0.5, 0.0, 1.0));
    col = mix(col, vec3(0.96, 1.0, 1.0), clamp(head * 0.85 + coreMask * trail * 0.25, 0.0, 1.0));

    float depthFactor = mix(0.22, 1.0, vDepth);
    float alpha = (uBaseOpacity + trail * 0.78 + head * 0.65) * (0.45 + 0.55 * coreMask) * depthFactor * uBlend;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(col * (1.0 + head * 0.65), clamp(alpha, 0.0, 0.98));
  }
`,Po=`
  attribute float aKind; // 0 = spiral vortex core, 1 = 5-petal folded caustic wings
  attribute float aPhase;
  attribute float aRidge;
  attribute float aSize;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPulse;
  uniform float uPixelRatio;
  uniform float uBlend;
  uniform vec2 uCursor;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float t = uTime;
    float r = length(p.xy);

    if (aKind < 0.5) {
      // Swirling galactic vortex core rotating faster near the center
      float swirl = t * (0.52 / (0.35 + r * 1.1));
      float cs = cos(swirl);
      float sn = sin(swirl);
      p.xy = mat2(cs, -sn, sn, cs) * p.xy;
      p.z += sin(r * 7.0 - t * 2.1 + aPhase * 6.2831) * 0.04;
    } else {
      // Sculpted 5-petal folded strange-attractor caustic wings breathing organically in 3D
      float breathe = 1.0 + sin(t * 0.95 + aPhase * 6.2831) * 0.045 + uPulse * 0.06;
      p *= breathe;
      float ripple = sin(r * 3.8 - t * 1.45 + aPhase * 12.566) * 0.065 * smoothstep(0.2, 1.4, r);
      p.z += ripple;
      float slowSwirl = t * 0.12;
      float cs = cos(slowSwirl);
      float sn = sin(slowSwirl);
      p.xy = mat2(cs, -sn, sn, cs) * p.xy;
    }

    // Smooth cursor gravitational swirl
    vec3 cWorld = vec3(uCursor.x * 1.55, uCursor.y * 1.15, 0.25);
    vec3 toC = cWorld - p;
    float dC = length(toC);
    float grav = exp(-dC * dC * 1.5);
    vec3 swirlDir = normalize(cross(toC, vec3(0.0, 0.0, 1.0)) + vec3(0.0001));
    p += (toC * 0.1 + swirlDir * 0.18) * grav;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    float depthFade = smoothstep(8.6, 2.7, -mvPos.z);

    float shimmer = pow(0.5 + 0.5 * sin(aPhase * 18.84955 - t * 2.2), 3.0);
    vColor = mix(aColor, vec3(0.98, 0.99, 1.0), aRidge * 0.36 + shimmer * 0.26 + grav * 0.28);
    float baseA = aKind < 0.5 ? (0.58 + (1.0 - smoothstep(0.0, 0.58, r)) * 0.4) : (0.28 + aRidge * 0.62);
    vAlpha = clamp((baseA + shimmer * 0.22 + grav * 0.2) * mix(0.22, 1.0, depthFade) * uBlend, 0.0, 1.0);

    float pt = aSize * uPixelRatio * (4.7 / max(1.8, -mvPos.z));
    gl_PointSize = clamp(pt, 1.0, 5.4);
    gl_Position = projectionMatrix * mvPos;
  }
`,Co=`
  attribute float aU;
  attribute float aV;
  attribute float aSpread;
  attribute float aKind; // 0 = multi-band twisted ribbon knot, 1 = gossamer inner filament, 2 = drifting stardust halo
  attribute float aSize;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPulse;
  uniform float uPixelRatio;
  uniform float uBlend;
  uniform vec2 uCursor;

  varying vec3 vColor;
  varying float vAlpha;

  vec3 trefoilPos(float u) {
    float x = sin(u) + 2.0 * sin(2.0 * u);
    float y = cos(u) - 2.0 * cos(2.0 * u);
    float z = -sin(3.0 * u) * 1.15;
    return vec3(x, y, z) * 0.54;
  }

  vec3 trefoilTan(float u) {
    float dx = cos(u) + 4.0 * cos(2.0 * u);
    float dy = -sin(u) + 4.0 * sin(2.0 * u);
    float dz = -3.0 * cos(3.0 * u) * 1.15;
    return normalize(vec3(dx, dy, dz));
  }

  void main() {
    vec3 p;
    float crossingGlow = 0.0;
    float edgeSparkle = 0.0;

    if (aKind < 1.5) {
      float speed = aKind < 0.5 ? 0.16 : -0.24;
      float u = aU + uTime * speed;
      vec3 center = trefoilPos(u);
      vec3 T = trefoilTan(u);
      vec3 refUp = abs(T.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
      vec3 N = normalize(cross(refUp, T));
      vec3 B = cross(T, N);

      // Sleek sculpted Mobius-ribbon cross-section (wide gossamer band, thin profile, zero chunky tube!)
      float twist = u * 1.5 + uTime * 0.28;
      float ct = cos(twist);
      float st = sin(twist);
      vec3 ribW = N * ct + B * st;
      vec3 ribH = -N * st + B * ct;

      float breath = 1.0 + 0.08 * sin(u * 6.0 - uTime * 1.4) + uPulse * 0.12;
      float bandHalfW = (aKind < 0.5 ? 0.40 : 0.20) * breath;
      float bandHalfH = (aKind < 0.5 ? 0.075 : 0.045) * breath;

      // aV in [-1..1] across ribbon width, aSpread in [-1..1] across thin thickness + airy outer haze
      float edgeBias = abs(aV);
      float wOff = aV * bandHalfW;
      float hOff = aSpread * bandHalfH * (1.0 + 0.65 * sin(u * 3.0 + aV * 4.0));
      p = center + ribW * wOff + ribH * hOff;

      // Cursor gentle magnetic parting
      vec2 toC = uCursor * vec2(1.55, 1.15) - p.xy;
      float dC = length(toC);
      float force = exp(-dC * dC * 1.45);
      p.xy += vec2(-toC.y, toC.x) * force * 0.18;
      p.z += force * 0.18 * sin(u * 3.0 + uTime * 1.8);

      // Warm luminous volumetric hotspot where knot ribbons cross near the core
      float distCenter = length(p);
      crossingGlow = smoothstep(1.05, 0.28, distCenter);
      edgeSparkle = smoothstep(0.65, 1.0, edgeBias);
    } else {
      // Ethereal drifting stardust halo around the knot
      float drift = uTime * 0.22 + aU * 6.28318;
      p = position;
      p.x += sin(drift * 1.1 + aV * 5.0) * 0.14 + uCursor.x * 0.1;
      p.y += cos(drift * 0.9 + aSpread * 7.0) * 0.14 + uCursor.y * 0.1;
      p.z += sin(drift * 0.8 + aU * 9.0) * 0.12;
      edgeSparkle = pow(0.5 + 0.5 * sin(uTime * 2.4 + aU * 31.0), 2.5);
    }

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    float depthFade = smoothstep(8.6, 2.7, -mvPos.z);

    // Warm pearl-rose glow at crossings, icy-cyan & deep twilight violet on outer sweeps
    vec3 warmCross = vec3(1.0, 0.76, 0.86);
    vec3 col = mix(aColor, warmCross, crossingGlow * 0.78);
    col = mix(col, vec3(0.98, 0.99, 1.0), edgeSparkle * 0.44 + crossingGlow * 0.32);
    vColor = col;

    float baseAlpha = aKind < 0.5
      ? (0.42 + edgeSparkle * 0.46 + crossingGlow * 0.38)
      : (aKind < 1.5 ? (0.58 + crossingGlow * 0.42) : (0.28 + edgeSparkle * 0.52));
    vAlpha = clamp(baseAlpha * mix(0.26, 1.0, depthFade) * uBlend, 0.0, 1.0);

    float pt = aSize * (1.0 + crossingGlow * 0.32) * uPixelRatio * (5.1 / max(1.8, -mvPos.z));
    gl_PointSize = clamp(pt, 1.15, 5.8);
    gl_Position = projectionMatrix * mvPos;
  }
`,So=`
  attribute float aShell; // 0 = inner core, 1 = middle sphere, 2 = outer cobalt sphere
  attribute float aLat;
  attribute float aLon;
  attribute float aSize;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPulse;
  uniform float uPixelRatio;
  uniform float uBlend;
  uniform vec2 uCursor;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float t = uTime;

    float speed = aShell < 0.5 ? 0.28 : (aShell < 1.5 ? -0.17 : 0.10);
    float ang = t * speed;
    float c = cos(ang);
    float s = sin(ang);
    p.xz = mat2(c, -s, s, c) * p.xz;

    // Delicate latitude-longitude harmonic wave relief
    float ripple = sin(aLat * 6.0 - t * 1.7 + aShell * 1.8) * cos(aLon * 4.0 + t * 1.1) * (0.028 + uPulse * 0.045);
    p *= (1.0 + ripple);
    p.xy += uCursor * (0.03 + aShell * 0.038);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    // Strong front-vs-back volumetric depth cue so all 3 concentric globes read unmistakably 3D
    float depthFade = smoothstep(8.2, 3.2, -mvPos.z);

    // Subtle Fresnel spherical silhouette rim brightening
    vec3 nView = normalize(mat3(modelViewMatrix) * normalize(p + vec3(0.0001)));
    float rim = pow(1.0 - clamp(abs(nView.z), 0.0, 1.0), 1.8);

    float dataPulse = pow(0.5 + 0.5 * sin(aLat * 3.0 + aLon * 2.0 - t * 2.5 + aShell * 2.1), 4.0);
    vColor = mix(aColor, vec3(0.92, 1.0, 1.0), dataPulse * 0.55 + rim * 0.25);

    float shellAlpha = aShell < 0.5 ? 0.88 : (aShell < 1.5 ? 0.76 : 0.68);
    float volFactor = mix(0.14, 1.0, depthFade) + rim * 0.28;
    vAlpha = clamp((shellAlpha + dataPulse * 0.3) * volFactor * uBlend, 0.0, 1.0);

    float pt = aSize * (1.0 + dataPulse * 0.32 + rim * 0.18) * uPixelRatio * (4.9 / max(1.8, -mvPos.z));
    gl_PointSize = clamp(pt, 1.1, 6.2);
    gl_Position = projectionMatrix * mvPos;
  }
`;function to(R,z,b,G){const W=R*Math.PI*2,we=.24+b*.04,_=1.48+b%2*.16,U=Ge.lerp(we,_,z),T=3+b%3,ae=Math.sin(W*T+b*1.45)*.26*Math.pow(z,1.35),ne=Math.sin(W*(T+1)+z*3.8+b*2.1)*.34*z+Math.cos(z*Math.PI*1.5+b)*.24,V=U+ae;G.set(Math.cos(W)*V,Math.sin(W)*V*.88,ne);const D=new oo(.58*Math.sin(b*1.35+.4),.72*Math.cos(b*1.15),b*.62);return G.applyEuler(D),G}function Ao(R){const z=R?2400:5200,b=5,G=R?48:84,W=R?20:40,we=b*G*W,_=z+we,U=new Float32Array(_*3),T=new Float32Array(_),ae=new Float32Array(_),ne=new Float32Array(_),V=new Float32Array(_),D=new Float32Array(_*3),M=new d("#f0f9ff"),g=new d("#60c5ff"),N=new d("#6366f1"),ge=new d("#c084fc"),h=new d("#fb7185"),We=new d("#fb923c"),w=new d;let l=0;const _e=5;for(let P=0;P<z;P++){const x=Math.pow(Math.random(),1.25),X=P%_e,I=x*.62,O=X/_e*Math.PI*2+Math.log(1+I*6.5)*2.4+(Math.random()-.5)*(.24+x*.32),k=(Math.random()-.5)*.14*(1-x*.45);U[l*3]=Math.cos(O)*I,U[l*3+1]=Math.sin(O)*I,U[l*3+2]=k,T[l]=0,ae[l]=x,ne[l]=1-x*.45,V[l]=1.15-x*.3+Math.random()*1.4,x<.32?w.copy(M).lerp(g,x/.32):x<.68?w.copy(g).lerp(N,(x-.32)/.36):w.copy(N).lerp(ge,(x-.68)/.32),D[l*3]=w.r,D[l*3+1]=w.g,D[l*3+2]=w.b,l++}const Q=new J;for(let P=0;P<b;P++){const x=P/b*Math.PI*2+.18,X=new oo(.34*Math.sin(x),.34*Math.cos(x),x);for(let I=0;I<W;I++){const ee=I/Math.max(1,W-1),O=.5-.5*Math.cos(ee*Math.PI),k=Math.abs(O-.5)*2;for(let re=0;re<G;re++){const C=re/Math.max(1,G-1),rt=.22+C*1.38,De=Math.sin(Math.pow(C,.72)*Math.PI)*.62,te=(O-.5)*2*De,q=C*C*.36,se=Math.sin(O*Math.PI*2+C*3.4)*.28*Math.sin(C*Math.PI)+Math.cos(C*Math.PI*1.5)*.14*(O-.5),ie=(Math.random()-.5)*.016;Q.set(rt+ie,te+q+ie,se+ie),Q.applyEuler(X),U[l*3]=Q.x,U[l*3+1]=Q.y,U[l*3+2]=Q.z,T[l]=1,ae[l]=C+P*.2;const ye=Math.pow(k,1.8)*.85+Math.pow(C,2.2)*.35;ne[l]=Math.min(1,ye),V[l]=.95+ye*1.15+Math.random()*.4,C<.35?w.copy(g).lerp(N,C/.35):C<.74?w.copy(N).lerp(ge,(C-.35)/.39):w.copy(ge).lerp(P%2===0?h:We,(C-.74)/.26),k>.78&&w.lerp(M,(k-.78)*2.2),D[l*3]=w.r,D[l*3+1]=w.g,D[l*3+2]=w.b,l++}}}return{positions:U,kinds:T,phases:ae,ridges:ne,sizes:V,colors:D}}function To({activePlane:R,onSelectPlane:z}){const b=he[(he.indexOf(R)+1)%he.length];return L.jsx("button",{type:"button",onClick:()=>z(b),className:"grid h-full w-full cursor-pointer place-items-center bg-transparent p-4","data-v4-prism-fallback":!0,"aria-label":"Cycle Playground visual scene",children:L.jsxs("svg",{viewBox:"0 0 360 280",className:"h-full max-h-[260px] w-full max-w-[320px]",children:[L.jsx("defs",{children:L.jsxs("radialGradient",{id:"v4-fb-glow",cx:"50%",cy:"50%",r:"50%",children:[L.jsx("stop",{offset:"0%",stopColor:R==="learn"?"#38e8ff":R==="decide"?"#f472b6":R==="explore"?"#a78bfa":"#38bdf8",stopOpacity:"0.45"}),L.jsx("stop",{offset:"100%",stopColor:"#040a14",stopOpacity:"0"})]})}),L.jsx("circle",{cx:"180",cy:"140",r:"120",fill:"url(#v4-fb-glow)"}),L.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",fill:"none",stroke:"#38e8ff",strokeOpacity:"0.55",strokeWidth:"1.2"}),L.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",transform:"rotate(58 180 140)",fill:"none",stroke:"#a78bfa",strokeOpacity:"0.5",strokeWidth:"1.2"}),L.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",transform:"rotate(-58 180 140)",fill:"none",stroke:"#f472b6",strokeOpacity:"0.5",strokeWidth:"1.2"})]})})}function ko({expanded:R,activePlane:z,pulseKey:b,onSelectPlane:G,onHoverPlaneChange:W,className:we}){const _=be.useRef(null),U=be.useRef({onSelectPlane:G,onHoverPlaneChange:W});U.current.onSelectPlane=G,U.current.onHoverPlaneChange=W;const T=be.useRef({expanded:R,activePlane:z,pulse:0});T.current.expanded=R,T.current.activePlane=z;const[ae,ne]=be.useState(!1);return be.useEffect(()=>{b>0&&(T.current.pulse=1)},[b]),be.useEffect(()=>{var Yt,Xt;const V=_.current;if(!V)return;const D=(Xt=(Yt=window.matchMedia)==null?void 0:Yt.call(window,"(prefers-reduced-motion: reduce)").matches)!=null?Xt:!1,M=window.innerWidth<768;let g;try{g=new uo({antialias:!0,alpha:!0,powerPreference:"high-performance"})}catch{ne(!0);return}const N=Math.min(window.devicePixelRatio||1,2);g.setPixelRatio(N),g.setClearColor(0,0),g.outputColorSpace=vo,g.toneMapping=po,g.toneMappingExposure=1.15,g.domElement.style.width="100%",g.domElement.style.height="100%",g.domElement.style.display="block",g.domElement.style.touchAction="none",g.domElement.style.cursor="grab",V.appendChild(g.domElement);const ge=[],h=e=>(ge.push(e),e),We=new fo,w=new mo(38,1,.1,40);w.position.set(0,.08,5.7);const l=new Z;We.add(l);const _e=(e,t,n,o,i,a,u,f,r=0,s=!1)=>{const F=new Qt(e,s),m=h(new eo(F,n,t,6,s)),A=h(new K({uniforms:{uTime:{value:0},uBlend:{value:1},uColorA:{value:new d(o)},uColorB:{value:new d(i)},uOpacity:{value:a},uSpeed:{value:u},uWaveAmp:{value:r},uSeed:{value:f},uCursor:{value:new $(0,0)}},vertexShader:ho,fragmentShader:wo,transparent:!0,depthWrite:!1,blending:Y}));return{mesh:new Ce(m,A),mat:A}},Q=(e,t,n,o,i,a,u,f,r,s=0,F=.008,m=!0)=>{const A=new Qt(e,m),B=h(new eo(A,n,t,6,m)),me=h(new K({uniforms:{uTime:{value:0},uBlend:{value:1},uColorTail:{value:new d(o)},uColorHead:{value:new d(i)},uBaseOpacity:{value:a},uTrailLen:{value:u},uSpeed:{value:f},uSeed:{value:r},uWaveAmp:{value:s},uTaperBoost:{value:F},uCursor:{value:new $(0,0)}},vertexShader:xo,fragmentShader:bo,transparent:!0,depthWrite:!1,blending:Y}));return{mesh:new Ce(B,me),mat:me}},P=new Z;l.add(P);const x=5,X=M?64:96,I=M?22:34,ee=h(new K({uniforms:{uTime:{value:0},uPulse:{value:0},uBlend:{value:1},uCursor:{value:new $(0,0)}},vertexShader:go,fragmentShader:yo,transparent:!0,depthWrite:!1,side:$t,blending:Y})),O=[],k=new J;for(let e=0;e<x;e++){const t=[],n=[],o=[],i=[],a=[];for(let m=0;m<=I;m++){const A=m/I;for(let B=0;B<=X;B++){const me=B/X;to(me,A,e,k),t.push(k.x,k.y,k.z),n.push(me,A),o.push(e),m===I&&B<X&&a.push(k.clone())}}const u=X+1;for(let m=0;m<I;m++)for(let A=0;A<X;A++){const B=m*u+A,me=B+1,qt=(m+1)*u+A,Zt=qt+1;i.push(B,me,Zt,B,Zt,qt)}const f=h(new Pe);f.setAttribute("position",new Ie(t,3)),f.setAttribute("uv",new Ie(n,2)),f.setAttribute("aLayer",new Ie(o,1)),f.setIndex(i),f.computeVertexNormals(),P.add(new Ce(f,ee));const r=e%2===0?"#5ef2ff":"#c084fc",s=e%2===0?"#f472b6":"#fb923c",F=_e(a,.009,96,r,s,.36,.22+e*.04,e*.23,.04,!0);O.push(F),P.add(F.mesh)}const re=M?64:112,C=M?16:25,rt=x*re*C,De=M?220:480,te=rt+De,q=new Float32Array(te*3),se=new Float32Array(te*2),ie=new Float32Array(te),ye=new Float32Array(te),st=new Float32Array(te),le=new Float32Array(te*3),Me=[new d("#38e8ff"),new d("#6366f1"),new d("#a855f7"),new d("#f472b6"),new d("#fb923c"),new d("#e0f2fe")],y=new d;let p=0;for(let e=0;e<x;e++)for(let t=0;t<C;t++){const n=(t+.35)/C;for(let o=0;o<re;o++){const i=o/re;to(i,n,e,k),q[p*3]=k.x,q[p*3+1]=k.y,q[p*3+2]=k.z,se[p*2]=i,se[p*2+1]=n,ie[p]=e;const a=n>.84;ye[p]=a?2.1+o%3*.45:1.15+t%3*.32,st[p]=(o*.013+t*.07+e*.19)%1;const u=(i*4+e*.75)%4,f=Math.floor(u),r=(f+1)%4;y.copy(Me[f]).lerp(Me[r],u-f),n<.36?y.lerp(Me[4],(.36-n)*1.85):a&&y.lerp(Me[5],.45),le[p*3]=y.r,le[p*3+1]=y.g,le[p*3+2]=y.b,p++}}for(let e=0;e<De;e++){const t=1.15+Math.random()*.85,n=Math.random()*Math.PI*2,o=Math.acos(2*Math.random()-1);q[p*3]=t*Math.sin(o)*Math.cos(n),q[p*3+1]=t*Math.cos(o)*.85,q[p*3+2]=t*Math.sin(o)*Math.sin(n),se[p*2]=0,se[p*2+1]=1,ie[p]=-1,ye[p]=1.4+Math.random()*2.1,st[p]=Math.random();const i=Me[e%Me.length];le[p*3]=i.r,le[p*3+1]=i.g,le[p*3+2]=i.b,p++}const ce=h(new Pe);ce.setAttribute("position",new v(q,3)),ce.setAttribute("aUv",new v(se,2)),ce.setAttribute("aLayer",new v(ie,1)),ce.setAttribute("aSize",new v(ye,1)),ce.setAttribute("aColor",new v(le,3)),ce.setAttribute("aSeed",new v(st,1));const Se=h(new K({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:N},uBlend:{value:1},uCursor:{value:new $(0,0)}},vertexShader:Mo,fragmentShader:nt,transparent:!0,depthWrite:!1,blending:Y}));P.add(new at(ce,Se));const Ae=new Z;l.add(Ae);const xe=Ao(M),ue=h(new Pe);ue.setAttribute("position",new v(xe.positions,3)),ue.setAttribute("aKind",new v(xe.kinds,1)),ue.setAttribute("aPhase",new v(xe.phases,1)),ue.setAttribute("aRidge",new v(xe.ridges,1)),ue.setAttribute("aSize",new v(xe.sizes,1)),ue.setAttribute("aColor",new v(xe.colors,3));const Te=h(new K({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:N},uBlend:{value:0},uCursor:{value:new $(0,0)}},vertexShader:Po,fragmentShader:nt,transparent:!0,depthWrite:!1,blending:Y})),Be=new Z;Ae.add(Be),Be.add(new at(ue,Te));const no=h(new Jt(2.1,2.1)),it=h(new K({uniforms:{uTime:{value:0},uBlend:{value:0}},vertexShader:`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform float uTime;
          uniform float uBlend;
          varying vec2 vUv;
          void main() {
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            float ang = atan(p.y, p.x);
            float swirl = 0.5 + 0.5 * sin(ang * 5.0 - r * 7.5 + uTime * 1.4);
            float core = exp(-r * r * 11.0);
            float halo = exp(-r * r * 3.4) * (0.65 + 0.35 * swirl);
            vec3 col = mix(vec3(0.38, 0.32, 0.96), vec3(0.25, 0.82, 1.0), exp(-r * r * 4.5));
            col = mix(col, vec3(0.98, 0.58, 0.72), smoothstep(0.35, 0.95, r) * 0.45);
            col += vec3(0.95, 0.99, 1.0) * core * 0.9;
            float alpha = (core * 0.65 + halo * 0.26) * uBlend;
            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
          }
        `,transparent:!0,depthWrite:!1,blending:Y}));Be.add(new Ce(no,it));const ro=[{rx:1.88,ry:.96,rot:[.46,.24,.35],tail:"#ff5e3a",head:"#fde68a",speed:.22,seed:.12},{rx:1.82,ry:.88,rot:[-.52,-.35,-.42],tail:"#fb7185",head:"#ff9e64",speed:-.19,seed:.48},{rx:1.92,ry:1.04,rot:[.22,.65,1.18],tail:"#38bdf8",head:"#e0f2fe",speed:.17,seed:.76},{rx:1.72,ry:.84,rot:[-.34,.55,-1.08],tail:"#a78bfa",head:"#f9a8d4",speed:-.21,seed:.31}],xt=[];ro.forEach(e=>{const t=new Z;t.rotation.set(e.rot[0],e.rot[1],e.rot[2]),Ae.add(t);const n=[],o=104;for(let a=0;a<o;a++){const u=a/o*Math.PI*2;n.push(new J(Math.cos(u)*e.rx,Math.sin(u)*e.ry,Math.sin(u*2)*.24))}const i=Q(n,.0085,112,e.tail,e.head,.04,.62,e.speed,e.seed,.014,.006,!0);t.add(i.mesh),xt.push({...i,pivot:t,speed:e.speed*.35})});const ze=new Z;l.add(ze);const Ve=new Z;ze.add(Ve);const Ne=M?120:180,ke=10,bt=[],Pt=[],Ct=[],Oe=new J,Fe=new J,Re=new J,je=new J,St=new J;for(let e=0;e<=Ne;e++){const t=e/Ne*Math.PI*2;Oe.set(Math.sin(t)+2*Math.sin(2*t),Math.cos(t)-2*Math.cos(2*t),-Math.sin(3*t)*1.15).multiplyScalar(.54),Fe.set(Math.cos(t)+4*Math.cos(2*t),-Math.sin(t)+4*Math.sin(2*t),-3*Math.cos(3*t)*1.15).normalize(),St.set(Math.abs(Fe.y)<.9?0:1,Math.abs(Fe.y)<.9?1:0,0),Re.crossVectors(St,Fe).normalize(),je.crossVectors(Fe,Re);const n=t*1.5,o=Math.cos(n),i=Math.sin(n),a=Re.x*o+je.x*i,u=Re.y*o+je.y*i,f=Re.z*o+je.z*i;for(let r=0;r<=ke;r++){const s=r/ke*2-1;bt.push(Oe.x+a*s*.36,Oe.y+u*s*.36,Oe.z+f*s*.36),Pt.push(e/Ne,r/ke)}}const At=ke+1;for(let e=0;e<Ne;e++)for(let t=0;t<ke;t++){const n=e*At+t,o=n+1,i=(e+1)*At+t,a=i+1;Ct.push(n,o,a,n,a,i)}const He=h(new Pe);He.setAttribute("position",new Ie(bt,3)),He.setAttribute("uv",new Ie(Pt,2)),He.setIndex(Ct);const lt=h(new K({uniforms:{uTime:{value:0},uBlend:{value:0}},vertexShader:`
          varying vec2 vUv;
          varying float vDist;
          void main() {
            vUv = uv;
            vDist = length(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform float uTime;
          uniform float uBlend;
          varying vec2 vUv;
          varying float vDist;
          void main() {
            float edge = abs(vUv.y - 0.5) * 2.0;
            float rim = smoothstep(0.45, 0.98, edge);
            float crossHot = smoothstep(1.15, 0.32, vDist);
            float sheen = 0.5 + 0.5 * sin(vUv.x * 18.84955 - uTime * 1.1);
            vec3 cIce = vec3(0.26, 0.72, 1.0);
            vec3 cViolet = vec3(0.52, 0.42, 0.96);
            vec3 cRose = vec3(1.0, 0.72, 0.84);
            vec3 col = mix(cIce, cViolet, 0.5 + 0.5 * sin(vUv.x * 6.28318));
            col = mix(col, cRose, clamp(crossHot * 0.8 + sheen * 0.25, 0.0, 1.0));
            col += vec3(1.0, 0.96, 0.99) * rim * 0.35;
            float alpha = (0.045 + rim * 0.13 + crossHot * 0.14) * uBlend;
            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.28));
          }
        `,transparent:!0,depthWrite:!1,side:$t,blending:Y}));Ve.add(new Ce(He,lt));const ct=M?8200:18500,ut=M?1200:2600,Tt=M?1100:2400,ve=ct+ut+Tt,Ke=new Float32Array(ve*3),Ye=new Float32Array(ve),Xe=new Float32Array(ve),qe=new Float32Array(ve),Ze=new Float32Array(ve),$e=new Float32Array(ve),j=new Float32Array(ve*3),Bt=new d("#7dd3fc"),zt=new d("#38bdf8"),so=new d("#818cf8"),vt=new d("#f8fafc"),Vt=new d("#fbcfe8");let c=0;for(let e=0;e<ct;e++){const t=e/ct*Math.PI*2+(Math.random()-.5)*.01,n=Math.random(),o=Math.cos(n*Math.PI),i=(Math.random()-.5)*2*Math.pow(Math.random(),.7);Ye[c]=t,Xe[c]=o,qe[c]=i,Ze[c]=0,$e[c]=.85+Math.pow(Math.random(),1.8)*1.45;const a=Math.abs(o),u=.5+.5*Math.sin(t*2+o*1.2);u<.45?y.copy(so).lerp(zt,u/.45):y.copy(zt).lerp(Bt,(u-.45)/.55),a>.72&&y.lerp(vt,(a-.72)*2.4),j[c*3]=y.r,j[c*3+1]=y.g,j[c*3+2]=y.b,c++}for(let e=0;e<ut;e++){const t=e/ut*Math.PI*2,n=(Math.random()-.5)*2;Ye[c]=t,Xe[c]=n,qe[c]=(Math.random()-.5)*1.4,Ze[c]=1,$e[c]=.9+Math.random()*1.2,y.copy(Vt).lerp(vt,.5+.5*Math.cos(t*3)),j[c*3]=y.r,j[c*3+1]=y.g,j[c*3+2]=y.b,c++}for(let e=0;e<Tt;e++){const t=1.05+Math.pow(Math.random(),.75)*1.05,n=Math.random()*Math.PI*2,o=Math.acos(2*Math.random()-1);Ke[c*3]=t*Math.sin(o)*Math.cos(n),Ke[c*3+1]=t*Math.cos(o)*.78,Ke[c*3+2]=t*Math.sin(o)*Math.sin(n),Ye[c]=Math.random(),Xe[c]=Math.random(),qe[c]=Math.random(),Ze[c]=2,$e[c]=.8+Math.pow(Math.random(),1.6)*1.6,y.copy(e%3===0?Vt:e%3===1?Bt:vt),j[c*3]=y.r,j[c*3+1]=y.g,j[c*3+2]=y.b,c++}const oe=h(new Pe);oe.setAttribute("position",new v(Ke,3)),oe.setAttribute("aU",new v(Ye,1)),oe.setAttribute("aV",new v(Xe,1)),oe.setAttribute("aSpread",new v(qe,1)),oe.setAttribute("aKind",new v(Ze,1)),oe.setAttribute("aSize",new v($e,1)),oe.setAttribute("aColor",new v(j,3));const Ue=h(new K({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:N},uBlend:{value:0},uCursor:{value:new $(0,0)}},vertexShader:Co,fragmentShader:nt,transparent:!0,depthWrite:!1,blending:Y}));Ve.add(new at(oe,Ue));const kt=h(new Jt(4.2,4.2));kt.rotateX(-Math.PI*.5);const Ft=h(new K({uniforms:{uBlend:{value:0}},vertexShader:`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform float uBlend;
          varying vec2 vUv;
          void main() {
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            float aura = exp(-r * r * 3.8);
            vec3 col = mix(vec3(0.45, 0.52, 0.96), vec3(0.95, 0.68, 0.82), exp(-r * r * 6.5));
            gl_FragColor = vec4(col, aura * 0.24 * uBlend);
          }
        `,transparent:!0,depthWrite:!1,blending:Y})),Rt=new Ce(kt,Ft);Rt.position.y=-1.52,ze.add(Rt);const de=new Z;l.add(de);const io=[{id:0,r:.54,latBands:M?20:32,lonPerBand:M?54:88,colA:"#67f8ff",colB:"#e0fdff"},{id:1,r:1.1,latBands:M?28:46,lonPerBand:M?76:128,colA:"#0ea5e9",colB:"#38e8ff"},{id:2,r:1.66,latBands:M?32:52,lonPerBand:M?88:148,colA:"#1d4ed8",colB:"#0ea5e9"}],dt=[];io.forEach(e=>{const t=new d(e.colA),n=new d(e.colB);for(let o=1;o<e.latBands;o++){const a=o/e.latBands*Math.PI,u=Math.sin(a),f=Math.max(14,Math.round(e.lonPerBand*Math.max(.24,u)));for(let r=0;r<f;r++){const s=r/f*Math.PI*2,F=e.r*u*Math.cos(s),m=e.r*Math.cos(a),A=e.r*u*Math.sin(s),B=t.clone().lerp(n,.5+.5*Math.cos(a*2+s));dt.push({x:F,y:m,z:A,shell:e.id,lat:a,lon:s,sz:e.id===0?1.85:e.id===1?1.55:1.35,col:B})}}});const pe=dt.length,Je=new Float32Array(pe*3),Ut=new Float32Array(pe),Et=new Float32Array(pe),Lt=new Float32Array(pe),It=new Float32Array(pe),Qe=new Float32Array(pe*3);for(let e=0;e<pe;e++){const t=dt[e];Je[e*3]=t.x,Je[e*3+1]=t.y,Je[e*3+2]=t.z,Ut[e]=t.shell,Et[e]=t.lat,Lt[e]=t.lon,It[e]=t.sz,Qe[e*3]=t.col.r,Qe[e*3+1]=t.col.g,Qe[e*3+2]=t.col.b}const fe=h(new Pe);fe.setAttribute("position",new v(Je,3)),fe.setAttribute("aShell",new v(Ut,1)),fe.setAttribute("aLat",new v(Et,1)),fe.setAttribute("aLon",new v(Lt,1)),fe.setAttribute("aSize",new v(It,1)),fe.setAttribute("aColor",new v(Qe,3));const Ee=h(new K({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:N},uBlend:{value:0},uCursor:{value:new $(0,0)}},vertexShader:So,fragmentShader:nt,transparent:!0,depthWrite:!1,blending:Y}));de.add(new at(fe,Ee));const Gt=[];for(let e=0;e<12;e++){const t=new Z;t.rotation.set(e*.56,e*.84,(e%3-1)*.52),de.add(t);const n=e<3,o=e>=3&&e<8,i=n?.565:o?1.125:1.685,a=n?.018:o?.015:.013,u=[],f=128,r=3+e%3;for(let F=0;F<f;F++){const m=F/f*Math.PI*2,A=.22+.56*Math.sin(m*r+e*1.15),B=Math.PI*.5+A;u.push(new J(i*Math.sin(B)*Math.cos(m),i*Math.cos(B),i*Math.sin(B)*Math.sin(m)))}const s=Q(u,a,136,n?"#06b6d4":"#0284c7",n?"#a5f3fc":"#5ef2ff",.02,n?.68:.58,(e%2===0?1:-1)*(.24+e%4*.05),e*.29%1,.012,n?.012:.01,!0);t.add(s.mesh),Gt.push({...s,pivot:t,speed:(e%2===0?1:-1)*(.12+e%3*.05)})}const Wt=()=>{const e=V.clientWidth||440,t=V.clientHeight||360;w.aspect=e/t,w.updateProjectionMatrix(),g.setSize(e,t,!1)};Wt();const _t=new ResizeObserver(Wt);_t.observe(V);let Dt=!0;const Nt=new IntersectionObserver(e=>{e[0]&&(Dt=e[0].isIntersecting)},{threshold:.02});Nt.observe(V);let Le=!1,pt=0,ft=0,mt=0,ht=.14,wt=-.18,gt=.14,yt=-.18;const et=new $(0,0),E=new $(0,0),S=g.domElement,Ot=e=>{Le=!0,pt=e.clientX,ft=e.clientY,mt=0,S.style.cursor="grabbing";try{S.setPointerCapture(e.pointerId)}catch{}},jt=e=>{const t=S.getBoundingClientRect();if(t.width&&t.height&&(et.x=Ge.clamp((e.clientX-t.left)/t.width*2-1,-1,1),et.y=Ge.clamp(-((e.clientY-t.top)/t.height*2-1),-1,1)),Le){const n=e.clientX-pt,o=e.clientY-ft;mt+=Math.hypot(n,o),pt=e.clientX,ft=e.clientY,wt=Ge.clamp(wt+n*.008,-1.1,1.1),ht=Ge.clamp(ht+o*.007,-.78,.78)}},tt=e=>{if(Le){Le=!1,S.style.cursor="grab";try{S.releasePointerCapture(e.pointerId)}catch{}if(mt<7){const t=he.indexOf(T.current.activePlane),n=he[(t+1)%he.length];U.current.onSelectPlane(n)}}},Ht=()=>{Le||(et.set(0,0),S.style.cursor="grab")};S.addEventListener("pointerdown",Ot),S.addEventListener("pointermove",jt),S.addEventListener("pointerup",tt),S.addEventListener("pointercancel",tt),S.addEventListener("pointerleave",Ht);const H={learn:T.current.activePlane==="learn"?1:0,decide:T.current.activePlane==="decide"?1:0,explore:T.current.activePlane==="explore"?1:0,generate:T.current.activePlane==="generate"?1:0},lo={learn:P,decide:Ae,explore:ze,generate:de};let Mt=0,ot=performance.now();const co=ot,Kt=e=>{if(Mt=requestAnimationFrame(Kt),!Dt){ot=e;return}const t=Math.min((e-ot)*.001,.05);ot=e;const n=(e-co)*.001,o=T.current,i=D?.08:o.expanded?1:.32,a=n*i;o.pulse=Math.max(0,o.pulse*Math.pow(.08,t));const u=1-Math.exp(-7.2*t);E.lerp(et,u),gt+=(ht-E.y*.2-gt)*u,yt+=(wt+E.x*.26-yt)*u,w.position.x=Math.sin(a*.24)*.26+E.x*.16,w.position.y=.08+Math.cos(a*.2)*.15+E.y*.12,w.lookAt(0,0,0),l.rotation.x=gt,l.rotation.y=yt;const f=1-Math.exp(-10.5*t);if(he.forEach(r=>{const s=o.activePlane===r;H[r]=s?H[r]+(1-H[r])*f:0,s&&1-H[r]<.002&&(H[r]=1);const F=H[r],m=lo[r];if(m.visible=s,s){const A=(.9+.1*F)*(1+o.pulse*.04);m.scale.setScalar(A)}}),P.visible){const r=H.learn;P.rotation.y=a*.16,P.rotation.z=Math.sin(a*.25)*.08,ee.uniforms.uTime.value=a,ee.uniforms.uPulse.value=o.pulse,ee.uniforms.uBlend.value=r,ee.uniforms.uCursor.value.copy(E),Se.uniforms.uTime.value=a,Se.uniforms.uPulse.value=o.pulse,Se.uniforms.uBlend.value=r,Se.uniforms.uCursor.value.copy(E),O.forEach(s=>{s.mat.uniforms.uTime.value=a,s.mat.uniforms.uBlend.value=r,s.mat.uniforms.uCursor.value.copy(E)})}if(Ae.visible){const r=H.decide;Be.rotation.y=Math.sin(a*.22)*.28,Be.rotation.x=Math.cos(a*.18)*.16,Te.uniforms.uTime.value=a,Te.uniforms.uPulse.value=o.pulse,Te.uniforms.uBlend.value=r,Te.uniforms.uCursor.value.copy(E),it.uniforms.uTime.value=a,it.uniforms.uBlend.value=r,xt.forEach(s=>{s.pivot.rotation.z+=s.speed*t*i,s.mat.uniforms.uTime.value=a,s.mat.uniforms.uBlend.value=r,s.mat.uniforms.uCursor.value.copy(E)})}if(ze.visible){const r=H.explore;Ve.rotation.y=a*.16,Ve.rotation.x=.26+Math.sin(a*.22)*.12,lt.uniforms.uTime.value=a,lt.uniforms.uBlend.value=r,Ue.uniforms.uTime.value=a,Ue.uniforms.uPulse.value=o.pulse,Ue.uniforms.uBlend.value=r,Ue.uniforms.uCursor.value.copy(E),Ft.uniforms.uBlend.value=r}if(de.visible){const r=H.generate;de.rotation.x=.22+Math.sin(a*.22)*.1,de.rotation.z=Math.cos(a*.18)*.08,Ee.uniforms.uTime.value=a,Ee.uniforms.uPulse.value=o.pulse,Ee.uniforms.uBlend.value=r,Ee.uniforms.uCursor.value.copy(E),Gt.forEach(s=>{s.pivot.rotation.y+=s.speed*t*i,s.mat.uniforms.uTime.value=a,s.mat.uniforms.uBlend.value=r,s.mat.uniforms.uCursor.value.copy(E)})}g.render(We,w)};return Mt=requestAnimationFrame(Kt),()=>{cancelAnimationFrame(Mt),_t.disconnect(),Nt.disconnect(),S.removeEventListener("pointerdown",Ot),S.removeEventListener("pointermove",jt),S.removeEventListener("pointerup",tt),S.removeEventListener("pointercancel",tt),S.removeEventListener("pointerleave",Ht),ge.forEach(e=>e.dispose()),g.dispose(),S.parentNode===V&&V.removeChild(S)}},[]),ae?L.jsx("div",{className:we,children:L.jsx(To,{activePlane:z,onSelectPlane:G})}):L.jsx("div",{ref:_,className:we,"data-v4-playground-webgl":!0,"data-active-motion-world":z})}export{ko as SpatialPlayground3D};
