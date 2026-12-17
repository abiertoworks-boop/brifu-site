/* =========================================================
   BrifuのEQ「05 — TWO WAYS TO GROW」：学ぶほど大きくなる光の球（Three.js r128）
   参考：①ガラスの球の中に星雲が浮かび、右上から光の筋が差す映像
         ②砕けたかけらが、縦の光の軸のまわりを回りながら球の形になる映像
   スクロールで5つの段階を進む。
   01 学びのかけら … 不揃いなかけらが空間に漂う。中心の光はまだ小さい
   02 横成長       … かけらが光の球のまわりに集まり、横の軌道を回りはじめる
   03 縦成長       … 球を一本の光の軸が上下に貫く。球が育つ
   04 統合         … かけらが渦を巻きながら、すべて球の中心へ吸い込まれ、球が輝く
   05 拡がり       … 吸い込まれたかけらが、光の粒になってまわりへ拡散していく
   光の当たり方：右上から差す光の筋と、球そのものの光が光源。
   かけらは光源を向いた面が明るく、裏の面は暗い。球の裏側に回ったかけらは、ガラス越しに暗く見える。
   画面の外では止まる。「動きを減らす」設定では 04（球が輝いた状態）を1枚の絵として表示する。
   ========================================================= */
(function () {
  'use strict';
  var box = document.querySelector('[data-orb]');
  if (!box) return;
  var canvas = box.querySelector('canvas');
  var stages = [].slice.call(box.querySelectorAll('.eqx-orb__stage'));
  var meter = box.querySelector('.eqx-orb__meter b'), pct = box.querySelector('.eqx-orb__pct');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 760px)').matches;
  var THREE = window.THREE;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var mix = function (a, b, t) { return a + (b - a) * t; };

  // 文字の段階は、WebGL がなくても動かす
  var cur = -1;
  function setStage(i) {
    if (i === cur) return; cur = i;
    stages.forEach(function (s, k) { s.classList.toggle('is-on', k === i); s.classList.toggle('is-past', k < i); });
    if (pct) pct.textContent = ('0' + (i + 1)).slice(-2) + ' / 05';
  }
  function progress() {
    var r = box.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
  }
  if (reduce) { box.classList.add('is-static'); setStage(3); }
  if (!THREE) { window.addEventListener('scroll', function () { setStage(Math.min(4, Math.floor(progress() * 5))); }, { passive: true }); return; }

  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) { return; }
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.setClearColor(0x000000, 0);
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  camera.position.set(0, 0.4, 12);
  var world = new THREE.Group(); scene.add(world);

  /* ---------- 光源 ---------- */
  // 右上から差す光の筋の向き（球から光源へ向かう向き）
  var LD = new THREE.Vector3(5, 8, 3).normalize();
  scene.add(new THREE.HemisphereLight(0x2a2f6a, 0x05060f, 0.35));          // 裏の面は暗いまま
  var sun = new THREE.DirectionalLight(0xd9c8ff, 1.5); sun.position.copy(LD).multiplyScalar(10); world.add(sun);
  var orbLight = new THREE.PointLight(0xb08cff, 2, 9, 1.6); world.add(orbLight); // 球そのものの光

  /* ---------- 共通のテクスチャ ---------- */
  function radial(stops) {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(function (s) { grd.addColorStop(s[0], s[1]); });
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }
  var dot = radial([[0, 'rgba(255,255,255,1)'], [.22, 'rgba(255,255,255,.75)'], [.55, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
  // 星雲のガス：いくつもの淡い丸を重ねた、むらのある雲
  function cloudTex(seed) {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d'), rnd = mulberry(seed);
    for (var i = 0; i < 34; i++) {
      var a = rnd() * Math.PI * 2, d = Math.pow(rnd(), 1.4) * 70, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = 18 + rnd() * 52;
      var grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(255,255,255,' + (0.05 + rnd() * 0.12).toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    }
    var m = g.createRadialGradient(128, 128, 60, 128, 128, 128);    // 外側は消す
    m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = m; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rnd = mulberry(7);

  /* ---------- 光の球：ガラスの殻と、中の星雲 ---------- */
  var core = new THREE.Group(); world.add(core);
  var glassMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uL: { value: new THREE.Vector3() }, uB: { value: 0.5 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: [
      'uniform vec3 uL; uniform float uB; varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  float f = 1.0 - max(dot(vN, vV), 0.0);',
      '  float rim = pow(f, 3.0);',
      '  float edge = smoothstep(.86, 1.0, f);',
      '  float lit = pow(max(dot(vN, uL), 0.0), 5.0);',                     // 光の筋が当たる右上が明るい
      '  float spec = pow(max(dot(reflect(-uL, vN), vV), 0.0), 60.0);',       // 小さなハイライト
      '  vec3 c = mix(vec3(.45,.4,1.), vec3(.85,.8,1.), rim) ;',
      '  float a = (.05 + rim * .55 + edge * .5 + lit * .22) * uB + spec * .9;',
      '  gl_FragColor = vec4(c, a);',
      '}'].join('\n')
  });
  var glass = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), glassMat); core.add(glass);

  // 星雲の粒（大きさと色がそれぞれ違う）
  var NB = small ? 900 : 1600;
  var nbPos = new Float32Array(NB * 3), nbCol = new Float32Array(NB * 3), nbSize = new Float32Array(NB), nbTw = new Float32Array(NB);
  var palette = [new THREE.Color('#b45cff'), new THREE.Color('#7a5cff'), new THREE.Color('#4fb8ff'), new THREE.Color('#e070ff'), new THREE.Color('#ffffff')];
  var gauss = function () { return (rnd() + rnd() + rnd() - 1.5) / 1.5; };
  for (var i = 0; i < NB; i++) {
    var v = new THREE.Vector3(), kind = rnd();
    if (kind < 0.45) v.set(gauss(), gauss() * 0.8, gauss()).multiplyScalar(0.45);              // 中心のかたまり
    else if (kind < 0.85) {                                                                         // うずを巻く筋
      var arm = Math.floor(rnd() * 3), t = rnd(), ang = arm * 2.1 + t * 3.2;
      v.set(Math.cos(ang) * t * 0.85, (rnd() - .5) * 0.35 + Math.sin(ang * 1.7) * 0.18, Math.sin(ang) * t * 0.85);
      v.add(new THREE.Vector3(gauss(), gauss(), gauss()).multiplyScalar(0.08));
    } else v.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(Math.cbrt(rnd()) * 0.9); // 散らばる星
    if (v.length() > 0.9) v.setLength(0.9 * rnd());
    nbPos[i * 3] = v.x; nbPos[i * 3 + 1] = v.y; nbPos[i * 3 + 2] = v.z;
    var c = palette[Math.floor(rnd() * (kind > 0.85 ? 5 : 4))];
    nbCol[i * 3] = c.r; nbCol[i * 3 + 1] = c.g; nbCol[i * 3 + 2] = c.b;
    nbSize[i] = rnd() < 0.04 ? 2.2 + rnd() * 2 : 0.45 + rnd() * 1.1;
    nbTw[i] = rnd() * 6.28;
  }
  var nbGeo = new THREE.BufferGeometry();
  nbGeo.setAttribute('position', new THREE.BufferAttribute(nbPos, 3));
  nbGeo.setAttribute('color', new THREE.BufferAttribute(nbCol, 3));
  nbGeo.setAttribute('aSize', new THREE.BufferAttribute(nbSize, 1));
  nbGeo.setAttribute('aTw', new THREE.BufferAttribute(nbTw, 1));
  var nbMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: { uS: { value: 1 }, uT: { value: 0 }, uB: { value: 0.5 }, uMap: { value: dot } },
    vertexShader: 'attribute float aSize; attribute float aTw; uniform float uS; uniform float uT; varying vec3 vC; varying float vA; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); vA=.55+.45*sin(uT*1.6+aTw); gl_PointSize=aSize*uS*(10./-mv.z); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform sampler2D uMap; uniform float uB; varying vec3 vC; varying float vA; void main(){ vec4 t=texture2D(uMap,gl_PointCoord); gl_FragColor=vec4(vC, t.a*vA*uB); }'
  });
  var nebula = new THREE.Points(nbGeo, nbMat); core.add(nebula);

  // 星雲のガス（紫・青・桃）と、中心の光
  var gases = [];
  [['#7d4dff', 0.0, 1.5, 11], ['#3f7bff', 0.9, 1.3, 23], ['#d45bff', 2.1, 1.2, 37], ['#5fd0ff', 3.6, 0.95, 51]].forEach(function (g) {
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex(g[3]), color: g[0], transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(g[2]); s.material.rotation = g[1]; s.userData.r = g[1]; core.add(s); gases.push(s);
  });
  var heart = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xe8dcff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  heart.scale.setScalar(0.4); core.add(heart);
  var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0x6f5cff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.setScalar(4.2); core.add(halo);

  /* ---------- 右上から差す光の筋 ---------- */
  var beamH = 26;
  var beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uA: { value: 0.15 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vY=uv.y; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform float uA; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float face=pow(abs(dot(vN,vV)),2.2); float len=smoothstep(.0,.28,vY)*(1.-smoothstep(.8,1.,vY)); gl_FragColor=vec4(vec3(.62,.55,1.), face*len*uA); }'
  });
  var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 2.3, beamH, 48, 1, true), beamMat);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), LD);
  beam.position.copy(LD).multiplyScalar(beamH / 2 - 4);
  beam.renderOrder = 5; world.add(beam);

  /* ---------- 縦の光の軸（縦成長）：芯・にじみ・流れる光・端は消える ---------- */
  var axisMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uOn: { value: 0 }, uT: { value: 0 }, uW: { value: 1 } },
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: [
      'uniform float uOn; uniform float uT; uniform float uW; varying vec2 vU;',
      'void main(){',
      '  float x = (vU.x - .5) * uW;',
      '  float y = vU.y;',
      '  float reveal = 1. - smoothstep(uOn * .5 - .04, uOn * .5, abs(y - .5));',   // 中心から上下へ伸びる
      '  float ends = smoothstep(0., .22, y) * smoothstep(1., .78, y);',
      '  float core = exp(-pow(x / .010, 2.));',
      '  float glow = exp(-pow(x / .09, 2.)) * .32 + exp(-pow(x / .34, 2.)) * .08;',
      '  float run = 0.;',
      '  for (int k = 0; k < 3; k++) { float p = fract(uT * .09 + float(k) / 3.); run += exp(-pow((y - p) / .035, 2.)); }',
      '  vec3 col = mix(vec3(.55,.75,1.), vec3(1.), core);',
      '  float a = (core * (.85 + run * .6) + glow * (1. + run * 1.4)) * ends * reveal;',
      '  gl_FragColor = vec4(col, a);',
      '}'].join('\n')
  });
  var axis = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), axisMat); axis.renderOrder = 4; scene.add(axis);

  /* ---------- 不揃いなかけら：形の違う6種類。数は少なめ ---------- */
  function chipGeo(seed) {
    var r = mulberry(seed);
    var g = r() < 0.5 ? new THREE.IcosahedronGeometry(1, 0) : new THREE.DodecahedronGeometry(1, 0);
    var pos = g.attributes.position, seen = {};
    var sx = 0.8 + r() * 0.5, sy = 0.35 + r() * 0.35, sz = 0.6 + r() * 0.5;          // 平たい破片
    for (var i = 0; i < pos.count; i++) {
      var k = pos.getX(i).toFixed(3) + ',' + pos.getY(i).toFixed(3) + ',' + pos.getZ(i).toFixed(3);
      if (!seen[k]) seen[k] = 0.62 + r() * 0.6;                                        // 頂点ごとにでこぼこ
      var j = seen[k];
      pos.setXYZ(i, pos.getX(i) * sx * j, pos.getY(i) * sy * j, pos.getZ(i) * sz * j);
    }
    g.computeVertexNormals(); return g;
  }
  var shardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.34, metalness: 0.18, flatShading: true, emissive: 0x070a22 });
  var TYPES = 6, N = small ? 120 : 210, per = Math.ceil(N / TYPES), meshes = [], shards = [];
  for (var m = 0; m < TYPES; m++) {
    var im = new THREE.InstancedMesh(chipGeo(101 + m * 17), shardMat, per);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); world.add(im); meshes.push(im);
  }
  var col = new THREE.Color();
  for (var n = 0; n < TYPES * per; n++) {
    var u = 0.06 + rnd() * 0.88;
    var sd = {
      mesh: meshes[n % TYPES], idx: Math.floor(n / TYPES),
      A: new THREE.Vector3((rnd() - .5) * 22, (rnd() - .5) * 12, (rnd() - .5) * 12 - 1),      // 01 漂う位置
      th: rnd() * Math.PI * 2,                                                                // 軌道の角度
      w: 0.16 + rnd() * 0.2,                                                                   // 回る速さ
      phB: Math.PI / 2 + (rnd() - .5) * 0.42,                                                 // 02 横の軌道
      phS: Math.acos(1 - 2 * u),                                                              // 04 殻の上の位置
      rB: rnd(), rS: rnd(), rD: rnd(),
      size: 0.1 + Math.pow(rnd(), 1.8) * 0.17,
      spin: new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(1.4),
      rot: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6),
      base: new THREE.Color().setHSL(0.62 + rnd() * 0.13, 0.75, 0.5 + rnd() * 0.2)
    };
    shards.push(sd);
    sd.mesh.setColorAt(sd.idx, sd.base);
  }
  meshes.forEach(function (im) { if (im.instanceColor) { im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.instanceColor.needsUpdate = true; } });

  /* ---------- 05 拡がり：球から外へ拡散する光の粒 ---------- */
  var NP = small ? 700 : 1500;
  var pDir = new Float32Array(NP * 3), pDist = new Float32Array(NP), pSize = new Float32Array(NP), pPh = new Float32Array(NP), pCol = new Float32Array(NP * 3);
  var pPal = [new THREE.Color('#d9c8ff'), new THREE.Color('#9fdcff'), new THREE.Color('#ffffff'), new THREE.Color('#e9a6ff'), new THREE.Color('#7f9cff')];
  for (var q = 0; q < NP; q++) {
    var dv = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize();
    pDir[q * 3] = dv.x; pDir[q * 3 + 1] = dv.y * 0.85; pDir[q * 3 + 2] = dv.z;
    pDist[q] = 2.5 + Math.pow(rnd(), 0.8) * 11;
    pSize[q] = rnd() < 0.06 ? 2.4 + rnd() * 2 : 0.7 + rnd() * 1.3;
    pPh[q] = rnd();
    var pc = pPal[Math.floor(rnd() * pPal.length)]; pCol[q * 3] = pc.r; pCol[q * 3 + 1] = pc.g; pCol[q * 3 + 2] = pc.b;
  }
  var pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pDir, 3));
  pGeo.setAttribute('aDist', new THREE.BufferAttribute(pDist, 1));
  pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1));
  pGeo.setAttribute('aPh', new THREE.BufferAttribute(pPh, 1));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  var pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: { uR: { value: 1 }, uS: { value: 0 }, uT: { value: 0 }, uPx: { value: 1 }, uMap: { value: dot } },
    vertexShader: [
      'attribute float aDist; attribute float aSize; attribute float aPh; uniform float uR; uniform float uS; uniform float uT; uniform float uPx;',
      'varying vec3 vC; varying float vA;',
      'void main(){',
      '  vC = color;',
      '  float drift = fract(uT * .04 + aPh) * .8 * uS;',                          // ゆっくり流れ続ける
      '  float d = uR * .95 + uS * aDist + drift;',
      '  float a = uT * .03 * (aPh - .5);',
      '  vec3 p = position * d; p = vec3(p.x * cos(a) - p.z * sin(a), p.y + uS * .4 * (aPh - .5), p.x * sin(a) + p.z * cos(a));',
      '  vec4 mv = modelViewMatrix * vec4(p, 1.);',
      '  vA = smoothstep(0., .08, uS) * (1. - .55 * uS * smoothstep(.0, 1., aDist / 13.)) * (.6 + .4 * sin(uT * 2. + aPh * 40.));',
      '  gl_PointSize = aSize * uPx * (10. / -mv.z);',
      '  gl_Position = projectionMatrix * mv;',
      '}'].join('\n'),
    fragmentShader: 'uniform sampler2D uMap; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vC, t.a * vA); }'
  });
  var sparks = new THREE.Points(pGeo, pMat); sparks.frustumCulled = false; world.add(sparks);
  // 04 の終わりに、球が一度強く輝く光
  var flashS = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xf2ecff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  world.add(flashS);

  /* ---------- 光の波（05）と背景の星 ---------- */
  var waves = [];
  for (var w = 0; w < 3; w++) {
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 180),
      new THREE.MeshBasicMaterial({ color: 0xc9b8ff, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; ring.userData.o = w / 3; world.add(ring); waves.push(ring);
  }
  var SN = small ? 450 : 1000, sp = new Float32Array(SN * 3);
  for (var k = 0; k < SN; k++) { sp[k * 3] = (rnd() - .5) * 70; sp[k * 3 + 1] = (rnd() - .5) * 40; sp[k * 3 + 2] = -rnd() * 50 + 4; }
  var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  var stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xa9b8ff, size: 0.06, map: dot, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(stars);

  /* ---------- 大きさ・位置 ---------- */
  var viewH = 1;
  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; viewH = h;
    camera.position.z = w < 760 ? 16 : 12;
    world.position.x = w < 760 ? 0 : 2.7;     // PC は文字が左なので、球を右へ
    world.position.y = w < 760 ? (h / w < 1.9 ? 2.6 : 1.7) : 0;   // 縦の短いスマホでは、下の文字と重ならないよう少し上へ
    camera.updateProjectionMatrix();
    if (reduce) draw(0);
  }

  var M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), O = new THREE.Vector3();
  var V = new THREE.Vector3(), Cc = new THREE.Vector3(), Lv = new THREE.Vector3(), E = new THREE.Euler();
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduce) window.addEventListener('pointermove', function (e) { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; }, { passive: true });

  function draw(t) {
    var p = reduce ? 0.79 : progress();
    var s = p * 5;
    if (!reduce) setStage(Math.min(4, Math.floor(s * 0.999)));
    if (meter) meter.style.transform = 'scaleX(' + Math.max(0.04, p).toFixed(3) + ')';

    var gather = ease((s - 0.55) / 0.9);     // 漂う → 横の軌道
    var axisOn = ease((s - 1.7) / 0.8);      // 縦の軸
    var absorb = ease((s - 2.85) / 0.95);    // 04：かけらが球の中心へ吸い込まれる
    var burst = ease((s - 4.0) / 0.95);      // 05：光の粒になって拡散する
    var flash = Math.exp(-Math.pow((s - 3.82) / 0.2, 2));   // 吸い込み終わりの輝き
    var R = 0.42 + ease(s / 3.8) * 0.58 + absorb * 0.16 + burst * 0.04;   // 学ぶほど、吸い込むほど大きくなる
    var bright = Math.min(1.25, 0.45 + ease(s / 3.8) * 0.35 + absorb * 0.4 + flash * 0.25);

    // 視点の動き（ゆっくり）
    mouse.x += (mouse.tx - mouse.x) * 0.04; mouse.y += (mouse.ty - mouse.y) * 0.04;
    world.rotation.set(0.2 + mouse.y * 0.12, mouse.x * 0.3 + Math.sin(t * 0.1) * 0.08, 0);
    world.updateMatrixWorld(); camera.updateMatrixWorld();

    // 光の球
    core.scale.setScalar(R * (1 + Math.sin(t * 1.3) * 0.012));
    nebula.rotation.y = t * 0.06; nebula.rotation.x = Math.sin(t * 0.05) * 0.2;
    nbMat.uniforms.uT.value = t; nbMat.uniforms.uB.value = bright * 0.78;
    nbMat.uniforms.uS.value = R * DPR * (viewH / 900) * 9;
    gases.forEach(function (g, i) { g.material.rotation = g.userData.r + t * (0.03 + i * 0.012) * (i % 2 ? -1 : 1); g.material.opacity = 0.2 + bright * 0.26; });
    heart.material.opacity = 0.2 + bright * 0.25;
    halo.material.opacity = 0.12 + bright * 0.16 + flash * 0.35 + burst * 0.06;
    heart.scale.setScalar(0.4 + absorb * 0.25 + flash * 0.9);
    flashS.scale.setScalar(R * (3 + flash * 5)); flashS.material.opacity = flash * 0.55 + absorb * 0.12 * (1 - burst);
    pMat.uniforms.uR.value = R; pMat.uniforms.uS.value = burst; pMat.uniforms.uT.value = t; pMat.uniforms.uPx.value = DPR * (viewH / 900) * 9;
    Lv.copy(LD).transformDirection(world.matrixWorld).transformDirection(camera.matrixWorldInverse);
    glassMat.uniforms.uL.value.copy(Lv); glassMat.uniforms.uB.value = 0.6 + bright * 0.5;
    orbLight.intensity = 0.8 + bright * 2.6; orbLight.distance = 5 + R * 7;
    beamMat.uniforms.uA.value = 0.09 + bright * 0.12;

    // 縦の光の軸
    var L = R * 2 + 9 + burst * 5;
    axis.position.set(world.position.x, world.position.y, 0);
    axis.scale.set(1, L, 1);
    axisMat.uniforms.uOn.value = axisOn; axisMat.uniforms.uT.value = t;

    // 球の中心（カメラから見た位置）と見かけの大きさ：裏に回ったかけらを暗くするのに使う
    Cc.set(0, 0, 0).applyMatrix4(world.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    var cLen = Cc.length(), angR = Math.asin(Math.min(0.99, R / cLen));

    for (var i = 0; i < shards.length; i++) {
      var d = shards[i];
      // 吸い込まれるかけらは、それぞれ少しずつ時間をずらして、渦を巻きながら中心へ
      var ab = ease((absorb - d.rD * 0.35) / 0.65);
      var th = d.th + t * d.w * (1 + gather * 0.5) + ab * (2.6 + d.rS * 2.2);
      var ph = mix(d.phB, d.phS, ease(ab * 1.4));
      var r = mix(R * 1.9 + 0.5 + d.rB * 0.9, 0, ab);
      O.set(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
      P.copy(d.A); P.x += Math.sin(t * 0.21 + i) * 0.35; P.y += Math.cos(t * 0.17 + i * 1.3) * 0.25;
      P.lerp(O, gather);
      E.set(d.rot.x + t * d.spin.x, d.rot.y + t * d.spin.y, d.rot.z + t * d.spin.z); Q.setFromEuler(E);
      var sc = d.size * clamp((r - R * 0.55) / (R * 0.6), 0, 1); S.set(sc, sc, sc);   // 球の中に入ると消える
      M.compose(P, Q, S); d.mesh.setMatrixAt(d.idx, M);

      // ガラスの球の裏側に回ったら暗く（ガラス越しに見える）
      V.copy(P).applyMatrix4(world.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      var dim = 1;
      if (V.z < Cc.z) {
        var ang = V.angleTo(Cc);
        dim = mix(0.16, 1, ease((ang - angR * 0.82) / (angR * 0.22)));
      }
      d.mesh.setColorAt(d.idx, col.copy(d.base).multiplyScalar(dim * (1 + ab * 0.9)));   // 近づくほど明るく
    }
    meshes.forEach(function (im) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });

    waves.forEach(function (rg) {
      var u = (t * 0.22 + rg.userData.o) % 1;
      rg.scale.setScalar(R * 1.8 + u * 6.5); rg.material.opacity = burst * (1 - u) * 0.5;
    });
    stars.rotation.y = t * 0.008;
    renderer.render(scene, camera);
  }

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize); resize();

  if (reduce) { draw(0); return; }        // 動きを減らす設定：1枚の絵として表示
  var clock = new THREE.Clock(), raf = 0, on = false;
  function frame() { raf = requestAnimationFrame(frame); draw(clock.getElapsedTime()); }
  function start() { if (!on) { on = true; clock.start(); frame(); } }
  function stop() { on = false; cancelAnimationFrame(raf); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }, { rootMargin: '100px' }).observe(box);
  else start();
})();
