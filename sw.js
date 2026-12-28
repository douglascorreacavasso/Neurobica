/* Neuróbica: navegação com versão atual, cache offline restrito ao próprio aplicativo. */
var VERSAO = 'neurobica-cain-r24-011';
var ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'icone-maskable-512.png', 'cain-native-bundle.js', 'cain-contas.js'];
var ROTAS = ARQUIVOS.map(function (p) { return new URL(p, self.registration.scope).href; });
var INDEX = new URL('index.html', self.registration.scope).href;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(ARQUIVOS.map(function (p) { return new Request(new URL(p, self.registration.scope), {cache:'reload'}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('neurobica-') === 0 && k !== VERSAO; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
function redeComLimite(req) {
  var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  var timer;
  return Promise.race([
    fetch(req, ctrl ? {cache:'no-cache',signal:ctrl.signal} : {cache:'no-cache'}),
    new Promise(function (_, reject) { timer = setTimeout(function () { if (ctrl) ctrl.abort(); reject(new Error('rede lenta')); }, 2500); })
  ]).finally(function () { clearTimeout(timer); });
}
self.addEventListener('fetch', function (e) {
  var req=e.request, u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==location.origin||u.href.indexOf(self.registration.scope)!==0)return;
  var chave=new URL(u.href);chave.search='';chave.hash='';
  if(req.mode==='navigate'&&(chave.href===INDEX||chave.href===ROTAS[0])){
    e.respondWith(caches.open(VERSAO).then(async function(c){
      try {
        var resp=await redeComLimite(req);
        if(!resp.ok)throw new Error('HTTP '+resp.status);
        try { await c.put(INDEX,resp.clone()); } catch (_) {}
        return resp;
      } catch (_) {
        return (await c.match(INDEX)) || (await c.match(ROTAS[0])) || new Response('Neuróbica indisponível offline. Abra uma vez com internet.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    }));
    return;
  }
  if(ROTAS.indexOf(chave.href)<0)return;
  e.respondWith(caches.open(VERSAO).then(async function(c){
    var local=await c.match(chave.href);if(local)return local;
    var resp=await fetch(req);
    if(resp.ok){try{await c.put(chave.href,resp.clone());}catch(_){}}
    return resp;
  }));
});
