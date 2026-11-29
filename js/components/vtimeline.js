/* 縦表現スキル（vtimeline）：[data-vt] の中央の線を光が流れ、届いた項目が輝く（EQ Platform と同じ動き） */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  [].forEach.call(document.querySelectorAll('[data-vt]'), function (tl) {
    var light = tl.querySelector('.vt__light'), steps = [].slice.call(tl.querySelectorAll('.vt__step'));
    var P = parseFloat(tl.getAttribute('data-vt')) || 9, fr = [], on = false, raf = 0, t0 = performance.now();
    function measure() { var H = tl.offsetHeight || 1; fr = steps.map(function (s) { return (s.offsetTop + 16) / H; }); }
    function paint(now) {
      raf = requestAnimationFrame(paint);
      var p = (((now - t0) / 1000) % P) / P;
      light.style.top = (p * 100).toFixed(2) + '%';
      light.style.opacity = Math.max(0, Math.min(1, Math.min(p, 1 - p) / 0.04)).toFixed(2);
      steps.forEach(function (s, i) { var d = p - fr[i]; s.classList.toggle('is-lit', d > -0.01 && d < 0.1); });
    }
    measure(); window.addEventListener('resize', measure); window.addEventListener('load', measure);
    if (reduce) return;
    var start = function () { if (!on) { on = true; raf = requestAnimationFrame(paint); } };
    var stop = function () { on = false; cancelAnimationFrame(raf); };
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }, { rootMargin: '10% 0px' }).observe(tl);
    else start();
  });
})();
