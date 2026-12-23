var CACHE = 'wk-v10';
var SHELL = ['./','index.html','admin.html','assets/style.css','assets/theme.css','assets/app.js','assets/config.js','assets/admin.js','data.json','manifest.json','manifest-admin.json','icon-192.png','icon-512.png','icon-180.png','favicon-32.png','favicon-64.png','logo.png'];
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(SHELL.map(function(u){ return c.add(new Request(u,{cache:'reload'})).catch(function(){}); }));
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.map(function(k){ if(k!==CACHE) return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  /* بيانات حيّة من الخدمة: الشبكة فقط */
  if(url.hostname.indexOf('script.google.com') > -1) return;
  /* الصور: من الكاش الأول */
  if(req.destination === 'image' || /\/img\//.test(url.pathname)){
    e.respondWith(caches.match(req).then(function(hit){
      return hit || fetch(req).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
        return res;
      }).catch(function(){ return hit; });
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
  /* باقي الملفات: الشبكة الأول مع رجوع للكاش */
  e.respondWith(fetch(req).then(function(res){
    var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put(req,copy); });
    return res;
  }).catch(function(){ return caches.match(req).then(function(h){ return h || caches.match('index.html'); }); }));
});
