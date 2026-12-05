# 開発者向け情報（msa-calc）

利用者向けの説明は [README.md](../README.md) にあります。

## ファイル構成

```
index.html             画面（スタイルを含む）。解説は docs/explanation.md から埋め込む
js/msa.js              MSA の計算（GRR・偏り・直線性・安定性・Type-1・計数値）。Node でも読み込み可
js/stats.js            分布関数・管理図・異常判定ルール（cpk-calc と同じファイル）
js/table.js            入力表（キー操作・複数セルの貼り付け）と数値の読み取り
js/importer.js         Excel・CSV・貼り付けた表から各解析の入力を読み取る
js/xlsx.js             .xlsx の読み書きと CSV の読み込み（cpk-calc と同じファイル）
js/charts.js           SVG のグラフと PNG 保存（cpk-calc と同じファイル）
js/app.js              画面処理
sw.js                  オフライン用のキャッシュ処理（Service Worker）
manifest.webmanifest   アプリとして追加するための設定
icons/                 アプリアイコン（tools/make_icons.py で作成）
og.png                 SNS 共有用の画像（tools/make_og.py で作成）
docs/explanation.md    「解説」タブの原稿
docs/screenshots/      README 用のスクリーンショット（tools/screenshots.py で撮影）
tools/build.py         解説を index.html に埋め込む
tools/screenshots.py   docs/screenshots/ を撮り直す
tools/make_og.py       og.png（SNS 共有用の画像）を作る
tests/                 テスト（下記）
.github/workflows/     push 時の自動テスト
docs/development.md    この文書
```

## 更新して公開するとき

- 解説を直すときは `docs/explanation.md` を編集し、`python tools/build.py`（Python 3.11 以上で `pip install markdown`）で index.html に埋め込んでください。埋め込み忘れは CI で検出します
- `js/stats.js`・`js/xlsx.js`・`js/charts.js` は cpk-calc と共通です。直すときは両方に反映してください
- GitHub Pages は main ブランチのルートを公開しています

## テスト

```
node tests/test.js                 # 不一致があれば終了コード 1
node tests/published.js            # NIST StRD の認証値との照合（不一致があれば終了コード 1）
python tests/make_reference.py     # 参照値 tests/reference.json を作り直す（numpy・scipy・pandas・statsmodels・scikit-learn、1 分ほどかかる）
```

- 参照値は js/msa.js と別の方法で計算しています。d2・d3・d2* は範囲の確率密度を scipy で積分（js/msa.js は分布関数を使う）、分散分析は statsmodels の `anova_lm`、κ は scikit-learn、信頼区間は scipy のベータ分布です
- テストが計算の誤りを検出できることは、式を一部変えて失敗することで確かめています
- `tests/published.js` は、答えが公開されている NIST StRD のデータ（`tests/published/` に原本のまま置いている）で照合します。分散分析データ 11 組は「同じ値を測定者 2 人分として入れる」ことで二元配置に載せています（その場合の平方和と一元配置の認証値の関係は下の「テストの期待値の計算」に書いています）。必要な一致桁数は、入力を倍精度で読んだ時点で失われる桁を上限として決めています

## 実装のメモ

- **範囲の係数**：m 個の標準正規乱数の範囲 W について、E[W] = ∫(1 − Φ^m − (1−Φ)^m)dx、E[W²] = ∫2w(1 − P(W ≤ w))dw をシンプソン則（刻み 0.02）で求めます。d2 = E[W]、d3 = √(E[W²] − E[W]²)、d2*(g=1) = √E[W²]。AIAG の K1 = 1/d2（回数）、K2 = 1/d2*（測定者数）、K3 = 1/d2*（部品数）
- **平均・範囲法の管理限界**：D4 = 1 + 3 d3/d2、A2 = 3/(d2 √r) を同じ数値積分の値から求めます
- **ANOVA 法**：釣り合い型の二元配置。桁落ちを避けるため、最初の測定値を全体から引いてから平方和を計算します（平方和はずらしても変わらない）。交互作用の F 検定の p 値がプールの有意水準（既定 0.05）を超えたら、交互作用と誤差の平方和・自由度を合わせます。負の分散成分は 0
- **ndc**：1.41 × PV/GRR を切り捨て（1 未満は 1）
- **計数値**：κ は同じ部品・同じ回の判定を組にしたクロス表から求めます。有効性は全回とも基準と一致した部品の割合、ミス率・誤警報率は判定 1 回ずつを数えた割合（AIAG と同じ）。信頼区間は Clopper-Pearson（不完全ベータ関数を二分法で逆算）
- **安定性**：stats.js の管理図と JIS Z 9020-2 の 8 ルールを使います（管理図の係数は表の値）
- **入力の保存**：ブラウザの localStorage（キー `msa-calc-v1`）に全タブの入力と設定を保存します

## ツールの使い方

Python 3.11 以上で動かします（`tools/build.py` が使う markdown の最新版（CI が入れるもの）が 3.10 以下では入らないため、ほかのスクリプトもそろえています）。スクリーンショットと og 画像の作り方は、QC Workbench のほかのツールと共通です（qc-workbench-new-tool スキルの `references/images.md`）。

### `tools/screenshots.py`

- README 用のスクリーンショットを撮り直す（`docs/screenshots/` に保存）。各解析タブの例題の結果と入力表を PC 幅（1280）で撮る
- スクリプトが自分で一時的な HTTP サーバーを立てて `index.html` を開く（別のウィンドウで `python -m http.server` を起動しなくてよい）。Service Worker は止めて撮る
- 画面と同じ字体（BIZ UDPゴシック・IBM Plex Mono）で撮るため、Google Fonts への要求を FONT_DIR の字体で返す。字体が読めていなければ中断する

```
pip install playwright pillow && python -m playwright install chromium
npm pack @fontsource/biz-udpgothic @fontsource/ibm-plex-mono  → 展開した fontsource-biz-udpgothic-*/package と fontsource-ibm-plex-mono-*/package を 1 つのフォルダ（FONT_DIR）に置く
python tools/screenshots.py FONT_DIR
```

### `tools/make_og.py`

- SNS 共有用の og 画像（`og.png`、1200×630）を作り直す。ツール名・説明・札を変えたら走らせ直す
- 字体は BIZ UDPゴシック。`BIZUDPGothic-Regular.ttf`・`BIZUDPGothic-Bold.ttf`（Google Fonts の `ofl/bizudpgothic`）を置いたフォルダを引数で渡す。Windows に BIZ UDPゴシックが入っていれば引数は要らない
- 文言と右の図はファイルの上の「ツールごとに変えるところ」で変える。下の共通部分は QC Workbench のほかのツールと同じなので、このリポジトリだけで直さない（直すときは references/images.md を先に直す）

```
pip install pillow
python tools/make_og.py [TTF のフォルダ]
```

## コードの根拠（規格・資料）

コードの各所が依っている規格・表・資料です。`` の中は、その根拠を使っている宣言です。

### `js/importer.js`

- `let body = rows;`：横長（AIAG のデータシート）：行 = 測定者 × 回、列 = 部品
- `if (labels) {`：平均・範囲の行（AIAG のシートの集計行）を除く

### `js/msa.js`

- `(function (root) {`：測定システム解析（MSA）の計算。AIAG MSA 参照マニュアル第4版の手順に沿う（Type-1 は第4版の範囲外で、一般的な式）
- `const H = 0.02, X0 = -10, NX = 1000; // x は −10〜10 を 0.02 刻み（シンプソン則）`：d2* (サブグループ 1 組) = √E[W²] = √(d2² + d3²)。AIAG の K2・K3 は 1/d2*(g=1)、K1 は 1/d2
- `const K_TABLE = {`：AIAG マニュアルの係数表（4 桁に丸めた値）。opt.tableK のとき、表にある組み合わせだけこの値を使う
- `TV = opt.sigmaProcess; tvSource = 'process';`：既知の工程変動を全変動として使う（AIAG：TV = 工程の σ、PV = √(TV² − GRR²)）
- `function judgePct(p) { if (p == null) return null; return p < 10 ? 'ok`：AIAG の判定区分：10% 未満は合格、10〜30% は条件付き、30% 超は不合格
- `function type1(x, ref, tol, opt = {}) {`：AIAG MSA 第4版には含まれない。一般的な式：Cg = (K × T) / (L × s)、Cgk = (K/2 × T − |x̄ − 基準値|) / (L/2 × s)
- `function judgeKappa(v) { if (v == null) return null; return v > 0.75 ?`：κ の目安（AIAG）：0.75 を超えれば良い一致、0.40 未満は一致が悪い

### `js/stats.js`

- `const FACTORS = {`：工程能力指数（AIAG SPC マニュアルの定義）
- `const FACTORS = {`：管理図係数（AIAG / ASTM E2587）。n: [A2, A3, D3, D4, B3, B4, c4, d2]
- `const RULES = {`：管理図の異常判定ルール（JIS Z 9020-2 / ISO 7870-2 の 8 つのルール。Nelson のルールと同じ）

### `js/table.js`

- `(function (root) {`：MsaTable.create(container, opts)

### `js/xlsx.js`

- `function readCsv(text) {`：RFC 4180 形式（引用符・改行を含むセルに対応）。区切りはカンマかタブを自動判定

## テストの期待値の計算

テストの期待値の計算と根拠です。`` の中は、その期待値を使っているテストのコードです。

### `tests/published.js`

- `'use strict';`：第三者が公開している認証値との照合テスト（node tests/published.js）。不一致が1件でもあれば終了コード 1
- `'use strict';`：tests/test.js が「別の方法で自分で計算した参照値」との照合なのに対し、ここでは答えが公開されているものだけを使う。
- `'use strict';`：使うのは NIST StRD（Statistical Reference Datasets）。米国政府の著作物で米国では著作権の対象外（17 U.S.C. §105）。
- `'use strict';`：統計ソフトの計算精度を確かめるために作られたデータと、その認証値（15 桁）が公開されている。
- `'use strict';`：データファイルは tests/published/ に原本のまま置いている
- `const lre = (got, exp) => {`：一致桁数（LRE: log relative error）。NIST StRD の評価に使う指標で、15 前後なら倍精度の限界まで一致
- `const ANOVA = [`：---- ゲージR&R（ANOVA 法）：NIST StRD の分散分析データ 11 組 ----
- `const ANOVA = [`：StRD の分散分析は一元配置（処理 × 繰り返し）。これを「部品 × 回」とみなし、同じ値を測定者 2 人分として入れると、
- `const ANOVA = [`：二元配置の平方和は測定者・交互作用が 0 になり、部品と繰り返しの平方和がちょうど一元配置の 2 倍になる。
- `const ANOVA = [`：繰り返しの平均平方は一元配置の群内平均平方と同じになるので、EV（繰り返し性）= 認証値の残差標準偏差になる。
- `const ANOVA = [`：（交互作用はプールせずに残す設定で計算する。プールすると自由度が変わり、この対応が崩れる）
- `const ANOVA = [`：必要桁数は NIST の難易度と、入力の値を倍精度で読んだ時点で失われる桁を踏まえて決めた。
- `const ANOVA = [`：SmLs07〜09 は 1000000000000.4 のように 13 桁が共通で、読み込んだ時点の丸め誤差だけで一致桁が約 4.3 桁に限られる
- `const ANOVA = [`：（読み込んだ値を有理数で厳密に計算して確かめた上限）
- `['SiRstv.dat', 'lower', 12],`：[ファイル, 難易度, 必要桁]
- `const op = Array.from({ length: r }, (_, t) => parts.map(p => p[t]));`：[回][部品]
- `let linReport;`：---- 直線性：NIST StRD の線形回帰データ Norris ----
- `let linReport;`：直線性は「偏り（測定値 − 基準値）」を基準値に回帰する。Norris の x を基準値、y を測定値とすると、
- `let linReport;`：偏りの回帰の傾き = 認証値の傾き − 1、切片 = 認証値の切片、残差標準偏差 = 認証値の残差標準偏差 になる
- `const BIAS = [['PiDigits.dat', 13, 13], ['Mavro.dat', 13, 12], ['Miche`：---- 偏り：NIST StRD の一変量データ ----
- `const BIAS = [['PiDigits.dat', 13, 13], ['Mavro.dat', 13, 12], ['Miche`：偏りの計算に使う平均と繰り返しの標準偏差 σr を、認証値（平均・標準偏差）と照合する。
- `const BIAS = [['PiDigits.dat', 13, 13], ['Mavro.dat', 13, 12], ['Miche`：基準値は認証値の平均にそろえ、偏りが 0（t = 0）になることも確かめる
- `console.log('ゲージR&R（ANOVA）と NIST StRD 分散分析データ（一致桁数。15 前後が倍精度の限界）');`：---- 結果 ----
