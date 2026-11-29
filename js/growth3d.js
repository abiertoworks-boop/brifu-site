/* =========================================================
   BrifuのEQ — 「横成長と縦成長」を立体で見せる図（トップの3Dマップと同じ作り：Three.js r128 + OrbitControls）
   ・床の格子と、横成長（X）・縦成長（Y）の2本の軸
   ・横成長だけの線（床を横へ進む、薄い線）
   ・両方がそろった成長の線（横へ進みながら上へ伸びる、光の粒が流れる）
   ・成長の線から床へ下ろした細い線で、高さ（縦成長）が読める
   ドラッグ・スワイプで回転。画面の外では止まる。動きを減らす設定では自動回転しない。
   ========================================================= */
(function () {
  'use strict';
  var root = document.querySelector('[data-g3d]');
  if (!root || !window.THREE) return;
  var THREE = window.THREE;
  var canvas = root.querySelector('canvas');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(pointer: coarse)').matches;

  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(7.5, 5.2, 11);
  var world = new THREE.Group(); scene.add(world);
  world.position.set(-3, -2.2, 0);

  var CX = new THREE.Color('#5fe0ff'), CY = new THREE.Color('#b9a6ff'), CG = new THREE.Color('#eafcff');
  var addMat = function (c, o) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }); };
  var lineMat = function (c, o) { return new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }); };
  var line = function (pts, m) { var g = new THREE.BufferGeometry().setFromPoints(pts); var l = new THREE.Line(g, m); world.add(l); return l; };
  var V = function (x, y, z) { return new THREE.Vector3(x, y, z); };

  // 床の格子
  var grid = new THREE.GridHelper(9, 18, 0x2f5a9a, 0x1a3466);
  grid.position.set(3.6, 0, 0); grid.material.transparent = true; grid.material.opacity = 0.45; world.add(grid);

  // 軸（太い光の棒＋矢じり）
  function axis(to, color) {
    var dir = to.clone().normalize(), len = to.length();
    var tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 10), addMat(color, 0.9));
    tube.position.copy(to.clone().multiplyScalar(0.5));
    tube.quaternion.setFromUnitVectors(V(0, 1, 0), dir); world.add(tube);
    var head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 16), addMat(color, 0.95));
    head.position.copy(to); head.quaternion.setFromUnitVectors(V(0, 1, 0), dir); world.add(head);
  }
  axis(V(8, 0, 0), CX);
  axis(V(0, 6, 0), CY);

  // 横成長だけの線（床の上を横へ）
  var flat = []; for (var i = 0; i <= 40; i++) flat.push(V(i / 40 * 7.4, 0.02, 0));
  line(flat, lineMat(CX, 0.35));

  // 両方がそろった成長の線
  var curve = new THREE.CatmullRomCurve3([V(0, 0, 0), V(1.6, 0.25, 0.5), V(3.2, 1.1, 0.7), V(4.6, 2.6, 0.4), V(5.8, 4.2, -0.1), V(6.8, 5.4, -0.5)]);
  var tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.06, 10, false), addMat(CG, 0.95));
  world.add(tube);
  var glow = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.2, 10, false), addMat(CX, 0.12));
  world.add(glow);
  // 高さを読むための、床へ下ろす線
  [0.25, 0.45, 0.65, 0.85, 1].forEach(function (t) {
    var p = curve.getPointAt(t);
    line([p, V(p.x, 0, p.z)], lineMat(CY, 0.35));
    var dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), addMat(CG, 1)); dot.position.copy(p); world.add(dot);
  });

  // 成長の線を流れる光の粒
  var pulses = [];
  for (var k = 0; k < 7; k++) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), addMat(0xffffff, 0.9));
    m.userData.o = k / 7; world.add(m); pulses.push(m);
  }

  // 背景の細かな粒
  var N = coarse ? 260 : 520, pos = new Float32Array(N * 3);
  for (var n = 0; n < N; n++) { pos[n * 3] = (Math.random() - 0.3) * 18; pos[n * 3 + 1] = Math.random() * 10 - 2; pos[n * 3 + 2] = (Math.random() - 0.5) * 14; }
  var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  world.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x9defff, size: 0.035, transparent: true, opacity: 0.6, depthWrite: false })));

  // 回転
  var controls = null;
  if (THREE.OrbitControls) {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.target.set(0.4, 0.6, 0);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
    controls.enableZoom = coarse; controls.minDistance = 8; controls.maxDistance = 22;
    controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.6;
    controls.minPolarAngle = 0.25; controls.maxPolarAngle = Math.PI / 2 - 0.02;
    var idle;
    controls.addEventListener('start', function () { clearTimeout(idle); controls.autoRotate = false; root.classList.add('is-touched'); });
    controls.addEventListener('end', function () { idle = setTimeout(function () { controls.autoRotate = !reduce; }, 3500); });
  }

  // 名前（HTML）を立体の位置へ
  var labels = {
    x: { el: root.querySelector('[data-at="x"]'), p: V(8.4, -0.9, 0) },
    y: { el: root.querySelector('[data-at="y"]'), p: V(0, 6.5, 0) },
    g: { el: root.querySelector('[data-at="g"]'), p: curve.getPointAt(1).clone().add(V(0.3, 0.5, 0)) }
  };
  var tmp = new THREE.Vector3();
  function placeLabels() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    Object.keys(labels).forEach(function (k) {
      var L = labels[k]; if (!L.el) return;
      tmp.copy(L.p); world.localToWorld(tmp); tmp.project(camera);
      var lw = L.el.offsetWidth, lh = L.el.offsetHeight;
      var x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
      x = Math.max(lw / 2 + 8, Math.min(w - lw / 2 - 8, x));      // 図の外にはみ出さない
      y = Math.max(lh + 8, Math.min(h - 8, y));
      L.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)';
    });
  }

  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.setLength(w < 600 ? 17 : 13);
    camera.updateProjectionMatrix();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  resize();

  var clock = new THREE.Clock(), raf = 0, running = false;
  function frame() {
    raf = requestAnimationFrame(frame);
    var t = clock.getElapsedTime();
    pulses.forEach(function (m) { var u = (t * 0.16 + m.userData.o) % 1; m.position.copy(curve.getPointAt(u)); m.material.opacity = Math.sin(Math.PI * u) * 0.95; });
    glow.material.opacity = 0.1 + Math.sin(t * 1.6) * 0.03;
    if (controls) controls.update();
    renderer.render(scene, camera);
    placeLabels();
  }
  function start() { if (running) return; running = true; clock.start(); frame(); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }, { rootMargin: '120px' }).observe(root);
  else start();
})();
