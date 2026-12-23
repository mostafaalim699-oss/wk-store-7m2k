(function(){
  var S = window.SHOP || {};
  var state = { data:null, cat:'الكل', q:'', cart:load('wk_cart_v1',{}), cur:null, qty:1, mode:'delivery' };
  var $ = function(s,r){ return (r||document).querySelector(s); };
  function load(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)); return v||d; }catch(e){ return d; } }
  function save(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function money(n){ return n==null? '': '\u2066'+n.toLocaleString('en-US')+' ج.م\u2069'; }
  /* ---------- عروض ---------- */
  function todayStr(){ var d=new Date(); var m=d.getMonth()+1, day=d.getDate(); return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(day<10?'0':'')+day; }
  function offerList(){ var s=(state.data&&state.data.shop)||{}; return (s.offers||[]).filter(function(o){return o && o.name;}); }
  function liveOffer(){
    var t=todayStr();
    var list=offerList().filter(function(o){ return o.on!==0 && o.from && o.to && o.from<=t && t<=o.to; });
    list.sort(function(x,y){ return (y.pct||0)-(x.pct||0); });
    return list[0]||null;
  }
  function inOffer(p, off){
    if(!off) return false;
    if(off.ids && off.ids.length && off.ids.indexOf(p.id)>-1) return true;
    if(off.cats && off.cats.length && off.cats.indexOf(p.c)>-1) return true;
    return false;
  }
  function effPrice(p, off){
    if(!off || !off.pct || p.p==null || !inOffer(p,off)) return {now:p.p, was:null};
    var n=Math.round((p.p*(100-off.pct)/100)/5)*5;
    if(n>=p.p) return {now:p.p, was:null};
    return {now:n, was:p.p};
  }
  function priceHtml(p, off){
    var e=effPrice(p,off);
    if(e.now==null) return '<span class="ask">اسأل عن السعر</span>';
    if(e.was==null) return money(e.now)+' <small>قطاعي</small>';
    return '<s class="was">'+money(e.was)+'</s> '+money(e.now)+' <small>عرض</small>';
  }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function toast(m){ var t=$('#toast'); t.textContent=m; t.classList.add('on'); clearTimeout(t._t); t._t=setTimeout(function(){t.classList.remove('on')},1800); }

  /* ---------- history: كل شيت بياخد خطوة واحدة بس ---------- */
  function pushStep(kind){ try{ history.pushState({wk:kind}, ''); }catch(e){} }
  function closeAll(){ document.querySelectorAll('.sheet.on').forEach(function(s){ s.classList.remove('on'); }); $('#viewer').classList.remove('on'); document.body.style.overflow=''; }
  function backOrClose(){ if(history.state && history.state.wk){ history.back(); } else { closeAll(); } }
  window.addEventListener('popstate', function(){ closeAll(); });
  function openSheet(sel, kind){ closeAll(); $(sel).classList.add('on'); document.body.style.overflow='hidden'; pushStep(kind); }

  /* ---------- data ---------- */
  function loadData(){
    var base = fetch('data.json',{cache:'no-store'}).then(function(r){return r.json()}).catch(function(){ return load('wk_data_v1',null); });
    base.then(function(d){ if(d&&d.products&&d.products.length){ state.data=d; render(); paintCart(); renderSocial(d.shop); } }).catch(function(){});
    var url = (S.cloud ? S.cloud + (S.cloud.indexOf('?')>-1?'&':'?') + 'action=data' : '');
    if(!url) return base;
    return fetch(url,{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); })
      .then(function(d){ if(!d||!d.products||!d.products.length) throw 0; save('wk_data_v1',d); return d; })
      .catch(function(){ return base; });
  }


  function renderSocial(shop){
    var soc = (shop && shop.social) || S.social || {};
    var wa = (shop && shop.wa) || S.wa || '';
    var map = {
      facebook: soc.facebook,
      tiktok: soc.tiktok,
      instagram: soc.instagram,
      whatsapp: wa ? ('https://wa.me/'+wa) : ''
    };
    /* الأربعة ظاهرين دايماً: اللي لينكه فاضي بيقول «قريبًا» */
    document.querySelectorAll('#socialRow [data-soc]').forEach(function(el){
      var u = String(map[el.getAttribute('data-soc')] || '').trim();
      el.hidden = false;
      if(u){
        el.href = u; el.target = '_blank'; el.setAttribute('rel','noopener');
        el.dataset.soon = ''; el.removeAttribute('aria-disabled');
      } else {
        el.removeAttribute('href'); el.dataset.soon = '1'; el.setAttribute('aria-disabled','true');
      }
    });
    var row = document.getElementById('socialRow');
    if(row) row.hidden = false;
  }

  /* ---------- render ---------- */
  function chips(){
    var off=liveOffer();
    var c = ['الكل'].concat(off?['__offer__']:[]).concat(state.data.cats||[]);
    $('#chips').innerHTML = c.map(function(x){
      var label = x==='__offer__' ? 'العروض' : x;
      return '<button class="chip'+(x===state.cat?' on':'')+(x==='__offer__'?' off':'')+'" data-cat="'+esc(x)+'">'+esc(label)+'</button>';
    }).join('');
  }
  function filtered(){
    var q = state.q.trim();
    var off=liveOffer();
    return state.data.products.filter(function(p){
      if(state.cat==='__offer__'){ if(!inOffer(p,off)) return false; }
      else if(state.cat!=='الكل' && p.c!==state.cat) return false;
      if(q && (p.n+' '+p.c).indexOf(q)<0) return false;
      return true;
    });
  }
  function grid(){
    var list = filtered();
    if(!list.length){ $('#grid').innerHTML = '<div class="empty" style="grid-column:1/-1"><div class="big">🔍</div>مفيش نتايج للبحث ده</div>'; return; }
    $('#grid').innerHTML = list.map(function(p){
      var has = !!(p.ph&&p.ph[0]);
      var ph;
      if(has){
        ph = '<img loading="lazy" src="'+esc(p.ph[0])+'" alt="'+esc(p.n)+'">';
        if(p.ph.length>1) ph += '<span class="cnt">'+p.ph.length+' صور</span>';
      } else {
        ph = '<img class="mk" src="logo.png" alt=""><span class="pxt">الصورة قريبًا</span>';
      }
      var pr = priceHtml(p, liveOffer());
      return '<article class="card" data-id="'+esc(p.id)+'">'
        + '<div class="ph'+(has?'':' phx')+'">'+ph+'</div>'
        + '<div class="body"><div class="nm">'+esc(p.n)+'</div><div class="ct">'+esc(p.c)+'</div>'
        + '<div class="row"><div class="pr">'+pr+'</div><button class="add" data-add="'+esc(p.id)+'" aria-label="أضف">+</button></div>'
        + '</div></article>';
    }).join('');
  }
  function offerImgs(o){ if(!o) return []; if(o.imgs&&o.imgs.length) return o.imgs.slice(); return o.img?[o.img]:[]; }
  var obTimer=null, obPaused=0, obIdx=0, obIO=null, obTr=null, obN=0, obSeen=false;
  function obStop(){ if(obTimer){ clearInterval(obTimer); obTimer=null; } }
  function obPause(ms){ obPaused=Date.now()+(ms||3500); }
  function obIdxNow(tr){ return Math.round(Math.abs(tr.scrollLeft)/Math.max(1,tr.clientWidth)); }
  /* التمرير بيتم جوه الشريط نفسه بس — ممنوع نلمس سكرول الصفحة */
  function obGo(tr, i, n){
    if(!tr||!n) return;
    i=((i%n)+n)%n;
    var x=-i*tr.clientWidth;
    try{ tr.scrollTo({left:x, behavior:'smooth'}); }catch(e){ tr.scrollLeft=x; }
    obIdx=i;
    var dots=tr.parentNode.querySelectorAll('.obdots i');
    for(var k=0;k<dots.length;k++) dots[k].className=(k===i?'on':'');
  }
  function obStart(tr, n){
    obTr=tr; obN=n;
    obStop();
    if(!n || n<2) return;
    obTimer=setInterval(function(){
      if(Date.now()<obPaused) return;
      if(document.hidden) return;
      if(!obSeen) return;
      obGo(tr, obIdx+1, n);
    }, 3500);
  }
  /* المؤقت بيقف لما البانر يخرج من الشاشة ويرجع لما يرجع */
  function obWatch(el, tr, n){
    if(obIO){ obIO.disconnect(); obIO=null; }
    obSeen=true;
    if(!('IntersectionObserver' in window)) return;
    obIO=new IntersectionObserver(function(ents){
      for(var i=0;i<ents.length;i++){
        var e=ents[i];
        if(e.isIntersecting){ obSeen=true; obPause(1200); obStart(tr,n); }
        else { obSeen=false; obStop(); }
      }
    },{threshold:0.12});
    obIO.observe(el);
  }
  function renderBanner(){
    var el=document.getElementById('offerBanner'); if(!el) return;
    var off=liveOffer();
    if(!off){ obStop(); el.hidden=true; el.innerHTML=''; return; }
    var imgs=offerImgs(off);
    var body='<div class="obfoot"><button class="obbtn" data-offer>شوف العروض</button></div>';
    if(!imgs.length){ el.className='offer'; el.innerHTML=body; el.hidden=false; obStop(); return; }
    var slides=imgs.map(function(src,i){
      return '<div class="obslide" data-slide="'+i+'"><div class="obfit">'
        + '<img '+(i?'loading="lazy"':'')+' src="'+esc(src)+'" alt="'+esc(off.name)+'">'
        + '</div></div>';
    }).join('');
    var dots=imgs.length>1 ? '<div class="obdots">'+imgs.map(function(_,i){return '<i'+(i===0?' class="on"':'')+'></i>'}).join('')+'</div>' : '';
    el.className='offer has';
    el.innerHTML='<div class="obwrap"><div class="obtrack" id="obTrack">'+slides+'</div>'+dots+'</div>'+body;
    el.hidden=false;
    var tr=document.getElementById('obTrack');
    obIdx=0;
    if(imgs.length>1){
      obStart(tr, imgs.length);
      obWatch(el, tr, imgs.length);
      tr.addEventListener('scroll', function(){ obPause(3500); }, {passive:true});
      ['touchstart','pointerdown'].forEach(function(ev){
        tr.addEventListener(ev, function(){ obPause(6000); obStop(); }, {passive:true});
      });
      ['touchend','pointerup','pointercancel'].forEach(function(ev){
        tr.addEventListener(ev, function(){
          obPause(3500);
          var i=obIdxNow(tr);
          obGo(tr, i, imgs.length);
          obStart(tr, imgs.length);
        }, {passive:true});
      });
      tr.addEventListener('click', function(e){
        var sl=e.target.closest('.obslide'); if(!sl) return;
        var i=+sl.dataset.slide;
        if(i!==obIdxNow(tr)) return;
        state.cat='__offer__'; render();
        var g=document.getElementById('chips'); if(g) g.scrollIntoView({block:'center',behavior:'smooth'});
      });
    } else {
      el.querySelector('.obwrap').addEventListener('click', function(){
        state.cat='__offer__'; render();
        var g=document.getElementById('chips'); if(g) g.scrollIntoView({block:'center',behavior:'smooth'});
      });
    }
  }
  function render(){ renderBanner(); chips(); grid(); }

  /* ---------- product ---------- */
  function openProduct(id){
    var p = state.data.products.filter(function(x){return x.id===id})[0];
    if(!p) return;
    state.cur = p; state.qty = 1;
    $('#pTitle').textContent = p.n;
    var imgs = (p.ph||[]).map(function(src,i){ return '<img src="'+esc(src)+'" alt="'+esc(p.n)+' '+(i+1)+'" data-zoom="'+i+'">'; }).join('');
    if(!imgs) imgs = '<div class="phx in"><img class="mk" src="logo.png" alt=""><span class="pxt">الصورة قريبًا</span></div>';
    var dots = (p.ph||[]).length>1 ? '<div class="dots">'+(p.ph.map(function(_,i){return '<i class="'+(i===0?'on':'')+'"></i>'}).join(''))+'</div>' : '';
    $('#pBody').innerHTML =
      '<div class="gal"><div class="tr" id="galTr">'+imgs+'</div>'+dots+'</div>'
      + '<div class="pinfo"><h2>'+esc(p.n)+'</h2><div class="cat">'+esc(p.c)+'</div>'
      + '<div class="price">'+(p.p!=null? priceHtml(p, liveOffer()) : 'اسأل عن السعر')+'</div>'
      + '<div class="desc">'+esc(p.d||'')+'</div>'
      + '<div class="qty"><button id="qMinus">−</button><span id="qNum">1</span><button id="qPlus">+</button></div></div>';
    openSheet('#prodSheet','product');
    var tr = $('#galTr');
    if(tr) tr.addEventListener('scroll', function(){
      var i = Math.round(tr.scrollLeft / tr.clientWidth);
      document.querySelectorAll('#pBody .dots i').forEach(function(d,j){ d.classList.toggle('on', j===i); });
    });
    $('#qMinus').onclick = function(){ if(state.qty>1){state.qty--; $('#qNum').textContent=state.qty;} };
    $('#qPlus').onclick = function(){ state.qty++; $('#qNum').textContent=state.qty; };
    document.querySelectorAll('#galTr img').forEach(function(im){
      im.onclick = function(){ openViewer(im.getAttribute('src'), (p.ph||[]).indexOf(im.getAttribute('src'))); };
    });
  }
  function openViewer(src, i){
    $('#vImg').src = src;
    $('#viewer').classList.add('on');
    $('#viewer').dataset.idx = i||0;
    $('#viewer').dataset.ph = JSON.stringify((state.cur&&state.cur.ph)||[]);
    document.body.style.overflow='hidden';
  }
  function closeViewer(){ $('#viewer').classList.remove('on'); if(!document.querySelector('.sheet.on')) document.body.style.overflow=''; }

  /* ---------- cart ---------- */
  function addToCart(id, q){
    var p = state.data.products.filter(function(x){return x.id===id})[0]; if(!p) return;
    state.cart[id] = (state.cart[id]||0) + (q||1);
    save('wk_cart_v1', state.cart); paintCart(); toast('تمت الإضافة للسلة ✓');
  }
  function cartItems(){
    return Object.keys(state.cart).map(function(id){
      var p = state.data.products.filter(function(x){return x.id===id})[0];
      return p ? {p:p, q:state.cart[id]} : null;
    }).filter(Boolean);
  }
  function cartTotal(){ var off=liveOffer(); return cartItems().reduce(function(s,i){ return s + (effPrice(i.p,off).now||0)*i.q; },0); }
  function paintCart(){
    var items = cartItems(), n = items.reduce(function(s,i){return s+i.q},0);
    $('#cartCount').hidden = !n; $('#cartCount').textContent = n;
    $('#fab').classList.toggle('on', n>0); $('#fabCount').textContent = n;
    var hasAsk = items.some(function(i){ return i.p.p==null; });
    $('#cartBody').innerHTML = items.length ? items.map(function(i){
      var th = (i.p.ph&&i.p.ph[0]) ? '<img src="'+esc(i.p.ph[0])+'" alt="">' : '<img class="mk" src="logo.png" alt="">';
      var e=effPrice(i.p, liveOffer());
      var phtml = (e.now==null) ? 'اسأل عن السعر' : (e.was!=null ? '<s class="was">'+money(e.was)+'</s> '+money(e.now) : money(e.now));
      return '<div class="citem">'+th
        + '<div><div class="n">'+esc(i.p.n)+'</div><div class="p">'+phtml+'</div></div>'
        + '<div class="sp"></div>'
        + '<div class="qmini"><button data-m="'+esc(i.p.id)+'">−</button><b>'+i.q+'</b><button data-p="'+esc(i.p.id)+'">+</button></div></div>';
    }).join('') : '<div class="empty"><div class="big">🛒</div>السلة فاضية<br>اختاري قطعة وابدئي</div>';
    var total = cartTotal();
    $('#checkoutArea').innerHTML = items.length ? (
      '<div class="sum"><div class="ln"><span>الإجمالي</span><span>'+money(total)+(hasAsk?' +':'')+'</span></div>'
      + (hasAsk?'<div class="ln" style="font-size:11.5px;color:#96733f">في قطع بسعرها بيتحدد على واتساب</div>':'')
      + '<div class="ln tot"><span>المطلوب</span><span>'+money(total)+'</span></div></div>'
      + '<div class="seg"><button data-mode="delivery" class="'+(state.mode==='delivery'?'on':'')+'">توصيل</button>'
      + '<button data-mode="pickup" class="'+(state.mode==='pickup'?'on':'')+'">استلام من المحل</button></div>'
      + '<div class="fields">'
      + '<input id="cName" placeholder="الاسم" autocomplete="name">'
      + '<input id="cPhone" placeholder="رقم الموبايل" inputmode="tel" autocomplete="tel">'
      + (state.mode==='delivery' ? '<input id="cAddr" placeholder="العنوان بالتفصيل">' : '<div style="font-size:12.5px;color:#8b8175;padding:4px 2px">الاستلام من: '+esc(S.addr)+'</div>')
      + '<textarea id="cNote" rows="2" placeholder="ملاحظات (اختياري)"></textarea>'
      + '</div>'
      + '<div class="pbar"><button class="btn gold" id="sendOrder" style="flex:1">إتمام الطلب على واتساب</button></div>'
    ) : '';
    var send = $('#sendOrder');
    if(send) send.onclick = sendOrder;
  }
  function sendOrder(){
    var items = cartItems(); if(!items.length) return;
    var name = ($('#cName')||{}).value || '';
    var phone = ($('#cPhone')||{}).value || '';
    var addr = ($('#cAddr')||{}).value || '';
    var note = ($('#cNote')||{}).value || '';
    if(!name.trim()){ toast('اكتبي الاسم الأول'); $('#cName').focus(); return; }
    if(phone.replace(/\D/g,'').length<8){ toast('رقم الموبايل ناقص'); $('#cPhone').focus(); return; }
    if(state.mode==='delivery' && addr.trim().length<6){ toast('اكتبي العنوان للتوصيل'); $('#cAddr').focus(); return; }
    var L = [];
    L.push('طلب جديد من متجر ' + (S.name||''));
    L.push('----------------------');
    items.forEach(function(i){
      var ee=effPrice(i.p, liveOffer());
      L.push('• '+i.p.n+' × '+i.q+' — '+(ee.now!=null? money(ee.now*i.q) + (ee.was!=null? ' (قبل الخصم '+money(ee.was*i.q)+')' : '') : 'السعر على واتساب'));
    });
    L.push('----------------------');
    L.push('الإجمالي: '+money(cartTotal()));
    L.push('الاستلام: '+(state.mode==='delivery'?'توصيل':'استلام من المحل'));
    L.push('الاسم: '+name.trim());
    L.push('الموبايل: '+phone.trim());
    if(state.mode==='delivery') L.push('العنوان: '+addr.trim());
    if(note.trim()) L.push('ملاحظات: '+note.trim());
    window.open('https://wa.me/'+(S.wa||'')+'?text='+encodeURIComponent(L.join('\n')),'_blank');
  }
  function orderOne(){
    var p = state.cur; if(!p) return;
    var L = ['استفسار/طلب من متجر '+(S.name||''),'----------------------',
      '• '+p.n+' × '+state.qty+' — '+(function(){var e=effPrice(p,liveOffer()); return e.now!=null? money(e.now*state.qty):'السعر على واتساب';})(),
      '----------------------','عايز أطلب القطعة دي'];
    window.open('https://wa.me/'+(S.wa||'')+'?text='+encodeURIComponent(L.join('\n')),'_blank');
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function(e){
    var t = e.target;
    var soc = t.closest('#socialRow [data-soc]');
    if(soc && soc.dataset.soon){ e.preventDefault(); toast('قريبًا'); return; }
    if(t.id==='vClose' || t.id==='viewer'){ closeViewer(); return; }
    if(t.closest('[data-close]')) { backOrClose(); return; }
    if(t.closest('[data-offer]')){ state.cat='__offer__'; render(); var g=document.getElementById('chips'); if(g) g.scrollIntoView({block:'center',behavior:'smooth'}); return; }
    var chip = t.closest('.chip');
    if(chip){ state.cat = chip.dataset.cat; render(); return; }
    var add = t.closest('[data-add]');
    if(add){ e.stopPropagation(); addToCart(add.dataset.add,1); return; }
    var card = t.closest('.card');
    if(card){ openProduct(card.dataset.id); return; }
    var mi = t.closest('[data-m]'), pl = t.closest('[data-p]');
    if(mi){ var id=mi.dataset.m; state.cart[id]--; if(state.cart[id]<=0) delete state.cart[id]; save('wk_cart_v1',state.cart); paintCart(); return; }
    if(pl){ var id2=pl.dataset.p; state.cart[id2]++; save('wk_cart_v1',state.cart); paintCart(); return; }
    var md = t.closest('[data-mode]');
    if(md){ state.mode = md.dataset.mode; paintCart(); return; }
  });
  $('#btnCart').onclick = function(){ paintCart(); openSheet('#cartSheet','cart'); };
  $('#fab').onclick = function(){ paintCart(); openSheet('#cartSheet','cart'); };
  $('#btnSearch').onclick = function(){ var b=$('#searchBox'); b.classList.toggle('on'); if(b.classList.contains('on')) $('#searchInput').focus(); };
  $('#searchInput').addEventListener('input', function(e){ state.q = e.target.value; grid(); });
  $('#pAdd').onclick = function(){ if(state.cur){ addToCart(state.cur.id, state.qty); backOrClose(); } };
  $('#pWa').onclick = orderOne;
  $('#footWa').href = 'https://wa.me/'+(S.wa||'');
  document.addEventListener('keydown', function(e){ if(e.key==='Escape'){ if($('#viewer').classList.contains('on')) closeViewer(); else backOrClose(); } });

  /* ---------- PWA ---------- */
  /* ---------- التحديث الذاتي ---------- */
  var WK_BUILD = (function(){ var m=document.querySelector('meta[name="wk-build"]'); return m?m.content:''; })();
  function wkSeen(){ try{ return localStorage.getItem('wk_seen_v')||''; }catch(e){ return ''; } }
  function wkMark(v){ try{ localStorage.setItem('wk_seen_v', v); }catch(e){} }
  function wkBanner(v){
    var b=$('#updBanner'); if(!b) return;
    b.hidden=false;
    var btn=$('#updBtn');
    if(btn) btn.onclick=function(){ wkMark(v); location.reload(); };
  }
  function wkApplyUpdate(v){
    if(!v) return;
    if(wkSeen()===v) return;
    if(wkSeen()===''){ wkMark(v); return; }   /* أول فتحة: مفيش تحديث مطلوب */
    var sheet=document.querySelector('.sheet.on');
    var ae=document.activeElement;
    var typing=ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName);
    if(sheet || typing){ wkBanner(v); }        /* في نص الطلب: بانر بدل ريلود */
    else { wkMark(v); location.reload(); }      /* ريلود هادي مرة واحدة */
  }
  window.__wkApplyUpdate = wkApplyUpdate;
  if(WK_BUILD && !wkSeen()) wkMark(WK_BUILD);
  if('serviceWorker' in navigator){
    var wkReg=null, wkLastCheck=0;
    function wkCheck(){
      var now=Date.now(); if(now-wkLastCheck<60000) return; wkLastCheck=now;
      try{ if(wkReg) wkReg.update(); }catch(e){}
      fetch('version.json',{cache:'no-store'}).then(function(r){return r.json();}).then(function(j){
        if(j && j.v && WK_BUILD && String(j.v)!==String(WK_BUILD)){ wkApplyUpdate(String(j.v)); }
      }).catch(function(){});
    }
    navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(function(reg){
      wkReg=reg;
      wkCheck();
      if(reg.waiting) wkApplyUpdate((WK_BUILD||''));
      reg.addEventListener('updatefound', function(){
        var nw=reg.installing; if(!nw) return;
        nw.addEventListener('statechange', function(){ if(nw.state==='installed'){ try{ nw.postMessage('SKIP_WAITING'); }catch(e){} } });
      });
    }).catch(function(){});
    navigator.serviceWorker.addEventListener('message', function(e){
      var d=e.data||{};
      if(d.type==='wk-activated' && d.v){ wkApplyUpdate(String(d.v)); }
    });
    var wkCtrlReload=false;
    navigator.serviceWorker.addEventListener('controllerchange', function(){
      if(wkCtrlReload) return; wkCtrlReload=true;
      wkApplyUpdate(WK_BUILD||'');
    });
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) wkCheck(); });
    window.addEventListener('focus', function(){ wkCheck(); });
    window.addEventListener('online', function(){ wkCheck(); });
  }
  var deferredPrompt = null;
  var installBtn = $('#installBtn');
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault(); deferredPrompt = e;
    if(installBtn) installBtn.hidden = false;
  });
  if(installBtn) installBtn.onclick = function(){
    if(!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function(){ deferredPrompt = null; installBtn.hidden = true; });
  };
  window.addEventListener('appinstalled', function(){ if(installBtn) installBtn.hidden = true; });
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if(isIOS && !standalone && $('#iosHint')) $('#iosHint').hidden = false;

  renderSocial((window.SHOP||{}));
  loadData().then(function(d){ state.data = d; render(); paintCart(); renderSocial(d.shop); })
    .catch(function(){ $('#grid').innerHTML='<div class="empty" style="grid-column:1/-1">مش قادر أحمّل المنتجات، جرّبي تحديث الصفحة</div>'; });
})();
