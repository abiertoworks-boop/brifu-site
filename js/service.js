/* =========================================================
   株式会社Brifu — 4つの事業（service.html）専用の動き
   ・目的から選ぶ：行にマウスを当てると、行き先の写真がカーソルのそばに浮かぶ
     （マウスのある端末だけ。動きを減らす設定では使わない）
   ========================================================= */
(function () {
  'use strict';
  var list = document.querySelector('[data-hoverimg]');
  var fig = document.querySelector('.svx-float');
  if (!list || !fig) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var img = fig.querySelector('img'), nameB = fig.querySelector('.svx-float__name b'), nameS = fig.querySelector('.svx-float__name small');
  var x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false;
  function loop() {
    x += (tx - x) * 0.14; y += (ty - y) * 0.14;
    fig.style.transform = 'translate3d(' + (x + 40).toFixed(1) + 'px,' + (y - 120).toFixed(1) + 'px,0) scale(' + (on ? 1 : 0.85) + ')';
    raf = (on || Math.abs(tx - x) > 0.5) ? requestAnimationFrame(loop) : 0;
  }
  [].forEach.call(list.querySelectorAll('a[data-img]'), function (a) {
    a.addEventListener('pointerenter', function (e) {
      if (img.getAttribute('src') !== a.getAttribute('data-img')) {
        img.setAttribute('src', a.getAttribute('data-img'));
        // 事業名（縦書き）と、置く側（人物にかからない側）
        var side = a.getAttribute('data-side') || 'r';
        fig.classList.toggle('is-r', side === 'r'); fig.classList.toggle('is-l', side === 'l');
        fig.style.setProperty('--zx', side === 'r' ? '30%' : '70%');           // ズームは人物の側へ寄せる
        fig.style.setProperty('--fc', getComputedStyle(a.parentNode).getPropertyValue('--cl') || '#9defff');
        if (nameB) nameB.textContent = a.getAttribute('data-name') || '';
        if (nameS) nameS.textContent = a.getAttribute('data-no') || '';
        // 写真をゆっくりズームアップ（行が替わるたびに最初から）
        fig.classList.remove('is-zoom'); void fig.offsetWidth; fig.classList.add('is-zoom');
      }
      if (!on) { x = tx = e.clientX; y = ty = e.clientY; }
      on = true; fig.classList.add('is-on'); if (!raf) raf = requestAnimationFrame(loop);
    });
    a.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; });
  });
  list.addEventListener('pointerleave', function () { on = false; fig.classList.remove('is-on'); if (!raf) raf = requestAnimationFrame(loop); });
})();

/* =========================================================
   全体像の4枚のパネル
   ・フォルダ型の枠：浅い段のタブ、角はゆるい曲線。パネルの大きさが変わるたびに形を描き直す
   ・選んだパネルを明るくする：マウスのある端末はマウスを当てたとき、スマホは画面の中央に来たとき
   ========================================================= */
(function () {
  'use strict';
  var links = [].slice.call(document.querySelectorAll('.svx-panel > a'));
  if (!links.length) return;
  var supportsPath = window.CSS && CSS.supports && CSS.supports('clip-path', 'path("M0 0L1 0L1 1Z")');

  // 角をゆるく丸めた多角形の path をつくる
  function rounded(pts, r) {
    var d = '', n = pts.length;
    for (var i = 0; i < n; i++) {
      var p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
      var ra = Math.min(r, Math.hypot(a[0] - p[0], a[1] - p[1]) / 2), rb = Math.min(r, Math.hypot(b[0] - p[0], b[1] - p[1]) / 2);
      var la = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1, lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
      var p1 = [p[0] + (a[0] - p[0]) * ra / la, p[1] + (a[1] - p[1]) * ra / la];
      var p2 = [p[0] + (b[0] - p[0]) * rb / lb, p[1] + (b[1] - p[1]) * rb / lb];
      d += (i ? 'L' : 'M') + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + 'Q' + p[0] + ' ' + p[1] + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d + 'Z';
  }
  function folder(a) {
    var w = a.clientWidth, h = a.clientHeight; if (!w || !h) return;
    var step = 20, tab = Math.min(w * 0.42, 150), slope = 22;        // 段は浅く
    var pts = [[0, 0], [tab, 0], [tab + slope, step], [w, step], [w, h], [0, h]];
    a.style.clipPath = 'path("' + rounded(pts, 16) + '")';
  }
  if (supportsPath) {
    links.forEach(function (a) { a.classList.add('is-folder'); folder(a); });
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(function (es) { es.forEach(function (e) { folder(e.target); }); }); links.forEach(function (a) { ro.observe(a); }); }
    else window.addEventListener('resize', function () { links.forEach(folder); });
  }

  // 選んだパネルを明るく
  var panels = links.map(function (a) { return a.parentNode; });
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) {
    panels.forEach(function (li) {
      li.addEventListener('pointerenter', function () { li.classList.add('is-active'); });
      li.addEventListener('pointerleave', function () { li.classList.remove('is-active'); });
      li.addEventListener('focusin', function () { li.classList.add('is-active'); });
      li.addEventListener('focusout', function () { li.classList.remove('is-active'); });
    });
  } else {
    // スマホ：画面の中央にいちばん近いパネルを1枚だけ明るく
    var ticking = false;
    var pick = function () {
      ticking = false;
      var mid = innerHeight / 2, best = null, bd = Infinity;
      panels.forEach(function (li) {
        var r = li.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < bd) { bd = d; best = li; }
      });
      panels.forEach(function (li) { li.classList.toggle('is-active', li === best && bd < innerHeight * 0.3); });
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(pick); } }, { passive: true });
    pick();
  }
})();
