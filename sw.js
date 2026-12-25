var CACHE = 'wk-v124';
var BUILD='142';
var SHELL = ['./','index.html','admin.html','assets/style.css','assets/theme.css','assets/app.js','assets/home.js','assets/home.css','assets/fonts.css','assets/config.js','assets/admin.js','data.json','manifest.json','manifest-admin.json','icon-192.png?v=2','icon-512.png?v=2','icon-180.png?v=2','icon-maskable-512.png?v=2','favicon-32.png','favicon-64.png','logo.png','img/header-home.svg','assets/qr-store.svg','qr-poster.html','offline.html','orders.html','invoice.html','account.html','customers.html','sizes.html','shipping.html','assets/shipping.js','assets/orders.js','assets/invoice.js','assets/pdf-invoice.js','assets/notify.js','assets/account.js','assets/customers.js','assets/install-admin.js','icon-admin-192.png','icon-admin-512.png','icon-admin-180.png','icon-admin-32.png','icon-admin-maskable-512.png'];
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(SHELL.map(function(u){ return c.add(new Request(u,{cache:'reload'})).catch(function(){}); }));
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.map(function(k){ if(k!==CACHE) return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); })
   .then(function(){ return self.clients.matchAll({includeUncontrolled:true, type:'window'}); })
   .then(function(cs){ cs.forEach(function(c){ try{ c.postMessage({type:'wk-activated', v:BUILD}); }catch(err){} }); }));
});
self.addEventListener('message', function(e){
  if(e.data === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== location.origin && url.hostname.indexOf('script.google.com') < 0) return;
  /* بيانات حيّة من الخدمة: الشبكة فقط */
  if(url.hostname.indexOf('script.google.com') > -1) return;
  /* نسخة المتجر: دايماً من الشبكة */
  if(/version\.json/.test(url.pathname)){
    e.respondWith(fetch(req,{cache:'no-store'}).catch(function(){ return new Response('{"v":"'+BUILD+'"}',{headers:{'Content-Type':'application/json'}}); }));
    return;
  }
  /* صفحات الإدارة: من الشبكة دايماً — مفيش نسخة قديمة */
  if(/\/(admin|orders|invoice)\.html$/.test(url.pathname)){
    e.respondWith(fetch(req,{cache:'no-store'}).catch(function(){
      return caches.match('offline.html').then(function(o){ return o || Response.error(); });
    }));
    return;
  }
  /* الصور: من الكاش الأول */
  if(req.destination === 'image' || /\/img\//.test(url.pathname)){
    e.respondWith(caches.match(req).then(function(hit){
      if(hit && hit.ok) return hit;
      return fetch(req).then(function(res){
        if(res && res.ok){ var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put(req, copy); }); }
        return res;
      }).catch(function(){ return hit || Response.error(); });
    }));
    return;
  }
  /* data.json: الشبكة الأول وبعدين الكاش */
  if(/data\.json/.test(url.pathname)){
    e.respondWith(fetch(req,{cache:'no-store'}).then(function(res){
      var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put(req,copy); });
      return res;
    }).catch(function(){ return caches.match(req); }));
    return;
  }
  /* HTML/CSS/JS: الشبكة الأول مع رجوع للكاش */
  e.respondWith(fetch(req,{cache:'no-store'}).then(function(res){
    var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put(req,copy); });
    return res;
  }).catch(function(){
    return caches.match(req).then(function(h){ return h || caches.match('index.html').then(function(i){ return i || caches.match('offline.html'); }); });
  }));
});
