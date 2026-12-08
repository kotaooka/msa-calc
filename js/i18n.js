(function (root) {
  const lang = (typeof document !== 'undefined' && document.documentElement.lang) || 'ja';
  const dict = lang === 'en' ? (root.I18N_EN || {}) : {};
  const has = Object.prototype.hasOwnProperty;
  const fill = (text, args) => text.replace(/\{(\d+)\}/g, (m, i) => (args[i] === undefined ? m : String(args[i])));
  function t(s) {
    return fill(has.call(dict, s) ? dict[s] : s, Array.prototype.slice.call(arguments, 1));
  }
  // js/msa.js・js/stats.js・js/importer.js・js/xlsx.js が作る文（値を埋め込み済み）を訳す。
  // 辞書の {0} などを含む文を型にして値を取り出し、訳に差し込む（取り出した値が辞書にあれば、それも訳す）
  let patterns = null;
  function msg(s) {
    s = String(s);
    if (lang === 'ja' || has.call(dict, s)) return t(s);
    if (!patterns) {
      patterns = Object.keys(dict).filter(k => /\{\d+\}/.test(k)).map(k => {
        const order = [];
        const src = k.split(/(\{\d+\})/).map((part, i) => {
          if (i % 2) { order.push(Number(part.slice(1, -1))); return '([\\s\\S]*?)'; }
          return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }).join('');
        return { re: new RegExp('^' + src + '$'), order, key: k };
      }).sort((a, b) => b.key.length - a.key.length);
    }
    for (const p of patterns) {
      const m = s.match(p.re);
      if (!m) continue;
      const args = [];
      p.order.forEach((n, i) => { args[n] = t(m[i + 1]); });
      return fill(dict[p.key], args);
    }
    return s;
  }
  root.I18N = { lang, t, msg };
})(typeof window !== 'undefined' ? window : globalThis);
