---
name: light-cycle
description: 光サークルスキル。円の上を光（彗星）が回り続け、光が通った項目の円が輝く循環の図。中心に名前と一文。循環・サイクル・繰り返しを見せたいときに使う（例：BrifuのEQ「EQ認識理論」、EQ Platform「学びの循環」）。項目の数は自由で、JS が等間隔に並べる。暗い背景の上で使う。
---

# 光サークルスキル（light-cycle）

EQ Platform（https://abiertoworks-boop.github.io/eq-platform/ ）の「学びの循環」の円を部品にしたもの。中身（項目・中心の言葉）は使う場所ごとに変える。

## ファイル
- `css/components/lightcycle.css`
- `js/components/lightcycle.js`

## 使い方
1. `<head>` に `<link rel="stylesheet" href="css/components/lightcycle.css">`、`</body>` の前に `<script src="js/components/lightcycle.js"></script>`。
2. 次の形で置く。`data-lc` の数字は光が一周する秒数（省略時 10）。項目の位置は自動。項目が多いときは `.lc__ring` に `style="--lc-size:19%"` で円を小さくする。

```html
<div class="lc" data-lc="12">
  <div class="lc__ring">
    <span class="lc__track" aria-hidden="true"></span>
    <span class="lc__comet" aria-hidden="true"></span>
    <span class="lc__spin" aria-hidden="true"><i></i></span>
    <div class="lc__center"><p class="lc__brand">中心の名前</p><p class="lc__msg">一文。</p></div>
    <div class="lc__node" style="--c:#5b8fe6" aria-hidden="true"><span class="lc__n">1</span><svg viewBox="0 0 24 24">…</svg><b>項目</b><p>説明</p></div>
  </div>
  <ol class="lc__list"><li style="--c:#5b8fe6"><span class="lc__n">1</span><b>項目</b><p>説明</p></li></ol>
</div>
```
（`.lc__list` はスマホで円の下に出す一覧。読み上げにも使われるので、円の項目と同じ内容を入れる）

## 決まり
- 光（円の輝き・文字の光）は、依頼主が認めた DESIGN_RULES.md 第1章03 の例外。この部品の中だけで使う。
- 画面の外では止まる。「動きを減らす」設定では光は回らず、全項目を点灯したまま表示する。
