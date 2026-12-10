import{j as e}from"./radix-BVL6keBY.js";import{r as h,L as zt}from"./react-BgcBOwvf.js";import{c as Ta,u as fa,A as vt,V as za,B as Ba,a as ne,S as pt,L as La}from"./index-CJpHo78o.js";import{f as ue}from"./copy-DqI5_Gai.js";import{P as At,b as Tt,a as la,f as Ra,K as Va,O as Ea,c as Fa}from"./KnowledgeUniverse3D-Bndge8sg.js";import{W as Ua,S as Ia,A as Da,a as _a,P as Wa,G as be,b as fe,c as xe,D as ca,V as we,d as ye,B as Le,F as Ke,M as Re,C as B,e as z,f as ct,g as da,E as xa,h as ua,T as ma,i as Ye,j as ga}from"./three.module-DiDuUndT.js";import{S as Ga}from"./parts-C7mSI1SI.js";import{a as ba,v as wa}from"./hooks-BDO-mxei.js";import{W as Oa}from"./wand-sparkles-CjK1kYeY.js";import{P as ya}from"./pause-TqGwKBuB.js";import{P as Ca}from"./play-B6sCasIf.js";import{R as pa}from"./rotate-ccw-R0YGHztG.js";/**
 * @license lucide-react v0.462.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ka=Ta("Crosshair",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"22",x2:"18",y1:"12",y2:"12",key:"l9bcsi"}],["line",{x1:"6",x2:"2",y1:"12",y2:"12",key:"13hhkx"}],["line",{x1:"12",x2:"12",y1:"6",y2:"2",key:"10w3f3"}],["line",{x1:"12",x2:"12",y1:"22",y2:"18",key:"15g9kq"}]]),Te=["learn","decide","explore","generate"],dt=`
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
`,Ha=`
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
`,Ya=`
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
`,Ma=`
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
`,qa=`
  attribute float aLayer;

  uniform float uTime;
  uniform float uPulse;
  uniform vec2 uCursor;

  varying vec2 vUv;
  varying float vLayer;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vDepth;

  ${Ma}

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
`,Xa=`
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
`,$a=`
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

  ${Ma}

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
`,Za=`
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
`,Ja=`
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
`,Qa=`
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
`,eo=`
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
`,to=`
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
`;function va(p,o,S,Z){const q=p*Math.PI*2,me=.24+S*.04,D=1.48+S%2*.16,d=Ye.lerp(me,D,o),R=3+S%3,_=Math.sin(q*R+S*1.45)*.26*Math.pow(o,1.35),J=Math.sin(q*(R+1)+o*3.8+S*2.1)*.34*o+Math.cos(o*Math.PI*1.5+S)*.24,x=d+_;Z.set(Math.cos(q)*x,Math.sin(q)*x*.88,J);const U=new xa(.58*Math.sin(S*1.35+.4),.72*Math.cos(S*1.15),S*.62);return Z.applyEuler(U),Z}function ao(p){const o=p?2400:5200,S=5,Z=p?48:84,q=p?20:40,me=S*Z*q,D=o+me,d=new Float32Array(D*3),R=new Float32Array(D),_=new Float32Array(D),J=new Float32Array(D),x=new Float32Array(D),U=new Float32Array(D*3),P=new B("#f0f9ff"),N=new B("#60c5ff"),F=new B("#6366f1"),ae=new B("#c084fc"),w=new B("#fb7185"),ge=new B("#fb923c"),A=new B;let v=0;const X=5;for(let E=0;E<o;E++){const T=Math.pow(Math.random(),1.25),re=E%X,k=T*.62,Q=re/X*Math.PI*2+Math.log(1+k*6.5)*2.4+(Math.random()-.5)*(.24+T*.32),j=(Math.random()-.5)*.14*(1-T*.45);d[v*3]=Math.cos(Q)*k,d[v*3+1]=Math.sin(Q)*k,d[v*3+2]=j,R[v]=0,_[v]=T,J[v]=1-T*.45,x[v]=1.15-T*.3+Math.random()*1.4,T<.32?A.copy(P).lerp(N,T/.32):T<.68?A.copy(N).lerp(F,(T-.32)/.36):A.copy(F).lerp(ae,(T-.68)/.32),U[v*3]=A.r,U[v*3+1]=A.g,U[v*3+2]=A.b,v++}const W=new ye;for(let E=0;E<S;E++){const T=E/S*Math.PI*2+.18,re=new xa(.34*Math.sin(T),.34*Math.cos(T),T);for(let k=0;k<q;k++){const se=k/Math.max(1,q-1),Q=.5-.5*Math.cos(se*Math.PI),j=Math.abs(Q-.5)*2;for(let i=0;i<Z;i++){const u=i/Math.max(1,Z-1),G=.22+u*1.38,ee=Math.sin(Math.pow(u,.72)*Math.PI)*.62,Y=(Q-.5)*2*ee,te=u*u*.36,ie=Math.sin(Q*Math.PI*2+u*3.4)*.28*Math.sin(u*Math.PI)+Math.cos(u*Math.PI*1.5)*.14*(Q-.5),O=(Math.random()-.5)*.016;W.set(G+O,Y+te+O,ie+O),W.applyEuler(re),d[v*3]=W.x,d[v*3+1]=W.y,d[v*3+2]=W.z,R[v]=1,_[v]=u+E*.2;const pe=Math.pow(j,1.8)*.85+Math.pow(u,2.2)*.35;J[v]=Math.min(1,pe),x[v]=.95+pe*1.15+Math.random()*.4,u<.35?A.copy(N).lerp(F,u/.35):u<.74?A.copy(F).lerp(ae,(u-.35)/.39):A.copy(ae).lerp(E%2===0?w:ge,(u-.74)/.26),j>.78&&A.lerp(P,(j-.78)*2.2),U[v*3]=A.r,U[v*3+1]=A.g,U[v*3+2]=A.b,v++}}}return{positions:d,kinds:R,phases:_,ridges:J,sizes:x,colors:U}}function oo({activePlane:p,onSelectPlane:o}){const S=Te[(Te.indexOf(p)+1)%Te.length];return e.jsx("button",{type:"button",onClick:()=>o(S),className:"grid h-full w-full cursor-pointer place-items-center bg-transparent p-4","data-v4-prism-fallback":!0,"aria-label":"Cycle Playground visual scene",children:e.jsxs("svg",{viewBox:"0 0 360 280",className:"h-full max-h-[260px] w-full max-w-[320px]",children:[e.jsx("defs",{children:e.jsxs("radialGradient",{id:"v4-fb-glow",cx:"50%",cy:"50%",r:"50%",children:[e.jsx("stop",{offset:"0%",stopColor:p==="learn"?"#38e8ff":p==="decide"?"#f472b6":p==="explore"?"#a78bfa":"#38bdf8",stopOpacity:"0.45"}),e.jsx("stop",{offset:"100%",stopColor:"#040a14",stopOpacity:"0"})]})}),e.jsx("circle",{cx:"180",cy:"140",r:"120",fill:"url(#v4-fb-glow)"}),e.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",fill:"none",stroke:"#38e8ff",strokeOpacity:"0.55",strokeWidth:"1.2"}),e.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",transform:"rotate(58 180 140)",fill:"none",stroke:"#a78bfa",strokeOpacity:"0.5",strokeWidth:"1.2"}),e.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",transform:"rotate(-58 180 140)",fill:"none",stroke:"#f472b6",strokeOpacity:"0.5",strokeWidth:"1.2"})]})})}function no({expanded:p,activePlane:o,pulseKey:S,onSelectPlane:Z,onHoverPlaneChange:q,className:me}){const D=h.useRef(null),d=h.useRef({onSelectPlane:Z,onHoverPlaneChange:q});d.current.onSelectPlane=Z,d.current.onHoverPlaneChange=q;const R=h.useRef({expanded:p,activePlane:o,pulse:0});R.current.expanded=p,R.current.activePlane=o;const[_,J]=h.useState(!1);return h.useEffect(()=>{S>0&&(R.current.pulse=1)},[S]),h.useEffect(()=>{var na,ra;const x=D.current;if(!x)return;const U=(ra=(na=window.matchMedia)==null?void 0:na.call(window,"(prefers-reduced-motion: reduce)").matches)!=null?ra:!1,P=window.innerWidth<768;let N;try{N=new Ua({antialias:!0,alpha:!0,powerPreference:"high-performance"})}catch{J(!0);return}const F=Math.min(window.devicePixelRatio||1,2);N.setPixelRatio(F),N.setClearColor(0,0),N.outputColorSpace=Ia,N.toneMapping=Da,N.toneMappingExposure=1.15,N.domElement.style.width="100%",N.domElement.style.height="100%",N.domElement.style.display="block",N.domElement.style.touchAction="none",N.domElement.style.cursor="grab",x.appendChild(N.domElement);const ae=[],w=t=>(ae.push(t),t),ge=new _a,A=new Wa(38,1,.1,40);A.position.set(0,.08,5.7);const v=new be;ge.add(v);const X=(t,a,l,r,f,s,M,L,c=0,m=!1)=>{const oe=new ua(t,m),V=w(new ma(oe,l,a,6,m)),H=w(new fe({uniforms:{uTime:{value:0},uBlend:{value:1},uColorA:{value:new B(r)},uColorB:{value:new B(f)},uOpacity:{value:s},uSpeed:{value:M},uWaveAmp:{value:c},uSeed:{value:L},uCursor:{value:new we(0,0)}},vertexShader:Ha,fragmentShader:Ya,transparent:!0,depthWrite:!1,blending:xe}));return{mesh:new Re(V,H),mat:H}},W=(t,a,l,r,f,s,M,L,c,m=0,oe=.008,V=!0)=>{const H=new ua(t,V),$=w(new ma(H,l,a,6,V)),Ae=w(new fe({uniforms:{uTime:{value:0},uBlend:{value:1},uColorTail:{value:new B(r)},uColorHead:{value:new B(f)},uBaseOpacity:{value:s},uTrailLen:{value:M},uSpeed:{value:L},uSeed:{value:c},uWaveAmp:{value:m},uTaperBoost:{value:oe},uCursor:{value:new we(0,0)}},vertexShader:Za,fragmentShader:Ja,transparent:!0,depthWrite:!1,blending:xe}));return{mesh:new Re($,Ae),mat:Ae}},E=new be;v.add(E);const T=5,re=P?64:96,k=P?22:34,se=w(new fe({uniforms:{uTime:{value:0},uPulse:{value:0},uBlend:{value:1},uCursor:{value:new we(0,0)}},vertexShader:qa,fragmentShader:Xa,transparent:!0,depthWrite:!1,side:ca,blending:xe})),Q=[],j=new ye;for(let t=0;t<T;t++){const a=[],l=[],r=[],f=[],s=[];for(let V=0;V<=k;V++){const H=V/k;for(let $=0;$<=re;$++){const Ae=$/re;va(Ae,H,t,j),a.push(j.x,j.y,j.z),l.push(Ae,H),r.push(t),V===k&&$<re&&s.push(j.clone())}}const M=re+1;for(let V=0;V<k;V++)for(let H=0;H<re;H++){const $=V*M+H,Ae=$+1,sa=(V+1)*M+H,ia=sa+1;f.push($,Ae,ia,$,ia,sa)}const L=w(new Le);L.setAttribute("position",new Ke(a,3)),L.setAttribute("uv",new Ke(l,2)),L.setAttribute("aLayer",new Ke(r,1)),L.setIndex(f),L.computeVertexNormals(),E.add(new Re(L,se));const c=t%2===0?"#5ef2ff":"#c084fc",m=t%2===0?"#f472b6":"#fb923c",oe=X(s,.009,96,c,m,.36,.22+t*.04,t*.23,.04,!0);Q.push(oe),E.add(oe.mesh)}const i=P?64:112,u=P?16:25,G=T*i*u,ee=P?220:480,Y=G+ee,te=new Float32Array(Y*3),ie=new Float32Array(Y*2),O=new Float32Array(Y),pe=new Float32Array(Y),ze=new Float32Array(Y),n=new Float32Array(Y*3),g=[new B("#38e8ff"),new B("#6366f1"),new B("#a855f7"),new B("#f472b6"),new B("#fb923c"),new B("#e0f2fe")],b=new B;let y=0;for(let t=0;t<T;t++)for(let a=0;a<u;a++){const l=(a+.35)/u;for(let r=0;r<i;r++){const f=r/i;va(f,l,t,j),te[y*3]=j.x,te[y*3+1]=j.y,te[y*3+2]=j.z,ie[y*2]=f,ie[y*2+1]=l,O[y]=t;const s=l>.84;pe[y]=s?2.1+r%3*.45:1.15+a%3*.32,ze[y]=(r*.013+a*.07+t*.19)%1;const M=(f*4+t*.75)%4,L=Math.floor(M),c=(L+1)%4;b.copy(g[L]).lerp(g[c],M-L),l<.36?b.lerp(g[4],(.36-l)*1.85):s&&b.lerp(g[5],.45),n[y*3]=b.r,n[y*3+1]=b.g,n[y*3+2]=b.b,y++}}for(let t=0;t<ee;t++){const a=1.15+Math.random()*.85,l=Math.random()*Math.PI*2,r=Math.acos(2*Math.random()-1);te[y*3]=a*Math.sin(r)*Math.cos(l),te[y*3+1]=a*Math.cos(r)*.85,te[y*3+2]=a*Math.sin(r)*Math.sin(l),ie[y*2]=0,ie[y*2+1]=1,O[y]=-1,pe[y]=1.4+Math.random()*2.1,ze[y]=Math.random();const f=g[t%g.length];n[y*3]=f.r,n[y*3+1]=f.g,n[y*3+2]=f.b,y++}const le=w(new Le);le.setAttribute("position",new z(te,3)),le.setAttribute("aUv",new z(ie,2)),le.setAttribute("aLayer",new z(O,1)),le.setAttribute("aSize",new z(pe,1)),le.setAttribute("aColor",new z(n,3)),le.setAttribute("aSeed",new z(ze,1));const ce=w(new fe({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:F},uBlend:{value:1},uCursor:{value:new we(0,0)}},vertexShader:$a,fragmentShader:dt,transparent:!0,depthWrite:!1,blending:xe}));E.add(new ct(le,ce));const Me=new be;v.add(Me);const Be=ao(P),Pe=w(new Le);Pe.setAttribute("position",new z(Be.positions,3)),Pe.setAttribute("aKind",new z(Be.kinds,1)),Pe.setAttribute("aPhase",new z(Be.phases,1)),Pe.setAttribute("aRidge",new z(Be.ridges,1)),Pe.setAttribute("aSize",new z(Be.sizes,1)),Pe.setAttribute("aColor",new z(Be.colors,3));const Ve=w(new fe({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:F},uBlend:{value:0},uCursor:{value:new we(0,0)}},vertexShader:Qa,fragmentShader:dt,transparent:!0,depthWrite:!1,blending:xe})),Ee=new be;Me.add(Ee),Ee.add(new ct(Pe,Ve));const Pa=w(new da(2.1,2.1)),ht=w(new fe({uniforms:{uTime:{value:0},uBlend:{value:0}},vertexShader:`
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
        `,transparent:!0,depthWrite:!1,blending:xe}));Ee.add(new Re(Pa,ht));const ka=[{rx:1.88,ry:.96,rot:[.46,.24,.35],tail:"#ff5e3a",head:"#fde68a",speed:.22,seed:.12},{rx:1.82,ry:.88,rot:[-.52,-.35,-.42],tail:"#fb7185",head:"#ff9e64",speed:-.19,seed:.48},{rx:1.92,ry:1.04,rot:[.22,.65,1.18],tail:"#38bdf8",head:"#e0f2fe",speed:.17,seed:.76},{rx:1.72,ry:.84,rot:[-.34,.55,-1.08],tail:"#a78bfa",head:"#f9a8d4",speed:-.21,seed:.31}],Bt=[];ka.forEach(t=>{const a=new be;a.rotation.set(t.rot[0],t.rot[1],t.rot[2]),Me.add(a);const l=[],r=104;for(let s=0;s<r;s++){const M=s/r*Math.PI*2;l.push(new ye(Math.cos(M)*t.rx,Math.sin(M)*t.ry,Math.sin(M*2)*.24))}const f=W(l,.0085,112,t.tail,t.head,.04,.62,t.speed,t.seed,.014,.006,!0);a.add(f.mesh),Bt.push({...f,pivot:a,speed:t.speed*.35})});const Fe=new be;v.add(Fe);const Ue=new be;Fe.add(Ue);const qe=P?120:180,Ie=10,Lt=[],Rt=[],Vt=[],Xe=new ye,De=new ye,_e=new ye,$e=new ye,Et=new ye;for(let t=0;t<=qe;t++){const a=t/qe*Math.PI*2;Xe.set(Math.sin(a)+2*Math.sin(2*a),Math.cos(a)-2*Math.cos(2*a),-Math.sin(3*a)*1.15).multiplyScalar(.54),De.set(Math.cos(a)+4*Math.cos(2*a),-Math.sin(a)+4*Math.sin(2*a),-3*Math.cos(3*a)*1.15).normalize(),Et.set(Math.abs(De.y)<.9?0:1,Math.abs(De.y)<.9?1:0,0),_e.crossVectors(Et,De).normalize(),$e.crossVectors(De,_e);const l=a*1.5,r=Math.cos(l),f=Math.sin(l),s=_e.x*r+$e.x*f,M=_e.y*r+$e.y*f,L=_e.z*r+$e.z*f;for(let c=0;c<=Ie;c++){const m=c/Ie*2-1;Lt.push(Xe.x+s*m*.36,Xe.y+M*m*.36,Xe.z+L*m*.36),Rt.push(t/qe,c/Ie)}}const Ft=Ie+1;for(let t=0;t<qe;t++)for(let a=0;a<Ie;a++){const l=t*Ft+a,r=l+1,f=(t+1)*Ft+a,s=f+1;Vt.push(l,r,s,l,s,f)}const Ze=w(new Le);Ze.setAttribute("position",new Ke(Lt,3)),Ze.setAttribute("uv",new Ke(Rt,2)),Ze.setIndex(Vt);const ft=w(new fe({uniforms:{uTime:{value:0},uBlend:{value:0}},vertexShader:`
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
        `,transparent:!0,depthWrite:!1,side:ca,blending:xe}));Ue.add(new Re(Ze,ft));const xt=P?8200:18500,gt=P?1200:2600,Ut=P?1100:2400,ke=xt+gt+Ut,Je=new Float32Array(ke*3),Qe=new Float32Array(ke),et=new Float32Array(ke),tt=new Float32Array(ke),at=new Float32Array(ke),ot=new Float32Array(ke),ve=new Float32Array(ke*3),It=new B("#7dd3fc"),Dt=new B("#38bdf8"),ja=new B("#818cf8"),bt=new B("#f8fafc"),_t=new B("#fbcfe8");let C=0;for(let t=0;t<xt;t++){const a=t/xt*Math.PI*2+(Math.random()-.5)*.01,l=Math.random(),r=Math.cos(l*Math.PI),f=(Math.random()-.5)*2*Math.pow(Math.random(),.7);Qe[C]=a,et[C]=r,tt[C]=f,at[C]=0,ot[C]=.85+Math.pow(Math.random(),1.8)*1.45;const s=Math.abs(r),M=.5+.5*Math.sin(a*2+r*1.2);M<.45?b.copy(ja).lerp(Dt,M/.45):b.copy(Dt).lerp(It,(M-.45)/.55),s>.72&&b.lerp(bt,(s-.72)*2.4),ve[C*3]=b.r,ve[C*3+1]=b.g,ve[C*3+2]=b.b,C++}for(let t=0;t<gt;t++){const a=t/gt*Math.PI*2,l=(Math.random()-.5)*2;Qe[C]=a,et[C]=l,tt[C]=(Math.random()-.5)*1.4,at[C]=1,ot[C]=.9+Math.random()*1.2,b.copy(_t).lerp(bt,.5+.5*Math.cos(a*3)),ve[C*3]=b.r,ve[C*3+1]=b.g,ve[C*3+2]=b.b,C++}for(let t=0;t<Ut;t++){const a=1.05+Math.pow(Math.random(),.75)*1.05,l=Math.random()*Math.PI*2,r=Math.acos(2*Math.random()-1);Je[C*3]=a*Math.sin(r)*Math.cos(l),Je[C*3+1]=a*Math.cos(r)*.78,Je[C*3+2]=a*Math.sin(r)*Math.sin(l),Qe[C]=Math.random(),et[C]=Math.random(),tt[C]=Math.random(),at[C]=2,ot[C]=.8+Math.pow(Math.random(),1.6)*1.6,b.copy(t%3===0?_t:t%3===1?It:bt),ve[C*3]=b.r,ve[C*3+1]=b.g,ve[C*3+2]=b.b,C++}const Ce=w(new Le);Ce.setAttribute("position",new z(Je,3)),Ce.setAttribute("aU",new z(Qe,1)),Ce.setAttribute("aV",new z(et,1)),Ce.setAttribute("aSpread",new z(tt,1)),Ce.setAttribute("aKind",new z(at,1)),Ce.setAttribute("aSize",new z(ot,1)),Ce.setAttribute("aColor",new z(ve,3));const We=w(new fe({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:F},uBlend:{value:0},uCursor:{value:new we(0,0)}},vertexShader:eo,fragmentShader:dt,transparent:!0,depthWrite:!1,blending:xe}));Ue.add(new ct(Ce,We));const Wt=w(new da(4.2,4.2));Wt.rotateX(-Math.PI*.5);const Gt=w(new fe({uniforms:{uBlend:{value:0}},vertexShader:`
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
        `,transparent:!0,depthWrite:!1,blending:xe})),Ot=new Re(Wt,Gt);Ot.position.y=-1.52,Fe.add(Ot);const je=new be;v.add(je);const Sa=[{id:0,r:.54,latBands:P?20:32,lonPerBand:P?54:88,colA:"#67f8ff",colB:"#e0fdff"},{id:1,r:1.1,latBands:P?28:46,lonPerBand:P?76:128,colA:"#0ea5e9",colB:"#38e8ff"},{id:2,r:1.66,latBands:P?32:52,lonPerBand:P?88:148,colA:"#1d4ed8",colB:"#0ea5e9"}],wt=[];Sa.forEach(t=>{const a=new B(t.colA),l=new B(t.colB);for(let r=1;r<t.latBands;r++){const s=r/t.latBands*Math.PI,M=Math.sin(s),L=Math.max(14,Math.round(t.lonPerBand*Math.max(.24,M)));for(let c=0;c<L;c++){const m=c/L*Math.PI*2,oe=t.r*M*Math.cos(m),V=t.r*Math.cos(s),H=t.r*M*Math.sin(m),$=a.clone().lerp(l,.5+.5*Math.cos(s*2+m));wt.push({x:oe,y:V,z:H,shell:t.id,lat:s,lon:m,sz:t.id===0?1.85:t.id===1?1.55:1.35,col:$})}}});const Se=wt.length,nt=new Float32Array(Se*3),Kt=new Float32Array(Se),Ht=new Float32Array(Se),Yt=new Float32Array(Se),qt=new Float32Array(Se),rt=new Float32Array(Se*3);for(let t=0;t<Se;t++){const a=wt[t];nt[t*3]=a.x,nt[t*3+1]=a.y,nt[t*3+2]=a.z,Kt[t]=a.shell,Ht[t]=a.lat,Yt[t]=a.lon,qt[t]=a.sz,rt[t*3]=a.col.r,rt[t*3+1]=a.col.g,rt[t*3+2]=a.col.b}const Ne=w(new Le);Ne.setAttribute("position",new z(nt,3)),Ne.setAttribute("aShell",new z(Kt,1)),Ne.setAttribute("aLat",new z(Ht,1)),Ne.setAttribute("aLon",new z(Yt,1)),Ne.setAttribute("aSize",new z(qt,1)),Ne.setAttribute("aColor",new z(rt,3));const Ge=w(new fe({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:F},uBlend:{value:0},uCursor:{value:new we(0,0)}},vertexShader:to,fragmentShader:dt,transparent:!0,depthWrite:!1,blending:xe}));je.add(new ct(Ne,Ge));const Xt=[];for(let t=0;t<12;t++){const a=new be;a.rotation.set(t*.56,t*.84,(t%3-1)*.52),je.add(a);const l=t<3,r=t>=3&&t<8,f=l?.565:r?1.125:1.685,s=l?.018:r?.015:.013,M=[],L=128,c=3+t%3;for(let oe=0;oe<L;oe++){const V=oe/L*Math.PI*2,H=.22+.56*Math.sin(V*c+t*1.15),$=Math.PI*.5+H;M.push(new ye(f*Math.sin($)*Math.cos(V),f*Math.cos($),f*Math.sin($)*Math.sin(V)))}const m=W(M,s,136,l?"#06b6d4":"#0284c7",l?"#a5f3fc":"#5ef2ff",.02,l?.68:.58,(t%2===0?1:-1)*(.24+t%4*.05),t*.29%1,.012,l?.012:.01,!0);a.add(m.mesh),Xt.push({...m,pivot:a,speed:(t%2===0?1:-1)*(.12+t%3*.05)})}const $t=()=>{const t=x.clientWidth||440,a=x.clientHeight||360;A.aspect=t/a,A.updateProjectionMatrix(),N.setSize(t,a,!1)};$t();const Zt=new ResizeObserver($t);Zt.observe(x);let Jt=!0;const Qt=new IntersectionObserver(t=>{t[0]&&(Jt=t[0].isIntersecting)},{threshold:.02});Qt.observe(x);let Oe=!1,yt=0,Ct=0,Mt=0,Pt=.14,kt=-.18,jt=.14,St=-.18;const st=new we(0,0),de=new we(0,0),K=N.domElement,ea=t=>{Oe=!0,yt=t.clientX,Ct=t.clientY,Mt=0,K.style.cursor="grabbing";try{K.setPointerCapture(t.pointerId)}catch{}},ta=t=>{const a=K.getBoundingClientRect();if(a.width&&a.height&&(st.x=Ye.clamp((t.clientX-a.left)/a.width*2-1,-1,1),st.y=Ye.clamp(-((t.clientY-a.top)/a.height*2-1),-1,1)),Oe){const l=t.clientX-yt,r=t.clientY-Ct;Mt+=Math.hypot(l,r),yt=t.clientX,Ct=t.clientY,kt=Ye.clamp(kt+l*.008,-1.1,1.1),Pt=Ye.clamp(Pt+r*.007,-.78,.78)}},it=t=>{if(Oe){Oe=!1,K.style.cursor="grab";try{K.releasePointerCapture(t.pointerId)}catch{}if(Mt<7){const a=Te.indexOf(R.current.activePlane),l=Te[(a+1)%Te.length];d.current.onSelectPlane(l)}}},aa=()=>{Oe||(st.set(0,0),K.style.cursor="grab")};K.addEventListener("pointerdown",ea),K.addEventListener("pointermove",ta),K.addEventListener("pointerup",it),K.addEventListener("pointercancel",it),K.addEventListener("pointerleave",aa);const he={learn:R.current.activePlane==="learn"?1:0,decide:R.current.activePlane==="decide"?1:0,explore:R.current.activePlane==="explore"?1:0,generate:R.current.activePlane==="generate"?1:0},Na={learn:E,decide:Me,explore:Fe,generate:je};let Nt=0,lt=performance.now();const Aa=lt,oa=t=>{if(Nt=requestAnimationFrame(oa),!Jt){lt=t;return}const a=Math.min((t-lt)*.001,.05);lt=t;const l=(t-Aa)*.001,r=R.current,f=U?.08:r.expanded?1:.32,s=l*f;r.pulse=Math.max(0,r.pulse*Math.pow(.08,a));const M=1-Math.exp(-7.2*a);de.lerp(st,M),jt+=(Pt-de.y*.2-jt)*M,St+=(kt+de.x*.26-St)*M,A.position.x=Math.sin(s*.24)*.26+de.x*.16,A.position.y=.08+Math.cos(s*.2)*.15+de.y*.12,A.lookAt(0,0,0),v.rotation.x=jt,v.rotation.y=St;const L=1-Math.exp(-10.5*a);if(Te.forEach(c=>{const m=r.activePlane===c;he[c]=m?he[c]+(1-he[c])*L:0,m&&1-he[c]<.002&&(he[c]=1);const oe=he[c],V=Na[c];if(V.visible=m,m){const H=(.9+.1*oe)*(1+r.pulse*.04);V.scale.setScalar(H)}}),E.visible){const c=he.learn;E.rotation.y=s*.16,E.rotation.z=Math.sin(s*.25)*.08,se.uniforms.uTime.value=s,se.uniforms.uPulse.value=r.pulse,se.uniforms.uBlend.value=c,se.uniforms.uCursor.value.copy(de),ce.uniforms.uTime.value=s,ce.uniforms.uPulse.value=r.pulse,ce.uniforms.uBlend.value=c,ce.uniforms.uCursor.value.copy(de),Q.forEach(m=>{m.mat.uniforms.uTime.value=s,m.mat.uniforms.uBlend.value=c,m.mat.uniforms.uCursor.value.copy(de)})}if(Me.visible){const c=he.decide;Ee.rotation.y=Math.sin(s*.22)*.28,Ee.rotation.x=Math.cos(s*.18)*.16,Ve.uniforms.uTime.value=s,Ve.uniforms.uPulse.value=r.pulse,Ve.uniforms.uBlend.value=c,Ve.uniforms.uCursor.value.copy(de),ht.uniforms.uTime.value=s,ht.uniforms.uBlend.value=c,Bt.forEach(m=>{m.pivot.rotation.z+=m.speed*a*f,m.mat.uniforms.uTime.value=s,m.mat.uniforms.uBlend.value=c,m.mat.uniforms.uCursor.value.copy(de)})}if(Fe.visible){const c=he.explore;Ue.rotation.y=s*.16,Ue.rotation.x=.26+Math.sin(s*.22)*.12,ft.uniforms.uTime.value=s,ft.uniforms.uBlend.value=c,We.uniforms.uTime.value=s,We.uniforms.uPulse.value=r.pulse,We.uniforms.uBlend.value=c,We.uniforms.uCursor.value.copy(de),Gt.uniforms.uBlend.value=c}if(je.visible){const c=he.generate;je.rotation.x=.22+Math.sin(s*.22)*.1,je.rotation.z=Math.cos(s*.18)*.08,Ge.uniforms.uTime.value=s,Ge.uniforms.uPulse.value=r.pulse,Ge.uniforms.uBlend.value=c,Ge.uniforms.uCursor.value.copy(de),Xt.forEach(m=>{m.pivot.rotation.y+=m.speed*a*f,m.mat.uniforms.uTime.value=s,m.mat.uniforms.uBlend.value=c,m.mat.uniforms.uCursor.value.copy(de)})}N.render(ge,A)};return Nt=requestAnimationFrame(oa),()=>{cancelAnimationFrame(Nt),Zt.disconnect(),Qt.disconnect(),K.removeEventListener("pointerdown",ea),K.removeEventListener("pointermove",ta),K.removeEventListener("pointerup",it),K.removeEventListener("pointercancel",it),K.removeEventListener("pointerleave",aa),ae.forEach(t=>t.dispose()),N.dispose(),K.parentNode===x&&x.removeChild(K)}},[]),_?e.jsx("div",{className:me,children:e.jsx(oo,{activePlane:o,onSelectPlane:Z})}):e.jsx("div",{ref:D,className:me,"data-v4-playground-webgl":!0,"data-active-motion-world":o})}const I={kicker:{en:"THE PLAYGROUND · WORD CONNECTIONS",id:"THE PLAYGROUND · KONEKSI KATA",vi:"THE PLAYGROUND · KẾT NỐI Ý TƯỞNG",zh:"THE PLAYGROUND · 词汇三维关联"},heading:{en:"Word Connections",id:"Word Connections",vi:"Word Connections",zh:"词语联想"},sub:{en:"Pick a topic or type any idea to see how it connects to surprising everyday things in 3D.",id:"Pilih topik atau ketik ide apa saja untuk melihat bagaimana ide itu terhubung ke hal-hal tak terduga dalam 3D.",vi:"Chọn một chủ đề hoặc nhập ý tưởng bất kỳ để xem nó kết nối với những điều bất ngờ trong không gian 3D.",zh:"选一个话题或输入任意点子，用 3D 方式看看它如何连出意想不到的日常关联。"},placeholder:{en:"Type any topic (e.g. Coffee & Focus, Music & Memory, Why We Dream)...",id:"Ketik topik apa saja (mis. Kopi & Fokus, Musik & Ingatan, Kenapa Kita Bermimpi)...",vi:"Nhập chủ đề bất kỳ (vd: Cà phê & Tập trung, Âm nhạc & Ký ức, Vì sao ta nằm mơ)...",zh:"输入任意话题（如：咖啡与专注力、音乐与记忆、为什么做梦）..."},connectBtn:{en:"Connect",id:"Hubungkan",vi:"Kết nối",zh:"连接"},pillsLabel:{en:"Try an everyday topic:",id:"Coba topik sehari-hari:",vi:"Thử một chủ đề gần gũi:",zh:"试试这些有趣话题："},stageHint:{en:"Drag to spin · Click any bubble or line to see why they connect",id:"Geser untuk memutar · Klik gelembung atau garis untuk melihat alasannya",vi:"Kéo để xoay · Chạm vào ý tưởng hoặc đường nối để xem lý do kết nối",zh:"拖拽旋转 · 点击任意节点或连线查看关联原因"},cta:{en:"Open Full Knowledge Universe",id:"Buka Semesta Pengetahuan Lengkap",vi:"Mở Vũ trụ Tri thức Đầy đủ",zh:"打开完整 3D 知识宇宙"},weaving:{en:"Thinking with AI...",id:"Berpikir dengan AI...",vi:"Đang suy nghĩ với AI...",zh:"AI 正在思考..."},badgeLiveAi:{en:"Live AI",id:"Live AI",vi:"AI trực tiếp",zh:"实时 AI"},badgeInstantGraph:{en:"Instant Map",id:"Peta Instan",vi:"Bản xem nhanh",zh:"即时图谱"},backOverview:{en:"All orbits",id:"Semua orbit",vi:"Tất cả góc nhìn",zh:"返回总览"},tierDirect:{en:"Direct",id:"Langsung",vi:"Trực tiếp",zh:"直接关联"},tierIndirect:{en:"Indirect",id:"Tidak langsung",vi:"Gián tiếp",zh:"间接关联"},tierUnexpected:{en:"Unexpected",id:"Tak terduga",vi:"Bất ngờ",zh:"意外灵感"},tierCore:{en:"Core",id:"Inti",vi:"Trung tâm",zh:"核心"}},ha=[{seed:"Coffee, Sleep & Focus",label:{en:"Coffee & Focus",id:"Kopi & Fokus",vi:"Cà phê & Tập trung",zh:"咖啡与专注力"}},{seed:"Music & Memory",label:{en:"Music & Memory",id:"Musik & Ingatan",vi:"Âm nhạc & Ký ức",zh:"音乐与记忆"}},{seed:"Why We Dream",label:{en:"Why We Dream",id:"Kenapa Kita Bermimpi",vi:"Vì sao ta nằm mơ",zh:"为什么人会做梦"}},{seed:"Why Time Feels Faster",label:{en:"Why Time Feels Faster",id:"Kenapa Waktu Terasa Cepat",vi:"Vì sao thời gian trôi nhanh hơn",zh:"为什么时间越过越快"}},{seed:"Love, Money, Freedom",label:{en:"Love, Money & Freedom",id:"Cinta, Uang & Kebebasan",vi:"Tình yêu, Tiền bạc & Tự do",zh:"爱、金钱与自由"}}],ut={core:{dot:"#47e0b0",badge:"border-emerald-400/35 bg-emerald-400/12 text-emerald-200"},direct:{dot:"#38bdf8",badge:"border-sky-400/35 bg-sky-400/12 text-sky-200"},indirect:{dot:"#818cf8",badge:"border-indigo-400/35 bg-indigo-400/12 text-indigo-200"},unexpected:{dot:"#f472b6",badge:"border-pink-400/35 bg-pink-400/12 text-pink-200"}};function mt(p){return p==="core"?"core":p==="direct"?"direct":p==="unexpected"||p==="bridge"?"unexpected":"indirect"}const ro=[null,null];function so({initialIdea:p}){var te,ie,O,pe,ze;const{t:o,lang:S}=fa(),Z=ba(),q=(p==null?void 0:p.trim())||ha[0].seed,[me,D]=h.useState((te=p==null?void 0:p.trim())!=null?te:""),[d,R]=h.useState(()=>la({action:"connect",seed:q,lang:S})),[_,J]=h.useState(null),[x,U]=h.useState(null),[P,N]=h.useState(!0),[F,ae]=h.useState(!1),[w,ge]=h.useState(1),[A,v]=h.useState(1),X=h.useRef({id:0,controller:null});h.useEffect(()=>()=>{var n;return(n=X.current.controller)==null?void 0:n.abort()},[]);const W=h.useCallback(n=>{var le;const g=n.trim();if(!g)return;J(null),U(null),R(la({action:"connect",seed:g,lang:S})),v(ce=>ce+1),(le=X.current.controller)==null||le.abort();const b=new AbortController,y=X.current.id+1;X.current={id:y,controller:b},ae(!0),Ra({action:"connect",seed:g,lang:S},b.signal,24e3).then(ce=>{X.current.id===y&&(ae(!1),R(ce),v(Me=>Me+1))})},[S]),E=n=>{n.preventDefault(),W(me||d.seed)},T=h.useCallback(n=>{U(null),J(n)},[]),re=h.useCallback(n=>{J(null),U(n)},[]),k=h.useCallback(()=>{J(null),U(null)},[]),se=h.useCallback(n=>{const g=d.nodes.find(b=>b.id===n);g&&(D(g.label),W(g.label))},[W,d.nodes]),Q=h.useCallback((n,g)=>{const b=d.nodes.find(ce=>ce.id===n),y=d.nodes.find(ce=>ce.id===g);if(!b||!y)return;const le=`${b.label}, ${y.label}`;D(le),W(le)},[W,d.nodes]),j=h.useMemo(()=>{var n;return _&&(n=d.nodes.find(g=>g.id===_))!=null?n:null},[_,d.nodes]),i=h.useMemo(()=>{var n;return x&&(n=d.edges.find(g=>g.id===x))!=null?n:null},[x,d.edges]),u=h.useMemo(()=>{const n=g=>d.nodes.find(b=>mt(b.kind)===g);return["direct","indirect","unexpected"].map(g=>({tier:g,node:n(g)})).filter(g=>!!g.node)},[d.nodes]),G=h.useMemo(()=>i?{a:d.nodes.find(n=>n.id===i.source),b:d.nodes.find(n=>n.id===i.target)}:null,[i,d.nodes]),ee=wa(Z,`/playground?q=${encodeURIComponent(d.seed)}`),Y=n=>o(n==="core"?I.tierCore:n==="direct"?I.tierDirect:n==="unexpected"?I.tierUnexpected:I.tierIndirect);return e.jsxs("div",{className:"v4-glass-prism v4-irid-edge relative overflow-hidden p-4 sm:p-6 lg:p-7","data-v4-playground":!0,"data-v4-word-connections":!0,children:[e.jsx("div",{className:"pointer-events-none absolute inset-0 -z-10",style:{background:"radial-gradient(48% 58% at 22% 48%, rgba(71,224,176,0.16), transparent 72%), radial-gradient(44% 52% at 84% 22%, rgba(244,114,182,0.14), transparent 70%)"},"aria-hidden":!0}),e.jsxs("div",{className:"flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3.5",children:[e.jsxs("div",{className:"min-w-0",children:[e.jsx("p",{className:"v4-kicker",children:o(I.kicker)}),e.jsxs("div",{className:"mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1",children:[e.jsx("h2",{id:"v4-play-h",className:"v4-display text-[clamp(1.6rem,2.5vw,2.25rem)] tracking-[-0.03em] text-[var(--v4-ink)]",children:o(I.heading)}),e.jsx("p",{className:"max-w-[64ch] text-[0.84rem] leading-snug text-[var(--v4-muted)]",children:o(I.sub)})]})]}),e.jsxs(zt,{to:ee,className:"v4-btn v4-btn-prism !min-h-[40px] shrink-0 !px-4 !text-[0.83rem]","data-v4-playground-fullscreen":!0,children:[e.jsx("span",{children:o(I.cta)}),e.jsx(vt,{className:"h-4 w-4","aria-hidden":!0})]})]}),e.jsxs("div",{className:"mt-4 grid items-stretch gap-4 lg:grid-cols-[1.15fr_0.85fr] lg:gap-5",children:[e.jsxs("div",{className:"relative flex min-h-[290px] w-full flex-col overflow-hidden rounded-[24px] border border-white/14 sm:min-h-[350px] lg:min-h-[400px]",style:{background:"radial-gradient(80% 76% at 50% 48%, rgba(12, 34, 46, 0.78) 0%, rgba(4, 11, 20, 0.96) 74%, #02060c 100%)",boxShadow:"inset 0 1px 0 rgba(255,255,255,0.16), 0 26px 56px -28px rgba(0,0,0,0.9)"},children:[e.jsxs("div",{className:"pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2",children:[e.jsx("div",{className:"inline-flex flex-wrap items-center gap-2 rounded-full border border-white/12 bg-[#061319]/80 px-2.5 py-1 text-[0.68rem] font-medium text-[var(--v4-muted)] backdrop-blur-md",children:["direct","indirect","unexpected"].map(n=>e.jsxs("span",{className:"inline-flex items-center gap-1",children:[e.jsx("span",{className:"h-1.5 w-1.5 rounded-full",style:{backgroundColor:ut[n].dot},"aria-hidden":!0}),e.jsx("span",{children:Y(n)})]},n))}),e.jsxs("div",{className:"pointer-events-auto flex items-center gap-1.5",children:[e.jsx("button",{type:"button",onClick:()=>N(n=>!n),"aria-pressed":P,title:P?"Pause orbit":"Resume orbit",className:"inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-[#061319]/80 text-[var(--v4-muted)] backdrop-blur-md transition hover:border-white/35 hover:text-white",children:P?e.jsx(ya,{className:"h-3 w-3","aria-hidden":!0}):e.jsx(Ca,{className:"h-3 w-3","aria-hidden":!0})}),e.jsx("button",{type:"button",onClick:()=>ge(n=>n+1),title:"Reset camera angle",className:"inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-[#061319]/80 text-[var(--v4-muted)] backdrop-blur-md transition hover:border-white/35 hover:text-white",children:e.jsx(Ka,{className:"h-3 w-3","aria-hidden":!0})})]})]}),e.jsx(Va,{universe:d,selectedNodeId:_,selectedEdgeId:x,collidePair:ro,activeLens:"all",autoRotate:P,isLoading:F,isThinking:F,resetCameraSignal:w,pulseSignal:A,onSelectNode:T,onSelectEdge:re,onDiveNode:se,onDragCollideNodes:Q,onClearSelection:k,className:"h-[290px] w-full sm:h-[350px] lg:h-full lg:min-h-[400px]"}),e.jsx("div",{className:"pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-center",children:e.jsx("span",{className:"rounded-full border border-white/10 bg-black/55 px-3 py-1 text-[0.69rem] text-[var(--v4-faint)] backdrop-blur-md",children:o(F?I.weaving:I.stageHint)})})]}),e.jsxs("div",{className:"flex flex-col justify-between gap-3",children:[e.jsxs("form",{onSubmit:E,className:"flex gap-2",children:[e.jsx("label",{htmlFor:"v4-pg-input-home",className:"sr-only",children:o(I.placeholder)}),e.jsx("input",{id:"v4-pg-input-home",type:"text",value:me,onChange:n=>D(n.target.value),placeholder:o(I.placeholder),maxLength:100,autoComplete:"off","data-v4-playground-input":!0,className:"v4-input !min-h-[42px] flex-1 !py-1.5 !text-[0.88rem]"}),e.jsxs("button",{type:"submit","data-v4-playground-submit":!0,"aria-busy":F,className:ne("v4-btn v4-btn-primary !min-h-[42px] shrink-0 !px-4 !text-[0.84rem]",F&&"opacity-90"),children:[e.jsx(Ea,{className:ne("h-3.5 w-3.5",F&&"animate-spin"),"aria-hidden":!0}),e.jsx("span",{children:o(I.connectBtn)})]})]}),e.jsxs("div",{className:"flex flex-col gap-1.5",children:[e.jsx("span",{className:"text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-[var(--v4-faint)]",children:o(I.pillsLabel)}),e.jsx("div",{className:"flex flex-wrap gap-1.5",children:ha.map((n,g)=>{const b=d.seed.toLowerCase()===n.seed.toLowerCase();return e.jsxs("button",{type:"button","data-v4-playground-spark":g,onClick:()=>{D(""),W(n.seed)},className:ne("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[0.74rem] font-medium transition",b?"border-emerald-300/60 bg-emerald-400/15 text-white":"border-white/12 bg-white/[0.035] text-[var(--v4-muted)] hover:border-white/28 hover:text-white"),children:[e.jsx("span",{className:"h-1.5 w-1.5 rounded-full",style:{backgroundColor:b?"#47e0b0":"#38bdf8"},"aria-hidden":!0}),e.jsx("span",{children:o(n.label)})]},n.seed)})})]}),e.jsxs("div",{"aria-live":"polite","data-v4-playground-insight":!0,className:ne("v4-glass-deep flex flex-1 flex-col justify-between !rounded-[20px] p-4 transition-all duration-300",F&&"ring-1 ring-emerald-400/35"),children:[j?e.jsxs("div",{children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsxs("span",{className:ne("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.68rem] font-semibold",ut[mt(j.kind)].badge),children:[e.jsx("span",{className:"h-1.5 w-1.5 rounded-full",style:{backgroundColor:ut[mt(j.kind)].dot},"aria-hidden":!0}),e.jsx("span",{children:Y(mt(j.kind))})]}),e.jsxs("button",{type:"button",onClick:k,className:"inline-flex items-center gap-1 text-[0.72rem] font-medium text-[var(--v4-muted)] hover:text-white",children:[e.jsx(pa,{className:"h-3 w-3","aria-hidden":!0}),e.jsx("span",{children:o(I.backOverview)})]})]}),e.jsx("h3",{className:"v4-h3 mt-2.5 text-[1.12rem] text-white",children:j.label}),e.jsx("p",{className:"mt-1.5 text-[0.83rem] leading-relaxed text-[var(--v4-muted)]",children:j.summary}),j.question&&e.jsx("p",{className:"mt-2.5 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2 text-[0.78rem] text-emerald-100",children:j.question})]}):i&&G?e.jsxs("div",{children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsxs("span",{className:"v4-chip v4-chip-mint !h-6 !px-2.5 !text-[0.68rem]",children:[e.jsx(ga,{className:"h-3 w-3","aria-hidden":!0}),e.jsx("span",{children:i.relation})]}),e.jsxs("button",{type:"button",onClick:k,className:"inline-flex items-center gap-1 text-[0.72rem] font-medium text-[var(--v4-muted)] hover:text-white",children:[e.jsx(pa,{className:"h-3 w-3","aria-hidden":!0}),e.jsx("span",{children:o(I.backOverview)})]})]}),e.jsxs("p",{className:"mt-2.5 text-[0.82rem] font-semibold text-white",children:[(O=(ie=G.a)==null?void 0:ie.label)!=null?O:i.source," ","<->"," ",(ze=(pe=G.b)==null?void 0:pe.label)!=null?ze:i.target]}),e.jsx("p",{className:"mt-1.5 text-[0.83rem] leading-relaxed text-[var(--v4-muted)]",children:i.explanation}),i.bridgeInsight&&e.jsx("p",{className:"mt-2.5 rounded-xl border border-amber-300/25 bg-amber-400/[0.08] px-3 py-2 text-[0.78rem] text-amber-100",children:i.bridgeInsight})]}):e.jsxs("div",{children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsxs("span",{className:"inline-flex items-center gap-1.5 font-mono text-[0.72rem] font-semibold text-emerald-300",children:[e.jsx(pt,{className:ne("h-3.5 w-3.5 shrink-0",F&&"animate-pulse"),"aria-hidden":!0}),e.jsx("span",{className:"break-words leading-snug",children:d.seed})]}),e.jsx("span",{className:ne("rounded-full px-2 py-0.5 font-mono text-[0.64rem] font-semibold",d.isLiveAi?"border border-emerald-400/40 bg-emerald-400/15 text-emerald-200":"bg-white/10 text-slate-200"),children:d.isLiveAi?o(I.badgeLiveAi):o(I.badgeInstantGraph)})]}),e.jsx("p",{className:"mt-2 text-[0.82rem] leading-relaxed text-[var(--v4-muted)]",children:d.synthesis}),e.jsx("ul",{className:"mt-3 space-y-1.5",children:u.map(({tier:n,node:g})=>e.jsx("li",{children:e.jsxs("button",{type:"button",onClick:()=>T(g.id),className:"flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-left transition hover:border-white/25 hover:bg-white/[0.07]",children:[e.jsxs("span",{className:"flex min-w-0 items-center gap-2",children:[e.jsx("span",{className:"h-2 w-2 shrink-0 rounded-full",style:{backgroundColor:ut[n].dot},"aria-hidden":!0}),e.jsx("span",{className:"truncate text-[0.8rem] font-semibold text-white",children:g.label})]}),e.jsx("span",{className:"shrink-0 font-mono text-[0.65rem] uppercase tracking-wider text-[var(--v4-faint)]",children:Y(n)})]})},g.id))})]}),e.jsxs("div",{className:"mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-3",children:[e.jsx("span",{className:"text-[0.74rem] text-[var(--v4-faint)]",children:S==="zh"?"关联 · 碰撞 · 深入探索 · 四种视角":"Connect · Collide · Dive · 4 Lenses"}),e.jsxs(zt,{to:ee,className:"inline-flex shrink-0 items-center gap-1.5 text-[0.8rem] font-semibold text-[var(--v4-mint-ink)] transition hover:text-white",children:[e.jsx("span",{children:o(I.cta)}),e.jsx(vt,{className:"h-3.5 w-3.5","aria-hidden":!0})]})]})]})]})]})]})}const io=["learn","decide","explore","generate"],He={learn:{code:"01",icon:Ba,chipCls:"v4-chip-mint",activeCls:"border-emerald-400/55 bg-emerald-400/[0.10] shadow-[0_0_26px_-10px_rgba(71,224,176,0.52)]",dotColor:"#47e0b0",labelKey:"dimLearn",subKey:"dimLearnSub"},decide:{code:"02",icon:ga,chipCls:"v4-chip-rose",activeCls:"border-pink-400/55 bg-pink-400/[0.10] shadow-[0_0_26px_-10px_rgba(244,114,182,0.52)]",dotColor:"#f472b6",labelKey:"dimDecide",subKey:"dimDecideSub"},explore:{code:"03",icon:za,chipCls:"v4-chip-violet",activeCls:"border-violet-400/55 bg-violet-400/[0.12] shadow-[0_0_26px_-10px_rgba(139,92,246,0.55)]",dotColor:"#a78bfa",labelKey:"dimExplore",subKey:"dimExploreSub"},generate:{code:"04",icon:Oa,chipCls:"v4-chip-blue",activeCls:"border-sky-400/55 bg-sky-400/[0.11] shadow-[0_0_26px_-10px_rgba(56,189,248,0.55)]",dotColor:"#38bdf8",labelKey:"dimGenerate",subKey:"dimGenerateSub"}};function lo({initialIdea:p}){var j;const{t:o,lang:S}=fa(),Z=ba(),q=(p==null?void 0:p.trim())||o(At[0].prompt),[me,D]=h.useState((j=p==null?void 0:p.trim())!=null?j:""),[d,R]=h.useState(!0),[_,J]=h.useState(()=>Tt(q)),[x,U]=h.useState(()=>p!=null&&p.trim()?Tt(q).recommendedPlane:"learn"),[P,N]=h.useState(null),[F,ae]=h.useState(1),[w,ge]=h.useState(!1),[A,v]=h.useState(null),X=h.useRef({id:0,controller:null});h.useEffect(()=>()=>{var i;(i=X.current.controller)==null||i.abort()},[]);const W=(i,u)=>{var ie;const G=i.trim();if(!G)return;const ee=Tt(G);J(ee),R(!0),U(u!=null?u:ee.recommendedPlane),ae(O=>O+1),v(null),(ie=X.current.controller)==null||ie.abort();const Y=new AbortController,te=X.current.id+1;X.current={id:te,controller:Y},ge(!0),Fa(G,S,Y.signal,6e3).then(O=>{X.current.id===te&&(ge(!1),O&&(J(O.blueprint),u||U(O.blueprint.recommendedPlane),v(O.provider==="gemini"||O.model.toLowerCase().includes("gemini")?"AI · Gemini":"AI · Live"),ae(pe=>pe+1)))})},E=i=>{i.preventDefault(),W(me||o(At[0].prompt))},T=i=>{U(i),R(!0),ae(u=>u+1)},re=()=>{R(i=>!i),ae(i=>i+1)},k=_.planes[x],se=P!=null?P:x,Q=He[se];return e.jsxs("div",{className:"v4-glass-prism v4-irid-edge relative overflow-hidden p-4 sm:p-5 lg:px-7 lg:py-4","data-v4-playground":!0,"data-playground-state":d?"unfolded":"folded",children:[e.jsx("div",{className:"pointer-events-none absolute inset-0 -z-10 transition-opacity duration-500",style:{background:x==="learn"?"radial-gradient(50% 62% at 24% 52%, rgba(71,224,176,0.18), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(56,189,248,0.15), transparent 70%)":x==="decide"?"radial-gradient(50% 62% at 24% 52%, rgba(244,114,182,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(168,85,247,0.16), transparent 70%)":x==="explore"?"radial-gradient(50% 62% at 24% 52%, rgba(139,92,246,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(71,224,176,0.15), transparent 70%)":"radial-gradient(50% 62% at 24% 52%, rgba(56,189,248,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(244,114,182,0.15), transparent 70%)"},"aria-hidden":!0}),e.jsxs("div",{className:"flex flex-wrap items-end justify-between gap-2.5 border-b border-white/10 pb-2.5",children:[e.jsxs("div",{children:[e.jsxs("p",{className:"v4-kicker",children:[o(ue.kicker)," · V1 ARCHIVE"]}),e.jsxs("div",{className:"mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1",children:[e.jsx("h1",{id:"v4-pg-h1",className:"v4-display text-[clamp(1.55rem,2.4vw,2.15rem)] tracking-[-0.03em] text-[var(--v4-ink)]",children:o(ue.heading)}),e.jsx("p",{className:"max-w-[68ch] text-[0.82rem] leading-snug text-[var(--v4-muted)]",children:o(ue.sub)})]})]}),e.jsxs(zt,{to:wa(Z,`/playground?q=${encodeURIComponent(_.idea)}`),className:"v4-link !min-h-[34px] shrink-0 text-[0.84rem]","data-v4-playground-fullscreen":!0,children:[e.jsx("span",{children:o(I.cta)}),e.jsx(vt,{className:"h-4 w-4","aria-hidden":!0})]})]}),e.jsxs("div",{className:"mt-3 grid items-center gap-4 lg:grid-cols-[0.95fr_1.05fr] lg:gap-6",children:[e.jsxs("div",{className:"relative flex flex-col items-center",children:[e.jsxs("div",{className:"relative w-full overflow-hidden rounded-[24px] border border-white/14",style:{background:x==="learn"?"radial-gradient(82% 78% at 50% 48%, rgba(28, 22, 54, 0.72) 0%, rgba(7, 11, 24, 0.96) 74%, #03060f 100%)":x==="decide"?"radial-gradient(82% 78% at 50% 48%, rgba(30, 16, 44, 0.72) 0%, rgba(6, 9, 20, 0.96) 74%, #03050c 100%)":x==="explore"?"radial-gradient(82% 78% at 50% 48%, rgba(22, 24, 58, 0.74) 0%, rgba(6, 10, 24, 0.96) 74%, #030610 100%)":"radial-gradient(82% 78% at 50% 48%, rgba(10, 30, 54, 0.72) 0%, rgba(4, 10, 24, 0.96) 74%, #020612 100%)",boxShadow:"inset 0 1px 0 rgba(255,255,255,0.18), 0 28px 60px -28px rgba(0,0,0,0.92)"},children:[e.jsxs("div",{className:"pointer-events-none absolute left-3 right-3 top-3 z-10 flex items-center justify-between gap-2",children:[e.jsxs("span",{className:ne("v4-chip !h-6 !px-2.5 !text-[0.7rem] backdrop-blur-md",Q.chipCls),children:[e.jsx("span",{className:"h-1.5 w-1.5 rounded-full",style:{backgroundColor:Q.dotColor},"aria-hidden":!0}),e.jsx("span",{className:"truncate",children:o(_.planes[se].visualTitle)})]}),e.jsxs("button",{type:"button",onClick:re,"data-v4-prism-fold-toggle":!0,className:"pointer-events-auto inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2.5 text-[0.69rem] font-medium text-[var(--v4-muted)] backdrop-blur-md transition hover:border-white/30 hover:text-white",children:[d?e.jsx(ya,{className:"h-2.5 w-2.5","aria-hidden":!0}):e.jsx(Ca,{className:"h-2.5 w-2.5","aria-hidden":!0}),e.jsx("span",{children:o(d?ue.foldBtn:ue.expandBtn)})]})]}),e.jsx(no,{expanded:d,activePlane:x,pulseKey:F,onSelectPlane:T,onHoverPlaneChange:N,className:"h-[clamp(260px,40vh,368px)] w-full"}),e.jsx("div",{className:"pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-center",children:e.jsx("span",{className:"rounded-full border border-white/10 bg-black/50 px-3 py-1 text-[0.7rem] text-[var(--v4-faint)] backdrop-blur-md",children:o(ue.stageHint)})})]}),e.jsx("div",{className:"mt-2.5 grid w-full grid-cols-2 gap-2 sm:grid-cols-4",role:"tablist","aria-label":"Playground 3D motion worlds",children:io.map(i=>{const u=He[i],G=u.icon,ee=x===i;return e.jsxs("button",{type:"button",role:"tab","aria-selected":ee,"data-v4-plane-tab":i,onMouseEnter:()=>N(i),onMouseLeave:()=>N(null),onClick:()=>T(i),className:ne("flex min-w-0 flex-col items-start overflow-hidden rounded-2xl border px-2.5 py-2 text-left transition",ee?u.activeCls:"border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"),children:[e.jsxs("span",{className:"flex w-full items-center justify-between gap-1 text-[0.76rem] font-semibold text-[var(--v4-ink)]",children:[e.jsxs("span",{className:"flex items-center gap-1.5 truncate",children:[e.jsx(G,{className:"h-3.5 w-3.5 shrink-0",style:{color:u.dotColor},"aria-hidden":!0}),e.jsx("span",{className:"truncate",children:o(ue[u.labelKey])})]}),e.jsx("span",{className:"font-mono text-[0.64rem] text-[var(--v4-faint)]",children:u.code})]}),e.jsx("span",{className:"mt-0.5 hidden w-full truncate text-[0.67rem] text-[var(--v4-faint)] sm:block",children:o(ue[u.subKey])})]},i)})})]}),e.jsxs("div",{className:"flex flex-col justify-between gap-2.5",children:[e.jsxs("form",{onSubmit:E,className:"flex gap-2",children:[e.jsx("label",{htmlFor:"v4-pg-input-page",className:"sr-only",children:o(ue.inputPlaceholder)}),e.jsx("input",{id:"v4-pg-input-page",type:"text",value:me,onChange:i=>D(i.target.value),placeholder:o(ue.inputPlaceholder),maxLength:140,autoComplete:"off","data-v4-playground-input":!0,className:"v4-input !min-h-[40px] flex-1 !py-1.5 !text-[0.88rem]"}),e.jsxs("button",{type:"submit","data-v4-playground-submit":!0,"aria-busy":w,className:ne("v4-btn v4-btn-primary !min-h-[40px] shrink-0 !px-4 !text-[0.84rem]",w&&"opacity-90"),children:[e.jsx(pt,{className:ne("h-3.5 w-3.5",w&&"animate-pulse"),"aria-hidden":!0}),e.jsx("span",{children:o(ue.unfoldBtn)})]})]}),e.jsxs("div",{className:"flex flex-col gap-1.5",children:[e.jsx("span",{className:"text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-[var(--v4-faint)]",children:o(ue.sparksLabel)}),e.jsx("div",{className:"grid grid-cols-1 gap-1.5 sm:grid-cols-2",children:At.map((i,u)=>{const G=o(i.prompt),ee=_.idea===G&&x===i.plane,Y=He[i.plane].dotColor;return e.jsxs("button",{type:"button","data-v4-playground-spark":u,onClick:()=>{D(""),W(G,i.plane)},className:ne("inline-flex min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-left text-[0.72rem] font-medium transition",ee?"border-white/40 bg-white/[0.11] text-[var(--v4-ink)]":"border-white/12 bg-white/[0.035] text-[var(--v4-muted)] hover:border-white/25 hover:text-[var(--v4-ink)]"),title:G,children:[e.jsx("span",{className:"h-1.5 w-1.5 shrink-0 rounded-full",style:{backgroundColor:Y},"aria-hidden":!0}),e.jsx("span",{className:"truncate",children:G})]},u)})})]}),e.jsxs("div",{role:"tabpanel","aria-live":"polite","data-v4-playground-blueprint":k.plane,className:ne("v4-glass-deep !rounded-[20px] p-3.5 transition-all duration-300 sm:p-4",w&&"ring-1 ring-emerald-400/35"),children:[e.jsxs("div",{className:"flex flex-wrap items-center justify-between gap-2",children:[e.jsxs("div",{className:"flex items-center gap-1.5",children:[e.jsxs("span",{className:ne("v4-chip !h-6 !px-2.5 !text-[0.7rem]",He[x].chipCls),children:[e.jsx(La,{className:"h-3.5 w-3.5","aria-hidden":!0}),"Scene ",k.code," · ",o(ue[He[x].labelKey])]}),w?e.jsxs("span",{"data-v4-playground-ai-loading":!0,className:"inline-flex h-5 items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2 text-[0.65rem] font-medium text-emerald-200 animate-pulse",children:[e.jsx(pt,{className:"h-2.5 w-2.5","aria-hidden":!0}),e.jsx("span",{children:"AI"})]}):A?e.jsxs("span",{"data-v4-playground-ai-badge":!0,className:"inline-flex h-5 items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/[0.08] px-2 text-[0.65rem] font-medium text-emerald-200/90",children:[e.jsx(pt,{className:"h-2.5 w-2.5","aria-hidden":!0}),e.jsx("span",{children:A})]}):null]}),e.jsx("span",{className:"max-w-[230px] truncate font-mono text-[0.71rem] text-[var(--v4-faint)]",children:_.idea})]}),e.jsx("h3",{className:"v4-h3 mt-2 text-[1.08rem] text-[var(--v4-ink)]",children:o(k.title)}),e.jsx("p",{className:"mt-1 text-[0.81rem] leading-snug text-[var(--v4-muted)]",children:o(k.angle)}),e.jsx("ul",{className:"mt-2.5 grid gap-2 sm:grid-cols-2",children:k.branches.map((i,u)=>e.jsx("li",{className:"rounded-xl border border-white/10 bg-white/[0.035] px-2.5 py-2 text-[0.76rem] leading-snug text-[var(--v4-ink)]",children:o(i)},u))}),e.jsxs("div",{className:"mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-2.5",children:[e.jsxs("span",{className:"min-w-0 truncate text-[0.78rem] text-[var(--v4-faint)]",children:["Matched Unfoldia world:"," ",e.jsx("strong",{className:"font-semibold text-[var(--v4-ink)]",children:k.productName})]}),e.jsxs(Ga,{href:k.productHref,kind:k.productKind,"data-v4-playground-launch":k.productSlug,className:"v4-btn v4-btn-primary !min-h-[36px] shrink-0 whitespace-nowrap !px-4 !text-[0.82rem]",children:[e.jsx("span",{children:o(k.productAction)}),e.jsx(vt,{className:"h-3.5 w-3.5","aria-hidden":!0})]})]})]})]})]})]})}function Co({fullPage:p=!1,initialIdea:o}){return p?e.jsx(lo,{initialIdea:o}):e.jsx(so,{initialIdea:o})}export{Co as S};
