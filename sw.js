/* Guarda o Neuróbica no aparelho para jogar sem internet (GitHub Pages ou servidor local). Gerado por ferramentas\publicar_github.py. */
var VERSAO = 'neurobica-d57fa74704';
var ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icone.svg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSAO; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(function (r) {
    var rede = fetch(e.request).then(function (resp) { if (resp && resp.ok) { var cp = resp.clone(); caches.open(VERSAO).then(function (c) { c.put(e.request, cp); }); } return resp; }).catch(function () { return r; });
    return r || rede;
  }));
});
