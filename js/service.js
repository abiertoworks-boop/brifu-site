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
  var img = fig.querySelector('img');
  var x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false;
  function loop() {
    x += (tx - x) * 0.14; y += (ty - y) * 0.14;
    fig.style.transform = 'translate3d(' + (x + 40).toFixed(1) + 'px,' + (y - 120).toFixed(1) + 'px,0) scale(' + (on ? 1 : 0.85) + ')';
    raf = (on || Math.abs(tx - x) > 0.5) ? requestAnimationFrame(loop) : 0;
  }
  [].forEach.call(list.querySelectorAll('a[data-img]'), function (a) {
    a.addEventListener('pointerenter', function (e) {
      if (img.getAttribute('src') !== a.getAttribute('data-img')) img.setAttribute('src', a.getAttribute('data-img'));
      if (!on) { x = tx = e.clientX; y = ty = e.clientY; }
      on = true; fig.classList.add('is-on'); if (!raf) raf = requestAnimationFrame(loop);
    });
    a.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; });
  });
  list.addEventListener('pointerleave', function () { on = false; fig.classList.remove('is-on'); if (!raf) raf = requestAnimationFrame(loop); });
})();
