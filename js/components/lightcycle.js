/* 光サークルスキル（lightcycle）：[data-lc] の円に項目を等間隔に並べ、光を回して、通った項目を輝かせる */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  [].forEach.call(document.querySelectorAll('[data-lc]'), function (box) {
    var ring = box.querySelector('.lc__ring');
    var nodes = [].slice.call(box.querySelectorAll('.lc__node')), list = [].slice.call(box.querySelectorAll('.lc__list li'));
    var n = nodes.length, P = parseFloat(box.getAttribute('data-lc')) || 10, R = 38; // 円の半径（%）：--r-inset 12% と合わせる
    var step = 360 / n, win = Math.min(32, step * 0.45);
    nodes.forEach(function (el, i) {
      var th = (i * step) * Math.PI / 180;
      el.style.setProperty('--x', (50 + R * Math.sin(th)).toFixed(2) + '%');
      el.style.setProperty('--y', (50 - R * Math.cos(th)).toFixed(2) + '%');
    });
    if (reduce) { nodes.forEach(function (el) { el.classList.add('is-lit'); }); return; }
    var on = false, raf = 0, t0 = performance.now();
    function paint(now) {
      raf = requestAnimationFrame(paint);
      var a = ((((now - t0) / 1000) % P) / P) * 360;
      ring.style.setProperty('--a', a.toFixed(2) + 'deg');
      nodes.forEach(function (el, i) { var d = (a - i * step + 360) % 360; var lit = d < win; el.classList.toggle('is-lit', lit); if (list[i]) list[i].classList.toggle('is-lit', lit); });
    }
    var start = function () { if (!on) { on = true; raf = requestAnimationFrame(paint); } };
    var stop = function () { on = false; cancelAnimationFrame(raf); };
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }, { rootMargin: '10% 0px' }).observe(ring);
    else start();
  });
})();
