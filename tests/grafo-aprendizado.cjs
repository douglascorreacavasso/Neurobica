/* Grafo de aprendizado no navegador: registrar, reabrir, sugerir e exportar para o MNEMOS.
   Uso: node tests/grafo-aprendizado.cjs   (precisa do pacote playwright e do Chromium) */
const {chromium}=require('playwright');const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
(async()=>{
  const raiz=path.join(__dirname,'..');
  const srv=http.createServer((q,r)=>{const f=path.join(raiz,q.url==='/'?'index.html':q.url.split('?')[0].slice(1));
    if(!fs.existsSync(f)){r.writeHead(404);return r.end();}
    r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.js')?'application/javascript':'application/octet-stream'});r.end(fs.readFileSync(f));});
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const b=await chromium.launch();
  try{
    const p=await b.newPage(),erros=[];p.on('pageerror',e=>erros.push(e.message));
    const url='http://127.0.0.1:'+srv.address().port+'/';
    await p.goto(url);
    await p.evaluate(()=>{const G=neurobicaGrafo,[a,b]=G.jogos();
      const jogar=(j,oks)=>{G.rodada(j,oks);document.getElementById('resultado')?.remove();};
      jogar(a,[1,1,1,1]);jogar(b,[0,0,1,0]);jogar(a,[1,1,1,1]);});
    await p.reload();
    const r=await p.evaluate(()=>{const [a,b]=neurobicaGrafo.jogos();neurobicaGrafo.resumo();
      return {a,b,s:neurobicaGrafo.sugerir(),e:neurobicaGrafo.exportarMnemos(),t:document.getElementById('resumo-sugestao').textContent};});
    assert.equal(r.e.length,3);assert.deepEqual(r.e.map(x=>x.y),[true,false,true]);
    assert.equal(r.e[1].x.origem,r.a);
    ['project','task','schema_id','x','y','event_id','source'].forEach(k=>assert.ok(k in r.e[0]));
    assert.equal(r.s[0].jogo,r.b,'o exercício com mais erro vem primeiro');
    assert.match(r.t,/Vale treinar mais/);
    const z=await p.evaluate(()=>{document.getElementById('zerar-sim').click();return neurobicaGrafo.exportarMnemos().length;});
    assert.equal(z,0,'apagar o progresso apaga o grafo');
    assert.deepEqual(erros,[]);
    console.log('grafo de aprendizado: ok');
  }finally{await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exit(1);});
