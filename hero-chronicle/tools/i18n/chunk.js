const fs=require('fs'),T='/home/user/team5-coding/hero-chronicle/tools/i18n/';const {scan,H}=require(T+'scan.js');
const W='/tmp/claude-0/s/728023362000/scratchpad/l10n/';
const fl=fs.readFileSync(T+'../../build.py','utf8').match(/FILES = \[(.*?)\]/)[1].match(/[\w.]+\.js/g);
const G={story1:['hell_story.js','story.js','hell_end.js'],story2:['hard.js','nm_boss.js','nm_coop.js','nm_contract.js','nightmare.js','nm_pat.js'],ui:['ui.js','alchemy.js','settings.js','keys.js','saveslot.js','create.js','quickslot.js','syslog.js','firsttips.js','credits.js','cosmetic.js','loading.js'],data:['data.js','maps.js']};
const seen=new Map(),ents=[];let id=0;
// 템플릿 HTML 의 고정 글
const tp=fs.readFileSync(T+'../../src/index.template.html','utf8');const tx=[];tp.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style)[\s\S]*?<\/\1>/g,'').replace(/>([^<]+)</g,(m,a)=>{if(H.test(a))tx.push(a);return m;}).replace(/ (title|placeholder|alt|aria-label)="([^"]+)"/g,(m,k,a)=>{if(H.test(a))tx.push(a);return m;});
const add=(f,line,text,hint)=>{if(seen.has(text)){return;}const e={i:id++,f,line,text,hint};seen.set(text,e);ents.push(e);};
for(const f of fl){const c=fs.readFileSync(T+'../../src/'+f,'utf8'),r=scan(c);for(const h of r.hits)add(f,h.line,h.text,h.ex.map((x,i)=>`{${i}}=${r.src(x).replace(/\s+/g,' ').slice(0,70)}`).join(' ; '));}
for(const t of tx)add('settings.js','html',t.trim(),'');
const which=f=>{for(const k in G)if(G[k].includes(f))return k;return 'sys';};
const B={};for(const e of ents)(B[which(e.f)]=B[which(e.f)]||[]).push(e);
const chunks={};for(const k in B){const tot=B[k].reduce((a,e)=>a+e.text.length,0),n=Math.max(1,Math.round(tot/28000));let c=0,acc=0;for(const e of B[k]){acc+=e.text.length;const nm=k+(n>1?'_'+(Math.min(n-1,Math.floor((acc-1)/(tot/n)))+1):'');(chunks[nm]=chunks[nm]||[]).push(e);}}
fs.writeFileSync(W+'entries.json',JSON.stringify(ents));
for(const k in chunks){let f='',o='';for(const e of chunks[k]){if(e.f!==f){f=e.f;o+=`#### ${f}\n`;}o+=`${e.i}\t${e.text.replace(/\n/g,'⏎')}${e.hint?`\n    # ${e.hint}`:''}\n`;}fs.writeFileSync(W+'src/'+k+'.txt',o);console.log(k,chunks[k].length,'entries',chunks[k].reduce((a,e)=>a+e.text.length,0),'chars');}
