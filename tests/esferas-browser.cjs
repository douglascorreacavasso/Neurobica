// Teste de navegador real (Chromium), com emulação de celular.
// Na raiz: npm install --no-save playwright && npx playwright install chromium
// Depois: node tests/esferas-browser.cjs
// Capturas ficam em tests/resultado-browser/ (não são publicadas automaticamente).
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const output=path.join(__dirname,'resultado-browser');
const types={'index.html':'text/html; charset=utf-8','sw.js':'text/javascript','manifest.webmanifest':'application/manifest+json','icone-192.png':'image/png','icone-512.png':'image/png','icone-maskable-512.png':'image/png'};
const server=http.createServer((req,res)=>{
 const p=(req.url||'/').split('?')[0].replace(/^\//,'')||'index.html';
 if(!Object.hasOwn(types,p)){res.writeHead(404);return res.end();}
 fs.readFile(path.join(root,p),(err,buf)=>{if(err){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':types[p]});res.end(buf);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true});
 fs.mkdirSync(output,{recursive:true});
 const results=[];
 try{
  for(const [width,height,mobile] of [[320,568,true],[390,844,true],[844,390,true],[1280,720,false]]){
   const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block'});
   try{
    await ctx.addInitScript(()=>{try{localStorage.setItem('neurobica_prototipo_v1',JSON.stringify({perfis:{andantes:{d:100,n:20,hist:[100],theta:0,nItens:0,ecoN:1}},dias:[],ultimaCat:{}}));}catch(_){}});
    await ctx.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//,r=>r.abort());
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/#andantes');
    await page.locator('#carregando').waitFor({state:'detached',timeout:20000});
    await page.locator('#andantes-comecar').click();
    await page.locator('#preparo .ir').click();
    for(let i=0;i<12&&await page.locator('#tutorial').count();i++)await page.locator('#tutorial .tut-p').click();
    await page.locator('#palco-andantes .andantes button').first().waitFor({timeout:15000});
    await page.waitForTimeout(250);
    const g=await page.locator('#palco-andantes .andantes').evaluate(el=>{
      const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
      const bounds=rect(el),header=rect(el.querySelector('.alvo-topo'));
      return {bounds,header,balls:[...el.querySelectorAll('button[data-cel]')].map(rect),target:el.querySelector('.alvo-topo b').textContent};
    });
    assert.equal(g.balls.length,15);
    for(const b of g.balls){assert(b.left>=g.bounds.left-1&&b.right<=g.bounds.right+1&&b.top>=g.bounds.top-1&&b.bottom<=g.bounds.bottom+1,'esfera cortada');assert(b.top>=g.header.bottom-1,'esfera sobre o cabeçalho');}
    for(let i=0;i<g.balls.length;i++)for(let j=i+1;j<g.balls.length;j++){const a=g.balls[i],b=g.balls[j];assert(Math.hypot(a.left+a.width/2-b.left-b.width/2,a.top+a.height/2-b.top-b.height/2)>=(a.width+b.width)/2-1,'sobreposição');}
    await page.screenshot({path:path.join(output,width+'x'+height+'-partida.png'),fullPage:true});
    await page.locator('#pausa-foco').click();
    await page.locator('#palco-andantes .pausa-ov').waitFor();
    const before=await page.locator('#palco-andantes .ens-prog').textContent();
    await page.waitForTimeout(3400);
    assert.equal(await page.locator('#palco-andantes .ens-prog').textContent(),before,'rodada mudou durante pausa');
    await page.locator('#palco-andantes .pausa-ov .p-ok').click();
    await page.locator('#palco-andantes .pausa-ov').waitFor({state:'detached'});
    await page.waitForTimeout(200);
    assert.equal(await page.locator('#palco-andantes .ens-prog').textContent(),before,'pausa penalizou jogador');
    const diagnostics=await page.evaluate(()=>window.neurobicaEsferasDiagnostico());
    assert.equal(diagnostics.modelos,10);
    assert.equal(diagnostics.precarregamento.parcial,false);
    assert.deepEqual(errors,[]);
    results.push({width,height,mobile,esferas:g.balls.length,diagnostics});
   }finally{await ctx.close();}
  }
  fs.writeFileSync(path.join(output,'relatorio.json'),JSON.stringify(results,null,2));
  console.log(JSON.stringify(results,null,2));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
