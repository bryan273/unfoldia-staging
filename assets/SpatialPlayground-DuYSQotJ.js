import{j as t}from"./radix-CPViqrij.js";import{r as R,L as sn}from"./react-BhQ8IATC.js";import{u as ln,A as Tt,V as cn,B as dn,a as le,S as un,L as pn}from"./index-Xpuz2xVv.js";import{u as mn,m as z,v as hn}from"./hooks-JVtza-s1.js";import{W as vn,S as fn,A as gn,a as Et,P as xn,b as wn,D as bn,c as At,G as D,d as X,e as Vt,M as g,O as Lt,f as Ne,C as s,I as Rt,T as yn,g as Mn,V as q,h as ne,i as ue,j as kn,k as Cn,l as Ye,m as Ue,n as O,o as Ke,p as ce,B as Gt,q as _t,r as Pn,L as Sn,s as Nn,t as je,u as jn,v as ae}from"./three.module-CAnKNkRv.js";import{S as Bn}from"./parts-BntEs8Zf.js";import{W as zn}from"./wand-sparkles-BzH8BjM9.js";import{G as Tn}from"./git-branch-CZGmy9BM.js";import{P as An}from"./pause-rVMNnC7-.js";import{P as Ln}from"./play-Dmv3bcPH.js";const Be=[{plane:"learn",prompt:{en:"How AI attention mechanisms actually work",vi:"Cơ chế attention trong AI thực sự hoạt động ra sao",id:"Bagaimana mekanisme attention AI bekerja",zh:"AI 注意力机制的真实运作原理"}},{plane:"decide",prompt:{en:"Moving abroad for a career pivot next year",vi:"Ra nước ngoài chuyển hướng sự nghiệp năm tới",id:"Pindah ke luar negeri untuk pivot karier",zh:"明年赴海外开启职业转型的抉择"}},{plane:"explore",prompt:{en:"A mythic world where Spirit-Ink heals guardian beasts",vi:"Thế giới thần thoại nơi Linh Mặc chữa lành linh thú",id:"Dunia mitologi tempat Tinta Roh memulihkan roh penjaga",zh:"以灵墨解封山海神兽的神话世界"}},{plane:"generate",prompt:{en:"Teaching a curious AI companion through play",vi:"Dạy một người bạn AI tò mò thông qua trò chơi",id:"Mengajari teman AI penuh rasa ingin tahu lewat bermain",zh:"在互动游戏中教会好奇 AI 学伴新知识"}}];function Rn(u){return u.replace(/[\u2013\u2014]/g,", ").replace(/\s+/g," ").trim().slice(0,140)}function Gn(u){return/mystery|night|rule|store|detective|horror|shift|clue|anomaly|rain/.test(u)?{slug:"penguin-mart",name:"Penguin Mart",href:"/penguin-mart/",kind:"subapp"}:{slug:"shanhai",name:"Blame Not the Beast · 山海莫怪",href:"/shanhaimoguai",kind:"route"}}function En(u){return/scan|ocr|word|table|document|archive|repro|arxiv/.test(u)?{slug:"scan-to-word",name:"Scan to Word",href:"/studio/scan-to-word",kind:"route",action:{en:"Launch Scan to Word",vi:"Mở Scan to Word",id:"Buka Scan to Word",zh:"启动 Scan to Word"}}:{slug:"sprout",name:"Sprout 芽伴",href:"/sprout/",kind:"subapp",action:{en:"Try Sprout 芽伴",vi:"Thử Sprout 芽伴",id:"Coba Sprout 芽伴",zh:"体验 Sprout 芽伴"}}}function Vn(u){const n=u.toLowerCase();return/should|choose|career|move|abroad|quit|switch|fork|trade|life|decision|pivot/.test(n)?"decide":/world|game|myth|story|fox|spirit|mystery|night|adventure|ink|beast|island|sanctuary/.test(n)?"explore":/teach|kid|child|sprout|companion|generative|particle|play|scan|tool|create/.test(n)?"generate":"learn"}function $e(u){const n=Rn(u)||Be[0].prompt.en,l=n.toLowerCase(),N=Vn(n),y=Gn(l),p=En(l),M=N==="decide"?{en:`"${n}" is a high-stakes fork. Inspect the facts, rehearse diverging futures, or inhabit its world.`,vi:`"${n}" là ngã rẽ quan trọng. Hãy kiểm chứng dữ kiện, diễn tập hai nhánh hoặc bước vào thế giới của nó.`}:N==="explore"?{en:`"${n}" carries living spatial rules. Unfold its lore, branching choices, and playable 3D environment.`,vi:`"${n}" mang quy tắc không gian sống động. Mở ra kiến thức nền, nhánh lựa chọn và thế giới 3D.`}:N==="generate"?{en:`"${n}" thrives on active co-creation. Turn passive prompts into teachable memory and living patterns.`,vi:`"${n}" phát triển nhờ đồng sáng tạo chủ động. Biến câu lệnh thành trí nhớ có thể dạy và mô hình sống.`}:{en:`"${n}" holds hidden structure. Focus it into source-checked chapters, decision forks, or a 3D realm.`,vi:`"${n}" ẩn chứa cấu trúc rõ ràng. Mở ra thành chương đối chiếu nguồn, nhánh quyết định hoặc thế giới 3D.`};return{idea:n,recommendedPlane:N,summary:M,planes:{learn:{plane:"learn",code:"01",visualTitle:{en:"Optical Glass Astrolabe · 3D Refractive Motion",vi:"Thấu kính Quang học 3D · Khúc xạ Đa tầng",id:"Astrolab Kaca Optik · Gerak Refraksi 3D",zh:"光学折射星盘 · 三维玻璃动态雕塑"},title:{en:"Distill into narrated chapters & page-linked notes",vi:"Chắt lọc thành chương có lời dẫn & ghi chú chuẩn trang nguồn"},angle:{en:`Focus "${n}" through verified source lenses where every claim links directly to its exact document excerpt.`,vi:`Chuyển "${n}" thành hành trình trực quan nơi mỗi luận điểm đều dẫn thẳng về trang nguồn.`},branches:[{en:"First principles: isolate the 3 load-bearing mechanisms before surface details.",vi:"Nguyên lý gốc: tách biệt 3 cơ chế trụ cột trước khi đi vào chi tiết."},{en:"Source verification: anchor every claim to a verifiable primary page excerpt.",vi:"Đối chiếu nguồn: neo giữ từng luận điểm vào đúng đoạn trích tài liệu."}],productSlug:"gotit",productName:"Got !T",productHref:"/gotit",productKind:"route",productAction:{en:"Open in Got !T",vi:"Mở trong Got !T"}},decide:{plane:"decide",code:"02",visualTitle:{en:"Iridescent Liquid Bifurcation · Organic Morphing Form",vi:"Điêu khắc Lỏng Ngũ sắc · Biến hình Hữu cơ",id:"Bifurkasi Cair Iridescent · Patung Organik Morfing",zh:"虹彩液态分岔 · 有机连续形变雕塑"},title:{en:"Rehearse branching timelines before committing",vi:"Diễn tập các nhánh hệ quả trước khi quyết định"},angle:{en:`Simulate "${n}" as an evolving fork where multi-agent stories reveal hidden second-order trade-offs.`,vi:`Mô phỏng "${n}" như một ngã rẽ sống động để thấy rõ những đánh đổi bậc hai.`},branches:[{en:"Path A (Leap now): what compounds in 90 days, and what friction hits immediately?",vi:"Nhánh A (Bước ngay): điều gì tích lũy sau 90 ngày và chi phí tức thời là gì?"},{en:"Path B (Hold & build): what quiet leverage grows when you compound in place?",vi:"Nhánh B (Ở lại bồi đắp): lợi thế thầm lặng nào lớn lên khi bạn kiên trì?"}],productSlug:"whatif",productName:"What If?",productHref:"/whatif/",productKind:"subapp",productAction:{en:"Simulate in What If?",vi:"Mô phỏng trong What If?"}},explore:{plane:"explore",code:"03",visualTitle:{en:"Floating Sanctuary Archipelago · Miniature 3D World",vi:"Quần đảo Linh Cảnh Nổi · Thế giới 3D Thu nhỏ",id:"Kepulauan Suaka Apung · Dunia Miniatur 3D",zh:"浮空灵境群岛 · 交互式微缩 3D 世界"},title:{en:"Inhabit an interactive 3D world with tactile rules",vi:"Bước vào thế giới 3D tương tác với quy tắc chạm tay"},angle:{en:`Build "${n}" into an atmospheric 3D space where terrain, light, waterfalls, and companions respond to you.`,vi:`Biến "${n}" thành không gian 3D giàu bầu không khí, nơi ánh sáng và cảnh quan phản hồi hành động của bạn.`},branches:[{en:"Expressive mechanic: one tactile action that makes the theme physically felt.",vi:"Cơ chế cốt lõi: một thao tác giàu cảm xúc giúp cảm nhận trực tiếp chủ đề."},{en:"Environmental storytelling: let architecture, light, and motion speak before text.",vi:"Tự sự không gian: để kiến trúc, ánh sáng và chuyển động kể chuyện trước lời thoại."}],productSlug:y.slug,productName:y.name,productHref:y.href,productKind:y.kind,productAction:{en:`Explore ${y.name}`,vi:`Khám phá ${y.name}`}},generate:{plane:"generate",code:"04",visualTitle:{en:"Curl-Flow Particle Aurora · Generative Light Field",vi:"Trường Hạt Cực Quang · Nghệ thuật Sinh Thuật toán",id:"Aurora Partikel Curl-Flow · Seni Generatif",zh:"涡流极光粒子场 · 算法生成视觉艺术"},title:{en:"Co-create emergent mastery & living workflows",vi:"Đồng sáng tạo tri thức chủ động & quy trình thông minh"},angle:{en:`Transform "${n}" into an interactive generative loop where learners and researchers actively test understanding.`,vi:`Chuyển "${n}" thành vòng lặp tương tác nơi người học và nhà nghiên cứu chủ động kiểm chứng hiểu biết.`},branches:[{en:"Teach-back loop: lock knowledge in by explaining concepts and testing edge cases.",vi:"Vòng lặp dạy lại: củng cố hiểu biết bằng cách tự giải thích và thử thách tình huống biên."},{en:"Structured output: convert raw messy inputs into clean, reproducible artifacts.",vi:"Đầu ra chuẩn hóa: biến dữ liệu thô thành kết quả sạch và có thể tái lập."}],productSlug:p.slug,productName:p.name,productHref:p.href,productKind:p.kind,productAction:p.action}}}}const Y=["learn","decide","explore","generate"],_n=`
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScale;
  uniform float uBlend;
  uniform vec2 uCursor;
  uniform float uMode; // 0 = orbital dust, 1 = bifurcation stream, 2 = fireflies/mist, 3 = generative curl-flow

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float t = uTime;
    float alpha = 0.85;

    if (uMode < 0.5) {
      // Mode 0: Optical Astrolabe focal dust orbiting & breathing along optical axis
      float ang = t * (0.28 + 0.18 * fract(aPhase * 3.17)) + aPhase * 6.2831;
      float c = cos(ang);
      float s = sin(ang);
      p.xz = mat2(c, -s, s, c) * p.xz;
      p.y += sin(t * 1.4 + aPhase * 12.0) * 0.08;
      p.xy += uCursor * 0.14 * (0.5 + fract(aPhase * 7.1));
      alpha = (0.45 + 0.45 * sin(t * 2.4 + aPhase * 19.0)) * uBlend;
    } else if (uMode < 1.5) {
      // Mode 1: Bifurcating twin helical streams emerging from stem and splitting into 2 future attractors
      float u = fract(aPhase + t * (0.16 + 0.07 * fract(aPhase * 11.3)));
      float branch = aSize > 0.5 ? 1.0 : -1.0;
      float x = mix(-2.15, 2.15, u);
      float split = smoothstep(0.18, 0.78, u);
      float helix = sin(u * 10.5 - t * 2.6 + aPhase * 6.28) * (0.11 + 0.24 * split);
      float y = branch * split * (0.74 + 0.16 * sin(t * 1.1 + u * 4.0)) + helix + uCursor.y * 0.22 * split;
      float z = cos(u * 9.5 - t * 2.2 + branch * 1.4) * (0.14 + 0.34 * split) + uCursor.x * 0.22 * split;
      p = vec3(x, y, z);
      alpha = sin(u * 3.14159) * 0.92 * uBlend;
    } else if (uMode < 2.5) {
      // Mode 2: Floating Sanctuary rising bioluminescent fireflies & waterfall mist
      if (aSize < 0.45) {
        // Waterfall splash mist at cliff base
        float cycle = fract(aPhase + t * 0.55);
        p.x = (fract(aPhase * 17.3) - 0.5) * 0.52 + sin(t * 2.0 + aPhase * 9.0) * 0.08;
        p.y = -0.82 + cycle * 0.46;
        p.z = 0.78 + cycle * 0.34;
        alpha = sin(cycle * 3.14159) * 0.68 * uBlend;
      } else {
        // Floating island fireflies
        float drift = t * 0.35 + aPhase * 6.2831;
        p.x += sin(drift * 1.3) * 0.18 + uCursor.x * 0.15;
        p.y += cos(drift * 0.9 + aPhase * 8.0) * 0.22;
        p.z += sin(drift * 1.1 + 1.7) * 0.18;
        alpha = (0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * 3.1 + aPhase * 23.0), 2.0)) * uBlend;
      }
    } else {
      // Mode 3: Generative 3D Curl-Vortex & Harmonic Attractor Field
      float s1 = aPhase * 6.28318 + t * 0.42;
      float rBase = length(p.xy) + 0.001;
      float swirl = t * (0.55 / (0.55 + rBase * 0.45));
      float cs = cos(swirl);
      float sn = sin(swirl);
      vec2 rotXY = mat2(cs, -sn, sn, cs) * p.xy;

      // Divergence-free curl wave perturbation
      vec3 q = vec3(rotXY, p.z);
      vec3 curl;
      curl.x = sin(q.y * 1.9 + t * 1.35) - cos(q.z * 1.7 - t * 1.1);
      curl.y = sin(q.z * 1.8 + t * 1.25) - cos(q.x * 1.9 + t * 1.05);
      curl.z = sin(q.x * 1.7 - t * 1.15) - cos(q.y * 1.8 + t * 1.3);
      q += curl * 0.34;

      // Live cursor vortex attraction/sculpting
      vec2 cPos = uCursor * vec2(1.65, 1.15);
      vec2 toCursor = cPos - q.xy;
      float distC = length(toCursor);
      float pull = exp(-distC * distC * 1.15);
      vec2 perp = vec2(-toCursor.y, toCursor.x);
      q.xy += (toCursor * 0.28 + perp * 0.52) * pull;
      q.z += pull * 0.48 * sin(t * 3.0 + s1);

      p = q;
      alpha = (0.42 + 0.52 * pull + 0.28 * sin(t * 2.2 + aPhase * 31.0)) * uBlend;
    }

    vColor = aColor;
    vAlpha = clamp(alpha, 0.0, 1.0);

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    float modeScale = uMode > 1.5 && uMode < 2.5 ? 0.66 : (uMode >= 2.5 ? 0.76 : 0.85);
    float ptSize = (7.0 + 15.0 * fract(aSize * 7.13 + 0.25)) * modeScale * uScale * uPixelRatio;
    gl_PointSize = clamp(ptSize * (3.8 / max(1.2, -mvPosition.z)), 1.5, 34.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`,Fn=`
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;
    float core = exp(-d * d * 4.2);
    float halo = pow(max(0.0, 1.0 - d), 2.2) * 0.55;
    float intensity = core + halo;
    vec3 col = mix(vColor, vec3(1.0), core * 0.58);
    gl_FragColor = vec4(col * intensity, clamp(intensity * vAlpha, 0.0, 1.0));
  }
`,Dn=`
  uniform float uTime;
  uniform float uPulse;
  uniform vec2 uCursor;

  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vWorldNormal;
  varying float vField;

  float evalMorph(vec3 d, float t) {
    // Smooth spherical harmonics + flowing 3-lobe & 2-lobe organic interference (zero jagged vertices!)
    float h1 = sin(d.x * 2.6 + t * 1.25) * cos(d.y * 2.4 - t * 0.95) * sin(d.z * 2.5 + t * 1.1);
    float h2 = sin((d.x * 1.7 - d.y * 1.9 + d.z * 1.4) * 2.1 - t * 1.65);
    float trefoil = sin(3.0 * atan(d.y, d.x) + t * 0.9) * (1.0 - d.z * d.z) * 0.52;
    float cursorPull = dot(d.xy, uCursor) * 0.22;
    return (h1 * 0.42 + h2 * 0.24 + trefoil * 0.46 + cursorPull) * (0.34 + 0.12 * uPulse);
  }

  void main() {
    vec3 dir = normalize(position);
    float r0 = length(position);
    float f0 = evalMorph(dir, uTime);
    vec3 p0 = dir * (r0 * (1.0 + f0));

    // Exact tangent-space finite difference for mirror-smooth liquid-glass normals
    vec3 up = abs(dir.y) < 0.94 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 T = normalize(cross(up, dir));
    vec3 B = cross(dir, T);
    float eps = 0.018;
    vec3 dT = normalize(dir + T * eps);
    vec3 dB = normalize(dir + B * eps);
    vec3 pT = dT * (r0 * (1.0 + evalMorph(dT, uTime)));
    vec3 pB = dB * (r0 * (1.0 + evalMorph(dB, uTime)));
    vec3 smoothN = normalize(cross(pT - p0, pB - p0));
    if (dot(smoothN, dir) < 0.0) smoothN = -smoothN;

    vField = f0;
    vWorldNormal = normalize(mat3(modelMatrix) * smoothN);
    vec4 mvPos = modelViewMatrix * vec4(p0, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * smoothN);
    gl_Position = projectionMatrix * mvPos;
  }
`,In=`
  uniform float uTime;
  uniform float uBlend;

  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vWorldNormal;
  varying float vField;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.4);
    float rim = pow(1.0 - ndotv, 4.6);

    // Murano dichroic glass & liquid silk palette: deep cobalt-violet core -> rose-pink folds -> mint-cyan grazing rim
    vec3 cDeep   = vec3(0.05, 0.09, 0.22);
    vec3 cBlue   = vec3(0.18, 0.68, 0.98);
    vec3 cViolet = vec3(0.62, 0.34, 0.97);
    vec3 cRose   = vec3(0.97, 0.39, 0.70);
    vec3 cMint   = vec3(0.32, 0.96, 0.78);

    float band = clamp(0.5 + vField * 1.85 + 0.25 * sin(vWorldNormal.y * 3.2 + uTime * 0.8), 0.0, 1.0);
    vec3 bodyCol = mix(cBlue, cViolet, smoothstep(0.0, 0.55, band));
    bodyCol = mix(bodyCol, cRose, smoothstep(0.42, 0.95, band));
    vec3 iridRim = mix(cRose, cMint, clamp(0.5 + 0.5 * vWorldNormal.x, 0.0, 1.0));

    // Studio softbox reflection bands
    vec3 R = reflect(-V, N);
    float softboxTop = smoothstep(0.38, 0.86, R.y) * smoothstep(-0.6, 0.4, R.z);
    float softboxSide = smoothstep(0.45, 0.92, dot(R, normalize(vec3(0.75, 0.28, 0.58))));

    vec3 L1 = normalize(vec3(-0.62, 0.78, 0.65));
    vec3 L2 = normalize(vec3(0.74, -0.36, 0.56));
    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 96.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 38.0);
    float diff = 0.26 + 0.54 * max(dot(N, L1), 0.0) + 0.28 * max(dot(N, L2), 0.0);

    vec3 col = mix(cDeep, bodyCol, 0.42 + 0.52 * diff)
      + iridRim * (fresnel * 0.88 + rim * 0.45)
      + vec3(0.88, 0.96, 1.0) * (softboxTop * 0.34 + spec1 * 1.05)
      + vec3(1.0, 0.78, 0.92) * (softboxSide * 0.28 + spec2 * 0.42);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), clamp(0.94 * uBlend, 0.0, 1.0));
  }
`,He=`
  varying vec2 vUv;
  varying vec3 vNormalView;
  void main() {
    vUv = uv;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,Xe=`
  uniform float uTime;
  uniform float uBlend;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uSpeed;

  varying vec2 vUv;
  varying vec3 vNormalView;

  void main() {
    float flow = fract(vUv.x * 2.4 - uTime * uSpeed);
    float pulse = pow(0.5 + 0.5 * sin((vUv.x * 3.0 - uTime * uSpeed) * 6.28318), 3.0);
    float streak = 0.55 + 0.45 * sin(vUv.y * 18.84 + vUv.x * 9.0 - uTime * (uSpeed * 3.2));
    float edgeFade = sin(clamp(vUv.x, 0.0, 1.0) * 3.14159);
    vec3 col = mix(uColorA, uColorB, clamp(vUv.x * 0.85 + flow * 0.15, 0.0, 1.0));
    col += vec3(0.92, 0.98, 1.0) * (pulse * 0.52 * streak);
    float alpha = (0.48 + 0.48 * pulse * streak) * edgeFade * uBlend;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), clamp(alpha, 0.0, 0.96));
  }
`,Wn=`
  uniform float uTime;
  uniform vec2 uCursor;

  varying float vElev;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 p = position;
    float t = uTime;
    float dCursor = length(p.xz - uCursor * vec2(1.5, 1.2));
    float ripple = sin(dCursor * 4.6 - t * 2.8) * exp(-dCursor * 0.85) * 0.26;
    float wave = sin(p.x * 2.1 + t * 1.15) * cos(p.z * 2.3 - t * 0.95) * 0.24
      + sin((p.x + p.z) * 1.6 - t * 1.45) * 0.14
      + ripple;
    p.y += wave;
    vElev = wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`,On=`
  uniform float uBlend;
  varying float vElev;
  varying vec2 vUv;

  void main() {
    vec2 edge = min(vUv, 1.0 - vUv);
    float vignette = smoothstep(0.0, 0.22, min(edge.x, edge.y));
    float k = clamp(0.5 + vElev * 1.9, 0.0, 1.0);
    vec3 cMint = vec3(0.28, 0.92, 0.74);
    vec3 cBlue = vec3(0.22, 0.72, 0.98);
    vec3 cPink = vec3(0.96, 0.44, 0.74);
    vec3 col = mix(mix(cMint, cBlue, vUv.x), cPink, k * 0.75);
    gl_FragColor = vec4(col, clamp(0.36 * vignette * uBlend, 0.0, 0.65));
  }
`;function qn(u){const n=new Pn(u);n.compileEquirectangularShader();const l=new Et;l.background=new s("#040c10");const N=new _t(8,5),y=[{pos:[-5.5,4.5,4],rot:[.45,.65,0],col:"#74f8ce"},{pos:[6,2.5,3.5],rot:[.2,-.75,0],col:"#7dd3fc"},{pos:[2.5,-3.5,4.5],rot:[-.5,-.3,0],col:"#ff8cc6"},{pos:[0,7,-2],rot:[1.35,0,0],col:"#ffffff"}],p=[];y.forEach(h=>{const w=new Ye({color:new s(h.col),side:Vt});p.push(w);const T=new g(N,w);T.position.set(...h.pos),T.rotation.set(...h.rot),l.add(T)});const M=n.fromScene(l,.04);return N.dispose(),p.forEach(h=>h.dispose()),n.dispose(),M.texture}function Un(u=.88,n=.22){const l=[];for(let p=0;p<=18;p++){const M=p/18,h=M*u,w=n*.5*(1-M*M*.82);l.push(new q(h,w))}l.push(new q(u,-n*.08));for(let p=18;p>=0;p--){const M=p/18,h=M*u,w=-n*.5*(1-M*M*.68);l.push(new q(h,w))}const y=new Sn(l,56);return y.rotateX(Math.PI*.5),y.computeVertexNormals(),y}function Kn(u=1.22,n=1.38){const y=new ue(u,.06,n,13,5,!1);y.translate(0,-n*.5,0);const p=y.attributes.position;for(let h=0;h<p.count;h++){const w=p.getX(h),T=p.getY(h),U=p.getZ(h),v=Math.min(1,Math.max(0,-T/n));if(v>.04&&v<.96){const K=Math.atan2(U,w),j=1+.16*Math.sin(K*4+v*5)+.1*Math.cos(K*7-v*3.2),b=Math.pow(1-v*.42,.75);p.setX(h,w*j*b),p.setZ(h,U*j*b)}else v>=.96&&(p.setX(h,w*.25+.04),p.setZ(h,U*.25-.03))}const M=y.toNonIndexed();return M.computeVertexNormals(),y.dispose(),M}function $n({activePlane:u,onSelectPlane:n}){const l=Y[(Y.indexOf(u)+1)%Y.length];return t.jsx("button",{type:"button",onClick:()=>n(l),className:"grid h-full w-full cursor-pointer place-items-center bg-transparent p-4","data-v4-prism-fallback":!0,"aria-label":"Cycle Playground visual scene",children:t.jsxs("svg",{viewBox:"0 0 360 280",className:"h-full max-h-[260px] w-full max-w-[320px]",children:[t.jsx("defs",{children:t.jsxs("radialGradient",{id:"v4-fb-glow",cx:"50%",cy:"50%",r:"50%",children:[t.jsx("stop",{offset:"0%",stopColor:u==="learn"?"#47e0b0":u==="decide"?"#f472b6":u==="explore"?"#a78bfa":"#38bdf8",stopOpacity:"0.45"}),t.jsx("stop",{offset:"100%",stopColor:"#041012",stopOpacity:"0"})]})}),t.jsx("circle",{cx:"180",cy:"140",r:"120",fill:"url(#v4-fb-glow)"}),t.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",fill:"none",stroke:"#5ef5c8",strokeOpacity:"0.55",strokeWidth:"1.5"}),t.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",transform:"rotate(58 180 140)",fill:"none",stroke:"#7dd3fc",strokeOpacity:"0.5",strokeWidth:"1.5"}),t.jsx("ellipse",{cx:"180",cy:"140",rx:"108",ry:"44",transform:"rotate(-58 180 140)",fill:"none",stroke:"#f472b6",strokeOpacity:"0.5",strokeWidth:"1.5"}),t.jsx("polygon",{points:"180,82 214,140 180,198 146,140",fill:"rgba(94,245,200,0.28)",stroke:"#f3faf8",strokeWidth:"1.6"})]})})}function Hn({expanded:u,activePlane:n,pulseKey:l,onSelectPlane:N,onHoverPlaneChange:y,className:p}){const M=R.useRef(null),h=R.useRef({onSelectPlane:N,onHoverPlaneChange:y});h.current.onSelectPlane=N,h.current.onHoverPlaneChange=y;const w=R.useRef({expanded:u,activePlane:n,pulse:0});w.current.expanded=u,w.current.activePlane=n;const[T,U]=R.useState(!1);return R.useEffect(()=>{l>0&&(w.current.pulse=1)},[l]),R.useEffect(()=>{var zt;const v=M.current;if(!v)return;const K=((zt=window.matchMedia)==null?void 0:zt.call(window,"(prefers-reduced-motion: reduce)").matches)??!1,j=window.innerWidth<768;let b;try{b=new vn({antialias:!j,alpha:!0,powerPreference:"high-performance"})}catch{U(!0);return}const pe=Math.min(window.devicePixelRatio||1,j?1.5:2);b.setPixelRatio(pe),b.setClearColor(0,0),b.outputColorSpace=fn,b.toneMapping=gn,b.toneMappingExposure=1.18,b.domElement.style.width="100%",b.domElement.style.height="100%",b.domElement.style.display="block",b.domElement.style.touchAction="none",b.domElement.style.cursor="grab",v.appendChild(b.domElement);const Q=[],i=e=>(Q.push(e),e),_=new Et,me=i(qn(b));_.environment=me;const Z=new xn(36,1,.1,40);Z.position.set(0,.12,6.25);const A=new wn("#b8f0e4",.65);_.add(A);const J=new bn("#e6fff9",2.4);J.position.set(-3.5,4.8,4.5),_.add(J);const oe=new At("#ff66b2",6.5,14,1.6);oe.position.set(3.2,-1.8,2.8),_.add(oe);const he=new At("#38bdf8",6,14,1.6);he.position.set(-3.2,2.2,2.6),_.add(he);const c=new D;_.add(c);const k=(e,r,d)=>{const m=new Float32Array(e*3),S=new Float32Array(e*3),a=new Float32Array(e),f=new Float32Array(e);for(let B=0;B<e;B++)d(B,m,S,a,f);const x=i(new Nn);x.setAttribute("position",new je(m,3)),x.setAttribute("aColor",new je(S,3)),x.setAttribute("aSize",new je(a,1)),x.setAttribute("aPhase",new je(f,1));const o=i(new X({uniforms:{uTime:{value:0},uPixelRatio:{value:pe},uScale:{value:1},uBlend:{value:1},uCursor:{value:new q(0,0)},uMode:{value:r}},vertexShader:_n,fragmentShader:Fn,transparent:!0,depthWrite:!1,blending:ce}));return{points:new jn(x,o),mat:o}},P=new D;c.add(P);const E=i(Un(.92,.26)),$=i(new X({uniforms:{uBlend:{value:1}},vertexShader:`
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying vec3 vLocalPos;
          void main() {
            vLocalPos = position;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPos.xyz;
            vNormalView = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mvPos;
          }
        `,fragmentShader:`
          uniform float uBlend;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying vec3 vLocalPos;
          void main() {
            vec3 N = normalize(vNormalView);
            vec3 V = normalize(vViewPos);
            float ndotv = abs(dot(N, V));
            float fresnel = pow(1.0 - clamp(ndotv, 0.0, 1.0), 2.8);
            vec3 cMint = vec3(0.35, 0.96, 0.80);
            vec3 cBlue = vec3(0.24, 0.74, 0.99);
            vec3 cPink = vec3(0.96, 0.46, 0.76);
            vec3 rimCol = mix(cMint, mix(cBlue, cPink, clamp(vLocalPos.x * 0.6 + 0.5, 0.0, 1.0)), fresnel);
            vec3 L1 = normalize(vec3(-0.55, 0.82, 0.65));
            vec3 L2 = normalize(vec3(0.68, -0.42, 0.58));
            float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 92.0);
            float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 36.0);
            vec3 col = rimCol * (0.18 + 0.95 * fresnel) + vec3(0.96, 0.99, 1.0) * (spec1 * 1.15 + spec2 * 0.42);
            float alpha = clamp((0.08 + 0.76 * fresnel + spec1 * 0.55 + spec2 * 0.22) * uBlend, 0.0, 0.92);
            gl_FragColor = vec4(clamp(col, 0.0, 1.0), alpha);
          }
        `,transparent:!0,depthWrite:!1,side:Vt})),ve=new g(E,$);ve.position.set(0,0,.42),P.add(ve);const ee=new g(E,$);ee.position.set(0,0,-.42),ee.rotation.y=Math.PI,ee.scale.setScalar(.84),P.add(ee);const Ft=i(new Lt(.42,0)),Dt=i(new Ne({color:new s("#5ef5c8"),emissive:new s("#14b8a6"),emissiveIntensity:.75,metalness:.22,roughness:.08,iridescence:1,clearcoat:1,envMapIntensity:2.8})),fe=new g(Ft,Dt);fe.scale.set(.82,1.38,.82),P.add(fe);const It=[{r:1.24,tube:.032,col:"#5ef5c8",satCol:"#38bdf8",tilt:[.42,.2,0]},{r:1.56,tube:.026,col:"#7dd3fc",satCol:"#f472b6",tilt:[-.58,.48,.2]},{r:1.88,tube:.02,col:"#c084fc",satCol:"#5ef5c8",tilt:[.22,-.68,-.35]}],Wt=i(new Rt(.14,0)),Ot=It.map((e,r)=>{const d=new D;d.rotation.set(e.tilt[0],e.tilt[1],e.tilt[2]),P.add(d);const m=i(new yn(e.r,e.tube,24,128)),S=i(new Ne({color:new s(e.col),emissive:new s(e.col),emissiveIntensity:.18,metalness:.82,roughness:.14,iridescence:.9,clearcoat:1,envMapIntensity:2.3})),a=new g(m,S);d.add(a);const f=i(new Ne({color:new s(e.satCol),emissive:new s(e.satCol),emissiveIntensity:.45,metalness:.15,roughness:.06,iridescence:1,clearcoat:1,envMapIntensity:2.6})),x=new g(Wt,f),o=r*2.1;return x.position.set(Math.cos(o)*e.r,Math.sin(o)*e.r,0),a.add(x),{pivot:d,ringMesh:a,sat:x,tMat:S,sMat:f}}),Qe=[new s("#5ef5c8"),new s("#38bdf8"),new s("#c084fc")],ge=k(j?180:300,0,(e,r,d,m,S)=>{const a=.65+Math.pow(Math.random(),.75)*1.65,f=Math.random()*Math.PI*2,x=Math.acos(2*Math.random()-1);r[e*3]=a*Math.sin(x)*Math.cos(f),r[e*3+1]=a*Math.cos(x)*.72,r[e*3+2]=a*Math.sin(x)*Math.sin(f);const o=Qe[e%Qe.length];d[e*3]=o.r,d[e*3+1]=o.g,d[e*3+2]=o.b,m[e]=Math.random(),S[e]=Math.random()});P.add(ge.points);const H=new D;c.add(H);const qt=i(new Mn(.96,j?64:92,j?48:68)),re=i(new X({uniforms:{uTime:{value:0},uPulse:{value:0},uBlend:{value:0},uCursor:{value:new q(0,0)}},vertexShader:Dn,fragmentShader:In,transparent:!0})),ze=new g(qt,re);H.add(ze);const Ze=(e,r,d)=>{const m=[];for(let x=0;x<=24;x++){const o=x/24,B=ae.lerp(-2.25,2.25,o),W=ae.smoothstep(o,.16,.82),te=e*W*.85+Math.sin(o*Math.PI*2.5+e)*.18,qe=Math.cos(o*Math.PI*2+e*.9)*(.28+.55*W);m.push(new O(B,te,qe))}const S=new Ue(m),a=i(new Ke(S,84,.052,12,!1)),f=i(new X({uniforms:{uTime:{value:0},uBlend:{value:0},uColorA:{value:new s(r)},uColorB:{value:new s(d)},uSpeed:{value:.42}},vertexShader:He,fragmentShader:Xe,transparent:!0,depthWrite:!1,blending:ce}));return{mesh:new g(a,f),mat:f}},Te=Ze(1,"#38bdf8","#5ef5c8"),Ae=Ze(-1,"#c084fc","#ff66b2");H.add(Te.mesh),H.add(Ae.mesh);const xe=k(j?360:580,1,(e,r,d,m,S)=>{r[e*3]=0,r[e*3+1]=0,r[e*3+2]=0;const a=e%2===0,f=a?new s("#5ef5c8"):new s("#ff7eb6");d[e*3]=f.r,d[e*3+1]=f.g,d[e*3+2]=f.b,m[e]=a?.8:.25,S[e]=e/580});H.add(xe.points);const F=new D;F.position.y=.12,F.rotation.x=.16,c.add(F);const L=new D;F.add(L);const Je=i(Kn(1.26,1.42)),et=i(new ne({color:new s("#162638"),emissive:new s("#091522"),roughness:.62,metalness:.22,flatShading:!0}));L.add(new g(Je,et));const tt=i(new ue(1.24,1.28,.16,13)),Le=i(new ne({color:new s("#198f75"),emissive:new s("#07382e"),roughness:.42,metalness:.12,flatShading:!0})),nt=new g(tt,Le);nt.position.y=.06,L.add(nt);const Ut=i(new ue(.84,.96,.14,11)),at=new g(Ut,Le);at.position.set(-.08,.18,-.14),L.add(at);const ot=i(new kn(.11,.48,5)),rt=i(new Ne({color:new s("#5ef5c8"),emissive:new s("#14b8a6"),emissiveIntensity:.85,roughness:.1,clearcoat:1}));[{pos:[-.42,-.78,.35],rot:[.35,.2,2.75]},{pos:[.46,-.68,-.28],rot:[-.3,.4,-2.65]},{pos:[.05,-1.18,.14],rot:[.15,0,3.05]}].forEach(e=>{const r=new g(ot,rt);r.position.set(e.pos[0],e.pos[1],e.pos[2]),r.rotation.set(e.rot[0],e.rot[1],e.rot[2]),L.add(r)});const it=i(new Cn(.52,28));it.rotateX(-Math.PI*.5);const st=i(new Ye({color:new s("#6ff7d4"),transparent:!0,opacity:.82})),lt=new g(it,st);lt.position.set(.06,.15,.36),L.add(lt);const Kt=new Ue([new O(.06,.14,.72),new O(.06,.04,.95),new O(.05,-.38,1.02),new O(.04,-.96,1.05)]),ct=i(new Ke(Kt,32,.11,8,!1));ct.scale(1.45,1,.32);const Re=i(new X({uniforms:{uTime:{value:0},uBlend:{value:0},uColorA:{value:new s("#74f8ce")},uColorB:{value:new s("#38bdf8")},uSpeed:{value:.95}},vertexShader:He,fragmentShader:Xe,transparent:!0,depthWrite:!1,blending:ce}));L.add(new g(ct,Re));const dt=i(new ue(.036,.048,.68,8)),we=i(new ne({color:new s("#f472b6"),emissive:new s("#9d174d"),emissiveIntensity:.65,roughness:.25,metalness:.35})),ut=new g(dt,we);ut.position.set(-.28,.56,-.18);const pt=new g(dt,we);pt.position.set(.18,.56,-.18);const $t=i(new Gt(.68,.055,.075)),mt=new g($t,we);mt.position.set(-.05,.88,-.18);const Ht=i(new Gt(.78,.045,.09)),ht=new g(Ht,we);ht.position.set(-.05,.96,-.18),L.add(ut,pt,mt,ht);const Xt=i(new Lt(.12,1)),Yt=i(new Ye({color:new s("#fde047")})),be=new g(Xt,Yt);be.position.set(-.05,.58,-.18),L.add(be);const Qt=i(new ue(.022,.036,.28,6)),Zt=i(new ne({color:"#3b2838",roughness:.8})),Jt=i(new Rt(.2,0)),en=i(new ne({color:new s("#ff8cc6"),emissive:new s("#be185d"),emissiveIntensity:.42,roughness:.35,flatShading:!0})),tn=i(new ne({color:new s("#5ef5c8"),emissive:new s("#0f766e"),emissiveIntensity:.42,roughness:.35,flatShading:!0}));[{x:-.68,y:.24,z:.18,s:1.05,pink:!0},{x:.62,y:.22,z:-.12,s:.92,pink:!1},{x:-.46,y:.32,z:-.52,s:.78,pink:!0}].forEach(e=>{const r=new D;r.position.set(e.x,e.y,e.z),r.scale.setScalar(e.s);const d=new g(Qt,Zt),m=new g(Jt,e.pink?en:tn);m.position.y=.24,r.add(d,m),L.add(r)});const I=new D;I.position.set(1.52,.38,-.45),I.scale.setScalar(.38),I.add(new g(Je,et));const vt=new g(tt,Le);vt.position.y=.06,I.add(vt);const ft=new g(ot,rt);ft.position.y=.36,I.add(ft),F.add(I);const nn=new Ue([new O(.86,.16,-.12),new O(1.18,.48,-.28),new O(1.42,.4,-.42)]),an=i(new Ke(nn,24,.022,8,!1)),Ge=i(new X({uniforms:{uTime:{value:0},uBlend:{value:0},uColorA:{value:new s("#5ef5c8")},uColorB:{value:new s("#ff8cc6")},uSpeed:{value:.55}},vertexShader:He,fragmentShader:Xe,transparent:!0,depthWrite:!1,blending:ce}));F.add(new g(an,Ge));const gt=[new s("#74f8ce"),new s("#fde047"),new s("#ff9ec3")],ye=k(j?220:380,2,(e,r,d,m,S)=>{const a=e<95,f=.45+Math.random()*1.75,x=Math.random()*Math.PI*2;r[e*3]=Math.cos(x)*f,r[e*3+1]=-.75+Math.random()*1.95,r[e*3+2]=Math.sin(x)*f;const o=a?new s("#99f6e4"):gt[e%gt.length];d[e*3]=o.r,d[e*3+1]=o.g,d[e*3+2]=o.b,m[e]=a?.25:.5+Math.random()*.5,S[e]=Math.random()});F.add(ye.points);const ie=new D;c.add(ie);const xt=i(new _t(4.4,3.2,j?34:52,j?24:36));xt.rotateX(-Math.PI*.36);const Me=i(new X({uniforms:{uTime:{value:0},uBlend:{value:0},uCursor:{value:new q(0,0)}},vertexShader:Wn,fragmentShader:On,transparent:!0,wireframe:!0,depthWrite:!1,blending:ce})),wt=new g(xt,Me);wt.position.y=-.32,ie.add(wt);const bt=[new s("#47e0b0"),new s("#38bdf8"),new s("#c084fc"),new s("#ff7eb6")],yt=j?1200:2400,ke=k(yt,3,(e,r,d,m,S)=>{const a=e/yt,f=e*2.3999632,x=.32+Math.sqrt(a)*1.72;r[e*3]=Math.cos(f)*x,r[e*3+1]=Math.sin(f)*x*.78,r[e*3+2]=Math.sin(a*18+f)*.55;const o=bt[e%bt.length];d[e*3]=o.r,d[e*3+1]=o.g,d[e*3+2]=o.b,m[e]=.35+e%11/11,S[e]=a});ie.add(ke.points);const Mt=()=>{const e=v.clientWidth||420,r=v.clientHeight||350;Z.aspect=e/r,Z.updateProjectionMatrix(),b.setSize(e,r,!1)};Mt();const kt=new ResizeObserver(Mt);kt.observe(v);let Ct=!0;const Pt=new IntersectionObserver(e=>{e[0]&&(Ct=e[0].isIntersecting)},{threshold:.02});Pt.observe(v);let se=!1,Ee=0,Ve=0,_e=0,Fe=.08,De=-.14,Ie=.08,We=-.14;const Ce=new q(0,0),G=new q(0,0),C=b.domElement,St=e=>{se=!0,Ee=e.clientX,Ve=e.clientY,_e=0,C.style.cursor="grabbing";try{C.setPointerCapture(e.pointerId)}catch{}},Nt=e=>{const r=C.getBoundingClientRect();if(r.width&&r.height&&(Ce.x=ae.clamp((e.clientX-r.left)/r.width*2-1,-1,1),Ce.y=ae.clamp(-((e.clientY-r.top)/r.height*2-1),-1,1)),se){const d=e.clientX-Ee,m=e.clientY-Ve;_e+=Math.hypot(d,m),Ee=e.clientX,Ve=e.clientY,De=ae.clamp(De+d*.0075,-.95,.95),Fe=ae.clamp(Fe+m*.0065,-.68,.68)}},Pe=e=>{if(se){se=!1,C.style.cursor="grab";try{C.releasePointerCapture(e.pointerId)}catch{}if(_e<7){const r=Y.indexOf(w.current.activePlane),d=Y[(r+1)%Y.length];h.current.onSelectPlane(d)}}},jt=()=>{se||(Ce.set(0,0),C.style.cursor="grab")};C.addEventListener("pointerdown",St),C.addEventListener("pointermove",Nt),C.addEventListener("pointerup",Pe),C.addEventListener("pointercancel",Pe),C.addEventListener("pointerleave",jt);const V={learn:w.current.activePlane==="learn"?1:0,decide:w.current.activePlane==="decide"?1:0,explore:w.current.activePlane==="explore"?1:0,generate:w.current.activePlane==="generate"?1:0},on={learn:P,decide:H,explore:F,generate:ie};let Oe=0,Se=performance.now();const rn=Se,Bt=e=>{if(Oe=requestAnimationFrame(Bt),!Ct){Se=e;return}const r=Math.min((e-Se)*.001,.05);Se=e;const d=(e-rn)*.001,m=w.current,S=K?.08:m.expanded?1:.35,a=d*S;m.pulse=Math.max(0,m.pulse*Math.pow(.08,r));const f=1-Math.exp(-7.5*r);G.lerp(Ce,f),Ie+=(Fe-G.y*.18-Ie)*f,We+=(De+G.x*.24-We)*f,c.rotation.x=Ie,c.rotation.y=We,J.position.set(-3+G.x*2.2,4.4+G.y*1.8,4.5);const x=1-Math.exp(-10.5*r);if(Y.forEach(o=>{const B=m.activePlane===o;V[o]=B?V[o]+(1-V[o])*x:0,B&&1-V[o]<.002&&(V[o]=1);const W=V[o],te=on[o];if(te.visible=B,B){const qe=(.88+.12*W)*(1+m.pulse*.045);te.scale.setScalar(qe)}}),P.visible){const o=V.learn;$.uniforms.uBlend.value=o,fe.rotation.y=a*.85,fe.rotation.z=Math.sin(a*.6)*.18,ve.position.z=(m.expanded?.44:.26)+Math.sin(a*1.1)*.04,ee.position.z=-(m.expanded?.44:.26)-Math.sin(a*1.1)*.04,ve.rotation.z=a*.22,ee.rotation.z=-a*.28,Ot.forEach((B,W)=>{const te=W%2===0?1:-1;B.ringMesh.rotation.z=a*(.32+W*.14)*te,B.pivot.rotation.x+=Math.sin(a*.45+W)*.0025,B.sat.rotation.x=a*1.2,B.sat.rotation.y=a*.9}),ge.mat.uniforms.uTime.value=a,ge.mat.uniforms.uBlend.value=o,ge.mat.uniforms.uCursor.value.copy(G)}if(H.visible){const o=V.decide;re.uniforms.uTime.value=a,re.uniforms.uPulse.value=m.pulse,re.uniforms.uBlend.value=o,re.uniforms.uCursor.value.copy(G),ze.rotation.y=a*.26,ze.rotation.z=Math.sin(a*.35)*.15,Te.mat.uniforms.uTime.value=a,Te.mat.uniforms.uBlend.value=o,Ae.mat.uniforms.uTime.value=a,Ae.mat.uniforms.uBlend.value=o,xe.mat.uniforms.uTime.value=a,xe.mat.uniforms.uBlend.value=o,xe.mat.uniforms.uCursor.value.copy(G)}if(F.visible){const o=V.explore;L.position.y=Math.sin(a*1.05)*.075,L.rotation.y=.28+Math.sin(a*.32)*.18,be.position.y=.58+Math.sin(a*2.4)*.045,be.rotation.y=a*1.4,I.position.y=.38+Math.cos(a*1.25+1.1)*.095,I.rotation.y=-a*.35,Re.uniforms.uTime.value=a,Re.uniforms.uBlend.value=o,Ge.uniforms.uTime.value=a,Ge.uniforms.uBlend.value=o,st.opacity=(.68+.16*Math.sin(a*2.2))*o,ye.mat.uniforms.uTime.value=a,ye.mat.uniforms.uBlend.value=o,ye.mat.uniforms.uCursor.value.copy(G)}if(ie.visible){const o=V.generate;Me.uniforms.uTime.value=a,Me.uniforms.uBlend.value=o,Me.uniforms.uCursor.value.copy(G),ke.mat.uniforms.uTime.value=a,ke.mat.uniforms.uBlend.value=o,ke.mat.uniforms.uCursor.value.copy(G)}b.render(_,Z)};return Oe=requestAnimationFrame(Bt),()=>{cancelAnimationFrame(Oe),kt.disconnect(),Pt.disconnect(),C.removeEventListener("pointerdown",St),C.removeEventListener("pointermove",Nt),C.removeEventListener("pointerup",Pe),C.removeEventListener("pointercancel",Pe),C.removeEventListener("pointerleave",jt),Q.forEach(e=>e.dispose()),b.dispose(),C.parentNode===v&&v.removeChild(C)}},[]),T?t.jsx("div",{className:p,children:t.jsx($n,{activePlane:n,onSelectPlane:N})}):t.jsx("div",{ref:M,className:p,"data-v4-playground-webgl":!0,"data-active-motion-world":n})}const Xn=["learn","decide","explore","generate"],de={learn:{code:"01",icon:dn,chipCls:"v4-chip-mint",activeCls:"border-emerald-400/55 bg-emerald-400/[0.10] shadow-[0_0_26px_-10px_rgba(71,224,176,0.52)]",dotColor:"#47e0b0",labelKey:"dimLearn",subKey:"dimLearnSub"},decide:{code:"02",icon:Tn,chipCls:"v4-chip-rose",activeCls:"border-pink-400/55 bg-pink-400/[0.10] shadow-[0_0_26px_-10px_rgba(244,114,182,0.52)]",dotColor:"#f472b6",labelKey:"dimDecide",subKey:"dimDecideSub"},explore:{code:"03",icon:cn,chipCls:"v4-chip-violet",activeCls:"border-violet-400/55 bg-violet-400/[0.12] shadow-[0_0_26px_-10px_rgba(139,92,246,0.55)]",dotColor:"#a78bfa",labelKey:"dimExplore",subKey:"dimExploreSub"},generate:{code:"04",icon:zn,chipCls:"v4-chip-blue",activeCls:"border-sky-400/55 bg-sky-400/[0.11] shadow-[0_0_26px_-10px_rgba(56,189,248,0.55)]",dotColor:"#38bdf8",labelKey:"dimGenerate",subKey:"dimGenerateSub"}};function ia({fullPage:u=!1,initialIdea:n}){const{t:l}=ln(),N=mn(),y=(n==null?void 0:n.trim())||l(Be[0].prompt),[p,M]=R.useState((n==null?void 0:n.trim())??""),[h,w]=R.useState(!0),[T,U]=R.useState(()=>$e(y)),[v,K]=R.useState(()=>n!=null&&n.trim()?$e(y).recommendedPlane:"learn"),[j,b]=R.useState(null),[pe,Q]=R.useState(1),i=(c,k)=>{const P=c.trim();if(!P)return;const E=$e(P);U(E),w(!0),K(k??E.recommendedPlane),Q($=>$+1)},_=c=>{c.preventDefault(),i(p||l(Be[0].prompt))},me=c=>{K(c),w(!0),Q(k=>k+1)},Z=()=>{w(c=>!c),Q(c=>c+1)},A=T.planes[v],J=j??v,oe=de[J],he=u?"h1":"h2";return t.jsxs("div",{className:"v4-glass-prism v4-irid-edge relative overflow-hidden p-5 sm:p-6 lg:px-8 lg:py-6","data-v4-playground":!0,"data-playground-state":h?"unfolded":"folded",children:[t.jsx("div",{className:"pointer-events-none absolute inset-0 -z-10 transition-opacity duration-500",style:{background:v==="learn"?"radial-gradient(50% 62% at 24% 52%, rgba(71,224,176,0.18), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(56,189,248,0.15), transparent 70%)":v==="decide"?"radial-gradient(50% 62% at 24% 52%, rgba(244,114,182,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(168,85,247,0.16), transparent 70%)":v==="explore"?"radial-gradient(50% 62% at 24% 52%, rgba(139,92,246,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(71,224,176,0.15), transparent 70%)":"radial-gradient(50% 62% at 24% 52%, rgba(56,189,248,0.20), transparent 72%), radial-gradient(44% 54% at 82% 24%, rgba(244,114,182,0.15), transparent 70%)"},"aria-hidden":!0}),t.jsxs("div",{className:"flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3.5",children:[t.jsxs("div",{children:[t.jsx("p",{className:"v4-kicker",children:l(z.kicker)}),t.jsxs("div",{className:"mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1",children:[t.jsx(he,{id:u?"v4-pg-h1":"v4-play-h",className:"v4-display text-[clamp(1.75rem,2.8vw,2.4rem)] tracking-[-0.03em] text-[var(--v4-ink)]",children:l(z.heading)}),t.jsx("p",{className:"max-w-[58ch] text-[0.85rem] leading-snug text-[var(--v4-muted)]",children:l(z.sub)})]})]}),!u&&t.jsxs(sn,{to:hn(N,`/playground?idea=${encodeURIComponent(T.idea)}`),className:"v4-link !min-h-[34px] shrink-0 text-[0.84rem]","data-v4-playground-fullscreen":!0,children:[t.jsx("span",{children:l(z.fullLink)}),t.jsx(Tt,{className:"h-4 w-4","aria-hidden":!0})]})]}),t.jsxs("div",{className:"mt-4 grid items-center gap-5 lg:grid-cols-[0.95fr_1.05fr] lg:gap-7",children:[t.jsxs("div",{className:"relative flex flex-col items-center",children:[t.jsxs("div",{className:"relative w-full overflow-hidden rounded-[24px] border border-white/14",style:{background:"radial-gradient(85% 80% at 50% 48%, rgba(16, 44, 52, 0.58) 0%, rgba(4, 14, 18, 0.94) 76%, #030b0e 100%)",boxShadow:"inset 0 1px 0 rgba(255,255,255,0.18), 0 28px 60px -28px rgba(0,0,0,0.9)"},children:[t.jsxs("div",{className:"pointer-events-none absolute left-3 right-3 top-3 z-10 flex items-center justify-between gap-2",children:[t.jsxs("span",{className:le("v4-chip !h-6 !px-2.5 !text-[0.7rem] backdrop-blur-md",oe.chipCls),children:[t.jsx("span",{className:"h-1.5 w-1.5 rounded-full",style:{backgroundColor:oe.dotColor},"aria-hidden":!0}),t.jsx("span",{className:"truncate",children:l(T.planes[J].visualTitle)})]}),t.jsxs("button",{type:"button",onClick:Z,"data-v4-prism-fold-toggle":!0,className:"pointer-events-auto inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2.5 text-[0.69rem] font-medium text-[var(--v4-muted)] backdrop-blur-md transition hover:border-white/30 hover:text-white",children:[h?t.jsx(An,{className:"h-2.5 w-2.5","aria-hidden":!0}):t.jsx(Ln,{className:"h-2.5 w-2.5","aria-hidden":!0}),t.jsx("span",{children:l(h?z.foldBtn:z.expandBtn)})]})]}),t.jsx(Hn,{expanded:h,activePlane:v,pulseKey:pe,onSelectPlane:me,onHoverPlaneChange:b,className:le("w-full",u?"h-[280px] sm:h-[340px] lg:h-[395px]":"h-[250px] sm:h-[290px] lg:h-[330px]")}),t.jsx("div",{className:"pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-center",children:t.jsx("span",{className:"rounded-full border border-white/10 bg-black/50 px-3 py-1 text-[0.7rem] text-[var(--v4-faint)] backdrop-blur-md",children:l(z.stageHint)})})]}),t.jsx("div",{className:"mt-2.5 grid w-full grid-cols-2 gap-2 sm:grid-cols-4",role:"tablist","aria-label":"Playground 3D motion worlds",children:Xn.map(c=>{const k=de[c],P=k.icon,E=v===c;return t.jsxs("button",{type:"button",role:"tab","aria-selected":E,"data-v4-plane-tab":c,onMouseEnter:()=>b(c),onMouseLeave:()=>b(null),onClick:()=>me(c),className:le("flex min-w-0 flex-col items-start overflow-hidden rounded-2xl border px-2.5 py-2 text-left transition",E?k.activeCls:"border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"),children:[t.jsxs("span",{className:"flex w-full items-center justify-between gap-1 text-[0.76rem] font-semibold text-[var(--v4-ink)]",children:[t.jsxs("span",{className:"flex items-center gap-1.5 truncate",children:[t.jsx(P,{className:"h-3.5 w-3.5 shrink-0",style:{color:k.dotColor},"aria-hidden":!0}),t.jsx("span",{className:"truncate",children:l(z[k.labelKey])})]}),t.jsx("span",{className:"font-mono text-[0.64rem] text-[var(--v4-faint)]",children:k.code})]}),t.jsx("span",{className:"mt-0.5 hidden w-full truncate text-[0.67rem] text-[var(--v4-faint)] sm:block",children:l(z[k.subKey])})]},c)})})]}),t.jsxs("div",{className:"flex flex-col justify-between gap-3",children:[t.jsxs("form",{onSubmit:_,className:"flex gap-2",children:[t.jsx("label",{htmlFor:u?"v4-pg-input-page":"v4-pg-input-home",className:"sr-only",children:l(z.inputPlaceholder)}),t.jsx("input",{id:u?"v4-pg-input-page":"v4-pg-input-home",type:"text",value:p,onChange:c=>M(c.target.value),placeholder:l(z.inputPlaceholder),maxLength:140,autoComplete:"off","data-v4-playground-input":!0,className:"v4-input !min-h-[42px] flex-1 !py-2 !text-[0.9rem]"}),t.jsxs("button",{type:"submit","data-v4-playground-submit":!0,className:"v4-btn v4-btn-primary !min-h-[42px] shrink-0 !px-4 !text-[0.86rem]",children:[t.jsx(un,{className:"h-3.5 w-3.5","aria-hidden":!0}),t.jsx("span",{children:l(z.unfoldBtn)})]})]}),t.jsxs("div",{className:"flex flex-wrap items-center gap-1.5",children:[t.jsx("span",{className:"mr-1 text-[0.71rem] font-semibold uppercase tracking-[0.1em] text-[var(--v4-faint)]",children:l(z.sparksLabel)}),Be.map((c,k)=>{const P=l(c.prompt),E=T.idea===P&&v===c.plane,$=de[c.plane].dotColor;return t.jsxs("button",{type:"button","data-v4-playground-spark":k,onClick:()=>{M(""),i(P,c.plane)},className:le("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-left text-[0.74rem] font-medium transition",E?"border-white/40 bg-white/[0.11] text-[var(--v4-ink)]":"border-white/12 bg-white/[0.035] text-[var(--v4-muted)] hover:border-white/25 hover:text-[var(--v4-ink)]"),children:[t.jsx("span",{className:"h-1.5 w-1.5 shrink-0 rounded-full",style:{backgroundColor:$},"aria-hidden":!0}),t.jsx("span",{children:P})]},k)})]}),t.jsxs("div",{role:"tabpanel","aria-live":"polite","data-v4-playground-blueprint":A.plane,className:"v4-glass-deep !rounded-[22px] p-4 sm:p-5",children:[t.jsxs("div",{className:"flex flex-wrap items-center justify-between gap-2",children:[t.jsxs("span",{className:le("v4-chip !h-6 !px-2.5 !text-[0.71rem]",de[v].chipCls),children:[t.jsx(pn,{className:"h-3.5 w-3.5","aria-hidden":!0}),"Scene ",A.code," · ",l(z[de[v].labelKey])]}),t.jsx("span",{className:"max-w-[260px] truncate font-mono text-[0.72rem] text-[var(--v4-faint)]",children:T.idea})]}),t.jsx("h3",{className:"v4-h3 mt-2.5 text-[1.13rem] text-[var(--v4-ink)]",children:l(A.title)}),t.jsx("p",{className:"mt-1 text-[0.84rem] leading-relaxed text-[var(--v4-muted)]",children:l(A.angle)}),t.jsx("ul",{className:"mt-3 grid gap-2 sm:grid-cols-2",children:A.branches.map((c,k)=>t.jsx("li",{className:"rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-[0.78rem] leading-snug text-[var(--v4-ink)]",children:l(c)},k))}),t.jsxs("div",{className:"mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3",children:[t.jsxs("span",{className:"text-[0.78rem] text-[var(--v4-faint)]",children:["Matched Unfoldia world:"," ",t.jsx("strong",{className:"font-semibold text-[var(--v4-ink)]",children:A.productName})]}),t.jsxs(Bn,{href:A.productHref,kind:A.productKind,"data-v4-playground-launch":A.productSlug,className:"v4-btn v4-btn-primary !min-h-[38px] !px-4 !text-[0.83rem]",children:[t.jsx("span",{children:l(A.productAction)}),t.jsx(Tt,{className:"h-3.5 w-3.5","aria-hidden":!0})]})]})]})]})]})]})}export{ia as S};
