const fs = require('fs');
const path = require('path');
const { JA } = require('./make-en');

const ROOT = path.resolve(__dirname, '..');
// 画面の文を t() で訳すファイル。テンプレート文字列に日本語を直接書かない
const UI = ['js/app.js', 'js/table.js'];
// 計算・読み込みのファイル。値を埋め込んだ文を作り、画面では I18N.msg() で訳す。
// テンプレート文字列の ${…} を {0}・{1}… にした形を辞書の見出しにする
const LIB = ['js/msa.js', 'js/stats.js', 'js/importer.js', 'js/xlsx.js'];
const LIT = /\/(?![*/])(?:\\.|\[(?:\\.|[^\]\n])*\]|[^/\\\n[])+\/[gimsuy]*(?=\s*[.,;)\]}])|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
const SUB = /\$\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g;

// コメントを除く（文字列・正規表現の中の // や /* は残す）
function stripComments(src) {
  return src.replace(new RegExp(LIT.source + '|\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*', 'g'), m => (m.startsWith('/*') || m.startsWith('//') ? ' ' : m));
}

function scan(ui = UI, lib = LIB) {
  const strings = [];
  const templates = [];
  for (const f of ui.concat(lib)) {
    const src = stripComments(fs.readFileSync(path.join(ROOT, f), 'utf8'));
    for (const m of src.matchAll(LIT)) {
      const lit = m[0];
      if (lit[0] === '/') continue;
      if (lit[0] === '`') {
        const outside = lit.replace(SUB, '');
        if (JA.test(outside)) {
          if (lib.includes(f)) { let i = 0; strings.push({ file: f, text: lit.slice(1, -1).replace(SUB, () => `{${i++}}`) }); } else templates.push({ file: f, text: lit });
        }
        for (const inner of lit.matchAll(/'(?:\\.|[^'\\\n])*'/g)) strings.push({ file: f, text: Function('return ' + inner[0])() });
        continue;
      }
      strings.push({ file: f, text: Function('return ' + lit)() });
    }
  }
  return { strings, templates };
}

if (require.main === module) {
  const { strings, templates } = scan();
  const ja = [...new Set(strings.filter(s => JA.test(s.text)).map(s => s.text))];
  console.log(JSON.stringify(ja, null, 1));
  if (templates.length) console.log('TEMPLATES WITH JA:', templates.map(t => t.file + ': ' + t.text.slice(0, 80)));
}

module.exports = { scan, UI, LIB };
