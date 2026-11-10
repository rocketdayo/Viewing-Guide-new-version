# 校内マップ

文化祭当日に使う校内マップ一式です。サイト上では `/map/index.html` として表示されます。

来年度は **このフォルダの中身を差し替えるだけ** で更新できます（フォルダ名は `校内マップ` のままにしてください）。ビルド時に自動で `dist/map` へコピーされます。

## ファイル一覧

| ファイル | 内容 |
| --- | --- |
| `index.html` | マップのトップ（階の選択） |
| `floorb1.html` / `floorb.html` | 地下1階・地下のページ |
| `floor1.html` 〜 `floor4.html` | 1〜4階のページ |
| `floor1.png` 〜 `floor4.png`, `floorb.png`, `floorb1.png` | 各階の図面画像 |
| `style.css` | マップの見た目 |
| `script.js` | 施設データ・クリック判定・ポップアップ |
| `images/` | 施設の写真（`script.js` から参照） |

## 更新するとき

1. **図面を差し替える**: 同じファイル名（`floor1.png` など）で置き換えると、そのまま反映されます。
2. **施設を追加・変更する**: `script.js` の `floor1Places` 〜 `basementPlaces` を編集します。

```js
{
  name: "食堂",
  x: 994, y: 1025, width: 160, height: 65,
  image: "images/facility_img15.jpg",
  detail: true,
  description: "説明文",
  location: "1階",
  time: "18日 9:00〜17:00"
}
```

- `x` / `y` / `width` / `height` は図面の元画像サイズ（`ORIGINAL_WIDTH` = 2480、`ORIGINAL_HEIGHT` = 3508）を基準にした座標です。図面の解像度を変える場合はこの2つの定数も合わせてください。
- `detail: true` にすると「施設情報」として表示されます。
- 写真は `images/` に置き、`script.js` から `images/ファイル名` で参照します。

3. **階を増やす場合**: `floor5.html` などを追加し、`style.css` の階タブと `script.js` の階判定（URL・タイトル・`.map-image` の `src`）に追加します。

## 注意

- HTML のファイル名を変えると、各ページの `style.css` / `script.js` の参照や、サイト本体からの `/map/index.html` リンクに影響します。
- 画像を追加したら、ファイル名の大文字・小文字も `script.js` の記載と完全に一致させてください。
