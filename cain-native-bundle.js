
(function(root){"use strict";
const defs={},cache={};
function norm(s){const out=[];s.split('/').forEach(x=>{if(x==='..')out.pop();else if(x&&x!=='.')out.push(x)});return out.join('/')}
function sha256(input){
 const b=new TextEncoder().encode(String(input)),n=Math.ceil((b.length+9)/64)*64,buf=new Uint8Array(n);buf.set(b);buf[b.length]=128;
 const d=new DataView(buf.buffer);d.setUint32(n-4,b.length*8);d.setUint32(n-8,Math.floor(b.length*8/4294967296));
 const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2],H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19],r=(x,k)=>(x>>>k)|(x<<(32-k));
 for(let off=0;off<n;off+=64){const w=new Uint32Array(64);for(let i=0;i<16;i++)w[i]=d.getUint32(off+i*4);for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=(w[i-16]+(r(x,7)^r(x,18)^(x>>>3))+w[i-7]+(r(y,17)^r(y,19)^(y>>>10)))>>>0}
 let [a,b,c,e,f,g,h,j]=H;
 for(let i=0;i<64;i++){const s1=r(f,6)^r(f,11)^r(f,25),ch=(f&g)^(~f&h),t1=(j+s1+ch+K[i]+w[i])>>>0,s0=r(a,2)^r(a,13)^r(a,22),maj=(a&b)^(a&c)^(b&c),t2=(s0+maj)>>>0;j=h;h=g;g=f;f=(e+t1)>>>0;e=c;c=b;b=a;a=(t1+t2)>>>0}
 [a,b,c,e,f,g,h,j].forEach((x,i)=>H[i]=(H[i]+x)>>>0);}
 return H.map(x=>x.toString(16).padStart(8,'0')).join('');
}
const cryptoShim={createHash(type){if(type!=='sha256')throw Error('hash');let s='';return{update(x){s+=String(x);return this},digest(enc){if(enc!=='hex')throw Error('encoding');return sha256(s)}}}};
function load(id){if(id==='node:crypto')return cryptoShim;if(!defs[id]&&defs[id+'.js'])id+='.js';if(!defs[id]&&defs[id+'.cjs'])id+='.cjs';if(cache[id])return cache[id].exports;if(!defs[id])throw Error('module '+id);const m={exports:{}};cache[id]=m;defs[id](m,m.exports,x=>load(x==='node:crypto'?x:norm(id.split('/').slice(0,-1).join('/')+'/'+x)));return m.exports;}


defs["R17/engine/goal.js"]=function(module,exports,require){
// CAIN R15. Busca exata em repertórios finitos. Infraestrutura Codex.
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.Cain15=f()})(globalThis,function(){
'use strict';
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)),same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
function record(engine,context,name,success,reason){if(engine){engine.record(context,name,success,reason);engine.save()}}
function rational(a,b=1n){
 if(!b)return null;if(b<0n){a=-a;b=-b}
 let x=a<0n?-a:a,y=b;while(y){const t=x%y;x=y;y=t}
 return [a/x,b/x]
}
function calc([a,b],[c,d],op){
 if(op==='+')return rational(a*d+b*c,b*d);
 if(op==='−')return rational(a*d-b*c,b*d);
 if(op==='×')return rational(a*c,b*d);
 if(op==='÷')return rational(a*d,b*c);
 throw Error('Operação inválida')
}
const fmt=([a,b])=>String(a)+(b===1n?'':'/'+b);
const number=x=>Number.isSafeInteger(x)&&Math.abs(x)<=100000;
function target(numbers,goal,engine){
 if(!Array.isArray(numbers)||numbers.length<2||numbers.length>5||!numbers.every(number)||!number(goal))throw Error('Use de 2 a 5 inteiros e um alvo inteiro, todos entre −100000 e 100000.');
 const size=1<<numbers.length,tables=seq(size,()=>new Map()),result=[],seen=new Set();
 let tested=0,zero=0;
 numbers.forEach((x,i)=>tables[1<<i].set(String(x),{val:rational(BigInt(x)),text:x<0?'('+x+')':String(x),steps:[],types:[]}));
 for(let mask=1;mask<size;mask++){
 const last=mask===size-1;
 for(let a=(mask-1)&mask;a;a=(a-1)&mask){
 const b=mask^a;if(a>b)continue;
 for(const v of tables[a].values())for(const w of tables[b].values()){
 for(const [l,r,op] of [[v,w,'+'],[v,w,'−'],[w,v,'−'],[v,w,'×'],[v,w,'÷'],[w,v,'÷']]){
 tested++;const z=calc(l.val,r.val,op);if(!z){zero++;continue}
 if(last&&(z[1]!==1n||z[0]!==BigInt(goal)))continue;
 const id=fmt(z);
 const commutative=op==='+'||op==='×';
 const text=commutative&&l.text>r.text?'('+r.text+' '+op+' '+l.text+')':'('+l.text+' '+op+' '+r.text+')';
 if(!last&&tables[mask].has(text))continue;
 const steps=[...l.steps,...r.steps,fmt(l.val)+' '+op+' '+fmt(r.val)+' = '+id];
 const types=[...l.types,...r.types,op];
 if(last){
 if(!seen.has(text)){seen.add(text);result.push({text,steps,types,goal})}
 }else tables[mask].set(text,{val:z,text,steps,types})
 }
 }
 }}
 const diversity=new Set();result.sort((a,b)=>a.text.length-b.text.length);
 const groups=[],rest=[];
 for(const path of result){const key=path.types.slice().sort().join('');if(!diversity.has(key)){groups.push(path);diversity.add(key)}else rest.push(path)}
 record(engine,'alvo exato','usar '+numbers.length+' entradas',!!result.length,goal+' · '+tested+' combinações');
 return {numbers,goal,ok:!!result.length,tested,zero,retained:result.length,groups:groups.length,paths:groups.concat(rest).slice(0,16)}
}
// Gere identidades de adição pela igualdade dos coeficientes de x e y.
function sums(x,y){
 if(!number(x)||!number(y))throw Error('Duas entradas inteiras necessárias');
 const nodes=[{a:1,b:0,e:'x'},{a:0,b:1,e:'y'}],bank=[nodes];
 const out=[];
 for(let depth=1;depth<=4;depth++){
 const pool=new Map();
 for(let l=0;l<depth;l++)for(const u of bank[l])for(const v of bank[depth-l-1])for(const sign of [1,-1]){
 if(sign===1&&u.e>v.e)continue;
 const a=u.a+sign*v.a,b=u.b+sign*v.b;
 if((a===0&&b===0)||Math.max(Math.abs(a),Math.abs(b))>5)continue;
 const e='('+u.e+(sign===1?' + ':' − ')+v.e+')',key=[a,b].join(',');
 if(a===1&&b===1&&(depth===1||(!e.includes('(x + y)')&&!e.includes('(y + x)'))))out.push({e,depth,result:x+y,proof:[a,b]});
 if(!pool.has(key))pool.set(key,{a,b,e})
 }
 bank.push([...pool.values()])
 }
 return out.slice(0,12)
}
const vectors=[[1,0],[0,1],[1,1],[1,-1]];
const atoms=vectors.flatMap((u,i)=>vectors.map((v,j)=>({u,v,id:4*i+j,coeff:u.flatMap(a=>v.map(b=>a*b))})));
const presets={
 giro:[[1,0,0,-1],[0,1,1,0]],
 projecao:[[1,0,0,1],[0,1,-1,0]],
 produto:[[1,0,0,0],[0,1,1,0],[0,0,0,1]]
};
function choices(n,r=[],i=0,out=[]){
 if(r.length===n){out.push(r);return out}
 for(let j=i;j<=16-n+r.length;j++)choices(n,[...r,j],j+1,out);
 return out
}
function rowsFor(ids,targets){
 const matches=targets.map(()=>null);
 for(let code=1;code<3**ids.length;code++){
 let k=code;const signs=ids.map(()=>{const s=[0,1,-1][k%3];k=Math.floor(k/3);return s});
 const coeff=[0,0,0,0];
 ids.forEach((id,i)=>atoms[id].coeff.forEach((v,j)=>coeff[j]+=v*signs[i]));
 targets.forEach((r,i)=>{if(same(r,coeff)&&(!matches[i]||cost(signs)<cost(matches[i])))matches[i]=signs})
 }
 return matches.every(Boolean)?matches:null
}
const cost=row=>Math.max(0,row.filter(Boolean).length-1);
function certify(tool,targets){
 if(!Array.isArray(tool?.ids)||!tool.ids.every(i=>Number.isInteger(i)&&i>=0&&i<16)||new Set(tool.ids).size!==tool.ids.length||!Array.isArray(tool.rows)||tool.rows.length!==targets.length)return false;
 return tool.rows.every((row,t)=>Array.isArray(row)&&row.length===tool.ids.length&&row.every(x=>[-1,0,1].includes(x))&&targets[t].every((expected,j)=>{
 let actual=0;for(let i=0;i<row.length;i++){const {u,v}=atoms[tool.ids[i]];actual+=row[i]*u[Math.floor(j/2)]*v[j%2]}
 return expected===actual
 }))
}
function linear(row,labels){
 let e='';row.forEach((x,i)=>{if(x)e+=(x===1?(e?' + ':''):(e?' - ':'-'))+labels[i]});return e||'0'
}
function build(ids,rows){
 const parts=[],expressions=[],cache=new Map();
 function make(v,labels){
 const e=linear(v,labels);if(!cost(v))return e;
 if(!cache.has(e)){const name='s'+(cache.size+1);cache.set(e,name);parts.push(name+' = '+e)}
 return cache.get(e)
 }
 for(const id of ids){
 const {u,v}=atoms[id];expressions.push(make(u,['a','b'])+' * '+make(v,['c','d']))
 }
 const labels=ids.map((_,i)=>'p'+(i+1));
 const lines=[...parts,...expressions.map((e,i)=>labels[i]+' = '+e)],outputs=rows.map(r=>linear(r,labels));
 const js='function combinar(a,b,c,d){\n'+lines.map(x=>'  const '+x+';').join('\n')+'\n  return ['+outputs.join(', ')+'];\n}';
 return {ids,rows,lines,outputs,js,products:ids.length,adds:parts.length+rows.reduce((s,x)=>s+cost(x),0)}
}
function validate(t){
 if(!Array.isArray(t)||t.length<1||t.length>4||t.some(r=>!Array.isArray(r)||r.length!==4||!r.some(Boolean)||!r.every(x=>[-1,0,1].includes(x))))throw Error('Cada saída precisa de quatro coeficientes −1, 0 ou 1 e pelo menos um termo.');
}
function solve(t,engine,limit=4){
 validate(t);if(![1,2,3,4].includes(limit))throw Error('Limite inválido');
 const direct=seq(4,i=>i).filter(i=>t.some(r=>r[i])),trace=[],solutions=[];

 const existing=(engine?.state?.tools15||[]).filter(z=>certify(z,t));
 const known=(engine?.state?.tools15||[]).filter(z=>Array.isArray(z.ids)).map(z=>z.ids.join(','));
 const prior=new Set(known);
 for(let size=1;size<=Math.min(limit,direct.length);size++){
 const sets=choices(size);sets.sort((a,b)=>Number(prior.has(b.join(',')))-Number(prior.has(a.join(','))));
 let first=0;
 for(const ids of sets){
 const rows=rowsFor(ids,t);
 if(rows){
 const sol=build(ids,rows);
 if(!certify(sol,t))throw Error('Falha na prova independente');
 if(!solutions.length)first=sets.indexOf(ids)+1;
 solutions.push(sol)
 }}
 trace.push({size,tried:sets.length,count:solutions.length,first});
 record(engine,'síntese de produtos',size+' produtos',!!solutions.length,sets.length+' conjuntos, '+solutions.length+' válidos');
 if(solutions.length)break
 }
 solutions.sort((a,b)=>a.adds-b.adds);
 const best=solutions[0];
 const transferred=!!best&&prior.has(best.ids.join(','))&&!existing.length;
 if(best&&engine){
 engine.state.tools15=[{ids:best.ids,rows:best.rows},...(engine.state.tools15||[]).filter(z=>JSON.stringify(z.rows)!==JSON.stringify(best.rows)||!same(z.ids,best.ids))].slice(0,24);
 record(engine,'ferramenta composta',best.ids.join('/'),true,'coeficientes verificados')
 }
 return {ok:!!best,targets:t,trace,count:solutions.length,direct:direct.length,directAdds:t.reduce((s,r)=>s+cost(r),0),known:existing.length>0,transferred,solutions:solutions.slice(0,16)}
}
function evaluate(tool,values){
 if(values.length!==4||!values.every(number))throw Error('Use quatro inteiros de −100000 a 100000.');
 const [a,b,c,d]=values,z=tool.ids.map(i=>{const {u,v}=atoms[i];return (u[0]*a+u[1]*b)*(v[0]*c+v[1]*d)});
 return tool.rows.map(r=>r.reduce((s,v,i)=>s+v*z[i],0))
}
function stack(tool,values){
 if(!certify(tool,presets.giro)||!Array.isArray(values)||values.length!==6||!values.every(x=>Number.isInteger(x)&&Math.abs(x)<=100))throw Error('Use três pares inteiros até 100.');
 const [a,b,c,d,e,f]=values;
 const mid=evaluate(tool,[a,b,c,d]),result=evaluate(tool,[...mid,e,f]);
 return {mid,result,products:tool.products*2,direct:8}
}
function infer(samples,engine){
 if(!Array.isArray(samples)||samples.length<6||samples.length>64||samples.some(x=>!Array.isArray(x)||x.length!==6||!x.every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=1000000)||!x.slice(0,4).every(v=>Math.abs(v)<=100)))throw Error('Informe de 6 a 64 linhas de seis inteiros. Entradas de −100 a 100.');
 const cut=samples.length-Math.ceil(samples.length/4),train=samples.slice(0,cut),test=samples.slice(cut);
 if(new Set(samples.map(r=>r.slice(0,4).join(','))).size!==samples.length)throw Error('Repita o teste com entradas distintas.');
 const family=seq(81,i=>seq(4,j=>Math.floor(i/3**j)%3-1)).filter(t=>t.some(Boolean));
 const rows=[0,1].map(i=>family.filter(([u,v,w,z])=>train.every(([a,b,c,d,x,y])=>u*a*c+v*a*d+w*b*c+z*b*d===(i?y:x))));
 if(rows.some(r=>r.length!==1))return {ok:false,reason:rows.some(r=>!r.length)?'Sem explicação no repertório':'Várias explicações. Forneça mais exemplos.',counts:rows.map(x=>x.length)};
 const targets=rows.map(r=>r[0]),r=solve(targets),tool=r.solutions[0];
 const checks=test.map(row=>({input:row.slice(0,4),pred:evaluate(tool,row.slice(0,4)),expected:row.slice(4)}));
 const ok=checks.every(row=>same(row.pred,row.expected));
 record(engine,'induzir meta','duas saídas',ok,ok?'teste reservado':'contraexemplo');
 if(!ok)return {ok:false,reason:'Rejeitada por um contraexemplo reservado.',checks};
 return {...(engine?solve(targets,engine):r),checks,trainCount:cut}
}
function compose(tool){
 if(!certify(tool,presets.giro))throw Error('A composição exige a regra de giro.');
 return tool.js+'\nfunction aplicarTres(a,b,c,d,e,f){\n  const [x,y]=combinar(a,b,c,d);\n  return combinar(x,y,e,f);\n}'
}

return {infer,compose,sums,target,solve,certify,evaluate,stack,presets,linear}
});

};
defs["R17/engine/translate.js"]=function(module,exports,require){
// CAIN R17. Infraestrutura de síntese por Codex.
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make();else root.Cain17=make()})(globalThis,function(){
'use strict';
const arr=(n,f)=>Array.from({length:n},(_,i)=>f(i)),mod=(x,p)=>((x%p)+p)%p;
function axes(p){
 return [['x',(x,y)=>x],['y',(x,y)=>y],...arr(p-1,k=>['x+'+(k+1)+'y',(x,y)=>x+(k+1)*y]),['xy',(x,y)=>x*y],['x²+y²',(x,y)=>x*x+y*y],['x²+y',(x,y)=>x*x+y],['x+y²',(x,y)=>x+y*y],['|x−y|',(x,y)=>Math.abs(x-y)]]
}
function parse(txt){
 const rows=txt.trim().split(/\s+/);
 if(rows.length<2||rows.length>64||rows[0].length<2||rows[0].length>64||rows.some(s=>s.length!==rows[0].length||/[^01?]/.test(s)))throw Error('Use de 2 a 64 linhas e colunas, todas com a mesma largura. Digite 0, 1 e ?.');
 return rows
}
function solve(txt){
 const rows=parse(txt),w=rows[0].length,h=rows.length,s=rows.join(''),seen=[],holes=[];
 for(let i=0;i<s.length;i++)(s[i]==='?'?holes:seen).push(i);
 if(!seen.length)throw Error('Informe ao menos uma casa.');
 let tried=0,valid=0,first=null,base=0;
 const known=new Uint16Array(s.length),support=new Float64Array(s.length), votes=new Uint8Array(s.length),examples=[];
 for(const p of [3,5,7,11,13]){
 const names=axes(p),maps=names.map(([_,f])=>Uint8Array.from(arr(s.length,i=>mod(f(i%w,Math.floor(i/w)),p))));
 for(let a=0;a<maps.length;a++)outer:for(let b=a+1;b<maps.length;b++){
 tried++;
 const A=maps[a],B=maps[b],group=arr(2*p,i=>i),bit=arr(2*p,i=>0),tree=[];
 for(const i of seen){
 const u=A[i],v=p+B[i],g=group[u],k=group[v],shift=bit[u]^bit[v]^Number(s[i]);
 if(g===k){if(shift)continue outer;continue}
 for(let j=0;j<2*p;j++)if(group[j]===k){group[j]=g;bit[j]^=shift}
 tree.push(i)
 }
 valid++;if(a===0&&b===1)base++;
 const rule={p,a,b,u:names[a][0],v:names[b][0],left:bit.slice(0,p),right:bit.slice(p),tree,group};
 if(!first)first=rule;
 if(examples.length<5)examples.push(rule);
 for(const i of holes){
 const u=A[i],v=p+B[i];known[i]+=group[u]===group[v];support[i]+=group[u]===group[v]?(bit[u]^bit[v]):.5;votes[i]|=group[u]===group[v]?1<<(bit[u]^bit[v]):3
 }
 }}
 const output=rows.map((row,y)=>Array.from(row,(c,x)=>c!=='?'?c:({1:'0',2:'1'}[votes[y*w+x]]||'?')).join(''));
 const unresolved=output.join('').split('?').length-1;
 let question,best=-Infinity;
 for(const i of holes)if(votes[i]===3){
 // Expected eliminated models, then balance, with a dispersed tie break
 const bias=support[i]-valid/2;
 const score=known[i]/2-2*bias*bias/valid+((i*0.61803398875)%1)*.00001;
 if(score>best){question=i;best=score}
 }
 return {question,w,h,tried,valid,base,first,examples,observed:seen.length,missing:holes.length,resolved:holes.length-unresolved,unresolved,output}
}
function demo(seed=17,n=32){
 let state=seed>>>0;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const p=[5,7,11,13][seed%4],list=axes(p),a=2+Math.floor(rand()*(p-1)),b=p+1+seed%5;
 const bits=()=>arr(p,i=>i<2?i:Math.floor(rand()*2)),A=bits(),B=bits();
 const truth=arr(n,y=>arr(n,x=>A[mod(list[a][1](x,y),p)]^B[mod(list[b][1](x,y),p)]).join(''));
 const input=truth.map((row,y)=>[...row].map((c,x)=>x<n*.7&&y<n*.7&&rand()<.42?c:'?').join('')).join('\n');
 return {seed,input,truth}
}
return {solve,demo,parse,axes}
});

};
defs["R17/engine/contract.js"]=function(module,exports,require){
// CAIN 17 | Contrato de experimentação local. Infraestrutura Codex.
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make(require('./goal'),require('./translate'));else root.CainLab17=make(root.Cain15,root.Cain17)})(globalThis,function(G,T){
'use strict';
const arr=(n,f)=>Array.from({length:n},(_,i)=>f(i)),copy=x=>JSON.parse(JSON.stringify(x));
function assert(ok,msg='Pedido inválido'){if(!ok)throw Error(msg)}
function rng(seed){return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)}}
function tool(grid){
 const r=T.solve(grid);assert(r.valid>0,'Nenhuma representação compatível');
 if(r.valid!==1||new Set(r.first.group).size!==1)return {scope:'consenso local',grid:r.output,candidates:r.tried,valid:r.valid};
 const {a,b,p,left,right}=r.first;
 return {a,b,p,left,right,rule:[r.first.u,r.first.v],candidates:r.tried,links:r.first.tree}
}
function partition(t,jobs){
 const axes=t.grid?null:T.axes(t.p),out=[[],[]];
 for(const [id,x,y] of jobs){
 assert(Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&Math.max(Math.abs(x),Math.abs(y))<10000);
 if(t.grid){
 const v=t.grid[y]?.[x];assert(v==='1'||v==='0','Falta evidência para esta tarefa');out[+v].push(id);continue
 }
 const index=k=>(axes[k][1](x,y)%t.p+t.p)%t.p;
 out[t.left[index(t.a)]^t.right[index(t.b)]].push(id)
 }return out
}
function experiment(input){
 const r=T.solve(input),i=r.question;
 if(i===undefined)return {valid:r.valid,question:null};
 const y=Math.floor(i/r.w),x=i%r.w;
 const hypotheses=[0,1].map(color=>{
 const rows=T.parse(input);rows[y]=rows[y].slice(0,x)+color+rows[y].slice(x+1);
 const s=T.solve(rows.join('\n'));return {color,valid:s.valid,pending:s.unresolved,first:s.first}
 });
 return {valid:r.valid,question:{x,y},hypotheses}
}
function recipe(seed){
 const pool=[],rand=rng(seed);
 for(let a=1;a<8;a++)for(let b=1;b<8;b++)for(let c=1;c<8;c++){
 const t=a^b^c;
 if(!t||[a,b,c,a^b,a^c,b^c].includes(t))continue;
 if([a,b,c].every(x=>(x&(x-1))===0))continue;
 pool.push({effects:[a,b,c],target:t})
 }
 return {...pool[rand(pool.length)],choices:pool.length}
}
function operator(b){
 checkBoard(b);
 const rows=arr(8,i=>null),queue=[0];rows[0]=[];
 for(const state of queue)for(let j=0;j<3;j++){
 const next=state^b.effects[j];
 if(!rows[next]){rows[next]=rows[state].concat(j);queue.push(next)}
 }
 let tested=0;
 for(let s=0;s<8;s++)for(let t=0;t<8;t++){
 const path=rows[s^t];
 if(path){assert(path.reduce((m,j)=>m^b.effects[j],s)===t);tested++}
 }
 return {rows,tested,source:'function converter(atual,alvo){return '+JSON.stringify(rows)+'[atual^alvo]}'}
}
function setup(seed){
 const random=rng(seed+149),n=7,v=recipe(seed),layout=arr(n*n,i=>i);
 for(let i=48;i>0;i--){let j=random(i+1);[layout[i],layout[j]]=[layout[j],layout[i]]}
 const inside=layout.filter(i=>i>0&&i<48),pads=inside.slice(0,3);
 const walls=inside.slice(3).filter(i=>i%7===3&&i>7&&i<42&&!pads.some(k=>k===i-1||k===i+1));
 return {n,pads,walls,effects:v.effects,target:v.target,choices:v.choices,exit:48,start:0}
}
function checkBoard(b){
 assert(b&&Number.isInteger(b.n)&&b.n>=3&&b.n<=12);
 const n=b.n*b.n;
 assert(Array.isArray(b.pads)&&b.pads.length===3&&Array.isArray(b.walls)&&b.walls.length<=n);
 const cells=[b.start,b.exit,...b.pads,...b.walls];
 assert(cells.every(i=>Number.isInteger(i)&&i>=0&&i<n)&&new Set(cells).size===cells.length);
 assert(Array.isArray(b.effects)&&b.effects.length===3&&[...b.effects,b.target].every(i=>Number.isInteger(i)&&i>0&&i<=7))
}
function transitions(b,s){
 const n=b.n,i=s>>3,m=s&7;
 return [i-1,i+1,i-n,i+n].filter(j=>j>=0&&j<n*n&&Math.abs(j%n-i%n)+Math.abs(Math.floor(j/n)-Math.floor(i/n))===1&&!b.walls.includes(j)).map(j=>8*j+(m^(b.effects[b.pads.indexOf(j)]||0)))
}
// The generated function uses only its board and its bounded parameters.
function reverseWave(b,method,budget,fuel){
 const end=b.exit*8+b.target,origin=8*b.start,next=new Map([[end,-1]]);
 let layer=[end],used=0,peak=1;
 for(let d=0;d<=fuel&&layer.length;d++){
 const wave=[];
 for(const t of layer){
 if(used===budget)return {path:[],used,peak,reason:'orçamento'};
 used++;
 if(t===origin){
 const path=[t];while(path.at(-1)!==end)path.push(next.get(path.at(-1)));
 return {path,used,peak,cost:path.length-1}
 }
 if(d===fuel)continue;
 const pos=t>>3,mask=(t&7)^(b.effects[b.pads.indexOf(pos)]||0);
 for(const n of transitions(b,t)){
 const s=((n>>3)<<3)+mask;
 if(!next.has(s)){next.set(s,t);wave.push(s)}
 }
 }
 layer=wave;peak=Math.max(peak,wave.length)
 }
 return {path:[],used,peak,reason:'sem rota nesta busca'}
}
function pathfind(b,method,budget,fuel){
 const start=b.start*8,goal=b.exit*8+b.target,front=[start],dist={[start]:0},prev={},done=new Set();
 let used=0,peak=1;
 function metric(s){
 const i=s>>3,n=b.n;
 const d=Math.abs(i%n-b.exit%n)+Math.abs(Math.floor(i/n)-Math.floor(b.exit/n));
 const z=(s&7)^b.target,c=(z&1)+((z>>1)&1)+(z>>2);
 return method.type==='fila'?0:dist[s]+d*method.distance+c*method.signal
 }
 while(front.length&&used<budget){
 let k=0;
 if(method.type!=='fila')for(let j=1;j<front.length;j++){
 const a=metric(front[j]),b0=metric(front[k]);
 if(a<b0||a===b0&&method.deep&&dist[front[j]]>dist[front[k]])k=j
 }
 const s=front.splice(k,1)[0];done.add(s);used++;
 if(s===goal){
 const path=[s];while(path[0]!==start)path.unshift(prev[path[0]]);
 return {path,used,peak,cost:path.length-1}
 }
 if(dist[s]>=fuel)continue;
 for(const t of transitions(b,s)){
 if(done.has(t)||dist[t]<=dist[s]+1)continue;
 dist[t]=dist[s]+1;prev[t]=s;if(!front.includes(t))front.push(t)
 }
 peak=Math.max(peak,front.length)
 }
 return {path:[],used,peak,reason:front.length?'orçamento':'sem rota nesta busca'}
}
function valid(b,path,fuel){
 return Array.isArray(path)&&path.length>=2&&path.length<=fuel+1&&path[0]===b.start*8&&path.at(-1)===8*b.exit+b.target&&path.slice(1).every((t,i)=>transitions(b,path[i]).includes(t))
}
function methods(){
 let list=[{type:'fila',id:'fila'},{type:'onda',id:'onda'}];
 for(const distance of [1,2,4])for(const signal of [0,1,3])for(const deep of [false,true])list.push({type:'prioridade',distance,signal,deep,id:[distance,signal,+deep].join('/')});
 return list
}
function create(memory={}){
 const pending=new Map(),stats=Object.create(null);let serial=0;
 for(const [k,v] of Object.entries(memory))if((/^(soma|particionar)\|([+×÷−-]{3}|eixos)$/.test(k)||/^(jogo|rota)\|(fila|onda|[124]\/[013]\/[01])$/.test(k))&&Number.isSafeInteger(v.n)&&v.n>0&&Number.isFinite(v.loss)&&v.loss>=0)stats[k]={n:v.n,loss:v.loss};
 function request(q){
 assert(q&&q.version===1&&typeof q.id==='string'&&q.id.length<=80&&q.context&&q.constraints);
 const {goal,context:c,constraints:k}=q;
 function register(response){
 const ticket=q.id+'/'+(++serial);
 if(pending.size>=64)pending.delete(pending.keys().next().value);
 const attempts=response.alternatives.map((x,i)=>{
 const id=goal==='soma'?x.types.slice().sort().join(''):'eixos';
 x.method={id};return {method:{id},used:response.used,cost:0}
 });
 pending.set(ticket,{goal,attempts,allowed:attempts.map(a=>a.method.id)});
 return {...response,ticket}
 }
 assert(Number.isInteger(k.budget)&&k.budget>=1&&k.budget<=100000);
 if(goal==='soma'){
 assert(Array.isArray(c.values)&&c.values.length===4&&c.values.every(x=>Number.isInteger(x)&&x>0&&x<=99)&&Number.isInteger(c.target));
 if(k.budget<10000)return {id:q.id,version:1,alternatives:[],reason:'Reserva mínima de 10.000 combinações',used:0};
 const z=G.target(c.values,c.target);assert(z.tested<=k.budget);
 return register({version:1,id:q.id,used:z.tested,alternatives:z.paths.slice(0,z.groups),rejectedZero:z.zero})
 }
 if(goal==='particionar'){
 assert(Array.isArray(c.jobs)&&c.jobs.length<=1000&&typeof c.grid==='string'&&c.grid.length<5000);
 if(k.budget<476)return {id:q.id,version:1,alternatives:[],used:0,reason:'São necessários 476 pares'};
 const t=tool(c.grid),groups=partition(t,c.jobs);
 return register({id:q.id,version:1,used:476,alternatives:[{tool:t,groups}]})
 }
 assert(['jogo','rota'].includes(goal));checkBoard(c.board);
 assert(Number.isInteger(k.fuel)&&k.fuel>=1&&k.fuel<=2000);
 const b=copy(c.board),all=methods(),attempts=[],alternatives=[],known=new Set();
 const score=m=>{let x=stats[goal+'|'+m.id];return x?x.loss/x.n:1e6};
 all.sort((x,y)=>score(x)-score(y));
 let used=0;
 for(const m of all){
 if(used>=k.budget)break;
 const cap=Math.min(8*b.n*b.n,k.budget-used);
 const algorithm=m.id==="onda"?reverseWave:pathfind;const r=algorithm(b,m,cap,k.fuel);used+=r.used;
 const ok=valid(b,r.path,k.fuel),key=r.path.join(',');
 attempts.push({method:m,used:r.used,peak:r.peak,cost:r.cost,ok,reason:r.reason});
 if(!ok||known.has(key))continue;
 known.add(key);
 alternatives.push({method:m,...r,source:'function executar(board){'+transitions.toString()+';'+algorithm.toString()+';return '+algorithm.name+'(board,'+JSON.stringify(m)+','+cap+','+k.fuel+');}'})
 }
 alternatives.sort((a,b)=>a.cost-b.cost||a.used-b.used);
 const ticket=q.id+'/'+(++serial);
 if(pending.size>=64)pending.delete(pending.keys().next().value);
 pending.set(ticket,{goal,attempts:copy(attempts),allowed:alternatives.map(a=>a.method.id)});
 return {version:1,id:q.id,ticket,used,alternatives,attempts,remaining:k.budget-used}
 }
 function feedback(ticket,items){
 const rec=pending.get(ticket);assert(rec&&Array.isArray(items)&&items.length<=rec.allowed.length);
 const seen=new Set();
 for(const item of items){assert(rec.allowed.includes(item.method)&&!seen.has(item.method)&&typeof item.ok==='boolean');seen.add(item.method)}
 for(const item of items){
 const a=rec.attempts.find(a=>a.method.id===item.method);
 const key=rec.goal+'|'+item.method,st=stats[key]??={n:0,loss:0};
 st.n++;st.loss+=item.ok?a.used+10*a.cost:100000
 }
 pending.delete(ticket);return copy(stats)
 }
 return {request,feedback,memory:()=>copy(stats)}
}
function sound(board,path){
 const rate=16000,len=1600,pcm=new Int16Array(len*(path.length-1));let state=31;
 for(let k=1;k<path.length;k++){
 const delta=(path[k]^path[k-1])&7;
 for(let i=0;i<len;i++){
 state=(Math.imul(state,1664525)+1013904223)>>>0;
 const t=i/rate,noise=state/2147483648-1;
 const v=delta?.55*Math.sin(6.2831853*(180+delta*90+1600*t)*t)+.2*noise:.3*noise;
 pcm[(k-1)*len+i]=Math.round(v*26000*Math.exp(-t*(delta?32:140))*Math.min(i/30,1))
 }}
 return {pcm,rate}
}
return {operator,create,setup,tool,partition,experiment,transitions,valid,sound,methods}
});

};
defs["R18/engine/contract.js"]=function(module,exports,require){
/* CAIN R18 | bounded typed research synthesis. No eval, network, arbitrary code, or music. */
(function(root,make){
 if(typeof module==="object"&&module.exports)module.exports=make(require("../../R17/engine/contract"));
 else root.CainLab18=make(root.CainLab17);
})(globalThis,function(Old){
"use strict";
const clone=x=>JSON.parse(JSON.stringify(x)), seq=n=>Array.from({length:n},(_,i)=>i);
const reject=(ok,msg)=>{if(!ok)throw Error(msg||"invalid contract")};
const bit=(m,i)=>(m>>i)&1;
const MASK=n=>(1<<(1<<n))-1;
function checkN(n){reject(Number.isInteger(n)&&n>=1&&n<=3,"one to three Boolean inputs");return n}
function variables(n){const rows=1<<n;return seq(n).map(i=>seq(rows).reduce((m,x)=>m|(((x>>i)&1)<<x),0))}
function astMask(ast,n,depth=0,counter={n:0}){
 reject(ast&&typeof ast==="object"&&depth<=32&&++counter.n<=127,"invalid or oversized AST");
 const full=MASK(n);
 if(ast.op==="var"){reject(Number.isInteger(ast.i)&&ast.i>=0&&ast.i<n,"var");return variables(n)[ast.i]}
 if(ast.op==="const"){reject(ast.v===0||ast.v===1,"const");return ast.v?full:0}
 if(ast.op==="nand")return (~(astMask(ast.a,n,depth+1,counter)&astMask(ast.b,n,depth+1,counter)))&full;
 throw Error("unsupported AST opcode");
}
function astSize(ast,depth=0){reject(ast&&depth<=32,"AST depth");return ast.op==="nand"?1+astSize(ast.a,depth+1)+astSize(ast.b,depth+1):1}
function examples(n,items){
 reject(Array.isArray(items)&&items.length>0&&items.length<=32,"observations required");
 const m=new Map();
 for(const x of items){
  reject(x&&Number.isInteger(x.row)&&x.row>=0&&x.row<(1<<n)&&(x.value===0||x.value===1),"invalid observation");
  if(m.has(x.row)&&m.get(x.row)!==x.value)return {conflict:true,map:m};
  m.set(x.row,x.value);
 }
 return {conflict:false,map:m}
}
function fits(mask,map){for(const [row,v] of map)if(bit(mask,row)!==v)return false;return true}
function budgetMeter(limit){
 reject(Number.isInteger(limit)&&limit>=1&&limit<=100000,"budget 1..100000");
 return {limit,used:0,charge(n=1){if(this.used+n>this.limit)return false;this.used+=n;return true}};
}
function library(n,maxNodes,meter,extra=[]){
 checkN(n);reject(Number.isInteger(maxNodes)&&maxNodes>=1&&maxNodes<=31,"maxNodes 1..31");
 const best=new Map(),buckets=Array.from({length:maxNodes+1},()=>[]),full=MASK(n);
 function add(mask,ast,size,parents=[]){
  if(best.has(mask)||size>maxNodes)return false;
  const q={mask,ast,size,parents};best.set(mask,q);buckets[size].push(q);return true;
 }
 // Starting atoms are actual primitives, not pre-authored named target formulae.
 add(0,{op:"const",v:0},1);add(full,{op:"const",v:1},1);
 variables(n).forEach((m,i)=>add(m,{op:"var",i},1));
 // Optional imported primitives not used by R18; R19 composes verified fragments separately.
 let bounded=false;
 outer:for(let cost=3;cost<=maxNodes;cost+=2){
  for(let a=1;a<=cost-2;a+=2){
   const b=cost-a-1;if(a>b)continue;
   for(let i=0;i<buckets[a].length;i++)for(let j=0;j<buckets[b].length;j++){
    if(a===b&&j<i)continue;
    if(!meter.charge()){bounded=true;break outer}
    const x=buckets[a][i],y=buckets[b][j];
    add((~(x.mask&y.mask))&full,{op:"nand",a:x.ast,b:y.ast},cost);
   }
  }
  if(best.size===full+1)break;
 }
 return {best,complete:!bounded,saturated:best.size===full+1,searchNodes:maxNodes,used:meter.used}
}
function resultFor(n,map,candidates,meter,detail={}){
 const unique=[...new Map(candidates.map(x=>[x.mask,x])).values()].sort((a,b)=>(a.size||0)-(b.size||0)||a.mask-b.mask);
 const unknown=seq(1<<n).filter(i=>!map.has(i));let question=null,score=-1,consensus=[];
 for(const row of unknown){
  if(!unique.length)break;
  if(!meter.charge(unique.length)){detail.consensus_incomplete=true;break;}
  const k=unique.reduce((s,x)=>s+bit(x.mask,row),0);
  if(k===0||k===unique.length){consensus.push({row,value:k?1:0});continue}
  const split=Math.min(k,unique.length-k);
  if(split>score){score=split;question={row,zero:unique.length-k,one:k}}
 }
 return {status:unique.length===0?(detail.complete?"unsupported":"abstain_budget"):unique.length===1?(detail.complete||map.size===(1<<n)?"proposed":"abstain_budget"):"ambiguous",hypotheses:unique.length,question,consensus,used:meter.used,budget_remaining:meter.limit-meter.used,
  limit:"agreement only within explored bounded hypothesis space; receptor must validate unseen examples",...detail,
  alternatives:unique.slice(0,8).map((x,i)=>({id:"h-"+x.mask+"-"+i,mask:x.mask,...(x.ast?{ast:x.ast}:{}),...(x.map?{role_map:x.map,invert:x.inv}:{}),...(x.parents?{parents:x.parents}:{}),size:x.size||null}))}
}
function synth(c,k){
 const n=checkN(c.n),observed=examples(n,c.examples),meter=budgetMeter(k.budget),maxNodes=k.maxNodes??15;
 if(observed.conflict)return {status:"contradiction",alternatives:[],used:0,reason:"same input with incompatible labels"};
 const lib=library(n,maxNodes,meter);
 const candidates=[];let classified=true;
 for(const x of lib.best.values()){if(!meter.charge(observed.map.size)){classified=false;break;}if(fits(x.mask,observed.map))candidates.push(x);}
 return resultFor(n,observed.map,candidates,meter,{method:"semantic_cost_enumeration",complete:lib.complete&&classified,saturated:lib.saturated,semantic_programs:lib.best.size,n,maxNodes})
}
function permutations(n){
 const out=[];function rec(a){if(a.length===n){out.push(a);return}for(let i=0;i<n;i++)if(!a.includes(i))rec([...a,i])}rec([]);return out
}
function mapTruth(source,n,perm,inv){
 let mask=0;
 for(let target=0;target<(1<<n);target++){
  let row=0;for(let i=0;i<n;i++)row|=(((target>>perm[i])&1)^((inv>>i)&1))<<i;
  mask|=bit(source,row)<<target;
 }return mask
}
function analog(c,k,prior=[]){
 const n=checkN(c.n),m=budgetMeter(k.budget),full=MASK(n),obs=examples(n,c.examples);
 reject(Number.isInteger(c.sourceTruth)&&c.sourceTruth>=0&&c.sourceTruth<=full,"source truth table");
 reject(Array.isArray(c.sourceRoles)&&Array.isArray(c.targetRoles)&&c.sourceRoles.length===n&&c.targetRoles.length===n&&new Set(c.sourceRoles).size===n&&new Set(c.targetRoles).size===n&&[...c.sourceRoles,...c.targetRoles].every(x=>typeof x==="string"&&x.length<=40),"typed role labels");
 if(obs.conflict)return {status:"contradiction",alternatives:[],used:0,reason:"conflicting target examples"};
 let done=true;const found=[];
 if(obs.map.size===(1<<n)){
  for(const x of prior.filter(x=>x.n===n&&x.sourceTruth===c.sourceTruth)){
   if(!m.charge((1<<n)+obs.map.size))break;
   const mask=mapTruth(c.sourceTruth,n,x.role_map,x.invert);
   if(fits(mask,obs.map))return resultFor(n,obs.map,[{mask,map:x.role_map,inv:x.invert,size:1,parents:[x.receipt]}],m,{method:"verified_relation_reuse",complete:true,n,scope:"complete target truth checked; historical mapping reused"})
  }
 }
 outer:for(const perm of permutations(n))for(let inv=0;inv<(1<<n);inv++){
  if(!m.charge(1<<n)){done=false;break outer}
  const x=mapTruth(c.sourceTruth,n,perm,inv);
  if(!m.charge(obs.map.size)){done=false;break outer;}
  if(fits(x,obs.map))found.push({mask:x,map:perm,inv,size:1});
 }
 return resultFor(n,obs.map,found,m,{method:"relation_role_isomorphism",complete:done,sourceTruth:c.sourceTruth,n,relation_mappings:found.length})
}
// Original single sound effect: chirp with two RMS plateaus. No melody, song, sample, or protected material.
function effect(c,k){
 const b=budgetMeter(k.budget),rate=16000;
 reject(Number.isInteger(c.duration_ms)&&c.duration_ms>=80&&c.duration_ms<=600,"duration 80..600ms");
 const num=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
 reject(num(c.start_hz,120,1800)&&num(c.end_hz,120,1800)&&num(c.early_rms,.015,.3)&&num(c.late_rms,.015,.3),"descriptor out of supported range");
 const N=Math.round(c.duration_ms*rate/1000),f0=1.5*c.start_hz-.5*c.end_hz,f1=1.5*c.end_hz-.5*c.start_hz;
 if(f0<60||f1<60||Math.max(f0,f1)>=4000)return {status:"unsupported",used:0,alternatives:[],reason:"requested sweep outside safe oscillator range"};
 if(!b.charge(N))return {status:"abstain_budget",used:0,alternatives:[],reason:"budget insufficient for complete effect"};
 const a=Math.SQRT2*c.early_rms,z=Math.SQRT2*c.late_rms,pcm=[];
 for(let i=0;i<N;i++){
  const t=(i+.5)/N,seconds=i/rate;
  let env=t<.1?a*t/.1:t<=.4?a:t<.6?a+(z-a)*(t-.4)/.2:t<=.9?z:z*(1-t)/.1;
  const phase=2*Math.PI*(f0*seconds+(f1-f0)*seconds*seconds/(2*(N/rate)));
  pcm.push(Math.round(32767*env*Math.sin(phase)));
 }
 return {status:"proposed",method:"descriptor_to_envelope_chirp",used:b.used,budget_remaining:b.limit-b.used,
  scope:"single original procedural sound effect; perceptual emotion/aesthetic quality not inferred",
  alternatives:[{id:"effect-0",sample_rate:rate,pcm,operator:{type:"chirp_envelope",f0,f1,early_amplitude:a,late_amplitude:z,duration_ms:c.duration_ms}}]}
}
function verifyFiniteReceipt(item,alt,n){
 checkN(n);reject(item.proof&&item.proof.domain==="finite_boolean"&&Array.isArray(item.proof.rows)&&item.proof.rows.length===(1<<n),"complete external Boolean proof required");
 const x=examples(n,item.proof.rows);reject(!x.conflict&&x.map.size===(1<<n)&&fits(alt.mask,x.map),"external proof does not match candidate");
 if(alt.ast)reject(astMask(alt.ast,n)===alt.mask,"AST proof mismatch");
 return true
}
function verifyEffectReceipt(item,alt,context){
 const p=item.proof;reject(p&&p.domain==="effect_descriptors"&&p.samples===alt.pcm.length,"external effect proof required");
 for(const [field,target,tol] of [["start_hz",context.start_hz,Math.max(15,context.start_hz*.08)],["end_hz",context.end_hz,Math.max(15,context.end_hz*.08)],["early_rms",context.early_rms,Math.max(.008,.1*context.early_rms)],["late_rms",context.late_rms,Math.max(.008,.1*context.late_rms)]])
  reject(Number.isFinite(p[field])&&Math.abs(p[field]-target)<=tol,"external effect metric outside tolerance");
 return true
}
function cleanMemory(memory){
 const out={version:2,accepted:[],relations:[],effectProfiles:[],stats:Object.create(null)};
 if(!memory||memory.version!==2)return out;
 for(const x of Array.isArray(memory.accepted)?memory.accepted.slice(-64):[]){
  try{const n=checkN(x.n);reject(typeof x.receipt==="string"&&/^[0-9a-f]{64}$/.test(x.receipt)&&Number.isInteger(x.mask)&&astMask(x.ast,n)===x.mask&&astSize(x.ast)<=31);verifyFiniteReceipt({proof:x.proof},x,n);out.accepted.push(clone({n,mask:x.mask,ast:x.ast,receipt:x.receipt,proof:x.proof}))}catch{}
 }
 for(const x of Array.isArray(memory.relations)?memory.relations.slice(-32):[]){
  try{const n=checkN(x.n);reject(typeof x.receipt==="string"&&/^[0-9a-f]{64}$/.test(x.receipt)&&Number.isInteger(x.sourceTruth)&&x.sourceTruth>=0&&x.sourceTruth<=MASK(n)&&Array.isArray(x.role_map)&&x.role_map.length===n&&new Set(x.role_map).size===n&&x.role_map.every(v=>Number.isInteger(v)&&v>=0&&v<n)&&Number.isInteger(x.invert)&&x.invert>=0&&x.invert<(1<<n)&&mapTruth(x.sourceTruth,n,x.role_map,x.invert)===x.mask);verifyFiniteReceipt({proof:x.proof},x,n);out.relations.push(clone({n,sourceTruth:x.sourceTruth,role_map:x.role_map,invert:x.invert,mask:x.mask,receipt:x.receipt,proof:x.proof}))}catch{}
 }
 for(const x of Array.isArray(memory.effectProfiles)?memory.effectProfiles.slice(-32):[]){
  if(x&&typeof x.receipt==="string"&&/^[0-9a-f]{64}$/.test(x.receipt)&&Number.isInteger(x.duration_ms)&&x.duration_ms>=80&&x.duration_ms<=600&&["start_hz","end_hz","early_rms","late_rms"].every(k=>Number.isFinite(x[k]))){try{verifyEffectReceipt({proof:x.proof},{pcm:{length:Math.round(x.duration_ms*16000/1000)}},x);out.effectProfiles.push(clone({receipt:x.receipt,duration_ms:x.duration_ms,start_hz:x.start_hz,end_hz:x.end_hz,early_rms:x.early_rms,late_rms:x.late_rms,proof:x.proof}))}catch{}}
 }
 for(const [k,v] of Object.entries(memory.stats||{})){
  if(/^[a-z_]{1,50}$/.test(k)&&!["__proto__","constructor","prototype"].includes(k)&&v&&Number.isSafeInteger(v.n)&&v.n>=0&&v.n<1e6&&Number.isSafeInteger(v.ok)&&v.ok>=0&&v.ok<=v.n&&Number.isFinite(v.used)&&v.used>=0)out.stats[k]={n:v.n,ok:v.ok,used:v.used}
 }return out
}
function create(memory={}){
 const state=cleanMemory(memory),legacy=Old?.create(memory.version===2?(memory.legacy||{}):memory),pending=new Map();let serial=0;
 function register(q,r){
  const ticket="r18/"+q.id+"/"+(++serial);
  if(pending.size>=64)pending.delete(pending.keys().next().value);
  pending.set(ticket,{goal:q.goal,method:r.method||"no_proposal",n:q.context.n,context:clone(q.context),used:r.used,alternatives:clone(r.alternatives||[]),status:r.status});
  return {version:2,id:q.id,ticket,...r}
 }
 function request(q){
  reject(q&&typeof q.id==="string"&&q.id.length>0&&q.id.length<=80&&q.context&&q.constraints,"request");
  if(q.version===1&&legacy){const r=legacy.request(q);return r.ticket?{...r,ticket:"r17/"+r.ticket}:r;}
  reject(q.version===2,"version 2 required");
  if(q.goal==="operador")return register(q,synth(q.context,q.constraints));
  if(q.goal==="analogia")return register(q,analog(q.context,q.constraints,state.relations));
  if(q.goal==="expressivo")return register(q,effect(q.context,q.constraints));
  return register(q,{status:"unsupported",used:0,alternatives:[],reason:"unregistered objective; no arbitrary objective promise"});
 }
 function feedback(ticket,items){
  reject(typeof ticket==="string","ticket");if(ticket.startsWith("r17/")&&legacy)return legacy.feedback(ticket.slice(4),items);
  const r=pending.get(ticket);reject(r,"unknown or expired ticket");
  reject(Array.isArray(items)&&items.length>0&&items.length<=r.alternatives.length,"feedback");
  const allowed=new Map(r.alternatives.map(x=>[x.id,x])),seen=new Set();
  for(const item of items)reject(item&&allowed.has(item.id)&&!seen.has(item.id)&&(seen.add(item.id),true)&&typeof item.ok==="boolean"&&typeof item.receipt==="string"&&/^[0-9a-f]{64}$/.test(item.receipt),"external receipt required");
  for(const item of items)if(item.ok){
   const a=allowed.get(item.id);
   if(a.ast||a.role_map)verifyFiniteReceipt(item,a,r.n);
   if(a.pcm)verifyEffectReceipt(item,a,r.context);
  }
  for(const item of items){
   const a=allowed.get(item.id),key=r.method,st=state.stats[key]??={n:0,ok:0,used:0};st.n++;st.ok+=+item.ok;st.used+=r.used;
   if(item.ok&&a.ast&&Number.isInteger(r.n)&&astMask(a.ast,r.n)===a.mask){
    state.accepted=state.accepted.filter(x=>x.n!==r.n||x.mask!==a.mask);
    state.accepted.push({n:r.n,mask:a.mask,ast:clone(a.ast),receipt:item.receipt,proof:clone(item.proof)});state.accepted=state.accepted.slice(-64)
   }
   if(item.ok&&a.role_map){state.relations.push({n:r.n,sourceTruth:r.context.sourceTruth,role_map:clone(a.role_map),invert:a.invert,mask:a.mask,receipt:item.receipt,proof:clone(item.proof)});state.relations=state.relations.slice(-32)}
   if(item.ok&&a.pcm){state.effectProfiles.push({receipt:item.receipt,duration_ms:r.context.duration_ms,start_hz:r.context.start_hz,end_hz:r.context.end_hz,early_rms:r.context.early_rms,late_rms:r.context.late_rms,proof:clone(item.proof)});state.effectProfiles=state.effectProfiles.slice(-32)}
  }
  pending.delete(ticket);return clone(state)
 }
 return {request,feedback,legacyFeedback:(ticket,items)=>legacy.feedback(ticket.startsWith("r17/")?ticket.slice(4):ticket,items),memory:()=>({...clone(state),legacy:legacy?.memory()||{}})}
}
return {create,synth,analog,effect,verifyFiniteReceipt,verifyEffectReceipt,examples,mapTruth,astMask,astSize,library,budgetMeter,resultFor,cleanMemory,variables,MASK,permutations,checkN,fits};
});

};
defs["R19/engine/contract.js"]=function(module,exports,require){
/* CAIN R19 | second-order composition of verified operator fragments. */
(function(root,make){
 if(typeof module==="object"&&module.exports)module.exports=make(require("../../R18/engine/contract"));
 else root.CainLab19=make(root.CainLab18);
})(globalThis,function(R){
"use strict";
const clone=x=>JSON.parse(JSON.stringify(x)), check=(ok,msg)=>{if(!ok)throw Error(msg||"invalid contract")};
const seq=n=>Array.from({length:n},(_,i)=>i);
function replaceVars(node,perm,inv,depth=0){
 check(depth<=32,"AST too deep");
 if(node.op==="const")return {op:"const",v:node.v};
 if(node.op==="var"){
  const v={op:"var",i:perm[node.i]};
  return ((inv>>node.i)&1)?{op:"nand",a:v,b:clone(v)}:v
 }
 return {op:"nand",a:replaceVars(node.a,perm,inv,depth+1),b:replaceVars(node.b,perm,inv,depth+1)}
}
function compose(c,k,accepted,strategy="rebind_join"){
 check(["reuse_join","rebind_join","reuse_only","rebind_only","exact"].includes(strategy),"strategy DSL");
 const n=R.checkN(c.n),obs=R.examples(n,c.examples),meter=R.budgetMeter(k.budget),maxNodes=k.maxNodes??31;
 check(Number.isInteger(maxNodes)&&maxNodes>=1&&maxNodes<=31,"node bound");
 if(obs.conflict)return {status:"contradiction",used:0,alternatives:[],reason:"incompatible observations"};
 const completeTable=obs.map.size===(1<<n),full=R.MASK(n),fragments=new Map(),hits=[],sources=[];
 if(strategy==="exact"){const b=R.synth(c,k);return {...b,method:"exact_strategy",strategy,method_program:[{node:"fallback_semantic_search",used:b.used,status:b.status}],fallback_used:true,distinct_verified_parent_receipts:0};}
 // Inputs and constants are primitives, accepted fragments are distinct provenance records.
 function add(ast,parent){
  const size=R.astSize(ast);if(size>maxNodes)return false;
  const mask=R.astMask(ast,n),prior=fragments.get(mask);
  if(!prior||size<prior.size)fragments.set(mask,{mask,ast,size,parents:parent});
  return true
 }
 function admitted(x){if(!meter.charge(obs.map.size))return false;if(R.fits(x.mask,obs.map)){hits.push(x);return true}return false}
 R.variables(n).forEach((mask,i)=>add({op:"var",i},["primitive"]));add({op:"const",v:0},["primitive"]);add({op:"const",v:1},["primitive"]);
 const memory=R.cleanMemory({version:2,accepted:accepted||[]}).accepted.filter(x=>x.n===n);
 // Synthesize new search METHOD structures from verified fragments: rebinding, a compositional join and fallback.
 const trace=[{node:"atoms",count:fragments.size},{node:"memory_candidates",count:memory.length}];
 const quota=Math.floor(k.budget*.55);let stopped=false;
 outer:for(const x of memory)for(const perm of (strategy.startsWith("reuse")?[seq(n)]:R.permutations(n)))for(let inv=0;inv<(strategy.startsWith("reuse")?1:1<<n);inv++){
   if(meter.used>=quota||!meter.charge()){stopped=true;break outer}
   const ast=replaceVars(x.ast,perm,inv);if(add(ast,[x.receipt]))sources.push(x.receipt)
 }
 trace.push({node:strategy.startsWith("reuse")?"reuse_verified_fragments":"rebind_verified_fragments",semantic_fragments:fragments.size,used:meter.used,limited:stopped});
 for(const x of fragments.values())admitted(x);
 // Pairs are determined from actual verified source programs, not target labels or pre-authored target forms.
 // Prioritize smaller AST then nonprimitive provenance, but do not assert global minimality.
 const pool=[...fragments.values()].sort((a,b)=>a.size-b.size||a.mask-b.mask);let composed=0;
 if(strategy.endsWith("_join")&&!(completeTable&&hits.length)){
  outer:for(let i=0;i<pool.length;i++)for(let j=i;j<pool.length;j++){
   if(meter.used>=quota||!meter.charge()){stopped=true;break outer}
   const a=pool[i],b=pool[j],size=a.size+b.size+1;
   if(size>maxNodes)continue;
   const mask=(~(a.mask&b.mask))&full;
   const x={mask,size,ast:{op:"nand",a:a.ast,b:b.ast},parents:[...new Set([...a.parents,...b.parents])]};
   composed++;
   if(admitted(x)&&completeTable)break outer
  }
 }
 trace.push({node:"join_nand",attempted_structures:composed,used:meter.used,limited:stopped});
 if(completeTable&&hits.length){
  const out=R.resultFor(n,obs.map,hits,meter,{method:"rebind_join_exact",complete:true,n,proof_scope:"all rows labeled; full table exact, global AST minimality not established"});
  out.method_program=trace;out.strategy=strategy;out.fallback_used=false;out.distinct_verified_parent_receipts=new Set(sources).size;return out
 }
 // For sparse or unresolved tasks, fall back to full bounded synthesis and retain ambiguity.
 const left=meter.limit-meter.used;
 if(left<1){return {...R.resultFor(n,obs.map,hits,meter,{method:"rebind_join_partial",complete:false,n}),status:hits.length>1?"ambiguous":"abstain_budget",method_program:trace,strategy,fallback_used:false}}
 const base=R.synth(c,{...k,budget:left});meter.charge(base.used);
 trace.push({node:"fallback_semantic_search",used:base.used,status:base.status});
 // Return the broad search verdict, not a selectively optimistic memory candidate.
 return {...base,method:"rebind_join_fallback",used:meter.used,budget_remaining:meter.limit-meter.used,method_program:trace,strategy,fallback_used:true,distinct_verified_parent_receipts:new Set(sources).size,fragment_hypotheses:hits.length}
}
// Evidence-conditioned route. Sparse observations cannot establish a unique unrestricted Boolean rule.
function cachedSemantic(c,k,cache){
 const n=R.checkN(c.n),obs=R.examples(n,c.examples),meter=R.budgetMeter(k.budget),maxNodes=k.maxNodes??31;
 check(Number.isInteger(maxNodes)&&maxNodes>=1&&maxNodes<=31,"node bound");
 if(obs.conflict)return {status:"contradiction",method:"evidence_cached_semantic",strategy:"cached_semantic",used:0,alternatives:[],reason:"conflicting observations"};
 const key=n+"/"+maxNodes;let lib=cache.get(key),hit=!!lib,build=0;
 if(!lib){
  // Reserve upper bound for filter and consensus over the complete finite semantic space.
  const reserve=(R.MASK(n)+1)*(1<<n)*2;
  if(meter.limit<=reserve)return {...R.synth(c,k),strategy:"budget_limited_exact",method_program:[{node:"budget_guard",cache:"not_built"}]};
  const sub=R.budgetMeter(meter.limit-reserve);lib=R.library(n,maxNodes,sub);build=sub.used;meter.charge(build);
  if(lib.complete)cache.set(key,lib);
 }
 let classified=true;const candidates=[];
 for(const x of lib.best.values()){
  if(!meter.charge(obs.map.size)){classified=false;break}
  if(R.fits(x.mask,obs.map))candidates.push(x);
 }
 const out=R.resultFor(n,obs.map,candidates,meter,{method:"evidence_cached_semantic",strategy:"cached_semantic",complete:lib.complete&&classified,n,cache_hit:hit,cache_build_work:build,semantic_programs:lib.best.size});
 return {...out,method_program:[{node:hit?"reuse_semantic_catalogue":"build_semantic_catalogue",work:build},{node:"filter_and_active_query",work:meter.used-build}],fallback_used:false,scope:"ephemeral cache of human-defined grammar, not trained weights"};
}
function clean(memory){
 const base=R.cleanMemory(memory),plans=[];
 for(const x of Array.isArray(memory?.metaPlans)?memory.metaPlans.slice(-64):[]){
  if(x&&typeof x.name==="string"&&/^[a-z_]{1,60}$/.test(x.name)&&Number.isInteger(x.n)&&x.n>=1&&x.n<=3&&typeof x.receipt==="string"&&/^[0-9a-f]{64}$/.test(x.receipt)&&typeof x.ok==="boolean"&&Number.isInteger(x.used)&&x.used>=0&&x.used<=100000)plans.push({name:x.name,n:x.n,receipt:x.receipt,ok:x.ok,used:x.used,strategy:["reuse_join","rebind_join","reuse_only","rebind_only","exact","cached_semantic","analogical_prior","budget_limited_exact"].includes(x.strategy)?x.strategy:"rebind_join"});
 }
 return {...base,metaPlans:plans}
}
// Generate method-program choices as categorical structural alternatives, not tuned numerical weights.
function strategyChoices(n,hasMemory,history){
 const ids=hasMemory?["rebind_join","reuse_join","rebind_only","reuse_only","exact"]:["exact"];
 const choices=ids.map(id=>{const h=history.filter(x=>x.n===n&&x.strategy===id),loss=h.length?h.reduce((v,x)=>v+x.used+(x.ok?0:100000),0)/h.length:null;return {id,attempts:h.length,mean_loss:loss,program:id==="exact"?["semantic_search"]:[id.startsWith("reuse")?"reuse_fragments":"rebind_fragments",...(id.endsWith("_join")?["nand_join"]:[]),"exact_fallback"]}});
 choices.sort((a,b)=>a.attempts===0&&b.attempts>0?-1:b.attempts===0&&a.attempts>0?1:(a.mean_loss??0)-(b.mean_loss??0));return choices;
}
function create(memory={}){
 const state=clean(memory),base=R.create(memory),local=new Map(),delegated=new Map(),cache=new Map();let next=0;
 function request(q){
  check(q&&typeof q.id==="string"&&q.id.length>0&&q.id.length<=80,"request");
  if(q.version!==2||q.goal!=="metacriar")return base.request(q);
  check(q.context&&q.constraints,"context");
  const prior=R.cleanMemory(base.memory()).accepted.concat(state.accepted),unique=[...new Map(prior.map(x=>[x.n+":"+x.mask,x])).values()];
  const n=R.checkN(q.context.n),seen=R.examples(n,q.context.examples);
  const choices=strategyChoices(n,unique.some(x=>x.n===n),state.metaPlans);
  // Prior route uses precisely the same data as direct analogy. No claim of advantage by unequal information.
  if(q.context.sourceTruth!==undefined){
   const out=base.request({...q,goal:"analogia"});
   if(delegated.size>=64)delegated.delete(delegated.keys().next().value);
   delegated.set(out.ticket,{n,used:out.used,method:"evidence_analogical_prior"});
   return {...out,selected_strategy:"analogical_prior",method_program:[{node:"validate_structural_prior"},{node:"relation_role_mapping"},{node:"active_query_or_abstain"}],generated_strategy_candidates:[{id:"analogical_prior",program:["relation_role_isomorphism","active_query"]}],evidence_route:"source_structural_prior"};
  }
  const sparse=seen.map.size<(1<<n),out=sparse?cachedSemantic(q.context,q.constraints,cache):compose(q.context,q.constraints,unique,choices[0].id),ticket="r19/"+q.id+"/"+(++next);
  if(local.size>=64)local.delete(local.keys().next().value);
  local.set(ticket,{n:q.context.n,method:out.method,strategy:out.strategy||choices[0].id,used:out.used,alternatives:clone(out.alternatives||[])});
  return {version:2,id:q.id,ticket,...out,generated_strategy_candidates:sparse?[{id:"cached_semantic",program:["build_or_reuse_semantics","active_query_or_abstain"]},...choices]:choices,evidence_route:sparse?"sparse_target_only":"complete_target"}
 }
 function feedback(ticket,items){
  check(typeof ticket==="string","ticket");if(!ticket.startsWith("r19/")){base.feedback(ticket,items);const d=delegated.get(ticket);if(d){for(const i of items)state.metaPlans.push({name:d.method,n:d.n,receipt:i.receipt,ok:i.ok,used:d.used,strategy:"analogical_prior"});state.metaPlans=state.metaPlans.slice(-64);delegated.delete(ticket)}return memoryOut();}
  const r=local.get(ticket);check(r,"unknown or consumed ticket");
  check(Array.isArray(items)&&items.length>0&&items.length<=r.alternatives.length,"feedback");
  const available=new Map(r.alternatives.map(x=>[x.id,x])),seen=new Set();
  for(const i of items)check(i&&available.has(i.id)&&!seen.has(i.id)&&(seen.add(i.id),true)&&typeof i.ok==="boolean"&&typeof i.receipt==="string"&&/^[0-9a-f]{64}$/.test(i.receipt),"receiver evidence required");
  for(const i of items)if(i.ok)R.verifyFiniteReceipt(i,available.get(i.id),r.n);
  for(const i of items){
   const a=available.get(i.id);
   state.metaPlans.push({name:r.method,n:r.n,receipt:i.receipt,ok:i.ok,used:r.used,strategy:r.strategy});
   if(i.ok&&a.ast&&R.astMask(a.ast,r.n)===a.mask&&R.astSize(a.ast)<=31){
    state.accepted=state.accepted.filter(x=>x.n!==r.n||x.mask!==a.mask);state.accepted.push({n:r.n,mask:a.mask,ast:clone(a.ast),receipt:i.receipt,proof:clone(i.proof)})
   }
  }
  state.metaPlans=state.metaPlans.slice(-64);state.accepted=state.accepted.slice(-64);local.delete(ticket);return memoryOut()
 }
 function memoryOut(){
  const b=base.memory(),all=[...new Map([...b.accepted,...state.accepted].map(x=>[x.n+":"+x.mask,x])).values()].slice(-64);
  return {...b,accepted:clone(all),metaPlans:clone(state.metaPlans)}
 }
 return {request,feedback,memory:memoryOut,legacyFeedback:base.legacyFeedback}
}
return {create,compose,replaceVars,strategyChoices,cachedSemantic};
});

};
defs["R22/engine/planner.js"]=function(module,exports,require){
"use strict";
/* CAIN R22: bounded typed planning DSL. Legacy R19 requests delegate unchanged. */
const Legacy=require("../../R19/engine/contract"),crypto=require("node:crypto");
const clone=x=>JSON.parse(JSON.stringify(x)),digest=x=>crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex");
const check=(ok,msg)=>{if(!ok)throw Error(msg||"invalid contract")};
const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b,word=x=>typeof x==="string"&&/^[a-z][a-z0-9_-]{0,39}$/.test(x);
const keys=(x,arr)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).sort().join("|")===arr.slice().sort().join("|");
function validate(q){
 check(keys(q,["version","goal","id","context","constraints"])&&q.version===3&&q.goal==="plan"&&word(q.id),"request");
 const c=q.context,k=q.constraints;check(keys(c,["domain","initial","limits","target","actions","horizon"])&&word(c.domain),"context");
 const n=c.initial?.length;check(integer(n,1,12)&&Array.isArray(c.initial)&&Array.isArray(c.limits)&&c.limits.length===n,"dimensions");
 for(let i=0;i<n;i++)check(integer(c.limits[i],0,64)&&integer(c.initial[i],0,c.limits[i]),"state");
 function ranges(xs){return Array.isArray(xs)&&xs.length<=n&&new Set(xs.map(x=>x?.[0])).size===xs.length&&xs.every(x=>Array.isArray(x)&&x.length===3&&integer(x[0],0,n-1)&&integer(x[1],0,c.limits[x[0]])&&integer(x[2],x[1],c.limits[x[0]]))}
 check(ranges(c.target)&&c.target.length>0&&integer(c.horizon,1,16),"target/horizon");
 check(Array.isArray(c.actions)&&c.actions.length>=1&&c.actions.length<=64,"action count");
 const seen=new Set();for(const a of c.actions){
  check(keys(a,["id","role","requires","delta","assign"])&&word(a.id)&&word(a.role)&&!seen.has(a.id)&&ranges(a.requires),"action");
  seen.add(a.id);const seenCells=new Set();
  for(const [field,lo,hi] of [["delta",-64,64],["assign",0,64]]){
   check(Array.isArray(a[field])&&a[field].length<=n,"effect");
   for(const x of a[field]){check(Array.isArray(x)&&x.length===2&&integer(x[0],0,n-1)&&integer(x[1],lo,field==="assign"?c.limits[x[0]]:hi)&&!seenCells.has(x[0]),"effect index/value");seenCells.add(x[0])}
  }
  check(seenCells.size>0,"no effects");
 }
 check(keys(k,["budget","alternatives"])&&integer(k.budget,1,100000)&&integer(k.alternatives,1,8),"constraints");
 return clone(q);
}
function satisfied(s,r){return r.every(([i,lo,hi])=>s[i]>=lo&&s[i]<=hi)}
function step(c,s,a){if(!satisfied(s,a.requires))return null;const t=s.slice();for(const [i,v] of a.delta)t[i]+=v;for(const [i,v] of a.assign)t[i]=v;return t.every((v,i)=>integer(v,0,c.limits[i]))&&t.some((v,i)=>v!==s[i])?t:null}
function assess(c,s){let miss=0,dist=0;for(const [i,lo,hi] of c.target){const d=Math.max(lo-s[i],s[i]-hi,0);if(d){miss++;dist+=d/(c.limits[i]+1)}}return {miss,dist}}
function replay(c,path){const map=new Map(c.actions.map(a=>[a.id,a]));let s=c.initial.slice();if(!Array.isArray(path)||path.length>c.horizon)return null;for(const id of path){if(!map.has(id))return null;s=step(c,s,map.get(id));if(!s)return null}return {state:s,goal:satisfied(s,c.target)}}
function rank(c,p){const a=assess(c,p.s);return [p.path.length+a.miss+a.dist,a.miss+a.dist,p.path.length]}
function roleSig(c,path){const m=new Map(c.actions.map(a=>[a.id,a.role]));return path.map(x=>m.get(x)).join(">")}
function plan(q,macros=[]){
 q=validate(q);const c=q.context,k=q.constraints;let used=0,expanded=0,attemptedMacros=0,recombined=0;
 const meter=()=>{if(used>=k.budget)return false;used++;return true};
 const start={s:c.initial,path:[],source:[]},front=[start],seen=new Map(),hits=new Map(),trace=[];
 const stateKey=s=>s.join(",");seen.set(stateKey(start.s),0);
 const distinctRoles=new Set(),rankers=["balanced","goal_first","depth_first"];
 function score(p,strategy){const [a,b,g]=rank(c,p);return strategy==="goal_first"?b*3+g*.45:strategy==="depth_first"?g+b*.25:a}
 function add(p){
  const goal=satisfied(p.s,c.target);
  if(goal){const sig=roleSig(c,p.path);const prev=hits.get(sig);if(!prev||p.path.length<prev.path.length){hits.set(sig,p);distinctRoles.add(sig)}return}
  if(p.path.length>=c.horizon)return;
  const key=stateKey(p.s),old=seen.get(key);
  if(old===undefined||p.path.length<old){seen.set(key,p.path.length);front.push(p)}
 }
 // Empty path explicitly supported; no fabricated path.
 if(satisfied(start.s,c.target))hits.set("",start);
 while(front.length&&used<k.budget&&hits.size<k.alternatives){
  // Deterministic route alternation with common open set and no fresh hidden information.
  const route=rankers[expanded%rankers.length];
  let best=0;for(let i=1;i<front.length;i++)if(score(front[i],route)<score(front[best],route))best=i;
  const p=front.splice(best,1)[0];expanded++;
  if(p.path.length>=c.horizon)continue;
  // Bounded macro rebinding; each attempted elementary transition charged identically.
  if(macros.length&&used<Math.floor(k.budget*.30)){
   for(const m of macros){
    if(used>=Math.floor(k.budget*.30)||p.path.length+m.roles.length>c.horizon)break;
    attemptedMacros++;let layer=[p];
    for(const role of m.roles){
     const next=[];for(const x of layer)for(const a of c.actions.filter(z=>z.role===role)){
      if(used>=Math.floor(k.budget*.30)||!meter())break;
      const s=step(c,x.s,a);if(s)next.push({s,path:x.path.concat(a.id),source:x.source.concat(m.id)});
     }
     layer=next.sort((a,b)=>score(a,"balanced")-score(b,"balanced")).slice(0,6);
     if(!layer.length)break;
    }
    for(const x of layer)if(x.path.length===p.path.length+m.roles.length){recombined++;add(x)}
   }
  }
  for(const a of c.actions){if(!meter())break;const s=step(c,p.s,a);if(s)add({s,path:p.path.concat(a.id),source:p.source})}
 }
 const alternatives=[...hits.values()].sort((a,b)=>a.path.length-b.path.length||roleSig(c,a.path).localeCompare(roleSig(c,b.path))).slice(0,k.alternatives).map((p,i)=>{
  const proof=replay(c,p.path);check(proof&&proof.goal,"internal replay refused");
  return {id:"plan-"+(i+1),path:p.path,state:proof.state,roles:roleSig(c,p.path).split(">").filter(Boolean),cost:p.path.length,source:[...new Set(p.source)]}
 });
 return {version:3,id:q.id,status:alternatives.length?"proposed":used>=k.budget?"abstain_budget":"abstain_no_verified_plan",used,budget:k.budget,alternatives,scope:"bounded typed state search; no global optimality, neural weights, or creative novelty certificate",method_program:[{node:"validate_typed_contract"},{node:"route_three_search_heuristics",expanded},{node:"bound_macro_rebinding",attemptedMacros,recombined},{node:"replay_all_proposals",count:alternatives.length}],diversity:{role_signatures:distinctRoles.size,unique_states:seen.size}};
}
function create(memory={}){
 const legacy=Legacy.create(memory),tickets=new Map();let serial=0;
 function request(q){if(q?.version!==3||q.goal!=="plan")return legacy.request(q);const safe=validate(q),out=plan(safe),ticket="r22/"+safe.id+"/"+(++serial);if(tickets.size>=64)tickets.delete(tickets.keys().next().value);tickets.set(ticket,{q:safe,alternatives:clone(out.alternatives)});return {...out,ticket}}
 function feedback(ticket,items){if(!ticket.startsWith("r22/"))return legacy.feedback(ticket,items);const r=tickets.get(ticket);check(r&&Array.isArray(items)&&items.length>0&&items.length<=r.alternatives.length,"ticket/items");const used=new Set();for(const f of items){const a=r.alternatives.find(z=>z.id===f.id);check(a&&!used.has(f.id)&&typeof f.ok==="boolean"&&f.receipt===digest({request:r.q,alternative:a,verifiedState:a.state,verdict:f.ok}),"receiver receipt");used.add(f.id);check(replay(r.q.context,a.path)?.goal,"replay")}tickets.delete(ticket);return legacy.memory()}
 return {request,feedback,memory:legacy.memory,legacyFeedback:legacy.legacyFeedback};
}
module.exports={create,validate,plan,replay,roleSig,digest,step,assess};

};
defs["R23/engine/planner.js"]=function(module,exports,require){
"use strict";
/* CAIN R23: verified structural transfer of action-role macros; legacy R19 stays independent. */
const R=require("../../R22/engine/planner"),L=require("../../R19/engine/contract");
const clone=x=>JSON.parse(JSON.stringify(x)),check=(x,m)=>{if(!x)throw Error(m||"invalid")},word=x=>typeof x==="string"&&/^[a-z][a-z0-9_-]{0,39}$/.test(x),hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
function clean(memory){
 const raw=memory?.planningR23,entries=[];
 for(const x of Array.isArray(raw?.patterns)?raw.patterns.slice(-96):[]){
  if(!x||!Array.isArray(x.roles)||x.roles.length<2||x.roles.length>4||!x.roles.every(word)||!Array.isArray(x.domains)||x.domains.length>12||!x.domains.every(word)||!Array.isArray(x.receipts)||!x.receipts.length||x.receipts.length>16||!x.receipts.every(hex)||!Number.isInteger(x.positive)||x.positive<0||x.positive>10000||!Number.isInteger(x.negative)||x.negative<0||x.negative>10000)continue;
  const id=R.digest(x.roles);if(x.id!==id)continue;entries.push({id,roles:clone(x.roles),domains:[...new Set(x.domains)],receipts:[...new Set(x.receipts)],positive:x.positive,negative:x.negative})
 }
 return {version:3,patterns:[...new Map(entries.map(x=>[x.id,x])).values()],verifiedFeedback:Number.isInteger(raw?.verifiedFeedback)&&raw.verifiedFeedback>=0&&raw.verifiedFeedback<=10000?raw.verifiedFeedback:0};
}
function patternsFor(q,s){
 const roles=new Set(q.context.actions.map(a=>a.role));let base=s.patterns.filter(x=>x.positive>x.negative&&x.roles.every(r=>roles.has(r))).map(x=>({...x,parents:[x.id],score:(x.positive-x.negative)/x.roles.length+.3*x.domains.length}));
 base.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 // Join exact matching role suffix/prefix of proven primitives; resulting macro is a hypothesis, never trusted without transitions.
 const combined=[];
 for(const a of base.slice(0,10))for(const b of base.slice(0,10)){
  if(a.id===b.id||a.roles.at(-1)!==b.roles[0])continue;
  const roles=a.roles.concat(b.roles.slice(1));if(roles.length>5)continue;
  const id=R.digest(roles);combined.push({id,roles,parents:[a.id,b.id],score:(a.score+b.score)/2+.05});
 }
 return [...new Map([...base,...combined].map(x=>[x.id,x])).values()].sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,6);
}
function create(memory={}){
 const legacy=L.create(memory),state=clean(memory),tickets=new Map();let serial=0;
 function request(q){
  if(q?.version!==3||q.goal!=="plan")return legacy.request(q);
  q=R.validate(q);const macros=patternsFor(q,state),core=R.plan(q),ticket="r23/"+q.id+"/"+(++serial);
  // Validation showed early macro reservation can waste work. Protect proven core search;
  // use only unused work budget to challenge/recombine its proposals. No holdout tuning.
  const remaining=q.constraints.budget-core.used;let secondary=null,out=core;
  if(core.alternatives.length&&remaining>=20){
   secondary=R.plan({...q,context:{...q.context,actions:q.context.actions.slice().reverse()},constraints:{...q.constraints,budget:remaining}},macros);
   const best=new Map();for(const a of [...core.alternatives,...secondary.alternatives]){
    const key=a.roles.join(">"),prev=best.get(key);if(!prev||a.cost<prev.cost)best.set(key,a);
   }
   const alternatives=[...best.values()].sort((a,b)=>a.cost-b.cost||a.roles.join(">").localeCompare(b.roles.join(">"))).slice(0,q.constraints.alternatives).map((a,i)=>({...a,id:"plan-"+(i+1)}));
   out={...core,alternatives,used:core.used+secondary.used,method_program:[...core.method_program,{node:"residual_budget_transfer",remaining,used:secondary.used},...secondary.method_program],diversity:{...core.diversity,role_signatures:best.size}};
  }
  if(tickets.size>=64)tickets.delete(tickets.keys().next().value);tickets.set(ticket,{q,alternatives:clone(out.alternatives)});
  return {...out,ticket,transfer:{available:macros.length,foreign_domain:macros.filter(m=>m.domains&&!m.domains.includes(q.context.domain)).length,composite_candidates:macros.filter(m=>m.parents.length>1).length,used_paths:out.alternatives.filter(a=>a.source.length).length,residual_challenge:!!secondary,residual_candidates:secondary?.alternatives?.length??0},scope:"CAIN R23 bounded planning & symbolic verified-role transfer; no neural training or global optimality"};
 }
 function memoryOut(){return {...legacy.memory(),planningR23:clone(state)}}
 function feedback(ticket,items){
  if(!ticket.startsWith("r23/")){legacy.feedback(ticket,items);return memoryOut()}
  const t=tickets.get(ticket);check(t&&Array.isArray(items)&&items.length>0&&items.length<=t.alternatives.length,"unknown/consumed ticket");
  const seen=new Set(),validated=[];
  for(const f of items){
   const a=t.alternatives.find(z=>z.id===f.id);check(a&&!seen.has(f.id)&&typeof f.ok==="boolean"&&hex(f.receipt)&&f.receipt===R.digest({request:t.q,alternative:a,verifiedState:a.state,verdict:f.ok}),"receiver receipt");seen.add(f.id);
   const verified=R.replay(t.q.context,a.path);check(verified?.goal&&JSON.stringify(verified.state)===JSON.stringify(a.state),"replay");
   validated.push([f,a]);
  }
  for(const [f,a] of validated){
   for(let n=2;n<=4;n++)for(let i=0;i+n<=a.roles.length;i++){
    const roles=a.roles.slice(i,i+n),id=R.digest(roles);let p=state.patterns.find(x=>x.id===id);
    if(!p&&!f.ok)continue; // no unapproved new pattern.
    if(!p){p={id,roles,domains:[],receipts:[],positive:0,negative:0};state.patterns.push(p)}
    if(f.ok)p.positive=Math.min(10000,p.positive+1);else p.negative=Math.min(10000,p.negative+1);
    p.domains=[...new Set([...p.domains,t.q.context.domain])].slice(-12);p.receipts=[...new Set([...p.receipts,f.receipt])].slice(-16);
   }
   state.verifiedFeedback=Math.min(10000,state.verifiedFeedback+1);
  }
  state.patterns=state.patterns.slice(-96);tickets.delete(ticket);return memoryOut();
 }
 return {request,feedback,memory:memoryOut,legacyFeedback:legacy.legacyFeedback};
}
module.exports={create,clean,patternsFor};

};
defs["R24/engine/planner.js"]=function(module,exports,require){
"use strict";
/* R24 adaptive experimental route: only use an evidence-backed macro when the same work
 profile has >=3 successful independently validated comparisons, no failures, and cost gain. */
const R=require("../../R22/engine/planner"),M=require("../../R23/engine/planner");
const clone=x=>JSON.parse(JSON.stringify(x)),check=(x,m)=>{if(!x)throw Error(m||"invalid")};
function profile(q){const c=q.context;return [c.initial.length<=4?"small":"wide",c.target.length===1?"single":"multiple",c.actions.reduce((n,a)=>n+a.requires.length,0)/c.actions.length>=.75?"guarded":"free",c.horizon<=6?"short":"long",q.constraints.budget<=120?"tight":"roomy"].join("/")}
function accountBase(q,solver=R.plan){
 // Reserve replay work for all requested alternatives, charge actual independent runtime replay steps.
 const worst=q.context.horizon*q.constraints.alternatives,available=q.constraints.budget-worst;
 if(available<=0)return {version:3,id:q.id,status:"abstain_budget",used:0,budget:q.constraints.budget,alternatives:[],method_program:[{node:"verification_reserve",reserved:worst}]};
 const r=solver({...q,constraints:{...q.constraints,budget:available}}),verified=[];
 let used=r.used;for(const a of r.alternatives){if(solver!==R.plan){const j=R.replay(q.context,a.path);check(j?.goal,"verification")} // R.plan already replays once
 used+=a.path.length;verified.push(a)}
 check(used<=q.constraints.budget,"budget");
 return {...r,version:3,id:q.id,used,budget:q.constraints.budget,alternatives:verified,method_program:[...(r.method_program||[]),{node:"account_replay",used:verified.reduce((s,a)=>s+a.path.length,0)}]};
}
function attempt(q,macro,cap){
 const c=q.context,limit=Math.min(cap,q.constraints.budget),start={s:c.initial,path:[]};let layer=[start],used=0,replayed=0;
 const stop=()=>used>=limit;
 for(const role of macro.roles){
  let next=[];for(const x of layer)for(const action of c.actions.filter(a=>a.role===role)){
   if(stop()||x.path.length>=c.horizon)break;
   used++;const s=R.step(c,x.s,action);if(!s)continue;
   const path=x.path.concat(action.id);
   if(R.assess(c,s).miss===0&&used+path.length<=limit){
    const valid=R.replay(c,path);used+=path.length;replayed+=path.length;
    if(valid?.goal)return {used,replayed,alternative:{id:"plan-1",path,state:valid.state,roles:R.roleSig(c,path).split(">").filter(Boolean),cost:path.length,source:[macro.id]}}
   }
   next.push({s,path});
  }
  layer=next.sort((a,b)=>R.assess(c,a.s).miss-R.assess(c,b.s).miss||R.assess(c,a.s).dist-R.assess(c,b.s).dist).slice(0,8);
  if(!layer.length||stop())break;
 }
 return {used,replayed,alternative:null};
}
function macroSet(q,memory){
 const available=new Set(q.context.actions.map(a=>a.role)),base=M.clean(memory).patterns.filter(x=>x.positive>x.negative&&x.roles.every(r=>available.has(r)));
 const all=base.map(x=>({...x,parents:[x.id]}));for(const a of base)for(const b of base)if(a.id!==b.id&&a.roles.at(-1)===b.roles[0]){
  const roles=a.roles.concat(b.roles.slice(1));if(roles.length<=6)all.push({id:R.digest(roles),roles,parents:[a.id,b.id]})
 }
 return [...new Map(all.map(x=>[x.id,x])).values()].sort((a,b)=>b.roles.length-a.roles.length||a.id.localeCompare(b.id)).slice(0,48);
}
function eligible(q,memory){
 if(q.constraints.alternatives!==1||!memory?.planningR24?.records)return [];
 const allowed=new Map(macroSet(q,memory).map(x=>[x.id,x]));
 return memory.planningR24.records.filter(x=>x.profile===profile(q)&&allowed.has(x.macro)&&Number.isInteger(x.n)&&x.n>=3&&x.fail===0&&x.baseCost>0&&x.macroCost/x.baseCost<=.85&&Array.isArray(x.receipts)&&x.receipts.length>=3&&x.receipts.every(z=>typeof z==="string"&&/^[0-9a-f]{64}$/.test(z))).map(x=>({...x,pattern:allowed.get(x.macro),ratio:x.macroCost/x.baseCost})).sort((a,b)=>a.ratio-b.ratio||b.n-a.n);
}
function plan(q,memory={}){
 q=R.validate(q);const choices=eligible(q,memory);
 if(!choices.length)return {...accountBase(q),route:"base_no_evidence",eligible:0};
 const best=choices[0],cap=Math.min(Math.floor(q.constraints.budget*.4),Math.ceil(2*best.macroCost/best.n)+4);
 if(cap<1)return {...accountBase(q),route:"base_low_budget",eligible:choices.length};
 const result=attempt(q,best.pattern,cap);
 if(result.alternative)return {version:3,id:q.id,status:"proposed",used:result.used,budget:q.constraints.budget,alternatives:[result.alternative],route:"verified_adaptive_macro",eligible:choices.length,profile:profile(q),evidence_n:best.n,method_program:[{node:"verified_macro_rebind",used:result.used-replayed(result),id:best.macro},{node:"account_replay",used:result.replayed}]};
 const left=q.constraints.budget-result.used;
 if(left<=q.context.horizon)return {version:3,id:q.id,status:"abstain_budget",used:result.used,budget:q.constraints.budget,alternatives:[],route:"macro_exhausted",eligible:choices.length};
 const base=accountBase({...q,constraints:{...q.constraints,budget:left}});
 return {...base,used:result.used+base.used,budget:q.constraints.budget,route:"macro_failed_safe_fallback",eligible:choices.length,method_program:[{node:"macro_failed",used:result.used},...(base.method_program||[])]};
}
function replayed(x){return x.replayed}
function create(memory={}){
 const legacy=M.create(memory);return {request(q){return q?.version===3&&q.goal==="plan"?plan(q,memory):legacy.request(q)},feedback:legacy.feedback,memory(){return {...legacy.memory(),planningR24:clone(memory.planningR24||{records:[]})}}}
}
module.exports={create,profile,accountBase,attempt,plan,eligible,macroSet};

};
defs["R17/motores/grafo_aprendizado.js"]=function(module,exports,require){
/* Grafo de aprendizado padrão (versão JS, sem dependências) — mesmo modelo do grafo_aprendizado.py.
 * Nós: estados e ações. Arestas: estado --ação--> estado com pesos de acerto e erro.
 * Persistência: localStorage no navegador (chave por projeto) ou qualquer objeto {getItem,setItem}.
 * Exporta eventos no formato do MNEMOS (project, task, schema_id, x, y, event_id, source).
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.GrafoAprendizado = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var VERSAO = 1, SCHEMA = 'grafo-transicao-v1';
  function agora() { return new Date().toISOString(); }
  function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  function wilson(acertos, total, z) {
    z = z || 1.96;
    if (total <= 0) return 0;
    var p = acertos / total, den = 1 + z * z / total, centro = p + z * z / (2 * total);
    var margem = z * Math.sqrt(p * (1 - p) / total + z * z / (4 * total * total));
    return Math.max(0, (centro - margem) / den);
  }
  function texto(v, nome) { if (typeof v !== 'string' || !v.trim()) throw new Error(nome + ' precisa ser texto não vazio'); }

  function Grafo(projeto, opcoes) {
    if (!(this instanceof Grafo)) return new Grafo(projeto, opcoes);
    texto(projeto, 'projeto');
    opcoes = opcoes || {};
    this.projeto = projeto; this.tarefa = opcoes.tarefa || 'uso';
    this.armazenamento = opcoes.armazenamento !== undefined ? opcoes.armazenamento
      : (typeof localStorage !== 'undefined' ? localStorage : null);
    this.chave = 'grafo-aprendizado:' + projeto;
    this.maxEventos = opcoes.maxEventos || 5000; // o histórico tem teto; os pesos das arestas nunca se perdem
    this.dados = { formato: 'grafo-aprendizado', versao: VERSAO, projeto: projeto, tarefa: this.tarefa, arestas: {}, eventos: [], ids: {} };
    this._carregar();
  }
  Grafo.wilson = wilson; Grafo.SCHEMA_MNEMOS = SCHEMA;

  Grafo.prototype._carregar = function () {
    if (!this.armazenamento) return;
    var bruto = null;
    try { bruto = this.armazenamento.getItem(this.chave); } catch (e) { bruto = null; }
    if (!bruto) return;
    try {
      var d = JSON.parse(bruto);
      if (d && d.formato === 'grafo-aprendizado' && d.versao <= VERSAO) this.dados = d;
    } catch (e) { /* dado corrompido: começa vazio sem quebrar o programa */ }
  };
  Grafo.prototype._salvar = function () {
    if (!this.armazenamento) return;
    try { this.armazenamento.setItem(this.chave, JSON.stringify(this.dados)); } catch (e) { /* cota cheia: segue em memória */ }
  };
  Grafo.prototype.registrar = function (origem, acao, destino, sucesso, peso, contexto, eventoId, quando) {
    texto(origem, 'origem'); texto(acao, 'acao'); texto(destino, 'destino');
    peso = peso === undefined || peso === null ? 1 : Number(peso);
    if (!isFinite(peso) || peso <= 0) throw new Error('peso precisa ser positivo');
    eventoId = eventoId || novoId();
    if (this.dados.ids[eventoId]) return eventoId;
    var q = quando || agora(), k = JSON.stringify([origem, acao, destino]);
    var a = this.dados.arestas[k] || (this.dados.arestas[k] = { origem: origem, acao: acao, destino: destino, acertos: 0, erros: 0, ultimo: q });
    if (sucesso) a.acertos += peso; else a.erros += peso;
    if (q > a.ultimo) a.ultimo = q;
    var ev = { id: eventoId, origem: origem, acao: acao, destino: destino, sucesso: !!sucesso, peso: peso, criado: q };
    if (contexto !== undefined && contexto !== null) ev.contexto = contexto;
    this.dados.eventos.push(ev); this.dados.ids[eventoId] = 1;
    while (this.dados.eventos.length > this.maxEventos) delete this.dados.ids[this.dados.eventos.shift().id];
    this._salvar();
    return eventoId;
  };
  Grafo.prototype.arestas = function (origem) {
    var lista = [], d = this.dados.arestas;
    Object.keys(d).forEach(function (k) { if (origem === undefined || d[k].origem === origem) lista.push(Object.assign({}, d[k])); });
    lista.sort(function (x, y) { return (x.origem + '\u0000' + x.acao + '\u0000' + x.destino) < (y.origem + '\u0000' + y.acao + '\u0000' + y.destino) ? -1 : 1; });
    return lista;
  };
  Grafo.prototype.probabilidade = function (origem, acao) {
    var s = 0, e = 0;
    this.arestas(origem).forEach(function (a) { if (a.acao === acao) { s += a.acertos; e += a.erros; } });
    return (s + 1) / (s + e + 2);
  };
  Grafo.prototype.sugerir = function (origem, limite, minimo) {
    limite = limite || 3; minimo = minimo || 0;
    var por = {};
    this.arestas(origem).forEach(function (a) {
      var it = por[a.acao] || (por[a.acao] = { acao: a.acao, acertos: 0, erros: 0, destinos: {} });
      it.acertos += a.acertos; it.erros += a.erros;
      it.destinos[a.destino] = (it.destinos[a.destino] || 0) + a.acertos;
    });
    var saida = [];
    Object.keys(por).forEach(function (k) {
      var it = por[k], nota = wilson(it.acertos, it.acertos + it.erros);
      if (nota < minimo) return;
      var melhor = Object.keys(it.destinos).sort(function (x, y) { return it.destinos[y] - it.destinos[x] || (x < y ? 1 : -1); })[0];
      saida.push({ acao: it.acao, destino: melhor, nota: Math.round(nota * 1e6) / 1e6, acertos: it.acertos, erros: it.erros });
    });
    saida.sort(function (x, y) { return y.nota - x.nota || y.acertos - x.acertos || (x.acao < y.acao ? -1 : 1); });
    return saida.slice(0, limite);
  };
  Grafo.prototype.estatisticas = function () {
    var est = {}, ac = {};
    this.arestas().forEach(function (a) { est[a.origem] = 1; est[a.destino] = 1; ac[a.acao] = 1; });
    return { estados: Object.keys(est).length, acoes: Object.keys(ac).length, arestas: Object.keys(this.dados.arestas).length, eventos: this.dados.eventos.length };
  };
  Grafo.prototype.exportarMnemos = function (desde) {
    var self = this;
    return this.dados.eventos.filter(function (e) { return !desde || e.criado > desde; }).map(function (e) {
      var x = { origem: e.origem, acao: e.acao, destino: e.destino, peso: e.peso };
      if (e.contexto !== undefined) x.contexto = e.contexto;
      return { project: self.projeto, task: self.tarefa, schema_id: SCHEMA, x: x, y: e.sucesso, event_id: e.id, source: 'grafo-aprendizado', created: e.criado };
    });
  };
  Grafo.prototype.exportarJson = function () {
    return { formato: 'grafo-aprendizado', versao: VERSAO, projeto: this.projeto, tarefa: this.tarefa, arestas: this.arestas(), eventos: this.exportarMnemos() };
  };
  Grafo.prototype.importarJson = function (d) {
    if (!d || d.formato !== 'grafo-aprendizado') throw new Error('formato desconhecido');
    var n = 0, self = this;
    (d.eventos || []).forEach(function (ev) {
      var antes = self.dados.eventos.length, x = ev.x;
      self.registrar(x.origem, x.acao, x.destino, !!ev.y, x.peso, x.contexto, ev.event_id, ev.created);
      n += self.dados.eventos.length - antes;
    });
    return n;
  };
  return Grafo;
});

};
defs["R17/motores/core.js"]=function(module,exports,require){
/* CAIN Autotelic — experimental, local, no executable actions. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), finite=Number.isFinite;
const KINDS=['sphere','cube','ring','pyramid'],FIELDS=['x','y','z','r','hue','kind'],ROOM=['x','y','z','gravity'];
const MAX=96, DIM=9, LIMIT=600;
const clone=x=>JSON.parse(JSON.stringify(x));
function rnd(s){let x=s.seed|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.seed=x>>>0||1;return s.seed/4294967296;}
function pick(s,a){return a[Math.floor(rnd(s)*a.length)];}
function state(seed=12345){return {version:1,seed:seed>>>0||1,world:{x:5,y:5,z:5,gravity:0},objects:[],serial:0,cycle:0,model:{},goals:[],goal:null,archive:[],trace:[],feedback:[],stimulus:null,inbox:[],activeInput:null,inputSignal:null,visualRef:null,visualPlane:false,scienceEnabled:false,more:0,skills:[],skillMemory:[],episodes:[],skillStats:{discovered:0,proposed:0,executed:0,rejected:0,composed:0,compoundExecuted:0,physicalSteps:0,archived:0,recallTrials:0,recallWins:0,memoryEvictions:0},stats:{attempts:0,accepted:0,blocked:0,roomChanges:0,goalHits:0,feedback:0,erased:0},last:null};}
function inside(o,w){return ['x','y','z'].every(k=>Math.abs(o[k])+o.r<=w[k]+1e-8);}
function validObject(o){return o&&KINDS.includes(o.kind)&&['x','y','z','r','hue'].every(k=>finite(o[k]))&&o.r>=.18&&o.r<=1.2&&o.hue>=0&&o.hue<360;}
function fits(o,w,objects,ignore){return validObject(o)&&inside(o,w)&&objects.every(p=>p.id===ignore||Math.hypot(o.x-p.x,o.y-p.y,o.z-p.z)>=o.r+p.r+.035-1e-8);}
function check(s){return s.objects.length<=MAX&&s.objects.every(o=>fits(o,s.world,s.objects,o.id))&&new Set(s.objects.map(o=>o.id)).size===s.objects.length;}
function observe(s){
 const o=s.objects,n=o.length,w=s.world;
 const kinds=KINDS.map(k=>o.filter(p=>p.kind===k).length/Math.max(1,n));
 const diversity=kinds.reduce((sum,p)=>sum+(p>0?-p*Math.log(p):0),0)/Math.log(4);
 const fill=o.reduce((sum,p)=>sum+4*Math.PI*p.r**3/3,0)/(8*w.x*w.y*w.z);
 const spread=n?o.reduce((sum,p)=>sum+Math.hypot(p.x/w.x,p.y/w.y,p.z/w.z)/Math.sqrt(3),0)/n:0;
 const color=n?o.reduce((sum,p)=>sum+(1+Math.cos(p.hue*Math.PI/180))/2,0)/n:0;
 const height=n?o.reduce((sum,p)=>sum+(p.y/w.y+1)/2,0)/n:0;
 const scale=n?o.reduce((sum,p)=>sum+(p.r-.18)/1.02,0)/n:0;
 return [n/MAX,clamp(fill*8,0,1),diversity,spread,color,height,scale,((w.x+w.y+w.z)/3-4)/8,w.gravity/12];
}
function distance(a,b){return Math.sqrt(a.reduce((sum,x,i)=>sum+(x-b[i])**2,0)/DIM);}
function boundedPush(a,v,n){a.push(v);if(a.length>n)a.shift();}
function key(a){return a.op==='world'?'world:'+a.field+':'+Math.sign(a.delta):a.op==='edit'?'edit:'+a.field+':'+Math.sign(a.delta):a.op;}
function candidate(s){
 const n=s.objects.length,op=pick(s,n?['new','copy','edit','edit','world','erase']:['new','new','world']);
 const delta=()=> (rnd(s)<.5?-1:1)*(.15+rnd(s)*.65);
 if(op==='world')return {op,field:pick(s,ROOM),delta:delta()};
 if(op==='new'){
  const w=s.world,r=.22+rnd(s)*.65;
  return {op,object:{kind:pick(s,KINDS),r,hue:Math.floor(rnd(s)*360),x:(rnd(s)*2-1)*(w.x-r),y:(rnd(s)*2-1)*(w.y-r),z:(rnd(s)*2-1)*(w.z-r)}};
 }
 const p=pick(s,s.objects);
 if(op==='copy')return {op,id:p.id,axis:pick(s,['x','y','z']),delta:(rnd(s)<.5?-1:1)*(p.r*2+.05+rnd(s)*1.5)};
 if(op==='erase')return {op,id:p.id};
 return {op,id:p.id,field:pick(s,FIELDS),delta:delta()};
}
// Atomic transition: a rejected action never alters geometry or IDs.
function apply(s,a){
 if(!a||typeof a!=='object')return {ok:false,reason:'invalid'};
 let o,w=s.world,p=s.objects.find(x=>x.id===a.id),i=s.objects.indexOf(p);
 if(a.op==='world'){
  if(!ROOM.includes(a.field)||!finite(a.delta)||Math.abs(a.delta)>1)return {ok:false,reason:'invalid'};
  const next={...w,[a.field]:clamp(w[a.field]+a.delta,a.field==='gravity'?0:4,a.field==='gravity'?12:12)};
  if(next[a.field]===w[a.field])return {ok:false,reason:'limite físico'};
  if(!s.objects.every(x=>inside(x,next)))return {ok:false,reason:'parede ocupada'};
  s.world=next;return {ok:true,reason:'propriedade alterada'};
 }
 if(a.op==='erase'&&p){s.objects.splice(i,1);return {ok:true,reason:'retirada'};}
 if(a.op==='new'||a.op==='copy'){
  if(s.objects.length>=MAX)return {ok:false,reason:'capacidade'};
  if(a.op==='copy'){
   if(!p||!['x','y','z'].includes(a.axis)||!finite(a.delta)||Math.abs(a.delta)>5)return {ok:false,reason:'invalid'};
   o={...p,[a.axis]:p[a.axis]+a.delta};
  }else{o=a.object?Object.fromEntries(['kind','r','hue','x','y','z'].map(k=>[k,a.object[k]])):null;}
  if(!fits(o,w,s.objects,undefined))return {ok:false,reason:'espaço indisponível'};
  s.objects.push({...o,id:++s.serial});return {ok:true,reason:'materialização'};
 }
 if(a.op==='edit'&&p&&FIELDS.includes(a.field)&&finite(a.delta)&&Math.abs(a.delta)<=1){
  o={...p};const k=a.field;
  if(k==='kind')o.kind=KINDS[(KINDS.indexOf(p.kind)+(a.delta>0?1:3))%4];
  else if(k==='hue')o.hue=(p.hue+Math.round(a.delta*90)+360)%360;
  else if(k==='r')o.r=clamp(p.r+a.delta*.25,.18,1.2);
  else o[k]+=a.delta;
  if(!fits(o,w,s.objects,p.id))return {ok:false,reason:'espaço indisponível'};
  s.objects[i]=o;return {ok:true,reason:'propriedade alterada'};
 }
 return {ok:false,reason:'invalid'};
}
// Quasistatic downward relaxation: conservative contact, no kinetic solver.
function physics(s){
 const g=s.world.gravity;if(!g)return;
 const order=s.objects.slice().sort((a,b)=>a.y-b.y||a.id-b.id);
 for(const o of order){
  let move=Math.min(.12,g*.012),lo=0,hi=move;
  for(let j=0;j<9;j++){const mid=(lo+hi)/2,q={...o,y:o.y-mid};if(fits(q,s.world,s.objects,o.id))lo=mid;else hi=mid;}
  o.y-=lo;
 }
}
function target(s,obs){
 const previous=s.archive.length&&rnd(s)<.6?pick(s,s.archive):obs;
 const v=previous.slice(),axis=Math.floor(rnd(s)*DIM);
 const sign=v[axis]<.12?1:v[axis]>.88?-1:rnd(s)<.5?-1:1;
 v[axis]=clamp(v[axis]+sign*(.12+rnd(s)*.48),0,1);
 return {vector:v,axis,start:s.cycle,best:distance(obs,v),initial:distance(obs,v),id:s.cycle,progress:0};
}
function preference(s,v){
 if(!s.feedback.length)return 0;
 let sum=0,total=0;
 for(const f of s.feedback){const weight=Math.exp(-8*distance(v,f.vector));sum+=f.sign*weight;total+=weight;}
 return total?sum/(total+1):0;
}
function stimulusScore(s,v){
 if(Array.isArray(s.inputSignal)&&s.inputSignal.length===2&&s.inputSignal.every(x=>Number.isFinite(x)&&x>=0&&x<=1))return 1-(Math.abs(v[2]-s.inputSignal[0])+Math.abs(v[1]-s.inputSignal[1]))/2;
 if(!s.stimulus)return 0;
 const f=s.stimulus.features;
 return 1-(Math.abs(v[4]-f.warm)+Math.abs(v[2]-f.diversity)+Math.abs(v[5]-f.brightness))/3;
}
// Independent implementation inspired by Primitive and Learning to Paint.
// UCI Optical Recognition of Handwritten Digits, DOI 10.24432/C50P49, CC BY 4.0.
// scikit-learn 1.8.0 load_digits, 12 unlabelled diversity exemplars from 1797 images.
// Source row indices: 424,1626,1308,447,734,194,1595,1259,527,1311,1078,1264.
const SCIENCE_PATTERNS=["004fd30001gdgf1006f04g4003fege00004ggb0000bc8g5000gacg30007gd700","000b9000000be000000bd000000fd000000dd000000d9000000aa0000009b000","00005f100000bg100008fg3002df5g0008e23g0000004f0000005f0000005g10","000acfgd006f64e900a603e201e10c6000305d000001d3000006d000000e6000","00083000002g8000009f100000ca000000e7000000afgge1004g14f60005efa0","0000b5000008g200004fg30000c6g30005f0f53006gggb400000e0000000c200","02fg5000004b9000000d7210018gega00agf710000e8000001g3000002f10000","07ggggb008g9601003g3000000bc0000004g1000040e4000099g300005fd0000","006d0000008g2000006g3000003f6000000aa0000003f000007aec51006ggggc","0001g300000ab000001e3000007c039000e20a7006d5be100bggg9000121e100","020890000d5e87000c5209000750035003a002a001d001c0005d59d00009gg70","000ea00003egd0002ggg50001bef1000008g1000007g1000001f5000000dd000"];
function scienceRef(index){return {mass:Array.from(SCIENCE_PATTERNS[index%SCIENCE_PATTERNS.length],v=>parseInt(v,17)/16),hues:Array(64).fill(-1)};}
function validVisual(ref){return !!ref&&Array.isArray(ref.mass)&&ref.mass.length===64&&ref.mass.every(v=>finite(v)&&v>=0&&v<=1)&&ref.mass.some(v=>v>0)&&Array.isArray(ref.hues)&&ref.hues.length===64&&ref.hues.every(v=>finite(v)&&(v===-1||v>=0&&v<360));}
function visualFromPixels(rgba){
 if(!rgba||rgba.length!==1024)return null;
 const cells=[],border=[];
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  let rgb=[0,0,0];for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const k=((y*2+dy)*16+x*2+dx)*4;for(let j=0;j<3;j++)rgb[j]+=rgba[k+j]/4;}
  cells.push(rgb);if(x===0||x===7||y===0||y===7)border.push(rgb);
 }
 const bg=[0,1,2].map(j=>border.reduce((sum,p)=>sum+p[j],0)/border.length);
 let mass=cells.map(p=>Math.hypot(...p.map((v,j)=>v-bg[j]))/(255*Math.sqrt(3)));
 const max=Math.max(...mass);mass=max<.025?mass.map(()=>1):mass.map(v=>v/max);
 const hues=cells.map(([r,g,b])=>{const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;if(d<20)return -1;const h=hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d;return (h*60+360)%360;});
 return {mass,hues};
}
// Fixed front projection, independent of camera; density proxy, not an exact rendering.
function visualScore(s,ref=s.visualRef){
 if(!validVisual(ref)||!s.objects.length)return 0;
 const mass=Array(64).fill(0),colors=Array(64).fill(0),w=s.world;
 for(const o of s.objects){
  if(s.visualPlane&&Math.abs(o.z)>o.r+.35)continue;
  const cx=(o.x/w.x+1)*4-.5,cy=(1-o.y/w.y)*4-.5,sigma=Math.max(.38,o.r*4/Math.min(w.x,w.y));
  for(let y=Math.max(0,Math.floor(cy-2));y<=Math.min(7,Math.ceil(cy+2));y++)for(let x=Math.max(0,Math.floor(cx-2));x<=Math.min(7,Math.ceil(cx+2));x++){
   const i=y*8+x,k=Math.exp(-((x-cx)**2+(y-cy)**2)/(2*sigma*sigma))*o.r;
   mass[i]+=k;colors[i]+=k*(ref.hues[i]<0?1:(1+Math.cos((o.hue-ref.hues[i])*Math.PI/180))/2);
  }
 }
 const total=mass.reduce((a,b)=>a+b,0),target=ref.mass.reduce((a,b)=>a+b,0);let score=0;
 if(!total||!target)return 0;
 for(let i=0;i<64;i++)if(mass[i])score+=Math.min(mass[i]/total,ref.mass[i]/target)*(.7+.3*colors[i]/mass[i]);
 return clamp(score,0,1);
}
function visualCandidate(s,ref){
 const a=candidate(s);if(a.op!=='new')return a;
 let u=rnd(s)*ref.mass.reduce((a,b)=>a+b,0),i=0;
 while(i<63&&u>ref.mass[i]){u-=ref.mass[i];i++;}
 const o=a.object,w=s.world;
 o.x=clamp(((i%8+rnd(s))/4-1)*w.x,-w.x+o.r,w.x-o.r);
 o.y=clamp((1-(Math.floor(i/8)+rnd(s))/4)*w.y,-w.y+o.r,w.y-o.r);
 if(s.visualPlane)o.z=(rnd(s)-.5)*Math.min(.8,o.r*2);
 if(ref.hues[i]>=0)o.hue=(ref.hues[i]+(rnd(s)-.5)*30+360)%360;
 return a;
}
function visualGain(s,a,before){
 if(a.op==='world')return 0;
 const q={world:{...s.world},objects:s.objects.map(o=>({...o})),serial:s.serial,visualPlane:s.visualPlane};
 if(!apply(q,a).ok)return -.08;
 return visualScore(q,s.visualRef)-before;
}
function prediction(s,a,obs,predictor=null){
 const m=s.model[key(a)],base=m?obs.map((v,i)=>clamp(v+m.delta[i],0,1)):obs;
 if(predictor){const v=predictor(a,obs,base);if(Array.isArray(v)&&v.length===DIM&&v.every(x=>finite(x)&&x>=0&&x<=1))return v;}
 return base;
}
function select(s,obs,mode,audit=null,policy=null,predictor=null){
 const perceptual=mode==='learn'&&validVisual(s.visualRef);
 const directed=mode==='learn'&&policy;
 const options=Array.from({length:12},(_,i)=>directed&&i>=3&&policy.propose?policy.propose(s,()=>rnd(s),()=>candidate(s)):perceptual&&i>=8?visualCandidate(s,s.visualRef):candidate(s));
 if(mode==='random'||rnd(s)<(directed?.10:.32))return options[0];
 const visualBefore=perceptual&&!directed?visualScore(s):0,taskBefore=directed?policy.score(s):0;
 const score=a=>{
  const m=s.model[key(a)],p=prediction(s,a,obs,predictor);
  const progress=distance(obs,s.goal.vector)-distance(p,s.goal.vector);
  const novelty=s.archive.length?Math.min(...s.archive.slice(-60).map(v=>distance(v,p))):distance(obs,p);
  const uncertainty=m?.n?1/Math.sqrt(m.n):1;
  const neutral=progress*4+novelty*.8+uncertainty*.25+(m?.success??.5)*.15+preference(s,p)*.12;
  if(directed){const q={...s,world:{...s.world},objects:s.objects.map(o=>({...o}))};const out=apply(q,a);if(out.ok)physics(q);const gain=out.ok?policy.score(q)-taskBefore:-.25;return {neutral,total:neutral*.12+gain*12-(a.op==='world'?.025:0)};}
  return {neutral,total:neutral+stimulusScore(s,p)*.14+(perceptual?3.5*visualGain(s,a,visualBefore):0)};
 };
 const ranked=options.map((a,i)=>({a,i,...score(a)}));
 const winner=ranked.slice().sort((a,b)=>b.total-a.total||a.i-b.i)[0];
 if(audit){const neutral=ranked.slice().sort((a,b)=>b.neutral-a.neutral||a.i-b.i)[0];audit.evaluated=true;audit.changed=winner.i!==neutral.i;}
 return winner.a;
}

// A discovered operation is a bounded declarative sequence, not generated code.
// Selectors use relative object age; positions of new objects use room fractions.
const SKILL_LIMIT=48,MEMORY_LIMIT=256,MAX_SKILL_STEPS=8;
function template(s,a){
 if(a.op==='world')return {op:a.op,field:a.field,delta:a.delta};
 if(a.op==='new'){
  const o=a.object;if(!validObject(o))return null;
  return {op:'new',object:{kind:o.kind,r:o.r,hue:o.hue,x:o.x/s.world.x,y:o.y/s.world.y,z:o.z/s.world.z}};
 }
 if(a.op==='copy'||a.op==='edit'){
  const rank=s.objects.slice().sort((a,b)=>b.id-a.id).findIndex(o=>o.id===a.id);
  if(rank<0||rank>=MAX)return null;
  return a.op==='copy'?{op:a.op,rank,axis:a.axis,delta:a.delta}:{op:a.op,rank,field:a.field,delta:a.delta};
 }
 return null; // Do not package destructive actions into automatic sequences.
}
function validTemplate(t){
 if(!t||typeof t!=='object')return false;
 if(t.op==='world')return ROOM.includes(t.field)&&finite(t.delta)&&Math.abs(t.delta)<=1;
 if(t.op==='new')return validObject(t.object)&&['x','y','z'].every(k=>Math.abs(t.object[k])<=1);
 if(!Number.isInteger(t.rank)||t.rank<0||t.rank>=MAX||!finite(t.delta))return false;
 return t.op==='copy'?['x','y','z'].includes(t.axis)&&Math.abs(t.delta)<=5:t.op==='edit'&&FIELDS.includes(t.field)&&Math.abs(t.delta)<=1;
}
function instantiate(s,t){
 if(!validTemplate(t))return null;
 if(t.op==='world')return {op:t.op,field:t.field,delta:t.delta};
 if(t.op==='new'){const o={...t.object};for(const k of ['x','y','z'])o[k]*=s.world[k];return {op:'new',object:o};}
 const p=s.objects.slice().sort((a,b)=>b.id-a.id)[t.rank];if(!p)return null;
 return t.op==='copy'?{op:t.op,id:p.id,axis:t.axis,delta:t.delta}:{op:t.op,id:p.id,field:t.field,delta:t.delta};
}
function signature(steps){
 return JSON.stringify(steps.map(t=>JSON.parse(JSON.stringify(t,(k,v)=>typeof v==='number'?Math.round(v*100)/100:v))));
}
function skillTrial(s,steps){
 if(!Array.isArray(steps)||steps.length<2||steps.length>MAX_SKILL_STEPS||!steps.every(validTemplate))return {ok:false,reason:'sequência inválida'};
 const sandbox={world:{...s.world},objects:s.objects.map(o=>({...o})),serial:s.serial,visualPlane:s.visualPlane};
 const actions=[];
 for(const t of steps){
  const a=instantiate(sandbox,t);if(!a)return {ok:false,reason:'alvo indisponível'};
  const out=apply(sandbox,a);if(!out.ok)return {ok:false,reason:out.reason};
  physics(sandbox);actions.push(a);
 }
 if(!check(sandbox))return {ok:false,reason:'invariante física'};
 return {ok:true,world:sandbox.world,objects:sandbox.objects,serial:sandbox.serial,after:observe(sandbox),actions};
}
// Keep recent working memory small, retain older discoveries in a second tier.
function archiveSkill(s,skill){
 if(s.skillMemory.some(x=>x.id===skill.id))return;
 s.skillMemory.push(skill);s.skillStats.archived++;
 if(s.skillMemory.length>MEMORY_LIMIT){
  // Keep empirically successful operations ahead of unproven/rejected ones.
  const value=x=>x.wins>0?2+x.wins/(x.tests+1)+x.mean:x.tests===0?1:Math.max(0,x.mean);
  let worst=0;
  for(let i=1;i<s.skillMemory.length;i++)if(value(s.skillMemory[i])<value(s.skillMemory[worst]))worst=i;
  s.skillMemory.splice(worst,1);s.skillStats.memoryEvictions++;
 }
}
function rememberSkill(s,skill){
 s.skills.push(skill);
 if(s.skills.length>SKILL_LIMIT)archiveSkill(s,s.skills.shift());
}
// Composition follows actual consecutive successful episodes, not a preset library.
function learnEpisode(s,steps,before,after,goalId,parent=null,taskBefore=null,taskAfter=null){
 if(!Array.isArray(steps)||!steps.length||!steps.every(validTemplate)){s.episodes=[];return;}
 const prev=s.episodes[s.episodes.length-1];
 if(prev&&prev.goal===goalId&&prev.cycle===s.cycle-1&&prev.steps.length+steps.length<=MAX_SKILL_STEPS){
  const gain=Number.isFinite(taskAfter)&&Number.isFinite(prev.taskBefore)?taskAfter-prev.taskBefore:distance(prev.before,s.goal.vector)-distance(after,s.goal.vector);
  if(gain>.012){
   const combined=[...prev.steps,...steps],id=signature(combined),parents=[prev.parent,parent].filter(Boolean);
   if(!s.skills.some(x=>x.id===id)&&!s.skillMemory.some(x=>x.id===id)){
    const depth=parents.length?1+Math.max(prev.depth||0,parent?parent.depth:0):1;
    rememberSkill(s,{id,steps:clone(combined),origin:[prev.cycle,s.cycle],gain,tests:0,wins:0,mean:0,depth,parents:parents.map(x=>({id:x.id,depth:x.depth}))});
    s.skillStats.discovered++;if(parents.length)s.skillStats.composed++;
   }
  }
 }
 s.episodes=[{steps:clone(steps),before:before.slice(),goal:goalId,cycle:s.cycle,parent:parent?{id:parent.id,depth:parent.depth}:null,depth:parent?.depth||0, ...(Number.isFinite(taskBefore)?{taskBefore}:{})}];
}
function selectSkill(s,before,primitive,policy=null,predictor=null){
 if(!s.skills.length||rnd(s)>=.3)return null;
 const score=x=>(x.tests?x.mean:.015)+.03/Math.sqrt(x.tests+1)-.002*(x.steps.length-2);
 const possible=s.skills.slice().sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id)).slice(0,6);
 const recall=s.skillMemory.length>0&&(s.skillStats.proposed+1)%5===0;
 const skill=pick(s,recall?s.skillMemory:possible);s.skillStats.proposed++;if(recall)s.skillStats.recallTrials++;
 const trial=skillTrial(s,skill.steps);skill.tests++;
 const base=distance(before,s.goal.vector);
 // Equal horizon: the alternative takes exactly the same number of primitive steps.
 const control={...s,world:{...s.world},objects:s.objects.map(o=>({...o}))},controlActions=[];
 for(let i=0;i<skill.steps.length;i++){
  const a=i===0?primitive:select(control,observe(control),'learn',null,policy,predictor);controlActions.push(a);apply(control,a);physics(control);
 }
 const controlGain=policy?policy.score(control)-policy.score(s):base-distance(observe(control),s.goal.vector);
 const gain=trial.ok?(policy?policy.score(trial)-policy.score(s):base-distance(trial.after,s.goal.vector)):0;
 const visualOK=policy||!validVisual(s.visualRef)||!trial.ok||visualScore(trial,s.visualRef)>=visualScore(s)-.025;
 const win=trial.ok&&gain>.008&&gain>controlGain+.004&&visualOK;
 skill.mean+=(gain-skill.mean)/skill.tests;if(win){skill.wins++;s.skillStats.executed++;if(skill.steps.length>2)s.skillStats.compoundExecuted++;if(recall){s.skillStats.recallWins++;s.skillMemory.splice(s.skillMemory.indexOf(skill),1);rememberSkill(s,skill);}return {skill,trial,gain,controlGain,controlActions,recall};}
 s.skillStats.rejected++;return null;
}

function tick(s,mode='learn',policy=null,predictor=null){
 const taskBefore=mode==='learn'&&policy?policy.score(s):null;
 const before=observe(s);if(!s.goal||s.cycle-s.goal.start>=45||s.goal.best<.035){if(s.goal){boundedPush(s.goals,{...s.goal,ended:s.cycle},120);}s.goal=target(s,before);}
 const inputAudit=mode==='learn'&&s.activeInput!==null?{id:s.activeInput,evaluated:false,changed:false}:null;
 const a=select(s,before,mode,inputAudit,policy,predictor),p=prediction(s,a,before,predictor),t=template(s,a);
 const chosen=mode==='learn'?selectSkill(s,before,a,policy,predictor):null;
 let out,k;
 if(chosen){const q=chosen.trial;s.world=q.world;s.objects=q.objects;s.serial=q.serial;out={ok:true,reason:'sequência aprendida · '+q.actions.length+' passos'};k='skill';}
 else{out=apply(s,a);physics(s);k=key(a);}
 s.cycle++;
 const after=observe(s),delta=after.map((v,i)=>v-before[i]);
 if(mode!=='random'&&!chosen){
  const m=s.model[k]||(s.model[k]={n:0,delta:Array(DIM).fill(0),success:.5,error:0});
  m.n++;const rate=Math.max(.025,1/m.n);
  for(let i=0;i<DIM;i++)m.delta[i]+=(delta[i]-m.delta[i])*rate;
  m.success+=((out.ok?1:0)-m.success)*rate;m.error+=(distance(p,after)-m.error)*rate;
 }
 if(mode==='learn'&&out.ok)learnEpisode(s,chosen?chosen.skill.steps:t?[t]:[],before,after,s.goal.id,chosen?chosen.skill:null,taskBefore,mode==='learn'&&policy?policy.score(s):null);else s.episodes=[];
 s.skillStats.physicalSteps+=chosen?chosen.trial.actions.length:1;
 const d=distance(after,s.goal.vector),old=s.goal.best;
 s.goal.best=Math.min(d,old);s.goal.progress=s.goal.initial-s.goal.best;
 if(old>=.035&&d<.035)s.stats.goalHits++;
 s.stats.attempts++;s.stats[out.ok?'accepted':'blocked']++;if(out.ok)s.stats.roomChanges+=chosen?chosen.trial.actions.filter(x=>x.op==='world').length:a.op==='world'?1:0;
 if(out.ok)boundedPush(s.archive,after,LIMIT);
 const row={cycle:s.cycle,action:chosen?{op:'skill',steps:chosen.trial.actions}:a,key:k,ok:out.ok,reason:out.reason,goal:s.goal.id,progress:old-d,predictionError:chosen?null:distance(p,after),...(inputAudit&&!chosen?{inputAudit}:{}),...(chosen?{skill:{id:chosen.skill.id,gain:chosen.gain,controlGain:chosen.controlGain,controlActions:chosen.controlActions,origin:chosen.skill.origin,depth:chosen.skill.depth||1,parents:chosen.skill.parents||[],recalled:chosen.recall}}:{})};
 boundedPush(s.trace,row,250);s.last=row;return row;
}
function feedback(s,sign){if(sign!==1&&sign!==-1)return false;boundedPush(s.feedback,{vector:observe(s),sign,cycle:s.cycle},100);s.stats.feedback++;return true;}
function erase(s,id){const out=apply(s,{op:'erase',id});if(out.ok){s.episodes=[];s.stats.erased++;boundedPush(s.trace,{cycle:s.cycle,key:'observador:erase',ok:true,reason:'remoção manual',id},250);}return out.ok;}
function setStimulus(s,f){if(!f||!['warm','diversity','brightness'].every(k=>finite(f[k])&&f[k]>=0&&f[k]<=1))return false;s.stimulus={features:{warm:f.warm,diversity:f.diversity,brightness:f.brightness}};return true;}
function restore(raw){
 if(!raw||raw.version!==1||!raw.world||!Array.isArray(raw.objects)||raw.objects.length>MAX||!ROOM.every(k=>finite(raw.world[k])&&raw.world[k]>=(k==='gravity'?0:4)&&raw.world[k]<=12))throw Error('sessão inválida');
 if(!raw.objects.every(o=>validObject(o)&&Number.isSafeInteger(o.id)&&o.id>0)||!check(raw))throw Error('geometria inválida');
 const s={...state(raw.seed),...raw};if(!Number.isSafeInteger(s.serial)||s.serial<Math.max(0,...s.objects.map(o=>o.id)))throw Error('identidade inválida');
 const vec=v=>Array.isArray(v)&&v.length===DIM&&v.every(x=>finite(x)&&x>=0&&x<=1);
 if(!Number.isSafeInteger(s.cycle)||s.cycle<0||!Array.isArray(s.archive)||!s.archive.every(vec)||!Array.isArray(s.feedback)||!s.feedback.every(f=>vec(f.vector)&&[1,-1].includes(f.sign))||!Array.isArray(s.trace)||!Array.isArray(s.goals)||!s.model||typeof s.model!=='object')throw Error('memória inválida');
 s.archive=s.archive.slice(-LIMIT);s.feedback=s.feedback.slice(-100);s.trace=s.trace.slice(-250);s.goals=s.goals.slice(-120);
 if(s.goal&&(!vec(s.goal.vector)||!finite(s.goal.best)||!finite(s.goal.initial)||!finite(s.goal.start)))s.goal=null;
 const m={};for(const [k,v] of Object.entries(s.model))if(/^(new|copy|erase|(?:world|edit):[a-z]+:[-]?1)$/.test(k)&&v&&Number.isSafeInteger(v.n)&&v.n>0&&Array.isArray(v.delta)&&v.delta.length===DIM&&v.delta.every(x=>finite(x)&&Math.abs(x)<=1)&&finite(v.success)&&finite(v.error))m[k]=v;
 s.model=m;
 s.scienceEnabled=s.scienceEnabled===true;s.visualPlane=s.visualPlane===true;s.visualRef=validVisual(s.visualRef)?s.visualRef:null;
 const validSkill=x=>x&&Array.isArray(x.steps)&&x.steps.length>=2&&x.steps.length<=MAX_SKILL_STEPS&&x.steps.every(validTemplate)&&x.id===signature(x.steps)&&Array.isArray(x.origin)&&x.origin.length===2&&x.origin.every(Number.isSafeInteger)&&Number.isSafeInteger(x.tests)&&x.tests>=0&&Number.isSafeInteger(x.wins)&&x.wins>=0&&x.wins<=x.tests&&finite(x.mean)&&finite(x.gain);
 const normalizeSkill=x=>({...x,depth:Number.isInteger(x.depth)&&x.depth>=1&&x.depth<=MAX_SKILL_STEPS?x.depth:1,parents:Array.isArray(x.parents)?x.parents.slice(0,2).filter(p=>p&&typeof p.id==='string'&&p.id.length<4096&&Number.isInteger(p.depth)&&p.depth>=1&&p.depth<MAX_SKILL_STEPS):[]});
 const seen=new Set();
 function readSkills(rows,limit){return Array.isArray(rows)?rows.slice(-limit).filter(x=>{if(!validSkill(x)||seen.has(x.id))return false;seen.add(x.id);return true;}).map(normalizeSkill):[];}
 s.skills=readSkills(s.skills,SKILL_LIMIT);
 s.skillMemory=readSkills(s.skillMemory,MEMORY_LIMIT);
 s.episodes=Array.isArray(s.episodes)?s.episodes.slice(-1).map(x=>x?.template?{steps:[x.template],before:x.before,goal:x.goal,cycle:x.cycle,parent:null,depth:0}:x).filter(x=>x&&Array.isArray(x.steps)&&x.steps.length>=1&&x.steps.length<=MAX_SKILL_STEPS&&x.steps.every(validTemplate)&&vec(x.before)&&Number.isSafeInteger(x.goal)&&Number.isSafeInteger(x.cycle)): [];
 const defaults=state().skillStats;for(const k of Object.keys(defaults)){const n=s.skillStats?.[k];defaults[k]=Number.isSafeInteger(n)&&n>=0?n:0;}s.skillStats=defaults;
 return s;
}
const api={state,observe,tick,apply,physics,check,fits,feedback,erase,setStimulus,restore,stimulusScore,visualScore,visualFromPixels,validVisual,scienceRef,SCIENCE_COUNT:SCIENCE_PATTERNS.length,skillTrial,SKILL_LIMIT,MEMORY_LIMIT,MAX_SKILL_STEPS,MAX,DIM,distance};if(typeof module!=='undefined')module.exports=api;else root.Autotelic=api;
})(globalThis);

};
defs["R17/motores/laboratory.js"]=function(module,exports,require){
/* CAIN 2.0 alpha — independent worlds, teacher and comparative archive.
   Original implementation inspired by IMGEP, POET and MAP-Elites. */
(function(root){
'use strict';
const A=typeof module!=='undefined'?require('./core'):root.Autotelic;
const N=32,LIMIT=16,COUNTS=[1,4,8,16],clone=x=>JSON.parse(JSON.stringify(x));
const kinds=['sphere','cube','ring','pyramid'],MISSIONS=['triangle','square','circle','star','silhouette','sphere3d','cube3d'];
const volume=m=>m.kind.endsWith('3d');
// Compatible native knowledge pack. No executable code or third-party creative weights.
const PACK_SCHEMA='cain-knowledge-1',ENGINE='core-6a78c8f';
const INITIAL_PACK={"schema":"cain-knowledge-1","engine":"core-6a78c8f","id":"CAIN-native-20261215","source":"Experimento transferência híbrida (1400 ciclos de professores nativos)","model":{"world:gravity:1":{"n":17,"delta":[0,0,0,0.0006643823267125191,0,-0.003088492855634669,0,0,0.0419311241912724],"success":1,"error":0.005046264518660959},"world:x:1":{"n":13,"delta":[0,-0.0017872780093047837,0,-0.006660330425840847,0,-0.0017047318931898234,0,0.024228404230476987,0],"success":1,"error":0.003645421912342847},"new":{"n":74,"delta":[0.009902343749999995,0.005839073201747568,0.017138178411018917,0.006216427225271298,0.006906933139602627,0.006750025143084977,0.0036545585893524996,0,0],"success":0.9506249999999999,"error":0.02878214578537952},"erase":{"n":55,"delta":[-0.01041666666666666,-0.006997597821275853,-0.0017687060925278227,-0.004249828606851309,-0.0015829215835950483,-0.0006117123474926495,-0.0001167098744020747,0,0],"success":1,"error":0.0068096407321884996},"copy":{"n":30,"delta":[0.009722222222222217,0.007838575997609842,-0.003641724914625068,0.008421862263484499,-0.00020966816213790218,0.0026692820335109156,-0.0005507813378813995,0,0],"success":0.9333333333333332,"error":0.02231032926474235},"edit:x:-1":{"n":13,"delta":[0,0,0,0.0007513574667574441,0,-0.00227226462547435,0,0,0],"success":1,"error":0.0007384882233884844},"edit:hue:1":{"n":16,"delta":[0,0,0,0.0003989496244162297,0.017897614219406693,-0.0027158243964521263,0,0,0],"success":1,"error":0.011691014103943131},"world:x:-1":{"n":12,"delta":[0,0.005856662105476914,0,0.005712653019290045,0,-0.0014805958063081879,0,-0.017474544365541068,0],"success":0.9166666666666666,"error":0.004158563610447678},"world:z:1":{"n":13,"delta":[0,-0.007847544952897866,0,-0.012913211012702777,0,-0.002316426196112053,0,0.019324237382291675,0],"success":1,"error":0.005266776887196781},"edit:r:1":{"n":17,"delta":[0,0.00432566789517345,0,0.00004338204148625264,0,-0.0017908549461689359,0.013735990983747285,0,0],"success":1,"error":0.004289339999786384},"edit:z:-1":{"n":16,"delta":[0,0,0,-0.00010380208928571778,0,-0.0004984935078674278,0,0,0],"success":0.8749999999999999,"error":0.000214411101348366},"edit:x:1":{"n":15,"delta":[0,0,0,0.0013003212041534842,0,-0.0018474335489751044,0,0,0],"success":1,"error":0.0010254342740745146},"edit:kind:1":{"n":15,"delta":[0,0,0.11671196632926686,0.000154201159793906,0,-0.002564095549687889,0,0,0],"success":1,"error":0.05316782929942968},"edit:y:-1":{"n":18,"delta":[0,0,0,-0.0014026586687759194,0,-0.011572187223848486,0,0,0],"success":0.8888888888888888,"error":0.004770760788231704},"edit:y:1":{"n":15,"delta":[0,0,0,0.000667057349207926,0,0.0008527287703375223,0,0,0],"success":1,"error":0.0012934339248352085},"world:gravity:-1":{"n":11,"delta":[0,0,0,0.0009765976810841973,0,-0.0011738094499950062,0,0,-0.033424396045633],"success":0.9090909090909091,"error":0.0053653149409432},"world:y:-1":{"n":10,"delta":[0,0.0014481221940464853,0,0.0057711661920539946,0,-0.00423055617217168,0,-0.012224366396064102,0],"success":0.7999999999999999,"error":0.0038680939235414967},"edit:z:1":{"n":13,"delta":[0,0,0,-0.00020970102484399678,0,-0.001993395312005336,0,0,0],"success":1,"error":0.0006195788830665431},"edit:kind:-1":{"n":12,"delta":[0,0,-0.00380047620737271,0.0009959632004624872,0,-0.0014070761052709566,0,0,0],"success":1,"error":0.005652214647910005},"edit:hue:-1":{"n":20,"delta":[0,0,0,0.0004213874781080956,-0.019580219893797244,-0.0027265917724501156,0,0,0],"success":1,"error":0.015171037928442823},"edit:r:-1":{"n":15,"delta":[0,-0.0015277320004089994,0,-0.000019294086638640098,0,-0.0022557107318899074,-0.007147621192456629,0,0],"success":1,"error":0.0013462091111698742},"world:y:1":{"n":14,"delta":[0,-0.007868758560830481,0,-0.015086949101680921,0,0.012692355523258744,0,0.02370365064523955,0],"success":1,"error":0.004575107257844236},"world:z:-1":{"n":11,"delta":[0,0.007876687058258733,0,0.01137069124348354,0,-0.0020614789784538685,0,-0.017282647451793337,0],"success":0.9090909090909091,"error":0.005171092954508005}},"skills":[{"id":"[{\"op\":\"edit\",\"rank\":0,\"field\":\"hue\",\"delta\":-0.31},{\"op\":\"edit\",\"rank\":0,\"field\":\"kind\",\"delta\":0.41}]","steps":[{"op":"edit","rank":0,"field":"hue","delta":-0.31260046231327576},{"op":"edit","rank":0,"field":"kind","delta":0.4069508494227193}],"origin":[67,68],"gain":0.06341999424748779,"tests":7,"wins":3,"mean":-0.002068492158875717,"depth":1,"parents":[],"source":"free"},{"id":"[{\"op\":\"new\",\"object\":{\"kind\":\"pyramid\",\"r\":0.52,\"hue\":198,\"x\":-0.34,\"y\":0.54,\"z\":-0.63}},{\"op\":\"edit\",\"rank\":1,\"field\":\"z\",\"delta\":0.63}]","steps":[{"op":"new","object":{"kind":"pyramid","r":0.5221565512870439,"hue":198,"x":-0.3362007394732933,"y":0.54446145105194,"z":-0.6280792451341507}},{"op":"edit","rank":1,"field":"z","delta":0.6272437003906817}],"origin":[60,61],"gain":0.07195380296503928,"tests":8,"wins":2,"mean":-0.0007733125221338899,"depth":1,"parents":[],"source":"free"},{"id":"[{\"op\":\"edit\",\"rank\":0,\"field\":\"hue\",\"delta\":-0.77},{\"op\":\"world\",\"field\":\"x\",\"delta\":-0.58}]","steps":[{"op":"edit","rank":0,"field":"hue","delta":-0.7734557988820598},{"op":"world","field":"x","delta":-0.5842163061606698}],"origin":[170,171],"gain":0.03860029864900469,"tests":4,"wins":1,"mean":0.004092458259981897,"depth":1,"parents":[],"source":"free"},{"id":"[{\"op\":\"world\",\"field\":\"gravity\",\"delta\":0.52},{\"op\":\"edit\",\"rank\":1,\"field\":\"kind\",\"delta\":0.45}]","steps":[{"op":"world","field":"gravity","delta":0.5237247452721931},{"op":"edit","rank":1,"field":"kind","delta":0.449702502170112}],"origin":[276,277],"gain":0.013571165732662885,"tests":8,"wins":1,"mean":0.0028859643104395152,"depth":1,"parents":[],"source":"free"},{"id":"[{\"op\":\"new\",\"object\":{\"kind\":\"pyramid\",\"r\":0.62,\"hue\":203,\"x\":-0.12,\"y\":0.74,\"z\":0.22}},{\"op\":\"world\",\"field\":\"x\",\"delta\":0.74},{\"op\":\"edit\",\"rank\":0,\"field\":\"hue\",\"delta\":-0.31},{\"op\":\"edit\",\"rank\":0,\"field\":\"kind\",\"delta\":0.41}]","steps":[{"op":"new","object":{"kind":"pyramid","r":0.6157757864962332,"hue":203,"x":-0.11726139895597094,"y":0.7359076707655491,"z":0.21594604875671125}},{"op":"world","field":"x","delta":0.7365697475150228},{"op":"edit","rank":0,"field":"hue","delta":-0.31260046231327576},{"op":"edit","rank":0,"field":"kind","delta":0.4069508494227193}],"origin":[226,227],"gain":0.017667287411046617,"tests":3,"wins":1,"mean":0.0028700281249584942,"depth":3,"parents":[{"id":"[{\"op\":\"world\",\"field\":\"x\",\"delta\":0.74},{\"op\":\"edit\",\"rank\":0,\"field\":\"hue\",\"delta\":-0.31},{\"op\":\"edit\",\"rank\":0,\"field\":\"kind\",\"delta\":0.41}]","depth":2}],"source":"free"},{"id":"[{\"op\":\"world\",\"field\":\"x\",\"delta\":0.74},{\"op\":\"edit\",\"rank\":0,\"field\":\"hue\",\"delta\":-0.31},{\"op\":\"edit\",\"rank\":0,\"field\":\"kind\",\"delta\":0.41}]","steps":[{"op":"world","field":"x","delta":0.7365697475150228},{"op":"edit","rank":0,"field":"hue","delta":-0.31260046231327576},{"op":"edit","rank":0,"field":"kind","delta":0.4069508494227193}],"origin":[200,201],"gain":0.016050337218807664,"tests":5,"wins":1,"mean":0.0005226799600177301,"depth":2,"parents":[{"id":"[{\"op\":\"edit\",\"rank\":0,\"field\":\"hue\",\"delta\":-0.31},{\"op\":\"edit\",\"rank\":0,\"field\":\"kind\",\"delta\":0.41}]","depth":1}],"source":"free"}],"neural":{"weights":[[-0.24735974683460177,-0.08468295313726462,-0.11272044530299384,0.07564485667963759,-0.6603240026648063,-0.9795414656298351,0.22874908101904348,-0.010059214255063707,0.03067883951678331,0.09699547113274068,0.227263658167181,0.19702888941143357],[0.24593862971614322,0.3376762213362043,0.0666397250512534,-0.0877244582640491,0.8191316155764018,0.9527100815531648,-0.2598688644048048,0.13692159780211727,-0.0876947982884724,-0.17469568679744377,-0.3521960957440136,-0.44298915669105055],[-0.10321193457601978,-0.08475940324987113,0.13356107106435547,0.12939854829493475,0.09421186189688359,0.2103404441560803,0.10320803434883137,0.13251058030824397,0.02645055177693873,-0.006593695573423855,0.0242422563100313,-0.0458305765069133],[-0.1354173666507955,-0.10046084731299312,-0.08975243759110162,-0.06565206644734019,-0.8244531825331324,-0.8585061249810731,0.13248997243201852,-0.026917028119423935,0.21561947805764972,0.17295933820976042,0.32900040417285337,0.4070345576976563],[-0.028811683250630736,0.10628065304335074,0.095664951705021,-0.05347156311635617,0.19773155494328098,0.2736071369794758,-0.11319814376731822,-0.0455414597384842,0.07228759133926371,-0.05360865499687361,-0.028978826379135417,-0.0427119474862094],[-0.31712053669970514,-0.2086425850571566,-0.5825252759114211,-0.07726373858259208,-0.46978349670483915,-2.1445243074067992,0.6726019953053312,-0.06381203928138106,0.11453685358225758,0.3900771215324081,0.06996433431503328,0.317339141527263],[0.13015621967530852,-0.11318534075730655,0.06348462185339324,-0.1739066152180307,-0.41186169304212883,-0.3843595383832467,0.06166335934152109,-0.08094180147393192,0.06294024372209003,0.006651577212888263,0.12716453014731896,0.21293720212396447],[0.3347241472050004,0.4899715839390877,0.3985237696406166,-0.03489253290232257,0.515900528106729,2.3239028280188916,-0.8113865608072748,-0.0635349406638896,-0.20315104052243457,-0.3556167247529766,-0.2024414051412064,-0.20026817272655115],[0.011290456254498739,-0.11053701354333854,-0.11815528047422444,-0.02860191713422666,-0.2235497297901097,-0.3840600768171644,0.1273994780905628,-0.18679562115770001,0.07781175255737702,0.08564025881008965,0.14447706587909714,0.25350286643362147],[0.10982078944100036,0.05949813105262633,0.022986466927242467,-0.1336762745879367,0.7630098531387738,0.7070649555232651,-0.156786902289025,0.03198973480338813,0.07208435014698393,-0.13259281317909008,-0.24102550244304505,-0.2523078662499201],[-0.1396843889058141,-0.08993801776394267,0.11603411837826219,-0.0337329261501185,0.44608740868784785,0.23302181019890753,0.0646902646200513,-0.06550530106452979,0.14192780605791785,-0.007867683910398653,-0.0070033020163067046,-0.11342065821392908],[0.1957971361319337,-0.03575159457623502,0.01358188337337304,-0.03843837177289208,-0.49052932165337576,-0.359530274843494,-0.07418192557753085,-0.23900277153864366,0.03122125846488645,0.1663106183057379,0.12972660128808633,0.16423903420676525]],"bias":[0.6880151550438525,-0.8961233452650961,-0.1758629380086695,0.9586148916355738,-0.2526457034428496,0.7852886088173473,0.39723968794637604,-0.8752411846408819,0.31234021518288996,-0.7164916964052045,-0.28589102274792044,0.42516564339063684],"out":[-0.3641919729133514,0.5027221729203181,0.13781630694442282,-0.47543686027429927,0.0992219088727777,-1.1447145208478058,-0.22726245256901026,1.2826859310398775,-0.2017955848501203,0.3431365201175832,0.17612775968058217,-0.2860792181391296],"b":-1.737029553554645}};
function bounded(a,v,n){a.push(v);if(a.length>n)a.shift();}
function freshLearning(){return {contextCandidate:null,contextActive:null,strategy:'original',pack:null,neural:null,neuralEnabled:false,novelty:[],experience:[],importedIds:[],importedUses:0,quarantine:[],transferTrials:0,transferAccepted:0,observers:[],observerCursor:0,observationLog:[]};}
const clamp01=x=>Math.max(0,Math.min(1,x));
function numeric(x,min,max){return Number.isFinite(x)&&x>=min&&x<=max;}
function textOK(x,n=160){return typeof x==='string'&&x.length>0&&x.length<=n;}
function validateNet(n){
 if(!n||!Array.isArray(n.weights)||n.weights.length!==12||!n.weights.every(a=>Array.isArray(a)&&a.length===12&&a.every(x=>numeric(x,-100,100)))||!Array.isArray(n.bias)||n.bias.length!==12||!n.bias.every(x=>numeric(x,-100,100))||!Array.isArray(n.out)||n.out.length!==12||!n.out.every(x=>numeric(x,-100,100))||!numeric(n.b,-100,100))throw Error('Rede incompatível (12×12×1)');
 return {weights:clone(n.weights),bias:n.bias.slice(),out:n.out.slice(),b:n.b};
}
function cleanSkill(x){
 if(!x||!Array.isArray(x.steps)||x.steps.length<2||x.steps.length>A.MAX_SKILL_STEPS||!Number.isSafeInteger(x.tests)||x.tests<1||x.tests>10000000||!Number.isSafeInteger(x.wins)||x.wins<1||x.wins>x.tests||!numeric(x.mean,-10,10)||!numeric(x.gain,-10,10)||!Array.isArray(x.origin)||x.origin.length!==2||!x.origin.every(v=>Number.isSafeInteger(v)&&v>=0))throw Error('Operação sem evidência válida');
 const steps=x.steps.map(t=>{
  if(!t||!['world','new','copy','edit'].includes(t.op))throw Error('Operação desconhecida');
  if(t.op==='new'){if(!t.object)throw Error('Corpo ausente');return {op:'new',object:Object.fromEntries(['kind','r','hue','x','y','z'].map(k=>[k,t.object[k]]))};}
  if(t.op==='world')return {op:t.op,field:t.field,delta:t.delta};
  if(t.op==='copy')return {op:t.op,rank:t.rank,axis:t.axis,delta:t.delta};
  return {op:t.op,rank:t.rank,field:t.field,delta:t.delta};
 });
 const v={id:x.id,steps,origin:x.origin.slice(),gain:x.gain,tests:x.tests,wins:x.wins,mean:x.mean,depth:x.depth,parents:Array.isArray(x.parents)?x.parents.map(p=>({id:p.id,depth:p.depth})):[]};
 const test=A.state(1);test.skills=[v];const result=A.restore(test).skills;
 if(result.length!==1)throw Error('Sequência incompatível');
 return {...result[0],source:textOK(x.source)?x.source:'não declarado'};
}
function validatePack(p){
 if(!p||p.schema!==PACK_SCHEMA||p.engine!==ENGINE||!textOK(p.id,80)||!textOK(p.source,240)||!p.model||typeof p.model!=='object'||Array.isArray(p.model)||Object.keys(p.model).length>23||!Array.isArray(p.skills)||p.skills.length>A.SKILL_LIMIT)throw Error('Pacote ou versão de motor incompatível');
 const model={};for(const [k,v] of Object.entries(p.model)){
  if(!/^(new|copy|erase|world:(x|y|z|gravity):-?1|edit:(x|y|z|r|hue|kind):-?1)$/.test(k)||!v||!Number.isSafeInteger(v.n)||v.n<1||v.n>10000000||!Array.isArray(v.delta)||v.delta.length!==A.DIM||!v.delta.every(x=>numeric(x,-1,1))||!numeric(v.success,0,1)||!numeric(v.error,0,1))throw Error('Previsor inválido');
  model[k]={n:v.n,delta:v.delta.slice(),success:v.success,error:v.error};
 }
 const skills=p.skills.map(cleanSkill);if(new Set(skills.map(v=>v.id)).size!==skills.length)throw Error('Operações duplicadas');
 return {schema:PACK_SCHEMA,engine:ENGINE,id:p.id,source:p.source,model,skills,neural:p.neural?validateNet(p.neural):null};
}
function initialPack(){return validatePack(INITIAL_PACK);}
function importKnowledge(w,p=INITIAL_PACK){
 if(w.agent.cycle||w.agent.objects.length||Object.keys(w.agent.model).length||w.agent.skills.length||w.agent.skillMemory.length||w.learning.pack)throw Error('Use um mundo ainda não iniciado; a memória existente não será substituída.');
 const v=validatePack(p),s=A.restore(clone(w.agent)),l=freshLearning();
 s.model=v.model;s.skills=v.skills.map(x=>({...x,sourceOrigin:x.origin.slice(),origin:[0,0]}));
 l.pack={id:v.id,source:v.source,engine:v.engine,classes:Object.keys(v.model).length,skills:v.skills.length,sourceSamples:Object.values(v.model).reduce((a,x)=>a+x.n,0)};
 l.importedIds=s.skills.map(x=>x.id);l.neural=v.neural;l.strategy='balanced';
 w.agent=s;w.learning=l;return clone(l.pack);
}
function exportKnowledge(w){
 const s=w.agent;const skills=[...s.skills,...s.skillMemory].filter(x=>x.wins>0).sort((a,b)=>b.wins-a.wins||b.mean-a.mean).slice(0,A.SKILL_LIMIT).map(x=>({...x,source:x.source||w.name}));
 return validatePack({schema:PACK_SCHEMA,engine:ENGINE,id:'CAIN-'+w.seed+'-'+s.cycle,source:'Estado exportado de '+w.name+'; pode incluir evidência importada',model:s.model,skills,neural:w.learning.neural});
}
function descriptor(s){
 const o=s.objects,n=o.length;if(!n)return Array(10).fill(0);
 const center=['x','y','z'].map(k=>o.reduce((a,p)=>a+p[k],0)/n);let near=0,links=0,axis=[0,0,0],col=0,rad=0,spread=0;
 for(let i=0;i<n;i++){const p=o[i];rad+=p.r;spread+=Math.hypot(p.x-center[0],p.y-center[1],p.z-center[2]);let min=Infinity;
  for(let j=0;j<n;j++)if(i!==j){const q=o[j],d=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);min=Math.min(min,d-p.r-q.r);
   if(j>i&&d<p.r+q.r+.8){links++;const dif=[Math.abs(p.x-q.x),Math.abs(p.y-q.y),Math.abs(p.z-q.z)];axis[dif.indexOf(Math.max(...dif))]++;col+=(1+Math.cos((p.hue-q.hue)*Math.PI/180))/2;}
  }near+=Number.isFinite(min)?Math.min(4,Math.max(0,min)):4;
 }
 return [n/96,clamp01(spread/n/8),near/n/4,clamp01(links/n/3),...axis.map(v=>v/Math.max(1,links)),col/Math.max(1,links),rad/n/1.2,new Set(o.map(p=>p.kind)).size/4];
}
function noveltyScore(s,archive){
 const v=descriptor(s),ds=archive.map(x=>Math.sqrt(x.reduce((sum,y,i)=>sum+(y-v[i])**2,0)/10)).sort((a,b)=>a-b),k=Math.min(5,ds.length),n=s.objects.length;
 return (k?ds.slice(0,k).reduce((a,b)=>a+b,0)/k:0)+.04*Math.min(1,n/8)-.26*Math.max(0,(6-n)/6)-.26*Math.max(0,(n-84)/12);
}
function setStrategy(w,strategy){if(!['original','balanced'].includes(strategy))throw Error('Estratégia inválida');if(w.learning.strategy!==strategy){w.learning.strategy=strategy;w.agent.episodes=[];if(!w.learning.novelty.length)w.learning.novelty=[descriptor(w.agent)];}}
function setNeural(w,enabled){if(enabled&&!w.learning.neural)throw Error('Importe uma base com rede compatível');w.learning.neuralEnabled=!!enabled;w.agent.episodes=[];}
function neuralProposal(w,policy){
 const n=w.learning.neural,m=w.mission;if(!w.learning.neuralEnabled||!n||volume(m))return policy;
 function feature(s,o){const x=o.x/m.scale,y=o.y/m.scale;let around=0;for(let j=0;j<8;j++){const a=j*Math.PI/4;if(targetAt(m.kind,x+Math.cos(a)*o.r/m.scale,y+Math.sin(a)*o.r/m.scale,0,m.mask))around++;}
  const nearest=s.objects.length?Math.min(...s.objects.map(p=>Math.hypot(p.x-o.x,p.y-o.y,p.z-o.z)-p.r-o.r)):2;
  return [+targetAt(m.kind,x,y,0,m.mask),around/8,clamp01(Math.hypot(x,y)/1.5),o.r/1.2,clamp01(Math.abs(o.z)/(o.r+.35)),clamp01((nearest+1)/3),clamp01(s.objects.filter(p=>Math.hypot(p.x-o.x,p.y-o.y,p.z-o.z)<2*o.r).length/5),s.objects.length/96,...kinds.map(k=>+(o.kind===k))];}
 function predict(x){return n.b+n.out.reduce((a,v,i)=>a+v*Math.tanh(n.bias[i]+n.weights[i].reduce((t,k,j)=>t+k*x[j],0)),0);}
 return {score:policy.score,propose(s,r,fallback){if(r()<.5)return policy.propose(s,r,fallback);const opts=Array.from({length:4},()=>policy.propose(s,r,fallback));const bodies=opts.filter(a=>a.op==='new');if(!bodies.length)return opts[0];return bodies.sort((a,b)=>predict(feature(s,b.object))-predict(feature(s,a.object)))[0];}};
}
function examineTransfer(w,teacher){
 if(w===teacher)throw Error('Selecione outro mundo');
 const l=w.learning,s=w.agent;if(w.mission?.status==='pending'||w.reference||w.mode!=='learn')throw Error('Troca experimental somente em exploração livre sem referência');
 const known=new Set([...s.skills,...s.skillMemory,...l.quarantine.map(x=>x.skill)].map(x=>x.id));
 const pool=[...teacher.agent.skills,...teacher.agent.skillMemory].filter(x=>x.wins>0&&!known.has(x.id)).sort((a,b)=>b.wins-a.wins||b.mean-a.mean).slice(0,4);
 const scenes=[{objects:s.objects,world:s.world},...Object.values(w.archive).filter(x=>x.context==='free'&&x.objects.length>=3).sort((a,b)=>b.cycle-a.cycle).slice(0,2).map(x=>({objects:x.objects,world:x.room}))];
 const unique=scenes.filter((x,i)=>scenes.findIndex(y=>JSON.stringify(x)===JSON.stringify(y))===i);
 if(unique.length<3)return {tested:0,qualified:0,reason:'São necessários três estados distintos de exploração livre.'};
 const archive=l.novelty.length?l.novelty:[descriptor(s)],policy={score:q=>noveltyScore(q,archive),propose:(q,r,f)=>f()};
 let qualified=0;for(const raw of pool){const skill=cleanSkill({...raw,source:teacher.name}),results=[];
  for(let i=0;i<3;i++){const scene=unique[i],q=A.state((w.seed+i*931+17)>>>0);q.objects=clone(scene.objects);q.world=clone(scene.world);q.serial=Math.max(0,...q.objects.map(o=>o.id));q.model=clone(s.model);
   const test=A.skillTrial(q,skill.steps),control=A.restore(clone(q));for(let j=0;j<skill.steps.length;j++)A.tick(control,'learn',policy);
   const own=test.ok?policy.score(test)-policy.score(q):null,gain=test.ok?policy.score(test)-policy.score(control):null;
   results.push({ok:!!test.ok,own,gain});l.transferTrials++;
  }
  const pass=results.every(x=>x.ok&&x.own>=-.005&&x.gain>=-.005)&&results.filter(x=>x.own>.005&&x.gain>.015).length>=2;
  if(pass)qualified++;
  bounded(l.quarantine,{skill,source:teacher.name,cycle:s.cycle,results,status:pass?'qualified':'rejected'},24);
 }
 return {tested:pool.length,qualified};
}
function setObservers(lab,index,indices){
 if(!Number.isInteger(index)||index<0||index>=lab.worlds.length||!Array.isArray(indices)||indices.length>4||new Set(indices).size!==indices.length||indices.some(i=>!Number.isInteger(i)||i<0||i>=lab.worlds.length||i===index))throw Error('Selecione até quatro outros mundos');
 const l=lab.worlds[index].learning;l.observers=indices.slice();l.observerCursor=0;
}
function observeTeachers(lab,index){
 const w=lab.worlds[index],l=w.learning;
 if(!l.observers.length||w.agent.cycle===0||w.agent.cycle%100!==0||w.mode!=='learn'||w.mission?.status==='pending'||w.reference||l.observationLog.some(x=>x.cycle===w.agent.cycle))return null;
 const source=l.observers[l.observerCursor%l.observers.length];l.observerCursor=(l.observerCursor+1)%l.observers.length;
 const teacher=lab.worlds[source];const result=examineTransfer(w,teacher);
 const rec={cycle:w.agent.cycle,teacher:teacher.name,teacherCycle:teacher.agent.cycle,tested:result.tested,qualified:result.qualified,reason:result.reason||null};bounded(l.observationLog,rec,48);return rec;
}
function admitTransfers(w){
 const l=w.learning,s=w.agent;let n=0;
 for(const q of l.quarantine){if(q.status!=='qualified')continue;if(s.skillMemory.length>=A.MEMORY_LIMIT)break;
  if([...s.skills,...s.skillMemory].some(x=>x.id===q.skill.id)){q.status='duplicate';continue;}
  const x=cleanSkill(q.skill);s.skillMemory.push({...x,sourceOrigin:x.origin.slice(),origin:[s.cycle,s.cycle],sourceEvidence:{tests:x.tests,wins:x.wins},tests:0,wins:0,mean:0});q.status='admitted';l.transferAccepted++;bounded(l.importedIds,x.id,512);n++;
 }return n;
}
// Contextual effect prediction from the local journal. Fixed ridge regression,
// chronological holdout, no mutation of the existing learned EMA or weights.
function actionClass(a){if(!a)return null;if(['new','copy','erase'].includes(a.op))return a.op;if(a.op==='world'&&['x','y','z','gravity'].includes(a.field)||a.op==='edit'&&['x','y','z','r','hue','kind'].includes(a.field)){if(Number.isFinite(a.delta)&&a.delta!==0)return a.op+':'+a.field+':'+Math.sign(a.delta);}return null;}
const contextVector=v=>Array.isArray(v)&&v.length===9&&v.every(x=>numeric(x,0,1));
function eligibleExperience(e){return e&&e.mode==='learn'&&e.context==='free'&&Number.isSafeInteger(e.cycle)&&e.cycle>0&&actionClass(e.action)&&contextVector(e.before)&&contextVector(e.after);}
function ridge(rows){
 const n=rows.length,mean=Array(9).fill(0),avg=Array(9).fill(0);
 for(const e of rows)for(let j=0;j<9;j++){mean[j]+=e.before[j]/n;avg[j]+=(e.after[j]-e.before[j])/n;}
 const mat=Array.from({length:9},(_,i)=>Array.from({length:18},(_,j)=>j===i?.5:0));
 for(const e of rows){const x=e.before.map((v,i)=>v-mean[i]),y=e.after.map((v,i)=>v-e.before[i]-avg[i]);for(let i=0;i<9;i++)for(let j=0;j<9;j++){mat[i][j]+=x[i]*x[j];mat[i][j+9]+=x[i]*y[j];}}
 for(let k=0;k<9;k++){let pivot=k;for(let i=k+1;i<9;i++)if(Math.abs(mat[i][k])>Math.abs(mat[pivot][k]))pivot=i;[mat[k],mat[pivot]]=[mat[pivot],mat[k]];const scale=mat[k][k];for(let j=k;j<18;j++)mat[k][j]/=scale;for(let i=0;i<9;i++)if(i!==k){const v=mat[i][k];for(let j=k;j<18;j++)mat[i][j]-=v*mat[k][j];}}
 return {n,mean,avg,weights:mat.map(a=>a.slice(9))};
}
function contextualOutput(m,v){return v.map((x,j)=>clamp01(x+m.avg[j]+m.weights.reduce((sum,row,i)=>sum+(v[i]-m.mean[i])*row[j],0)));}
function trainContext(rows){
 if(!Array.isArray(rows)||rows.length>5000)throw Error('Use até 5000 registros');
 const data=rows.filter(eligibleExperience).sort((a,b)=>a.cycle-b.cycle);
 if(data.length<240)throw Error('São necessárias 240 experiências primitivas livres válidas');
 if(new Set(data.map(e=>e.cycle)).size!==data.length)throw Error('Ciclos duplicados ou sessões misturadas');
 const split=Math.floor(data.length*.60),validationEnd=Math.floor(data.length*.80),groups={};for(const e of data.slice(0,split))(groups[actionClass(e.action)]||=[]).push(e);
 const models={};for(const [key,items] of Object.entries(groups))if(items.length>=16)models[key]=ridge(items);
 function evaluate(rows){const sums={};for(const e of rows){const k=actionClass(e.action),m=models[k];if(!m)continue;const v=contextualOutput(m,e.before),base=e.before.map((x,j)=>clamp01(x+m.avg[j]));const s=sums[k]||(sums[k]={n:0,baseline:0,error:0});s.n++;for(let j=0;j<9;j++){s.baseline+=(base[j]-e.after[j])**2/9;s.error+=(v[j]-e.after[j])**2/9;}}return sums;}
 const validation=evaluate(data.slice(split,validationEnd)),selected={};
 for(const [k,s] of Object.entries(validation))if(s.n>=8&&s.baseline>1e-12&&s.error<=s.baseline*.98)selected[k]=models[k];
 const test=evaluate(data.slice(validationEnd));let n=0,base=0,error=0,qualified=0;
 for(const [k,s] of Object.entries(test)){n+=s.n;base+=s.baseline;error+=selected[k]?s.error:s.baseline;if(selected[k])qualified+=s.n;}
 const passed=qualified>=20&&base>1e-12&&error<=base*.98;
 const report={schema:'cain-context-1',trained:data.length,trainEnd:data[split-1].cycle,validationEnd:data[validationEnd-1].cycle,testEnd:data[data.length-1].cycle,holdout:data.length-validationEnd,compared:n,qualified,baselineMSE:n?base/n:0,selectedMSE:n?error/n:0,classes:passed?Object.keys(selected).length:0,passed};
 if(!passed)for(const key of Object.keys(selected))delete selected[key];
 return {models:selected,report};
}
function validateContext(c){
 if(c===null)return null;
 if(!c||!c.models||Array.isArray(c.models)||Object.keys(c.models).length>23||!c.report||c.report.schema!=='cain-context-1'||!['trained','trainEnd','validationEnd','testEnd','holdout','compared','qualified','classes'].every(k=>Number.isSafeInteger(c.report[k])&&c.report[k]>=0)||c.report.trained>5000||c.report.classes!==Object.keys(c.models).length||c.report.qualified>c.report.compared||c.report.compared>c.report.holdout||c.report.holdout>c.report.trained||c.report.trainEnd>=c.report.validationEnd||c.report.validationEnd>=c.report.testEnd||typeof c.report.passed!=='boolean'||c.report.passed!==(c.report.classes>0)||!numeric(c.report.baselineMSE,0,1)||!numeric(c.report.selectedMSE,0,1))throw Error('Previsor contextual inválido');
 for(const [k,m] of Object.entries(c.models))if(!/^(new|copy|erase|world:(x|y|z|gravity):-?1|edit:(x|y|z|r|hue|kind):-?1)$/.test(k)||!m||!Number.isSafeInteger(m.n)||m.n<16||m.n>5000||!contextVector(m.mean)||!Array.isArray(m.avg)||m.avg.length!==9||!m.avg.every(x=>numeric(x,-1,1))||!Array.isArray(m.weights)||m.weights.length!==9||!m.weights.every(v=>Array.isArray(v)&&v.length===9&&v.every(x=>numeric(x,-100,100))))throw Error('Coeficientes inválidos');
 return clone(c);
}
function fitContext(w,rows){const c=validateContext(trainContext(rows));w.learning.contextCandidate=c;return clone(c.report);}
function activateContext(w,on){if(on&&(!w.learning.contextCandidate||!w.learning.contextCandidate.report.classes))throw Error('Nenhuma classe passou pela validação');w.learning.contextActive=on?clone(w.learning.contextCandidate):null;w.agent.episodes=[];}
function predictContext(c,a,v,base){const m=c?.models[actionClass(a)];return m?contextualOutput(m,v):base;}

function validateLearning(raw){
 if(raw===undefined)return freshLearning();
 raw={...freshLearning(),...raw};
 if(!raw||!['original','balanced'].includes(raw.strategy)||typeof raw.neuralEnabled!=='boolean'||!Array.isArray(raw.novelty)||raw.novelty.length>40||!raw.novelty.every(v=>Array.isArray(v)&&v.length===10&&v.every(x=>numeric(x,0,1)))||!Array.isArray(raw.experience)||raw.experience.length>128||!Array.isArray(raw.importedIds)||raw.importedIds.length>512||!raw.importedIds.every(x=>textOK(x,4096))||!Array.isArray(raw.quarantine)||raw.quarantine.length>24||!['importedUses','transferTrials','transferAccepted'].every(k=>Number.isSafeInteger(raw[k])&&raw[k]>=0))throw Error('Memória de aprendizagem inválida');
 if(!Array.isArray(raw.observers)||raw.observers.length>4||new Set(raw.observers).size!==raw.observers.length||raw.observers.some(i=>!Number.isInteger(i)||i<0||i>=16)||!Number.isSafeInteger(raw.observerCursor)||raw.observerCursor<0||raw.observerCursor>3||!Array.isArray(raw.observationLog)||raw.observationLog.length>48||!raw.observationLog.every(x=>x&&Number.isSafeInteger(x.cycle)&&x.cycle>=0&&Number.isSafeInteger(x.teacherCycle)&&x.teacherCycle>=0&&textOK(x.teacher)&&Number.isInteger(x.tested)&&x.tested>=0&&x.tested<=4&&Number.isInteger(x.qualified)&&x.qualified>=0&&x.qualified<=x.tested&&(x.reason===null||textOK(x.reason))))throw Error('Observatório inválido');
 const neural=raw.neural?validateNet(raw.neural):null;if(raw.neuralEnabled&&!neural)throw Error('Rede ausente');
 if(raw.pack&&(!textOK(raw.pack.id,80)||!textOK(raw.pack.source,240)||raw.pack.engine!==ENGINE||!Number.isSafeInteger(raw.pack.classes)||raw.pack.classes<0||raw.pack.classes>23||!Number.isSafeInteger(raw.pack.skills)||raw.pack.skills<0||raw.pack.skills>A.SKILL_LIMIT||!Number.isSafeInteger(raw.pack.sourceSamples)||raw.pack.sourceSamples<0))throw Error('Procedência inválida');
 for(const q of raw.quarantine){cleanSkill(q.skill);if(!textOK(q.source)||!Number.isSafeInteger(q.cycle)||q.cycle<0||!['qualified','rejected','admitted','duplicate'].includes(q.status)||!Array.isArray(q.results)||q.results.length!==3||!q.results.every(x=>x&&typeof x.ok==='boolean'&&(x.ok?numeric(x.own,-3,3)&&numeric(x.gain,-3,3):x.own===null&&x.gain===null)))throw Error('Quarentena inválida');if(q.status==='qualified'&&!(q.results.every(x=>x.ok&&x.own>=-.005&&x.gain>=-.005)&&q.results.filter(x=>x.own>.005&&x.gain>.015).length>=2))throw Error('Aprovação de transferência inválida');}
 for(const e of raw.experience)if(!e||!Number.isSafeInteger(e.cycle)||e.cycle<0||!textOK(e.context,80)||!textOK(e.action,80)||typeof e.ok!=='boolean'||![e.before,e.after].every(v=>Array.isArray(v)&&v.length===A.DIM&&v.every(x=>numeric(x,0,1))))throw Error('Experiência inválida');
 return {...clone(raw),neural,contextCandidate:validateContext(raw.contextCandidate),contextActive:validateContext(raw.contextActive)};
}

// Experimental non-solid geometric matter. Separate RNG and topology from core solids.
const MESH_LIMIT={nodes:48,edges:96,faces:48,templates:12};
const edgeKey=(a,b)=>[a,b].sort((x,y)=>x-y).join(':');
const faceKey=a=>a.slice().sort((x,y)=>x-y).join(':');
const xyz=p=>[p.x,p.y,p.z],gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function area(a,b,c){const u=xyz(b).map((x,i)=>x-xyz(a)[i]),v=xyz(c).map((x,i)=>x-xyz(a)[i]);return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;}
function geometryOK(m){
 if(!m||!Array.isArray(m.nodes)||!Array.isArray(m.edges)||!Array.isArray(m.faces)||m.nodes.length>48||m.edges.length>96||m.faces.length>48||!Number.isSafeInteger(m.serial)||m.serial<0)return false;
 const nodes=new Map();for(const p of m.nodes){if(!p||!Number.isSafeInteger(p.id)||p.id<1||p.id>m.serial||nodes.has(p.id)||!xyz(p).every(v=>numeric(v,-3.8,3.8)))return false;for(const q of nodes.values())if(gap(p,q)<.08-1e-8)return false;nodes.set(p.id,p);}
 const edges=new Set();for(const e of m.edges){if(!Array.isArray(e)||e.length!==2||e[0]>=e[1]||!e.every(x=>nodes.has(x)))return false;const k=edgeKey(...e);if(edges.has(k))return false;edges.add(k);}
 const faces=new Set(),inc=new Map();for(const t of m.faces){if(!Array.isArray(t)||t.length!==3||new Set(t).size!==3||!t.every(x=>nodes.has(x))||area(...t.map(x=>nodes.get(x)))<.015)return false;const k=faceKey(t);if(faces.has(k))return false;faces.add(k);for(let i=0;i<3;i++){const e=edgeKey(t[i],t[(i+1)%3]);if(!edges.has(e))return false;inc.set(e,(inc.get(e)||0)+1);if(inc.get(e)>2)return false;}}
 return true;
}
function components(m){const adj=new Map(m.nodes.map(p=>[p.id,[]]));for(const [a,b] of m.edges){adj.get(a).push(b);adj.get(b).push(a);}const seen=new Set(),out=[];for(const p of m.nodes){if(seen.has(p.id))continue;const ids=[],stack=[p.id];seen.add(p.id);while(stack.length){const id=stack.pop();ids.push(id);for(const q of adj.get(id))if(!seen.has(q)){seen.add(q);stack.push(q);}}out.push(ids.sort((a,b)=>a-b));}return out;}
function meshDescriptor(m){const n=m.nodes.length,c=components(m);return [n/48,m.edges.length/96,m.faces.length/48,c.length/48,n?Math.max(...c.map(x=>x.length))/48:0,...['x','y','z'].map(k=>n?(Math.max(...m.nodes.map(p=>p[k]))-Math.min(...m.nodes.map(p=>p[k])))/7.6:0)];}
function meshSignature(m){return meshDescriptor(m).map(v=>Math.min(7,Math.floor(v*8))).join(':');}
function meshCreate(seed){return {enabled:true,seed:seed>>>0||1,nodes:[],edges:[],faces:[],serial:0,templates:[],archive:[],model:{},stats:{attempts:0,accepted:0,rejected:0,reused:0,saved:0},trace:[]};}
function meshEnable(w,on){if(!w.mesh&&on)w.mesh=meshCreate((w.seed^0x7f4a7c15)>>>0);if(w.mesh)w.mesh.enabled=!!on;}
function shapeCopy(m){return {nodes:clone(m.nodes),edges:clone(m.edges),faces:clone(m.faces),serial:m.serial};}
function meshApply(m,a){
 if(!a||!geometryOK(m))return false;const q=shapeCopy(m),find=id=>q.nodes.find(p=>p.id===id);
 function link(a,b){const e=[a,b].sort((x,y)=>x-y);if(!q.edges.some(x=>edgeKey(...x)===edgeKey(...e)))q.edges.push(e);}
 if(a.op==='node'){if(!a.point||!xyz(a.point).every(Number.isFinite))return false;q.nodes.push({id:++q.serial,x:a.point.x,y:a.point.y,z:a.point.z});}
 else if(a.op==='link'){if(a.a===a.b||!find(a.a)||!find(a.b)||q.edges.some(e=>edgeKey(...e)===edgeKey(a.a,a.b)))return false;link(a.a,a.b);}
 else if(a.op==='face'){if(!Array.isArray(a.ids)||a.ids.length!==3||new Set(a.ids).size!==3||!a.ids.every(find))return false;for(let i=0;i<3;i++)link(a.ids[i],a.ids[(i+1)%3]);q.faces.push(a.ids.slice());}
 else if(a.op==='move'){const p=find(a.id);if(!p||!['x','y','z'].includes(a.axis)||!numeric(a.delta,-1,1)||a.delta===0)return false;p[a.axis]+=a.delta;}
 else if(a.op==='erase'){if(!find(a.id))return false;q.nodes=q.nodes.filter(p=>p.id!==a.id);q.edges=q.edges.filter(e=>!e.includes(a.id));q.faces=q.faces.filter(e=>!e.includes(a.id));}
 else if(a.op==='unlink'){const k=edgeKey(a.a,a.b);if(!q.edges.some(e=>edgeKey(...e)===k))return false;q.edges=q.edges.filter(e=>edgeKey(...e)!==k);q.faces=q.faces.filter(t=>!(t.includes(a.a)&&t.includes(a.b)));}
 else if(a.op==='reuse'){const t=m.templates?.[a.index];if(!t||!a.point||!xyz(a.point).every(Number.isFinite)||!numeric(a.scale,.3,1.5))return false;const map=new Map();for(const p of t.nodes){const id=++q.serial;map.set(p.id,id);q.nodes.push({id,x:p.x*a.scale+a.point.x,y:p.y*a.scale+a.point.y,z:p.z*a.scale+a.point.z});}for(const e of t.edges)link(...e.map(id=>map.get(id)));for(const t0 of t.faces)q.faces.push(t0.map(id=>map.get(id)));}
 else return false;
 if(!geometryOK(q))return false;Object.assign(m,q);return true;
}
function meshRemember(m,cycle){
 const groups=components(m).filter(a=>a.length>=3&&a.length<=12);for(const ids of groups){
  const points=m.nodes.filter(p=>ids.includes(p.id)),center=['x','y','z'].map(k=>points.reduce((s,p)=>s+p[k],0)/points.length),map=new Map(points.map((p,i)=>[p.id,i+1])),scale=Math.max(.5,...points.map(p=>Math.hypot(p.x-center[0],p.y-center[1],p.z-center[2])));
  // Preserve original size for small components; center and normalize larger ones.
  const divisor=Math.max(1,scale/2);
  const t={nodes:points.map(p=>({id:map.get(p.id),x:(p.x-center[0])/divisor,y:(p.y-center[1])/divisor,z:(p.z-center[2])/divisor})),edges:m.edges.filter(e=>e.every(id=>map.has(id))).map(e=>e.map(id=>map.get(id)).sort((a,b)=>a-b)),faces:m.faces.filter(e=>e.every(id=>map.has(id))).map(e=>e.map(id=>map.get(id))),serial:points.length,cycle};
  if(!geometryOK(t))continue;
  const sig=JSON.stringify([t.nodes.map(p=>xyz(p).map(x=>Math.round(x*5))),t.edges,t.faces]);if(m.templates.some(x=>x.signature===sig))continue;
  t.signature=sig;m.templates.push(t);if(m.templates.length>12)m.templates.shift();m.stats.saved++;break;
 }
}
function meshTick(m,cycle,learn){
 let rng=m.seed;const rand=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;rng=rng>>>0||1;return rng/4294967296;},pick=a=>a[Math.floor(rand()*a.length)],point=()=>({x:rand()*6-3,y:rand()*6-3,z:rand()*6-3});
 const propose=()=>{const n=m.nodes.length,p=pick(m.nodes),q=pick(m.nodes),r=pick(m.nodes),ops=n?['node','node','link','face','face','move','erase','unlink',...(m.templates.length?['reuse']:[])]:['node'];const op=pick(ops);
  if(op==='node'){const v=p&&rand()<.7?{x:p.x+(rand()-.5)*2,y:p.y+(rand()-.5)*2,z:p.z+(rand()-.5)*2}:point();return {op,point:v};}
  if(op==='link')return {op,a:p.id,b:q.id};
  if(op==='face'){const neighbors=m.edges.filter(e=>e.includes(p.id)).map(e=>e.find(x=>x!==p.id));return {op,ids:[p.id,neighbors.length?pick(neighbors):q.id,r.id]};}
  if(op==='move')return {op,id:p.id,axis:pick(['x','y','z']),delta:rand()*1.2-.6};
  if(op==='erase')return {op,id:p.id};
  if(op==='reuse')return {op,index:Math.floor(rand()*m.templates.length),point:point(),scale:.6+rand()*.5};
  const e=pick(m.edges);return {op,a:e?.[0]??0,b:e?.[1]??0};
 };
 function score(q){const v=meshDescriptor(q),ds=m.archive.map(x=>Math.sqrt(x.reduce((s,y,i)=>s+(y-v[i])**2,0)/8)).sort((a,b)=>a-b),k=Math.min(3,ds.length);return (k?ds.slice(0,k).reduce((a,b)=>a+b,0)/k:0)+.02*Math.min(1,q.faces.length/3)-.15*Math.max(0,(4-q.nodes.length)/4)-.2*Math.max(0,(q.nodes.length-42)/6);}
 const old=score(m),choices=Array.from({length:learn?8:1},propose),random=rand()<.15;let chosen=null;
 for(const a of choices){const q={...shapeCopy(m),templates:m.templates};const ok=meshApply(q,a);const gain=ok?score(q)-old:-.25,rank=gain+.03*(m.model[a.op]?.mean||0)+.005/Math.sqrt(1+(m.model[a.op]?.n||0));if(!chosen||(!random&&rank>chosen.rank))chosen={a,ok,gain,rank,q};}
 m.seed=rng;m.stats.attempts++;if(chosen.ok){Object.assign(m,shapeCopy(chosen.q));m.stats.accepted++;if(chosen.a.op==='reuse')m.stats.reused++;}else m.stats.rejected++;
 if(learn){const v=m.model[chosen.a.op]||(m.model[chosen.a.op]={n:0,mean:0});v.n++;v.mean+=(chosen.gain-v.mean)*Math.max(.03,1/v.n);}
 const event={cycle,action:chosen.a,ok:chosen.ok,gain:chosen.gain,signature:meshSignature(m)};bounded(m.trace,event,128);
 if(cycle%10===0)bounded(m.archive,meshDescriptor(m),40);if(learn&&cycle%25===0)meshRemember(m,cycle);return event;
}
function restoreMesh(m){if(m==null)return null;if(!geometryOK(m)||typeof m.enabled!=='boolean'||!Number.isSafeInteger(m.seed)||m.seed<1||m.seed>4294967295||!Array.isArray(m.templates)||m.templates.length>12||!m.templates.every(t=>geometryOK(t)&&t.nodes.length>=3&&t.nodes.length<=12&&textOK(t.signature,10000)&&Number.isSafeInteger(t.cycle)&&t.cycle>=0)||!Array.isArray(m.archive)||m.archive.length>40||!m.archive.every(v=>Array.isArray(v)&&v.length===8&&v.every(x=>numeric(x,0,1)))||!m.stats||!['attempts','accepted','rejected','reused','saved'].every(k=>Number.isSafeInteger(m.stats[k])&&m.stats[k]>=0)||m.stats.attempts!==m.stats.accepted+m.stats.rejected||m.stats.reused>m.stats.accepted||!m.model||Object.keys(m.model).length>7||!Object.entries(m.model).every(([k,v])=>['node','link','face','move','erase','unlink','reuse'].includes(k)&&Number.isSafeInteger(v.n)&&v.n>0&&numeric(v.mean,-2,2))||!Array.isArray(m.trace)||m.trace.length>128)throw Error('Malha inválida');return clone(m);}
function meshOBJ(w){const m=w.mesh;if(!m||!geometryOK(m))throw Error('Sem malha válida');const ids=new Map(m.nodes.map((p,i)=>[p.id,i+1]));return ['# CAIN experimental non-solid surface','o CAIN_mesh',...m.nodes.map(p=>'v '+xyz(p).map(v=>v.toFixed(7)).join(' ')),...m.edges.map(e=>'l '+e.map(id=>ids.get(id)).join(' ')),...m.faces.map(t=>'f '+t.map(id=>ids.get(id)).join(' '))].join('\n')+'\n';}

// Mechanical test bench: bounded position-based dynamics, independent from solids and mesh.
const MECH_DT=1/60,MECH_OPS=['pin','mass','spring','motor','kick'];
function mechanicsCreate(seed){return {enabled:true,seed:(seed^0x91a2c3d4)>>>0||1,rig:null,stats:{captures:0,steps:0,attempts:0,accepted:0,rejected:0,rollouts:0},archive:[],model:{},trace:[]};}
function mechanicsEnable(w,on){if(on&&!w.mechanics)w.mechanics=mechanicsCreate(w.seed);if(w.mechanics)w.mechanics.enabled=!!on;}
function rigOK(r){
 if(!r||!Array.isArray(r.nodes)||r.nodes.length<2||r.nodes.length>12||!Array.isArray(r.edges)||r.edges.length<1||r.edges.length>24||!Number.isSafeInteger(r.time)||r.time<0||!Number.isSafeInteger(r.sourceCycle)||r.sourceCycle<0)return false;
 const ids=new Set();for(const p of r.nodes){if(!p||!Number.isSafeInteger(p.id)||p.id<1||ids.has(p.id)||!xyz(p).every(v=>numeric(v,-3.8,3.8))||!Array.isArray(p.v)||p.v.length!==3||!p.v.every(v=>numeric(v,-12,12))||!numeric(p.mass,.5,3)||typeof p.pin!=='boolean'||p.pin&&p.v.some(v=>v!==0))return false;ids.add(p.id);}
 const seen=new Set();for(const e of r.edges){if(!e||!ids.has(e.a)||!ids.has(e.b)||e.a>=e.b||!numeric(e.rest,.08,13.2)||!numeric(e.stiff,.1,.95)||!numeric(e.motor,0,.18)||seen.has(edgeKey(e.a,e.b)))return false;seen.add(edgeKey(e.a,e.b));}
 return true;
}
function captureMechanics(w){
 if(!w.mechanics||!w.mesh||!geometryOK(w.mesh))return false;
 const m=w.mesh,group=components(m).filter(x=>x.length>=2).sort((a,b)=>b.length-a.length)[0];
 if(!group)return false;
 // Take a connected induced fragment when the discovered component exceeds
 // the bench budget; never discard edges between selected nodes.
 const ids=[group[0]];while(ids.length<12){const candidate=group.find(id=>!ids.includes(id)&&m.edges.some(e=>e.includes(id)&&e.some(x=>ids.includes(x)))&&m.edges.filter(e=>e.every(x=>x===id||ids.includes(x))).length<=24);if(candidate===undefined)break;ids.push(candidate);}
 if(ids.length<2)return false;
 const nodes=m.nodes.filter(p=>ids.includes(p.id)).map(p=>({...p,v:[0,0,0],mass:1,pin:false})),map=new Map(nodes.map(p=>[p.id,p]));
 const edges=m.edges.filter(e=>e.every(id=>map.has(id))).map(([a,b])=>({a,b,rest:gap(map.get(a),map.get(b)),stiff:.65,motor:0}));
 const rig={nodes,edges,time:0,sourceCycle:w.agent.cycle};if(!rigOK(rig))return false;
 w.mechanics.rig=rig;w.mechanics.stats.captures++;w.mechanics.archive=[];return true;
}
function mechanicalTarget(e,time){return e.rest*(1+e.motor*Math.sin(time*MECH_DT*2*Math.PI));}
function mechStep(r){
 const old=r.nodes.map(p=>xyz(p)),map=new Map(r.nodes.map(p=>[p.id,p])),axes=['x','y','z'];let contacts=0;
 for(const p of r.nodes)if(!p.pin){for(let j=0;j<3;j++){p.v[j]=Math.max(-12,Math.min(12,p.v[j]*.995+(j===1?-9.81*MECH_DT:0)));p[axes[j]]+=p.v[j]*MECH_DT;}}
 r.time++;
 for(let iter=0;iter<6;iter++){
  for(const e of r.edges){const a=map.get(e.a),b=map.get(e.b),d=gap(a,b);if(d<1e-9)continue;const wa=a.pin?0:1/a.mass,wb=b.pin?0:1/b.mass;if(!wa&&!wb)continue;const c=(d-mechanicalTarget(e,r.time))*e.stiff/d/(wa+wb);for(const k of axes){const dv=b[k]-a[k];a[k]+=dv*c*wa;b[k]-=dv*c*wb;}}
  // Node contacts only; no edge/face contact or solid interaction.
  for(let i=0;i<r.nodes.length;i++)for(let j=i+1;j<r.nodes.length;j++){const a=r.nodes[i],b=r.nodes[j],d=gap(a,b),wa=a.pin?0:1/a.mass,wb=b.pin?0:1/b.mass;if(d>=.08||!wa&&!wb)continue;const u=d>1e-9?axes.map(k=>(b[k]-a[k])/d):[1,0,0],c=(.08-d)/(wa+wb);for(let k=0;k<3;k++){a[axes[k]]-=u[k]*c*wa;b[axes[k]]+=u[k]*c*wb;}}
  for(const p of r.nodes)if(!p.pin)for(const k of axes)p[k]=Math.max(-3.8,Math.min(3.8,p[k]));
 }
 for(let i=0;i<r.nodes.length;i++){const p=r.nodes[i];if(p.pin){p.v=[0,0,0];continue;}p.v=axes.map((k,j)=>Math.max(-12,Math.min(12,(p[k]-old[i][j])/MECH_DT)));if(p.y<=-3.8+1e-8){contacts++;p.v[0]*=.8;p.v[2]*=.8;if(p.v[1]<0)p.v[1]=0;}}
 return contacts;
}
function mechMetrics(r){
 const map=new Map(r.nodes.map(p=>[p.id,p]));const errors=r.edges.map(e=>Math.abs(gap(map.get(e.a),map.get(e.b))-mechanicalTarget(e,r.time))/e.rest);
 let energy=0,speed=0;for(const p of r.nodes){const v=Math.hypot(...p.v);energy+=.5*p.mass*v*v;speed+=v;}
 return {strain:errors.reduce((a,b)=>a+b,0)/errors.length,maxStrain:Math.max(...errors),speed:speed/r.nodes.length,energy,pinned:r.nodes.filter(p=>p.pin).length,motors:r.edges.filter(e=>e.motor>0).length,floor:r.nodes.filter(p=>p.y<=-3.8+1e-8).length};
}
function mechApply(r,a){
 if(!rigOK(r)||!a)return false;const p=r.nodes.find(p=>p.id===a.id),e=r.edges[a.edge];
 if(a.op==='pin'&&p&&typeof a.value==='boolean'&&p.pin!==a.value){p.pin=a.value;p.v=[0,0,0];return true;}
 if(a.op==='mass'&&p&&numeric(a.value,.5,3)&&p.mass!==a.value){p.mass=a.value;return true;}
 if(a.op==='spring'&&e&&numeric(a.value,.1,.95)&&e.stiff!==a.value){e.stiff=a.value;return true;}
 if(a.op==='motor'&&e&&numeric(a.value,0,.18)&&e.motor!==a.value){e.motor=a.value;return true;}
 if(a.op==='kick'&&p&&!p.pin&&Number.isInteger(a.axis)&&a.axis>=0&&a.axis<3&&numeric(a.value,-2,2)&&a.value!==0){p.v[a.axis]=Math.max(-12,Math.min(12,p.v[a.axis]+a.value));return true;}
 return false;
}
function mechVector(r){const m=mechMetrics(r);return [Math.min(1,m.strain),Math.min(1,m.speed/5),m.pinned/r.nodes.length,m.motors/r.edges.length,m.floor/r.nodes.length,r.nodes.reduce((s,p)=>s+p.mass,0)/r.nodes.length/3];}
function mechanicsTick(w){
 const m=w.mechanics;if(!m.rig&&!captureMechanics(w))return null;
 let rng=m.seed;const rand=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;rng=rng>>>0||1;return rng/4294967296;};
 const r=m.rig,cycle=w.agent.cycle;let decision=null;
 if(cycle%10===0){
  const propose=()=>{const p=r.nodes[Math.floor(rand()*r.nodes.length)],edge=Math.floor(rand()*r.edges.length),op=MECH_OPS[Math.floor(rand()*MECH_OPS.length)];return op==='pin'?{op,id:p.id,value:!p.pin}:op==='mass'?{op,id:p.id,value:.5+rand()*2.5}:op==='spring'?{op,edge,value:.1+rand()*.85}:op==='motor'?{op,edge,value:rand()<.3?0:.04+rand()*.14}:{op,id:p.id,axis:Math.floor(rand()*3),value:rand()*4-2};};
  const simulate=a=>{const q=clone(r);if(a&&!mechApply(q,a))return null;for(let i=0;i<12;i++)mechStep(q);m.stats.rollouts++;if(!rigOK(q))return null;const v=mechVector(q),mm=mechMetrics(q),ds=m.archive.map(x=>Math.sqrt(x.reduce((s,y,i)=>s+(y-v[i])**2,0)/6)).sort((a,b)=>a-b),k=Math.min(3,ds.length);return {score:(k?ds.slice(0,k).reduce((s,x)=>s+x,0)/k:0)+.03*Math.min(1,mm.speed)-.5*Math.max(0,mm.maxStrain-.15)-.12*(mm.pinned===q.nodes.length?1:0),metrics:mm};};
  const baseline=simulate(null),choices=Array.from({length:w.mode==='learn'?6:1},propose),explore=rand()<.15;let best=null;
  for(const a of choices){const v=simulate(a);if(!v)continue;const gain=v.score-(baseline?.score??0),rank=gain+.02*(m.model[a.op]?.mean||0);if(!best||(!explore&&rank>best.rank))best={a,gain,rank,metrics:v.metrics};}
  m.stats.attempts++;const ok=!!best&&(w.mode==='random'||explore||best.gain>=.001)&&mechApply(r,best.a);
  if(ok)m.stats.accepted++;else m.stats.rejected++;
  if(best&&w.mode==='learn'){const q=m.model[best.a.op]||(m.model[best.a.op]={n:0,mean:0});q.n++;q.mean+=(best.gain-q.mean)*Math.max(.03,1/q.n);}
  decision={action:best?.a||null,ok,gain:best?.gain??null,predicted:best?.metrics||null};m.seed=rng;
 }
 for(let i=0;i<4;i++){mechStep(r);m.stats.steps++;}
 if(!rigOK(r))throw Error('Estado mecânico inválido');
 if(cycle%10===0){bounded(m.archive,mechVector(r),40);bounded(m.trace,{cycle,...decision,actual:mechMetrics(r)},128);}
 return {cycle,decision,metrics:mechMetrics(r)};
}
function restoreMechanics(m){
 if(m==null)return null;
 if(typeof m.enabled!=='boolean'||!Number.isSafeInteger(m.seed)||m.seed<1||m.seed>4294967295||m.rig!==null&&!rigOK(m.rig)||!m.stats||!['captures','steps','attempts','accepted','rejected','rollouts'].every(k=>Number.isSafeInteger(m.stats[k])&&m.stats[k]>=0)||m.stats.attempts!==m.stats.accepted+m.stats.rejected||!Array.isArray(m.archive)||m.archive.length>40||!m.archive.every(v=>Array.isArray(v)&&v.length===6&&v.every(x=>numeric(x,0,1)))||!m.model||Object.keys(m.model).length>5||!Object.entries(m.model).every(([k,v])=>MECH_OPS.includes(k)&&Number.isSafeInteger(v.n)&&v.n>0&&Number.isFinite(v.mean))||!Array.isArray(m.trace)||m.trace.length>128)throw Error('Bancada mecânica inválida');
 return clone(m);
}

// Functional assays: identical starting states and matched-duration controls.
// Independent of the novelty score and the existing physics decision policy.
const FUNCTION_LIMIT=12,FUNCTION_STEPS=120;
function functionalEnable(w,on){if(on&&!w.functional)w.functional={enabled:true,tests:0,qualified:0,saved:0,reused:0,last:null,library:[]};if(w.functional)w.functional.enabled=!!on;}
function functionalAssay(r){
 if(!rigOK(r))throw Error('Estrutura mecânica inválida');
 const base=clone(r);base.time=0;for(const p of base.nodes)p.v=[0,0,0];
 const active=clone(base),passive=clone(base),loaded=clone(base),unloaded=clone(base);
 for(const q of [passive,loaded,unloaded])for(const e of q.edges)e.motor=0;
 const direct=new Set(base.edges.filter(e=>e.motor>0).flatMap(e=>[e.a,e.b]));
 const remote=base.nodes.map((p,i)=>!p.pin&&!direct.has(p.id)?i:-1).filter(i=>i>=0);
 const payload=base.nodes.map((p,i)=>!p.pin&&p.mass<=1.5&&p.y>-2.8?i:-1).filter(i=>i>=0);
 // Extra payload is represented by doubling selected masses within solver bounds.
 for(const i of payload)loaded.nodes[i].mass*=2;
 let motion2=0,peak=0,strain=0,loadStrain=0,loadDrop=0,baselineDrop=0,above=true,samples=0;
 for(let k=0;k<FUNCTION_STEPS;k++){
  for(const q of [active,passive,loaded,unloaded])mechStep(q);
  strain=Math.max(strain,mechMetrics(active).maxStrain);loadStrain=Math.max(loadStrain,mechMetrics(loaded).maxStrain);
  if(k>=60){
   samples++;
   for(const i of remote){const d=gap(active.nodes[i],passive.nodes[i]);motion2+=d*d;peak=Math.max(peak,d);}
   for(const i of payload){loadDrop=Math.max(loadDrop,base.nodes[i].y-loaded.nodes[i].y);baselineDrop=Math.max(baselineDrop,base.nodes[i].y-unloaded.nodes[i].y);if(loaded.nodes[i].y<=-3.7)above=false;}
  }
 }
 const valid=[active,passive,loaded,unloaded].every(rigOK);
 const rms=remote.length?Math.sqrt(motion2/(samples*remote.length)):0;
 const transmission=valid&&direct.size>0&&remote.length>0&&rms>=.035&&strain<=.25;
 const support=valid&&payload.length>0&&base.nodes.some(p=>p.pin)&&above&&loadDrop<=.25&&loadStrain<=.15;
 return {steps:FUNCTION_STEPS,valid,remote:remote.length,payload:payload.length,rms,peak,strain,loadStrain,loadDrop,baselineDrop,transmission,support};
}
function functionalKey(r){
 // Exact parameter/geometry identity; this does not claim shape equivalence.
 return JSON.stringify([r.nodes.map(p=>[p.id,...xyz(p).map(v=>Math.round(v*100)),p.pin,Math.round(p.mass*100)]),r.edges.map(e=>[e.a,e.b,Math.round(e.rest*100),Math.round(e.stiff*100),Math.round(e.motor*100)])]);
}
function functionalTest(w){
 const f=w.functional,r=w.mechanics?.rig;if(!f||!r)throw Error('Ative a avaliação e capture um componente');
 const evidence=functionalAssay(r);f.tests++;f.last={cycle:w.agent.cycle,...evidence};
 if(evidence.transmission||evidence.support){
  f.qualified++;
  const key=functionalKey(r);
  if(!f.library.some(x=>x.key===key)){
   const testedRig=clone(r);testedRig.time=0;for(const p of testedRig.nodes)p.v=[0,0,0];
   const item={key,cycle:w.agent.cycle,rig:testedRig,evidence};
   // Bounded archive with distinct function classes; replace only a weaker
   // item in the same class, never erase the only example of another class.
   const kind=e=>String(e.transmission)+':'+String(e.support);
   const value=e=>(e.transmission?Math.min(1,e.rms):0)+(e.support?1-Math.min(1,e.loadDrop):0)-.2*e.strain;
   if(f.library.length<FUNCTION_LIMIT){f.library.push(item);f.saved++;}
   else {const candidates=f.library.map((x,i)=>({x,i})).filter(x=>kind(x.x.evidence)===kind(evidence)).sort((a,b)=>value(a.x.evidence)-value(b.x.evidence));const weakest=candidates[0];
    if(weakest&&value(evidence)>value(weakest.x.evidence)+.001){f.library[weakest.i]=item;f.saved++;}
    else if(!weakest){const counts={};for(const x of f.library)counts[kind(x.evidence)]=(counts[kind(x.evidence)]||0)+1;const replace=f.library.map((x,i)=>({x,i})).filter(x=>counts[kind(x.x.evidence)]>1).sort((a,b)=>value(a.x.evidence)-value(b.x.evidence))[0];if(replace){f.library[replace.i]=item;f.saved++;}}
   }
  }
 }
 return clone(f.last);
}
function functionalReuse(w,index){
 const f=w.functional,item=f?.library[index];if(!item||!w.mechanics)throw Error('Descoberta inexistente');
 const evidence=functionalAssay(item.rig);
 if(!evidence.valid||(!evidence.transmission&&!evidence.support)||evidence.transmission!==item.evidence.transmission||evidence.support!==item.evidence.support)throw Error('Reteste funcional reprovado');
 const next=clone(item.rig);next.time=0;for(const p of next.nodes)p.v=[0,0,0];w.mechanics.rig=next;w.mechanics.archive=[];f.reused++;return evidence;
}
function functionalEvidenceOK(e){
 return e&&e.steps===FUNCTION_STEPS&&typeof e.valid==='boolean'&&typeof e.transmission==='boolean'&&typeof e.support==='boolean'&&['remote','payload'].every(k=>Number.isInteger(e[k])&&e[k]>=0&&e[k]<=12)&&['rms','peak','strain','loadStrain','loadDrop','baselineDrop'].every(k=>Number.isFinite(e[k])&&e[k]>=0&&e[k]<=200)&&(!e.transmission||(e.valid&&e.remote>0&&e.rms>=.035&&e.strain<=.25))&&(!e.support||(e.valid&&e.payload>0&&e.loadDrop<=.25&&e.loadStrain<=.15));
}
function restoreFunctional(f){
 if(f==null)return null;
 if(typeof f.enabled!=='boolean'||!['tests','qualified','saved','reused'].every(k=>Number.isSafeInteger(f[k])&&f[k]>=0)||f.qualified>f.tests||f.saved>f.qualified||!Array.isArray(f.library)||f.library.length>FUNCTION_LIMIT||f.library.length>f.saved||f.last!==null&&(!functionalEvidenceOK(f.last)||!Number.isSafeInteger(f.last.cycle)||f.last.cycle<0)||!f.library.every(x=>x&&rigOK(x.rig)&&functionalEvidenceOK(x.evidence)&&(x.evidence.transmission||x.evidence.support)&&x.key===functionalKey(x.rig)&&evolutionOriginOK(x)&&Number.isSafeInteger(x.cycle)&&x.cycle>=0)||new Set(f.library.map(x=>x.key)).size!==f.library.length)throw Error('Memória funcional inválida');
 return clone(f);
}

// Transfer mechanical parameters by relative graph roles; never copy donor geometry.
function adaptationEnable(w,on){if(on&&!w.adaptation)w.adaptation={enabled:true,runs:0,candidates:0,passed:0,archived:0,log:[]};if(w.adaptation)w.adaptation.enabled=!!on;}
function topology(r){const d=r.nodes.map(p=>r.edges.filter(e=>e.a===p.id||e.b===p.id).length).sort((a,b)=>a-b);return r.nodes.length+':'+r.edges.length+':'+d.join(',');}
function roles(r){const ys=r.nodes.map(p=>p.y),lo=Math.min(...ys),span=Math.max(.08,Math.max(...ys)-lo),maxDegree=Math.max(1,...r.nodes.map(p=>r.edges.filter(e=>e.a===p.id||e.b===p.id).length));return new Map(r.nodes.map(p=>[p.id,[(p.y-lo)/span,r.edges.filter(e=>e.a===p.id||e.b===p.id).length/maxDegree]]));}
function adaptParameters(target,source,part,bias){
 const q=clone(target),sr=roles(source),tr=roles(q),dist=(a,b)=>Math.abs(a[0]-b[0])*bias+Math.abs(a[1]-b[1])*(1-bias);
 const nearest=(id)=>source.nodes.slice().sort((a,b)=>dist(sr.get(a.id),tr.get(id))-dist(sr.get(b.id),tr.get(id))||a.id-b.id)[0];
 if(part!=='motor'){
  const pins=source.nodes.filter(p=>p.pin),available=q.nodes.slice();for(const p of q.nodes){p.pin=false;p.v=[0,0,0];p.mass=nearest(p.id).mass;}
  for(const p of pins.slice(0,q.nodes.length-1)){available.sort((a,b)=>dist(sr.get(p.id),tr.get(a.id))-dist(sr.get(p.id),tr.get(b.id))||a.id-b.id);available.shift().pin=true;}
  for(const e of q.edges){const rank=s=>Math.min(dist(sr.get(s.a),tr.get(e.a))+dist(sr.get(s.b),tr.get(e.b)),dist(sr.get(s.b),tr.get(e.a))+dist(sr.get(s.a),tr.get(e.b)));e.stiff=source.edges.slice().sort((a,b)=>rank(a)-rank(b))[0].stiff;}
 }
 if(part!=='support'){
  const available=q.edges.slice();for(const e of q.edges)e.motor=0;
  for(const s of source.edges.filter(e=>e.motor>0).sort((a,b)=>b.motor-a.motor)){
   if(!available.length)break;
   const rank=e=>Math.min(dist(sr.get(s.a),tr.get(e.a))+dist(sr.get(s.b),tr.get(e.b)),dist(sr.get(s.b),tr.get(e.a))+dist(sr.get(s.a),tr.get(e.b)));
   available.sort((a,b)=>rank(a)-rank(b));available.shift().motor=s.motor;
  }
 }
 q.time=0;for(const p of q.nodes)p.v=[0,0,0];return q;
}
function adaptationEvidence(r){const changed=clone(r);for(const p of changed.nodes)if(!p.pin)p.mass=Math.min(3,p.mass*1.1);return [functionalAssay(r),functionalAssay(changed)];}
function functionValue(e){return (e.transmission?1+Math.min(.5,e.rms):0)+(e.support?1+.2*(1-e.loadDrop/.25):0);}
function adaptationPass(a,b){return a.every((e,i)=>e.valid&&(!b[i].transmission||e.transmission)&&(!b[i].support||e.support)&&functionValue(e)>functionValue(b[i])+.005);}
function adaptFunctions(w){
 const a=w.adaptation,f=w.functional;
 if(!a||!f?.library.length||!w.mesh||!w.mechanics)throw Error('Necessário descoberta funcional e matéria geométrica');
 if(w.mission?.status==='pending'||w.reference||w.mode!=='learn')throw Error('Adaptação somente em exploração livre');
 // Capture a new target from the mesh without touching the live bench.
 const shadow={...w,mechanics:{...w.mechanics,stats:{...w.mechanics.stats}}};
 if(!captureMechanics(shadow))return {reason:'Sem componente conectado'};
 const target=shadow.mechanics.rig,shape=topology(target),sources=f.library.filter(x=>topology(x.rig)!==shape).slice(-3);
 if(!sources.length)return {reason:'Nenhuma descoberta com topologia suficientemente diferente'};
 const baseline=adaptationEvidence(target),candidates=[];
 for(const s of sources){candidates.push({rig:adaptParameters(target,s.rig,'all',.65),sources:[s.key]});}
 const support=sources.find(x=>x.evidence.support),motor=sources.find(x=>x.evidence.transmission&&x!==support);
 if(support&&motor)candidates.push({rig:adaptParameters(adaptParameters(target,support.rig,'support',.65),motor.rig,'motor',.65),sources:[support.key,motor.key]});
 // Another role weighting, fixed budget <= 6.
 for(const s of sources.slice(0,2))candidates.push({rig:adaptParameters(target,s.rig,'all',.25),sources:[s.key]});
 let best=null,tested=0,combined=0;const seen=new Set();
 for(const c of candidates){const key=functionalKey(c.rig);if(seen.has(key)||!rigOK(c.rig))continue;seen.add(key);tested++;if(c.sources.length===2)combined++;
  const evidence=adaptationEvidence(c.rig),pass=adaptationPass(evidence,baseline);if(w.functionalReplay)bounded(w.functionalReplay,{cycle:w.agent.cycle,x:neuralFeatures(c.rig),y:+pass},1000);if(!pass)continue;
  const value=Math.min(...evidence.map(functionValue));if(!best||value>best.value)best={...c,key,evidence,value};
 }
 a.runs++;a.candidates+=tested;let archived=false;
 if(best){a.passed++;const n=f.saved;functionalTest({...w,mechanics:{...w.mechanics,rig:best.rig}});archived=f.saved>n;if(archived)a.archived++;}
 const result={cycle:w.agent.cycle,topology:shape,tested,combined,baseline,passed:!!best,archived,sources:best?.sources||[],key:best?.key||null,evidence:best?.evidence||null};bounded(a.log,result,24);return clone(result);
}
function restoreAdaptation(a){
 if(a==null)return null;
 const pair=x=>Array.isArray(x)&&x.length===2&&x.every(functionalEvidenceOK);
 if(typeof a.enabled!=='boolean'||!['runs','candidates','passed','archived'].every(k=>Number.isSafeInteger(a[k])&&a[k]>=0)||a.passed>a.runs||a.archived>a.passed||a.candidates>a.runs*6||!Array.isArray(a.log)||a.log.length>24||!a.log.every(x=>x&&Number.isSafeInteger(x.cycle)&&x.cycle>=0&&textOK(x.topology,100)&&Number.isInteger(x.tested)&&x.tested>=0&&x.tested<=6&&Number.isInteger(x.combined)&&x.combined>=0&&x.combined<=1&&x.combined<=x.tested&&pair(x.baseline)&&typeof x.passed==='boolean'&&typeof x.archived==='boolean'&&(!x.archived||x.passed)&&Array.isArray(x.sources)&&x.sources.length<=2&&x.sources.every(k=>textOK(k,10000))&&(x.passed?textOK(x.key,10000)&&x.sources.length>0&&pair(x.evidence)&&adaptationPass(x.evidence,x.baseline):x.key===null&&x.evidence===null&&x.sources.length===0)))throw Error('Histórico de adaptação inválido');
 return clone(a);
}


// Native donor evidence, reproduced with Alpha 9 in 1000 ticks, not external weights.
const BOOT_DONORS=[{"seed":1907,"key":"[[[1,-318,-380,200,false,100],[2,75,-380,-243,false,100],[4,185,-380,98,false,95]],[[1,4,514,24,0],[2,4,359,67,0],[1,2,567,65,8]]]","cycle":100,"rig":{"nodes":[{"id":1,"x":-3.182764779274697,"y":-3.8,"z":2.002185188516264,"v":[0,0,0],"mass":1,"pin":false},{"id":2,"x":0.7536027806463208,"y":-3.8,"z":-2.432363887185115,"v":[0,0,0],"mass":1,"pin":false},{"id":4,"x":1.854764927847888,"y":-3.8,"z":0.9843438450063975,"v":[0,0,0],"mass":0.9475832747993991,"pin":false}],"edges":[{"a":1,"b":4,"rest":5.140958436349737,"stiff":0.2437190941418521,"motor":0},{"a":2,"b":4,"rest":3.5899117298598497,"stiff":0.666381761978846,"motor":0},{"a":1,"b":2,"rest":5.671700850275785,"stiff":0.65,"motor":0.07731411011889577}],"time":0,"sourceCycle":5},"evidence":{"steps":120,"valid":true,"remote":1,"payload":0,"rms":0.08876278758227708,"peak":0.1331005976626912,"strain":0.006065888179626967,"loadStrain":0.0073028949815009455,"loadDrop":0,"baselineDrop":0,"transmission":true,"support":false}},{"seed":1951,"key":"[[[1,-185,-380,138,false,206],[3,226,-380,341,false,124],[4,-153,-380,76,false,272]],[[3,4,464,38,11],[1,4,70,18,0],[1,3,457,30,0]]]","cycle":350,"rig":{"nodes":[{"id":1,"x":-1.8515763409234827,"y":-3.8,"z":1.3796175696649373,"v":[0,0,0],"mass":2.0618535835528746,"pin":false},{"id":3,"x":2.2588051586615445,"y":-3.8,"z":3.413768210423786,"v":[0,0,0],"mass":1.2421513309236616,"pin":false},{"id":4,"x":-1.5266477785657004,"y":-3.8,"z":0.7599669684149174,"v":[0,0,0],"mass":2.718102226033807,"pin":false}],"edges":[{"a":3,"b":4,"rest":4.637790697329956,"stiff":0.37735927107278255,"motor":0.10955371640156955},{"a":1,"b":4,"rest":0.7001541324364001,"stiff":0.18218465831596403,"motor":0},{"a":1,"b":3,"rest":4.5703680749625635,"stiff":0.29803575987461955,"motor":0}],"time":0,"sourceCycle":6},"evidence":{"steps":120,"valid":true,"remote":1,"payload":0,"rms":0.18180588834111078,"peak":0.29720677229343184,"strain":0.02222202998571439,"loadStrain":0.001488853009623509,"loadDrop":0,"baselineDrop":0,"transmission":true,"support":false}},{"seed":1951,"key":"[[[1,-151,-380,157,false,279],[3,254,-380,370,true,124],[4,-119,-380,94,false,272]],[[3,4,464,38,14],[1,4,70,18,0],[1,3,457,30,0]]]","cycle":500,"rig":{"nodes":[{"id":1,"x":-1.5098779920518703,"y":-3.8,"z":1.572660909701682,"v":[0,0,0],"mass":2.7946384840179235,"pin":false},{"id":3,"x":2.537535879652942,"y":-3.8,"z":3.6955912194624507,"v":[0,0,0],"mass":1.2421513309236616,"pin":true},{"id":4,"x":-1.1945783065738467,"y":-3.8,"z":0.9440700021755285,"v":[0,0,0],"mass":2.718102226033807,"pin":false}],"edges":[{"a":3,"b":4,"rest":4.637790697329956,"stiff":0.37735927107278255,"motor":0.14498504012823105},{"a":1,"b":4,"rest":0.7001541324364001,"stiff":0.18218465831596403,"motor":0},{"a":1,"b":3,"rest":4.5703680749625635,"stiff":0.29803575987461955,"motor":0}],"time":0,"sourceCycle":6},"evidence":{"steps":120,"valid":true,"remote":1,"payload":0,"rms":0.3396967284577373,"peak":0.7548978090686743,"strain":0.1661807587452136,"loadStrain":0.0014314786914023242,"loadDrop":0,"baselineDrop":0,"transmission":true,"support":false}}];
// IEEE-754 transcendental functions may differ in the last digits across V8/OS.
 // Require identical categorical results and node counts; continuous readings
 // must agree within 1e-8 absolute + 1e-6 relative (not the acceptance thresholds).
function donorEvidenceMatches(actual,reference){
 if(!functionalEvidenceOK(actual)||!functionalEvidenceOK(reference))return false;
 if(!['steps','valid','remote','payload','transmission','support'].every(k=>actual[k]===reference[k]))return false;
 return ['rms','peak','strain','loadStrain','loadDrop','baselineDrop'].every(k=>Math.abs(actual[k]-reference[k])<=1e-8+1e-6*Math.max(Math.abs(actual[k]),Math.abs(reference[k])));
}
function bootstrapFunctional(w){
 if(w.agent.cycle||w.functional?.library.length||w.learning.pack)throw Error('Bootstrap somente em mundo novo sem base');
 const shadow=clone(w);importKnowledge(shadow);functionalEnable(shadow,true);
 for(const donor of BOOT_DONORS){const e=functionalAssay(donor.rig);if(functionalKey(donor.rig)!==donor.key||!donorEvidenceMatches(e,donor.evidence))throw Error('Doador não reproduzido: '+donor.seed+'/'+donor.cycle);const n=shadow.functional.saved;functionalTest({...shadow,mechanics:{rig:donor.rig}});if(shadow.functional.saved>n){const item=shadow.functional.library.find(x=>x.key===donor.key);if(item)item.origin={kind:'native-donor',seed:donor.seed,cycle:donor.cycle};}}
 if(!shadow.functional.library.length)throw Error('Nenhum doador válido');
 meshEnable(shadow,true);mechanicsEnable(shadow,true);adaptationEnable(shadow,true);Object.assign(w,shadow);return {donors:w.functional.library.length,classes:w.learning.pack.classes};
}
// Fixed-budget comparison: two individual proposals and one either combined or alternate individual.
function compareCombination(target,support,motor,combine){
 if(!rigOK(target)||!rigOK(support)||!rigOK(motor))throw Error('Bancada inválida');
 const base=adaptationEvidence(target),q=[adaptParameters(target,support,'all',.65),adaptParameters(target,motor,'all',.65),combine?adaptParameters(adaptParameters(target,support,'support',.65),motor,'motor',.65):adaptParameters(target,motor,'all',.25)];
 const rows=q.map((rig,i)=>{const evidence=adaptationEvidence(rig);return {index:i,combined:combine&&i===2,passed:adaptationPass(evidence,base),value:Math.min(...evidence.map(functionValue)),evidence,rig};});
 const best=rows.filter(x=>x.passed).sort((a,b)=>b.value-a.value||a.index-b.index)[0]||null;return {base,rows,best};
}
// Experimental discovery: parameter search on geometry created by the world.
 // Does not generate/hand-build donor geometry and never edits the live bench.
function discoveryTarget(w){
 if(w.mode!=='learn'||w.reference||w.mission?.status==='pending'||!w.mesh||!w.mechanics)throw Error('Descoberta exige exploração livre com malha e bancada');
 const shadow={...w,mechanics:{...w.mechanics,stats:{...w.mechanics.stats}}};
 return captureMechanics(shadow)?shadow.mechanics.rig:null;
}
function functionalProposals(w,target,budget){
 let rng=(w.seed^Math.imul(w.agent.cycle+1,0x9e3779b1))>>>0||1;
 const rand=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;rng=rng>>>0||1;return rng/4294967296;};
 const proposals=[];
 for(let i=0;i<budget;i++){
  const r=clone(target),mode=i%3,rank=r.nodes.map(p=>({p,rank:p.y+.5*r.edges.filter(e=>e.a===p.id||e.b===p.id).length+(rand()-.5)*2})).sort((a,b)=>b.rank-a.rank||a.p.id-b.p.id);
  // Candidate families: support, transmission, mixed. Coordinates and edges stay fixed.
  const pins=mode===1?Math.floor(rand()*2):Math.max(1,Math.ceil(rank.length*(.15+rand()*.35)));
  for(let j=0;j<rank.length;j++){rank[j].p.pin=j<Math.min(rank.length-1,pins);rank[j].p.mass=.5+rand();}
  for(const e of r.edges){e.stiff=.65+rand()*.3;e.motor=0;}
  if(mode!==0){const eligible=r.edges.filter(e=>!r.nodes.find(p=>p.id===e.a).pin||!r.nodes.find(p=>p.id===e.b).pin);if(eligible.length)eligible[Math.floor(rand()*eligible.length)].motor=.09+rand()*.09;}
  proposals.push({index:i,mode:['support','transmission','mixed'][mode],rig:r,x:neuralFeatures(r)});
 }
 return proposals;
}
function discoverFunctional(w,budget=12){
 if(!Number.isInteger(budget)||budget<4||budget>24)throw Error('Orçamento entre 4 e 24');
 if(w.functionalSearch?.cycle===w.agent.cycle)return {reason:'Avance o mundo antes de repetir a busca',tested:0,accepted:0,rows:[]};
 const target=discoveryTarget(w);if(!target)return {reason:'Sem componente conectado',tested:0,accepted:0,rows:[]};
 if(!w.functional){functionalEnable(w,true);functionalEnable(w,false);}
 return evaluateFunctionalProposals(w,target,functionalProposals(w,target,budget));
}
function evaluateFunctionalProposals(w,target,proposals){
 const baseline=adaptationEvidence(target),rows=[];
 for(const {index:i,mode,rig:r,x} of proposals){
  const evidence=adaptationEvidence(r),support=evidence.every(e=>e.support),transmission=evidence.every(e=>e.transmission);
  const pass=adaptationPass(evidence,baseline)&&(support||transmission),key=functionalKey(r);let saved=false;
  if(pass){const count=w.functional.saved;functionalTest({...w,mechanics:{...w.mechanics,rig:r}});saved=w.functional.saved>count;if(saved){const item=w.functional.library.find(x=>x.key===key);if(item)item.origin={kind:'autonomous-search',seed:w.seed,cycle:w.agent.cycle,candidate:i,robust:{support,transmission}};}}
  if(w.functionalReplay)bounded(w.functionalReplay,{cycle:w.agent.cycle,x,y:+pass},1000);
  rows.push({index:i,mode,key,x,pass,saved,support,transmission,value:Math.min(...evidence.map(functionValue)),evidence});
 }
 const result={tested:rows.length,accepted:rows.filter(x=>x.pass).length,saved:rows.filter(x=>x.saved).length,rows};
 w.functionalSearch={cycle:w.agent.cycle,tested:result.tested,accepted:result.accepted,saved:result.saved,support:rows.filter(x=>x.pass&&x.support).length,transmission:rows.filter(x=>x.pass&&x.transmission).length};return result;
}
// Experimental fixed-budget policy: only selected candidates run the physical assay.
function discoverGuidedFunctional(w,budget=6,pool=24,network=null){
 if(!Number.isInteger(budget)||budget<6||budget>24||budget%3||!Number.isInteger(pool)||pool<budget||pool>24)throw Error('Orçamento da política inválido');
 const net=network??w.functionalGuard?.net;
 if(!neuralValid(net)||(network===null&&net.generation<1))throw Error('Treine a rede funcional protegida antes da seleção');
 if(w.functionalSearch?.cycle===w.agent.cycle)return {reason:'Avance o mundo antes de repetir a busca',tested:0,accepted:0,rows:[]};
 const target=discoveryTarget(w);if(!target)return {reason:'Sem componente conectado',tested:0,accepted:0,rows:[]};
 const all=functionalProposals(w,target,pool);
 const selected=['support','transmission','mixed'].flatMap(mode=>all.filter(p=>p.mode===mode).map(p=>({...p,prediction:neuralForward(net,p.x).p})).sort((a,b)=>b.prediction-a.prediction||a.index-b.index).slice(0,budget/3));
 if(!w.functional){functionalEnable(w,true);functionalEnable(w,false);}
 const r=evaluateFunctionalProposals(w,target,selected);
 const summary={cycle:w.agent.cycle,pool:all.length,tested:r.tested,accepted:r.accepted,saved:r.saved,selected:selected.map(p=>({index:p.index,mode:p.mode,prediction:p.prediction})),generation:net.generation};w.functionalPolicy=restorePolicySummary(summary);return {...r,...summary};
}
function restorePolicySummary(o){
 if(o==null)return null;
 if(!['cycle','pool','tested','accepted','saved','generation'].every(k=>Number.isSafeInteger(o[k])&&o[k]>=0)||o.tested<6||o.tested%3||o.pool<o.tested||o.pool>24||o.accepted>o.tested||o.saved>o.accepted||o.generation>1000||!Array.isArray(o.selected)||o.selected.length!==o.tested||new Set(o.selected.map(x=>x.index)).size!==o.tested||!o.selected.every(x=>x&&Number.isInteger(x.index)&&x.index>=0&&x.index<o.pool&&x.mode===['support','transmission','mixed'][x.index%3]&&numeric(x.prediction,0,1))||['support','transmission','mixed'].some(k=>o.selected.filter(x=>x.mode===k).length!==o.tested/3))throw Error('Histórico da política neural inválido');
 return clone(o);
}
// Only actual discoveries from two distinct worlds. Re-test all donor evidence;
// no trust in a copied provenance label as proof of external origin.
function selectAutonomousPair(teachers,supportOnly=false){
 const candidates=[];
 for(const w of teachers){for(const item of w.functional?.library||[]){const o=item.origin;if(o?.kind!=='autonomous-search'||o.seed!==w.seed||!rigOK(item.rig)||item.key!==functionalKey(item.rig))continue;
  const ev=adaptationEvidence(item.rig);if(!donorEvidenceMatches(ev[0],item.evidence))continue;
  candidates.push({seed:w.seed,key:item.key,cycle:o.cycle,rig:clone(item.rig),support:ev.every(e=>e.support),transmission:ev.every(e=>e.transmission),value:Math.min(...ev.map(functionValue))});
 }}
 candidates.sort((a,b)=>b.value-a.value||a.seed-b.seed||a.key.localeCompare(b.key));
 for(const support of candidates.filter(x=>x.support&&(!supportOnly||!x.transmission))){const motor=candidates.find(x=>x.transmission&&x.seed!==support.seed&&x.key!==support.key);if(motor)return {support,motor};}
 return null;
}
function discoverSupportFragments(w,budget=12){
 if(!Number.isInteger(budget)||budget<4||budget>24||!w.mesh||!geometryOK(w.mesh)||w.mode!=='learn'||w.reference||w.mission?.status==='pending')throw Error('Busca de fragmentos exige malha válida e exploração livre');
 if(w.fragmentSearch?.cycle===w.agent.cycle)return {reason:'Avance o mundo antes de repetir a busca de carga',tested:0,accepted:0,rows:[]};
 const mesh=w.mesh,byId=new Map(mesh.nodes.map(x=>[x.id,x])),neighbors=new Map(mesh.nodes.map(x=>[x.id,[]]));for(const [a,b] of mesh.edges){neighbors.get(a).push(b);neighbors.get(b).push(a);}
 // Determine all connected components and sample connected subgraphs. No new
 // node coordinates are constructed; every vertex and edge belongs to the native mesh.
 const components=[],seen=new Set();for(const n of mesh.nodes){if(seen.has(n.id))continue;const queue=[n.id];seen.add(n.id);for(let i=0;i<queue.length;i++)for(const x of neighbors.get(queue[i]))if(!seen.has(x)){seen.add(x);queue.push(x);}if(queue.length>=4)components.push(queue);}
 if(!components.length)return {reason:'Sem fragmento conectado de quatro nós',tested:0,accepted:0,rows:[]};
 let rng=(w.seed^Math.imul(w.agent.cycle+17,0x7f4a7c15))>>>0||1;const rand=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;rng=rng>>>0||1;return rng/4294967296;};
 const rows=[];if(!w.functional){functionalEnable(w,true);functionalEnable(w,false);}
 for(let i=0;i<budget;i++){
  const component=components[Math.floor(rand()*components.length)],size=4+Math.floor(rand()*Math.min(5,component.length-3)),seedRoot=component.map(id=>({id,score:byId.get(id).y+(rand()-.5)*2})).sort((a,b)=>b.score-a.score||a.id-b.id)[0].id,ids=[seedRoot];
  while(ids.length<size){const frontier=[...new Set(ids.flatMap(id=>neighbors.get(id))).values()].filter(x=>!ids.includes(x));if(!frontier.length)break;
   // Prefer short, near-vertical links to upper anchored vertices, with
   // stochastic exploration; this is a structural heuristic, not a scripted fixture.
   const score=id=>{const n=byId.get(id);return Math.max(...ids.filter(x=>neighbors.get(x).includes(id)).map(x=>{const p=byId.get(x),dx=n.x-p.x,dy=n.y-p.y,dz=n.z-p.z;return .8*Math.max(0,-dy)-.6*Math.hypot(dx,dz);}))+(rand()-.5)*2;};
   const ranked=frontier.map(id=>({id,score:score(id)})).sort((a,b)=>b.score-a.score||a.id-b.id);ids.push(ranked[0].id);
  }
  const nodes=mesh.nodes.filter(p=>ids.includes(p.id)).map(p=>({...p,v:[0,0,0],mass:.65+rand()*.6,pin:false})),edges=mesh.edges.filter(([a,b])=>ids.includes(a)&&ids.includes(b)).map(([a,b])=>{const p=byId.get(a),q=byId.get(b);return {a,b,rest:Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z),stiff:.8+rand()*.15,motor:0};});
  const pinCount=Math.min(nodes.length-2,Math.max(1,Math.floor(nodes.length*(.25+rand()*.25))));
  const ranked=nodes.map(p=>({p,rank:p.y+.25*edges.filter(e=>e.a===p.id||e.b===p.id).length+(rand()-.5)*.6})).sort((a,b)=>b.rank-a.rank||a.p.id-b.p.id);
  for(let j=0;j<pinCount;j++)ranked[j].p.pin=true;
  const rig={nodes,edges,time:0,sourceCycle:w.agent.cycle};
  if(!rigOK(rig)){rows.push({index:i,pass:false,reason:'invalid',nodes:nodes.length,edges:edges.length});continue;}
  const perturb=clone(rig);for(const p of perturb.nodes)if(!p.pin)p.mass=Math.min(3,p.mass*1.1);
  const evidence=[functionalAssay(rig),functionalAssay(perturb)],pass=evidence.every(e=>e.support&&e.payload>=2);let saved=false;
  if(pass){const count=w.functional.saved;functionalTest({...w,mechanics:{rig}});saved=w.functional.saved>count;if(saved){const item=w.functional.library.find(x=>x.key===functionalKey(rig));if(!item)throw Error('Arquivo não encontrado');item.origin={kind:'autonomous-search',method:'native-fragment',seed:w.seed,cycle:w.agent.cycle,candidate:i,robust:{support:true,transmission:false},tests:clone(evidence)};}}
  rows.push({index:i,pass,saved,nodes:nodes.length,edges:edges.length,pins:pinCount,evidence,rig});
 }
 const result={tested:rows.length,accepted:rows.filter(x=>x.pass).length,saved:rows.filter(x=>x.saved).length,invalid:rows.filter(x=>x.reason==='invalid').length,rows};w.fragmentSearch={cycle:w.agent.cycle,tested:result.tested,accepted:result.accepted,saved:result.saved,invalid:result.invalid};return result;
}

// Geometry-aware transfer: retain donor support mass/stiffness and anchor count,
 // choosing anchors on the target graph by height and coverage, not donor ids.
function guidedSupport(target,source,bias){
 const q=adaptParameters(target,source,'support',bias),count=Math.min(q.nodes.length-1,Math.max(1,Math.round(source.nodes.filter(p=>p.pin).length/source.nodes.length*q.nodes.length)));
 const byId=new Map(q.nodes.map(p=>[p.id,p])),ys=q.nodes.map(p=>p.y),lo=Math.min(...ys),span=Math.max(.08,Math.max(...ys)-lo),anchors=[];
 for(const p of q.nodes)p.pin=false;
 for(let i=0;i<count;i++){
  const priority=p=>{const neighbors=q.edges.filter(e=>e.a===p.id||e.b===p.id).map(e=>byId.get(e.a===p.id?e.b:e.a));const uncovered=neighbors.filter(n=>!n.pin&&!anchors.some(a=>q.edges.some(e=>[e.a,e.b].includes(a.id)&&[e.a,e.b].includes(n.id))));return bias*(p.y-lo)/span+(1-bias)*uncovered.length/Math.max(1,q.nodes.length-1);};
  const choice=q.nodes.filter(p=>!p.pin).sort((a,b)=>priority(b)-priority(a)||a.id-b.id)[0];choice.pin=true;anchors.push(choice);
 }
 return q;
}
function compareAutonomousPair(target,pair,combine,guided=false){
 if(!rigOK(target)||!pair||!rigOK(pair.support.rig)||!rigOK(pair.motor.rig)||pair.support.seed===pair.motor.seed)throw Error('São necessários dois doadores distintos');
 const s=pair.support.rig,m=pair.motor.rig,base=adaptationEvidence(target);
 const q=[adaptParameters(target,s,'all',.65),adaptParameters(target,m,'all',.65),adaptParameters(target,s,'all',.25),adaptParameters(target,m,'all',.25)];
 if(guided){const p=guidedSupport(target,s,.65),r=guidedSupport(target,s,.25);q.push(...(combine?[adaptParameters(p,m,'motor',.65),adaptParameters(r,m,'motor',.25)]:[p,r]));}
 else q.push(...(combine?[.65,.25].map(b=>adaptParameters(adaptParameters(target,s,'support',b),m,'motor',b)):[adaptParameters(target,s,'all',.9),adaptParameters(target,m,'all',.9)]));
 const rows=q.map((rig,index)=>{const evidence=adaptationEvidence(rig);return {index,combined:combine&&index>=4,passed:adaptationPass(evidence,base),value:Math.min(...evidence.map(functionValue)),support:evidence.every(e=>e.support),transmission:evidence.every(e=>e.transmission),evidence,rig};});
 return {base,rows,best:rows.filter(x=>x.passed).sort((a,b)=>b.value-a.value||a.index-b.index)[0]||null};
}
function combineAutonomous(w,teachers,guided=true){
 const target=discoveryTarget(w);if(!target)return {reason:'Sem componente conectado'};
 const pair=selectAutonomousPair(teachers.filter(t=>t.seed!==w.seed));if(!pair)return {reason:'Não existem dois doadores autônomos distintos e retestados'};
 const a=compareAutonomousPair(target,pair,false,guided),b=compareAutonomousPair(target,pair,true,guided);
 const selected=b.best?.combined&&(!a.best||b.best.value>a.best.value+.005)&&b.best.support&&b.best.transmission;
 let archived=false;if(selected){if(!w.functional){functionalEnable(w,true);functionalEnable(w,false);}const n=w.functional.saved,k=functionalKey(b.best.rig);functionalTest({...w,mechanics:{...w.mechanics,rig:b.best.rig}});archived=w.functional.saved>n;if(archived){const item=w.functional.library.find(x=>x.key===k);if(item)item.origin={kind:'autonomous-combination',sources:[{seed:pair.support.seed,key:pair.support.key,cycle:pair.support.cycle},{seed:pair.motor.seed,key:pair.motor.key,cycle:pair.motor.cycle}],cycle:w.agent.cycle};}}
 const result={a:a.best?.value??0,b:b.best?.value??0,combinedWinner:!!b.best?.combined,both:!!(b.best?.support&&b.best?.transmission),archived,donors:[pair.support.seed,pair.motor.seed],tests:a.rows.length+b.rows.length};w.functionalCombination={cycle:w.agent.cycle,...result};return result;
}

// Preserve all passive parameters of the support parent. The alternative
 // control uses native motor exploration; the treatment transfers motor roles.
function compareParentPreserved(pair,combine){
 const target=pair.support.rig,source=pair.motor.rig,base=adaptationEvidence(target),q=[adaptParameters(target,target,'all',.65),adaptParameters(target,source,'all',.65),adaptParameters(target,target,'all',.25),adaptParameters(target,source,'all',.25)];
 let rng=(pair.support.seed^Math.imul(pair.motor.seed,0x9e3779b1))>>>0||1;
 const rand=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;rng=rng>>>0||1;return rng/4294967296;};
 const sr=roles(source),tr=roles(target),motors=source.edges.filter(e=>e.motor>0).sort((a,b)=>b.motor-a.motor);
 for(let i=0;i<8;i++){
  const r=clone(target),bias=[.2,.4,.6,.8][i%4];r.time=0;for(const p of r.nodes)p.v=[0,0,0];for(const e of r.edges)e.motor=0;
  if(combine){
   const available=r.edges.slice(),dist=(a,b)=>Math.abs(a[0]-b[0])*bias+Math.abs(a[1]-b[1])*(1-bias);
   for(const e of motors){if(!available.length)break;const rank=x=>Math.min(dist(sr.get(e.a),tr.get(x.a))+dist(sr.get(e.b),tr.get(x.b)),dist(sr.get(e.a),tr.get(x.b))+dist(sr.get(e.b),tr.get(x.a)));
    available.sort((a,b)=>rank(a)-rank(b)||a.a-b.a||a.b-b.b);const index=Math.min(available.length-1,Math.floor(i/4)),dst=available.splice(index,1)[0];dst.motor=e.motor;
   }
  }else{const edge=r.edges[Math.floor(rand()*r.edges.length)];edge.motor=.09+rand()*.09;}
  q.push(r);
 }
 const rows=q.map((rig,index)=>{const evidence=adaptationEvidence(rig);return {index,combined:combine&&index>=4,passed:adaptationPass(evidence,base),value:Math.min(...evidence.map(functionValue)),support:evidence.every(e=>e.support),transmission:evidence.every(e=>e.transmission),evidence,rig};});
 return {base,rows,best:rows.filter(x=>x.passed).sort((a,b)=>b.value-a.value||a.index-b.index)[0]||null};
}

// Independent receiver: preserve native coordinates, edges, and anchor placement.
 // Both donors contribute role-mapped parameters; control uses single donors
 // or a native random actuator on the same passive receiver.
function compareIndependentReceiver(target,pair,combine,seed){
 if(!rigOK(target)||!pair||!rigOK(pair.support.rig)||!rigOK(pair.motor.rig)||pair.support.seed===pair.motor.seed||![pair.support.rig,pair.motor.rig].every(r=>topology(r)!==topology(target)))throw Error('Receptor e dois doadores de topologias independentes necessários');
 const source=pair.motor.rig,support=pair.support.rig,baseline=adaptationEvidence(target),targetRoles=roles(target),sourceRoles=roles(source),motors=source.edges.filter(e=>e.motor>0).sort((a,b)=>b.motor-a.motor),rows=[];
 const passive=(bias)=>{const q=adaptParameters(target,support,'support',bias);for(let i=0;i<q.nodes.length;i++)q.nodes[i].pin=target.nodes[i].pin;for(const e of q.edges)e.motor=0;return q;};
 const transferMotor=(r,bias,alt)=>{const q=clone(r),available=q.edges.slice();for(const e of q.edges)e.motor=0;const dist=(a,b)=>Math.abs(a[0]-b[0])*bias+Math.abs(a[1]-b[1])*(1-bias);for(const e of motors){if(!available.length)break;const rank=x=>Math.min(dist(sourceRoles.get(e.a),targetRoles.get(x.a))+dist(sourceRoles.get(e.b),targetRoles.get(x.b)),dist(sourceRoles.get(e.a),targetRoles.get(x.b))+dist(sourceRoles.get(e.b),targetRoles.get(x.a)));available.sort((a,b)=>rank(a)-rank(b)||a.a-b.a||a.b-b.b);const dst=available.splice(Math.min(available.length-1,alt),1)[0];dst.motor=e.motor;}return q;};
 let rng=(seed^Math.imul(pair.motor.seed,0x9e3779b1))>>>0||1;const rand=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;rng=rng>>>0||1;return rng/4294967296;};
 const q=[passive(.35),passive(.65),transferMotor(target,.35,0),transferMotor(target,.65,1)];
 for(let i=0;i<8;i++){const bias=[.2,.4,.6,.8][i%4],alt=Math.floor(i/4);let r;
  if(combine)r=transferMotor(passive(bias),bias,alt);else{r=clone(target);for(const e of r.edges)e.motor=0;const edge=r.edges[Math.floor(rand()*r.edges.length)];edge.motor=.09+rand()*.09;}
  q.push(r);
 }
 for(let index=0;index<q.length;index++){const rig=q[index],evidence=adaptationEvidence(rig);rows.push({index,combined:combine&&index>=4,passed:adaptationPass(evidence,baseline),value:Math.min(...evidence.map(functionValue)),support:evidence.every(e=>e.support&&e.payload>=2),transmission:evidence.every(e=>e.transmission),evidence,rig});}
 return {baseline,rows,best:rows.filter(x=>x.passed).sort((a,b)=>b.value-a.value||a.index-b.index)[0]||null};
}
// Autonomous parent recombination: preserve the support parent's geometry.
 // Unlike topology transfer, this tests assembling a new functional child from
 // two independent archives on one parent's existing component.
function composeAutonomousParents(w,teachers,method='mapped'){
 if(!['mapped','preserved'].includes(method))throw Error('Método parental inválido');
 if(w.mode!=='learn'||w.reference||w.mission?.status==='pending')throw Error('Composição exige exploração livre');
 const pair=selectAutonomousPair(teachers.filter(t=>t.seed!==w.seed),method==='preserved');if(!pair)return {reason:'Doadores robustos distintos indisponíveis'};
 const target=pair.support.rig,a=method==='preserved'?compareParentPreserved(pair,false):compareAutonomousPair(target,pair,false),b=method==='preserved'?compareParentPreserved(pair,true):compareAutonomousPair(target,pair,true);
 const candidate=b.best,margin=(candidate?.value??0)-(a.best?.value??0),sources=[pair.support,pair.motor].map(p=>({seed:p.seed,cycle:p.cycle,key:p.key}));
 let archived=false,extra=null,qualified=false;
 if(candidate?.combined&&candidate.support&&candidate.transmission&&margin>.005){
  // Independent post-selection stress gate, not used in A/B scoring.
  extra=[.9,1.2].map(factor=>{const q=clone(candidate.rig);for(const p of q.nodes)if(!p.pin)p.mass=Math.max(.5,Math.min(3,p.mass*factor));return {factor,evidence:functionalAssay(q)};});
  qualified=extra.every(x=>x.evidence.support&&x.evidence.transmission);
  if(qualified){
   if(!w.functional){functionalEnable(w,true);functionalEnable(w,false);}
   const count=w.functional.saved,key=functionalKey(candidate.rig);functionalTest({...w,mechanics:{rig:candidate.rig}});archived=w.functional.saved>count;
   if(archived){const child=w.functional.library.find(x=>x.key===key);if(!child)throw Error('Resultado parental não localizado');child.origin={kind:'autonomous-parent-composition',geometrySource:pair.support.seed,sources:clone(sources),cycle:w.agent.cycle};}
  }
 }
 const result={cycle:w.agent.cycle,method,donors:sources,a:a.best?.value??0,b:b.best?.value??0,aPass:!!a.best,bPass:!!b.best,combinedWinner:!!candidate?.combined,both:!!(candidate?.support&&candidate?.transmission),qualified,archived,extra,tested:[a.rows.length,b.rows.length],baseline:a.base,selectedEvidence:candidate?.evidence||null,sharedIdentical:JSON.stringify(a.rows.slice(0,4))===JSON.stringify(b.rows.slice(0,4)),combinedCandidates:b.rows.slice(4).map(x=>({passed:x.passed,support:x.support,transmission:x.transmission,value:x.value,evidence:x.evidence}))};
 w.functionalParent=clone(result);return result;
}
function restoreParentSummary(o){
 if(o==null)return null;const pair=x=>Array.isArray(x)&&x.length===2&&x.every(functionalEvidenceOK);
 if(!['mapped','preserved'].includes(o.method)||!Number.isSafeInteger(o.cycle)||o.cycle<0||!Array.isArray(o.donors)||o.donors.length!==2||!o.donors.every(p=>p&&Number.isSafeInteger(p.seed)&&Number.isSafeInteger(p.cycle)&&p.cycle>=0&&textOK(p.key,10000))||o.donors[0].seed===o.donors[1].seed||!numeric(o.a,0,3)||!numeric(o.b,0,3)||!['aPass','bPass','combinedWinner','both','qualified','archived','sharedIdentical'].every(k=>typeof o[k]==='boolean')||!o.sharedIdentical||!pair(o.baseline)||!(o.selectedEvidence===null||pair(o.selectedEvidence))||!Array.isArray(o.tested)||o.tested.length!==2||o.tested.some(x=>x!==(o.method==='preserved'?12:6))||!Array.isArray(o.combinedCandidates)||o.combinedCandidates.length!==(o.method==='preserved'?8:2)||!o.combinedCandidates.every(x=>x&&['passed','support','transmission'].every(k=>typeof x[k]==='boolean')&&numeric(x.value,0,3)&&pair(x.evidence))||!(o.extra===null||Array.isArray(o.extra)&&o.extra.length===2&&o.extra.every((x,i)=>x.factor===[.9,1.2][i]&&functionalEvidenceOK(x.evidence)))||o.qualified&&(!o.combinedWinner||!o.both||!o.bPass||o.b<=o.a+.005||!o.extra?.every(x=>x.evidence.support&&x.evidence.transmission)||!o.selectedEvidence?.every(x=>x.support&&x.transmission))||o.archived&&!o.qualified)throw Error('Composição parental inválida');
 return clone(o);
}
function autoDiscoveryEnable(w,on){
 if(typeof on!=='boolean')throw Error('Estado de busca inválido');
 if(on){if(!w.mesh?.enabled)meshEnable(w,true);if(!w.mechanics?.enabled)mechanicsEnable(w,true);}
 if(!w.functionalAutomation)w.functionalAutomation={enabled:on,runs:0,tested:0,accepted:0};
 else w.functionalAutomation.enabled=on;
}
function restoreAutomation(o){
 if(o==null)return null;if(typeof o.enabled!=='boolean'||!['runs','tested','accepted'].every(k=>Number.isSafeInteger(o[k])&&o[k]>=0)||o.tested>o.runs*12||o.accepted>o.tested)throw Error('Busca automática inválida');return clone(o);
}
function autoDiscoveryTick(w){
 const a=w.functionalAutomation;if(!a?.enabled||w.mode!=='learn'||!w.mesh?.enabled||!w.mechanics?.enabled||w.reference||w.mission?.status==='pending'||w.agent.cycle%150!==0||w.functionalSearch?.cycle===w.agent.cycle)return null;
 const r=discoverFunctional(w,12);a.runs++;a.tested+=r.tested;a.accepted+=r.accepted;return {cycle:w.agent.cycle,tested:r.tested,accepted:r.accepted,saved:r.saved||0,reason:r.reason||null};
}

function rigConnected(r){const ids=new Set([r.nodes[0].id]),q=[r.nodes[0].id];for(let i=0;i<q.length;i++)for(const e of r.edges){const x=e.a===q[i]?e.b:e.b===q[i]?e.a:null;if(x!==null&&!ids.has(x)){ids.add(x);q.push(x);}}return ids.size===r.nodes.length;}
function evolutionEvidence(r){return [1,1.1,.9,1.2].map(factor=>{const q=clone(r);for(const p of q.nodes)if(!p.pin)p.mass=Math.max(.5,Math.min(3,p.mass*factor));return functionalAssay(q);});}
function evaluateEvolution(r){const e=evolutionEvidence(r);return {pass:e.every(t=>t.transmission&&t.support&&t.payload>=2),score:Math.min(...e.map(functionValue)),evidence:e};}
function evolveChildTrials(r,seed,topologyMutation,budget=12,exclude=[]){
 if(!rigOK(r)||!Number.isInteger(budget)||budget<4||budget>24)throw Error('Bancada inválida');
 const baseline=evaluateEvolution(r);let x=seed>>>0||1;const rand=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;x=x>>>0||1;return x/4294967296;};const rows=[];
 for(let i=0;i<budget;i++){const q=clone(r),v=rand(),z=rand(),u=rand();let operation;
  if(topologyMutation){const additions=[];for(const a of q.nodes)for(const b of q.nodes)if(a.id<b.id&&!q.edges.some(e=>e.a===a.id&&e.b===b.id))additions.push([a,b]);const removals=q.edges.map((e,i)=>({e,i})).filter(x=>x.e.motor===0&&rigConnected({...q,edges:q.edges.filter((_,i)=>i!==x.i)}));
   if(additions.length&&q.edges.length<24&&(v<.55||!removals.length)){const [a,b]=additions[Math.floor(z*additions.length)];q.edges.push({a:a.id,b:b.id,rest:Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),stiff:.3+u*.6,motor:0});operation='add';}
   else if(removals.length){q.edges.splice(removals[Math.floor(z*removals.length)].i,1);operation='remove';}
   else {rows.push({index:i,pass:false,reason:'no-edge-mutation'});continue;}
  }else{const e=q.edges[Math.floor(z*q.edges.length)];e.stiff=.1+u*.85;operation='stiffness';}
  if(!rigOK(q)||!rigConnected(q)){rows.push({index:i,pass:false,reason:'invalid',operation});continue;}
  const t=evaluateEvolution(q);rows.push({index:i,operation,topology:topology(q),novel:topology(q)!==topology(r),...t,rig:q});
 }
 return {baseline,rows,best:rows.filter(x=>x.pass&&(!topologyMutation||x.novel&&!exclude.includes(x.topology))).sort((a,b)=>b.score-a.score||a.index-b.index)[0]||null};
}

// Recover the conservative degree fingerprint from an archived parent key.
function topologyFromKey(key){
 try{const [nodes,edges]=JSON.parse(key);if(!Array.isArray(nodes)||!Array.isArray(edges)||nodes.length<2||nodes.length>12||edges.length<1||edges.length>24)return null;const ids=nodes.map(n=>n[0]);if(new Set(ids).size!==ids.length||!edges.every(e=>ids.includes(e[0])&&ids.includes(e[1])))return null;return nodes.length+':'+edges.length+':'+ids.map(id=>edges.filter(e=>e[0]===id||e[1]===id).length).sort((a,b)=>a-b).join(',');}catch{return null;}
}
function evolveAutonomousChild(w,index){
 const item=w.functional?.library[index],o=item?.origin;
 if(w.mode!=='learn'||w.reference||w.mission?.status==='pending'||!item||!['autonomous-parent-composition','autonomous-evolution'].includes(o?.kind)||!Array.isArray(o.sources)||o.sources.length!==2)throw Error('Selecione um filho parental na exploração livre');
 const parents=o.sources.map(p=>topologyFromKey(p.key));if(parents.some(x=>!x))throw Error('Genealogia inválida');
 const a=evolveChildTrials(item.rig,w.seed,false),b=evolveChildTrials(item.rig,w.seed,true,12,parents),best=b.best;
 const qualified=!!best&&b.baseline.pass&&best.score>=b.baseline.score-.05;let archived=false,key=null;
 if(qualified){key=functionalKey(best.rig);const n=w.functional.saved;functionalTest({...w,mechanics:{rig:best.rig}});archived=w.functional.saved>n;if(archived){const child=w.functional.library.find(x=>x.key===key);if(!child)throw Error('Evolução não localizada');child.origin={kind:'autonomous-evolution',geometrySource:o.geometrySource,sources:clone(o.sources),parentKey:item.key,generation:(o.generation||0)+1,cycle:w.agent.cycle,operation:best.operation,tests:clone(best.evidence),score:best.score};}}
 const report={cycle:w.agent.cycle,parentKey:item.key,parents,sourceTopology:topology(item.rig),generation:(o.generation||0)+1,a:a.best?.score??0,b:best?.score??0,baseline:b.baseline.score,aPassed:a.rows.filter(x=>x.pass).length,bPassed:b.rows.filter(x=>x.pass&&x.novel&&!parents.includes(x.topology)).length,tested:[a.rows.length,b.rows.length],qualified,archived,key,topology:best?.topology||null,operation:best?.operation||null,evidence:best?.evidence||null};
 w.functionalEvolution=clone(report);return report;
}
function evolutionOriginOK(item){
 const o=item.origin;if(!o)return true;
 if(o.kind==='autonomous-search'&&o.method==='native-fragment')return Array.isArray(o.tests)&&o.tests.length===2&&o.tests.every(x=>functionalEvidenceOK(x)&&x.support&&x.payload>=2)&&item.evidence.support&&item.evidence.payload>=2;
 if(o.kind!=='autonomous-evolution')return true;
 if(!Number.isSafeInteger(o.generation)||o.generation<1||!Number.isSafeInteger(o.cycle)||o.cycle<0||!['add','remove'].includes(o.operation)||!textOK(o.parentKey,10000)||!Array.isArray(o.sources)||o.sources.length!==2||!o.sources.every(p=>p&&Number.isSafeInteger(p.seed)&&Number.isSafeInteger(p.cycle)&&p.cycle>=0&&textOK(p.key,10000))||o.sources[0].seed===o.sources[1].seed||o.geometrySource!==o.sources[0].seed||!Array.isArray(o.tests)||o.tests.length!==4||!o.tests.every(x=>functionalEvidenceOK(x)&&x.support&&x.transmission&&x.payload>=2)||!numeric(o.score,0,3)||Math.abs(o.score-Math.min(...o.tests.map(functionValue)))>1e-8||!item.evidence.support||!item.evidence.transmission)return false;
 const parent=topologyFromKey(o.parentKey),sources=o.sources.map(p=>topologyFromKey(p.key));return !!parent&&sources.every(Boolean)&&topology(item.rig)!==parent&&!sources.includes(topology(item.rig));
}
function restoreEvolutionSummary(o){
 if(o==null)return null;
 if(!Number.isSafeInteger(o.cycle)||o.cycle<0||!textOK(o.parentKey,10000)||!Array.isArray(o.parents)||o.parents.length!==2||!o.parents.every(x=>textOK(x,100))||!textOK(o.sourceTopology,100)||!Number.isSafeInteger(o.generation)||o.generation<1||!['a','b','baseline'].every(k=>numeric(o[k],0,3))||!['aPassed','bPassed'].every(k=>Number.isInteger(o[k])&&o[k]>=0&&o[k]<=12)||!Array.isArray(o.tested)||o.tested.length!==2||o.tested.some(x=>x!==12)||typeof o.qualified!=='boolean'||typeof o.archived!=='boolean'||!(o.evidence===null||Array.isArray(o.evidence)&&o.evidence.length===4&&o.evidence.every(functionalEvidenceOK))||!(o.topology===null||textOK(o.topology,100))||![null,'add','remove'].includes(o.operation)||o.qualified&&(!o.evidence?.every(e=>e.support&&e.transmission&&e.payload>=2)||!o.topology||o.topology===o.sourceTopology||o.parents.includes(o.topology)||o.b<o.baseline-.05||!textOK(o.key,10000))||o.archived&&!o.qualified)throw Error('Evolução funcional inválida');return clone(o);
}
function restoreFragmentSummary(o){
 if(o==null)return null;if(!['cycle','tested','accepted','saved','invalid'].every(k=>Number.isSafeInteger(o[k])&&o[k]>=0)||o.tested>24||o.accepted+o.invalid>o.tested||o.saved>o.accepted)throw Error('Busca de fragmentos inválida');return clone(o);
}
function autoFragmentEnable(w,on){
 if(typeof on!=='boolean')throw Error('Estado de busca inválido');if(on){if(!w.mesh?.enabled)meshEnable(w,true);if(!w.mechanics?.enabled)mechanicsEnable(w,true);}
 if(!w.fragmentAutomation)w.fragmentAutomation={enabled:on,runs:0,tested:0,accepted:0};else w.fragmentAutomation.enabled=on;
}
function autoFragmentTick(w){
 const a=w.fragmentAutomation;if(!a?.enabled||w.mode!=='learn'||!w.mesh?.enabled||!w.mechanics?.enabled||w.reference||w.mission?.status==='pending'||w.agent.cycle%150!==0||w.fragmentSearch?.cycle===w.agent.cycle)return null;
 const r=discoverSupportFragments(w,12);a.runs++;a.tested+=r.tested;a.accepted+=r.accepted;return {cycle:w.agent.cycle,tested:r.tested,accepted:r.accepted,saved:r.saved||0,reason:r.reason||null};
}

// Optional summaries; older backups omit these fields and remain compatible.
function restoreSearchSummary(o){
 if(o==null)return null;
 if(!['cycle','tested','accepted','saved','support','transmission'].every(k=>Number.isSafeInteger(o[k])&&o[k]>=0)||o.tested>24||o.accepted>o.tested||o.saved>o.accepted||o.support>o.accepted||o.transmission>o.accepted)throw Error('Histórico de descoberta inválido');return clone(o);
}
function restoreCombinationSummary(o){
 if(o==null)return null;
 if(!Number.isSafeInteger(o.cycle)||o.cycle<0||!numeric(o.a,0,3)||!numeric(o.b,0,3)||!['combinedWinner','both','archived'].every(k=>typeof o[k]==='boolean')||o.archived&&(!o.combinedWinner||!o.both||o.b<=o.a+.005)||o.tests!==12||!Array.isArray(o.donors)||o.donors.length!==2||o.donors[0]===o.donors[1]||!o.donors.every(Number.isSafeInteger))throw Error('Histórico de combinação inválido');return clone(o);
}
// Import a bounded, declarative stroke-5 trace. No checkpoint execution or network request.
function creativeObservation(w,packet=null){
 if(packet===null)return {status:'offline',source:'CAIN-native',reference:null};
 if(packet.schema!=='cain-stroke5-1'||packet.model!=='Sketch-RNN'||typeof packet.checkpoint!=='string'||!packet.checkpoint.length||packet.checkpoint.length>200||!Array.isArray(packet.strokes)||packet.strokes.length<2||packet.strokes.length>4096)throw Error('Trajetória externa inválida');
 let x=0,y=0,pen=true;const lines=[];for(const s of packet.strokes){if(!Array.isArray(s)||s.length!==5||!s.slice(0,2).every(v=>numeric(v,-10000,10000))||!s.slice(2).every(v=>v===0||v===1)||s.slice(2).reduce((a,b)=>a+b,0)!==1)throw Error('Stroke-5 inválido');if(s[4])break;const nx=x+s[0],ny=y+s[1];if(pen)lines.push([x,y,nx,ny]);x=nx;y=ny;pen=s[2]===1;}
 if(!lines.length)throw Error('Trajetória sem linhas');
 const xs=lines.flatMap(v=>[v[0],v[2]]),ys=lines.flatMap(v=>[v[1],v[3]]),loX=Math.min(...xs),loY=Math.min(...ys),scale=Math.max(1,Math.max(...xs)-loX,Math.max(...ys)-loY);
 const points=lines.map(v=>v.map((x,i)=>(x-(i%2?loY:loX))/scale));const obs={status:'imported-unverified',source:packet.model,checkpoint:packet.checkpoint,segments:points};w.creative=obs;return clone(obs);
}
// Convert an observed vector drawing into the existing 8×8 visual target.
 // This is explicit imitation of a teacher output, not weight transfer.
function creativeReference(w){
 if(!w.creative?.segments?.length)throw Error('Importe uma trajetória antes');
 const obs=restoreCreative(w.creative),mass=Array(64).fill(0),hues=Array(64).fill(-1);
 for(const [x,y,X,Y] of obs.segments){const n=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)*32));for(let i=0;i<=n;i++){const f=i/n,col=Math.min(7,Math.floor((x+(X-x)*f)*8)),row=Math.min(7,Math.floor((y+(Y-y)*f)*8));mass[row*8+col]=1;}}
 const ref={mass,hues};if(!A.validVisual(ref))throw Error('Nenhuma célula visual válida');
 if(w.mission?.status==='pending')throw Error('Encerre a missão antes de adotar a referência');setReference(w,ref);w.referenceProvenance=null;return clone(ref);
}
// Neural classifier of functional candidate outcomes. Fixed topology 8→8→1.
function restoreReplay(a){if(a===undefined)return [];if(!Array.isArray(a)||a.length>1000||!a.every(e=>e&&Number.isSafeInteger(e.cycle)&&e.cycle>=0&&Array.isArray(e.x)&&e.x.length===8&&e.x.every(v=>numeric(v,0,1))&&(e.y===0||e.y===1)))throw Error('Replay inválido');return clone(a);}
function restoreCreative(o){if(o==null)return null;if(o.status!=='imported-unverified'||o.source!=='Sketch-RNN'||!textOK(o.checkpoint,200)||!Array.isArray(o.segments)||o.segments.length>4096||!o.segments.every(v=>Array.isArray(v)&&v.length===4&&v.every(x=>numeric(x,0,1))))throw Error('Observação inválida');return clone(o);}
function neuralFeatures(r){return [r.nodes.length/12,r.edges.length/24,r.nodes.filter(p=>p.pin).length/r.nodes.length,r.edges.filter(e=>e.motor>0).length/r.edges.length,r.nodes.reduce((s,p)=>s+p.mass,0)/r.nodes.length/3,r.edges.reduce((s,e)=>s+e.stiff,0)/r.edges.length,r.edges.reduce((s,e)=>s+e.motor,0)/r.edges.length/.18,(Math.max(...r.nodes.map(p=>p.y))-Math.min(...r.nodes.map(p=>p.y)))/7.6];}
function neuralNew(seed=17){let x=seed>>>0||1;const rand=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)/4294967296-.5)*.2;};return {generation:0,weights:Array.from({length:8},()=>Array.from({length:8},rand)),bias:Array(8).fill(0),out:Array.from({length:8},rand),b:0,curve:[]};}
function neuralValid(n){return n&&Number.isSafeInteger(n.generation)&&n.generation>=0&&n.generation<=1000&&Array.isArray(n.weights)&&n.weights.length===8&&n.weights.every(v=>Array.isArray(v)&&v.length===8&&v.every(x=>numeric(x,-100,100)))&&[n.bias,n.out].every(v=>Array.isArray(v)&&v.length===8&&v.every(x=>numeric(x,-100,100)))&&numeric(n.b,-100,100)&&Array.isArray(n.curve)&&n.curve.length<=100&&n.curve.every(v=>Number.isSafeInteger(v.generation)&&numeric(v.train,0,100)&&numeric(v.test,0,100));}
function neuralForward(n,x){const h=n.weights.map((row,i)=>Math.tanh(n.bias[i]+row.reduce((s,v,j)=>s+v*x[j],0)));return {h,p:1/(1+Math.exp(-Math.max(-30,Math.min(30,n.b+n.out.reduce((s,v,i)=>s+v*h[i],0)))))};}
function trainFunctionalReplay(w){const rows=w.functionalReplay||[],cycles=[...new Set(rows.map(e=>e.cycle))];if(cycles.length<5||rows.length<20)throw Error('São necessários 20 candidatos em pelo menos 5 ciclos de adaptação');const cut=cycles[Math.floor(cycles.length*.8)],train=rows.filter(e=>e.cycle<cut),test=rows.filter(e=>e.cycle>=cut);return neuralTrain(w,train,test);}
function neuralTrain(w,train,test){
 const valid=a=>Array.isArray(a)&&a.length>=2&&a.length<=5000&&a.every(e=>Array.isArray(e.x)&&e.x.length===8&&e.x.every(v=>numeric(v,0,1))&&(e.y===0||e.y===1));
 if(!valid(train)||!valid(test))throw Error('Amostras inválidas');const n=clone(w.functionalNet||neuralNew(w.seed));if(!neuralValid(n))throw Error('Pesos inválidos');
 const loss=a=>a.reduce((s,e)=>{const p=neuralForward(n,e.x).p;return s-e.y*Math.log(p)-(1-e.y)*Math.log(1-p);},0)/a.length;
 for(let epoch=0;epoch<12;epoch++)for(const e of train){const {h,p}=neuralForward(n,e.x),g=p-e.y,old=n.out.slice();for(let i=0;i<8;i++){const d=g*old[i]*(1-h[i]*h[i]);n.out[i]-=.025*g*h[i];n.bias[i]-=.025*d;for(let j=0;j<8;j++)n.weights[i][j]-=.025*d*e.x[j];}n.b-=.025*g;}
 n.generation++;bounded(n.curve,{generation:n.generation,train:loss(train),test:loss(test)},100);if(!neuralValid(n))throw Error('Treino inválido');w.functionalNet=n;return clone(n.curve[n.curve.length-1]);
}

// Cumulative guarded network: fixed validation cycles are never used for
 // gradient updates. Rejected candidates cannot alter the accepted weights.
function functionalBCELoss(net,rows){if(!neuralValid(net)||!Array.isArray(rows)||!rows.length)throw Error('Amostras ou pesos inválidos');return rows.reduce((sum,e)=>{const p=neuralForward(net,e.x).p;return sum-e.y*Math.log(p)-(1-e.y)*Math.log(1-p);},0)/rows.length;}
function guardedFunctionalTrain(w){
 const rows=restoreReplay(w.functionalReplay||[]),cycles=[...new Set(rows.map(e=>e.cycle))].sort((a,b)=>a-b);
 let g=w.functionalGuard?restoreFunctionalGuard(w.functionalGuard):null;
 if(!g){
  if(cycles.length<5||rows.length<20)throw Error('São necessários 20 candidatos em cinco ciclos para validação fixa');
  const reserved=cycles.slice(Math.floor(cycles.length*.8)),validation=rows.filter(e=>reserved.includes(e.cycle));
  if(validation.length<2||!validation.some(e=>e.y===0)||!validation.some(e=>e.y===1))throw Error('Validação fixa precisa aprovações e reprovações; avance a busca');
  const net=neuralNew(w.seed);
  g={net,reserved,validation,attempts:0,accepted:0,rejected:0,bestLoss:functionalBCELoss(net,validation),history:[]};
 }
 const train=rows.filter(e=>!g.reserved.includes(e.cycle));if(train.length<2)throw Error('Sem treino fora da validação');
 const shadow={seed:w.seed,functionalNet:clone(g.net)},before=g.bestLoss;neuralTrain(shadow,train,g.validation);const candidate=functionalBCELoss(shadow.functionalNet,g.validation),accept=candidate<before-1e-6;
 g.attempts++;if(accept){g.net=shadow.functionalNet;g.bestLoss=candidate;g.accepted++;}else g.rejected++;
 const report={attempt:g.attempts,generation:g.net.generation,before,candidate,accepted:accept,loss:g.bestLoss,train:train.length,validation:g.validation.length};bounded(g.history,report,100);w.functionalGuard=restoreFunctionalGuard(g);return clone(report);
}
function restoreFunctionalGuard(g){
 if(g==null)return null;
 if(!neuralValid(g.net)||!Array.isArray(g.reserved)||g.reserved.length<1||g.reserved.length>200||new Set(g.reserved).size!==g.reserved.length||!g.reserved.every(v=>Number.isSafeInteger(v)&&v>=0)||!Array.isArray(g.validation)||g.validation.length<2||g.validation.length>1000||!['attempts','accepted','rejected'].every(k=>Number.isSafeInteger(g[k])&&g[k]>=0)||g.attempts!==g.accepted+g.rejected||g.net.generation!==g.accepted||!numeric(g.bestLoss,0,100)||!Array.isArray(g.history)||g.history.length>100||!g.history.every(x=>x&&['attempt','generation','train','validation'].every(k=>Number.isSafeInteger(x[k])&&x[k]>=0)&&['before','candidate','loss'].every(k=>numeric(x[k],0,100))&&typeof x.accepted==='boolean'&&x.loss<=x.before&&x.accepted===(x.candidate<x.before-1e-6)&&x.loss===(x.accepted?x.candidate:x.before)))throw Error('Rede cumulativa protegida inválida');
 const validation=restoreReplay(g.validation);if(!validation.every(e=>g.reserved.includes(e.cycle))||!validation.some(e=>e.y===0)||!validation.some(e=>e.y===1)||Math.abs(g.bestLoss-functionalBCELoss(g.net,validation))>1e-8)throw Error('Validação fixa inválida');return clone(g);
}
function world(i,seed){return {name:'CAIN '+String.fromCharCode(65+i),seed,agent:A.state(seed),learning:freshLearning(),mode:'learn',mission:null,reference:null,referenceReview:null,curriculum:null,archive:{},transferLog:[],material:null,materialStats:{trials:0,accepted:0,changed:0},evaluations:[],gravityActions:0,steps:0,mesh:null,mechanics:null,functional:null,adaptation:null,creative:null,functionalNet:null,functionalReplay:[]};}
function create(seed=17,count=4){if(!COUNTS.includes(count))throw Error('Quantidade inválida');return {schema:2,count,worlds:Array.from({length:count},(_,i)=>world(i,(seed+i*2654435761)>>>0||1))};}
function resize(lab,count){if(!COUNTS.includes(count))throw Error('Quantidade inválida');while(lab.worlds.length<count)lab.worlds.push(world(lab.worlds.length,(lab.worlds[0].seed+lab.worlds.length*2654435761)>>>0||1));lab.count=count;return lab;}
function targetAt(kind,x,y,z=0,mask=null){if(kind==='triangle')return y>=-1&&y<=1&&Math.abs(x)<=(1-y)/2;if(kind==='square')return Math.abs(x)<=1&&Math.abs(y)<=1;if(kind==='circle')return x*x+y*y<=1;if(kind==='star')return Math.hypot(x,y)<=.7+.3*Math.cos(5*(Math.atan2(y,x)-Math.PI/2));if(kind==='sphere3d')return x*x+y*y+z*z<=1;if(kind==='cube3d')return Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<=1;if(kind==='silhouette'&&mask&&Math.abs(x)<1&&Math.abs(y)<1)return mask[Math.min(7,Math.floor((1-y)*4))*8+Math.min(7,Math.floor((x+1)*4))]>=.35;return false;}
function makeMission(w,kind,repeat=1){
 if(!MISSIONS.includes(kind)||![1,3,5,10].includes(repeat))throw Error('Missão inválida');
 if(kind==='silhouette'&&(!w.reference||Math.max(...w.reference.mass)<.35))throw Error('Importe uma referência visual válida primeiro.');
 const scale=Math.min(kind.endsWith('3d')?2:3,w.agent.world.x*.7,w.agent.world.y*.7,w.agent.world.z*.7);
 w.mission={kind,repeat,scale,...(kind==='silhouette'?{mask:w.reference.mass.slice()}:{}),start:w.agent.cycle,status:'pending',coverage:0,precision:0,best:0,hold:0,armed:true,lastEvaluated:-1,solutions:[],feedbacks:0};w.agent.episodes=[];w.archive={};return w.mission;
}
function footprint(o,x,y){
 const dx=(x-o.x)/o.r,dy=(y-o.y)/o.r,q=dx*dx+dy*dy;
 if(o.kind==='cube')return Math.abs(dx)<=.707&&Math.abs(dy)<=.707;
 if(o.kind==='pyramid')return dy>=-.65&&dy<=1&&Math.abs(dx)<=(1-dy)*.52;
 if(o.kind==='ring')return q<=1&&q>=.42;
 return q<=1;
}
// Raster/voxel evaluator. Fixed absolute target; no points for shrinking the room.
function measure(s,m,fast=false){
 const is3=volume(m),n=is3?12:(fast?20:N),nz=is3?n:1,span=m.scale*1.4,unit=2*span/n,occ=new Uint8Array(n*n*nz),target=new Uint8Array(occ.length);
 let hit=0,fill=0,required=0,outside=0;
 const pos=i=>-span+(i+.5)*unit;
 for(let z=0;z<nz;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(z*n+y)*n+x;if(targetAt(m.kind,pos(x)/m.scale,pos(y)/m.scale,is3?pos(z)/m.scale:0,m.mask)){target[i]=1;required++;}}
 const bodies=s.objects.filter(o=>is3||Math.abs(o.z)<=o.r+.35);
 for(const o of bodies){
  const lo=v=>Math.max(0,Math.floor((v-o.r+span)/unit)),hi=v=>Math.min(n-1,Math.floor((v+o.r+span)/unit));
  // Approximate actual primitive volume, not the collision envelope.
  for(let z=is3?lo(o.z):0;z<=(is3?hi(o.z):0);z++)for(let y=lo(o.y);y<=hi(o.y);y++)for(let x=lo(o.x);x<=hi(o.x);x++){
   const px=pos(x),py=pos(y),pz=is3?pos(z):0;
   const dz=(pz-o.z)/o.r,dx=(px-o.x)/o.r,dy=(py-o.y)/o.r;
   let inside=footprint(o,px,py);
   if(is3){if(o.kind==='cube')inside=Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))<=1/Math.sqrt(3);else if(o.kind==='ring')inside=(Math.hypot(dx,dy)-.65)**2+dz*dz<=.12;else if(o.kind==='pyramid')inside=inside&&Math.abs(dz)<=(1-dy)*.52&&dx*dx+dy*dy+dz*dz<=1;else inside=dx*dx+dy*dy+dz*dz<=1;}
   if(inside)occ[(z*n+y)*n+x]=1;
  }
  // Penalize protrusions; conservative estimate for out-of-window extent.
  const excess=Math.max(0,Math.abs(o.x)+o.r-span,Math.abs(o.y)+o.r-span,is3?Math.abs(o.z)+o.r-span:0);
  if(excess)outside+=Math.min(1,excess/(2*o.r))*(is3?4*Math.PI*o.r**3/(3*unit**3):Math.PI*o.r**2/unit**2);
 }
 for(let i=0;i<occ.length;i++)if(occ[i]){fill++;if(target[i])hit++;}
 const coverage=hit/Math.max(1,required),precision=hit/Math.max(1,fill+outside),score=coverage+precision?2*coverage*precision/(coverage+precision):0;
 const hist=kinds.map(k=>bodies.filter(o=>o.kind===k&&Math.abs(o.x)<=span&&Math.abs(o.y)<=span&&(!is3||Math.abs(o.z)<=span)).length),total=hist.reduce((a,b)=>a+b,0)||1;
 const local=bodies.filter(o=>Math.abs(o.x)<=span&&Math.abs(o.y)<=span&&(!is3||Math.abs(o.z)<=span));
 const signature=[...hist.map(x=>x/total),local.length/96,local.length?local.reduce((a,o)=>a+o.r,0)/local.length/1.2:0];
 return {coverage,precision,score,signature,occ:Array.from(occ),target:Array.from(target),n,nz,span};
}
function distanceSignature(a,b){return a.reduce((sum,v,i)=>sum+Math.abs(v-(b[i]||0)),0);}
function missionPolicy(w){
 const m=w.mission;
 const score=s=>{
  const q=measure(s,m);
  if(!m.armed)return 1-q.score;
  const novelty=m.solutions.length?Math.min(...m.solutions.map(p=>distanceSignature(q.signature,p.signature))):1;
  return q.coverage*.65+q.score*.35-.85*Math.max(0,.8-q.precision)+(m.solutions.length?Math.min(.5,novelty)*.22:0);
 };
 let cacheState=null,cache=null;
 function propose(s,rnd,fallback){
  if(cacheState!==s){cacheState=s;cache=measure(s,m,true);}
  const q=cache,missing=[];for(let i=0;i<q.target.length;i++)if(q.target[i]&&!q.occ[i])missing.push(i);
  if(!m.armed)return fallback();
  const outside=s.objects.filter(o=>Math.abs(o.x)>m.scale*1.05||Math.abs(o.y)>m.scale*1.05||(volume(m)&&Math.abs(o.z)>m.scale*1.05)||(!volume(m)&&Math.abs(o.z)>o.r+.35));
  if(outside.length&&rnd()<.3)return {op:'erase',id:outside[Math.floor(rnd()*outside.length)].id};
  if(rnd()<.16||!missing.length)return fallback();
  const cell=missing[Math.floor(rnd()*missing.length)],x=cell%q.n,y=Math.floor(cell/q.n)%q.n,z=Math.floor(cell/(q.n*q.n)),unit=2*q.span/q.n,pos=i=>-q.span+(i+rnd())*unit;
  const radius=.30+.65*rnd(),o={kind:kinds[Math.floor(rnd()*kinds.length)],r:radius,x:pos(x),y:pos(y),z:volume(m)?pos(z):(rnd()-.5)*Math.min(1.6,radius*2+.65),hue:rnd()*360};
  if(rnd()<.22&&s.objects.length){const a=s.objects[Math.floor(rnd()*s.objects.length)],field=['x','y','z'][Math.floor(rnd()*3)];return {op:'edit',id:a.id,field,delta:Math.max(-1,Math.min(1,o[field]-a[field]))};}
  return {op:'new',object:o};
 }
 return {score,propose};
}
function missionReference(s,m){
 const mass=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++){let n=0;for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const px=((x+(i+.5)/4)/4-1)*s.world.x,py=(1-(y+(j+.5)/4)/4)*s.world.y;
  if(targetAt(m.kind,px/m.scale,py/m.scale,0,m.mask))n++;
 }mass.push(n/16);}
 return {mass,hues:Array(64).fill(-1)};
}
function evaluate(w){
 const m=w.mission;if(!m||m.status==='complete'||m.lastEvaluated===w.agent.cycle)return null;
 if(m.lastEvaluated!==w.agent.cycle-1)m.hold=0;m.lastEvaluated=w.agent.cycle;
 const q=measure(w.agent,m);m.coverage=q.coverage;m.precision=q.precision;m.best=Math.max(m.best,q.score);
 if(!m.armed&&(q.coverage<.55||q.precision<.55)){m.armed=true;m.hold=0;w.agent.episodes=[];}
 const qualifies=q.coverage>=(volume(m)?.45:.75)&&q.precision>=.8&&A.check(w.agent);
 m.hold=qualifies?m.hold+1:0;
 if(m.armed&&m.hold>=3){
  const different=m.solutions.every(p=>distanceSignature(q.signature,p.signature)>=.5);
  if(different){m.solutions.push({cycle:w.agent.cycle,coverage:q.coverage,precision:q.precision,signature:q.signature,objects:clone(w.agent.objects),room:clone(w.agent.world)});m.armed=false;w.agent.episodes=[];if(w.mode==='learn'){m.feedbacks++;A.feedback(w.agent,1);}
   w.evaluations.push({cycle:w.agent.cycle,mission:m.kind,reward:w.mode==='learn'?1:0,coverage:q.coverage,precision:q.precision,solution:m.solutions.length});if(w.evaluations.length>100)w.evaluations.shift();
   if(m.solutions.length>=m.repeat)m.status='complete';
  }
 }
 return q;
}
function remember(w){
 const v=A.observe(w.agent),bin=[Math.min(3,Math.floor(v[0]*4)),Math.min(3,Math.floor(v[2]*4)),Math.min(3,Math.floor(v[3]*4))].join(':');
 const score=w.mission?measure(w.agent,w.mission).score:w.reference?A.visualScore(w.agent,w.reference):null;
 if(score!==null&&w.archive[bin]&&w.archive[bin].score!==null&&w.archive[bin].score>=score)return;
 if(score===null&&w.archive[bin])return;
 w.archive[bin]={cycle:w.agent.cycle,score,context:w.mission?'mission:'+w.mission.kind:w.reference?'reference':'free',objects:clone(w.agent.objects),room:clone(w.agent.world),vector:v};
}
function setReference(w,ref){if(!A.validVisual(ref))throw Error('Referência inválida');w.reference=clone(ref);w.referenceReview={score:0,best:0,hold:0,validated:false,feedbacks:0};w.archive={};w.agent.episodes=[];}
function reviewReference(w){
 if(!w.reference||w.mission?.status==='pending')return;
 const v=w.referenceReview||(w.referenceReview={score:0,best:0,hold:0,validated:false,feedbacks:0});
 v.score=A.visualScore(w.agent,w.reference);v.best=Math.max(v.best,v.score);v.hold=v.score>=.7&&w.agent.objects.length>=5&&A.check(w.agent)?v.hold+1:0;
 if(!v.validated&&v.hold>=3){v.validated=true;if(w.mode==='learn'){A.feedback(w.agent,1);v.feedbacks++;}w.evaluations.push({cycle:w.agent.cycle,reference:true,reward:w.mode==='learn'?1:0,score:v.score});if(w.evaluations.length>100)w.evaluations.shift();}
}
// Image matter: a separate, non-solid collage layer bound to existing bodies.
// Every tile preserves real sampled RGBA pixels from its source. The core
// still owns all solid geometry and collision rules.
function setMaterial(w,rgba){
 if(!rgba||rgba.length!==1024||!Array.from(rgba).every(v=>Number.isInteger(v)&&v>=0&&v<=255))throw Error('Material inválido');
 w.material={pixels:Array.from(rgba),bindings:{},revision:0};w.materialStats={trials:0,accepted:0,changed:0};
}
function materialTrial(w){
 const m=w.material,s=w.agent;if(!m||!s.objects.length||w.mode!=='learn')return;
 const rand=()=>{let x=s.seed|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.seed=x>>>0||1;return s.seed/4294967296;};
 for(const id of Object.keys(m.bindings))if(!s.objects.some(o=>String(o.id)===id))delete m.bindings[id];
 const o=s.objects[Math.floor(rand()*s.objects.length)],old=m.bindings[o.id],tile=Math.floor(rand()*16),turn=Math.floor(rand()*4);
 const cost=(id,t)=>{let h=0,sat=0;const x=(t%4)*4,y=Math.floor(t/4)*4;for(let j=0;j<4;j++)for(let i=0;i<4;i++){const k=((y+j)*16+x+i)*4,r=m.pixels[k],g=m.pixels[k+1],b=m.pixels[k+2];h+=(r-b)/255;sat+=(Math.max(r,g,b)-Math.min(r,g,b))/255;}
 const body=s.objects.find(q=>q.id===id);const warmth=Math.cos(body.hue*Math.PI/180);const uses=Object.values(m.bindings).filter(b=>b.tile===t).length;return .6*(1-Math.abs(h/16-warmth)/2)+.25*sat/16-.04*uses;};
 w.materialStats.trials++;
 // Stochastic local evaluation. Rotations remain exploratory; do not claim
 // they improve the metric (the metric is invariant to rotation).
 if(!old||cost(o.id,tile)>cost(o.id,old.tile)+.015||rand()<.08){
  m.bindings[o.id]={tile,turn};m.revision++;w.materialStats.accepted++;if(!old||old.tile!==tile||old.turn!==turn)w.materialStats.changed++;
 }
}
function startCurriculum(w){w.curriculum={index:0,completed:[],order:['triangle','square','circle','star','sphere3d','cube3d'],finished:false};makeMission(w,w.curriculum.order[0],1);}
function advanceCurriculum(w){const c=w.curriculum;if(!c||c.finished||w.mission?.status!=='complete')return;c.completed.push({kind:w.mission.kind,cycle:w.agent.cycle,solutions:clone(w.mission.solutions)});c.index++;if(c.index>=c.order.length){c.finished=true;return;}makeMission(w,c.order[c.index],1);}
function tick(w){
 const s=w.agent;s.visualPlane=!!(w.mission?.status==='pending');s.visualRef=s.visualPlane?missionReference(s,w.mission):w.reference;
 const learn=w.learning,before=A.observe(s),context=s.visualPlane?'mission:'+w.mission.kind:w.reference?'reference':'free';
 let policy=w.mode==='learn'&&s.visualPlane?neuralProposal(w,missionPolicy(w)):null;
 if(w.mode==='learn'&&!s.visualPlane&&!w.reference&&learn.strategy==='balanced'){if(!learn.novelty.length)learn.novelty=[descriptor(s)];policy={score:q=>noveltyScore(q,learn.novelty),propose:(q,r,f)=>f()};}
 const predictor=w.mode==='learn'&&context==='free'&&learn.contextActive?(a,v,base)=>predictContext(learn.contextActive,a,v,base):null;
 const row=A.tick(s,w.mode,policy,predictor),actions=row.action.op==='skill'?row.action.steps:[row.action];
 if(w.mode==='learn'){bounded(learn.experience,{cycle:s.cycle,context,action:row.key,ok:row.ok,before,after:A.observe(s)},128);if(row.skill&&learn.importedIds.includes(row.skill.id))learn.importedUses++;if(!s.visualPlane&&!w.reference&&s.cycle%10===1)bounded(learn.novelty,descriptor(s),40);}
 w.steps+=actions.length;w.gravityActions+=actions.filter(a=>a.op==='world'&&a.field==='gravity').length;
 evaluate(w);reviewReference(w);if(w.material){for(const id of Object.keys(w.material.bindings))if(!s.objects.some(o=>String(o.id)===id))delete w.material.bindings[id];if(s.cycle%3===0)materialTrial(w);}
 const meshEvent=w.mesh?.enabled&&!s.visualPlane&&!w.reference?meshTick(w.mesh,s.cycle,w.mode==='learn'):null;
 const mechanical=w.mechanics?.enabled&&!s.visualPlane&&!w.reference?mechanicsTick(w):null;
 const functional=mechanical&&w.functional?.enabled&&w.mode==='learn'&&s.cycle%50===0?functionalTest(w):null;
 const adaptation=mechanical&&w.mesh&&w.functional?.enabled&&w.functional.library.length&&w.adaptation?.enabled&&w.mode==='learn'&&s.cycle%100===0?adaptFunctions(w):null;
 const discovery=autoDiscoveryTick(w),fragment=autoFragmentTick(w);
 if(s.cycle%25===0)remember(w);advanceCurriculum(w);return meshEvent||mechanical||functional||adaptation||discovery||fragment?{...row,...(meshEvent?{mesh:meshEvent}:{}),...(mechanical?{mechanical}: {}),...(functional?{functional}:{}),...(adaptation?{adaptation}:{}),...(discovery?{discovery}:{}),...(fragment?{fragment}:{})}:row;
}
function report(w){return {name:w.name,seed:w.seed,mode:w.mode,cycles:w.agent.cycle,steps:w.steps,gravityActions:w.gravityActions,gravityRate:w.steps?w.gravityActions/w.steps:0,objects:w.agent.objects.length,accepted:w.agent.stats.accepted,blocked:w.agent.stats.blocked,goalHits:w.agent.stats.goalHits,skills:clone(w.agent.skillStats),referenceScore:w.reference&&!w.agent.visualPlane?A.visualScore(w.agent,w.reference):null,referenceReview:clone(w.referenceReview||null),referenceProvenance:clone(w.referenceProvenance||null),mission:clone(w.mission),curriculum:clone(w.curriculum||null),transferLog:clone(w.transferLog||[]),learning:{contextCandidate:clone(w.learning.contextCandidate?.report||null),contextActive:clone(w.learning.contextActive?.report||null),strategy:w.learning.strategy,pack:clone(w.learning.pack),neuralEnabled:w.learning.neuralEnabled,importedUses:w.learning.importedUses,experience:clone(w.learning.experience),transferTrials:w.learning.transferTrials,transferAccepted:w.learning.transferAccepted,observers:clone(w.learning.observers),observationLog:clone(w.learning.observationLog),quarantine:clone(w.learning.quarantine)},materialStats:clone(w.materialStats||null),materialBindings:w.material?Object.keys(w.material.bindings).length:0,evaluations:clone(w.evaluations),archive:clone(w.archive),mesh:clone(w.mesh),mechanics:clone(w.mechanics),functional:clone(w.functional),adaptation:clone(w.adaptation),creative:clone(w.creative),functionalNet:clone(w.functionalNet),functionalReplay:clone(w.functionalReplay),functionalSearch:clone(w.functionalSearch||null),functionalCombination:clone(w.functionalCombination||null),functionalParent:clone(w.functionalParent||null),functionalAutomation:clone(w.functionalAutomation||null),functionalGuard:clone(w.functionalGuard||null),fragmentSearch:clone(w.fragmentSearch||null),fragmentAutomation:clone(w.fragmentAutomation||null),functionalEvolution:clone(w.functionalEvolution||null),functionalPolicy:clone(w.functionalPolicy||null)};}
function restore(lab){
 if(!lab||lab.schema!==2||!COUNTS.includes(lab.count)||!Array.isArray(lab.worlds)||lab.worlds.length<lab.count||lab.worlds.length>LIMIT)throw Error('Laboratório inválido');
 return {schema:2,count:lab.count,worlds:lab.worlds.map((w,index)=>{
  if(typeof w.name!=='string'||!w.name.length||w.name.length>60||!['learn','random'].includes(w.mode)||!Number.isSafeInteger(w.seed)||!Number.isSafeInteger(w.steps)||w.steps<0||!Number.isSafeInteger(w.gravityActions)||w.gravityActions<0||w.gravityActions>w.steps)throw Error('Mundo inválido');
  if(w.reference&&!A.validVisual(w.reference))throw Error('Referência inválida');
  const agent=A.restore(w.agent);
  if(w.mission&&(!MISSIONS.includes(w.mission.kind)||![1,3,5,10].includes(w.mission.repeat)||!Number.isFinite(w.mission.scale)||w.mission.scale<=0||w.mission.scale>3||!Array.isArray(w.mission.solutions)||w.mission.solutions.length>w.mission.repeat||!['pending','complete'].includes(w.mission.status)))throw Error('Missão inválida');
  if(!w.archive||typeof w.archive!=='object'||Object.keys(w.archive).length>64||!Array.isArray(w.evaluations)||w.evaluations.length>100)throw Error('Histórico inválido');
  if(w.material&&(!Array.isArray(w.material.pixels)||w.material.pixels.length!==1024||!w.material.pixels.every(v=>Number.isInteger(v)&&v>=0&&v<=255)||!w.material.bindings||Object.keys(w.material.bindings).length>A.MAX||!Object.values(w.material.bindings).every(v=>v&&Number.isInteger(v.tile)&&v.tile>=0&&v.tile<16&&Number.isInteger(v.turn)&&v.turn>=0&&v.turn<4)))throw Error('Material inválido');
  const learning=validateLearning(w.learning);if(learning.observers.some(i=>i>=lab.worlds.length||i===index))throw Error('Professor inexistente');
  return {...clone(w),learning,material:w.material||null,materialStats:w.materialStats||{trials:0,accepted:0,changed:0},referenceReview:w.referenceReview||null,curriculum:w.curriculum||null,transferLog:w.transferLog||[],agent,mesh:restoreMesh(w.mesh),mechanics:restoreMechanics(w.mechanics),functional:restoreFunctional(w.functional),adaptation:restoreAdaptation(w.adaptation),creative:restoreCreative(w.creative),functionalReplay:restoreReplay(w.functionalReplay),...(w.functionalSearch!==undefined?{functionalSearch:restoreSearchSummary(w.functionalSearch)}:{}),...(w.functionalCombination!==undefined?{functionalCombination:restoreCombinationSummary(w.functionalCombination)}:{}),...(w.functionalParent!==undefined?{functionalParent:restoreParentSummary(w.functionalParent)}:{}),...(w.functionalAutomation!==undefined?{functionalAutomation:restoreAutomation(w.functionalAutomation)}:{}),...(w.functionalGuard!==undefined?{functionalGuard:restoreFunctionalGuard(w.functionalGuard)}:{}),...(w.fragmentSearch!==undefined?{fragmentSearch:restoreFragmentSummary(w.fragmentSearch)}:{}),...(w.fragmentAutomation!==undefined?{fragmentAutomation:restoreAutomation(w.fragmentAutomation)}:{}),...(w.functionalEvolution!==undefined?{functionalEvolution:restoreEvolutionSummary(w.functionalEvolution)}:{}),...(w.functionalPolicy!==undefined?{functionalPolicy:restorePolicySummary(w.functionalPolicy)}:{}),functionalNet:w.functionalNet==null?null:neuralValid(w.functionalNet)?clone(w.functionalNet):(()=>{throw Error('Rede funcional inválida');})()};
 })};
}
const api={create,resize,bootstrapFunctional,donorEvidenceMatches,compareCombination,discoverFunctional,discoverGuidedFunctional,discoverSupportFragments,autoFragmentEnable,evolveChildTrials,evolveAutonomousChild,selectAutonomousPair,compareAutonomousPair,combineAutonomous,composeAutonomousParents,compareParentPreserved,compareIndependentReceiver,autoDiscoveryEnable,creativeObservation,creativeReference,neuralFeatures,neuralTrain,trainFunctionalReplay,guardedFunctionalTrain,functionalBCELoss,neuralNew,neuralForward,adaptationEnable,adaptFunctions,functionalEnable,functionalAssay,functionalTest,functionalReuse,mechanicsEnable,captureMechanics,rigOK,mechStep,mechApply,mechMetrics,meshEnable,meshApply,meshOBJ,geometryOK,meshDescriptor,fitContext,activateContext,predictContext,trainContext,initialPack,validatePack,importKnowledge,exportKnowledge,setStrategy,setNeural,examineTransfer,setObservers,observeTeachers,admitTransfers,descriptor,makeMission,startCurriculum,setMaterial,measure,missionReference,evaluate,tick,setReference,report,restore,targetAt,MISSIONS,COUNTS,LIMIT};if(typeof module!=='undefined')module.exports=api;else root.CainLab=api;
})(globalThis);

};
defs["receiver-neural.cjs"]=function(module,exports,require){
"use strict";
/* Adapter for CAIN's ORIGINAL laboratory MLP, not a new architecture.
   No domain features, receipt verification, or promotion assumed. The receiver
   must provide a dedicated descriptor schema and independently verified labels. */
const {createHash}=require("node:crypto");
const clone=x=>JSON.parse(JSON.stringify(x));
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const canonical=x=>Array.isArray(x)?"["+x.map(canonical).join(",")+"]":x!==null&&typeof x==="object"?"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}":JSON.stringify(x);
const snapshotDigest=x=>createHash("sha256").update(canonical(x)).digest("hex");
const ok=(v,m)=>{if(!v)throw Error(m)};
const name=x=>typeof x==="string"&&/^[a-z0-9_-]{1,70}$/.test(x);
const vec=x=>Array.isArray(x)&&x.length===8&&x.every(v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1);
class ReceiverNeural {
 constructor(lab,{receiver,project,features,verify,seed=17,saved=null}){
  ok(name(receiver)&&name(project)&&Array.isArray(features)&&features.length===8&&new Set(features).size===8&&features.every(name),"schema");
  ok(typeof verify==="function","independent verifier required");
  ok(Number.isInteger(seed)&&seed>0&&seed<=4294967295,"seed");
  this.lab=lab;this.receiver=receiver;this.project=project;this.features=features.slice();this.verify=verify;
  this.schema=digest({receiver,project,features,seed});this.seed=seed;
  this.initial=lab.neuralNew(seed);this.initial_sha=digest(this.initial);
  this.w={seed,functionalReplay:[],functionalGuard:null};this.receipts=[];
  if(saved)this.restore(saved);
 }
 observe(e){
  ok(e&&e.receiver===this.receiver&&e.project===this.project&&e.schema===this.schema,"cross-profile");
  ok(vec(e.x)&&[0,1].includes(e.y)&&Number.isSafeInteger(e.cycle)&&e.cycle>=0&&typeof e.receipt==="string"&&/^[a-f0-9]{64}$/.test(e.receipt),"example");
  ok(this.verify(clone(e))===true,"unverified receipt");
  if(this.receipts.includes(e.receipt))return false;
  ok(this.receipts.length<1000,"archive full; preserve before new epoch");
  const last=this.w.functionalReplay.at(-1);ok(!last||e.cycle>=last.cycle,"cycle order");
  ok(!this.w.functionalGuard?.reserved.includes(e.cycle),"validation sealed");
  this.w.functionalReplay.push({cycle:e.cycle,x:clone(e.x),y:e.y});this.receipts.push(e.receipt);return true;
 }
 train(){
  const rows=this.w.functionalReplay,cycles=[...new Set(rows.map(x=>x.cycle))];
  if(rows.length<20||cycles.length<5)return {status:"cold_start",samples:rows.length,cycles:cycles.length};
  const reserved=this.w.functionalGuard?.reserved??cycles.slice(Math.floor(cycles.length*.8));
  const train=rows.filter(x=>!reserved.includes(x.cycle)),val=rows.filter(x=>reserved.includes(x.cycle));
  if(![train,val].every(a=>a.some(x=>x.y===0)&&a.some(x=>x.y===1)))return{status:"insufficient_classes"};
  const old=this.w.functionalGuard?digest(this.w.functionalGuard.net):this.initial_sha;
  const r=this.lab.guardedFunctionalTrain(this.w);
  if(!r.accepted)ok(digest(this.w.functionalGuard.net)===old,"rejection changed weights");
  return {status:"candidate_validation",...r,weights_sha:digest(this.w.functionalGuard.net),independent_acceptance_required:true};
 }
 score(x){
  ok(vec(x),"descriptor");
  if(!this.w.functionalGuard?.accepted)return{status:"cold_start"};
  return {status:"consultative",probability:this.lab.neuralForward(this.w.functionalGuard.net,x).p};
 }
 export(){
  const data={snapshot_format:2,schema:this.schema,receiver:this.receiver,project:this.project,features:this.features,initial_sha:this.initial_sha,seed:this.seed,state:clone(this.w),receipts:clone(this.receipts)};
  return {...data,sha:snapshotDigest(data)};
 }
 restore(s){
  ok(s&&(s.snapshot_format===2||s.snapshot_format===undefined),"snapshot format");
  const data=Object.fromEntries(Object.entries(s).filter(([k])=>k!=="sha"));
  ok(s.sha===(s.snapshot_format===2?snapshotDigest(data):digest(data)),"snapshot corrupt");
  ok(s.schema===this.schema&&s.receiver===this.receiver&&s.project===this.project&&s.initial_sha===this.initial_sha&&s.seed===this.seed&&JSON.stringify(s.features)===JSON.stringify(this.features),"foreign state");
  const rows=s.state?.functionalReplay,rec=s.receipts;
  ok(s.state.seed===this.seed&&Array.isArray(rows)&&rows.length<=1000&&Array.isArray(rec)&&rec.length===rows.length&&new Set(rec).size===rec.length,"state");
  ok(rows.every((e,i)=>vec(e.x)&&[0,1].includes(e.y)&&Number.isSafeInteger(e.cycle)&&e.cycle>=0&&(i===0||e.cycle>=rows[i-1].cycle)&&/^[a-f0-9]{64}$/.test(rec[i])),"rows");
  ok(rows.every((e,i)=>this.verify({receiver:this.receiver,project:this.project,schema:this.schema,...clone(e),receipt:rec[i]})===true),"unverified stored receipt");
  if(s.state.functionalGuard){
   const g=s.state.functionalGuard;const observed=rows.filter(e=>g.reserved.includes(e.cycle));
   ok(snapshotDigest(observed)===snapshotDigest(g.validation)&&Math.abs(this.lab.functionalBCELoss(g.net,g.validation)-g.bestLoss)<1e-8,"validation integrity");
  }
  const validationWorld=this.lab.create(this.seed,1);validationWorld.worlds[0].functionalReplay=clone(rows);validationWorld.worlds[0].functionalGuard=clone(s.state.functionalGuard);this.lab.restore(validationWorld);
  this.w=clone(s.state);this.receipts=clone(rec);
 }
}
module.exports={ReceiverNeural,digest,snapshotDigest};

};
const calibration={"version":2,"accepted":[],"relations":[],"effectProfiles":[],"stats":{},"legacy":{},"metaPlans":[],"planningR23":{"version":3,"patterns":[{"id":"b55d300948183507371c163817231e5cf54e6723e3fa9240466f612284fb938c","roles":["prepare","route"],"domains":["factory","stock"],"receipts":["ed5005469b3e9ce9ebccd00164a28b9151302d71ac57d168b2e5daf8ebdaeaf0","d4ee5b79f4d9a22b6eeb71f355d419c02c801fb11d6b5f8cd52fc7e46b0c6749","414d1586527cec99c09bf2a7a26fc8b8fa671198d8edd84ce9fcd8cbd787b974","7d799a21bad41b265114aa20d4fd016b1257b79d29d80bcaec97cf134599d369","cf53c243cb0875e77e23b229b3eff2355f4caed9f67ba792108e501e17fb3c7d","0b2f75ddeee970a2a9e735b6aa2435f5cbf51a68a9674a13724ea4eabe074dc0","ea55eb1aeb203a1590dab12f05c88a0e53fde8e63fd9f51e3fefe02c94b218e3","67d337398dd98569d7f2cc453437ed74a184e9a3d56a293af10da15635285baa","6af8ab5654e8261462a13e7c0d057427a4c604b56ff93be0b19f1dc473339656","cb6013c24d2dd1fc4c9eaf8f9800db7416668b09ff4bc3dee724e8232f229682","a79b867b120ffbd2ea5a2605dff5385c389a6aff30e29269aab496caec1a8d8e","d812513ad4d3bd993fd02d3884973a297d59acd8b84e238aa63a3ea85c1eb5fc","0fee24eba2a9b03c77b7ecb9f6f4e6fda1ed0d486d2c3d6b72ef08a5dcc15c3a","03451d2ca28191b9ef4010e9d1b9cb284360717b3a9a7de77d37338e68377c7a","85506ad63e0ab818fe4c78b901ee0a90f0878fa345be137bf655265c9deaa8f0","d7742d74b08e6936dc2f6fa396fddb242f430a78265106b12e6555bbe409114c"],"positive":40,"negative":0},{"id":"76bdbb8e3d4533bb1007658957530ddeaac2dd7cb2a53e681ea8e290e90169f4","roles":["route","combine"],"domains":["factory"],"receipts":["ed5005469b3e9ce9ebccd00164a28b9151302d71ac57d168b2e5daf8ebdaeaf0","d4ee5b79f4d9a22b6eeb71f355d419c02c801fb11d6b5f8cd52fc7e46b0c6749","414d1586527cec99c09bf2a7a26fc8b8fa671198d8edd84ce9fcd8cbd787b974","7d799a21bad41b265114aa20d4fd016b1257b79d29d80bcaec97cf134599d369","cf53c243cb0875e77e23b229b3eff2355f4caed9f67ba792108e501e17fb3c7d","0b2f75ddeee970a2a9e735b6aa2435f5cbf51a68a9674a13724ea4eabe074dc0","ea55eb1aeb203a1590dab12f05c88a0e53fde8e63fd9f51e3fefe02c94b218e3","67d337398dd98569d7f2cc453437ed74a184e9a3d56a293af10da15635285baa"],"positive":8,"negative":0},{"id":"05b3f1cd1e507a3935acda4a94682d95720813e9a052bc314487362a02f0ed53","roles":["combine","verify"],"domains":["factory","design"],"receipts":["ed5005469b3e9ce9ebccd00164a28b9151302d71ac57d168b2e5daf8ebdaeaf0","d4ee5b79f4d9a22b6eeb71f355d419c02c801fb11d6b5f8cd52fc7e46b0c6749","414d1586527cec99c09bf2a7a26fc8b8fa671198d8edd84ce9fcd8cbd787b974","7d799a21bad41b265114aa20d4fd016b1257b79d29d80bcaec97cf134599d369","cf53c243cb0875e77e23b229b3eff2355f4caed9f67ba792108e501e17fb3c7d","0b2f75ddeee970a2a9e735b6aa2435f5cbf51a68a9674a13724ea4eabe074dc0","ea55eb1aeb203a1590dab12f05c88a0e53fde8e63fd9f51e3fefe02c94b218e3","67d337398dd98569d7f2cc453437ed74a184e9a3d56a293af10da15635285baa","1c45ff9a81f5614192f50471cf7c42cac9d240d7698309e21b9477938e09eb94","d1850cd2b054f6511d161f8f3f85f0a6eb86160a0761f3fb32b4d46a48ef9587","e1061837f89e883ac25f101dff02cbcea7630ac355ae61029f575739021bfabf","83f6b8fb43af3f8cf1d700b306ebdd230c1c7098707151c20f6ab4662e0b5e83","fc84e34e0a3fb8fa5d882152abc5bea709e9d0ec628e0bf9471e0c3eeb2c6867","3fb87366ef6573b5688e598a89ddb64ba994cb61680944b99511884590496330","6fd597bf30d85a0d48ecf08090bd0b70216dfbe3b153d1af94eac9eaa521665c","20e73d635b7dc803361ea4dbfa23c451fc83aa9d18111310c38f1a247c81588d"],"positive":16,"negative":0},{"id":"e2afb4d334c826da43d2f683abcbd9afe657505657b7e875e20a5ab5103e6879","roles":["prepare","route","combine"],"domains":["factory"],"receipts":["ed5005469b3e9ce9ebccd00164a28b9151302d71ac57d168b2e5daf8ebdaeaf0","d4ee5b79f4d9a22b6eeb71f355d419c02c801fb11d6b5f8cd52fc7e46b0c6749","414d1586527cec99c09bf2a7a26fc8b8fa671198d8edd84ce9fcd8cbd787b974","7d799a21bad41b265114aa20d4fd016b1257b79d29d80bcaec97cf134599d369","cf53c243cb0875e77e23b229b3eff2355f4caed9f67ba792108e501e17fb3c7d","0b2f75ddeee970a2a9e735b6aa2435f5cbf51a68a9674a13724ea4eabe074dc0","ea55eb1aeb203a1590dab12f05c88a0e53fde8e63fd9f51e3fefe02c94b218e3","67d337398dd98569d7f2cc453437ed74a184e9a3d56a293af10da15635285baa"],"positive":8,"negative":0},{"id":"f13a520eb651bc1f8bff12d65b8e3a164ca648269bd495c7d821130b52c2e7a4","roles":["route","combine","verify"],"domains":["factory"],"receipts":["ed5005469b3e9ce9ebccd00164a28b9151302d71ac57d168b2e5daf8ebdaeaf0","d4ee5b79f4d9a22b6eeb71f355d419c02c801fb11d6b5f8cd52fc7e46b0c6749","414d1586527cec99c09bf2a7a26fc8b8fa671198d8edd84ce9fcd8cbd787b974","7d799a21bad41b265114aa20d4fd016b1257b79d29d80bcaec97cf134599d369","cf53c243cb0875e77e23b229b3eff2355f4caed9f67ba792108e501e17fb3c7d","0b2f75ddeee970a2a9e735b6aa2435f5cbf51a68a9674a13724ea4eabe074dc0","ea55eb1aeb203a1590dab12f05c88a0e53fde8e63fd9f51e3fefe02c94b218e3","67d337398dd98569d7f2cc453437ed74a184e9a3d56a293af10da15635285baa"],"positive":8,"negative":0},{"id":"03623bbd5f7f7b4d486d57858e1eafb4ceccede1f35319f22d26d479ed83f80e","roles":["prepare","route","combine","verify"],"domains":["factory"],"receipts":["ed5005469b3e9ce9ebccd00164a28b9151302d71ac57d168b2e5daf8ebdaeaf0","d4ee5b79f4d9a22b6eeb71f355d419c02c801fb11d6b5f8cd52fc7e46b0c6749","414d1586527cec99c09bf2a7a26fc8b8fa671198d8edd84ce9fcd8cbd787b974","7d799a21bad41b265114aa20d4fd016b1257b79d29d80bcaec97cf134599d369","cf53c243cb0875e77e23b229b3eff2355f4caed9f67ba792108e501e17fb3c7d","0b2f75ddeee970a2a9e735b6aa2435f5cbf51a68a9674a13724ea4eabe074dc0","ea55eb1aeb203a1590dab12f05c88a0e53fde8e63fd9f51e3fefe02c94b218e3","67d337398dd98569d7f2cc453437ed74a184e9a3d56a293af10da15635285baa"],"positive":8,"negative":0},{"id":"ede147bde3089358929ada8e2593bcd238ecb5b50b387c5ae9ed0a9a255caea9","roles":["route","prepare"],"domains":["stock"],"receipts":["6af8ab5654e8261462a13e7c0d057427a4c604b56ff93be0b19f1dc473339656","cb6013c24d2dd1fc4c9eaf8f9800db7416668b09ff4bc3dee724e8232f229682","a79b867b120ffbd2ea5a2605dff5385c389a6aff30e29269aab496caec1a8d8e","d812513ad4d3bd993fd02d3884973a297d59acd8b84e238aa63a3ea85c1eb5fc","0fee24eba2a9b03c77b7ecb9f6f4e6fda1ed0d486d2c3d6b72ef08a5dcc15c3a","03451d2ca28191b9ef4010e9d1b9cb284360717b3a9a7de77d37338e68377c7a","85506ad63e0ab818fe4c78b901ee0a90f0878fa345be137bf655265c9deaa8f0","d7742d74b08e6936dc2f6fa396fddb242f430a78265106b12e6555bbe409114c"],"positive":24,"negative":0},{"id":"5317a846abe5220c2887ab6bedbfe19f37571f33fb347294b2e8580938a3aede","roles":["route","verify"],"domains":["stock"],"receipts":["6af8ab5654e8261462a13e7c0d057427a4c604b56ff93be0b19f1dc473339656","cb6013c24d2dd1fc4c9eaf8f9800db7416668b09ff4bc3dee724e8232f229682","a79b867b120ffbd2ea5a2605dff5385c389a6aff30e29269aab496caec1a8d8e","d812513ad4d3bd993fd02d3884973a297d59acd8b84e238aa63a3ea85c1eb5fc","0fee24eba2a9b03c77b7ecb9f6f4e6fda1ed0d486d2c3d6b72ef08a5dcc15c3a","03451d2ca28191b9ef4010e9d1b9cb284360717b3a9a7de77d37338e68377c7a","85506ad63e0ab818fe4c78b901ee0a90f0878fa345be137bf655265c9deaa8f0","d7742d74b08e6936dc2f6fa396fddb242f430a78265106b12e6555bbe409114c"],"positive":8,"negative":0},{"id":"d9af53d561d80358e664ca8e673000eb26c2fa1329c3d0c44178a137aa804b2f","roles":["prepare","route","prepare"],"domains":["stock"],"receipts":["6af8ab5654e8261462a13e7c0d057427a4c604b56ff93be0b19f1dc473339656","cb6013c24d2dd1fc4c9eaf8f9800db7416668b09ff4bc3dee724e8232f229682","a79b867b120ffbd2ea5a2605dff5385c389a6aff30e29269aab496caec1a8d8e","d812513ad4d3bd993fd02d3884973a297d59acd8b84e238aa63a3ea85c1eb5fc","0fee24eba2a9b03c77b7ecb9f6f4e6fda1ed0d486d2c3d6b72ef08a5dcc15c3a","03451d2ca28191b9ef4010e9d1b9cb284360717b3a9a7de77d37338e68377c7a","85506ad63e0ab818fe4c78b901ee0a90f0878fa345be137bf655265c9deaa8f0","d7742d74b08e6936dc2f6fa396fddb242f430a78265106b12e6555bbe409114c"],"positive":24,"negative":0},{"id":"3c3d4a72a1f7bbf91f7555b6b1ec66084ff4ff3f67a17ad4587e07e78aa47276","roles":["route","prepare","route"],"domains":["stock"],"receipts":["6af8ab5654e8261462a13e7c0d057427a4c604b56ff93be0b19f1dc473339656","cb6013c24d2dd1fc4c9eaf8f9800db7416668b09ff4bc3dee724e8232f229682","a79b867b120ffbd2ea5a2605dff5385c389a6aff30e29269aab496caec1a8d8e","d812513ad4d3bd993fd02d3884973a297d59acd8b84e238aa63a3ea85c1eb5fc","0fee24eba2a9b03c77b7ecb9f6f4e6fda1ed0d486d2c3d6b72ef08a5dcc15c3a","03451d2ca28191b9ef4010e9d1b9cb284360717b3a9a7de77d37338e68377c7a","85506ad63e0ab818fe4c78b901ee0a90f0878fa345be137bf655265c9deaa8f0","d7742d74b08e6936dc2f6fa396fddb242f430a78265106b12e6555bbe409114c"],"positive":24,"negative":0},{"id":"8a6ac75cb3478685255ebbaed9f01b21040da978205311aee9bd668042576753","roles":["prepare","route","verify"],"domains":["stock"],"receipts":["6af8ab5654e8261462a13e7c0d057427a4c604b56ff93be0b19f1dc473339656","cb6013c24d2dd1fc4c9eaf8f9800db7416668b09ff4bc3dee724e8232f229682","a79b867b120ffbd2ea5a2605dff5385c389a6aff30e29269aab496caec1a8d8e","d812513ad4d3bd993fd02d3884973a297d59acd8b84e238aa63a3ea85c1eb5fc","0fee24eba2a9b03c77b7ecb9f6f4e6fda1ed0d486d2c3d6b72ef08a5dcc15c3a","03451d2ca28191b9ef4010e9d1b9cb284360717b3a9a7de77d37338e68377c7a","85506ad63e0ab818fe4c78b901ee0a90f0878fa345be137bf655265c9deaa8f0","d7742d74b08e6936dc2f6fa396fddb242f430a78265106b12e6555bbe409114c"],"positive":8,"negative":0},{"id":"cbd7f935300c1f7e7a6f58e570e6972d043f277c38534a14b64cc34775709ca2","roles":["prepare","route","prepare","route"],"domains":["stock"],"receipts":["6af8ab5654e8261462a13e7c0d057427a4c604b56ff93be0b19f1dc473339656","cb6013c24d2dd1fc4c9eaf8f9800db7416668b09ff4bc3dee724e8232f229682","a79b867b120ffbd2ea5a2605dff5385c389a6aff30e29269aab496caec1a8d8e","d812513ad4d3bd993fd02d3884973a297d59acd8b84e238aa63a3ea85c1eb5fc","0fee24eba2a9b03c77b7ecb9f6f4e6fda1ed0d486d2c3d6b72ef08a5dcc15c3a","03451d2ca28191b9ef4010e9d1b9cb284360717b3a9a7de77d37338e68377c7a","85506ad63e0ab818fe4c78b901ee0a90f0878fa345be137bf655265c9deaa8f0","d7742d74b08e6936dc2f6fa396fddb242f430a78265106b12e6555bbe409114c"],"positive":24,"negative":0},{"id":"6aa65caaaf51e7fabebd7b4f8cd550a1d843bc933111a6c72f8e9baceffbfd7f","roles":["route","prepare","route","prepare"],"domains":["stock"],"receipts":["6af8ab5654e8261462a13e7c0d057427a4c604b56ff93be0b19f1dc473339656","cb6013c24d2dd1fc4c9eaf8f9800db7416668b09ff4bc3dee724e8232f229682","a79b867b120ffbd2ea5a2605dff5385c389a6aff30e29269aab496caec1a8d8e","d812513ad4d3bd993fd02d3884973a297d59acd8b84e238aa63a3ea85c1eb5fc","0fee24eba2a9b03c77b7ecb9f6f4e6fda1ed0d486d2c3d6b72ef08a5dcc15c3a","03451d2ca28191b9ef4010e9d1b9cb284360717b3a9a7de77d37338e68377c7a","85506ad63e0ab818fe4c78b901ee0a90f0878fa345be137bf655265c9deaa8f0","d7742d74b08e6936dc2f6fa396fddb242f430a78265106b12e6555bbe409114c"],"positive":16,"negative":0},{"id":"b7996b722bdeb74c33a4cec6761db6a9cc1e3cdf17f4263836c73887c0540f49","roles":["route","prepare","route","verify"],"domains":["stock"],"receipts":["6af8ab5654e8261462a13e7c0d057427a4c604b56ff93be0b19f1dc473339656","cb6013c24d2dd1fc4c9eaf8f9800db7416668b09ff4bc3dee724e8232f229682","a79b867b120ffbd2ea5a2605dff5385c389a6aff30e29269aab496caec1a8d8e","d812513ad4d3bd993fd02d3884973a297d59acd8b84e238aa63a3ea85c1eb5fc","0fee24eba2a9b03c77b7ecb9f6f4e6fda1ed0d486d2c3d6b72ef08a5dcc15c3a","03451d2ca28191b9ef4010e9d1b9cb284360717b3a9a7de77d37338e68377c7a","85506ad63e0ab818fe4c78b901ee0a90f0878fa345be137bf655265c9deaa8f0","d7742d74b08e6936dc2f6fa396fddb242f430a78265106b12e6555bbe409114c"],"positive":8,"negative":0},{"id":"6821dd174941f63e0fa0c7e2ee6c2db13792358d0c85e9ca56d7f7223057d22d","roles":["adjust","prepare"],"domains":["design"],"receipts":["1c45ff9a81f5614192f50471cf7c42cac9d240d7698309e21b9477938e09eb94","d1850cd2b054f6511d161f8f3f85f0a6eb86160a0761f3fb32b4d46a48ef9587","e1061837f89e883ac25f101dff02cbcea7630ac355ae61029f575739021bfabf","83f6b8fb43af3f8cf1d700b306ebdd230c1c7098707151c20f6ab4662e0b5e83","fc84e34e0a3fb8fa5d882152abc5bea709e9d0ec628e0bf9471e0c3eeb2c6867","3fb87366ef6573b5688e598a89ddb64ba994cb61680944b99511884590496330","6fd597bf30d85a0d48ecf08090bd0b70216dfbe3b153d1af94eac9eaa521665c","20e73d635b7dc803361ea4dbfa23c451fc83aa9d18111310c38f1a247c81588d"],"positive":8,"negative":0},{"id":"4eb1fb2cb39859632b905d39785b3adaa69b523791712b4cbbbfbacacc98b06a","roles":["prepare","combine"],"domains":["design"],"receipts":["1c45ff9a81f5614192f50471cf7c42cac9d240d7698309e21b9477938e09eb94","d1850cd2b054f6511d161f8f3f85f0a6eb86160a0761f3fb32b4d46a48ef9587","e1061837f89e883ac25f101dff02cbcea7630ac355ae61029f575739021bfabf","83f6b8fb43af3f8cf1d700b306ebdd230c1c7098707151c20f6ab4662e0b5e83","fc84e34e0a3fb8fa5d882152abc5bea709e9d0ec628e0bf9471e0c3eeb2c6867","3fb87366ef6573b5688e598a89ddb64ba994cb61680944b99511884590496330","6fd597bf30d85a0d48ecf08090bd0b70216dfbe3b153d1af94eac9eaa521665c","20e73d635b7dc803361ea4dbfa23c451fc83aa9d18111310c38f1a247c81588d"],"positive":8,"negative":0},{"id":"0089ad132f8fd5e80bf25ca9ebd03c671647e25ad2cf49ebe2c6d81145dfb584","roles":["adjust","prepare","combine"],"domains":["design"],"receipts":["1c45ff9a81f5614192f50471cf7c42cac9d240d7698309e21b9477938e09eb94","d1850cd2b054f6511d161f8f3f85f0a6eb86160a0761f3fb32b4d46a48ef9587","e1061837f89e883ac25f101dff02cbcea7630ac355ae61029f575739021bfabf","83f6b8fb43af3f8cf1d700b306ebdd230c1c7098707151c20f6ab4662e0b5e83","fc84e34e0a3fb8fa5d882152abc5bea709e9d0ec628e0bf9471e0c3eeb2c6867","3fb87366ef6573b5688e598a89ddb64ba994cb61680944b99511884590496330","6fd597bf30d85a0d48ecf08090bd0b70216dfbe3b153d1af94eac9eaa521665c","20e73d635b7dc803361ea4dbfa23c451fc83aa9d18111310c38f1a247c81588d"],"positive":8,"negative":0},{"id":"36d35e4db05b594f1f3aa2cb88072dc65d594a75c4f71e9366e481d95a3c6d86","roles":["prepare","combine","verify"],"domains":["design"],"receipts":["1c45ff9a81f5614192f50471cf7c42cac9d240d7698309e21b9477938e09eb94","d1850cd2b054f6511d161f8f3f85f0a6eb86160a0761f3fb32b4d46a48ef9587","e1061837f89e883ac25f101dff02cbcea7630ac355ae61029f575739021bfabf","83f6b8fb43af3f8cf1d700b306ebdd230c1c7098707151c20f6ab4662e0b5e83","fc84e34e0a3fb8fa5d882152abc5bea709e9d0ec628e0bf9471e0c3eeb2c6867","3fb87366ef6573b5688e598a89ddb64ba994cb61680944b99511884590496330","6fd597bf30d85a0d48ecf08090bd0b70216dfbe3b153d1af94eac9eaa521665c","20e73d635b7dc803361ea4dbfa23c451fc83aa9d18111310c38f1a247c81588d"],"positive":8,"negative":0},{"id":"678bbc13c0c45b681f6f444522f48713595a492f6c578ba7075b19f61a553a53","roles":["adjust","prepare","combine","verify"],"domains":["design"],"receipts":["1c45ff9a81f5614192f50471cf7c42cac9d240d7698309e21b9477938e09eb94","d1850cd2b054f6511d161f8f3f85f0a6eb86160a0761f3fb32b4d46a48ef9587","e1061837f89e883ac25f101dff02cbcea7630ac355ae61029f575739021bfabf","83f6b8fb43af3f8cf1d700b306ebdd230c1c7098707151c20f6ab4662e0b5e83","fc84e34e0a3fb8fa5d882152abc5bea709e9d0ec628e0bf9471e0c3eeb2c6867","3fb87366ef6573b5688e598a89ddb64ba994cb61680944b99511884590496330","6fd597bf30d85a0d48ecf08090bd0b70216dfbe3b153d1af94eac9eaa521665c","20e73d635b7dc803361ea4dbfa23c451fc83aa9d18111310c38f1a247c81588d"],"positive":8,"negative":0}],"verifiedFeedback":24},"planningR24":{"records":[{"profile":"small/single/free/short/tight","macro":"03623bbd5f7f7b4d486d57858e1eafb4ceccede1f35319f22d26d479ed83f80e","n":24,"fail":0,"baseCost":1265,"macroCost":288,"receipts":["14b0d7502abbd1572f42c3e25f10484f57081a8e00af66586f5b41fdf94a7603","af6a2f625bb9a7ad5c400da66c7d54a7cf4d354f52671b1b5e4d68398c5e304e","4d8a4c8c083d2f4d38c57a078bd81c5455c95bdf8d37792e3f6ef9fa98e965a0","23f6ec5ee8d9f971c6e66385fc909bc161bb4a61f545a9fa0bb504148a5a4f06","30952abbc1ae46da63de2583df42752e1113a218172ca6f5276e83b1d39b4a5c","e5c4292be0c43f4786c8452b2b13d44ce580c952d41d2c7e9200a8d3e3807523","6148efe17b52d80022a29aa12bc4d80a0445dc2ede56175a157d863839bb5058","e2fa5bbcfa449f6f2a91d644a9a2b03056bf992884ace894f3bd153d56ae48e7","92969d1ba042bc3b5aebf2c9eca06455a247d0fcea4d1d94ebc342e018dbe75f","087d6a06f1588f6ce26b3cf4a984354a5c6aa44f10ab5152824d53ab91b26d50","4d94ec5f30546d67ce394f16dc2561795ed7961922d67a64d522e578fde6dc88","8033c97a030cc4adc53b6734066acb60ce44a59c477b416d2608decbe293fb0a","2517fec886ade622202b30ff619f4b495ab694e67bbcd8aeb6e7bbbc557b59bf","960e3036d788e7a2e11266800cbcb511274609c53dc3b2851e9b86f77228812c","11c78276cf2f7cbb99b47030308c35fafa6ee67f6c1220b050aaa813eeb4a2ae","e99598cc0be1715f50e077d6c148a8fcad5581bc81a73e8ec47ae4bb12fde2e6","a5a9f9058f4b371d8135b7159e371b1f10faa591a4ade0cda7bcbebfa786ec4c","dee9f838c2335cedf56b4b47b086b4e3c8302b21bb6b39b4c76018df16e68459","d1bf1669ebcce61b4aa01fe4515e7c07834b1dab2d831c2cad092194a6c83f79","606a2643584ebdbc0fb9c731077e95c33e33dfb55d2cfcd7ca071934493a0178","cec5b3683eb7993353b5799aea03adc33c44f1a10bfad1518b83ba0fa4460bed","18c12ec1255e3a2f3ee22362f935acf83605ac418f4b1d3d031692dbd9bafe12","0e55354b2ad045c08917696510fb36466f0becb94aae5d64ea87faecb5d65896","7c4140c832e9d59a462d5003b3e3c18d000fcfceca420b96e3eebe4bb7d36f2d"]},{"profile":"wide/single/guarded/long/tight","macro":"03623bbd5f7f7b4d486d57858e1eafb4ceccede1f35319f22d26d479ed83f80e","n":12,"fail":0,"baseCost":552,"macroCost":96,"receipts":["c9dc74b8484e3600afc0bfc062d49cf6e16e0443c8b1b43265ed33d25bbfb839","5a46bea8242440dda013158a2acdbd80f72b322ce992a9cf9a45d19f0fb9f02e","89bbf3f3c4fb8cb5dac6a245df849007f1f266e3529365950002ebffc9146e09","b738b68f6407caebbe9aa707a6aeb47504fdb03dc43c74b4734122889bfb5bb6","69c3f74ead7ce82c4ea1f6494858568c51b440f7bed526798bc6e5167889aa1f","dff2adcee0c0842028a5e8b326c9501df948227325bf79c2dc157fd2e7f425e2","a3a6da2305a0454470ead2378bd54c996f7412ca080e6990e911f6bcd239022b","9f6c4ac4e741e60615174d875704deecad69fa574ca4ace1da083e93531c125f","07e6433819e4b967119a98646839079f16e294a58e89daf13da21454b164c6c6","8c879635468ef5987e68d76627a270393b344d684bec69d1239a3615bf5d268b","a6d40c49cce68d9e8377e4a3365202ee8d83ea5119b99b74c4ff92162f25f641","7e95f556264ece9c8fc09940d9118ea6e7993551ab1a3a693e8c54003ba436d9"]},{"profile":"small/single/free/short/roomy","macro":"03623bbd5f7f7b4d486d57858e1eafb4ceccede1f35319f22d26d479ed83f80e","n":24,"fail":0,"baseCost":1265,"macroCost":288,"receipts":["c7565ef0bc32227220ef73ce3b6902f9cffa8ca13c8d922826a0d1caa41662cb","817f9e5ae5704b5d97f3379728e94c0284ccb90d5e89824bf613544838ee6260","b792d381a0d463ea1afb5d2fab67b838d7c1598e4c94f6c84f596c47ab5fe4ff","e4df45801aece549ed013d6c6095089ffa402761f816b2ccb808b4343bb4bcc8","1919c3255ab7853a4051fd6994cda0dac35eda3fee4e55c6cffeb27fe6ca98a4","9edb058073a272d5ce6a5cecbc1c0a4e18d07866089957e9adab147fb57e6ed2","c0492ade2c279a0b5e5150c41c40663f100de4f5a86a0460d0cff987cca05174","40fb42badbdb964e6d78dd487b1ac1d54d14e67b857bd8bed1821aba0a0b0fc1","38a7ddf46e12f27733810488eb0a9ad50ec63d4b801053ac5ce62912c6733860","0bb4efe28ee8d75ffc9e3909577c7fc629298d82c18e59d7be15805347d45a75","600947a41b92a0a19c70093868bdf3126e02f102ca46ae942829072750fb286e","ebdd609489f9281729c401de75fd68c7852d03b0d5f60c3c9bde25882a655fd2","dcedb6a767723b11dd4abbd6ab23dee9740c578eec207f955ad94c9e0abb4e6e","46b3b74f192d16120f1855bc79651bc16855f528a869f543d01d6d7132183b37","dc32570065f4e95f7ef95a6171c7fa9175e36631316b000ed0087c93b99709cb","3ef04e5de5856ba06ee6635a5fca22030d747e06927e1a65e980ea717b900c45","c49cad8cbc9a9da24e775f620607c8b54916e37c1668b7fa1ecb8611e0e8ca2e","cf3503934f76484eb304871ec5ac22457b47249f8979b2d3b67eaabc65f4b942","39be92f9fdf1819d5ea88a277200bb0300b3bc75e9475e43cda656b05827fe95","b1453d15568b04ffee92ce9070cb2c9996df222b2d80a517250c17a6f235bdbc","1a5cb73e795e5867af9a07be6d32a99e8828a46875db51f321fdc605e7f2f8c5","28f1fda932c53faa1c058e99539b3dd32f848e215dd66a9150e92d8dc447140f","1f38ebfbee1ffcc014847ef3b96cf00818050c1a524fe8f5971a9959cc58f17a","f8b7da4c44fd5a73b183c8aa9aafc4b92d22ee074aab39eba04874986fe5ef3e"]},{"profile":"wide/single/guarded/long/roomy","macro":"03623bbd5f7f7b4d486d57858e1eafb4ceccede1f35319f22d26d479ed83f80e","n":12,"fail":0,"baseCost":552,"macroCost":96,"receipts":["33655d3ddf5ce90c564593ea525ecf89cc53b8911c13822184c95afd1610b49f","3ca8ff4c45630949a4588465b32e0a523352a24c40c830e85cb9faf6da4a054a","8162abd84a0ccc9485fc4970196f0bd8b5d18f6d81b73af8236a27a32956d0c6","d8380d8ec7b2a87afafc1310529a9978c2c9a8dd6318c58a9cec37edef2b6f0b","2053ea2ca2ff6a2318c61c63593300c76d514a40e68eea37a89fbf7825f14bfe","11e0112baef4506219fef0ecd3adc31306471c6ece15cef24e07add9cfd4ffc0","a0c7aea5488ecc68d08f1b9dc732f3098967751a181d24afc35a92ec05d96949","0c888916a18b433d6a8f2c3c81506364bb2b7738a67a84bdb32213b3dbc347bc","999a0e197e5d969996d4b46db0b244b1c387edab2c792089fcfedd00896aa5d4","e6b8d5a7421a2b8b916d326ecb48cd2d72f97c0b33d9bbcd63dbabfaa2c338a3","a753fedc44fc7f1b7015e0f0b0fa32ce0e92285b6f55d5328f52b0547c037029","e32062663efc996969af63feb92435c25aa9a6c83b90c717ed92828aaa56e7f7"]}]}};

root.NeurobicaCainNative={planner:load('R24/engine/planner.js'),Graph:load('R17/motores/grafo_aprendizado.js'),lab:load('R17/motores/laboratory.js'),ReceiverNeural:load('receiver-neural.cjs').ReceiverNeural,sha256,calibration};
})(globalThis);

