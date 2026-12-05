/* =========================================================
   株式会社Brifu — BrifuのEQ（eq.html）専用の動き
   ・背景色の切り替え       区画の data-theme に合わせて地の色をゆっくり替える
   ・タイプライター         [data-type] の言葉を1文字ずつ打つ（1ページ1か所）
   ・スクロールテリング①   「心が変わると、〇〇が変わる。」の〇〇がスクロールで替わる
   ・スクロールテリング②   EQ認識理論の循環が、スクロールに合わせて描かれる（ラインドロー）
   ・カードスタック         5つの変化のカードが重なり、うしろのカードが少し小さくなる
   動きを減らす設定のときは、スクロール連動をやめ、全部の内容を並べて表示する。
   ========================================================= */
(function () {
  'use strict';
  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  html.classList.add('eqx-live');
  if (reduce) html.classList.add('eqx-static');
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- 背景色の切り替え ---------- */
  var COLORS = { night: '#040816', ice: '#eef4ff', day: '#ffffff' };
  var bg = document.querySelector('.eqx-bg');
  var themed = [].slice.call(document.querySelectorAll('.eqx [data-theme]'));
  function pickTheme() {
    var mid = innerHeight * 0.5, cur = themed[0];
    themed.forEach(function (s) { if (s.getBoundingClientRect().top <= mid) cur = s; });
    var c = COLORS[cur && cur.getAttribute('data-theme')] || COLORS.night;
    if (bg && bg.style.backgroundColor !== c) bg.style.backgroundColor = c;
  }

  /* ---------- タイプライター ---------- */
  var typeEl = document.querySelector('[data-type]');
  if (typeEl && !reduce && 'IntersectionObserver' in window) {
    var text = typeEl.getAttribute('data-type');
    typeEl.textContent = '';
    typeEl.classList.add('is-typing');
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      var i = 0;
      setTimeout(function step() {
        typeEl.textContent = text.slice(0, ++i);
        if (i < text.length) setTimeout(step, 150);
        else setTimeout(function () { typeEl.classList.remove('is-typing'); }, 1600);
      }, 600);
    }, { rootMargin: '0px 0px -20% 0px' });
    io.observe(typeEl);
  }

  // 区画の中をどこまで読み進めたか（0〜1）
  function progressOf(el) {
    var r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
  }

  /* ---------- スクロールテリング①：心が変わると、〇〇が変わる。 ---------- */
  var story = document.querySelector('[data-story]');
  // 5つの場面（.eqx-scene）。場面の中の進み具合（--sp：0〜1）も渡し、写真のゆっくりした動きに使う
  var scenes = story ? [].slice.call(story.querySelectorAll('.eqx-scene')) : [];
  var navs = story ? [].slice.call(story.querySelectorAll('.eqx-scenes__nav li')) : [];
  // スマホでは、写真を1枚目と同じくらいの大きさの枠（.eqx-scene__frame）に入れ、言葉は写真の空いている側に縦書きで重ねる。
  // 枠のまわりは、同じ写真をぼかして暗くした背景で埋める（css/eq.css の .eqx-scene__amb）。PC では枠は無いのと同じ（display: contents）
  scenes.forEach(function (sc) {
    var im = sc.querySelector('img'), cap = sc.querySelector('figcaption');
    if (!im || sc.querySelector('.eqx-scene__amb')) return;
    var amb = im.cloneNode(false);
    amb.className = 'eqx-scene__amb'; amb.alt = ''; amb.setAttribute('aria-hidden', 'true');
    sc.insertBefore(amb, im);
    var frame = document.createElement('div');
    frame.className = 'eqx-scene__frame';
    sc.insertBefore(frame, im);
    frame.appendChild(im); if (cap) frame.appendChild(cap);
  });
  var storyIdx = -1;
  function updateStory() {
    if (!story || !scenes.length) return;
    var f = progressOf(story) * scenes.length * 0.999, i = Math.floor(f);
    story.style.setProperty('--sp', (f - i).toFixed(3));
    if (i === storyIdx) return;
    storyIdx = i;
    scenes.forEach(function (sc, k) { sc.classList.toggle('is-on', k === i); sc.classList.toggle('is-past', k < i); });
    navs.forEach(function (li, k) { li.classList.toggle('is-on', k === i); li.classList.toggle('is-past', k < i); });
  }

  /* ---------- スクロールテリング②：EQ認識理論の循環 ---------- */
  var cycle = document.querySelector('[data-cycle]');
  var steps = cycle ? [].slice.call(cycle.querySelectorAll('.eqx-cycle__steps li')) : [];
  var path = cycle && cycle.querySelector('.eqx-cycle__path');
  var nodesG = cycle && cycle.querySelector('.eqx-cycle__nodes');
  var numEl = cycle && cycle.querySelector('.eqx-cycle__num');
  var nameEl = cycle && cycle.querySelector('.eqx-cycle__name');
  var R = 160, C = 2 * Math.PI * R, nodes = [], labels = [], cycleIdx = -1;
  if (cycle && nodesG) {
    var NS = 'http://www.w3.org/2000/svg';
    steps.forEach(function (li, k) {
      var a = -Math.PI / 2 + k * (2 * Math.PI / steps.length);
      var x = 200 + Math.cos(a) * R, y = 200 + Math.sin(a) * R;
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); c.setAttribute('r', 10);
      var t = document.createElementNS(NS, 'text');
      var lx = 200 + Math.cos(a) * (R + 32), ly = 200 + Math.sin(a) * (R + 32);
      t.setAttribute('x', lx.toFixed(1)); t.setAttribute('y', ly.toFixed(1));
      t.textContent = ('0' + (k + 1)).slice(-2);
      nodesG.appendChild(c); nodesG.appendChild(t);
      nodes.push(c); labels.push(t);
    });
    path.style.strokeDasharray = C;
    path.style.strokeDashoffset = reduce ? 0 : C;
  }
  function setCycle(i) {
    if (i === cycleIdx) return;
    cycleIdx = i;
    steps.forEach(function (li, k) { li.classList.toggle('is-on', k === i); });
    nodes.forEach(function (n, k) { n.classList.toggle('is-on', k <= i); });
    labels.forEach(function (n, k) { n.classList.toggle('is-on', k <= i); });
    if (numEl) numEl.textContent = ('0' + (i + 1)).slice(-2);
    var halo = cycle && cycle.querySelector('.eqx-cycle__halo');
    if (halo && nodes[i]) { halo.setAttribute('cx', nodes[i].getAttribute('cx')); halo.setAttribute('cy', nodes[i].getAttribute('cy')); halo.classList.remove('is-pulse'); void halo.getBoundingClientRect(); halo.classList.add('is-pulse'); }
    nodes.forEach(function (n, k) { n.classList.toggle('is-cur', k === i); });
    if (nameEl) nameEl.textContent = steps[i].getAttribute('data-step');
  }
  function updateCycle() {
    if (!cycle) return;
    var p = progressOf(cycle);
    // 線は最後の点（認識の更新）から最初の点（感情）へ戻るところまで描き、循環を閉じる
    path.style.strokeDashoffset = (C * (1 - p)).toFixed(1);
    setCycle(Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999)));
  }

  /* ---------- カードスタック ---------- */
  var cards = [].slice.call(document.querySelectorAll('.eqx-card'));
  function updateStack() {
    for (var k = 0; k < cards.length - 1; k++) {
      var cur = cards[k].getBoundingClientRect(), next = cards[k + 1].getBoundingClientRect();
      // 次のカードが重なるほど、うしろのカードを少し小さく・暗くする
      var cover = clamp((cur.bottom - next.top) / cur.height, 0, 1);
      cards[k].style.transform = cover > 0 ? 'scale(' + (1 - cover * 0.06).toFixed(3) + ')' : '';
      cards[k].style.filter = cover > 0 ? 'brightness(' + (1 - cover * 0.25).toFixed(3) + ')' : '';
      // うしろに回ったカードの曲線の文字は、前のカードの曲線のすき間から見えないように消す
      var arc = cards[k].querySelector('.eqx-card__arc'); if (arc) arc.style.opacity = clamp(1 - cover * 4, 0, 1).toFixed(2);
    }
  }

  /* ---------- RIPPLE の流れる言葉：マウスを当てると、なめらかにゆっくりになる ----------
     CSS で速さ（animation-duration）を切り替えると位置が飛ぶため、再生の速さだけを少しずつ変える */
  var mq = document.querySelector('.eqx-marquee'), mqTrack = mq && mq.querySelector('.eqx-marquee__track');
  if (mq && mqTrack && !reduce && mqTrack.getAnimations) {
    var mqRate = 1, mqTarget = 1, mqRaf = 0;
    var mqStep = function () {
      mqRate += (mqTarget - mqRate) * 0.08;
      if (Math.abs(mqTarget - mqRate) < 0.005) mqRate = mqTarget;
      mqTrack.getAnimations().forEach(function (a) { a.playbackRate = mqRate; });
      mqRaf = mqRate === mqTarget ? 0 : requestAnimationFrame(mqStep);
    };
    var mqTo = function (v) { mqTarget = v; if (!mqRaf) mqRaf = requestAnimationFrame(mqStep); };
    mq.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') mqTo(0.35); });
    mq.addEventListener('pointerleave', function () { mqTo(1); });
  }

  /* ---------- まとめてスクロールごとに更新 ---------- */
  var ticking = false;
  function frame() {
    ticking = false;
    pickTheme();
    if (!reduce) { updateStory(); updateCycle(); updateStack(); }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  if (reduce) {                                    // 動かさない：最終の状態をそのまま見せる
    if (cycle) { setCycle(steps.length - 1); steps.forEach(function (li) { li.classList.add('is-on'); }); }
  }
  frame();
})();
