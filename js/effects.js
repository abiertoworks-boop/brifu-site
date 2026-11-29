/* =========================================================
   株式会社Brifu — 動きの部品（DESIGN_RULES.md 第2章の「動きの語彙」）
   どのページでも、HTMLに data 属性を付けるだけで使える。
   ・カウントアップ        data-count="2000" data-suffix="+"（事実の数字だけ）
   ・ラインドロー          <svg data-draw> の中の path / line / circle が順に描かれる
   ・テキストスクランブル  data-scramble="置き換わったあとの言葉"
   ・マグネットボタン      data-magnetic（マウスの端末だけ。スマホでは動かない）
   ・3Dチルト              data-tilt（マウスの端末だけ。最大6度）
   ・テキストリビール      .tr（中の .tr-line が1行ずつ下からせり上がる）
   動きを減らす設定（prefers-reduced-motion）のときは、どれも最終状態をそのまま表示する。
   ========================================================= */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;
  root.classList.add('fx');
  if (reduce) root.classList.add('fx-reduce');

  // 画面に入ったら一度だけ呼ぶ
  function onEnter(els, fn, margin) {
    els = [].slice.call(els);
    if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (el) { fn(el, true); }); return; }
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        fn(en.target, false);
      });
    }, { rootMargin: margin || '0px 0px -12% 0px', threshold: 0.15 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- カウントアップ ---------- */
  var fmt = function (n) { return Math.round(n).toLocaleString('ja-JP'); };
  // 画面に入るまでは0にしておく（JSが動かない環境では、HTMLに書いた最終の数字がそのまま見える）
  if (!reduce) [].forEach.call(document.querySelectorAll('[data-count]'), function (el) { el.textContent = '0' + (el.getAttribute('data-suffix') || ''); });
  onEnter(document.querySelectorAll('[data-count]'), function (el, instant) {
    var to = parseFloat(el.getAttribute('data-count')) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    if (instant) { el.textContent = fmt(to) + suffix; return; }
    var t0 = performance.now(), dur = 1600;
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(2, -10 * p);              // 最初は速く、最後はゆっくり止まる
      el.textContent = fmt(to * (p === 1 ? 1 : e)) + suffix;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  });

  /* ---------- ラインドロー ---------- */
  onEnter(document.querySelectorAll('svg[data-draw]'), function (svg, instant) {
    var parts = svg.querySelectorAll('path, line, polyline, circle');
    [].forEach.call(parts, function (el, i) {
      if (!el.getTotalLength) return;
      var len = el.getTotalLength();
      el.style.strokeDasharray = len;
      el.style.strokeDashoffset = instant ? 0 : len;
      if (instant) return;
      el.getBoundingClientRect();                     // 初期位置を確定させてから動かす
      el.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(.65,0,.35,1) ' + (i * 0.18) + 's';
      el.style.strokeDashoffset = 0;
    });
    svg.classList.add('is-drawn');
  });

  /* ---------- テキストスクランブル ---------- */
  var GLYPHS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ感情認識行動選択';
  onEnter(document.querySelectorAll('[data-scramble]'), function (el, instant) {
    var to = el.getAttribute('data-scramble');
    if (instant) { el.textContent = to; el.classList.add('is-done'); return; }
    var from = el.textContent, len = Math.max(from.length, to.length), frame = 0, total = 38;
    setTimeout(function tick() {
      frame++;
      var out = '';
      for (var i = 0; i < len; i++) {
        var settleAt = Math.floor(total * (i + 1) / len);       // 左の文字から順にそろう
        if (frame >= settleAt) out += to[i] || '';
        else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (frame < total) requestAnimationFrame(tick);
      else { el.textContent = to; el.classList.add('is-done'); }
    }, 700);
  }, '0px 0px -25% 0px');

  /* ---------- テキストリビール ---------- */
  onEnter(document.querySelectorAll('.tr, .eqx-four--flow'), function (el) { el.classList.add('is-in'); });

  /* ---------- マグネットボタン／3Dチルト（マウスの端末だけ） ---------- */
  if (fine && !reduce) {
    [].forEach.call(document.querySelectorAll('[data-magnetic]'), function (el) {
      var max = 8;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'translate(' + (x * max * 2).toFixed(1) + 'px,' + (y * max).toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
    [].forEach.call(document.querySelectorAll('[data-tilt]'), function (el) {
      var max = 6;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateX(' + (-y * max).toFixed(2) + 'deg) rotateY(' + (x * max).toFixed(2) + 'deg)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }
})();

/* ---------- 扉（[data-doors]）：画面に入ったら開く。PCではスクロールに合わせて扉の列がゆっくり横へ流れる ---------- */
(function () {
  'use strict';
  var sec = document.querySelector('[data-doors]');
  if (!sec) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) { sec.classList.add('is-open'); return; }
  var io = new IntersectionObserver(function (es) {
    if (es[0].isIntersecting) { sec.classList.add('is-open'); io.disconnect(); }
  }, { threshold: 0.35 });
  io.observe(sec);
  var row = sec.querySelector('.tp-doors__row'), wide = window.matchMedia('(min-width: 901px)'), ticking = false;
  function drift() {
    ticking = false;
    if (!wide.matches) { row.style.removeProperty('--drift'); return; }
    var r = sec.getBoundingClientRect(), p = (innerHeight - r.top) / (innerHeight + r.height); // 0〜1
    row.style.setProperty('--drift', ((0.5 - Math.max(0, Math.min(1, p))) * 60).toFixed(1) + 'px');
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
  drift();
})();

/* ---------- 広がりの図（[data-ripple]）：画面の中央に来た段に合わせて、中心の写真・輪・一覧を切り替える ---------- */
(function () {
  'use strict';
  var box = document.querySelector('[data-ripple]');
  if (!box) return;
  var items = [].slice.call(box.querySelectorAll('.tp-ripple__list li'));
  var photos = [].slice.call(box.querySelectorAll('.rp-photo'));
  var label = box.querySelector('.rp-center-label');
  var names = items.map(function (li) { return li.querySelector('h3').textContent; });
  var cur = -1, ticking = false;
  function set(i) {
    if (i === cur) return; cur = i;
    items.forEach(function (li, k) { li.classList.toggle('is-on', k === i); });
    photos.forEach(function (im, k) { im.classList.toggle('is-on', k === i); });
    for (var k = 2; k <= 5; k++) {
      var on = k === i + 1;
      var r = box.querySelector('.rp-ring--' + k), l = box.querySelector('.rp-label--' + k);
      if (r) r.classList.toggle('is-on', on); if (l) l.classList.toggle('is-on', on);
    }
    if (label) label.textContent = names[i];
  }
  function update() {
    ticking = false;
    var mid = innerHeight * (innerWidth > 900 ? 0.5 : 0.62), best = 0, bestD = Infinity;
    items.forEach(function (li, k) { var r = li.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bestD) { bestD = d; best = k; } });
    set(best);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  set(0); update();
})();
