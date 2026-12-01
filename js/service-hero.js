/* =========================================================
   4つの事業（service.html）のヒーロー背景
   トップの背景（紺のグラデーション＋光の写真＋光の粒の奥行き＋細い光の輪）の別バージョン。
   ・奥行きのある光の粒（トップと同じ作り。色は少し落ち着かせる）
   ・中心の細い線の多面体のまわりを、4つの事業の色の輪が傾いて回る
   ・それぞれの輪の上を、事業の色の光の点がゆっくり進む（4つの領域）
   画面の外では止まる。「動きを減らす」設定では1枚の絵として表示する。
   ========================================================= */
(function () {
  'use strict';
  var canvas = document.getElementById('svx-hero-canvas');
  if (!canvas || !window.THREE) return;
  var THREE = window.THREE;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 760px)').matches;
  var hero = canvas.closest('.svx-hero');

  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x061033, 0.04);
  var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.set(0, 0, 15);

  var dot = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,.6)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();

  // 光の粒の奥行き（トップと同じ作り）
  var N = small ? 800 : 1800, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  var palette = [new THREE.Color(0x5fe0ff), new THREE.Color(0x2f7bff), new THREE.Color(0xffffff), new THREE.Color(0x9a8cff)];
  for (var i = 0; i < N; i++) {
    var r = 6 + Math.random() * 18, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th) * 1.6; pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.9; pos[i * 3 + 2] = r * Math.cos(ph) - 6;
    var m = Math.random(), c = m < 0.12 ? palette[2] : m < 0.55 ? palette[0] : m < 0.85 ? palette[1] : palette[3];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  var points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.2, map: dot, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(points);

  // 中心の多面体と、4つの事業の色の輪
  var hub = new THREE.Group(); scene.add(hub);
  var core = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), new THREE.MeshBasicMaterial({ color: 0x9defff, wireframe: true, transparent: true, opacity: 0.16 }));
  hub.add(core);
  var AREAS = [0x5fd3ea, 0xb6a5ff, 0x57d69b, 0xf1b273];             // Academy / Humanity / EQTM / Nexus
  var rings = AREAS.map(function (hex, k) {
    var g = new THREE.Group();
    g.rotation.set(Math.PI / 2 + (k - 1.5) * 0.36, k * 0.8, (k % 2 ? -1 : 1) * 0.25);
    var R = 4.2 + k * 1.05;
    g.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 6, 200), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.38 })));
    var head = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: hex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    head.scale.setScalar(0.75); g.add(head);
    var trail = [];
    for (var j = 1; j <= 10; j++) {                                   // 光の点のあとに続く、小さくなる粒
      var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: hex, transparent: true, opacity: 0.55 * (1 - j / 11), blending: THREE.AdditiveBlending, depthWrite: false }));
      s.scale.setScalar(0.5 * (1 - j / 12)); g.add(s); trail.push(s);
    }
    hub.add(g);
    return { g: g, R: R, head: head, trail: trail, speed: 0.16 + k * 0.035, off: k * 1.4 };
  });

  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduce) window.addEventListener('pointermove', function (e) { mouse.tx = (e.clientX / innerWidth - 0.5) * 2; mouse.ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });

  function resize() {
    var w = hero.clientWidth, h = hero.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    hub.position.set(w < 760 ? 1.5 : 6.2, w < 760 ? 3.2 : 0.6, -3);        // 文字は左下なので、輪は右へ
    hub.scale.setScalar(w < 760 ? 0.62 : 1);
    if (reduce) draw(8);
  }

  function draw(t) {
    mouse.x += (mouse.tx - mouse.x) * 0.04; mouse.y += (mouse.ty - mouse.y) * 0.04;
    points.rotation.y = t * 0.025 + mouse.x * 0.12;
    points.rotation.x = Math.sin(t * 0.07) * 0.07 + mouse.y * 0.08;
    core.rotation.set(t * 0.06, t * 0.09, 0);
    hub.rotation.y = mouse.x * 0.18; hub.rotation.x = mouse.y * 0.12;
    rings.forEach(function (o) {
      var a = o.off + t * o.speed;
      o.head.position.set(Math.cos(a) * o.R, Math.sin(a) * o.R, 0);
      o.trail.forEach(function (s, j) { var b = a - (j + 1) * 0.045; s.position.set(Math.cos(b) * o.R, Math.sin(b) * o.R, 0); });
    });
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', resize); resize();
  if (reduce) { draw(8); return; }
  var clock = new THREE.Clock(), raf = 0, on = false;
  function frame() { raf = requestAnimationFrame(frame); draw(clock.getElapsedTime()); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
    if (es[0].isIntersecting && !on) { on = true; frame(); } else if (!es[0].isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
  }).observe(hero);
  else frame();
})();
