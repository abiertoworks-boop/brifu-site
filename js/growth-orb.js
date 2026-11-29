/* =========================================================
   BrifuのEQ「05 — TWO WAYS TO GROW」：学ぶほど大きくなる光の球（Three.js r128）
   スクロールで5つの段階を進む。参考：扉が砕けて結晶のかけらになり、光の軸のまわりで球になる映像。
   01 学びのかけら … 結晶のかけらが空間にばらばらに漂う。中心の光はまだ小さい
   02 横成長       … かけらが中心のまわりに集まり、横に回る帯になる
   03 縦成長       … 中心を一本の光の軸が上下に貫く。光が強くなる
   04 統合         … かけらが球の殻になり、中の光が大きく育つ
   05 拡がり       … 殻がほどけて外へ広がり、光の波がまわりへ伝わる
   画面の外では止まる。「動きを減らす」設定では 04 の状態で止めて表示する。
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x030716, 0.045);
  var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  camera.position.set(0, 0.6, 12);
  var world = new THREE.Group(); scene.add(world);

  // 光源：結晶の面が青と紫に光る
  scene.add(new THREE.AmbientLight(0x1a2450, 1.0));
  var keyL = new THREE.PointLight(0x9fdcff, 2.4, 30); world.add(keyL);           // 中心の光（育つ）
  var rim1 = new THREE.DirectionalLight(0x6a5cff, 0.9); rim1.position.set(-6, 4, -3); scene.add(rim1);
  var rim2 = new THREE.DirectionalLight(0x3fb8ff, 0.7); rim2.position.set(6, -3, 4); scene.add(rim2);

  // ぼかした丸（光の芯・波・粒に使う）
  var dot = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(.25, 'rgba(255,255,255,.7)');
    grd.addColorStop(.6, 'rgba(255,255,255,.12)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  })();
  var glow = function (color, size, op) {
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.set(size, size, 1); return s;
  };

  // 中心の光の球（芯・ガラスの殻・外の光）
  var core = new THREE.Group(); world.add(core);
  var coreMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uP: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform float uP; uniform float uT; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.-abs(dot(vN,vV)),2.2); vec3 c=mix(vec3(.55,.85,1.),vec3(.75,.7,1.),.5+.5*sin(uT*.6)); gl_FragColor=vec4(c*(.6+f), (f*1.2+.18)*(.35+uP*.65)); }'
  }));
  var coreGlow = glow(0xbfe9ff, 6, 0.6), coreHot = glow(0xffffff, 2.2, 0.9);
  core.add(coreMesh, coreGlow, coreHot);

  // 光の軸（縦成長）
  var axisMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  var axis = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 8), axisMat); world.add(axis);
  var axisGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); world.add(axisGlow);

  // 横成長の帯（集まったかけらの軌道）
  var belt = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.006, 6, 220),
    new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  belt.rotation.x = Math.PI / 2; world.add(belt);

  // 結晶のかけら（InstancedMesh）
  var N = small ? 260 : 520;
  var geo = new THREE.TetrahedronGeometry(0.16, 0);
  var mat = new THREE.MeshPhongMaterial({ color: 0x3a5cff, emissive: 0x18206a, specular: 0xbfe6ff, shininess: 90, flatShading: true, transparent: true, opacity: 0.95 });
  var shards = new THREE.InstancedMesh(geo, mat, N); world.add(shards);
  var col = new THREE.Color();
  var A = [], B = [], C = [], D = [], spin = [], scl = [];
  var golden = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < N; i++) {
    // 01 ばらばら
    A.push(new THREE.Vector3((Math.random() - .5) * 26, (Math.random() - .5) * 14, (Math.random() - .5) * 16 - 2));
    // 02 横の帯
    var a = Math.random() * Math.PI * 2, r = 2.7 + Math.random() * 0.9;
    B.push(new THREE.Vector3(Math.cos(a) * r, (Math.random() - .5) * 0.5, Math.sin(a) * r));
    // 04 球の殻（等間隔に）
    var y = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - y * y), th = golden * i;
    C.push(new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr).multiplyScalar(2.25 + Math.random() * 0.18));
    // 05 外へ広がる
    D.push(C[i].clone().normalize().multiplyScalar(7 + Math.random() * 7));
    spin.push(new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(1.6));
    scl.push(0.55 + Math.random() * 1.1);
    col.setHSL(0.6 + Math.random() * 0.12, 0.85, 0.45 + Math.random() * 0.25); shards.setColorAt(i, col);
  }
  if (shards.instanceColor) shards.instanceColor.needsUpdate = true;

  // 光の波（05 で外へ伝わる）
  var waves = [];
  for (var w = 0; w < 3; w++) {
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 160),
      new THREE.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.userData.o = w / 3; world.add(ring); waves.push(ring);
  }

  // 背景の星と、上から差す光の筋（深い海／宇宙の奥行き）
  var SN = small ? 500 : 1200, sp = new Float32Array(SN * 3);
  for (var k = 0; k < SN; k++) { sp[k * 3] = (Math.random() - .5) * 70; sp[k * 3 + 1] = (Math.random() - .5) * 40; sp[k * 3 + 2] = -Math.random() * 50 + 6; }
  var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  var stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x9fc8ff, size: 0.06, map: dot, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(stars);

  var M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3(), T = new THREE.Vector3();
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', function (e) { mouse.tx = (e.clientX / innerWidth - .5); mouse.ty = (e.clientY / innerHeight - .5); }, { passive: true });

  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.z = w < 760 ? 17 : 12;
    world.position.x = w < 760 ? 0 : 2.6;   // PC は文字が左なので、球を右へ
    world.position.y = w < 760 ? 1.6 : 0;
    camera.updateProjectionMatrix();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize); resize();

  var clock = new THREE.Clock(), raf = 0, on = false;
  function frame() {
    raf = requestAnimationFrame(frame);
    var t = clock.getElapsedTime();
    var p = reduce ? 0.68 : progress();              // 0〜1
    var s = p * 5;                                     // 0〜5
    if (!reduce) setStage(Math.min(4, Math.floor(s * 0.999)));
    if (meter) meter.style.transform = 'scaleX(' + Math.max(0.04, p).toFixed(3) + ')';

    // 段階ごとの重み
    var gather = ease((s - 0.6) / 0.9);    // ばらばら → 帯
    var shell = ease((s - 2.55) / 0.9);    // 帯 → 殻
    var burst = ease((s - 4.05) / 0.85);   // 殻 → 広がる
    var axisOn = ease((s - 1.8) / 0.7);
    var grow = 0.16 + ease(s / 4.2) * 1.15 + burst * 0.35;   // 学ぶほど大きくなる

    for (var i = 0; i < N; i++) {
      P.copy(A[i]).lerp(B[i], gather);
      T.copy(C[i]); P.lerp(T, shell);
      P.lerp(D[i], burst);
      var orbit = t * (0.12 + gather * 0.25 - shell * 0.2);
      var c = Math.cos(orbit), sn = Math.sin(orbit), x = P.x * c - P.z * sn, z = P.x * sn + P.z * c; P.x = x; P.z = z;
      P.y += Math.sin(t * 0.7 + i) * 0.08 * (1 - shell);
      E.set(t * spin[i].x, t * spin[i].y, t * spin[i].z); Q.setFromEuler(E);
      var sc = scl[i] * (1 - burst * 0.5); S.set(sc, sc, sc);
      M.compose(P, Q, S); shards.setMatrixAt(i, M);
    }
    shards.instanceMatrix.needsUpdate = true;
    mat.opacity = 0.95 - burst * 0.55;

    core.scale.setScalar(grow * (1 + Math.sin(t * 1.8) * 0.03));
    coreMesh.material.uniforms.uP.value = clamp(s / 4, 0, 1); coreMesh.material.uniforms.uT.value = t;
    coreGlow.material.opacity = 0.25 + clamp(s / 4, 0, 1) * 0.55 + burst * 0.2;
    coreHot.material.opacity = 0.55 + axisOn * 0.35;
    keyL.intensity = 1.2 + s * 0.7;

    var L = axisOn * (9 + burst * 8);
    axis.scale.set(1, Math.max(0.001, L), 1); axisGlow.scale.set(1 + burst, Math.max(0.001, L), 1 + burst);
    axisMat.opacity = axisOn * 0.95; axisGlow.material.opacity = axisOn * 0.16;

    belt.material.opacity = gather * (1 - shell) * 0.55;
    belt.rotation.z = t * 0.2;

    waves.forEach(function (rg) {
      var u = (t * 0.28 + rg.userData.o) % 1;
      rg.scale.setScalar(2.4 + u * 11); rg.material.opacity = burst * (1 - u) * 0.6;
      rg.rotation.x = Math.PI / 2 - 0.35;
    });

    stars.rotation.y = t * 0.01;
    mouse.x += (mouse.tx - mouse.x) * 0.04; mouse.y += (mouse.ty - mouse.y) * 0.04;
    world.rotation.y = mouse.x * 0.5 + Math.sin(t * 0.15) * 0.15;
    world.rotation.x = mouse.y * 0.25 + 0.12 - shell * 0.08;
    renderer.render(scene, camera);
  }
  function start() { if (!on) { on = true; clock.start(); frame(); } }
  function stop() { on = false; cancelAnimationFrame(raf); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }, { rootMargin: '100px' }).observe(box);
  else start();
})();
