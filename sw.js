/* UK "Светлый" — кэш оболочки заявки. Файл статичный: версии не содержит.
   [26.12.2026] network-first: navigate всегда берём из сети (свежая сборка), кэш — только офлайн-фолбэк.
   Причина: APK застревал на сломанной сборке 870 (кэш отдаётся до фонового обновления). */
var SHELL='uk1-shell';
self.addEventListener('install',function(e){ self.skipWaiting(); });
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==SHELL;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
function keyOf(url){
  try{var u=new URL(url);u.search='';return u.href;}catch(_){return url;}
}
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(!req||req.mode!=='navigate')return;
  var u;try{u=new URL(req.url);}catch(_){return;}
  if(u.origin!==location.origin)return;
  var key=keyOf(req.url);
  e.respondWith(caches.open(SHELL).then(function(c){
    return fetch(req).then(function(res){
      if(res&&res.ok){c.put(key,res.clone());}
      return res;
    }).catch(function(){
      return c.match(key,{ignoreSearch:true}).then(function(hit){
        return hit||Response.error();
      });
    });
  }).catch(function(){return fetch(req).catch(function(){return Response.error();});}));
});
