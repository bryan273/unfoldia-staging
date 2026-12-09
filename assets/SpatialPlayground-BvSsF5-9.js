import{j as a}from"./radix-CPViqrij.js";import{r as _,L as ha}from"./react-BhQ8IATC.js";import{u as xa,A as aa,V as ga,B as wa,a as he,S as Ct,L as ba}from"./index-CRSyAFgq.js";import{f as X}from"./copy-CdofTjUc.js";import{P as St,b as At,f as ya}from"./playgroundEngine-CzKlnPOW.js";import{W as Ma,S as Pa,A as Ca,a as Sa,P as Aa,G as de,b as le,c as ie,D as oa,V as pe,d as me,B as je,F as Oe,M as Be,C as g,e as x,f as it,g as ra,E as ia,h as na,T as sa,i as He,j as ka}from"./three.module-Dm0boONx.js";import{S as Ta}from"./parts-IVxZ6kJj.js";import{a as ja,v as Ba}from"./hooks-C5-uWg64.js";import{W as Na}from"./wand-sparkles-uZ2-wUAT.js";import{P as za}from"./pause-DawyffFK.js";import{P as Va}from"./play-DOgZu4QT.js";const Ae=["learn","decide","explore","generate"],ct=`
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
`,La=`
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
`,Ra=`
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
`,ca=`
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
`,Fa=`
  attribute float aLayer;

  uniform float uTime;
  uniform float uPulse;
  uniform vec2 uCursor;

  varying vec2 vUv;
  varying float vLayer;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vDepth;

  ${ca}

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
`,Ea=`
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
`,Ua=`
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

  ${ca}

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
`,_a=`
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
`,Ga=`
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
`,Wa=`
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
`,Ia=`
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
`,Da=`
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
`;function la(T,f,i,q){const Z=T*Math.PI*2,ce=.24+i*.04,W=1.48+i%2*.16,F=He.lerp(ce,W,f),S=3+i%3,te=Math.sin(Z*S+i*1.45)*.26*Math.pow(f,1.35),$=Math.sin(Z*(S+1)+f*3.8+i*2.1)*.34*f+Math.cos(f*Math.PI*1.5+i)*.24,z=F+te;q.set(Math.cos(Z)*z,Math.sin(Z)*z*.88,$);const h=new ia(.58*Math.sin(i*1.35+.4),.72*Math.cos(i*1.15),i*.62);return q.applyEuler(h),q}function Oa(T){const f=T?2400:5200,i=5,q=T?48:84,Z=T?20:40,ce=i*q*Z,W=f+ce,F=new Float32Array(W*3),S=new Float32Array(W),te=new Float32Array(W),$=new Float32Array(W),z=new Float32Array(W),h=new Float32Array(W*3),M=new g("#f0f9ff"),C=new g("#60c5ff"),I=new g("#6366f1"),ve=new g("#c084fc"),v=new g("#fb7185"),ae=new g("#fb923c"),w=new g;let d=0;const xe=5;for(let A=0;A<f;A++){const k=Math.pow(Math.random(),1.25),ee=A%xe,O=k*.62,J=ee/xe*Math.PI*2+Math.log(1+O*6.5)*2.4+(Math.random()-.5)*(.24+k*.32),V=(Math.random()-.5)*.14*(1-k*.45);F[d*3]=Math.cos(J)*O,F[d*3+1]=Math.sin(J)*O,F[d*3+2]=V,S[d]=0,te[d]=k,$[d]=1-k*.45,z[d]=1.15-k*.3+Math.random()*1.4,k<.32?w.copy(M).lerp(C,k/.32):k<.68?w.copy(C).lerp(I,(k-.32)/.36):w.copy(I).lerp(ve,(k-.68)/.32),h[d*3]=w.r,h[d*3+1]=w.g,h[d*3+2]=w.b,d++}const D=new me;for(let A=0;A<i;A++){const k=A/i*Math.PI*2+.18,ee=new ia(.34*Math.sin(k),.34*Math.cos(k),k);for(let O=0;O<Z;O++){const N=O/Math.max(1,Z-1),J=.5-.5*Math.cos(N*Math.PI),V=Math.abs(J-.5)*2;for(let ue=0;ue<q;ue++){const s=ue/Math.max(1,q-1),j=.22+s*1.38,G=Math.sin(Math.pow(s,.72)*Math.PI)*.62,E=(J-.5)*2*G,K=s*s*.36,oe=Math.sin(J*Math.PI*2+s*3.4)*.28*Math.sin(s*Math.PI)+Math.cos(s*Math.PI*1.5)*.14*(J-.5),re=(Math.random()-.5)*.016;D.set(j+re,E+K+re,oe+re),D.applyEuler(ee),F[d*3]=D.x,F[d*3+1]=D.y,F[d*3+2]=D.z,S[d]=1,te[d]=s+A*.2;const H=Math.pow(V,1.8)*.85+Math.pow(s,2.2)*.35;$[d]=Math.min(1,H),z[d]=.95+H*1.15+Math.random()*.4,s<.35?w.copy(C).lerp(I,s/.35):s<.74?w.copy(I).lerp(ve,(s-.35)/.39):w.copy(ve).lerp(A%2===0?v:ae,(s-.74)/.26),V>.78&&w.lerp(M,(V-.78)*2.2),h[d*3]=w.r,h[d*3+1]=w.g,h[d*3+2]=w.b,d++}}}return{positions:F,kinds:S,phases:te,ridges:$,sizes:z,colors:h}}function Ka({activePlane:T,onSelectPlane:f}){const i=Ae[(Ae.indexOf(T)+1)%Ae.length];return a.jsx("button",{type:"button",onClick:()=>f(i),className:"grid h-full w-full cursor-pointer place-items-center bg-transparent p-4","data-v4-prism-fallback":!0,"aria-label":"Cycle Playground visual scene",children:a.jsxs("svg",{viewBox:"0 0 360 280",className:"h-full max-h-[260px] w-full max-w-[320px]",children:[a.jsx("defs",{children:a.jsxs("radialGradient",{id:"v4-fb-glow",cx:"50%",cy:"50%",r:"50%",children:[a.jsx("stop",{offset:"0%",stopColor:T==="learn"?"#38e8ff":T==="decide"?"#f472b6":T==="explore"?"#a78bfa":"#38bdf8",stopOpacity:"0.45"}),a.jsx("stop",{offset:"100%",stopColor:"#040a14",stopOpacity:"0"})]})}),a.jsx("circle",{cx:"180",cy:"140",r:"120",fill:"url(#v4-fb-glow)"}),a.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",fill:"none",stroke:"#38e8ff",strokeOpacity:"0.55",strokeWidth:"1.2"}),a.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",transform:"rotate(58 180 140)",fill:"none",stroke:"#a78bfa",strokeOpacity:"0.5",strokeWidth:"1.2"}),a.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",transform:"rotate(-58 180 140)",fill:"none",stroke:"#f472b6",strokeOpacity:"0.5",strokeWidth:"1.2"})]})})}function Ha({expanded:T,activePlane:f,pulseKey:i,onSelectPlane:q,onHoverPlaneChange:Z,className:ce}){const W=_.useRef(null),F=_.useRef({onSelectPlane:q,onHoverPlaneChange:Z});F.current.onSelectPlane=q,F.current.onHoverPlaneChange=Z;const S=_.useRef({expanded:T,activePlane:f,pulse:0});S.current.expanded=T,S.current.activePlane=f;const[te,$]=_.useState(!1);return _.useEffect(()=>{i>0&&(S.current.pulse=1)},[i]),_.useEffect(()=>{var Qt;const z=W.current;if(!z)return;const h=((Qt=window.matchMedia)==null?void 0:Qt.call(window,"(prefers-reduced-motion: reduce)").matches)??!1,M=window.innerWidth<768;let C;try{C=new Ma({antialias:!0,alpha:!0,powerPreference:"high-performance"})}catch{$(!0);return}const I=Math.min(window.devicePixelRatio||1,2);C.setPixelRatio(I),C.setClearColor(0,0),C.outputColorSpace=Pa,C.toneMapping=Ca,C.toneMappingExposure=1.15,C.domElement.style.width="100%",C.domElement.style.height="100%",C.domElement.style.display="block",C.domElement.style.touchAction="none",C.domElement.style.cursor="grab",z.appendChild(C.domElement);const ve=[],v=e=>(ve.push(e),e),ae=new Sa,w=new Aa(38,1,.1,40);w.position.set(0,.08,5.7);const d=new de;ae.add(d);const xe=(e,t,n,o,u,r,m,y,l=0,c=!1)=>{const Y=new na(e,c),P=v(new sa(Y,n,t,6,c)),R=v(new le({uniforms:{uTime:{value:0},uBlend:{value:1},uColorA:{value:new g(o)},uColorB:{value:new g(u)},uOpacity:{value:r},uSpeed:{value:m},uWaveAmp:{value:l},uSeed:{value:y},uCursor:{value:new pe(0,0)}},vertexShader:La,fragmentShader:Ra,transparent:!0,depthWrite:!1,blending:ie}));return{mesh:new Be(P,R),mat:R}},D=(e,t,n,o,u,r,m,y,l,c=0,Y=.008,P=!0)=>{const R=new na(e,P),U=v(new sa(R,n,t,6,P)),Se=v(new le({uniforms:{uTime:{value:0},uBlend:{value:1},uColorTail:{value:new g(o)},uColorHead:{value:new g(u)},uBaseOpacity:{value:r},uTrailLen:{value:m},uSpeed:{value:y},uSeed:{value:l},uWaveAmp:{value:c},uTaperBoost:{value:Y},uCursor:{value:new pe(0,0)}},vertexShader:_a,fragmentShader:Ga,transparent:!0,depthWrite:!1,blending:ie}));return{mesh:new Be(U,Se),mat:Se}},A=new de;d.add(A);const k=5,ee=M?64:96,O=M?22:34,N=v(new le({uniforms:{uTime:{value:0},uPulse:{value:0},uBlend:{value:1},uCursor:{value:new pe(0,0)}},vertexShader:Fa,fragmentShader:Ea,transparent:!0,depthWrite:!1,side:oa,blending:ie})),J=[],V=new me;for(let e=0;e<k;e++){const t=[],n=[],o=[],u=[],r=[];for(let P=0;P<=O;P++){const R=P/O;for(let U=0;U<=ee;U++){const Se=U/ee;la(Se,R,e,V),t.push(V.x,V.y,V.z),n.push(Se,R),o.push(e),P===O&&U<ee&&r.push(V.clone())}}const m=ee+1;for(let P=0;P<O;P++)for(let R=0;R<ee;R++){const U=P*m+R,Se=U+1,ea=(P+1)*m+R,ta=ea+1;u.push(U,Se,ta,U,ta,ea)}const y=v(new je);y.setAttribute("position",new Oe(t,3)),y.setAttribute("uv",new Oe(n,2)),y.setAttribute("aLayer",new Oe(o,1)),y.setIndex(u),y.computeVertexNormals(),A.add(new Be(y,N));const l=e%2===0?"#5ef2ff":"#c084fc",c=e%2===0?"#f472b6":"#fb923c",Y=xe(r,.009,96,l,c,.36,.22+e*.04,e*.23,.04,!0);J.push(Y),A.add(Y.mesh)}const ue=M?64:112,s=M?16:25,j=k*ue*s,G=M?220:480,E=j+G,K=new Float32Array(E*3),oe=new Float32Array(E*2),re=new Float32Array(E),H=new Float32Array(E),Ne=new Float32Array(E),ge=new Float32Array(E*3),ke=[new g("#38e8ff"),new g("#6366f1"),new g("#a855f7"),new g("#f472b6"),new g("#fb923c"),new g("#e0f2fe")],B=new g;let b=0;for(let e=0;e<k;e++)for(let t=0;t<s;t++){const n=(t+.35)/s;for(let o=0;o<ue;o++){const u=o/ue;la(u,n,e,V),K[b*3]=V.x,K[b*3+1]=V.y,K[b*3+2]=V.z,oe[b*2]=u,oe[b*2+1]=n,re[b]=e;const r=n>.84;H[b]=r?2.1+o%3*.45:1.15+t%3*.32,Ne[b]=(o*.013+t*.07+e*.19)%1;const m=(u*4+e*.75)%4,y=Math.floor(m),l=(y+1)%4;B.copy(ke[y]).lerp(ke[l],m-y),n<.36?B.lerp(ke[4],(.36-n)*1.85):r&&B.lerp(ke[5],.45),ge[b*3]=B.r,ge[b*3+1]=B.g,ge[b*3+2]=B.b,b++}}for(let e=0;e<G;e++){const t=1.15+Math.random()*.85,n=Math.random()*Math.PI*2,o=Math.acos(2*Math.random()-1);K[b*3]=t*Math.sin(o)*Math.cos(n),K[b*3+1]=t*Math.cos(o)*.85,K[b*3+2]=t*Math.sin(o)*Math.sin(n),oe[b*2]=0,oe[b*2+1]=1,re[b]=-1,H[b]=1.4+Math.random()*2.1,Ne[b]=Math.random();const u=ke[e%ke.length];ge[b*3]=u.r,ge[b*3+1]=u.g,ge[b*3+2]=u.b,b++}const we=v(new je);we.setAttribute("position",new x(K,3)),we.setAttribute("aUv",new x(oe,2)),we.setAttribute("aLayer",new x(re,1)),we.setAttribute("aSize",new x(H,1)),we.setAttribute("aColor",new x(ge,3)),we.setAttribute("aSeed",new x(Ne,1));const ze=v(new le({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:I},uBlend:{value:1},uCursor:{value:new pe(0,0)}},vertexShader:Ua,fragmentShader:ct,transparent:!0,depthWrite:!1,blending:ie}));A.add(new it(we,ze));const Ve=new de;d.add(Ve);const Te=Oa(M),be=v(new je);be.setAttribute("position",new x(Te.positions,3)),be.setAttribute("aKind",new x(Te.kinds,1)),be.setAttribute("aPhase",new x(Te.phases,1)),be.setAttribute("aRidge",new x(Te.ridges,1)),be.setAttribute("aSize",new x(Te.sizes,1)),be.setAttribute("aColor",new x(Te.colors,3));const Le=v(new le({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:I},uBlend:{value:0},uCursor:{value:new pe(0,0)}},vertexShader:Wa,fragmentShader:ct,transparent:!0,depthWrite:!1,blending:ie})),Re=new de;Ve.add(Re),Re.add(new it(be,Le));const ua=v(new ra(2.1,2.1)),ut=v(new le({uniforms:{uTime:{value:0},uBlend:{value:0}},vertexShader:`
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
        `,transparent:!0,depthWrite:!1,blending:ie}));Re.add(new Be(ua,ut));const da=[{rx:1.88,ry:.96,rot:[.46,.24,.35],tail:"#ff5e3a",head:"#fde68a",speed:.22,seed:.12},{rx:1.82,ry:.88,rot:[-.52,-.35,-.42],tail:"#fb7185",head:"#ff9e64",speed:-.19,seed:.48},{rx:1.92,ry:1.04,rot:[.22,.65,1.18],tail:"#38bdf8",head:"#e0f2fe",speed:.17,seed:.76},{rx:1.72,ry:.84,rot:[-.34,.55,-1.08],tail:"#a78bfa",head:"#f9a8d4",speed:-.21,seed:.31}],kt=[];da.forEach(e=>{const t=new de;t.rotation.set(e.rot[0],e.rot[1],e.rot[2]),Ve.add(t);const n=[],o=104;for(let r=0;r<o;r++){const m=r/o*Math.PI*2;n.push(new me(Math.cos(m)*e.rx,Math.sin(m)*e.ry,Math.sin(m*2)*.24))}const u=D(n,.0085,112,e.tail,e.head,.04,.62,e.speed,e.seed,.014,.006,!0);t.add(u.mesh),kt.push({...u,pivot:t,speed:e.speed*.35})});const Fe=new de;d.add(Fe);const Ee=new de;Fe.add(Ee);const Ye=M?120:180,Ue=10,Tt=[],jt=[],Bt=[],Xe=new me,_e=new me,Ge=new me,qe=new me,Nt=new me;for(let e=0;e<=Ye;e++){const t=e/Ye*Math.PI*2;Xe.set(Math.sin(t)+2*Math.sin(2*t),Math.cos(t)-2*Math.cos(2*t),-Math.sin(3*t)*1.15).multiplyScalar(.54),_e.set(Math.cos(t)+4*Math.cos(2*t),-Math.sin(t)+4*Math.sin(2*t),-3*Math.cos(3*t)*1.15).normalize(),Nt.set(Math.abs(_e.y)<.9?0:1,Math.abs(_e.y)<.9?1:0,0),Ge.crossVectors(Nt,_e).normalize(),qe.crossVectors(_e,Ge);const n=t*1.5,o=Math.cos(n),u=Math.sin(n),r=Ge.x*o+qe.x*u,m=Ge.y*o+qe.y*u,y=Ge.z*o+qe.z*u;for(let l=0;l<=Ue;l++){const c=l/Ue*2-1;Tt.push(Xe.x+r*c*.36,Xe.y+m*c*.36,Xe.z+y*c*.36),jt.push(e/Ye,l/Ue)}}const zt=Ue+1;for(let e=0;e<Ye;e++)for(let t=0;t<Ue;t++){const n=e*zt+t,o=n+1,u=(e+1)*zt+t,r=u+1;Bt.push(n,o,r,n,r,u)}const Ze=v(new je);Ze.setAttribute("position",new Oe(Tt,3)),Ze.setAttribute("uv",new Oe(jt,2)),Ze.setIndex(Bt);const dt=v(new le({uniforms:{uTime:{value:0},uBlend:{value:0}},vertexShader:`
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
        `,transparent:!0,depthWrite:!1,side:oa,blending:ie}));Ee.add(new Be(Ze,dt));const pt=M?8200:18500,mt=M?1200:2600,Vt=M?1100:2400,ye=pt+mt+Vt,$e=new Float32Array(ye*3),Je=new Float32Array(ye),Qe=new Float32Array(ye),et=new Float32Array(ye),tt=new Float32Array(ye),at=new Float32Array(ye),ne=new Float32Array(ye*3),Lt=new g("#7dd3fc"),Rt=new g("#38bdf8"),pa=new g("#818cf8"),vt=new g("#f8fafc"),Ft=new g("#fbcfe8");let p=0;for(let e=0;e<pt;e++){const t=e/pt*Math.PI*2+(Math.random()-.5)*.01,n=Math.random(),o=Math.cos(n*Math.PI),u=(Math.random()-.5)*2*Math.pow(Math.random(),.7);Je[p]=t,Qe[p]=o,et[p]=u,tt[p]=0,at[p]=.85+Math.pow(Math.random(),1.8)*1.45;const r=Math.abs(o),m=.5+.5*Math.sin(t*2+o*1.2);m<.45?B.copy(pa).lerp(Rt,m/.45):B.copy(Rt).lerp(Lt,(m-.45)/.55),r>.72&&B.lerp(vt,(r-.72)*2.4),ne[p*3]=B.r,ne[p*3+1]=B.g,ne[p*3+2]=B.b,p++}for(let e=0;e<mt;e++){const t=e/mt*Math.PI*2,n=(Math.random()-.5)*2;Je[p]=t,Qe[p]=n,et[p]=(Math.random()-.5)*1.4,tt[p]=1,at[p]=.9+Math.random()*1.2,B.copy(Ft).lerp(vt,.5+.5*Math.cos(t*3)),ne[p*3]=B.r,ne[p*3+1]=B.g,ne[p*3+2]=B.b,p++}for(let e=0;e<Vt;e++){const t=1.05+Math.pow(Math.random(),.75)*1.05,n=Math.random()*Math.PI*2,o=Math.acos(2*Math.random()-1);$e[p*3]=t*Math.sin(o)*Math.cos(n),$e[p*3+1]=t*Math.cos(o)*.78,$e[p*3+2]=t*Math.sin(o)*Math.sin(n),Je[p]=Math.random(),Qe[p]=Math.random(),et[p]=Math.random(),tt[p]=2,at[p]=.8+Math.pow(Math.random(),1.6)*1.6,B.copy(e%3===0?Ft:e%3===1?Lt:vt),ne[p*3]=B.r,ne[p*3+1]=B.g,ne[p*3+2]=B.b,p++}const fe=v(new je);fe.setAttribute("position",new x($e,3)),fe.setAttribute("aU",new x(Je,1)),fe.setAttribute("aV",new x(Qe,1)),fe.setAttribute("aSpread",new x(et,1)),fe.setAttribute("aKind",new x(tt,1)),fe.setAttribute("aSize",new x(at,1)),fe.setAttribute("aColor",new x(ne,3));const We=v(new le({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:I},uBlend:{value:0},uCursor:{value:new pe(0,0)}},vertexShader:Ia,fragmentShader:ct,transparent:!0,depthWrite:!1,blending:ie}));Ee.add(new it(fe,We));const Et=v(new ra(4.2,4.2));Et.rotateX(-Math.PI*.5);const Ut=v(new le({uniforms:{uBlend:{value:0}},vertexShader:`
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
        `,transparent:!0,depthWrite:!1,blending:ie})),_t=new Be(Et,Ut);_t.position.y=-1.52,Fe.add(_t);const Me=new de;d.add(Me);const ma=[{id:0,r:.54,latBands:M?20:32,lonPerBand:M?54:88,colA:"#67f8ff",colB:"#e0fdff"},{id:1,r:1.1,latBands:M?28:46,lonPerBand:M?76:128,colA:"#0ea5e9",colB:"#38e8ff"},{id:2,r:1.66,latBands:M?32:52,lonPerBand:M?88:148,colA:"#1d4ed8",colB:"#0ea5e9"}],ft=[];ma.forEach(e=>{const t=new g(e.colA),n=new g(e.colB);for(let o=1;o<e.latBands;o++){const r=o/e.latBands*Math.PI,m=Math.sin(r),y=Math.max(14,Math.round(e.lonPerBand*Math.max(.24,m)));for(let l=0;l<y;l++){const c=l/y*Math.PI*2,Y=e.r*m*Math.cos(c),P=e.r*Math.cos(r),R=e.r*m*Math.sin(c),U=t.clone().lerp(n,.5+.5*Math.cos(r*2+c));ft.push({x:Y,y:P,z:R,shell:e.id,lat:r,lon:c,sz:e.id===0?1.85:e.id===1?1.55:1.35,col:U})}}});const Pe=ft.length,ot=new Float32Array(Pe*3),Gt=new Float32Array(Pe),Wt=new Float32Array(Pe),It=new Float32Array(Pe),Dt=new Float32Array(Pe),rt=new Float32Array(Pe*3);for(let e=0;e<Pe;e++){const t=ft[e];ot[e*3]=t.x,ot[e*3+1]=t.y,ot[e*3+2]=t.z,Gt[e]=t.shell,Wt[e]=t.lat,It[e]=t.lon,Dt[e]=t.sz,rt[e*3]=t.col.r,rt[e*3+1]=t.col.g,rt[e*3+2]=t.col.b}const Ce=v(new je);Ce.setAttribute("position",new x(ot,3)),Ce.setAttribute("aShell",new x(Gt,1)),Ce.setAttribute("aLat",new x(Wt,1)),Ce.setAttribute("aLon",new x(It,1)),Ce.setAttribute("aSize",new x(Dt,1)),Ce.setAttribute("aColor",new x(rt,3));const Ie=v(new le({uniforms:{uTime:{value:0},uPulse:{value:0},uPixelRatio:{value:I},uBlend:{value:0},uCursor:{value:new pe(0,0)}},vertexShader:Da,fragmentShader:ct,transparent:!0,depthWrite:!1,blending:ie}));Me.add(new it(Ce,Ie));const Ot=[];for(let e=0;e<12;e++){const t=new de;t.rotation.set(e*.56,e*.84,(e%3-1)*.52),Me.add(t);const n=e<3,o=e>=3&&e<8,u=n?.565:o?1.125:1.685,r=n?.018:o?.015:.013,m=[],y=128,l=3+e%3;for(let Y=0;Y<y;Y++){const P=Y/y*Math.PI*2,R=.22+.56*Math.sin(P*l+e*1.15),U=Math.PI*.5+R;m.push(new me(u*Math.sin(U)*Math.cos(P),u*Math.cos(U),u*Math.sin(U)*Math.sin(P)))}const c=D(m,r,136,n?"#06b6d4":"#0284c7",n?"#a5f3fc":"#5ef2ff",.02,n?.68:.58,(e%2===0?1:-1)*(.24+e%4*.05),e*.29%1,.012,n?.012:.01,!0);t.add(c.mesh),Ot.push({...c,pivot:t,speed:(e%2===0?1:-1)*(.12+e%3*.05)})}const Kt=()=>{const e=z.clientWidth||440,t=z.clientHeight||360;w.aspect=e/t,w.updateProjectionMatrix(),C.setSize(e,t,!1)};Kt();const Ht=new ResizeObserver(Kt);Ht.observe(z);let Yt=!0;const Xt=new IntersectionObserver(e=>{e[0]&&(Yt=e[0].isIntersecting)},{threshold:.02});Xt.observe(z);let De=!1,ht=0,xt=0,gt=0,wt=.14,bt=-.18,yt=.14,Mt=-.18;const nt=new pe(0,0),Q=new pe(0,0),L=C.domElement,qt=e=>{De=!0,ht=e.clientX,xt=e.clientY,gt=0,L.style.cursor="grabbing";try{L.setPointerCapture(e.pointerId)}catch{}},Zt=e=>{const t=L.getBoundingClientRect();if(t.width&&t.height&&(nt.x=He.clamp((e.clientX-t.left)/t.width*2-1,-1,1),nt.y=He.clamp(-((e.clientY-t.top)/t.height*2-1),-1,1)),De){const n=e.clientX-ht,o=e.clientY-xt;gt+=Math.hypot(n,o),ht=e.clientX,xt=e.clientY,bt=He.clamp(bt+n*.008,-1.1,1.1),wt=He.clamp(wt+o*.007,-.78,.78)}},st=e=>{if(De){De=!1,L.style.cursor="grab";try{L.releasePointerCapture(e.pointerId)}catch{}if(gt<7){const t=Ae.indexOf(S.current.activePlane),n=Ae[(t+1)%Ae.length];F.current.onSelectPlane(n)}}},$t=()=>{De||(nt.set(0,0),L.style.cursor="grab")};L.addEventListener("pointerdown",qt),L.addEventListener("pointermove",Zt),L.addEventListener("pointerup",st),L.addEventListener("pointercancel",st),L.addEventListener("pointerleave",$t);const se={learn:S.current.activePlane==="learn"?1:0,decide:S.current.activePlane==="decide"?1:0,explore:S.current.activePlane==="explore"?1:0,generate:S.current.activePlane==="generate"?1:0},va={learn:A,decide:Ve,explore:Fe,generate:Me};let Pt=0,lt=performance.now();const fa=lt,Jt=e=>{if(Pt=requestAnimationFrame(Jt),!Yt){lt=e;return}const t=Math.min((e-lt)*.001,.05);lt=e;const n=(e-fa)*.001,o=S.current,u=h?.08:o.expanded?1:.32,r=n*u;o.pulse=Math.max(0,o.pulse*Math.pow(.08,t));const m=1-Math.exp(-7.2*t);Q.lerp(nt,m),yt+=(wt-Q.y*.2-yt)*m,Mt+=(bt+Q.x*.26-Mt)*m,w.position.x=Math.sin(r*.24)*.26+Q.x*.16,w.position.y=.08+Math.cos(r*.2)*.15+Q.y*.12,w.lookAt(0,0,0),d.rotation.x=yt,d.rotation.y=Mt;const y=1-Math.exp(-10.5*t);if(Ae.forEach(l=>{const c=o.activePlane===l;se[l]=c?se[l]+(1-se[l])*y:0,c&&1-se[l]<.002&&(se[l]=1);const Y=se[l],P=va[l];if(P.visible=c,c){const R=(.9+.1*Y)*(1+o.pulse*.04);P.scale.setScalar(R)}}),A.visible){const l=se.learn;A.rotation.y=r*.16,A.rotation.z=Math.sin(r*.25)*.08,N.uniforms.uTime.value=r,N.uniforms.uPulse.value=o.pulse,N.uniforms.uBlend.value=l,N.uniforms.uCursor.value.copy(Q),ze.uniforms.uTime.value=r,ze.uniforms.uPulse.value=o.pulse,ze.uniforms.uBlend.value=l,ze.uniforms.uCursor.value.copy(Q),J.forEach(c=>{c.mat.uniforms.uTime.value=r,c.mat.uniforms.uBlend.value=l,c.mat.uniforms.uCursor.value.copy(Q)})}if(Ve.visible){const l=se.decide;Re.rotation.y=Math.sin(r*.22)*.28,Re.rotation.x=Math.cos(r*.18)*.16,Le.uniforms.uTime.value=r,Le.uniforms.uPulse.value=o.pulse,Le.uniforms.uBlend.value=l,Le.uniforms.uCursor.value.copy(Q),ut.uniforms.uTime.value=r,ut.uniforms.uBlend.value=l,kt.forEach(c=>{c.pivot.rotation.z+=c.speed*t*u,c.mat.uniforms.uTime.value=r,c.mat.uniforms.uBlend.value=l,c.mat.uniforms.uCursor.value.copy(Q)})}if(Fe.visible){const l=se.explore;Ee.rotation.y=r*.16,Ee.rotation.x=.26+Math.sin(r*.22)*.12,dt.uniforms.uTime.value=r,dt.uniforms.uBlend.value=l,We.uniforms.uTime.value=r,We.uniforms.uPulse.value=o.pulse,We.uniforms.uBlend.value=l,We.uniforms.uCursor.value.copy(Q),Ut.uniforms.uBlend.value=l}if(Me.visible){const l=se.generate;Me.rotation.x=.22+Math.sin(r*.22)*.1,Me.rotation.z=Math.cos(r*.18)*.08,Ie.uniforms.uTime.value=r,Ie.uniforms.uPulse.value=o.pulse,Ie.uniforms.uBlend.value=l,Ie.uniforms.uCursor.value.copy(Q),Ot.forEach(c=>{c.pivot.rotation.y+=c.speed*t*u,c.mat.uniforms.uTime.value=r,c.mat.uniforms.uBlend.value=l,c.mat.uniforms.uCursor.value.copy(Q)})}C.render(ae,w)};return Pt=requestAnimationFrame(Jt),()=>{cancelAnimationFrame(Pt),Ht.disconnect(),Xt.disconnect(),L.removeEventListener("pointerdown",qt),L.removeEventListener("pointermove",Zt),L.removeEventListener("pointerup",st),L.removeEventListener("pointercancel",st),L.removeEventListener("pointerleave",$t),ve.forEach(e=>e.dispose()),C.dispose(),L.parentNode===z&&z.removeChild(L)}},[]),te?a.jsx("div",{className:ce,children:a.jsx(Ka,{activePlane:f,onSelectPlane:q})}):a.jsx("div",{ref:W,className:ce,"data-v4-playground-webgl":!0,"data-active-motion-world":f})}const Ya=["learn","decide","explore","generate"],Ke={learn:{code:"01",icon:wa,chipCls:"v4-chip-mint",activeCls:"border-emerald-400/55 bg-emerald-400/[0.10] shadow-[0_0_26px_-10px_rgba(71,224,176,0.52)]",dotColor:"#47e0b0",labelKey:"dimLearn",subKey:"dimLearnSub"},decide:{code:"02",icon:ka,chipCls:"v4-chip-rose",activeCls:"border-pink-400/55 bg-pink-400/[0.10] shadow-[0_0_26px_-10px_rgba(244,114,182,0.52)]",dotColor:"#f472b6",labelKey:"dimDecide",subKey:"dimDecideSub"},explore:{code:"03",icon:ga,chipCls:"v4-chip-violet",activeCls:"border-violet-400/55 bg-violet-400/[0.12] shadow-[0_0_26px_-10px_rgba(139,92,246,0.55)]",dotColor:"#a78bfa",labelKey:"dimExplore",subKey:"dimExploreSub"},generate:{code:"04",icon:Na,chipCls:"v4-chip-blue",activeCls:"border-sky-400/55 bg-sky-400/[0.11] shadow-[0_0_26px_-10px_rgba(56,189,248,0.55)]",dotColor:"#38bdf8",labelKey:"dimGenerate",subKey:"dimGenerateSub"}};function no({fullPage:T=!1,initialIdea:f}){const{t:i,lang:q}=xa(),Z=ja(),ce=(f==null?void 0:f.trim())||i(St[0].prompt),[W,F]=_.useState((f==null?void 0:f.trim())??""),[S,te]=_.useState(!0),[$,z]=_.useState(()=>At(ce)),[h,M]=_.useState(()=>f!=null&&f.trim()?At(ce).recommendedPlane:"learn"),[C,I]=_.useState(null),[ve,v]=_.useState(1),[ae,w]=_.useState(!1),[d,xe]=_.useState(null),D=_.useRef({id:0,controller:null});_.useEffect(()=>()=>{var s;(s=D.current.controller)==null||s.abort()},[]);const A=(s,j)=>{var re;const G=s.trim();if(!G)return;const E=At(G);z(E),te(!0),M(j??E.recommendedPlane),v(H=>H+1),xe(null),(re=D.current.controller)==null||re.abort();const K=new AbortController,oe=D.current.id+1;D.current={id:oe,controller:K},w(!0),ya(G,q,K.signal,6e3).then(H=>{D.current.id===oe&&(w(!1),H&&(z(H.blueprint),j||M(H.blueprint.recommendedPlane),xe(H.provider==="gemini"||H.model.toLowerCase().includes("gemini")?"AI · Gemini":"AI · Live"),v(Ne=>Ne+1)))})},k=s=>{s.preventDefault(),A(W||i(St[0].prompt))},ee=s=>{M(s),te(!0),v(j=>j+1)},O=()=>{te(s=>!s),v(s=>s+1)},N=$.planes[h],J=C??h,V=Ke[J],ue=T?"h1":"h2";return a.jsxs("div",{className:"v4-glass-prism v4-irid-edge relative overflow-hidden p-4 sm:p-5 lg:px-7 lg:py-4","data-v4-playground":!0,"data-playground-state":S?"unfolded":"folded",children:[a.jsx("div",{className:"pointer-events-none absolute inset-0 -z-10 transition-opacity duration-500",style:{background:h==="learn"?"radial-gradient(50% 62% at 24% 52%, rgba(71,224,176,0.18), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(56,189,248,0.15), transparent 70%)":h==="decide"?"radial-gradient(50% 62% at 24% 52%, rgba(244,114,182,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(168,85,247,0.16), transparent 70%)":h==="explore"?"radial-gradient(50% 62% at 24% 52%, rgba(139,92,246,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(71,224,176,0.15), transparent 70%)":"radial-gradient(50% 62% at 24% 52%, rgba(56,189,248,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(244,114,182,0.15), transparent 70%)"},"aria-hidden":!0}),a.jsxs("div",{className:"flex flex-wrap items-end justify-between gap-2.5 border-b border-white/10 pb-2.5",children:[a.jsxs("div",{children:[a.jsx("p",{className:"v4-kicker",children:i(X.kicker)}),a.jsxs("div",{className:"mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1",children:[a.jsx(ue,{id:T?"v4-pg-h1":"v4-play-h",className:"v4-display text-[clamp(1.55rem,2.4vw,2.15rem)] tracking-[-0.03em] text-[var(--v4-ink)]",children:i(X.heading)}),a.jsx("p",{className:"max-w-[68ch] text-[0.82rem] leading-snug text-[var(--v4-muted)]",children:i(X.sub)})]})]}),!T&&a.jsxs(ha,{to:Ba(Z,`/playground?idea=${encodeURIComponent($.idea)}`),className:"v4-link !min-h-[34px] shrink-0 text-[0.84rem]","data-v4-playground-fullscreen":!0,children:[a.jsx("span",{children:i(X.fullLink)}),a.jsx(aa,{className:"h-4 w-4","aria-hidden":!0})]})]}),a.jsxs("div",{className:"mt-3 grid items-center gap-4 lg:grid-cols-[0.95fr_1.05fr] lg:gap-6",children:[a.jsxs("div",{className:"relative flex flex-col items-center",children:[a.jsxs("div",{className:"relative w-full overflow-hidden rounded-[24px] border border-white/14",style:{background:h==="learn"?"radial-gradient(82% 78% at 50% 48%, rgba(28, 22, 54, 0.72) 0%, rgba(7, 11, 24, 0.96) 74%, #03060f 100%)":h==="decide"?"radial-gradient(82% 78% at 50% 48%, rgba(30, 16, 44, 0.72) 0%, rgba(6, 9, 20, 0.96) 74%, #03050c 100%)":h==="explore"?"radial-gradient(82% 78% at 50% 48%, rgba(22, 24, 58, 0.74) 0%, rgba(6, 10, 24, 0.96) 74%, #030610 100%)":"radial-gradient(82% 78% at 50% 48%, rgba(10, 30, 54, 0.72) 0%, rgba(4, 10, 24, 0.96) 74%, #020612 100%)",boxShadow:"inset 0 1px 0 rgba(255,255,255,0.18), 0 28px 60px -28px rgba(0,0,0,0.92)"},children:[a.jsxs("div",{className:"pointer-events-none absolute left-3 right-3 top-3 z-10 flex items-center justify-between gap-2",children:[a.jsxs("span",{className:he("v4-chip !h-6 !px-2.5 !text-[0.7rem] backdrop-blur-md",V.chipCls),children:[a.jsx("span",{className:"h-1.5 w-1.5 rounded-full",style:{backgroundColor:V.dotColor},"aria-hidden":!0}),a.jsx("span",{className:"truncate",children:i($.planes[J].visualTitle)})]}),a.jsxs("button",{type:"button",onClick:O,"data-v4-prism-fold-toggle":!0,className:"pointer-events-auto inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2.5 text-[0.69rem] font-medium text-[var(--v4-muted)] backdrop-blur-md transition hover:border-white/30 hover:text-white",children:[S?a.jsx(za,{className:"h-2.5 w-2.5","aria-hidden":!0}):a.jsx(Va,{className:"h-2.5 w-2.5","aria-hidden":!0}),a.jsx("span",{children:i(S?X.foldBtn:X.expandBtn)})]})]}),a.jsx(Ha,{expanded:S,activePlane:h,pulseKey:ve,onSelectPlane:ee,onHoverPlaneChange:I,className:he("w-full",T?"h-[clamp(260px,40vh,368px)]":"h-[clamp(240px,34vh,320px)]")}),a.jsx("div",{className:"pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-center",children:a.jsx("span",{className:"rounded-full border border-white/10 bg-black/50 px-3 py-1 text-[0.7rem] text-[var(--v4-faint)] backdrop-blur-md",children:i(X.stageHint)})})]}),a.jsx("div",{className:"mt-2.5 grid w-full grid-cols-2 gap-2 sm:grid-cols-4",role:"tablist","aria-label":"Playground 3D motion worlds",children:Ya.map(s=>{const j=Ke[s],G=j.icon,E=h===s;return a.jsxs("button",{type:"button",role:"tab","aria-selected":E,"data-v4-plane-tab":s,onMouseEnter:()=>I(s),onMouseLeave:()=>I(null),onClick:()=>ee(s),className:he("flex min-w-0 flex-col items-start overflow-hidden rounded-2xl border px-2.5 py-2 text-left transition",E?j.activeCls:"border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"),children:[a.jsxs("span",{className:"flex w-full items-center justify-between gap-1 text-[0.76rem] font-semibold text-[var(--v4-ink)]",children:[a.jsxs("span",{className:"flex items-center gap-1.5 truncate",children:[a.jsx(G,{className:"h-3.5 w-3.5 shrink-0",style:{color:j.dotColor},"aria-hidden":!0}),a.jsx("span",{className:"truncate",children:i(X[j.labelKey])})]}),a.jsx("span",{className:"font-mono text-[0.64rem] text-[var(--v4-faint)]",children:j.code})]}),a.jsx("span",{className:"mt-0.5 hidden w-full truncate text-[0.67rem] text-[var(--v4-faint)] sm:block",children:i(X[j.subKey])})]},s)})})]}),a.jsxs("div",{className:"flex flex-col justify-between gap-2.5",children:[a.jsxs("form",{onSubmit:k,className:"flex gap-2",children:[a.jsx("label",{htmlFor:T?"v4-pg-input-page":"v4-pg-input-home",className:"sr-only",children:i(X.inputPlaceholder)}),a.jsx("input",{id:T?"v4-pg-input-page":"v4-pg-input-home",type:"text",value:W,onChange:s=>F(s.target.value),placeholder:i(X.inputPlaceholder),maxLength:140,autoComplete:"off","data-v4-playground-input":!0,className:"v4-input !min-h-[40px] flex-1 !py-1.5 !text-[0.88rem]"}),a.jsxs("button",{type:"submit","data-v4-playground-submit":!0,"aria-busy":ae,className:he("v4-btn v4-btn-primary !min-h-[40px] shrink-0 !px-4 !text-[0.84rem]",ae&&"opacity-90"),children:[a.jsx(Ct,{className:he("h-3.5 w-3.5",ae&&"animate-pulse"),"aria-hidden":!0}),a.jsx("span",{children:i(X.unfoldBtn)})]})]}),a.jsxs("div",{className:"flex flex-col gap-1.5",children:[a.jsx("span",{className:"text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-[var(--v4-faint)]",children:i(X.sparksLabel)}),a.jsx("div",{className:"grid grid-cols-1 gap-1.5 sm:grid-cols-2",children:St.map((s,j)=>{const G=i(s.prompt),E=$.idea===G&&h===s.plane,K=Ke[s.plane].dotColor;return a.jsxs("button",{type:"button","data-v4-playground-spark":j,onClick:()=>{F(""),A(G,s.plane)},className:he("inline-flex min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-left text-[0.72rem] font-medium transition",E?"border-white/40 bg-white/[0.11] text-[var(--v4-ink)]":"border-white/12 bg-white/[0.035] text-[var(--v4-muted)] hover:border-white/25 hover:text-[var(--v4-ink)]"),title:G,children:[a.jsx("span",{className:"h-1.5 w-1.5 shrink-0 rounded-full",style:{backgroundColor:K},"aria-hidden":!0}),a.jsx("span",{className:"truncate",children:G})]},j)})})]}),a.jsxs("div",{role:"tabpanel","aria-live":"polite","data-v4-playground-blueprint":N.plane,className:he("v4-glass-deep !rounded-[20px] p-3.5 transition-all duration-300 sm:p-4",ae&&"ring-1 ring-emerald-400/35"),children:[a.jsxs("div",{className:"flex flex-wrap items-center justify-between gap-2",children:[a.jsxs("div",{className:"flex items-center gap-1.5",children:[a.jsxs("span",{className:he("v4-chip !h-6 !px-2.5 !text-[0.7rem]",Ke[h].chipCls),children:[a.jsx(ba,{className:"h-3.5 w-3.5","aria-hidden":!0}),"Scene ",N.code," · ",i(X[Ke[h].labelKey])]}),ae?a.jsxs("span",{"data-v4-playground-ai-loading":!0,className:"inline-flex h-5 items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2 text-[0.65rem] font-medium text-emerald-200 animate-pulse",children:[a.jsx(Ct,{className:"h-2.5 w-2.5","aria-hidden":!0}),a.jsx("span",{children:"AI"})]}):d?a.jsxs("span",{"data-v4-playground-ai-badge":!0,className:"inline-flex h-5 items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/[0.08] px-2 text-[0.65rem] font-medium text-emerald-200/90",children:[a.jsx(Ct,{className:"h-2.5 w-2.5","aria-hidden":!0}),a.jsx("span",{children:d})]}):null]}),a.jsx("span",{className:"max-w-[230px] truncate font-mono text-[0.71rem] text-[var(--v4-faint)]",children:$.idea})]}),a.jsx("h3",{className:"v4-h3 mt-2 text-[1.08rem] text-[var(--v4-ink)]",children:i(N.title)}),a.jsx("p",{className:"mt-1 text-[0.81rem] leading-snug text-[var(--v4-muted)]",children:i(N.angle)}),a.jsx("ul",{className:"mt-2.5 grid gap-2 sm:grid-cols-2",children:N.branches.map((s,j)=>a.jsx("li",{className:"rounded-xl border border-white/10 bg-white/[0.035] px-2.5 py-2 text-[0.76rem] leading-snug text-[var(--v4-ink)]",children:i(s)},j))}),a.jsxs("div",{className:"mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-2.5",children:[a.jsxs("span",{className:"min-w-0 truncate text-[0.78rem] text-[var(--v4-faint)]",children:["Matched Unfoldia world:"," ",a.jsx("strong",{className:"font-semibold text-[var(--v4-ink)]",children:N.productName})]}),a.jsxs(Ta,{href:N.productHref,kind:N.productKind,"data-v4-playground-launch":N.productSlug,className:"v4-btn v4-btn-primary !min-h-[36px] shrink-0 whitespace-nowrap !px-4 !text-[0.82rem]",children:[a.jsx("span",{children:i(N.productAction)}),a.jsx(aa,{className:"h-3.5 w-3.5","aria-hidden":!0})]})]})]})]})]})]})}export{no as S};
