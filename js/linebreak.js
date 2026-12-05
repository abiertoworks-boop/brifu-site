/* =========================================================
   株式会社Brifu — 日本語の改行を「意味のまとまり（文節）」でそろえる
   iPhone の Safari は、文節で改行する CSS（word-break: auto-phrase）に対応していないため、
   「人／として、」のように言葉の途中で改行されることがある。
   BudouX（js/vendor/budoux-ja.js）で文節の区切りを見つけ、区切りでだけ改行できるようにする。
   ・ふつうの文章：要素に word-break: keep-all を付け、文節の区切りに改行できる目印（幅0の空白）を入れる
   ・一文字ずつ動く見出し：文字を文節ごとの小さなまとまり（.ph）に入れてから、一文字ずつに分ける
   行数を増やさないため、改行の位置を変えるだけで、文字の大きさや幅は変えない。
   ========================================================= */
(function () {
  'use strict';
  if (!window.BudouX) return;
  var parser = window.BudouX.loadDefaultJapaneseParser();
  var JA = /[぀-ヿ㐀-鿿]/;

  // 文を文節の配列にする（一文字ずつ動く見出しで使う）
  function phrases(text) { text = text.replace(/\u200b/g, ''); return JA.test(text) ? parser.parse(text) : [text]; }

  // 一文字ずつ動く見出しも、ここで先に処理する（動きを減らす設定では一文字ずつに分けないため）。
  // 分けるときは phrases() が目印の空白を取り除いてから、文節ごとにまとめ直す
  var SKIP = 'svg, script, style, textarea, input, select, .eqx-marquee, .tp-mq, .marquee, .holo__a11y, .sr-only, .visually-hidden, [data-no-phrase]';
  var SEL = 'h1,h2,h3,h4,h5,h6,p,li,dt,dd,th,td,figcaption,blockquote,label,button,summary,a,small,.lead';

  function apply(root) {
    var els = [].slice.call((root || document).querySelectorAll(SEL));
    var set = new Set(els);
    els.forEach(function (el) {
      for (var p = el.parentElement; p; p = p.parentElement) { if (set.has(p)) return; }   // 外側の要素でまとめて処理する
      if (el.closest(SKIP)) return;
      if (!JA.test(el.textContent)) return;
      try { parser.applyToElement(el); } catch (e) { /* 失敗しても表示はそのまま */ }
      // 行と行のあいだの空白（改行やインデントだけの部分）に入った目印は取り除く。
      // 残すと、そこに空の行ができ、見出しの行間が広がってしまう
      var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t;
      while ((t = tw.nextNode())) {
        if (t.nodeValue.indexOf('\u200b') > -1 && !t.nodeValue.replace(/[\s\u200b]/g, '')) t.nodeValue = t.nodeValue.replace(/\u200b/g, '');
      }
    });
  }

  window.BrifuPhrase = { phrases: phrases, apply: apply };
  apply(document.body);
})();
