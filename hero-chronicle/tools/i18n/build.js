// node build.js <번들.js> <template.html> <out.json>  → { js, tail, stat }  (build.py 가 부름)
const fs = require('fs'), path = require('path'), { transform, H } = require('./scan.js');
const [, , jsf, htf, out] = process.argv, r = transform(fs.readFileSync(jsf, 'utf8')), ko = r.ko, ids = new Map(ko.map((t, i) => [t, i])), hx = new Set();
const add = t => { t = t.trim(); if (!H.test(t)) return; if (!ids.has(t)) { ids.set(t, ko.length); ko.push(t); } hx.add(ids.get(t)); };
const tp = fs.readFileSync(htf, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
tp.replace(/>([^<]+)</g, (m, a) => { add(a); return m; }); tp.replace(/ (?:title|placeholder|alt|aria-label)="([^"]+)"/g, (m, a) => { add(a); return m; });
tp.replace(/ data-kbt="[^"|]*\|([^"]+)"/g, (m, a) => { add(a); return m; });
const L = ['en', 'zh-TW', 'zh-CN', 'ja'], miss = {}, J = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'); let tail = '';
for (const l of L) { const f = path.join(__dirname, 'lang', l + '.json'), D = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; const a = ko.map(t => D[t] == null ? 0 : D[t]); miss[l] = ko.filter(t => D[t] == null);
  const used = new Set(ko); miss[l + '_old'] = Object.keys(D).filter(t => !used.has(t)).length; tail += `<script type="application/json" id="lg-${l}">${J(a)}</script>\n`; }
const pre = `const LANG_KEY='heroChronicle.lang',LANG=(()=>{try{const l=localStorage.getItem(LANG_KEY);return ['en','zh-TW','zh-CN','ja'].includes(l)?l:'ko'}catch(e){return 'ko'}})(),_ko=${J(ko)},_hx=${J([...hx])},_k=LANG==='ko'?_ko:(t=>_ko.map((k,i)=>t[i]||k))(JSON.parse(document.getElementById('lg-'+LANG).textContent));
function _f(i,a){return _k[i].replace(/\\{(\\d+)\\}/g,(m,n)=>+n<a.length?String(a[n]):m)}\n`;
fs.writeFileSync(out, JSON.stringify({ js: pre + r.js, tail, miss, warn: r.warn }));
