# Claude 向けの作業規則

## 作業の規則
- 作業の進め方・確かめ方・Issue・コミットの規則は app-dev-workflow スキルに従う。ここにはこのリポジトリ固有のことだけを書く。
- コミットの作者・コミッタは `kotaooka <115392256+kotaooka@users.noreply.github.com>`。コミット前にこのリポジトリで次を実行する。
  ```
  git config user.name "kotaooka"
  git config user.email "115392256+kotaooka@users.noreply.github.com"
  ```

## 作業の前に
- `docs/development.md` を読む（ファイル構成・単位・実装のメモ・公開の手順がある）。
- 画面・README の色・字体・文言・配置は kotaooka/qc-workbench の `DESIGN.md` に従う。

## push する前に（CI と同じ確認。すべて通るまで push しない）
```
pip install markdown numpy scipy pandas statsmodels scikit-learn
python tools/build.py && node tools/make-en.js && git diff --exit-code index.html i18n/explanation.en.html en/index.html js/i18n-en.js
node tests/test.js
node tests/published.js
python tests/make_reference.py && node tests/test.js
```
- push の前に、qc-workbench-new-tool スキルの「push の前の確認」（`references/verify.md`）を行う（上の検査に加え、sw.js の更新漏れ、README の「計算の検証」、スクリーンショットと og 画像、計算・規格の表・期待値を変えたときの規格の照合をまとめて確かめる）。
- Python は 3.11 以上で動かす（`tools/build.py` が使う markdown の最新版（CI が入れるもの）が 3.10 以下では入らない）。
- `git diff --exit-code` は埋め込みが最新かの確認。`python tools/build.py` で差分が出たら、その結果をコミットに含める。

## 検算の原則
- 期待値は規格の表・公表資料・独立した実装（`tests/make_reference.py` など）の値にする。Claude 自身が計算した値を期待値にしない。

## 公開ファイルを更新したとき
- 公開しているファイル（ページ・JS・アイコン・文言）を変えたら `sw.js` の `VERSION` を上げる。上げないと PWA で古い版が残る。
- 公開に新しいファイルを加えたら `sw.js` の `ASSETS` にも足す。
- 画面の文を変えたら `i18n/en.json` に訳を足し、`node tools/make-en.js` で英語版を作り直す（`en/index.html`・`en/manifest.webmanifest`・`js/i18n-en.js` は手で直さない）。解説を直したら `docs/explanation.en.md` も直す。手順は docs/development.md の「英語版」。
- 見た目を変えたら `docs/screenshots/` を `tools/screenshots.py` で、ツール名・説明・札を変えたら og 画像を `tools/make_og.py`（英語は `--en`）で作り直す（手順は docs/development.md の「ツールの使い方」と、qc-workbench-new-tool の `references/images.md`）。
