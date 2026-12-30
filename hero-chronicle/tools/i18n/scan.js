// 번들 JS 에서 한글이 든 문자열 · 템플릿을 찾아 번역표 번호로 바꾼다 (build.py 가 부름)
// 문자열 '가나' → _k[3]   ·   템플릿 `가 ${x} 나` → _f(4,[x])   (표에는 '가 {0} 나' 로 들어감)
const acorn = require('./acorn.js');
const H = /[\uac00-\ud7a3\u3131-\u318e]/;
function scan(code) {
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', locations: true });
  const hits = [], warn = [];
  const src = n => code.slice(n.start, n.end);
  (function walk(n, par, key) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'CallExpression' && n.callee.name === 'lgRaw') return;
    if (n.type === 'Literal') {
      if (n.regex) { if (H.test(n.regex.pattern)) warn.push(['regex', n.loc.start.line, src(n)]); return; }
      if (typeof n.value === 'string' && H.test(n.value)) hits.push({ n, text: n.value, ex: [], prop: par && par.type === 'Property' && key === 'key' && !par.computed, line: n.loc.start.line });
      return;
    }
    if (n.type === 'Identifier' && H.test(n.name)) warn.push(['ident', n.loc.start.line, n.name]);
    if (n.type === 'TemplateLiteral' && par.type !== 'TaggedTemplateExpression' && n.quasis.some(q => H.test(q.value.cooked)))
      hits.push({ n, tpl: 1, ex: n.expressions, text: n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : '')).join(''), line: n.loc.start.line });
    for (const k in n) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && walk(c, n, k)); else if (v && typeof v === 'object') walk(v, n, k); }
  })(ast, null, null);
  return { hits, warn, src };
}
function transform(code) {
  const { hits, warn, src } = scan(code), ids = new Map(), ko = [];
  const id = t => { if (!ids.has(t)) { ids.set(t, ko.length); ko.push(t); } return ids.get(t); };
  const at = new Map(hits.map(h => [h.n.start, h])), order = hits.slice().sort((a, b) => a.n.start - b.n.start);
  const emit = (s, e) => {   // [s,e) 를 다시 쓰되 안쪽 문자열도 바꿈
    let out = '', p = s, i = order.findIndex(h => h.n.start >= s); if (i < 0) return code.slice(s, e);
    while (i < order.length && order[i].n.start < e) { const h = order[i]; if (h.n.start < p) { i++; continue; } out += code.slice(p, h.n.start);
      const pre = /[\w$]$/.test(out) ? ' ' : '';
      if (h.tpl && h.ex.length) out += `${pre}_f(${id(h.text)},[${h.ex.map(x => '(' + emit(x.start, x.end) + ')').join(',')}])`;
      else out += h.prop ? `[_k[${id(h.text)}]]` : `${pre}_k[${id(h.text)}]`;
      p = h.n.end; i++; }
    return out + code.slice(p, e);
  };
  return { js: emit(0, code.length), ko, warn };
}
module.exports = { scan, transform, H };
if (require.main === module) {
  const fs = require('fs'), r = transform(fs.readFileSync(process.argv[2], 'utf8'));
  fs.writeFileSync(process.argv[3], r.js); fs.writeFileSync(process.argv[4], JSON.stringify(r.ko)); if (r.warn.length) console.error(JSON.stringify(r.warn, null, 1));
}
