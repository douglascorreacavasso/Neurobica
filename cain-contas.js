
(function(root){"use strict";
const N=root.NeurobicaCainNative,KEY="neurobica_cain_r24_v1",PROJECT="neurobica-local",FEATURES=["steps","max_operand","op_count","start","finish","mean_operand","diversity","work_fraction"];
const hash=x=>N.sha256(JSON.stringify(x)),copy=x=>JSON.parse(JSON.stringify(x));
const empty=()=>({version:1,seen:{},cycle:0,outcomes:[],recipes:{},graph:null,neural:null,answers:{},last:null});
function read(){const raw=localStorage.getItem(KEY);if(raw===null)return empty();const p=JSON.parse(raw);if(p.version!==1||typeof p.seen!=="object"||!Array.isArray(p.outcomes)||!Number.isSafeInteger(p.cycle))throw Error("CAIN profile invalid");return p;}
function write(p){localStorage.setItem(KEY,JSON.stringify(p));}
function sig(c){return hash([c.v0,c.seq.map(o=>[o.op,o.k]),c.total])}
function bucket(p){return [p.maxN,p.passos,p.ops.join(""),p.neg?1:0].join("|")}
function remember(s,b,key){const a=s.seen[b]||(s.seen[b]=[]);if(!a.includes(key))a.push(key);if(a.length>200)a.shift();while(Object.keys(s.seen).length>30)delete s.seen[Object.keys(s.seen)[0]]}
function verify(c,p){
 if(!Number.isInteger(c.v0)||c.v0<0||c.v0>Math.min(p.maxN,20)||!Array.isArray(c.seq)||c.seq.length!==p.passos)return false;
 let t=c.v0;for(const a of c.seq){if(!p.ops.includes(a.op)||!Number.isInteger(a.k)||a.k<1||a.k>p.maxN)return false;
 const k=a.k;if(a.op==="+")t+=k;else if(a.op==="−")t-=k;else if(a.op==="×")t*=k;else if(a.op==="÷"){if(t%k)return false;t/=k;}else return false;
 if(!Number.isInteger(t)||Math.abs(t)>999||(!p.neg&&t<0)||a.r!==t)return false;}
 return t===c.total;
}
function graph(s){return new N.Graph(PROJECT,{tarefa:"contas-cain",armazenamento:{getItem:()=>s.graph?JSON.stringify(s.graph):null,setItem:(_k,v)=>{s.graph=JSON.parse(v)}}});}
function qbuild(p,start,target){
 const actions=[];const max=Math.min(12,p.maxN);
 for(let k=1;k<=max;k++){
 if(p.ops.includes("+"))actions.push({id:"p"+k,role:"add-"+k,requires:[[0,0,63-k],[1,0,p.passos-1]],delta:[[0,k],[1,1]],assign:[]})
 if(p.ops.includes("−"))actions.push({id:"m"+k,role:"sub-"+k,requires:[[0,k,63],[1,0,p.passos-1]],delta:[[0,-k],[1,1]],assign:[]})
 }
 return {version:3,goal:"plan",id:"contas-"+start+"-"+target+"-"+p.passos,context:{domain:"arithmetic",initial:[start,0],limits:[63,p.passos],target:[[0,target,target],[1,p.passos,p.passos]],actions,horizon:p.passos},constraints:{budget:450,alternatives:3}};
}
function fromPath(start,path){
 let t=start;const seq=[];for(const id of path){if(!/^[pm]\d+$/.test(id))throw Error("blocked op");const k=+id.slice(1),op=id[0]==="p"?"+":"−";t+=op==="+"?k:-k;seq.push({op,k,r:t});}
 return {v0:start,seq,total:t};
}
function record(s,q,r,c,ok,used,b){
 const receipt=hash({q,r,c,cycle:s.cycle});
 if(s.outcomes.length>=400||s.outcomes.some(e=>e.receipt===receipt))return receipt;
 const x=[p01(c.seq.length/6),p01(b.maxN/99),p01(b.ops.length/4),p01(c.v0/63),p01(Math.abs(c.total)/63),p01(c.seq.reduce((n,o)=>n+o.k,0)/Math.max(1,c.seq.length*b.maxN)),p01(new Set(c.seq.map(o=>o.op)).size/4),p01(used/450)];
 const e={receipt,cycle:s.cycle,x,y:ok?1:0};s.outcomes.push(e);
 const by=new Map(s.outcomes.map(z=>[z.receipt,z])),ver=z=>{const a=by.get(z.receipt);return !!a&&a.cycle===z.cycle&&a.y===z.y&&JSON.stringify(a.x)===JSON.stringify(z.x)};
 const n=new N.ReceiverNeural(N.lab,{receiver:"neurobica",project:PROJECT,features:FEATURES,verify:ver,saved:s.neural});
 n.observe({receiver:"neurobica",project:PROJECT,schema:n.schema,...e});
 // Current UI captures independently verified evidence; training deferred to an
 // isolated candidate, never synchronously on the player's live game.
 const cycles=new Set(s.outcomes.map(z=>z.cycle)).size;
 s.lastNeural=s.outcomes.length<20||cycles<5?n.train():{status:"awaiting_isolated_validation",samples:s.outcomes.length,cycles};
 s.neural=n.export();
 graph(s).registrar("generation","contas-rule","verified",ok,1,null,receipt);
 return receipt;
}
function p01(v){return Math.max(0,Math.min(1,v))}
function choose(p,normal){
 const first=normal(),base={...first,cain:null};
 if(!N)return base;
 try{
 const state=read(),b=bucket(p),seen=state.seen[b]||[];
 // Host routine is unchanged until eight repeated native samples have exhausted.
 if(!seen.includes(sig(first))){remember(state,b,sig(first));state.last="native";write(state);return base}
 for(let i=1;i<8;i++){const c=normal();if(!seen.includes(sig(c))){remember(state,b,sig(c));state.last="native";write(state);return {...c,cain:null}}}
 // Bounded scope: addition/subtraction, existing timing and level unchanged;
 // the other 102 games and higher arithmetic levels retain their normal generators.
 if(p.neg||p.passos<1||p.passos>3||!p.ops.every(x=>x==="+"||x==="−")||first.v0>63){state.last="native_unsupported";write(state);return base}
 state.cycle++;
 const span=p.passos*Math.min(p.maxN,12),lo=Math.max(0,first.v0-span),hi=Math.min(63,first.v0+span);
 // Reuse independently verified recipe paths only if valid at this level and new to the local history.
 const known=Object.values(state.recipes).filter(x=>x.bucket===b).slice(0,40);
 const g=graph(state);
 known.sort((a,z)=>g.probabilidade("answer:"+b,z.id)-g.probabilidade("answer:"+b,a.id));
 for(const rec of known){
  const c=fromPath(first.v0,rec.path);
  if(verify(c,p)&&c.v0<=63&&!seen.includes(sig(c))&&Math.abs(c.total)<=63){const q=qbuild(p,first.v0,c.total);const receipt=record(state,q,{path:rec.path,source:rec.receipt,state:[c.total,p.passos]},c,true,0,p);remember(state,b,sig(c));state.last="known";write(state);return {...c,cain:{receipt,recipe:rec.id,bucket:b,route:"known"}}}
 }
 const spanN=hi-lo+1;
 // Search random targets, not pre-written challenge lists.
 const shift=Math.floor(Math.random()*spanN);const targets=Array.from({length:Math.min(6,spanN)},(_,i)=>lo+(shift+i)%spanN);
 for(const target of targets){
  const q=qbuild(p,first.v0,target),r=N.planner.create(N.calibration).request(q);
  if(!Number.isInteger(r.used)||r.used<0||r.used>q.constraints.budget)throw Error("CAIN budget");
  for(const a of r.alternatives||[]){
   const c=fromPath(first.v0,a.path);const ok=verify(c,p)&&c.total===target&&JSON.stringify(a.state)===JSON.stringify([c.total,p.passos])&&!seen.includes(sig(c));
   const receipt=record(state,q,a,c,ok,r.used,p);
   if(!ok)continue;
   const id=hash([b,a.path]);state.recipes[id]={id,path:a.path,receipt,bucket:b};if(Object.keys(state.recipes).length>100)delete state.recipes[Object.keys(state.recipes)[0]];
   remember(state,b,sig(c));state.last="generated";write(state);return {...c,cain:{receipt,recipe:id,bucket:b,route:"generated"}};
  }
 }
 state.last="native_exhausted";write(state);return base;
 }catch(e){return base;}
}
function answer(info,correct){if(!info)return;try{const s=read();if(s.answers[info.receipt])return;s.answers[info.receipt]=true;
 graph(s).registrar("answer:"+info.bucket,info.recipe,"player_response",!!correct,1,null,hash(["player",info.receipt]));write(s);}catch(e){}}
function status(){try{const s=read();return {cycle:s.cycle,last:s.last,recipes:Object.keys(s.recipes).length,seen:Object.values(s.seen).reduce((a,b)=>a+b.length,0),neural:s.lastNeural||null,graph:graph(s).estatisticas(),initialSha:s.neural?.initial_sha||null}}catch(e){return {status:"unavailable"}}}
function observeGame(game,cat,d,correct){try{const s=read(),h=s.performance||(s.performance={});const k=String(game);if(!/^[a-z0-9_-]{1,40}$/.test(k)||!Number.isFinite(d))return;const a=h[k]||(h[k]={cat,ok:0,n:0,d:0});a.n++;a.ok+=correct?1:0;a.d=Math.max(0,Math.min(100,d));write(s)}catch(e){}}
function selectGames(items,normal){try{const s=read(),hist=s.performance||{},eligible=items.filter(x=>x&&typeof x.id==='string'&&typeof x.cat==='string'&&Number.isFinite(x.d));if(!eligible.length)return normal;
const rows=eligible.map(x=>{const h=hist[x.id],n=h?.n||0,ok=h?.ok||0, prior=Math.max(0,x.n||0), good=Math.max(0,Math.min(prior,x.ok||0));let count=n||prior,rate=n?(ok+2)/(n+4):(good+2)/(prior+4);return {...x,count,rate,score:(1-rate)*.80+.05/(1+count)+.15*Math.max(0,Math.min(1,(100-(h?.d??x.d))/100))}});
if(!rows.some(r=>r.count>0))return normal;
const groups={};for(const r of rows)(groups[r.cat]||(groups[r.cat]=[])).push(r);const cats=Object.keys(groups).sort((a,b)=>Math.max(...groups[b].map(x=>x.score))-Math.max(...groups[a].map(x=>x.score))||a.localeCompare(b)).slice(0,5);
const chosen=[];for(const cat of cats){const rank=groups[cat].sort((a,b)=>b.score-a.score||a.last-b.last||a.id.localeCompare(b.id)).slice(0,6);const actions=rank.map((r,i)=>({id:'g'+i,role:'exercise-'+r.id,requires:[[0,0,0]],delta:[[0,1],[1,Math.round(r.score*63)]],assign:[]}));const target=Math.round(rank[0].score*63);const q={version:3,goal:'plan',id:'training-'+cat,context:{domain:'exercise-selection',initial:[0,0],limits:[1,63],target:[[0,1,1],[1,target,target]],actions,horizon:1},constraints:{budget:80,alternatives:3}};const r=N.planner.create(N.calibration).request(q);const path=r.alternatives?.find(x=>Array.isArray(x.path)&&x.path.length===1&&x.state?.[0]===1&&x.state[1]===target)?.path;if(!path||!/^g[0-5]$/.test(path[0]))return normal;const candidate=rank[+path[0].slice(1)];if(!candidate||Math.round(candidate.score*63)!==target)return normal;chosen.push(candidate.id)}
if(chosen.length!==normal.length||new Set(chosen).size!==chosen.length||chosen.some(x=>!eligible.some(z=>z.id===x)))return normal;return chosen;
}catch(e){return normal}}
function chooseSeries(p,normal){const first=normal();if(!N||p.nivel<3)return first;try{const s=read(),seen=s.seriesSeen||(s.seriesSeen=[]);const key=x=>hash([x.enunciado,x.certa]);const commit=x=>{seen.push(key(x));while(seen.length>120)seen.shift();write(s);return x};if(!seen.includes(key(first)))return commit(first);for(let i=1;i<8;i++){const it=normal();if(!seen.includes(key(it)))return commit(it)}
const recipes=s.seriesRecipes||(s.seriesRecipes={});for(let t=0;t<5;t++){const a=10+Math.floor(Math.random()*10),z=a+3*(2+Math.floor(Math.random()*4))-2*(2+Math.floor(Math.random()*4))+2,actions=[];for(let k=2;k<=5;k++){for(const [i,sign,growth,dim] of [[0,1,0,2],[1,-1,0,3],[2,1,1,2],[3,-1,1,3],[4,1,2,2]]){actions.push({id:'s'+i+'k'+k,role:'series-step-'+i+'-base-'+k,requires:[[0,0,63],[1,i,i],...(i>=2?[[dim,k,k]]:[])],delta:[[0,sign*(k+growth)],[1,1]],assign:i<2?[[dim,k]]:[]})}}
const q={version:3,goal:'plan',id:'series-'+a+'-'+z,context:{domain:'number-series',initial:[a,0,0,0],limits:[63,5,5,5],target:[[0,z,z],[1,5,5]],actions,horizon:5},constraints:{budget:2400,alternatives:3}};const r=N.planner.create(N.calibration).request(q);if(!Number.isInteger(r.used)||r.used>2400)continue;const v=r.alternatives?.find(v=>Array.isArray(v.path)&&v.path.length===5&&v.path.every((id,i)=>new RegExp('^s'+i+'k[2-5]$').test(id)));if(!v||v.state[0]!==z||v.state[1]!==5)continue;const b=+v.path[0].at(-1),c=+v.path[1].at(-1),deltas=[b,-c,b+1,-c-1,b+2];if(+v.path[2].at(-1)!==b||+v.path[3].at(-1)!==c||+v.path[4].at(-1)!==b)continue;const vals=[a];for(const d of deltas)vals.push(vals.at(-1)+d);if(vals.some(x=>!Number.isInteger(x)||x<0||x>63)||vals[5]!==z||vals[5]!==vals[4]+(vals[3]-vals[2])+1)continue;
const it={final:`<div class="ens-serie">${vals.slice(0,5).map(v=>`<b>${v}</b>`).join('')}<b class="q">?</b></div><small>As diferenças alternam o sinal; cada uma cresce em magnitude de 1 em 1.</small>`,certa:String(vals[5]),tipo:'cain-series',enunciado:`Complete a série ${vals.slice(0,5).join(', ')}. As diferenças alternam o sinal e crescem em módulo a cada repetição.`,cainSeries:hash([q,v,vals])};if(seen.includes(key(it)))continue;recipes[it.cainSeries]={deltas,vals,level:p.nivel};graph(s).registrar('series:'+p.nivel,it.cainSeries,'verified_rule',true,1,null,it.cainSeries);if(Object.keys(recipes).length>100)delete recipes[Object.keys(recipes)[0]];return commit(it)}return first}catch(e){return first}}

root.NeurobicaCain={choose,verify,status,answer,observeGame,selectGames,chooseSeries};
})(globalThis);

