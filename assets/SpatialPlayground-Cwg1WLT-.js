import{j as e}from"./radix-hxU_YUT9.js";import{r as h,L as zt}from"./react-BLFSDxtj.js";import{c as Aa,u as ha,A as vt,V as Ta,B as za,a as ne,S as pt,L as Ba}from"./index-CuPNVUJd.js";import{f as ce}from"./copy-ub9LZnA8.js";import{P as At,b as Tt,a as ia,f as La,K as Ra,O as Va,c as Ea}from"./KnowledgeUniverse3D-BBZka-Xy.js";import{W as Fa,S as Ua,A as Ia,a as Da,P as _a,G as ge,b as he,c as fe,D as la,V as be,d as we,B as ze,F as Ke,M as Be,C as B,e as z,f as ct,g as ca,E as fa,h as da,T as ua,i as Ye,j as xa}from"./three.module-4b3G-0Jz.js";import{S as Wa}from"./parts-BomU1Tqm.js";import{a as ga,v as ba}from"./hooks-DMjY5c-3.js";import{W as Ga}from"./wand-sparkles-DIg0EI25.js";import{P as wa}from"./pause-PiGMjcHO.js";import{P as ya}from"./play-C3HUvMMf.js";import{R as ma}from"./rotate-ccw-CkJ-uFUO.js";/**
 * @license lucide-react v0.462.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Oa=Aa("Crosshair",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"22",x2:"18",y1:"12",y2:"12",key:"l9bcsi"}],["line",{x1:"6",x2:"2",y1:"12",y2:"12",key:"13hhkx"}],["line",{x1:"12",x2:"12",y1:"6",y2:"2",key:"10w3f3"}],["line",{x1:"12",x2:"12",y1:"22",y2:"18",key:"15g9kq"}]]),Ae=["learn","decide","explore","generate"],dt=`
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
`,Ka=`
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
`,Ha=`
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
`,Ca=`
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
`,Ya=`
  attribute float aLayer;

  uniform float uTime;
  uniform float uPulse;
  uniform vec2 uCursor;

  varying vec2 vUv;
  varying float vLayer;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vDepth;

  ${Ca}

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
`,qa=`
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
`,Xa=`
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

  ${Ca}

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
`,$a=`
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
`,Za=`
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
`,Ja=`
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
`,Qa=`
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
`,eo=`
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
`;function pa(m,o,A,$){const H=m*Math.PI*2,de=.24+A*.04,D=1.48+A%2*.16,d=Ye.lerp(de,D,o),R=3+A%3,_=Math.sin(H*R+A*1.45)*.26*Math.pow(o,1.35),Z=Math.sin(H*(R+1)+o*3.8+A*2.1)*.34*o+Math.cos(o*Math.PI*1.5+A)*.24,x=d+_;$.set(Math.cos(H)*x,Math.sin(H)*x*.88,Z);const U=new fa(.58*Math.sin(A*1.35+.4),.72*Math.cos(A*1.15),A*.62);return $.applyEuler(U),$}function to(m){const o=m?2400:5200,A=5,$=m?48:84,H=m?20:40,de=A*$*H,D=o+de,d=new Float32Array(D*3),R=new Float32Array(D),_=new Float32Array(D),Z=new Float32Array(D),x=new Float32Array(D),U=new Float32Array(D*3),k=new B("#f0f9ff"),j=new B("#60c5ff"),F=new B("#6366f1"),ae=new B("#c084fc"),b=new B("#fb7185"),xe=new B("#fb923c"),S=new B;let p=0;const Y=5;for(let E=0;E<o;E++){const T=Math.pow(Math.random(),1.25),re=E%Y,P=T*.62,J=re/Y*Math.PI*2+Math.log(1+P*6.5)*2.4+(Math.random()-.5)*(.24+T*.32),s=(Math.random()-.5)*.14*(1-T*.45);d[p*3]=Math.cos(J)*P,d[p*3+1]=Math.sin(J)*P,d[p*3+2]=s,R[p]=0,_[p]=T,Z[p]=1-T*.45,x[p]=1.15-T*.3+Math.random()*1.4,T<.32?S.copy(k).lerp(j,T/.32):T<.68?S.copy(j).lerp(F,(T-.32)/.36):S.copy(F).lerp(ae,(T-.68)/.32),U[p*3]=S.r,U[p*3+1]=S.g,U[p*3+2]=S.b,p++}const W=new we;for(let E=0;E<A;E++){const T=E/A*Math.PI*2+.18,re=new fa(.34*Math.sin(T),.34*Math.cos(T),T);for(let P=0;P<H;P++){const se=P/Math.max(1,H-1),J=.5-.5*Math.cos(se*Math.PI),s=Math.abs(J-.5)*2;for(let v=0;v<$;v++){const g=v/Math.max(1,$-1),Q=.22+g*1.38,ue=Math.sin(Math.pow(g,.72)*Math.PI)*.62,ee=(J-.5)*2*ue,te=g*g*.36,G=Math.sin(J*Math.PI*2+g*3.4)*.28*Math.sin(g*Math.PI)+Math.cos(g*Math.PI*1.5)*.14*(J-.5),n=(Math.random()-.5)*.016;W.set(Q+n,ee+te+n,G+n),W.applyEuler(re),d[p*3]=W.x,d[p*3+1]=W.y,d[p*3+2]=W.z,R[p]=1,_[p]=g+E*.2;const C=Math.pow(s,1.8)*.85+Math.pow(g,2.2)*.35;Z[p]=Math.min(1,C),x[p]=.95+C*1.15+Math.random()*.4,g<.35?S.copy(j).lerp(F,g/.35):g<.74?S.copy(F).lerp(ae,(g-.35)/.39):S.copy(ae).lerp(E%2===0?b:xe,(g-.74)/.26),s>.78&&S.lerp(k,(s-.78)*2.2),U[p*3]=S.r,U[p*3+1]=S.g,U[p*3+2]=S.b,p++}}}return{positions:d,kinds:R,phases:_,ridges:Z,sizes:x,colors:U}}function ao({activePlane:m,onSelectPlane:o}){const A=Ae[(Ae.indexOf(m)+1)%Ae.length];return e.jsx("button",{type:"button",onClick:()=>o(A),className:"grid h-full w-full cursor-pointer place-items-center bg-transparent p-4","data-v4-prism-fallback":!0,"aria-label":"Cycle Playground visual scene",children:e.jsxs("svg",{viewBox:"0 0 360 280",className:"h-full max-h-[260px] w-full max-w-[320px]",children:[e.jsx("defs",{children:e.jsxs("radialGradient",{id:"v4-fb-glow",cx:"50%",cy:"50%",r:"50%",children:[e.jsx("stop",{offset:"0%",stopColor:m==="learn"?"#38e8ff":m==="decide"?"#f472b6":m==="explore"?"#a78bfa":"#38bdf8",stopOpacity:"0.45"}),e.jsx("stop",{offset:"100%",stopColor:"#040a14",stopOpacity:"0"})]})}),e.jsx("circle",{cx:"180",cy:"140",r:"120",fill:"url(#v4-fb-glow)"}),e.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",fill:"none",stroke:"#38e8ff",strokeOpacity:"0.55",strokeWidth:"1.2"}),e.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",transform:"rotate(58 180 140)",fill:"none",stroke:"#a78bfa",strokeOpacity:"0.5",strokeWidth:"1.2"}),e.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",transform:"rotate(-58 180 140)",fill:"none",stroke:"#f472b6",strokeOpacity:"0.5",strokeWidth:"1.2"})]})})}function oo({expanded:m,activePlane:o,pulseKey:A,onSelectPlane:$,onHoverPlaneChange:H,className:de}){const D=h.useRef(null),d=h.useRef({onSelectPlane:$,onHoverPlaneChange:H});d.current.onSelectPlane=$,d.current.onHoverPlaneChange=H;const R=h.useRef({expanded:m,activePlane:o,pulse:0});R.current.expanded=m,R.current.activePlane=o;const[_,Z]=h.useState(!1);return h.useEffect(()=>{A>0&&(R.current.pulse=1)},[A]),h.useEffect(()=>{var na;const x=D.current;if(!x)return;const U=((na=window.matchMedia)==null?void 0:na.call(window,"(prefers-reduced-motion: reduce)").matches)??!1,k=window.innerWidth<768;let j;try{j=new Fa({antialias:!0,alpha:!0,powerPreference:"high-performance"})}catch{Z(!0);return}const F=Math.min(window.devicePixelRatio||1,2);j.setPixelRatio(F),j.setClearColor(0,0),j.outputColorSpace=Ua,j.toneMapping=Ia,j.toneMappingExposure=1.15,j.domElement.style.width="100%",j.domElement.style.height="100%",j.domElement.style.display="block",j.domElement.style.touchAction="none",j.domElement.style.cursor="grab",x.appendChild(j.domElement);const ae=[],b=t=>(ae.push(t),t),xe=new Da,S=new _a(38,1,.1,40);S.position.set(0,.08,5.7);const p=new ge;xe.add(p);const Y=(t,a,l,r,f,i,y,L,c=0,u=!1)=>{const oe=new da(t,u),V=b(new ua(oe,l,a,6,u)),K=b(new he({uniforms:{uTime:{value:0},uBlend:{value:1},uColorA:{value:new B(r)},uColorB:{value:new B(f)},uOpacity:{value:i},uSpeed:{value:y},uWaveAmp:{value:c},uSeed:{value:L},uCursor:{value:new be(0,0)}},vertexShader:Ka,fragmentShader:Ha,transparent:!0,depthWrite:!1,blending:fe}));return{mesh:new Be(V,K),mat:K}},W=(t,a,l,r,f,i,y,L,c,u=0,oe=.008,V=!0)=>{const K=new da(t,V),X=b(new ua(K,l,a,6,V)),Ne=b(new he({uniforms:{uTime:{value:0},uBlend:{value:1},uColorTail:{value:new B(r)},uColorHead:{value:new B(f)},uBaseOpacity:{value:i},uTrailLen:{value:y},uSpeed:{value:L},uSeed:{value:c},uWaveAmp:{value:u},uTaperBoost:{value:oe},uCursor:{value:new be(0,0)}},vertexShader:$a,fragmentShader:Za,transparent:!0,depthWrite:!1,blending:fe}));return{mesh:new Be(X,Ne),mat:Ne}},E=new ge;p.add(E);const T=5,re=k?64:96,P=k?22:34,se=b(new he({uniforms:{uTime:{value:0},uPulse:{value:0},uBlend:{value:1},uCursor:{value:new be(0,0)}},vertexShader:Ya,fragmentShader:qa,transparent:!0,depthWrite:!1,side:la,blending:fe})),J=[],s=new we;for(let t=0;t<T;t++){const a=[],l=[],r=[],f=[],i=[];for(let V=0;V<=P;V++){const K=V/P;for(let X=0;X<=re;X++){const Ne=X/re;pa(Ne,K,t,s),a.push(s.x,s.y,s.z),l.push(Ne,K),r.push(t),V===P&&X<re&&i.push(s.clone())}}const y=re+1;for(let V=0;V<P;V++)for(let K=0;K<re;K++){const X=V*y+K,Ne=X+1,ra=(V+1)*y+K,sa=ra+1;f.push(X,Ne,sa,X,sa,ra)}const L=b(new ze);L.setAttribute("position",new Ke(a,3)),L.setAttribute("uv",new Ke(l,2)),L.setAttribute("aLayer",new Ke(r,1)),L.setIndex(f),L.computeVertexNormals(),E.add(new Be(L,se));const c=t%2===0?"#5ef2ff":"#c084fc",u=t%2===0?"#f472b6":"#fb923c",oe=Y(i,.009,96,c,u,.36,.22+t*.04,t*.23,.04,!0);J.push(oe),E.add(oe.mesh)}const v=k?64:112,g=k?16:25,Q=T*v*g,ue=k?220:480,ee=Q+ue,te=new Float32Array(ee*3),G=new Float32Array(ee*2),n=new Float32Array(ee),C=new Float32Array(ee),q=new Float32Array(ee),ie=new Float32Array(ee*3),me=[new B("#38e8ff"),new B("#6366f1"),new B("#a855f7"),new B("#f472b6"),new B("#fb923c"),new B("#e0f2fe")],M=new B;let N=0;for(let t=0;t<T;t++)for(let a=0;a<g;a++){const l=(a+.35)/g;for(let r=0;r<v;r++){const f=r/v;pa(f,l,t,s),te[N*3]=s.x,te[N*3+1]=s.y,te[N*3+2]=s.z,G[N*2]=f,G[N*2+1]=l,n[N]=t;const i=l>.84;C[N]=i?2.1+r%3*.45:1.15+a%3*.32,q[N]=(r*.013+a*.07+t*.19)%1;const y=(f*4+t*.75)%4,L=Math.floor(y),c=(L+1)%4;M.copy(me[L]).lerp(me[c],y-L),l<.36?M.lerp(me[4],(.36-l)*1.85):i&&M.lerp(me[5],.45),ie[N*3]=M.r,ie[N*3+1]=M.g,ie[N*3+2]=M.b,N++}}for(let t=0;t<ue;t++){const a=1.15+Math.random()*.85,l=Math.random()*Math.PI*2,r=Math.acos(2*Math.random()-1);te[N*3]=a*Math.sin(r)*Math.cos(l),te[N*3+1]=a*Math.cos(r)*.85,te[N*3+2]=a*Math.sin(r)*Math.sin(l),G[N*2]=0,G[N*2+1]=1,n[N]=-1,C[N]=1.4+Math.random()*2.1,q[N]=Math.random();const f=me[t%me.length];ie[N*3]=f.r,ie[N*3+1]=f.g,ie[N*3+2]=f.b,N++}const Ce=b(new ze);Ce.setAttribute("position",new z(te,3)),Ce.setAttribute("aUv",new z(G,2)),Ce.setAttribute("aLayer",new z(n,1)),Ce.setAttribute("aSize",new z(C,1)),Ce.setAttribute("aColor",new z(ie,3)),Ce.setAttribute("aSeed",new z(q,1));const Le=b(new he({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:F},uBlend:{value:1},uCursor:{value:new be(0,0)}},vertexShader:Xa,fragmentShader:dt,transparent:!0,depthWrite:!1,blending:fe}));E.add(new ct(Ce,Le));const Re=new ge;p.add(Re);const Te=to(k),Me=b(new ze);Me.setAttribute("position",new z(Te.positions,3)),Me.setAttribute("aKind",new z(Te.kinds,1)),Me.setAttribute("aPhase",new z(Te.phases,1)),Me.setAttribute("aRidge",new z(Te.ridges,1)),Me.setAttribute("aSize",new z(Te.sizes,1)),Me.setAttribute("aColor",new z(Te.colors,3));const Ve=b(new he({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:F},uBlend:{value:0},uCursor:{value:new be(0,0)}},vertexShader:Ja,fragmentShader:dt,transparent:!0,depthWrite:!1,blending:fe})),Ee=new ge;Re.add(Ee),Ee.add(new ct(Me,Ve));const Ma=b(new ca(2.1,2.1)),ht=b(new he({uniforms:{uTime:{value:0},uBlend:{value:0}},vertexShader:`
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
        `,transparent:!0,depthWrite:!1,blending:fe}));Ee.add(new Be(Ma,ht));const Pa=[{rx:1.88,ry:.96,rot:[.46,.24,.35],tail:"#ff5e3a",head:"#fde68a",speed:.22,seed:.12},{rx:1.82,ry:.88,rot:[-.52,-.35,-.42],tail:"#fb7185",head:"#ff9e64",speed:-.19,seed:.48},{rx:1.92,ry:1.04,rot:[.22,.65,1.18],tail:"#38bdf8",head:"#e0f2fe",speed:.17,seed:.76},{rx:1.72,ry:.84,rot:[-.34,.55,-1.08],tail:"#a78bfa",head:"#f9a8d4",speed:-.21,seed:.31}],Bt=[];Pa.forEach(t=>{const a=new ge;a.rotation.set(t.rot[0],t.rot[1],t.rot[2]),Re.add(a);const l=[],r=104;for(let i=0;i<r;i++){const y=i/r*Math.PI*2;l.push(new we(Math.cos(y)*t.rx,Math.sin(y)*t.ry,Math.sin(y*2)*.24))}const f=W(l,.0085,112,t.tail,t.head,.04,.62,t.speed,t.seed,.014,.006,!0);a.add(f.mesh),Bt.push({...f,pivot:a,speed:t.speed*.35})});const Fe=new ge;p.add(Fe);const Ue=new ge;Fe.add(Ue);const qe=k?120:180,Ie=10,Lt=[],Rt=[],Vt=[],Xe=new we,De=new we,_e=new we,$e=new we,Et=new we;for(let t=0;t<=qe;t++){const a=t/qe*Math.PI*2;Xe.set(Math.sin(a)+2*Math.sin(2*a),Math.cos(a)-2*Math.cos(2*a),-Math.sin(3*a)*1.15).multiplyScalar(.54),De.set(Math.cos(a)+4*Math.cos(2*a),-Math.sin(a)+4*Math.sin(2*a),-3*Math.cos(3*a)*1.15).normalize(),Et.set(Math.abs(De.y)<.9?0:1,Math.abs(De.y)<.9?1:0,0),_e.crossVectors(Et,De).normalize(),$e.crossVectors(De,_e);const l=a*1.5,r=Math.cos(l),f=Math.sin(l),i=_e.x*r+$e.x*f,y=_e.y*r+$e.y*f,L=_e.z*r+$e.z*f;for(let c=0;c<=Ie;c++){const u=c/Ie*2-1;Lt.push(Xe.x+i*u*.36,Xe.y+y*u*.36,Xe.z+L*u*.36),Rt.push(t/qe,c/Ie)}}const Ft=Ie+1;for(let t=0;t<qe;t++)for(let a=0;a<Ie;a++){const l=t*Ft+a,r=l+1,f=(t+1)*Ft+a,i=f+1;Vt.push(l,r,i,l,i,f)}const Ze=b(new ze);Ze.setAttribute("position",new Ke(Lt,3)),Ze.setAttribute("uv",new Ke(Rt,2)),Ze.setIndex(Vt);const ft=b(new he({uniforms:{uTime:{value:0},uBlend:{value:0}},vertexShader:`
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
        `,transparent:!0,depthWrite:!1,side:la,blending:fe}));Ue.add(new Be(Ze,ft));const xt=k?8200:18500,gt=k?1200:2600,Ut=k?1100:2400,Pe=xt+gt+Ut,Je=new Float32Array(Pe*3),Qe=new Float32Array(Pe),et=new Float32Array(Pe),tt=new Float32Array(Pe),at=new Float32Array(Pe),ot=new Float32Array(Pe),pe=new Float32Array(Pe*3),It=new B("#7dd3fc"),Dt=new B("#38bdf8"),ka=new B("#818cf8"),bt=new B("#f8fafc"),_t=new B("#fbcfe8");let w=0;for(let t=0;t<xt;t++){const a=t/xt*Math.PI*2+(Math.random()-.5)*.01,l=Math.random(),r=Math.cos(l*Math.PI),f=(Math.random()-.5)*2*Math.pow(Math.random(),.7);Qe[w]=a,et[w]=r,tt[w]=f,at[w]=0,ot[w]=.85+Math.pow(Math.random(),1.8)*1.45;const i=Math.abs(r),y=.5+.5*Math.sin(a*2+r*1.2);y<.45?M.copy(ka).lerp(Dt,y/.45):M.copy(Dt).lerp(It,(y-.45)/.55),i>.72&&M.lerp(bt,(i-.72)*2.4),pe[w*3]=M.r,pe[w*3+1]=M.g,pe[w*3+2]=M.b,w++}for(let t=0;t<gt;t++){const a=t/gt*Math.PI*2,l=(Math.random()-.5)*2;Qe[w]=a,et[w]=l,tt[w]=(Math.random()-.5)*1.4,at[w]=1,ot[w]=.9+Math.random()*1.2,M.copy(_t).lerp(bt,.5+.5*Math.cos(a*3)),pe[w*3]=M.r,pe[w*3+1]=M.g,pe[w*3+2]=M.b,w++}for(let t=0;t<Ut;t++){const a=1.05+Math.pow(Math.random(),.75)*1.05,l=Math.random()*Math.PI*2,r=Math.acos(2*Math.random()-1);Je[w*3]=a*Math.sin(r)*Math.cos(l),Je[w*3+1]=a*Math.cos(r)*.78,Je[w*3+2]=a*Math.sin(r)*Math.sin(l),Qe[w]=Math.random(),et[w]=Math.random(),tt[w]=Math.random(),at[w]=2,ot[w]=.8+Math.pow(Math.random(),1.6)*1.6,M.copy(t%3===0?_t:t%3===1?It:bt),pe[w*3]=M.r,pe[w*3+1]=M.g,pe[w*3+2]=M.b,w++}const ye=b(new ze);ye.setAttribute("position",new z(Je,3)),ye.setAttribute("aU",new z(Qe,1)),ye.setAttribute("aV",new z(et,1)),ye.setAttribute("aSpread",new z(tt,1)),ye.setAttribute("aKind",new z(at,1)),ye.setAttribute("aSize",new z(ot,1)),ye.setAttribute("aColor",new z(pe,3));const We=b(new he({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:F},uBlend:{value:0},uCursor:{value:new be(0,0)}},vertexShader:Qa,fragmentShader:dt,transparent:!0,depthWrite:!1,blending:fe}));Ue.add(new ct(ye,We));const Wt=b(new ca(4.2,4.2));Wt.rotateX(-Math.PI*.5);const Gt=b(new he({uniforms:{uBlend:{value:0}},vertexShader:`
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
        `,transparent:!0,depthWrite:!1,blending:fe})),Ot=new Be(Wt,Gt);Ot.position.y=-1.52,Fe.add(Ot);const ke=new ge;p.add(ke);const ja=[{id:0,r:.54,latBands:k?20:32,lonPerBand:k?54:88,colA:"#67f8ff",colB:"#e0fdff"},{id:1,r:1.1,latBands:k?28:46,lonPerBand:k?76:128,colA:"#0ea5e9",colB:"#38e8ff"},{id:2,r:1.66,latBands:k?32:52,lonPerBand:k?88:148,colA:"#1d4ed8",colB:"#0ea5e9"}],wt=[];ja.forEach(t=>{const a=new B(t.colA),l=new B(t.colB);for(let r=1;r<t.latBands;r++){const i=r/t.latBands*Math.PI,y=Math.sin(i),L=Math.max(14,Math.round(t.lonPerBand*Math.max(.24,y)));for(let c=0;c<L;c++){const u=c/L*Math.PI*2,oe=t.r*y*Math.cos(u),V=t.r*Math.cos(i),K=t.r*y*Math.sin(u),X=a.clone().lerp(l,.5+.5*Math.cos(i*2+u));wt.push({x:oe,y:V,z:K,shell:t.id,lat:i,lon:u,sz:t.id===0?1.85:t.id===1?1.55:1.35,col:X})}}});const je=wt.length,nt=new Float32Array(je*3),Kt=new Float32Array(je),Ht=new Float32Array(je),Yt=new Float32Array(je),qt=new Float32Array(je),rt=new Float32Array(je*3);for(let t=0;t<je;t++){const a=wt[t];nt[t*3]=a.x,nt[t*3+1]=a.y,nt[t*3+2]=a.z,Kt[t]=a.shell,Ht[t]=a.lat,Yt[t]=a.lon,qt[t]=a.sz,rt[t*3]=a.col.r,rt[t*3+1]=a.col.g,rt[t*3+2]=a.col.b}const Se=b(new ze);Se.setAttribute("position",new z(nt,3)),Se.setAttribute("aShell",new z(Kt,1)),Se.setAttribute("aLat",new z(Ht,1)),Se.setAttribute("aLon",new z(Yt,1)),Se.setAttribute("aSize",new z(qt,1)),Se.setAttribute("aColor",new z(rt,3));const Ge=b(new he({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:F},uBlend:{value:0},uCursor:{value:new be(0,0)}},vertexShader:eo,fragmentShader:dt,transparent:!0,depthWrite:!1,blending:fe}));ke.add(new ct(Se,Ge));const Xt=[];for(let t=0;t<12;t++){const a=new ge;a.rotation.set(t*.56,t*.84,(t%3-1)*.52),ke.add(a);const l=t<3,r=t>=3&&t<8,f=l?.565:r?1.125:1.685,i=l?.018:r?.015:.013,y=[],L=128,c=3+t%3;for(let oe=0;oe<L;oe++){const V=oe/L*Math.PI*2,K=.22+.56*Math.sin(V*c+t*1.15),X=Math.PI*.5+K;y.push(new we(f*Math.sin(X)*Math.cos(V),f*Math.cos(X),f*Math.sin(X)*Math.sin(V)))}const u=W(y,i,136,l?"#06b6d4":"#0284c7",l?"#a5f3fc":"#5ef2ff",.02,l?.68:.58,(t%2===0?1:-1)*(.24+t%4*.05),t*.29%1,.012,l?.012:.01,!0);a.add(u.mesh),Xt.push({...u,pivot:a,speed:(t%2===0?1:-1)*(.12+t%3*.05)})}const $t=()=>{const t=x.clientWidth||440,a=x.clientHeight||360;S.aspect=t/a,S.updateProjectionMatrix(),j.setSize(t,a,!1)};$t();const Zt=new ResizeObserver($t);Zt.observe(x);let Jt=!0;const Qt=new IntersectionObserver(t=>{t[0]&&(Jt=t[0].isIntersecting)},{threshold:.02});Qt.observe(x);let Oe=!1,yt=0,Ct=0,Mt=0,Pt=.14,kt=-.18,jt=.14,St=-.18;const st=new be(0,0),le=new be(0,0),O=j.domElement,ea=t=>{Oe=!0,yt=t.clientX,Ct=t.clientY,Mt=0,O.style.cursor="grabbing";try{O.setPointerCapture(t.pointerId)}catch{}},ta=t=>{const a=O.getBoundingClientRect();if(a.width&&a.height&&(st.x=Ye.clamp((t.clientX-a.left)/a.width*2-1,-1,1),st.y=Ye.clamp(-((t.clientY-a.top)/a.height*2-1),-1,1)),Oe){const l=t.clientX-yt,r=t.clientY-Ct;Mt+=Math.hypot(l,r),yt=t.clientX,Ct=t.clientY,kt=Ye.clamp(kt+l*.008,-1.1,1.1),Pt=Ye.clamp(Pt+r*.007,-.78,.78)}},it=t=>{if(Oe){Oe=!1,O.style.cursor="grab";try{O.releasePointerCapture(t.pointerId)}catch{}if(Mt<7){const a=Ae.indexOf(R.current.activePlane),l=Ae[(a+1)%Ae.length];d.current.onSelectPlane(l)}}},aa=()=>{Oe||(st.set(0,0),O.style.cursor="grab")};O.addEventListener("pointerdown",ea),O.addEventListener("pointermove",ta),O.addEventListener("pointerup",it),O.addEventListener("pointercancel",it),O.addEventListener("pointerleave",aa);const ve={learn:R.current.activePlane==="learn"?1:0,decide:R.current.activePlane==="decide"?1:0,explore:R.current.activePlane==="explore"?1:0,generate:R.current.activePlane==="generate"?1:0},Sa={learn:E,decide:Re,explore:Fe,generate:ke};let Nt=0,lt=performance.now();const Na=lt,oa=t=>{if(Nt=requestAnimationFrame(oa),!Jt){lt=t;return}const a=Math.min((t-lt)*.001,.05);lt=t;const l=(t-Na)*.001,r=R.current,f=U?.08:r.expanded?1:.32,i=l*f;r.pulse=Math.max(0,r.pulse*Math.pow(.08,a));const y=1-Math.exp(-7.2*a);le.lerp(st,y),jt+=(Pt-le.y*.2-jt)*y,St+=(kt+le.x*.26-St)*y,S.position.x=Math.sin(i*.24)*.26+le.x*.16,S.position.y=.08+Math.cos(i*.2)*.15+le.y*.12,S.lookAt(0,0,0),p.rotation.x=jt,p.rotation.y=St;const L=1-Math.exp(-10.5*a);if(Ae.forEach(c=>{const u=r.activePlane===c;ve[c]=u?ve[c]+(1-ve[c])*L:0,u&&1-ve[c]<.002&&(ve[c]=1);const oe=ve[c],V=Sa[c];if(V.visible=u,u){const K=(.9+.1*oe)*(1+r.pulse*.04);V.scale.setScalar(K)}}),E.visible){const c=ve.learn;E.rotation.y=i*.16,E.rotation.z=Math.sin(i*.25)*.08,se.uniforms.uTime.value=i,se.uniforms.uPulse.value=r.pulse,se.uniforms.uBlend.value=c,se.uniforms.uCursor.value.copy(le),Le.uniforms.uTime.value=i,Le.uniforms.uPulse.value=r.pulse,Le.uniforms.uBlend.value=c,Le.uniforms.uCursor.value.copy(le),J.forEach(u=>{u.mat.uniforms.uTime.value=i,u.mat.uniforms.uBlend.value=c,u.mat.uniforms.uCursor.value.copy(le)})}if(Re.visible){const c=ve.decide;Ee.rotation.y=Math.sin(i*.22)*.28,Ee.rotation.x=Math.cos(i*.18)*.16,Ve.uniforms.uTime.value=i,Ve.uniforms.uPulse.value=r.pulse,Ve.uniforms.uBlend.value=c,Ve.uniforms.uCursor.value.copy(le),ht.uniforms.uTime.value=i,ht.uniforms.uBlend.value=c,Bt.forEach(u=>{u.pivot.rotation.z+=u.speed*a*f,u.mat.uniforms.uTime.value=i,u.mat.uniforms.uBlend.value=c,u.mat.uniforms.uCursor.value.copy(le)})}if(Fe.visible){const c=ve.explore;Ue.rotation.y=i*.16,Ue.rotation.x=.26+Math.sin(i*.22)*.12,ft.uniforms.uTime.value=i,ft.uniforms.uBlend.value=c,We.uniforms.uTime.value=i,We.uniforms.uPulse.value=r.pulse,We.uniforms.uBlend.value=c,We.uniforms.uCursor.value.copy(le),Gt.uniforms.uBlend.value=c}if(ke.visible){const c=ve.generate;ke.rotation.x=.22+Math.sin(i*.22)*.1,ke.rotation.z=Math.cos(i*.18)*.08,Ge.uniforms.uTime.value=i,Ge.uniforms.uPulse.value=r.pulse,Ge.uniforms.uBlend.value=c,Ge.uniforms.uCursor.value.copy(le),Xt.forEach(u=>{u.pivot.rotation.y+=u.speed*a*f,u.mat.uniforms.uTime.value=i,u.mat.uniforms.uBlend.value=c,u.mat.uniforms.uCursor.value.copy(le)})}j.render(xe,S)};return Nt=requestAnimationFrame(oa),()=>{cancelAnimationFrame(Nt),Zt.disconnect(),Qt.disconnect(),O.removeEventListener("pointerdown",ea),O.removeEventListener("pointermove",ta),O.removeEventListener("pointerup",it),O.removeEventListener("pointercancel",it),O.removeEventListener("pointerleave",aa),ae.forEach(t=>t.dispose()),j.dispose(),O.parentNode===x&&x.removeChild(O)}},[]),_?e.jsx("div",{className:de,children:e.jsx(ao,{activePlane:o,onSelectPlane:$})}):e.jsx("div",{ref:D,className:de,"data-v4-playground-webgl":!0,"data-active-motion-world":o})}const I={kicker:{en:"THE PLAYGROUND · WORD CONNECTIONS",id:"THE PLAYGROUND · KONEKSI KATA",vi:"THE PLAYGROUND · KẾT NỐI Ý TƯỞNG",zh:"THE PLAYGROUND · 词汇三维关联"},heading:{en:"Word Connections",id:"Word Connections",vi:"Word Connections",zh:"Word Connections"},sub:{en:"Pick a topic or type any idea to see how it connects to surprising everyday things in 3D.",id:"Pilih topik atau ketik ide apa saja untuk melihat bagaimana ide itu terhubung ke hal-hal tak terduga dalam 3D.",vi:"Chọn một chủ đề hoặc nhập ý tưởng bất kỳ để xem nó kết nối với những điều bất ngờ trong không gian 3D.",zh:"选一个话题或输入任意点子，用 3D 方式看看它如何连出意想不到的日常关联。"},placeholder:{en:"Type any topic (e.g. Coffee & Focus, Music & Memory, Why We Dream)...",id:"Ketik topik apa saja (mis. Kopi & Fokus, Musik & Ingatan, Kenapa Kita Bermimpi)...",vi:"Nhập chủ đề bất kỳ (vd: Cà phê & Tập trung, Âm nhạc & Ký ức, Vì sao ta nằm mơ)...",zh:"输入任意话题（如：咖啡与专注力、音乐与记忆、为什么做梦）..."},connectBtn:{en:"Connect",id:"Hubungkan",vi:"Kết nối",zh:"连接"},pillsLabel:{en:"Try an everyday topic:",id:"Coba topik sehari-hari:",vi:"Thử một chủ đề gần gũi:",zh:"试试这些有趣话题："},stageHint:{en:"Drag to spin · Click any bubble or line to see why they connect",id:"Geser untuk memutar · Klik gelembung atau garis untuk melihat alasannya",vi:"Kéo để xoay · Chạm vào ý tưởng hoặc đường nối để xem lý do kết nối",zh:"拖拽旋转 · 点击任意节点或连线查看关联原因"},cta:{en:"Open Full Knowledge Universe",id:"Buka Semesta Pengetahuan Lengkap",vi:"Mở Vũ trụ Tri thức Đầy đủ",zh:"打开完整 3D 知识宇宙"},weaving:{en:"Thinking with AI...",id:"Berpikir dengan AI...",vi:"Đang suy nghĩ với AI...",zh:"AI 正在思考..."},badgeLiveAi:{en:"Live AI",id:"Live AI",vi:"AI trực tiếp",zh:"实时 AI"},badgeInstantGraph:{en:"Instant Map",id:"Peta Instan",vi:"Bản xem nhanh",zh:"即时图谱"},backOverview:{en:"All orbits",id:"Semua orbit",vi:"Tất cả góc nhìn",zh:"返回总览"},tierDirect:{en:"Direct",id:"Langsung",vi:"Trực tiếp",zh:"直接关联"},tierIndirect:{en:"Indirect",id:"Tidak langsung",vi:"Gián tiếp",zh:"间接关联"},tierUnexpected:{en:"Unexpected",id:"Tak terduga",vi:"Bất ngờ",zh:"意外灵感"},tierCore:{en:"Core",id:"Inti",vi:"Trung tâm",zh:"核心"}},va=[{seed:"Coffee, Sleep & Focus",label:{en:"Coffee & Focus",id:"Kopi & Fokus",vi:"Cà phê & Tập trung",zh:"咖啡与专注力"}},{seed:"Music & Memory",label:{en:"Music & Memory",id:"Musik & Ingatan",vi:"Âm nhạc & Ký ức",zh:"音乐与记忆"}},{seed:"Why We Dream",label:{en:"Why We Dream",id:"Kenapa Kita Bermimpi",vi:"Vì sao ta nằm mơ",zh:"为什么人会做梦"}},{seed:"Why Time Feels Faster",label:{en:"Why Time Feels Faster",id:"Kenapa Waktu Terasa Cepat",vi:"Vì sao thời gian trôi nhanh hơn",zh:"为什么时间越过越快"}},{seed:"Love, Money, Freedom",label:{en:"Love, Money & Freedom",id:"Cinta, Uang & Kebebasan",vi:"Tình yêu, Tiền bạc & Tự do",zh:"爱、金钱与自由"}}],ut={core:{dot:"#47e0b0",badge:"border-emerald-400/35 bg-emerald-400/12 text-emerald-200"},direct:{dot:"#38bdf8",badge:"border-sky-400/35 bg-sky-400/12 text-sky-200"},indirect:{dot:"#818cf8",badge:"border-indigo-400/35 bg-indigo-400/12 text-indigo-200"},unexpected:{dot:"#f472b6",badge:"border-pink-400/35 bg-pink-400/12 text-pink-200"}};function mt(m){return m==="core"?"core":m==="direct"?"direct":m==="unexpected"||m==="bridge"?"unexpected":"indirect"}const no=[null,null];function ro({initialIdea:m}){var te,G;const{t:o,lang:A}=ha(),$=ga(),H=(m==null?void 0:m.trim())||va[0].seed,[de,D]=h.useState((m==null?void 0:m.trim())??""),[d,R]=h.useState(()=>ia({action:"connect",seed:H,lang:A})),[_,Z]=h.useState(null),[x,U]=h.useState(null),[k,j]=h.useState(!0),[F,ae]=h.useState(!1),[b,xe]=h.useState(1),[S,p]=h.useState(1),Y=h.useRef({id:0,controller:null});h.useEffect(()=>()=>{var n;return(n=Y.current.controller)==null?void 0:n.abort()},[]);const W=h.useCallback(n=>{var me;const C=n.trim();if(!C)return;Z(null),U(null),R(ia({action:"connect",seed:C,lang:A})),p(M=>M+1),(me=Y.current.controller)==null||me.abort();const q=new AbortController,ie=Y.current.id+1;Y.current={id:ie,controller:q},ae(!0),La({action:"connect",seed:C,lang:A},q.signal,24e3).then(M=>{Y.current.id===ie&&(ae(!1),R(M),p(N=>N+1))})},[A]),E=n=>{n.preventDefault(),W(de||d.seed)},T=h.useCallback(n=>{U(null),Z(n)},[]),re=h.useCallback(n=>{Z(null),U(n)},[]),P=h.useCallback(()=>{Z(null),U(null)},[]),se=h.useCallback(n=>{const C=d.nodes.find(q=>q.id===n);C&&(D(C.label),W(C.label))},[W,d.nodes]),J=h.useCallback((n,C)=>{const q=d.nodes.find(M=>M.id===n),ie=d.nodes.find(M=>M.id===C);if(!q||!ie)return;const me=`${q.label}, ${ie.label}`;D(me),W(me)},[W,d.nodes]),s=h.useMemo(()=>_?d.nodes.find(n=>n.id===_)??null:null,[_,d.nodes]),v=h.useMemo(()=>x?d.edges.find(n=>n.id===x)??null:null,[x,d.edges]),g=h.useMemo(()=>{const n=C=>d.nodes.find(q=>mt(q.kind)===C);return["direct","indirect","unexpected"].map(C=>({tier:C,node:n(C)})).filter(C=>!!C.node)},[d.nodes]),Q=h.useMemo(()=>v?{a:d.nodes.find(n=>n.id===v.source),b:d.nodes.find(n=>n.id===v.target)}:null,[v,d.nodes]),ue=ba($,`/playground?q=${encodeURIComponent(d.seed)}`),ee=n=>o(n==="core"?I.tierCore:n==="direct"?I.tierDirect:n==="unexpected"?I.tierUnexpected:I.tierIndirect);return e.jsxs("div",{className:"v4-glass-prism v4-irid-edge relative overflow-hidden p-4 sm:p-6 lg:p-7","data-v4-playground":!0,"data-v4-word-connections":!0,children:[e.jsx("div",{className:"pointer-events-none absolute inset-0 -z-10",style:{background:"radial-gradient(48% 58% at 22% 48%, rgba(71,224,176,0.16), transparent 72%), radial-gradient(44% 52% at 84% 22%, rgba(244,114,182,0.14), transparent 70%)"},"aria-hidden":!0}),e.jsxs("div",{className:"flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3.5",children:[e.jsxs("div",{className:"min-w-0",children:[e.jsx("p",{className:"v4-kicker",children:o(I.kicker)}),e.jsxs("div",{className:"mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1",children:[e.jsx("h2",{id:"v4-play-h",className:"v4-display text-[clamp(1.6rem,2.5vw,2.25rem)] tracking-[-0.03em] text-[var(--v4-ink)]",children:o(I.heading)}),e.jsx("p",{className:"max-w-[64ch] text-[0.84rem] leading-snug text-[var(--v4-muted)]",children:o(I.sub)})]})]}),e.jsxs(zt,{to:ue,className:"v4-btn v4-btn-prism !min-h-[40px] shrink-0 !px-4 !text-[0.83rem]","data-v4-playground-fullscreen":!0,children:[e.jsx("span",{children:o(I.cta)}),e.jsx(vt,{className:"h-4 w-4","aria-hidden":!0})]})]}),e.jsxs("div",{className:"mt-4 grid items-stretch gap-4 lg:grid-cols-[1.15fr_0.85fr] lg:gap-5",children:[e.jsxs("div",{className:"relative flex min-h-[290px] w-full flex-col overflow-hidden rounded-[24px] border border-white/14 sm:min-h-[350px] lg:min-h-[400px]",style:{background:"radial-gradient(80% 76% at 50% 48%, rgba(12, 34, 46, 0.78) 0%, rgba(4, 11, 20, 0.96) 74%, #02060c 100%)",boxShadow:"inset 0 1px 0 rgba(255,255,255,0.16), 0 26px 56px -28px rgba(0,0,0,0.9)"},children:[e.jsxs("div",{className:"pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2",children:[e.jsx("div",{className:"inline-flex flex-wrap items-center gap-2 rounded-full border border-white/12 bg-[#061319]/80 px-2.5 py-1 text-[0.68rem] font-medium text-[var(--v4-muted)] backdrop-blur-md",children:["direct","indirect","unexpected"].map(n=>e.jsxs("span",{className:"inline-flex items-center gap-1",children:[e.jsx("span",{className:"h-1.5 w-1.5 rounded-full",style:{backgroundColor:ut[n].dot},"aria-hidden":!0}),e.jsx("span",{children:ee(n)})]},n))}),e.jsxs("div",{className:"pointer-events-auto flex items-center gap-1.5",children:[e.jsx("button",{type:"button",onClick:()=>j(n=>!n),"aria-pressed":k,title:k?"Pause orbit":"Resume orbit",className:"inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-[#061319]/80 text-[var(--v4-muted)] backdrop-blur-md transition hover:border-white/35 hover:text-white",children:k?e.jsx(wa,{className:"h-3 w-3","aria-hidden":!0}):e.jsx(ya,{className:"h-3 w-3","aria-hidden":!0})}),e.jsx("button",{type:"button",onClick:()=>xe(n=>n+1),title:"Reset camera angle",className:"inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-[#061319]/80 text-[var(--v4-muted)] backdrop-blur-md transition hover:border-white/35 hover:text-white",children:e.jsx(Oa,{className:"h-3 w-3","aria-hidden":!0})})]})]}),e.jsx(Ra,{universe:d,selectedNodeId:_,selectedEdgeId:x,collidePair:no,activeLens:"all",autoRotate:k,isLoading:F,isThinking:F,resetCameraSignal:b,pulseSignal:S,onSelectNode:T,onSelectEdge:re,onDiveNode:se,onDragCollideNodes:J,onClearSelection:P,className:"h-[290px] w-full sm:h-[350px] lg:h-full lg:min-h-[400px]"}),e.jsx("div",{className:"pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-center",children:e.jsx("span",{className:"rounded-full border border-white/10 bg-black/55 px-3 py-1 text-[0.69rem] text-[var(--v4-faint)] backdrop-blur-md",children:o(F?I.weaving:I.stageHint)})})]}),e.jsxs("div",{className:"flex flex-col justify-between gap-3",children:[e.jsxs("form",{onSubmit:E,className:"flex gap-2",children:[e.jsx("label",{htmlFor:"v4-pg-input-home",className:"sr-only",children:o(I.placeholder)}),e.jsx("input",{id:"v4-pg-input-home",type:"text",value:de,onChange:n=>D(n.target.value),placeholder:o(I.placeholder),maxLength:100,autoComplete:"off","data-v4-playground-input":!0,className:"v4-input !min-h-[42px] flex-1 !py-1.5 !text-[0.88rem]"}),e.jsxs("button",{type:"submit","data-v4-playground-submit":!0,"aria-busy":F,className:ne("v4-btn v4-btn-primary !min-h-[42px] shrink-0 !px-4 !text-[0.84rem]",F&&"opacity-90"),children:[e.jsx(Va,{className:ne("h-3.5 w-3.5",F&&"animate-spin"),"aria-hidden":!0}),e.jsx("span",{children:o(I.connectBtn)})]})]}),e.jsxs("div",{className:"flex flex-col gap-1.5",children:[e.jsx("span",{className:"text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-[var(--v4-faint)]",children:o(I.pillsLabel)}),e.jsx("div",{className:"flex flex-wrap gap-1.5",children:va.map((n,C)=>{const q=d.seed.toLowerCase()===n.seed.toLowerCase();return e.jsxs("button",{type:"button","data-v4-playground-spark":C,onClick:()=>{D(""),W(n.seed)},className:ne("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[0.74rem] font-medium transition",q?"border-emerald-300/60 bg-emerald-400/15 text-white":"border-white/12 bg-white/[0.035] text-[var(--v4-muted)] hover:border-white/28 hover:text-white"),children:[e.jsx("span",{className:"h-1.5 w-1.5 rounded-full",style:{backgroundColor:q?"#47e0b0":"#38bdf8"},"aria-hidden":!0}),e.jsx("span",{children:o(n.label)})]},n.seed)})})]}),e.jsxs("div",{"aria-live":"polite","data-v4-playground-insight":!0,className:ne("v4-glass-deep flex flex-1 flex-col justify-between !rounded-[20px] p-4 transition-all duration-300",F&&"ring-1 ring-emerald-400/35"),children:[s?e.jsxs("div",{children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsxs("span",{className:ne("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.68rem] font-semibold",ut[mt(s.kind)].badge),children:[e.jsx("span",{className:"h-1.5 w-1.5 rounded-full",style:{backgroundColor:ut[mt(s.kind)].dot},"aria-hidden":!0}),e.jsx("span",{children:ee(mt(s.kind))})]}),e.jsxs("button",{type:"button",onClick:P,className:"inline-flex items-center gap-1 text-[0.72rem] font-medium text-[var(--v4-muted)] hover:text-white",children:[e.jsx(ma,{className:"h-3 w-3","aria-hidden":!0}),e.jsx("span",{children:o(I.backOverview)})]})]}),e.jsx("h3",{className:"v4-h3 mt-2.5 text-[1.12rem] text-white",children:s.label}),e.jsx("p",{className:"mt-1.5 text-[0.83rem] leading-relaxed text-[var(--v4-muted)]",children:s.summary}),s.question&&e.jsx("p",{className:"mt-2.5 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2 text-[0.78rem] text-emerald-100",children:s.question})]}):v&&Q?e.jsxs("div",{children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsxs("span",{className:"v4-chip v4-chip-mint !h-6 !px-2.5 !text-[0.68rem]",children:[e.jsx(xa,{className:"h-3 w-3","aria-hidden":!0}),e.jsx("span",{children:v.relation})]}),e.jsxs("button",{type:"button",onClick:P,className:"inline-flex items-center gap-1 text-[0.72rem] font-medium text-[var(--v4-muted)] hover:text-white",children:[e.jsx(ma,{className:"h-3 w-3","aria-hidden":!0}),e.jsx("span",{children:o(I.backOverview)})]})]}),e.jsxs("p",{className:"mt-2.5 text-[0.82rem] font-semibold text-white",children:[((te=Q.a)==null?void 0:te.label)??v.source," ","<->"," ",((G=Q.b)==null?void 0:G.label)??v.target]}),e.jsx("p",{className:"mt-1.5 text-[0.83rem] leading-relaxed text-[var(--v4-muted)]",children:v.explanation}),v.bridgeInsight&&e.jsx("p",{className:"mt-2.5 rounded-xl border border-amber-300/25 bg-amber-400/[0.08] px-3 py-2 text-[0.78rem] text-amber-100",children:v.bridgeInsight})]}):e.jsxs("div",{children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsxs("span",{className:"inline-flex items-center gap-1.5 font-mono text-[0.72rem] font-semibold text-emerald-300",children:[e.jsx(pt,{className:ne("h-3.5 w-3.5 shrink-0",F&&"animate-pulse"),"aria-hidden":!0}),e.jsx("span",{className:"break-words leading-snug",children:d.seed})]}),e.jsx("span",{className:ne("rounded-full px-2 py-0.5 font-mono text-[0.64rem] font-semibold",d.isLiveAi?"border border-emerald-400/40 bg-emerald-400/15 text-emerald-200":"bg-white/10 text-slate-200"),children:d.isLiveAi?o(I.badgeLiveAi):o(I.badgeInstantGraph)})]}),e.jsx("p",{className:"mt-2 text-[0.82rem] leading-relaxed text-[var(--v4-muted)]",children:d.synthesis}),e.jsx("ul",{className:"mt-3 space-y-1.5",children:g.map(({tier:n,node:C})=>e.jsx("li",{children:e.jsxs("button",{type:"button",onClick:()=>T(C.id),className:"flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-left transition hover:border-white/25 hover:bg-white/[0.07]",children:[e.jsxs("span",{className:"flex min-w-0 items-center gap-2",children:[e.jsx("span",{className:"h-2 w-2 shrink-0 rounded-full",style:{backgroundColor:ut[n].dot},"aria-hidden":!0}),e.jsx("span",{className:"truncate text-[0.8rem] font-semibold text-white",children:C.label})]}),e.jsx("span",{className:"shrink-0 font-mono text-[0.65rem] uppercase tracking-wider text-[var(--v4-faint)]",children:ee(n)})]})},C.id))})]}),e.jsxs("div",{className:"mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-3",children:[e.jsx("span",{className:"text-[0.74rem] text-[var(--v4-faint)]",children:"Connect · Collide · Dive · 4 Lenses"}),e.jsxs(zt,{to:ue,className:"inline-flex shrink-0 items-center gap-1.5 text-[0.8rem] font-semibold text-[var(--v4-mint-ink)] transition hover:text-white",children:[e.jsx("span",{children:o(I.cta)}),e.jsx(vt,{className:"h-3.5 w-3.5","aria-hidden":!0})]})]})]})]})]})]})}const so=["learn","decide","explore","generate"],He={learn:{code:"01",icon:za,chipCls:"v4-chip-mint",activeCls:"border-emerald-400/55 bg-emerald-400/[0.10] shadow-[0_0_26px_-10px_rgba(71,224,176,0.52)]",dotColor:"#47e0b0",labelKey:"dimLearn",subKey:"dimLearnSub"},decide:{code:"02",icon:xa,chipCls:"v4-chip-rose",activeCls:"border-pink-400/55 bg-pink-400/[0.10] shadow-[0_0_26px_-10px_rgba(244,114,182,0.52)]",dotColor:"#f472b6",labelKey:"dimDecide",subKey:"dimDecideSub"},explore:{code:"03",icon:Ta,chipCls:"v4-chip-violet",activeCls:"border-violet-400/55 bg-violet-400/[0.12] shadow-[0_0_26px_-10px_rgba(139,92,246,0.55)]",dotColor:"#a78bfa",labelKey:"dimExplore",subKey:"dimExploreSub"},generate:{code:"04",icon:Ga,chipCls:"v4-chip-blue",activeCls:"border-sky-400/55 bg-sky-400/[0.11] shadow-[0_0_26px_-10px_rgba(56,189,248,0.55)]",dotColor:"#38bdf8",labelKey:"dimGenerate",subKey:"dimGenerateSub"}};function io({initialIdea:m}){const{t:o,lang:A}=ha(),$=ga(),H=(m==null?void 0:m.trim())||o(At[0].prompt),[de,D]=h.useState((m==null?void 0:m.trim())??""),[d,R]=h.useState(!0),[_,Z]=h.useState(()=>Tt(H)),[x,U]=h.useState(()=>m!=null&&m.trim()?Tt(H).recommendedPlane:"learn"),[k,j]=h.useState(null),[F,ae]=h.useState(1),[b,xe]=h.useState(!1),[S,p]=h.useState(null),Y=h.useRef({id:0,controller:null});h.useEffect(()=>()=>{var s;(s=Y.current.controller)==null||s.abort()},[]);const W=(s,v)=>{var te;const g=s.trim();if(!g)return;const Q=Tt(g);Z(Q),R(!0),U(v??Q.recommendedPlane),ae(G=>G+1),p(null),(te=Y.current.controller)==null||te.abort();const ue=new AbortController,ee=Y.current.id+1;Y.current={id:ee,controller:ue},xe(!0),Ea(g,A,ue.signal,6e3).then(G=>{Y.current.id===ee&&(xe(!1),G&&(Z(G.blueprint),v||U(G.blueprint.recommendedPlane),p(G.provider==="gemini"||G.model.toLowerCase().includes("gemini")?"AI · Gemini":"AI · Live"),ae(n=>n+1)))})},E=s=>{s.preventDefault(),W(de||o(At[0].prompt))},T=s=>{U(s),R(!0),ae(v=>v+1)},re=()=>{R(s=>!s),ae(s=>s+1)},P=_.planes[x],se=k??x,J=He[se];return e.jsxs("div",{className:"v4-glass-prism v4-irid-edge relative overflow-hidden p-4 sm:p-5 lg:px-7 lg:py-4","data-v4-playground":!0,"data-playground-state":d?"unfolded":"folded",children:[e.jsx("div",{className:"pointer-events-none absolute inset-0 -z-10 transition-opacity duration-500",style:{background:x==="learn"?"radial-gradient(50% 62% at 24% 52%, rgba(71,224,176,0.18), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(56,189,248,0.15), transparent 70%)":x==="decide"?"radial-gradient(50% 62% at 24% 52%, rgba(244,114,182,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(168,85,247,0.16), transparent 70%)":x==="explore"?"radial-gradient(50% 62% at 24% 52%, rgba(139,92,246,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(71,224,176,0.15), transparent 70%)":"radial-gradient(50% 62% at 24% 52%, rgba(56,189,248,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(244,114,182,0.15), transparent 70%)"},"aria-hidden":!0}),e.jsxs("div",{className:"flex flex-wrap items-end justify-between gap-2.5 border-b border-white/10 pb-2.5",children:[e.jsxs("div",{children:[e.jsxs("p",{className:"v4-kicker",children:[o(ce.kicker)," · V1 ARCHIVE"]}),e.jsxs("div",{className:"mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1",children:[e.jsx("h1",{id:"v4-pg-h1",className:"v4-display text-[clamp(1.55rem,2.4vw,2.15rem)] tracking-[-0.03em] text-[var(--v4-ink)]",children:o(ce.heading)}),e.jsx("p",{className:"max-w-[68ch] text-[0.82rem] leading-snug text-[var(--v4-muted)]",children:o(ce.sub)})]})]}),e.jsxs(zt,{to:ba($,`/playground?q=${encodeURIComponent(_.idea)}`),className:"v4-link !min-h-[34px] shrink-0 text-[0.84rem]","data-v4-playground-fullscreen":!0,children:[e.jsx("span",{children:o(I.cta)}),e.jsx(vt,{className:"h-4 w-4","aria-hidden":!0})]})]}),e.jsxs("div",{className:"mt-3 grid items-center gap-4 lg:grid-cols-[0.95fr_1.05fr] lg:gap-6",children:[e.jsxs("div",{className:"relative flex flex-col items-center",children:[e.jsxs("div",{className:"relative w-full overflow-hidden rounded-[24px] border border-white/14",style:{background:x==="learn"?"radial-gradient(82% 78% at 50% 48%, rgba(28, 22, 54, 0.72) 0%, rgba(7, 11, 24, 0.96) 74%, #03060f 100%)":x==="decide"?"radial-gradient(82% 78% at 50% 48%, rgba(30, 16, 44, 0.72) 0%, rgba(6, 9, 20, 0.96) 74%, #03050c 100%)":x==="explore"?"radial-gradient(82% 78% at 50% 48%, rgba(22, 24, 58, 0.74) 0%, rgba(6, 10, 24, 0.96) 74%, #030610 100%)":"radial-gradient(82% 78% at 50% 48%, rgba(10, 30, 54, 0.72) 0%, rgba(4, 10, 24, 0.96) 74%, #020612 100%)",boxShadow:"inset 0 1px 0 rgba(255,255,255,0.18), 0 28px 60px -28px rgba(0,0,0,0.92)"},children:[e.jsxs("div",{className:"pointer-events-none absolute left-3 right-3 top-3 z-10 flex items-center justify-between gap-2",children:[e.jsxs("span",{className:ne("v4-chip !h-6 !px-2.5 !text-[0.7rem] backdrop-blur-md",J.chipCls),children:[e.jsx("span",{className:"h-1.5 w-1.5 rounded-full",style:{backgroundColor:J.dotColor},"aria-hidden":!0}),e.jsx("span",{className:"truncate",children:o(_.planes[se].visualTitle)})]}),e.jsxs("button",{type:"button",onClick:re,"data-v4-prism-fold-toggle":!0,className:"pointer-events-auto inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2.5 text-[0.69rem] font-medium text-[var(--v4-muted)] backdrop-blur-md transition hover:border-white/30 hover:text-white",children:[d?e.jsx(wa,{className:"h-2.5 w-2.5","aria-hidden":!0}):e.jsx(ya,{className:"h-2.5 w-2.5","aria-hidden":!0}),e.jsx("span",{children:o(d?ce.foldBtn:ce.expandBtn)})]})]}),e.jsx(oo,{expanded:d,activePlane:x,pulseKey:F,onSelectPlane:T,onHoverPlaneChange:j,className:"h-[clamp(260px,40vh,368px)] w-full"}),e.jsx("div",{className:"pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-center",children:e.jsx("span",{className:"rounded-full border border-white/10 bg-black/50 px-3 py-1 text-[0.7rem] text-[var(--v4-faint)] backdrop-blur-md",children:o(ce.stageHint)})})]}),e.jsx("div",{className:"mt-2.5 grid w-full grid-cols-2 gap-2 sm:grid-cols-4",role:"tablist","aria-label":"Playground 3D motion worlds",children:so.map(s=>{const v=He[s],g=v.icon,Q=x===s;return e.jsxs("button",{type:"button",role:"tab","aria-selected":Q,"data-v4-plane-tab":s,onMouseEnter:()=>j(s),onMouseLeave:()=>j(null),onClick:()=>T(s),className:ne("flex min-w-0 flex-col items-start overflow-hidden rounded-2xl border px-2.5 py-2 text-left transition",Q?v.activeCls:"border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"),children:[e.jsxs("span",{className:"flex w-full items-center justify-between gap-1 text-[0.76rem] font-semibold text-[var(--v4-ink)]",children:[e.jsxs("span",{className:"flex items-center gap-1.5 truncate",children:[e.jsx(g,{className:"h-3.5 w-3.5 shrink-0",style:{color:v.dotColor},"aria-hidden":!0}),e.jsx("span",{className:"truncate",children:o(ce[v.labelKey])})]}),e.jsx("span",{className:"font-mono text-[0.64rem] text-[var(--v4-faint)]",children:v.code})]}),e.jsx("span",{className:"mt-0.5 hidden w-full truncate text-[0.67rem] text-[var(--v4-faint)] sm:block",children:o(ce[v.subKey])})]},s)})})]}),e.jsxs("div",{className:"flex flex-col justify-between gap-2.5",children:[e.jsxs("form",{onSubmit:E,className:"flex gap-2",children:[e.jsx("label",{htmlFor:"v4-pg-input-page",className:"sr-only",children:o(ce.inputPlaceholder)}),e.jsx("input",{id:"v4-pg-input-page",type:"text",value:de,onChange:s=>D(s.target.value),placeholder:o(ce.inputPlaceholder),maxLength:140,autoComplete:"off","data-v4-playground-input":!0,className:"v4-input !min-h-[40px] flex-1 !py-1.5 !text-[0.88rem]"}),e.jsxs("button",{type:"submit","data-v4-playground-submit":!0,"aria-busy":b,className:ne("v4-btn v4-btn-primary !min-h-[40px] shrink-0 !px-4 !text-[0.84rem]",b&&"opacity-90"),children:[e.jsx(pt,{className:ne("h-3.5 w-3.5",b&&"animate-pulse"),"aria-hidden":!0}),e.jsx("span",{children:o(ce.unfoldBtn)})]})]}),e.jsxs("div",{className:"flex flex-col gap-1.5",children:[e.jsx("span",{className:"text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-[var(--v4-faint)]",children:o(ce.sparksLabel)}),e.jsx("div",{className:"grid grid-cols-1 gap-1.5 sm:grid-cols-2",children:At.map((s,v)=>{const g=o(s.prompt),Q=_.idea===g&&x===s.plane,ue=He[s.plane].dotColor;return e.jsxs("button",{type:"button","data-v4-playground-spark":v,onClick:()=>{D(""),W(g,s.plane)},className:ne("inline-flex min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-left text-[0.72rem] font-medium transition",Q?"border-white/40 bg-white/[0.11] text-[var(--v4-ink)]":"border-white/12 bg-white/[0.035] text-[var(--v4-muted)] hover:border-white/25 hover:text-[var(--v4-ink)]"),title:g,children:[e.jsx("span",{className:"h-1.5 w-1.5 shrink-0 rounded-full",style:{backgroundColor:ue},"aria-hidden":!0}),e.jsx("span",{className:"truncate",children:g})]},v)})})]}),e.jsxs("div",{role:"tabpanel","aria-live":"polite","data-v4-playground-blueprint":P.plane,className:ne("v4-glass-deep !rounded-[20px] p-3.5 transition-all duration-300 sm:p-4",b&&"ring-1 ring-emerald-400/35"),children:[e.jsxs("div",{className:"flex flex-wrap items-center justify-between gap-2",children:[e.jsxs("div",{className:"flex items-center gap-1.5",children:[e.jsxs("span",{className:ne("v4-chip !h-6 !px-2.5 !text-[0.7rem]",He[x].chipCls),children:[e.jsx(Ba,{className:"h-3.5 w-3.5","aria-hidden":!0}),"Scene ",P.code," · ",o(ce[He[x].labelKey])]}),b?e.jsxs("span",{"data-v4-playground-ai-loading":!0,className:"inline-flex h-5 items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2 text-[0.65rem] font-medium text-emerald-200 animate-pulse",children:[e.jsx(pt,{className:"h-2.5 w-2.5","aria-hidden":!0}),e.jsx("span",{children:"AI"})]}):S?e.jsxs("span",{"data-v4-playground-ai-badge":!0,className:"inline-flex h-5 items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/[0.08] px-2 text-[0.65rem] font-medium text-emerald-200/90",children:[e.jsx(pt,{className:"h-2.5 w-2.5","aria-hidden":!0}),e.jsx("span",{children:S})]}):null]}),e.jsx("span",{className:"max-w-[230px] truncate font-mono text-[0.71rem] text-[var(--v4-faint)]",children:_.idea})]}),e.jsx("h3",{className:"v4-h3 mt-2 text-[1.08rem] text-[var(--v4-ink)]",children:o(P.title)}),e.jsx("p",{className:"mt-1 text-[0.81rem] leading-snug text-[var(--v4-muted)]",children:o(P.angle)}),e.jsx("ul",{className:"mt-2.5 grid gap-2 sm:grid-cols-2",children:P.branches.map((s,v)=>e.jsx("li",{className:"rounded-xl border border-white/10 bg-white/[0.035] px-2.5 py-2 text-[0.76rem] leading-snug text-[var(--v4-ink)]",children:o(s)},v))}),e.jsxs("div",{className:"mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-2.5",children:[e.jsxs("span",{className:"min-w-0 truncate text-[0.78rem] text-[var(--v4-faint)]",children:["Matched Unfoldia world:"," ",e.jsx("strong",{className:"font-semibold text-[var(--v4-ink)]",children:P.productName})]}),e.jsxs(Wa,{href:P.productHref,kind:P.productKind,"data-v4-playground-launch":P.productSlug,className:"v4-btn v4-btn-primary !min-h-[36px] shrink-0 whitespace-nowrap !px-4 !text-[0.82rem]",children:[e.jsx("span",{children:o(P.productAction)}),e.jsx(vt,{className:"h-3.5 w-3.5","aria-hidden":!0})]})]})]})]})]})]})}function yo({fullPage:m=!1,initialIdea:o}){return m?e.jsx(io,{initialIdea:o}):e.jsx(ro,{initialIdea:o})}export{yo as S};
