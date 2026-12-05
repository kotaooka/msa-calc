'use strict';
const fs = require('fs');
const path = require('path');
const M = require('../js/msa.js');

let n = 0; const fails = [];
const lre = (got, exp) => {
  if (got === exp) return Infinity;
  return exp === 0 ? -Math.log10(Math.abs(got)) : -Math.log10(Math.abs(got - exp) / Math.abs(exp));
};
function digits(name, got, exp, min) {
  n++;
  const d = lre(got, exp);
  if (!(d >= min)) fails.push(`${name}: 計算 ${got} / 認証値 ${exp}（一致 ${d.toFixed(1)} 桁、必要 ${min} 桁）`);
  return d;
}
function read(file) {
  const txt = fs.readFileSync(path.join(__dirname, 'published', file), 'utf8');
  const m = txt.match(/Data\s*[:(]\s*lines\s+(\d+)\s+to\s+(\d+)/);
  const lines = txt.split(/\r?\n/).slice(+m[1] - 1, +m[2]).map(s => s.trim()).filter(Boolean);
  return { txt, rows: lines.map(s => s.split(/\s+/).map(Number)) };
}
const fmt = d => d === Infinity ? '完全一致' : d.toFixed(1);

const ANOVA = [
  ['SiRstv.dat', 'lower', 12],
  ['SmLs01.dat', 'lower', 12],
  ['SmLs02.dat', 'lower', 12],
  ['SmLs03.dat', 'lower', 11],
  ['AtmWtAg.dat', 'average', 9],
  ['SmLs04.dat', 'average', 9],
  ['SmLs05.dat', 'average', 9],
  ['SmLs06.dat', 'average', 9],
  ['SmLs07.dat', 'higher', 3.5],
  ['SmLs08.dat', 'higher', 3.5],
  ['SmLs09.dat', 'higher', 3.5],
];
const anovaReport = [];
for (const [file, level, min] of ANOVA) {
  const { txt, rows } = read(file);
  const B = txt.match(/Between \w+\s+(\d+)\s+(\S+)\s+(\S+)/), W = txt.match(/Within \w+\s+(\d+)\s+(\S+)\s+(\S+)/);
  const rsd = Number(txt.match(/Standard Deviation\s+(\S+)/)[1]);
  const groups = new Map();
  for (const [t, v] of rows) { if (!groups.has(t)) groups.set(t, []); groups.get(t).push(v); }
  const parts = [...groups.keys()].sort((a, b) => a - b).map(k => groups.get(k));
  const r = parts[0].length;
  const op = Array.from({ length: r }, (_, t) => parts.map(p => p[t]));
  const a = M.grrAnova([op, op.map(row => row.slice())], { keepInteraction: true });
  const ss = Object.fromEntries(a.table.map(row => [row.source, row]));
  const name = file.replace('.dat', '');
  const dSSB = digits(`${name} 部品の平方和 ÷ 2（= 処理間の平方和）`, ss['部品'].ss / 2, Number(B[2]), min);
  const dSSW = digits(`${name} 繰り返しの平方和 ÷ 2（= 処理内の平方和）`, ss['繰り返し（誤差）'].ss / 2, Number(W[2]), min);
  digits(`${name} 繰り返しの平均平方（= 処理内の平均平方）`, ss['繰り返し（誤差）'].ms, Number(W[3]), min);
  const dEV = digits(`${name} EV（= 残差標準偏差）`, a.EV, rsd, min);
  n++;
  if (ss['部品'].df !== Number(B[1]) || ss['繰り返し（誤差）'].df !== 2 * Number(W[1])) fails.push(`${name}: 自由度が合わない`);
  anovaReport.push({ name, level, N: rows.length, ssb: dSSB, ssw: dSSW, ev: dEV });
}

let linReport;
{
  const { txt, rows } = read('Norris.dat');
  const b0 = Number(txt.match(/^\s*B0\s+(\S+)\s+\S+\s*$/m)[1]), b1 = Number(txt.match(/^\s*B1\s+(\S+)\s+\S+\s*$/m)[1]);
  const rsd = Number(txt.match(/Residual\s+Standard Deviation\s+(\S+)/)[1]);
  const lin = M.linearity(rows.map(([y, x]) => ({ ref: x, x: [y] })));
  linReport = {
    slope: digits('Norris 偏りの傾き（= 認証値の傾き − 1）', lin.slope, b1 - 1, 10),
    intercept: digits('Norris 切片', lin.intercept, b0, 12),
    s: digits('Norris 残差標準偏差', lin.s, rsd, 12),
  };
}

const BIAS = [['PiDigits.dat', 13, 13], ['Mavro.dat', 13, 12], ['Michelso.dat', 13, 12], ['NumAcc1.dat', 13, 13],
  ['NumAcc2.dat', 13, 13], ['NumAcc3.dat', 13, 9], ['NumAcc4.dat', 13, 8]];
const biasReport = [];
for (const [file, minMean, minSd] of BIAS) {
  const { txt, rows } = read(file);
  const x = rows.map(r => r[0]);
  const mean = Number(txt.match(/ybar:\s*(\S+)/)[1]), sd = Number(txt.match(/\bs:\s*(\S+)/)[1]);
  const b = M.bias(x, mean);
  const name = file.replace('.dat', '');
  biasReport.push({ name, n: x.length, mean: digits(`${name} 平均`, b.mean, mean, minMean), sd: digits(`${name} σr`, b.sigmaR, sd, minSd) });
}

console.log('ゲージR&R（ANOVA）と NIST StRD 分散分析データ（一致桁数。15 前後が倍精度の限界）');
for (const r of anovaReport) console.log(`  ${r.name.padEnd(8)} N=${String(r.N).padStart(5)} 難易度 ${r.level.padEnd(7)} 処理間 SS ${fmt(r.ssb)}  処理内 SS ${fmt(r.ssw)}  EV ${fmt(r.ev)}`);
console.log(`直線性と Norris: 傾き ${fmt(linReport.slope)}  切片 ${fmt(linReport.intercept)}  残差標準偏差 ${fmt(linReport.s)}`);
console.log('偏りと NIST StRD 一変量データ');
for (const r of biasReport) console.log(`  ${r.name.padEnd(9)} n=${String(r.n).padStart(4)} 平均 ${fmt(r.mean)}  σr ${fmt(r.sd)}`);
if (fails.length) {
  console.log(`\n${n} 項目中 ${fails.length} 項目不一致`);
  for (const f of fails) console.log('  ✗ ' + f);
  process.exit(1);
}
console.log(`\n${n} 項目すべて認証値と一致`);
