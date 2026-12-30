# なぞりがき ひらがな

子ども向けの、ひらがな なぞり書き練習ページです。あ〜んの46文字と、濁音・半濁音（が・ざ・だ・ば・ぱ行）を、指やタッチペンで書き順どおりになぞって練習します。

- 1画ごとに、書く順番・書く向き・書きはじめの位置・線の形を判定します。
- iPhone、iPad、Android のブラウザで動きます。できた字の記録は、その端末のブラウザにだけ残ります。

## 書き順データとライセンス

書き順データは [KanjiVG](https://kanjivg.tagaini.net/)（© Ulrich Apel）を使っています。KanjiVG は [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) で公開されており、このリポジトリの書き順データ（`index.html` に含まれる点の列と `tools/strokes.json`）も同じ CC BY-SA 3.0 で扱います。

## 作り直し方

`tools/` で `python3 sample.py <KanjiVGのkanjiフォルダ>` を実行して `strokes.json` を作り、`node build.js` で `index.html` を作ります。`node test.js` で判定のテストが動きます。
