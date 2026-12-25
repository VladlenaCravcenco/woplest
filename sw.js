/* Woplest service worker: кэш оболочки, приложение открывается без сети. */
var V='woplest-__BUILD__';
var SHELL=['/app/','/app/supabase.js','/manifest.webmanifest','/icons/favicon.svg','/icons/icon-192.png',/* assets */,'/icons/icon-512.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(V).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==V}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET')return;
  var u=new URL(r.url);
  if(u.origin!==location.origin)return; /* шрифты и прочее: сеть, без кэша */
  if(r.mode==='navigate'&&u.pathname.indexOf('/app')===0){
    e.respondWith(fetch(r).then(function(res){var c=res.clone();caches.open(V).then(function(k){k.put('/app/',c)});return res}).catch(function(){return caches.match('/app/')}));
    return;
  }
  if(r.mode==='navigate')return; /* лендинг и прочие страницы: всегда из сети */
  e.respondWith(fetch(r).then(function(res){if(res.ok){var c=res.clone();caches.open(V).then(function(k){k.put(r,c)})}return res}).catch(function(){return caches.match(r)}));
});
