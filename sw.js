/* UK "Светлый" — кэш оболочки заявки. Файл статичный: версии не содержит, при новых сборках не меняется. [21.12.2026] дроссель фоновой подкачки кэша 6 ч → 15 мин, чтобы работники не сидели на устаревшей оболочке после релиза. */
var SHELL='uk1-shell';
var META='uk1-meta';
var THROTTLE=15*60*1000;
self.addEventListener('install',function(e){ self.skipWaiting(); });
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==SHELL&&k!==META;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
function keyOf(url){
  try{var u=new URL(url);u.search='';return u.href;}catch(_){return url;}
}
function metaGet(){
  return caches.open(META).then(function(mc){return mc.match('t').then(function(r){return r?Number(r.text()||'0'):0;});});
}
function metaSet(c,v){
  return caches.open(META).then(function(mc){return mc.put('t',new Response(String(v)));});
}
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(!req||req.mode!=='navigate')return;
  var u;try{u=new URL(req.url);}catch(_){return;}
  if(u.origin!==location.origin)return;
  var hasV=/(^|[?&])v=/.test(u.search);
  var key=keyOf(req.url);
  e.respondWith(caches.open(SHELL).then(function(c){
    return c.match(key,{ignoreSearch:true}).then(function(hit){
      var net=function(){
        return fetch(req).then(function(res){
          if(res&&res.ok){c.put(key,res.clone());metaSet(c,Date.now());}
          return res;
        }).catch(function(){return hit||Response.error();});
      };
      if(!hit)return net();
      if(hasV){metaSet(c,Date.now());return net();}
      return metaGet().then(function(t){
        if(Date.now()-t>THROTTLE){metaSet(c,Date.now());e.waitUntil(net().catch(function(){}));}
        return hit;
      });
    });
  }).catch(function(){return fetch(req).catch(function(){return Response.error();});}));
});
