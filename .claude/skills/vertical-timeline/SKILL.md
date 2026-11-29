---
name: vertical-timeline
description: 縦表現スキル。中央の縦線を光が上から下へ流れ、光が届いた項目（点と見出し）が輝く、左右交互の縦の表。手順・段階・成長の順番を見せたいときに使う（例：BrifuのEQ「01 — DEFINITION」、EQ Platform「What is EQ — EQとは」）。暗い背景の上で使う。
---

# 縦表現スキル（vertical-timeline）

EQ Platform（https://abiertoworks-boop.github.io/eq-platform/ ）の「What is EQ — EQとは」にある縦の表を、そのまま部品にしたもの。

## ファイル
- `css/components/vtimeline.css`
- `js/components/vtimeline.js`

## 使い方
1. ページの `<head>` に `<link rel="stylesheet" href="css/components/vtimeline.css">`、`</body>` の前に `<script src="js/components/vtimeline.js"></script>` を入れる。
2. 次の形で置く。項目は左右交互（`vt__step--l` / `vt__step--r`）。色は各項目の `--c`。`data-vt` の数字は光が一往復する秒数（省略時 9）。

```html
<div class="vt" data-vt="9">
  <span class="vt__line" aria-hidden="true"></span>
  <span class="vt__light" aria-hidden="true"></span>
  <div class="vt__step vt__step--l" style="--c:#e0a24f"><span class="vt__en">Step 01</span><h3>見出し</h3><p>一文の説明。</p></div>
  <div class="vt__step vt__step--r" style="--c:#5b8fe6"><span class="vt__en">Step 02</span><h3>見出し</h3><p>一文の説明。</p></div>
</div>
```

## 決まり
- 光（点の輝き・見出しの光）は、依頼主が認めた DESIGN_RULES.md 第1章03 の例外。この部品の中だけで使い、ほかへ広げない。
- 項目は 4〜7 個。説明は1文。スマホでは左に1列になる。
- 画面の外では止まる。「動きを減らす」設定では光は流れない。
