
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
root.NeurobicaCain={choose,verify,status,answer};
})(globalThis);

