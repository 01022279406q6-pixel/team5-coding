// node check.js <lang> <chunk|all>   번역 검사
const fs=require('fs'),W=__dirname+'/',[,,L,C]=process.argv;const E=JSON.parse(fs.readFileSync(W+'entries.json')),by=new Map(E.map(e=>[e.i,e]));
const G=fs.readFileSync('/home/user/team5-coding/hero-chronicle/tools/i18n/glossary.tsv','utf8').trim().split('\n').slice(1).map(l=>l.split('\t'));const gi={en:1,'zh-CN':2,ja:3}[L];
const cs=C==='all'?fs.readdirSync(W+'src').map(f=>f.slice(0,-4)):[C];let bad=0,miss=0,warn=0,ok=0;const say=(k,i,m)=>{console.log(`${k} #${i} ${m}`);};
const cnt=(s,r)=>(s.match(r)||[]).sort().join('|');
for(const c of cs){const want=fs.readFileSync(W+'src/'+c+'.txt','utf8').split('\n').map(l=>l.match(/^(\d+)\t/)).filter(Boolean).map(m=>+m[1]);const got=new Map();const p=W+`out/${L}.${c}.txt`;
 if(!fs.existsSync(p)){console.log('NO FILE',p);bad++;continue;}
 for(const l of fs.readFileSync(p,'utf8').split('\n')){if(!l.trim()||l[0]==='#')continue;const m=l.match(/^(\d+)\t(.*)$/);if(!m){say('BAD LINE',l.slice(0,50),'');bad++;continue;}got.set(+m[1],m[2].replace(/⏎/g,'\n'));}
 for(const i of want){const s=by.get(i).text,t=got.get(i);if(t==null||t===''){miss++;if(miss<40)say('MISSING',i,s.slice(0,40));continue;}const e=[];
  if(/[\uac00-\ud7a3\u3131-\u318e]/.test(t.replace(/\{이름\}/g,'')))e.push('한글 남음');
  if(cnt(s,/\{\d+\}|\{이름\}|\{v\}|\{[a-z]\w*\}/g)!==cnt(t.replace(/\{name\}/g,'{이름}'),/\{\d+\}|\{이름\}|\{v\}|\{[a-z]\w*\}/g))e.push('자리표시 다름 '+cnt(s,/\{[^}]*\}/g)+' / '+cnt(t,/\{[^}]*\}/g));
  const tag=x=>(x.match(/<\/?[a-zA-Z][^>]*>/g)||[]).map(y=>y.replace(/(title|alt|placeholder|aria-label)="[^"]*"/g,'$1').replace(/[\uac00-\ud7a3].*/,'')).sort().join('');if(tag(s).replace(/toast\([^)]*\)|confirm\([^)]*\)/g,'')!==tag(t).replace(/toast\([^)]*\)|confirm\([^)]*\)/g,'')&&!/toast\(|confirm\(/.test(s))e.push('태그 다름');
  const q=(x,ch)=>x.split(ch).length;if(q(t,"'")!==q(s,"'"))e.push("' 개수 다름 (’ 를 쓸 것)");if(q(t,'"')!==q(s,'"')&&/</.test(s))e.push('" 개수 다름 (대사는 “ ” 를 쓸 것)');
  if(/^\s/.test(s)!==/^\s/.test(t)||/\s$/.test(s)!==/\s$/.test(t)){if(L==='en')e.push('앞뒤 빈칸 다름');}
  if(e.length){bad++;say('BAD',i,e.join(' · ')+'  ['+s.slice(0,50)+'] → ['+t.slice(0,60)+']');}else ok++;
  const g=G.find(x=>x[0]===s);if(g&&g[gi].trim().toLowerCase()!==t.trim().toLowerCase()){warn++;say('GLOSSARY',i,`${s}: 용어집 "${g[gi]}" / 번역 "${t}"`);}
 }}
console.log(`${L} ${C}: ok ${ok} bad ${bad} missing ${miss} glossary-warn ${warn}`);
