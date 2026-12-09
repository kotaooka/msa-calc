// 英語版の画面の確認（Playwright）。node tools/check-en.js
// 日本語版と英語版で同じ操作をして、結果の数値が一致することと、英語版に日本語が残らないことを確かめる
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { JA } = require('./make-en');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// 結果の数値（dl の値と表のセル、%GRR の針）を順に取り出す
async function numbers(page, tab) {
  return page.evaluate(tab => {
    const out = document.getElementById(tab + 'Out');
    const cells = [...out.querySelectorAll('dl.kv dd, td, .meter b')].map(el => el.textContent);
    return cells.join(' | ').match(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/g) || [];
  }, tab);
}

async function leftovers(page) {
  return page.evaluate(re => {
    const ja = new RegExp(re);
    const out = [];
    const text = document.body.innerText.replace('日本語', '');
    text.split('\n').forEach(l => { if (ja.test(l)) out.push(l); });
    document.querySelectorAll('[aria-label],[title],[placeholder],[alt],optgroup[label]').forEach(el => {
      for (const a of ['aria-label', 'title', 'placeholder', 'alt', 'label']) { const v = el.getAttribute(a); if (v && ja.test(v)) out.push(`${a}=${v}`); }
    });
    document.querySelectorAll('option').forEach(o => { if (ja.test(o.textContent)) out.push(o.textContent); });
    document.querySelectorAll('svg text').forEach(t => { if (ja.test(t.textContent)) out.push('svg: ' + t.textContent); });
    if (ja.test(document.title)) out.push(document.title);
    return [...new Set(out)];
  }, JA.source);
}

const TABS = ['grr', 'bias', 'lin', 'stab', 't1', 'attr'];
const fill = (sel, v) => async p => { await p.fill(sel, v); await p.dispatchEvent(sel, 'input'); await p.dispatchEvent(sel, 'change'); };
const click = sel => p => p.click(sel);
const cell = (grid, r, c, v) => async p => { const s = `#${grid} input[data-r="${r}"][data-c="${c}"]`; await p.fill(s, v); await p.dispatchEvent(s, 'input'); };
// タブごとの操作（それぞれの後で比べる）
const STEPS = {
  grr: [['サンプル', click('[data-sample="grr"]')], ['平均・範囲法', click('#grrMethod button[data-v="avgRange"]')], ['公差で判定', click('#grrBasis button[data-v="tol"]')],
    ['表の係数', click('#grrTableK')], ['工程の σ', fill('#grrSigP', '0.5')], ['ANOVA', click('#grrMethod button[data-v="anova"]')], ['交互作用を残す', click('#grrKeepIA')],
    ['公差なし', fill('#grrTol', '')], ['工程の σ が小さい', fill('#grrSigP', '0.01')], ['数値でないセル', cell('grrGrid', 0, 0, 'x')], ['空のセル', cell('grrGrid', 1, 1, '')]],
  bias: [['サンプル', click('[data-sample="bias"]')], ['有意水準', fill('#biasAlpha', '0.1')], ['全変動', fill('#biasTV', '0.5')], ['偏りあり', fill('#biasRef', '5.8')],
    ['数値でないセル', cell('biasGrid', 2, 0, 'abc')], ['基準値なし', fill('#biasRef', '')]],
  lin: [['サンプル', click('[data-sample="lin"]')], ['全変動', fill('#linTV', '2')], ['有意水準', fill('#linAlpha', '0.01')], ['基準値が 1 つ欠ける', cell('linGrid', 0, 1, '')],
    ['基準値が同じ', async p => { for (let c = 0; c < 5; c++) await cell('linGrid', 0, c, '3')(p); }]],
  stab: [['サンプル', click('[data-sample="stab"]')], ['I-MR', fill('#stabM', '1')], ['サブグループ 4', fill('#stabM', '4')], ['外れ値', cell('stabGrid', 5, 0, '20.05')], ['基準値なし', fill('#stabRef', '')]],
  t1: [['サンプル', click('[data-sample="t1"]')], ['K', fill('#t1K', '15')], ['L', fill('#t1L', '4')], ['基準値がずれる', fill('#t1Ref', '10.01')], ['公差 0', fill('#t1Tol', '0')]],
  attr: [['サンプル', click('[data-sample="attr"]')], ['不合格の値', async p => { await p.selectOption('#attrBad', 'OK'); }], ['自動', async p => { await p.selectOption('#attrBad', ''); }],
    ['基準が 1 つ欠ける', cell('attrGrid', 0, 0, '')], ['基準なし', async p => { for (let r = 0; r < 50; r++) await cell('attrGrid', r, 0, '')(p); }],
    ['3 区分', cell('attrGrid', 3, 2, 'MAYBE')], ['判定が空', cell('attrGrid', 4, 3, '')]],
};

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];
  let expectError = false; // 読み込めないファイルを渡すあいだは、画面が console.error に出すエラーを問題にしない
  const problems = [];
  const dialogs = [];
  const open = async url => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${url}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error' && !expectError) errors.push(`${url}: ${m.text()}`); });
    page.on('dialog', d => { if (url) dialogs.push(d.message()); d.accept(); });
    await page.goto(base + url);
    await page.evaluate(() => localStorage.clear());
    await page.goto(base + url);
    return page;
  };
  const ja = await open(''), en = await open('en/');
  let compared = 0, steps = 0;
  for (const tab of TABS) {
    for (const p of [ja, en]) await p.click(`nav.tabs button[data-tab="${tab}"]`);
    for (const [name, act] of STEPS[tab]) {
      for (const p of [ja, en]) { await act(p); await p.waitForTimeout(350); }
      const a = await numbers(ja, tab), b = await numbers(en, tab);
      if (JSON.stringify(a) !== JSON.stringify(b)) problems.push(`数値が違う（${tab}・${name}）\n  ja ${a.join(' ')}\n  en ${b.join(' ')}`);
      compared += a.length; steps++;
      const left = await leftovers(en);
      if (left.length) problems.push(`英語版に日本語が残る（${tab}・${name}）: ${left.join(' | ')}`);
    }
    await en.click(`[data-clear="${tab}"]`); await en.waitForTimeout(350);
    const left = await leftovers(en);
    if (left.length) problems.push(`英語版に日本語が残る（${tab}・入力を消す）: ${left.join(' | ')}`);
  }
  // 読み込めないファイル（エラーの文を訳す）
  await en.click('nav.tabs button[data-tab="grr"]');
  expectError = true;
  await en.setInputFiles('#grrFile', { name: 'bad.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('not a zip') });
  await en.waitForTimeout(300);
  const toast = await en.textContent('#toast');
  if (JA.test(toast) || !/Excel/.test(toast)) problems.push('読み込めないファイルのトースト: ' + toast);
  await en.setInputFiles('#grrFile', { name: 'bad.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\nc,d\n') });
  await en.waitForTimeout(300);
  const toast2 = await en.textContent('#toast');
  if (JA.test(toast2)) problems.push('読み込めない CSV のトースト: ' + toast2);
  expectError = false;
  for (const b of ['#themeBtn', '#themeBtn', '#themeBtn', 'nav.tabs button[data-tab="explain"]']) {
    await en.click(b);
    const left = await leftovers(en);
    if (left.length) problems.push(`英語版に日本語が残る（${b} の後）: ${left.join(' | ')}`);
  }
  dialogs.filter(d => JA.test(d)).forEach(d => problems.push('確認の文に日本語: ' + d));
  const link = await en.evaluate(() => { const a = document.querySelector('a.lang'); return [a.getAttribute('href'), a.textContent, document.querySelector('a.home').getAttribute('href')]; });
  if (link[0] !== '../' || link[1] !== '日本語' || link[2] !== 'https://kotaooka.github.io/qc-workbench/en/') problems.push('言語のリンクが違う: ' + link);
  const jlink = await ja.evaluate(() => { const a = document.querySelector('a.lang'); return [a.getAttribute('href'), a.textContent]; });
  if (jlink[0] !== 'en/' || jlink[1] !== 'English') problems.push('日本語版の言語のリンクが違う: ' + jlink);
  const LATE = ['#grrNames', '#grrMethod', '#grrBasis', '#grrAnovaOpts', '#grrArOpts', '#grrOut'];
  let shifts = 0;
  for (const lang of ['', 'en/']) {
    const fresh = fs.readFileSync(path.join(ROOT, lang, 'index.html'), 'utf8');
    for (const width of [390, 1280]) {
      const c2 = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 800 } });
      await c2.route(/\.js$/, async r => { await new Promise(z => setTimeout(z, 400)); await r.continue(); });
      await c2.addInitScript(() => { window.__cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
      const pg = await c2.newPage();
      await pg.goto(base + lang, { waitUntil: 'networkidle' });
      await pg.waitForTimeout(500);
      const r = await pg.evaluate(([html, sels]) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return { cls: window.__cls, grid: [doc.querySelector('#grrGrid').innerHTML === '', document.querySelector('#grrGrid').getBoundingClientRect().height], diff: sels.filter(s => doc.querySelector(s).outerHTML !== document.querySelector(s).outerHTML) };
      }, [fresh, LATE]);
      if (r.cls > 0.02) problems.push(`開いた直後に画面がずれる（${lang || 'ja/'} ${width}px、JS を 400 ms 遅らせて CLS ${r.cls.toFixed(3)}）`);
      if (width === 1280 && r.diff.length) problems.push(`HTML に書いた最初の表示が、スクリプトが入れる中身と違う（${lang || 'ja/'}）: ${r.diff.join(' ')}`);
      if (!r.grid[0] || Math.abs(r.grid[1] - 286) > 1) problems.push(`ゲージR&R の表の高さが、空のときに取っておく高さ（286px）と違う（${lang || 'ja/'} ${width}px）: ${r.grid[1]}`);
      shifts++;
      await c2.close();
    }
  }
  await browser.close();
  srv.close();
  errors.forEach(e => problems.push('コンソールのエラー ' + e));
  console.log(`日英の比較 ${steps} 通りの操作、数値 ${compared} 個、開いた直後のずれの確認 ${shifts} 回`);
  if (problems.length) { problems.forEach(p => console.log('✕ ' + p)); process.exit(1); }
  console.log('問題なし');
})();
