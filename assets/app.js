(function(){
  var S = window.SHOP || {};
  var state = { data:null, pricesReady:false, cat:'الكل', q:'', sort:'featured', onlyPhotos:false, price:'all', material:'all', favOnly:false, view:'home', limit:24, fav:load('wk_fav_v1',[]), recent:load('wk_recent_v1',[]), cart:load('wk_cart_v1',{}), cur:null, qty:1, mode:'delivery', cust:load('wk_cust_v1',null), coupon:null, sizes:load('wk_sizes_v1',{}), gov:load('wk_gov_v1','') || 'الإسكندرية', bundle:{}, pay:'cod' };
  var $ = function(s,r){ return (r||document).querySelector(s); };
  state.form = load('wk_form_v1',{});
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
  function freeOver(){ var v=state.data&&state.data.shop&&+state.data.shop.freeDeliveryOver; return v>0?v:1000; }
  function freeShipBlock(total){
    var th=freeOver();
    if(total>=th) return '<div class="freeship ok"><b>توصيلك مجاني ✓</b><span>أوردرك وصل '+money(th)+'</span></div>';
    var remain=th-total, pct=Math.max(4,Math.min(100,Math.round(total/th*100)));
    return '<div class="freeship"><div class="fsl">فاضل <b>'+money(remain)+'</b> وتوصيلك يبقى مجاني</div><div class="shipbar"><i style="width:'+pct+'%"></i></div></div>';
  }
  function vcashNum(){
    var v=((state.data&&state.data.shop)||{}).vcash||'';
    v=String(v).replace(/\D/g,'');
    return /^01[0125]\d{8}$/.test(v) ? v : '';
  }
  function deliveryNote(){ var t=state.data&&state.data.shop&&state.data.shop.deliveryNote; return t?String(t):'رسوم التوصيل حسب المحافظة — وبتظهر في السلة قبل تأكيد الطلب'; }
  function effPrice(p, off){
    if(p.p!=null && p.was!=null && +p.was>p.p && (!off || !off.pct || !inOffer(p,off))) return {now:p.p, was:+p.was};
    if(!off || !off.pct || p.p==null || !inOffer(p,off)) return {now:p.p, was:null};
    var n=Math.floor(p.p*(100-off.pct)/100);
    if(n>=p.p) return {now:p.p, was:null};
    return {now:n, was:p.p};
  }
  function hasDiscount(p){ var e=effPrice(p,liveOffer()); return !!(e.was && e.now!=null && e.was>e.now); }
  function discountedProducts(){ return (state.data?state.data.products:[]).filter(function(p){ return visibleCats().indexOf(p.c)>-1 && hasDiscount(p); }); }
  function discPct(p, off){
    var e=effPrice(p,off);
    if(!(e.was && e.now!=null && e.was>e.now)) return 0;
    if(off && off.pct && inOffer(p,off)) return Math.round(off.pct);
    return Math.round((e.was-e.now)*100/e.was);
  }
  function priceHtml(p, off, withDisc){
    if(!state.pricesReady) return '<span class="psk" aria-label="جاري تحميل السعر"></span>';
    var e=effPrice(p,off);
    if(e.now==null) return '<span class="ask">اسأل عن السعر</span>';
    if(e.was==null) return money(e.now);
    var pct=discPct(p,off);
    return '<s class="was">'+money(e.was)+'</s> '+money(e.now)+' <small>عرض</small>'+((withDisc&&pct>0)?' <span class="disc">خصم '+pct+'%</span>':'');
  }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function toast(m){ var t=$('#toast'); t.textContent=m; t.classList.add('on'); clearTimeout(t._t); t._t=setTimeout(function(){t.classList.remove('on')},2200); }
  var WK_BASE='https://waleed-kareem.vercel.app/';
  function productUrl(id){ return WK_BASE+'?p='+encodeURIComponent(id); }
  /* لينك المشاركة: صفحة ثابتة فيها وسوم OG بتظهر كارت نضيف على واتساب */
  function shareUrl(id){ return WK_BASE.replace(/\/$/,'')+'/p/'+encodeURIComponent(id)+'.html'; }
  function cleanProductUrl(){ try{ var u=new URL(location.href); if(u.searchParams.has('p')||/^#p=/.test(u.hash)){ u.searchParams.delete('p'); if(/^#p=/.test(u.hash)) u.hash=''; history.replaceState(history.state,'',u.toString()); } }catch(e){} }
  function shareProduct(){
    var p=state.cur; if(!p) return;
    var url=shareUrl(p.id);
    var data={title:p.n+' | '+(S.name||''), text:p.n+(p.p!=null?' — '+money(effPrice(p,liveOffer()).now):''), url:url};
    if(navigator.share){ navigator.share(data).catch(function(){}); return; }
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(url).then(function(){ toast('اتنسخ رابط المنتج ✓'); }).catch(function(){ toast(url); });
    } else { toast(url); }
  }

  /* ---------- history: كل شيت بياخد خطوة واحدة بس ---------- */
  function pushStep(kind){ try{ history.pushState({wk:kind}, ''); }catch(e){} }
  var popping=false;
  function closeAll(){ document.querySelectorAll('.sheet.on').forEach(function(s){ s.classList.remove('on'); }); $('#viewer').classList.remove('on'); document.body.style.overflow=''; if(!popping) cleanProductUrl(); paintNav(); }
  function backOrClose(){
    if(history.state && history.state.wk==='product' && history.state.direct){ closeAll(); return; }
    if(history.state && history.state.wk){ history.back(); } else { closeAll(); }
  }
  window.addEventListener('popstate', function(e){
    if($('#viewer').classList.contains('on')){ closeViewer(); return; }
    if(document.querySelector('.sheet.on')){ popping=true; closeAll(); popping=false; return; }
    var st=e.state||{};
    if(st.wk==='view'){ applyView(st.view||'home', st.cat, true); return; }
    applyHash(true);
  });
  function openSheet(sel, kind, skipPush){ closeAll(); $(sel).classList.add('on'); document.body.style.overflow='hidden'; if(!skipPush) pushStep(kind); }

  /* ---------- data ---------- */
  function validData(d){ return !!(d && d.products && d.products.length); }
  function fetchJson(url, ms){
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var t = ctl ? setTimeout(function(){ try{ ctl.abort(); }catch(e){} }, ms) : null;
    var opt = {cache:'no-store'}; if(ctl) opt.signal = ctl.signal;
    return fetch(url, opt).then(function(r){
      if(t) clearTimeout(t);
      if(!r.ok) throw 0;
      return r.json();
    }).catch(function(e){ if(t) clearTimeout(t); throw e; });
  }
  function loadData(){
    /* الأسعار والأقسام والعرض بتيجي من السحابة بس. data.json مبيستخدمش كسعر خالص،
       عشان ممنوع يظهر رقم غير الرقم اللي في السلة ورسالة الواتساب. */
    var url = (S.cloud ? S.cloud + (S.cloud.indexOf('?')>-1?'&':'?') + 'action=data' : '');
    if(!url) return Promise.reject(new Error('no-cloud'));
    return fetchJson(url, 9000)
      .then(function(d){
        if(!validData(d)) throw 0;
        save('wk_data_v1', d);
        try{ localStorage.setItem('wk_data_ts', String(Date.now())); }catch(e){}
        state.liveData = true;
        return d;
      });
  }


  function renderSocial(shop){
    var soc = {};
    [S.social||{}, (shop && shop.social)||{}].forEach(function(src){
      Object.keys(src).forEach(function(k){ if(String(src[k]||'').trim()) soc[k]=src[k]; });
    });
    if(S.social && S.social.telegram) soc.telegram=S.social.telegram;
    var wa = S.wa || (shop && shop.wa) || '';
    var map = {
      facebook: soc.facebook,
      tiktok: soc.tiktok,
      instagram: soc.instagram,
      telegram: soc.telegram,
      whatsapp: wa ? ('https://wa.me/'+wa) : ''
    };
    /* الأيقونات ظاهرة دايمًا بطلب صاحب المحل: اللي رابطه لسه فاضي يقول «قريبًا» */
    var names = { facebook:'الفيسبوك', tiktok:'التيك توك', instagram:'الإنستجرام', telegram:'التيليجرام', whatsapp:'الواتساب' };
    document.querySelectorAll('[data-soc]').forEach(function(el){
      var key = el.getAttribute('data-soc');
      var u = String(map[key] || '').trim();
      if(u){
        el.hidden = false;
        el.href = u; el.target = '_blank'; el.setAttribute('rel','noopener');
        el.removeAttribute('data-soon'); el.removeAttribute('aria-disabled');
        el.setAttribute('aria-label', names[key] || key);
      } else {
        el.hidden = true;
        el.removeAttribute('href'); el.removeAttribute('target'); el.removeAttribute('data-soon');
      }
    });
    ['socialRow','aboutSocial'].forEach(function(id){
      var row = document.getElementById(id);
      if(!row) return;
      var any = Array.prototype.some.call(row.querySelectorAll('.soc'), function(x){ return !x.hidden; });
      row.hidden = !any;
    });
    if(!document.body.dataset.soonBound){
      document.body.dataset.soonBound = '1';
      document.addEventListener('click', function(ev){
          var a = ev.target.closest ? ev.target.closest('[data-soon]') : null;
          if(!a) return;
          ev.preventDefault();
          toast('صفحة ' + a.getAttribute('data-soon') + ' قريبًا — تابعينا على واتساب');
      });
    }
  }

  /* ---------- render ---------- */
  function chips(){
    /* شريط الأقسام: تقسيمة سحب بالعرض، كل قسم بطاقة بصورة من منتجاته */
    var hiddenCats=(state.data.shop&&state.data.shop.hiddenCats)||[]; var c = ['الكل'].concat(discountedProducts().length?['__offer__']:[]).concat((state.data.cats||[]).filter(function(x){return hiddenCats.indexOf(x)<0}));
    var box=$('#chips');
    box.innerHTML = c.map(function(x){
      var label = x==='__offer__' ? 'العروض' : x;
      var items = catProducts(x);
      var ready = items.filter(hasPhoto);
      var img = ready.length ? ready[0].ph[0] : 'logo.png';
      var on = x===state.cat;
      return '<button type="button" class="chip catchip'+(on?' on':'')+(x==='__offer__'?' off':'')+'" data-cat="'+esc(x)+'" aria-pressed="'+on+'" aria-label="قسم '+esc(label)+'، '+items.length+' منتج">'
        +'<img loading="eager" decoding="async" src="'+esc(img)+'" alt="">'
        +'<b>'+esc(label)+'</b><small>'+items.length+' منتج</small></button>';
    }).join('');
    /* خلي البطاقة المختارة باينة في الشريط من غير ما الصفحة تنط */
    var act=box.querySelector('.chip.on');
    if(act){ box.scrollLeft = act.offsetLeft - (box.clientWidth - act.offsetWidth)/2; }
  }
  var SYN={'قلاده':'كوليه','قلادات':'كوليه','عقد':'كوليه','اعقاد':'كوليه','اسوره':'اساور','اساور':'اساور','حلقه':'حلق','اقراط':'حلق','قرط':'حلق','خاتم':'خواتم','خواتم':'خواتم','محبس':'خواتم','دبله':'خواتم','دبل':'خواتم','سلسله':'سلاسل','سلسلة':'سلاسل','سلاسل':'سلاسل','انسيال':'انسيالات','انسيالات':'انسيالات','غويشه':'غوايش','غوايش':'غوايش','اسواره':'اساور','طقم':'اطقم','اطقم':'اطقم','كوليه':'كوليه','كوليهات':'كوليه','زركون':'زركون','زيركون':'زركون','ذركون':'زركون','زيركن':'زركون','استانلس':'استانلس','ستانلس':'استانلس','ستنلس':'استانلس','بليتد':'بليتد','بليتيد':'بليتد','بلايتيد':'بليتد','بليت':'بليتد','دهب':'دهب','ذهب':'دهب','فضي':'فضي','فضه':'فضي','جولد':'جولد','قولد':'جولد','فرزاتشي':'فيرزتشي','فرزاتشى':'فيرزتشي','فيرزاتشي':'فيرزتشي','فيرزاتشى':'فيرزتشي','فرساتشي':'فيرزتشي','فيرزتشى':'فيرزتشي','versace':'فيرزتشي','لازوردى':'لازوردي','كاميه':'كاميه','كامية':'كاميه'};
  function normAr(v){
    var t=String(v==null?'':v).toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g,'')
      .replace(/[إأآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
      .replace(/[٠-٩]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'.indexOf(c);})
      .replace(/[^\u0600-\u06FFa-z0-9]+/g,' ').trim();
    return t.split(/\s+/).filter(Boolean).map(function(w){
      if(w.length>3 && w.indexOf('ال')===0) w=w.slice(2);
      return SYN[w]||w;
    }).join(' ');
  }
  function editDist(a,b){
    if(Math.abs(a.length-b.length)>1) return 2;
    var i,j,prev=[],cur=[];
    for(j=0;j<=b.length;j++) prev[j]=j;
    for(i=1;i<=a.length;i++){ cur=[i];
      for(j=1;j<=b.length;j++) cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
      prev=cur;
    }
    return prev[b.length];
  }
  function matchesQuery(p,q){
    var hay=normAr(p.n+' '+p.c+' '+(p.d||''));
    var words=hay.split(' ');
    return normAr(q).split(' ').filter(Boolean).every(function(tok){
      if(hay.indexOf(tok)>-1) return true;
      if(tok.length<4) return false;
      return words.some(function(w){ return editDist(tok,w)<=1; });
    });
  }
  var TYPE_WORDS=['حلق','خاتم','خواتم','سلسله','سلسلة','سلاسل','كوليه','كوليهات','انسيال','انسيالات','اسوره','اساور','أساور','غويشه','غوايش','طقم','أطقم','دبله','محبس','بريمه','توينز'];
  var GENERIC_WORDS=['استانلس','دهب','صيني','جولد','فضي','فضه','فصوص','بيور','سوبر','لوكس','شكل','جديد','موديل','كارت','بليتد','زركون'];
  function tokenMatch(p,tok){
    var hay=normAr(p.n+' '+p.c+' '+(p.d||''));
    if(hay.indexOf(tok)>-1) return true;
    if(tok.length<4) return false;
    return hay.split(' ').some(function(w){ return w.indexOf(tok)===0 || tok.indexOf(w)===0 && w.length>=4 || editDist(tok,w)<=1; });
  }
  /* تشكيلة متشابهة: كلمة مميزة (براند/ستايل) تجيب كل قطعها عبر الأقسام،
     حتى لو البحث فيه كلمة نوع زي «حلق فرزاتشي» ومفيش حلق فرزاتشي أصلًا */
  function collectionFor(q){
    if(!state.data||!q||!q.trim()) return null;
    var toks=normAr(q).split(' ').filter(Boolean);
    var hiddenCats=(state.data.shop&&state.data.shop.hiddenCats)||[];
    var best=null;
    toks.forEach(function(tok){
      if(tok.length<4||TYPE_WORDS.indexOf(tok)>-1||GENERIC_WORDS.indexOf(tok)>-1) return;
      var items=state.data.products.filter(function(p){ return hiddenCats.indexOf(p.c)<0 && tokenMatch(p,tok); });
      if(items.length>=2 && (!best||items.length>best.items.length)){
        var byCat={};
        items.forEach(function(p){ byCat[p.c]=(byCat[p.c]||0)+1; });
        var raw=q.trim().split(/\s+/).filter(function(w){ return normAr(w)===tok; })[0]||tok;
        best={token:tok,label:raw,items:items,byCat:byCat};
      }
    });
    return best;
  }
  function renderSuggestions(){
    var box=document.getElementById('suggestBox'); if(!box||!state.data) return;
    var coll=collectionFor(state.q);
    if(!coll){ box.hidden=true; box.innerHTML=''; return; }
    var cats=Object.keys(coll.byCat);
    box.innerHTML='<div class="suggest-title">تشكيلة '+esc(coll.label)+' كاملة — '+coll.items.length+' قطعة في '+cats.length+' قسم</div>'
      +'<div class="suggest-chips">'
      +'<button type="button" class="suggest-chip main" data-suggest-all="'+esc(coll.label)+'">كل '+esc(coll.label)+' <small>'+coll.items.length+'</small></button>'
      +cats.map(function(c){ return '<button type="button" class="suggest-chip" data-suggest-cat="'+esc(c)+'" data-suggest-label="'+esc(coll.label)+'">'+esc(c)+' '+esc(coll.label)+' <small>'+coll.byCat[c]+'</small></button>'; }).join('')
      +'</div>';
    box.hidden=false;
  }
  function hasPhoto(p){ return !!(p.ph&&p.ph[0]); }
  function isFav(id){ return state.fav.indexOf(id)>-1; }
  function paintFav(){
    var n=state.fav.length, b=$('#favCount');
    if(b){ b.hidden=!n; b.textContent=n; }
    var t=$('#favToggle'); if(t){ t.classList.toggle('on',state.favOnly); t.setAttribute('aria-pressed',state.favOnly?'true':'false'); }
  }
  function toggleFav(id){
    if(isFav(id)){ state.fav=state.fav.filter(function(x){return x!==id}); toast('اتشالت من المفضلة'); }
    else { state.fav.unshift(id); toast('اتضافت للمفضلة ♥'); }
    save('wk_fav_v1',state.fav); paintFav();
    if(state.favOnly) grid();
    document.querySelectorAll('[data-fav="'+id+'"]').forEach(function(b){ b.classList.toggle('on',isFav(id)); b.setAttribute('aria-pressed',isFav(id)?'true':'false'); });
  }
  function materialOf(p){ return String(p.material||p.m||'').trim(); }
  function matchesMaterial(p){
    if(state.material==='all') return true;
    var hay=normAr(materialOf(p)+' '+p.n);
    return hay.indexOf(normAr(state.material))>-1;
  }
  function matchesPrice(p,off){
    if(state.price==='all') return true;
    var v=effPrice(p,off).now; if(v==null) return false;
    var parts=state.price.split('-'), lo=+parts[0], hi=parts[1]?+parts[1]:Infinity;
    return v>=lo && v<hi || (hi===100 && v===100);
  }
  function priceNow(x,off){ var e=effPrice(x,off); return e.now==null?null:e.now; }
  var COMPLETE={'خواتم':['سلاسل','أساور','حلق','غوايش','دبل','كوليهات'],'سلاسل':['خواتم','حلق','أساور','غوايش'],'أساور':['خواتم','سلاسل','حلق','غوايش'],'اساور':['خواتم','سلاسل','حلق','غوايش'],'غوايش':['خواتم','أساور','سلاسل','حلق'],'حلق':['غوايش','سلاسل','خواتم','أساور'],'كوليهات':['خواتم','حلق','أساور'],'انسيالات':['خواتم','سلاسل','حلق'],'دبل':['خواتم','سلاسل']};
  /* بصمة التصميم من اسم المنتج: كلمات التصميم + اللون + نطاق السعر */
  var CATOK={'حلق':1,'سلاسل':1,'خواتم':1,'اساور':1,'غوايش':1,'انسيالات':1,'كوليه':1,'كوليهات':1,'اطقم':1};
  var DSTOP={'كارت':1,'كروت':1,'كولكشن':1,'من':1,'في':1,'مع':1,'جميع':1,'مقاسات':1,'جديد':1,'جديده':1,'سوبر':1,'عالي':1,'كوالتى':1,'خامه':1,'جوده':1,'عاليه':1,'شكل':1,'قطع':1,'قطعه':1,'تشكيله':1,'موديل':1,'بيور':1,'نسائي':1,'حريم':1,'السلطان':1};
  var COLORW={'جولد':1,'فضي':1,'دهب':1,'لازوردي':1,'بلاتين':1,'سيلفر':1,'روز':1,'اسود':1,'ابيض':1,'ازرق':1};
  function designTokens(p){
    var w=normAr(p.n).split(' '), out=[], prev='';
    w.forEach(function(t){
      if(!t) return;
      var keep;
      if(/^[0-9]+$/.test(t)) keep=(prev==='موديل');
      else keep=!CATOK[t] && !DSTOP[t] && t.length>1;
      if(keep && out.indexOf(t)<0) out.push(t);
      prev=t;
    });
    return out;
  }
  function designScore(mine,other){
    var sc=0;
    mine.forEach(function(t){ if(other.indexOf(t)>-1) sc+=(COLORW[t]?1.5:1); });
    return sc;
  }
  function similarTo(p){
    var off=liveOffer(), base=priceNow(p,off);
    var mine=designTokens(p);
    var withPh=state.data.products.filter(function(x){ return x.id!==p.id && x.c===p.c && x.s!==0 && hasPhoto(x); });
    return withPh.map(function(x){
      var v=priceNow(x,off);
      return {x:x, sc:designScore(mine,designTokens(x)), d:(base==null||v==null)?1e9:Math.abs(v-base)};
    }).sort(function(a,b){ return (b.sc-a.sc)||(a.d-b.d); }).slice(0,6).map(function(r){ return r.x; });
  }
  function completeTo(p, taken){
    var off=liveOffer(), base=priceNow(p,off);
    var mine=designTokens(p);
    var order=(COMPLETE[p.c]||[]).map(normAr);
    var pool=state.data.products.filter(function(x){
      return x.id!==p.id && x.c!==p.c && x.s!==0 && hasPhoto(x) && (!taken || taken.indexOf(x.id)<0);
    });
    var groups={};
    pool.forEach(function(x){ var k=normAr(x.c); (groups[k]=groups[k]||[]).push(x); });
    /* جوه كل قسم: التصميم الأول، وبعدين أقرب سعر. الترتيب بين الأقسام ثابت بالأولوية. */
    var queues={};
    order.forEach(function(cat){
      queues[cat]=(groups[cat]||[]).map(function(x){
        var v=priceNow(x,off);
        return {x:x, sc:designScore(mine,designTokens(x)), d:(base==null||v==null)?1e9:Math.abs(v-base)};
      }).sort(function(a,b){ return (b.sc-a.sc)||(a.d-b.d); });
    });
    var out=[], seen={};
    function push(x){ if(out.length<6 && x && !seen[x.id]){ seen[x.id]=1; out.push(x); } }
    for(var round=0; round<2; round++){
      order.forEach(function(cat){
        var q=queues[cat]||[];
        for(var i=0;i<q.length;i++){ if(!seen[q[i].x.id]){ push(q[i].x); break; } }
      });
    }
    return out;
  }
  function resetLimit(){ state.limit=24; }
  function filtered(){
    var q = state.q.trim();
    var off=liveOffer();
    var coll=collectionFor(q);
    var hiddenCats=(state.data.shop&&state.data.shop.hiddenCats)||[];
    var list=state.data.products.filter(function(p){
      if(hiddenCats.indexOf(p.c)>-1) return false;
      if(coll){
        /* بحث التشكيلة: كل قطع الكلمة المميزة عبر الأقسام، حتى اللي صورتها لسه بتتجهز */
        if(!tokenMatch(p,coll.token)) return false;
        if(state.cat!=='الكل' && state.cat!=='__offer__' && p.c!==state.cat) return false;
        if(state.cat==='__offer__' && !hasDiscount(p)) return false;
      } else {
        if(state.cat==='__offer__'){ if(!hasDiscount(p)) return false; }
        else if(state.cat!=='الكل' && p.c!==state.cat) return false;
        if(state.onlyPhotos && !q && state.cat!=='__offer__' && !hasPhoto(p)) return false;
        if(q && !matchesQuery(p,q)) return false;
      }
      if(state.favOnly && !isFav(p.id)) return false;
      if(!matchesPrice(p,off)) return false;
      if(!matchesMaterial(p)) return false;
      return true;
    });
    var price=function(p){ var e=effPrice(p,off); return e.now==null?Infinity:e.now; };
    if(state.sort==='price-asc') list.sort(function(a,b){return price(a)-price(b);});
    else if(state.sort==='price-desc') list.sort(function(a,b){return price(b)-price(a);});
    else if(state.sort==='name') list.sort(function(a,b){return normAr(a.n).localeCompare(normAr(b.n),'ar');});
    else if(coll){
      var order=visibleCats();
      list.sort(function(a,b){ var d=order.indexOf(a.c)-order.indexOf(b.c); return d||((hasPhoto(b)?1:0)-(hasPhoto(a)?1:0)); });
    }
    else list.sort(function(a,b){ return (hasPhoto(b)?1:0)-(hasPhoto(a)?1:0); });
    return list;
  }
  /* ---------- عرض «قطعتين −١٥٪» على الأكثر مبيعاً ---------- */
  function isBundle(p){ return !!(p && state.bundle && state.bundle[p.id]); }
  function bundleQty(){ return 2; }
  function unitPrice(p,q){
    var e=effPrice(p, liveOffer());
    var u=(e.now==null?0:e.now);
    if(isBundle(p) && Number(q)>=2) u=Math.round(u*0.85);
    return u;
  }
  function cardHtml(p){
      var has = hasPhoto(p);
      var ph;
      if(has){
        ph = '<img loading="lazy" decoding="async" src="'+esc(p.ph[0])+'" alt="'+esc(p.n)+'" onerror="wkImgFail(this)">';
        if(p.ph.length>1) ph += '<span class="cnt">'+p.ph.length+' صور</span>';
      } else {
        ph = '<img class="mk" src="logo.png" alt="" loading="lazy"><span class="pxt">الصورة قريبًا</span>';
      }
      var pct=discPct(p,liveOffer());
      var out = p.s===0;
      var mat=materialOf(p);
      return '<article class="card" data-id="'+esc(p.id)+'">'
        + '<div class="ph'+(has?'':' phx')+'">'+ph
        + ((pct>0&&state.pricesReady)?'<span class="disc-badge">خصم '+pct+'%</span>':'')
        + (isBundle(p)?'<span class="bundle-badge">قطعتين −١٥٪</span>':'')
        + (out?'<span class="stockout">خلص حاليًا</span>':'<span class="avail">متوفر</span>')
        + '<button class="favbtn'+(isFav(p.id)?' on':'')+'" data-fav="'+esc(p.id)+'" aria-label="'+(isFav(p.id)?'إزالة من المفضلة':'إضافة للمفضلة')+'" aria-pressed="'+isFav(p.id)+'">♥</button></div>'
        + '<div class="body"><div class="nm">'+esc(p.n)+'</div>'
        + '<div class="row"><div class="pr">'+priceHtml(p, liveOffer())+'</div><button class="add" data-add="'+esc(p.id)+'" aria-label="أضيفي '+esc(p.n)+' للسلة"'+(out?' disabled title="خلص حاليًا"':(!state.pricesReady?' disabled title="الأسعار لسه بتتحمّل"':''))+'>+</button></div>'
        + '</div></article>';
  }
  function grid(){
    var list = filtered();
    var hiddenNoPhoto = state.onlyPhotos ? state.data.products.filter(function(p){ return !hasPhoto(p); }).length : 0;
    var meta=document.getElementById('resultMeta');
    var coll=collectionFor(state.q);
    if(meta) meta.textContent=coll
      ? 'تشكيلة '+coll.label+': '+list.length+' قطعة'+(state.cat!=='الكل'&&state.cat!=='__offer__'?' في قسم '+state.cat:' في '+Object.keys(coll.byCat).join('، '))
      : (state.favOnly?'مفضلتك: ':'ظاهر ')+list.length+' منتج'+(hiddenNoPhoto?' • '+hiddenNoPhoto+' منتج لسه صورته بتتجهز':'');
    renderSuggestions();
    var cs=$('#catSub'); if(cs && (state.view==='cat'||state.view==='fav'||state.view==='offers')) cs.textContent=state.view==='offers'?(list.length+' منتج عليه خصم فعلي'):(list.length+' منتج ظاهر');
    var more=$('#loadMore');
    if(!list.length){
      $('#grid').innerHTML = '<div class="empty" style="grid-column:1/-1"><div class="big">🔍</div>'
        +(state.view==='offers'?'مفيش عروض شغالة دلوقتي<br><span>تابعينا، وأول ما ينزل خصم هيظهر هنا</span>':state.favOnly?'لسه ما ضفتيش حاجة للمفضلة<br><span>دوسي على القلب في أي منتج يعجبك</span>':'مفيش نتايج مطابقة<br><span>جرّبي كلمة تانية أو امسحي الفلاتر</span>')
        +'<br><button class="btn ghost clear-filters" data-clear-filters type="button">مسح البحث والفلاتر</button></div>';
      if(more) more.hidden=true;
      return;
    }
    $('#grid').innerHTML = list.slice(0,state.limit).map(cardHtml).join('');
    if(more){ more.hidden = list.length<=state.limit; more.textContent='عرض منتجات أكتر ('+(list.length-state.limit)+' باقي)'; }
  }
  function renderRecent(){
    var sec=$('#recentSec'), row=$('#recentRow'); if(!sec||!row||!state.data) return;
    var items=state.recent.map(function(id){ return state.data.products.filter(function(p){return p.id===id})[0]; }).filter(Boolean).slice(0,10);
    sec.hidden=!items.length;
    row.innerHTML=items.map(function(p){
      var img=hasPhoto(p)?'<img loading="lazy" decoding="async" src="'+esc(p.ph[0])+'" alt="'+esc(p.n)+'">':'<img class="mk" src="logo.png" alt="">';
      return '<button class="recent-card" type="button" data-recent="'+esc(p.id)+'">'+img+'<span>'+esc(p.n)+'</span><b>'+(p.p!=null?money(effPrice(p,liveOffer()).now):'اسأل عن السعر')+'</b></button>';
    }).join('');
  }
  function populateMaterials(){
    var sel=$('#materialSel'); if(!sel||!state.data) return;
    var vals=[];
    state.data.products.forEach(function(p){
      var m=materialOf(p); if(m && vals.indexOf(m)<0) vals.push(m);
      ['استانلس','دهب صيني'].forEach(function(k){ if(normAr(p.n).indexOf(normAr(k))>-1 && vals.indexOf(k)<0) vals.push(k); });
    });
    sel.innerHTML='<option value="all">كل الخامات</option>'+vals.sort().map(function(v){return '<option value="'+esc(v)+'"'+(state.material===v?' selected':'')+'>'+esc(v)+'</option>';}).join('');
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
    /* البانر بقى HTML ثابت: لو البيانات لسه ماوصلتش نسيب النص الثابت ظاهر بدل ما نخفيه ونعمل قفزة */
    if(!off){ if(!state.data || !state.liveData) return; obStop(); el.hidden=true; el.innerHTML=''; return; }
    var imgs=[]; /* بانر نصي: صور العروض القديمة فيها وعد زيادة عن العرض الحقيقي */
    var scopeCats=(off.cats||[]).filter(Boolean);
    var allCats=(state.data&&state.data.cats)||[];
    var scopeTxt = (scopeCats.length && allCats.length && scopeCats.length<allCats.length)
      ? 'خصم '+off.pct+'% على '+scopeCats.join('، ')+(scopeCats.length===1?' بس':'')
      : (off.pct? 'خصم '+off.pct+'% على كل الأقسام' : '');
    var copyTxt=String(off.copy||scopeTxt||'');
    var m=copyTxt.match(/^\s*خصم\s*([0-9]+)\s*%\s*(?:على\s*)?(.*)$/);
    var body=(m
        ? '<div class="obcopy"><b class="obpct">خصم '+esc(m[1])+'%</b>'+(m[2]?'<span class="obsub">على '+esc(m[2])+'</span>':'')+'</div>'
        : '<div class="obcopy"><b class="obpct">'+esc(copyTxt)+'</b></div>')
      + '<div class="obfoot"><button class="obbtn" data-offer>شوفي العروض</button></div>';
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
        goView('offers');
      });
    } else {
      el.querySelector('.obwrap').addEventListener('click', function(){
        goView('offers');
      });
    }
  }

  /* ---------- التنقل بين الرئيسية والأقسام وقسم واحد والمفضلة ---------- */
  function visibleCats(){
    var hidden=(state.data&&state.data.shop&&state.data.shop.hiddenCats)||[];
    return ((state.data&&state.data.cats)||[]).filter(function(x){return hidden.indexOf(x)<0;});
  }
  function catProducts(c){
    var off=liveOffer();
    return state.data.products.filter(function(p){
      if(c==='الكل') return visibleCats().indexOf(p.c)>-1;
      if(c==='__offer__') return hasDiscount(p);
      return p.c===c;
    });
  }
  function paintNav(){
    var cartOpen=$('#cartSheet') && $('#cartSheet').classList.contains('on');
    var active=cartOpen?'cart':state.view==='cats'||state.view==='cat'||state.view==='offers'?'cats':state.view==='fav'?'fav':'home';
    document.querySelectorAll('[data-nav]').forEach(function(b){
      var on=b.dataset.nav===active;
      b.classList.toggle('on',on);
      if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
    });
  }
  /* مكان السكرول لكل تاب/قسم عشان الرجوع ميرجّعش لفوق */
  function setHeadH(){ try{ var h=document.querySelector('header'); if(h){ var v=Math.round(h.getBoundingClientRect().height); if(v>0) document.documentElement.style.setProperty('--wkHeadH',v+'px'); } }catch(e){} }
  setHeadH(); window.addEventListener('resize',setHeadH); window.addEventListener('orientationchange',setHeadH);
  var scrollMem={};
  function viewKeyOf(){
    var k=state.view||'home';
    if(k==='cat'&&state.cat) k+=':'+state.cat;
    return k;
  }
  function applyView(view, cat, fromHistory){
    if(!state.data && view!=='home'){ state.view=view; if(cat) state.cat=cat; paintNav(); return; }
    var prevKey=viewKeyOf();
    try{ if(state.data) scrollMem[prevKey]=window.scrollY||0; }catch(e){}
    state.view=view;
    if(view==='home'){ state.cat='الكل'; state.favOnly=false; }
    if(view==='cats'){ state.cat='الكل'; }
    if(view==='cat' && cat){ state.cat=cat; state.favOnly=false; }
    if(view==='offers'){ state.cat='__offer__'; state.favOnly=false; state.q=''; var siO=$('#searchInput'); if(siO) siO.value=''; var csO=$('#clearSearch'); if(csO) csO.hidden=true; }
    if(view==='fav'){ state.favOnly=true; }
    if(view==='cats'){ state.favOnly=false; }
    resetLimit(); paintFav();
    var inCats=view==='cats';
    var inCat=view==='cat'||view==='fav'||view==='offers';
    var inHome=view==='home';
    ['.hero','#offerBanner','#freeShipCard','#homeHeaderTop','#homeIntroCard','#homeAdsTop','#installCard','#socialRow','#homeExtras','.trust','.faq','footer'].forEach(function(sel){
      document.querySelectorAll(sel).forEach(function(el){ el.classList.toggle('viewhide', !inHome); });
    });
    /* الرئيسية إعلانات بس: مفيش بحث منتجات ولا شبكة منتجات فيها.
       الأقسام = صفحة المنتجات: شريط بطاقات سحب بالعرض وكل المنتجات تحته. */
    /* الرئيسية بقت: هيرو + بانر العروض + المنتجات */
    ['#searchBox','#suggestBox','#chips','.toolbar','#resultMeta','#grid','#loadMore'].forEach(function(sel){
      var el=$(sel); if(el) el.classList.toggle('viewhide', inHome);
    });
    /* شبكة الأقسام وعنوان «كل المنتجات» بتاعين تاب الأقسام بس.
       صفحة القسم / المفضلة / العروض بتبدأ بالمنتجات على طول. */
    ['#catsHost','#hAllHead'].forEach(function(sel){
      var el=$(sel); if(el) el.classList.toggle('viewhide', !inCats);
    });
    var cb=$('#catBack'); if(cb) cb.hidden=!(view==='cat'||view==='offers'||view==='fav');
    var rs=$('#recentSec'); if(rs) rs.classList.toggle('viewhide', inHome||inCats);
    var cv=$('#catsView'); if(cv) cv.hidden=!inCats;
    var ch=$('#catHead');
    if(ch){
      /* صفحة القسم من غير أي هيدر: اسم القسم والرئيسية وعدّاد المنتجات اتشالوا */
      ch.hidden=!(view==='fav'||view==='offers');
      if(inCat){
        $('#catTitle').textContent=view==='fav'?'المفضلة':(view==='offers'||state.cat==='__offer__')?'العروض':state.cat;
        var back=ch.querySelector('[data-go-cats]'); if(back){ back.textContent=view==='offers'?'→ الرئيسية':'→ الأقسام'; back.toggleAttribute('data-go-home',view==='offers'); if(view!=='offers') back.removeAttribute('data-go-home'); back.hidden=true; }
      }
    }
    if(state.data){ chips(); grid(); renderRecent(); }
    paintNav();
    document.documentElement.classList.remove('wk-boot','wk-offhome');
    var newKey=(view==='cat')?('cat:'+((cat||state.cat)||'')):view;
    if(newKey!==prevKey){
      var mem=scrollMem[newKey];
      if(mem!=null) window.scrollTo({top:mem,behavior:'auto'});
      else window.scrollTo({top:0,behavior:fromHistory?'auto':'smooth'});
    }
  }
  function goView(view, cat){
    var hash=view==='cats'?'#cats':view==='fav'?'#fav':view==='offers'?'#offers':view==='cat'?'#cat='+encodeURIComponent(cat||state.cat):'';
    try{
      var u=new URL(location.href); u.searchParams.delete('p'); u.hash=hash;
      history.pushState({wk:'view',view:view,cat:cat||state.cat},'',u.toString());
    }catch(e){}
    applyView(view,cat,false);
  }
  function applyHash(fromHistory){
    var h=location.hash||'';
    if(h==='#cats'){ applyView('cats',null,fromHistory); return true; }
    if(h==='#fav'){ applyView('fav',null,fromHistory); return true; }
    if(h==='#offers'){ applyView('offers',null,fromHistory); return true; }
    var m=h.match(/^#cat=(.+)$/);
    if(m){ applyView('cat',decodeURIComponent(m[1]),fromHistory); return true; }
    if(!/^#p=/.test(h)) applyView('home',null,fromHistory);
    return false;
  }


  function safeAdUrl(u){
    u=String(u||'').trim();
    if(!u) return '';
    if(/^https?:\/\//i.test(u)||/^#/.test(u)) return u;
    return '';
  }
  /* وجهة البنر: عروض / قسم / بحث تشكيلة / رابط خارجي / بدون زر.
     البنرات القديمة اللي فيها link بس بتتفهم تلقائيًا (#offers/#cat=/https). */
  function adDest(a){
    var type=String(a.dest||'').trim(), val=String(a.destValue||'').trim();
    if(type==='offers') return {type:'offers',value:'',label:'شوفي العروض'};
    if(type==='cat'&&val) return {type:'cat',value:val,label:'شوفي قسم '+val};
    if(type==='search'&&val) return {type:'search',value:val,label:'شوفي تشكيلة '+val};
    if(type==='url'&&safeAdUrl(val||a.link)) return {type:'url',value:safeAdUrl(val||a.link),label:'شوفي التفاصيل'};
    if(type==='none') return null;
    var link=safeAdUrl(a.link);
    if(!link) return null;
    if(link==='#offers') return {type:'offers',value:'',label:'شوفي العروض'};
    if(link==='#cats') return {type:'cats',value:'',label:'تصفحي الأقسام'};
    if(link==='#fav') return {type:'fav',value:'',label:'شوفي المفضلة'};
    if(/^#cat=/.test(link)){ var c=decodeURIComponent(link.slice(5)); return c==='__offer__'?{type:'offers',value:'',label:'شوفي العروض'}:{type:'cat',value:c,label:'شوفي قسم '+c}; }
    if(/^#search=/.test(link)){ var q=decodeURIComponent(link.slice(8)); return {type:'search',value:q,label:'شوفي تشكيلة '+q}; }
    return {type:'url',value:link,label:'شوفي التفاصيل'};
  }
  function goAdDest(d){
    if(!d) return;
    if(d.type==='offers'){ goView('offers'); return; }
    if(d.type==='cats'){ goView('cats'); return; }
    if(d.type==='fav'){ goView('fav'); return; }
    if(d.type==='cat'){ state.q=''; var si=$('#searchInput'); if(si) si.value=''; goView('cat',d.value); return; }
    if(d.type==='search'){
      state.q=d.value; state.cat='الكل';
      var si2=$('#searchInput'); if(si2) si2.value=d.value;
      var cs=$('#clearSearch'); if(cs) cs.hidden=false;
      goView('cats'); return;
    }
    if(d.type==='url'&&/^https?:\/\//i.test(d.value)) window.open(d.value,'_blank','noopener');
  }
  function renderAds(){
    var box=$('#homeAds'); if(!box||!state.data) return;
    var ads=((state.data.shop&&state.data.shop.ads)||[]).filter(function(a){ return a && a.on!==0 && (a.img||a.title||a.text); });
    if(!ads.length){
      box.innerHTML='<div class="home-ads-empty"><b>أهلًا بيكي في محلات وليد وكريم</b>'
        +'<span>تصفحي الأقسام وشوفي أحدث التشكيلات، واطلبي على واتساب.</span>'
        +'<button type="button" class="btn gold" data-go-cats>تصفحي الأقسام</button></div>';
      return;
    }
    box.innerHTML=ads.map(function(a){
      var img=String(a.img||'').trim();
      var imgOk=/^(https?:\/\/|data:image\/|img\/)/i.test(img);
      var d=adDest(a);
      var btn=d?(String(a.btn||'').trim()||d.label):'';
      var attrs=d?' data-ad-dest="'+esc(d.type)+'" data-ad-value="'+esc(d.value)+'" role="button" tabindex="0" aria-label="'+esc(btn)+'"':'';
      return '<article class="adbanner'+(d?' adbanner-link':'')+'"'+attrs+'>'
        +(imgOk?'<img loading="lazy" decoding="async" src="'+esc(img)+'" alt="'+esc(a.title||'إعلان محلات وليد وكريم')+'">':'')
        +((a.title||a.text||btn)?'<div class="adbanner-body">':'')
        +(a.title?'<h3>'+esc(a.title)+'</h3>':'')
        +(a.text?'<p>'+esc(a.text)+'</p>':'')
        +(btn?'<button type="button" class="btn gold adbanner-btn" data-ad-dest="'+esc(d.type)+'" data-ad-value="'+esc(d.value)+'">'+esc(btn)+'</button>':'')
        +((a.title||a.text||btn)?'</div>':'')+'</article>';
    }).join('');
  }
  /* صورة الهيدر الكبيرة فوق بنرات الإعلانات: اختيار صاحب المحل من
     الإدارة (shop.headerImg) له الأولوية، ولو ما اختارش حاجة تظهر
     الصورة الافتراضية المستلهمة من اللوجو. الربط اختياري بنفس وجهات البنرات. */
  function renderHeader(){
    var box=$('#homeHeader'); if(!box||!state.data) return;
    var shop=state.data.shop||{};
    var img=String(shop.headerImg||'').trim();
    if(!/^(https?:\/\/|data:image\/|img\/)/i.test(img)) img='img/header-home.svg';
    var d=adDest({dest:shop.headerDest,destValue:shop.headerDestValue,link:shop.headerLink});
    var attrs=d?' data-ad-dest="'+esc(d.type)+'" data-ad-value="'+esc(d.value)+'" role="button" tabindex="0" aria-label="'+esc(d.label)+'"':'';
    box.innerHTML='<div class="home-header'+(d?' adbanner-link':'')+'"'+attrs+'>'
      +'<img src="'+esc(img)+'" alt="محلات وليد وكريم — استانلس ودهب صيني" decoding="async">'
      +'</div>';
  }
  function renderHomeExtras(){ renderHeader(); renderAds(); renderBest(); }
  function starRow(n){
    var out='';
    for(var i=1;i<=5;i++){ out+='<span class="st'+(i<=Math.round(n)?' on':'')+'">★</span>'; }
    return out;
  }
  function loadRevs(pid){
    var box=$('#pRevs'); if(!box || !S.cloud) return;
    box.innerHTML='';
    fetch(S.cloud+(S.cloud.indexOf('?')>-1?'&':'?')+'action=prev&pid='+encodeURIComponent(pid),{cache:'no-store'})
      .then(function(r){ return r.json(); })
      .then(function(j){
        if(!j||!j.ok||!j.reviews||!j.reviews.length){ return; }
        var sum=0; j.reviews.forEach(function(r){ sum+=Number(r.stars||5); });
        var avg=sum/j.reviews.length;
        box.innerHTML='<div class="rvhead"><b>تقييمات العملاء</b><span class="stars">'+starRow(avg)+'</span>'
          + '<span class="rvavg">'+avg.toFixed(1)+' ('+j.reviews.length+')</span></div>'
          + j.reviews.map(function(r){
              return '<div class="rv"><div class="rvn">'+esc(r.name||'عميل')+'</div>'
                + '<div class="stars sm">'+starRow(Number(r.stars||5))+'</div>'
                + (r.text?'<div class="rvt">'+esc(r.text)+'</div>':'')+'</div>';
            }).join('');
      })
      .catch(function(){});
  }
  function renderBest(){
    var wrap=$('#bestSec'), row=$('#bestRow');
    if(!wrap||!row||!S.cloud||!state.data) return;
    var c=window.__wkBest;
    if(c && (Date.now()-c.t) < 60000){ paintBest(c.list, c.n); return; }
    fetch(S.cloud+(S.cloud.indexOf('?')>-1?'&':'?')+'action=best',{cache:'no-store'})
      .then(function(r){ return r.json(); })
      .then(function(j){
        if(!j||!j.ok||!j.best) return;
        window.__wkBest={t:Date.now(),list:j.best,n:j.n};
        paintBest(j.best, j.n);
      })
      .catch(function(){});
  }
  function setBundle(list){
    var map={};
    (list||[]).slice(0,6).forEach(function(b){
      var p=(state.data&&state.data.products||[]).filter(function(x){ return x.n===b.n; })[0];
      if(p) map[p.id]=true;
    });
    state.bundle=map;
  }
  function paintBest(list,n){
    var row=$('#bestRow'), wrap=$('#bestSec'), head=$('#bestHead');
    if(!row||!wrap||!state.data) return;
    var prods=state.data.products, out=[];
    (list||[]).forEach(function(b){
      var p=prods.filter(function(x){ return x.n===b.n; })[0];
      if(p && out.indexOf(p)<0) out.push(p);
    });
    if(!out.length){ wrap.hidden=true; return; }
    setBundle(list);
    try{ paintCart(); }catch(e){}
    try{ grid(); }catch(e){}
    try{ var bl=$('#bundleLine'); if(bl && state.cur) bl.hidden = !isBundle(state.cur); }catch(e){}
    if(head) head.textContent = (n!=null && n>0) ? (n===1 ? 'من أوردر واحد' : ('من '+n+' أوردر')) : '';
    row.innerHTML = out.slice(0,10).map(function(p){
      var img=(p.ph&&p.ph[0])?'<img loading="lazy" decoding="async" src="'+esc(p.ph[0])+'" alt="'+esc(p.n)+'">':'<img class="mk" src="logo.png" alt="">';
      var pr = (p.p!=null) ? money(effPrice(p,liveOffer()).now) : 'اسأل عن السعر';
      return '<button class="recent-card" type="button" data-recent="'+esc(p.id)+'">'+img+'<span>'+esc(p.n)+'</span><b>'+pr+'</b></button>';
    }).join('');
    wrap.hidden=false;
  }



  function render(){ renderBanner(); renderHomeExtras(); chips(); populateMaterials(); grid(); renderRecent(); paintFav(); paintNav(); var ft=$('#fsThr'); if(ft&&state.pricesReady) ft.textContent=money(freeOver()); }

  /* ---------- product ---------- */
  window.wkImgFail=function(im){
    try{
      im.onerror=null; im.classList.add('mk'); im.src='logo.png';
      var box=im.parentNode;
      if(box && !box.querySelector('.pxt')){
        box.classList.add('phx');
        var sp=document.createElement('span'); sp.className='pxt'; sp.textContent='الصورة قريبًا'; box.appendChild(sp);
      }
    }catch(e){}
  };
  function cardDesc(p){ var d=(p.d||'').trim(); if(d) return d; return 'قطعة من تشكيلة قسم '+p.c+'.'; }
  /* وصف المنتج: جملة لكل قسم على حدة، وخامة بس لو صاحب المحل كاتبها في اسم المنتج */
  var CAT_DESC={
    'حلق':'حلق بتصميم لطيف يكمّل إطلالتك اليومية، خفيف على الودن وسهل يتلبس مع أي لوك.',
    'سلاسل':'سلسلة بسيطة وشيك، تتحط لوحدها أو مع دلاية، ومناسبة للاستخدام اليومي.',
    'خواتم':'خاتم بتفاصيل ناعمة يدّي إيدك لمسة مميزة، ومريح في اللبس طول اليوم.',
    'أساور':'أسورة أنيقة تتلبس لوحدها أو مع غيرها، وتكمّل إطلالتك من غير ما تبقى تقيلة.',
    'غوايش':'غويشة بلمسة كلاسيك بتكمّل الإطلالة في المناسبات والخروج اليومي.',
    'انسيالات':'انسيال بتصميم ملفت يتحط لوحده أو مع سلسلة، ويدّي شكل مختلف.',
    'كوليهات':'كوليه بتفاصيل مميزة يكمّل إطلالتك، مناسب للخروج والمناسبات.',
    'أطقم':'طقم متكامل بنفس التصميم، تلبسيه كله مرة واحدة أو كل قطعة لوحدها.'
  };
  function descOf(p){
    var d=String(p.d||'').trim();
    if(d) return d;
    var t=CAT_DESC[p.c]||('قطعة من قسم '+p.c+' بتشطيب ناعم وتفاصيل مميزة.');
    t+=' خامة عالية الجودة، وثابتة اللون مع الاستخدام العادي.';
    var nm=normAr(p.n);
    if(nm.indexOf('ستانلس')>-1) t+=' ستانلس ستيل، مش بتغيّر لون ولا بتصدي.';
    return t;
  }
  function openProduct(id, direct){
    var p = state.data.products.filter(function(x){return x.id===id})[0];
    if(!p) return;
    state.cur = p; state.qty = 1;
    state.recent=[p.id].concat(state.recent.filter(function(x){return x!==p.id})).slice(0,12);
    save('wk_recent_v1',state.recent); renderRecent();
    $('#pTitle').textContent = p.n;
    var imgs = (p.ph||[]).map(function(src,i){ return '<img src="'+esc(src)+'" alt="'+esc(p.n)+' — صورة '+(i+1)+'" data-zoom="'+i+'" '+(i?'loading="lazy"':'')+' decoding="async">'; }).join('');
    if(!imgs) imgs = '<div class="phx in"><img class="mk" src="logo.png" alt=""><span class="pxt">الصورة قريبًا</span></div>';
    var dots = (p.ph||[]).length>1 ? '<div class="dots">'+(p.ph.map(function(_,i){return '<i class="'+(i===0?'on':'')+'"></i>'}).join(''))+'</div>' : '';
    var specs=[];
    var mat=p.material||p.m, size=p.size||p.sz, color=p.color||p.col;
    if(mat) specs.push(['الخامة',mat]);
    if(size) specs.push(['المقاس',size]);
    if(color) specs.push(['اللون',color]);
    specs.push(['التوفر', p.s===0?'خلص حاليًا':'متوفر']);
    var specsHtml='<div class="specs">'+specs.map(function(x){return '<div class="spec"><span>'+esc(x[0])+'</span><b>'+esc(x[1])+'</b></div>';}).join('')+'</div>';
    $('#pBody').innerHTML =
      '<div class="gal"><div class="tr" id="galTr">'+imgs+'</div>'
      + ((p.ph||[]).length>1?'<button class="galnav prev" id="galPrev" aria-label="الصورة السابقة">‹</button><button class="galnav next" id="galNext" aria-label="الصورة التالية">›</button><span class="galcount" id="galCount">1 / '+p.ph.length+'</span>':'')
      + dots+'</div>'
      + '<div class="pinfo"><h2>'+esc(p.n)+'</h2><div class="cat">'+esc(p.c)+'</div>'
      + '<div class="price">'+(p.p!=null? priceHtml(p, liveOffer(), true) : 'اسأل عن السعر')+'</div>'
      + '<div class="codline">💵 الدفع عند الاستلام · شحن مجاني فوق '+money(freeOver())+'</div>'
      + '<div class="bundleline" id="bundleLine"'+(isBundle(p)?'':' hidden')+'>🔥 خدي قطعتين من القطعة دي وخصم ١٥٪ بيتحسب لوحده في السلة</div>'
      + '<p class="pdesc">'+esc(descOf(p))+'</p>'
      + (p.d?'<div class="desc">'+esc(p.d)+'</div>':'')
      + specsHtml
      + (isRing(p) ? '<div class="sizesel"><div class="szh"><span>مقاس الخاتم</span>'
          + '<a href="sizes.html?p='+encodeURIComponent(p.id)+'" target="_blank" rel="noopener">اعرف مقاسك ↗</a></div>'
          + '<div class="szchips">'+szChips(p.id)+'</div>'
          + '<div class="szhint" id="szHint">'+(szOf(p.id)?('المقاس المختار: '+szOf(p.id)):'اختاري مقاسك — ده مطلوب قبل الإضافة للسلة')+'</div></div>' : '')
      + '<div class="buybox">'
      +   '<div class="qtyline"><span class="qlab">الكمية</span><div class="qty"><button id="qMinus" aria-label="نقص الكمية">−</button><span id="qNum">1</span><button id="qPlus" aria-label="زود الكمية">+</button></div></div>'
      +   '<button class="btn gold buyadd" id="pAdd">أضف للسلة</button>'
      +   '<div class="buyrow"><button class="btn ghost buywa" id="pWa">اطلبي على واتساب</button><button class="btn ghost buyshare" id="pShare" aria-label="مشاركة المنتج" title="مشاركة / نسخ رابط المنتج">↗</button></div>'
      +   '<button class="favline'+(isFav(p.id)?' on':'')+'" data-fav="'+esc(p.id)+'" aria-pressed="'+isFav(p.id)+'">'+(isFav(p.id)?'♥ في المفضلة':'♡ ضيفي للمفضلة')+'</button>'
      +   '<div id="pRevs" class="prevs"></div>'
      + '</div>'
      + (function(){
          var simList=similarTo(p);
          var taken=simList.map(function(x){ return x.id; });
          var compList=completeTo(p, taken);
          function row(title,list){
            if(!list.length) return '';
            return '<div class="similar"><h3>'+title+'</h3><div class="similar-row">'
              + list.map(function(x){ var im=hasPhoto(x)?'<img loading="eager" decoding="async" src="'+esc(x.ph[0])+'" alt="'+esc(x.n)+'" onerror="this.classList.add(\'mk\');this.src=\'logo.png\'">':'<img class="mk" src="logo.png" alt="">';
                return '<button class="similar-card" type="button" data-similar="'+esc(x.id)+'">'+im+'<span>'+esc(x.n)+'</span><b>'+(x.p!=null?money(effPrice(x,liveOffer()).now):'اسأل عن السعر')+'</b></button>'; }).join('')
              + '</div></div>';
          }
          return row('منتجات مشابهة',simList) + row('يكمّل الطقم',compList);
        })()
      + '</div>';
    var addBtn=$('#pAdd');
    if(addBtn){
      addBtn.disabled=(p.s===0);
      addBtn.textContent=(p.s===0?'خلص حاليًا':'أضف للسلة');
      addBtn.onclick=function(){
        if(!state.cur) return;
        if(isRing(state.cur) && !szOf(state.cur.id)){ toast('اختاري مقاس الخاتم الأول'); var h=$('#szHint'); if(h){ h.classList.add('warn'); } return; }
        addToCart(state.cur.id, state.qty); backOrClose();
      };
    }
    var waBtn=$('#pWa'); if(waBtn) waBtn.onclick=orderOne;
    var shBtn=$('#pShare'); if(shBtn) shBtn.onclick=shareProduct;
    openSheet('#prodSheet','product', !!direct);
    loadRevs(p.id);
    try{ history.replaceState({wk:'product',id:p.id,direct:!!direct},'',productUrl(p.id)); }catch(e){}
    var tr = $('#galTr');
    function galGo(i){
      if(!tr||!p.ph||!p.ph.length) return;
      i=Math.max(0,Math.min(p.ph.length-1,i));
      try{ tr.scrollTo({left:i*tr.clientWidth,behavior:'smooth'}); }catch(e){ tr.scrollLeft=i*tr.clientWidth; }
      var c=$('#galCount'); if(c) c.textContent=(i+1)+' / '+p.ph.length;
      document.querySelectorAll('#pBody .dots i').forEach(function(d,j){ d.classList.toggle('on', j===i); });
    }
    if(tr) tr.addEventListener('scroll', function(){
      var i = Math.round(Math.abs(tr.scrollLeft) / Math.max(1,tr.clientWidth));
      var c=$('#galCount'); if(c&&p.ph) c.textContent=(Math.min(i,p.ph.length-1)+1)+' / '+p.ph.length;
      document.querySelectorAll('#pBody .dots i').forEach(function(d,j){ d.classList.toggle('on', j===i); });
    },{passive:true});
    var gp=$('#galPrev'), gn=$('#galNext');
    if(gp) gp.onclick=function(){ galGo(Math.round(Math.abs(tr.scrollLeft)/tr.clientWidth)-1); };
    if(gn) gn.onclick=function(){ galGo(Math.round(Math.abs(tr.scrollLeft)/tr.clientWidth)+1); };
    $('#qMinus').onclick = function(){ if(state.qty>1){state.qty--; $('#qNum').textContent=state.qty;} };
    $('#qPlus').onclick = function(){ state.qty++; $('#qNum').textContent=state.qty; };
    document.querySelectorAll('#galTr img').forEach(function(im){
      im.onclick = function(){ openViewer(im.getAttribute('src'), (p.ph||[]).indexOf(im.getAttribute('src'))); };
    });
  }
  var viewerPushed=false;
  function openViewer(src, i){
    $('#vImg').src = src;
    $('#viewer').classList.add('on');
    $('#viewer').dataset.idx = i||0;
    $('#viewer').dataset.ph = JSON.stringify((state.cur&&state.cur.ph)||[]);
    var vc=$('#vCount'); if(vc) vc.textContent=((state.cur&&state.cur.ph&&state.cur.ph.length)?((i||0)+1)+' / '+state.cur.ph.length:'');
    $('#vImg').alt = state.cur ? state.cur.n : '';
    document.body.style.overflow='hidden';
    pushStep('viewer'); viewerPushed=true;
  }
  function closeViewer(){ viewerPushed=false; $('#viewer').classList.remove('on'); if(!document.querySelector('.sheet.on')) document.body.style.overflow=''; }
  function viewerGo(d){
    var v=$('#viewer'), ph=[]; try{ ph=JSON.parse(v.dataset.ph||'[]'); }catch(e){}
    if(!ph.length) return;
    var i=(+(v.dataset.idx||0)+d+ph.length)%ph.length;
    v.dataset.idx=i; $('#vImg').src=ph[i];
    var c=$('#vCount'); if(c) c.textContent=(i+1)+' / '+ph.length;
  }

  /* ---------- cart ---------- */
  function addToCart(id, q){
    var p = state.data.products.filter(function(x){return x.id===id})[0]; if(!p) return;
    if(p.s===0){ toast('القطعة دي خلصت حاليًا'); return; }
    state.cart[id] = (state.cart[id]||0) + (q||1);
    save('wk_cart_v1', state.cart); paintCart(); toast('تمت الإضافة للسلة ✓');
  }
  function cartItems(){
    return Object.keys(state.cart).map(function(id){
      var p = state.data.products.filter(function(x){return x.id===id})[0];
      return p ? {p:p, q:state.cart[id]} : null;
    }).filter(Boolean);
  }
  function cartTotal(){ return cartItems().reduce(function(s,i){ return s + unitPrice(i.p,i.q)*i.q; },0); }
  /* ---------- مقاسات الخواتم ---------- */
  var RING_SIZES=[5,6,7,8,9,10,11,12,13];
  function isRing(p){ return !!(p && String(p.c||'').indexOf('خواتم')>-1); }
  function szOf(id){ return state.sizes[id]||''; }
  function szChips(id){
    return RING_SIZES.map(function(n){
      return '<button type="button" class="szc'+(String(szOf(id))===String(n)?' on':'')+'" data-sz="'+esc(id)+'" data-v="'+n+'">'+n+'</button>';
    }).join('');
  }

  /* ---------- حساب العميل والكوبون داخل السلة ---------- */
  function custOf(){ try{ var v=JSON.parse(localStorage.getItem('wk_cust_v1')||'null'); return v&&v.token? v : null; }catch(e){ return null; } }
  function couponVal(){ return state.coupon ? Number(state.coupon.val||0) : 0; }
  var DEF_SHIP=[{n:'الإسكندرية',p:30,d:'١-٢ يوم'},{n:'البحيرة',p:45,d:'٢-٣ يوم'},{n:'الغربية',p:45,d:'٢-٣ يوم'},{n:'كفر الشيخ',p:45,d:'٢-٣ يوم'},{n:'الدقهلية',p:45,d:'٢-٣ يوم'},{n:'دمياط',p:45,d:'٢-٣ يوم'},{n:'القاهرة',p:50,d:'٢-٣ يوم'},{n:'الجيزة',p:50,d:'٢-٣ يوم'},{n:'القليوبية',p:50,d:'٢-٣ يوم'},{n:'الشرقية',p:55,d:'٢-٣ يوم'},{n:'المنوفية',p:50,d:'٢-٣ يوم'},{n:'الإسماعيلية',p:55,d:'٣-٤ يوم'},{n:'بورسعيد',p:55,d:'٣-٤ يوم'},{n:'السويس',p:55,d:'٣-٤ يوم'},{n:'شمال سيناء',p:80,d:'٤-٦ يوم'},{n:'جنوب سيناء',p:80,d:'٤-٦ يوم'},{n:'الفيوم',p:60,d:'٣-٤ يوم'},{n:'بني سويف',p:60,d:'٣-٤ يوم'},{n:'المنيا',p:65,d:'٣-٥ يوم'},{n:'أسيوط',p:70,d:'٤-٥ يوم'},{n:'سوهاج',p:70,d:'٤-٥ يوم'},{n:'قنا',p:75,d:'٤-٦ يوم'},{n:'الأقصر',p:75,d:'٤-٦ يوم'},{n:'أسوان',p:80,'d':'٤-٦ يوم'},{n:'البحر الأحمر',p:85,d:'٤-٦ يوم'},{n:'الوادي الجديد',p:90,d:'٥-٧ يوم'},{n:'مطروح',p:80,d:'٤-٦ يوم'}];
  function zones(){ var sh=state.data&&state.data.shop&&state.data.shop.ship; return (sh&&sh.length)?sh:DEF_SHIP; }
  function zoneOf(n){ return zones().filter(function(z){ return z.n===n; })[0] || null; }
  function shipCost(total){
    if(state.mode!=='delivery') return 0;
    if(total>=freeOver()) return 0;
    var z=zoneOf(state.gov);
    return z ? Number(z.p||0) : 0;
  }
  function govRow(){
    if(state.mode!=='delivery') return '';
    var z=zoneOf(state.gov);
    return '<div class="govrow"><label>المحافظة</label><select id="cGov">'
      + zones().map(function(x){ return '<option value="'+esc(x.n)+'"'+(x.n===state.gov?' selected':'')+'>'+esc(x.n)+'</option>'; }).join('')
      + '</select>' + (z?'<span class="govd">التوصيل خلال '+esc(z.d||'')+'</span>':'') + '</div>';
  }
  function accountRow(){
    var c = custOf();
    if(c){
      return '<div class="accrow"><span>مرحباً <b>'+esc(c.name||'')+'</b> · رصيدك <b>'+Number(c.points||0)+'</b> نقطة</span>'
        + '<a href="account.html">حسابي</a></div>';
    }
    return '<div class="accrow"><span>عندك حساب؟ ادخل واكسب نقاط على الأوردر</span><a href="account.html">دخول</a></div>';
  }
  function couponRow(){
    if(state.coupon){
      return '<div class="cprow on"><span>كود <b dir="ltr">'+esc(state.coupon.code)+'</b> — خصم '+money(couponVal())+'</span>'
        + '<button type="button" id="cpClear">إزالة</button></div>';
    }
    return '<div class="cprow"><input id="cCoupon" placeholder="كود الخصم (اختياري)" dir="ltr" autocomplete="off">'
      + '<button type="button" id="cpApply">تطبيق</button></div><div id="cpMsg"></div>';
  }
  function vcashBlock(vc,pay){
    var f=state.form||{};
    return '<div class="vcbx">'
      + '<div class="vcamt">حوّلي <b>'+money(pay)+'</b> على رقم فودافون كاش</div>'
      + '<div class="vcnum"><b dir="ltr">'+esc(vc)+'</b><button type="button" id="vcCopy">نسخ الرقم</button></div>'
      + '<p class="vchint">بعد التحويل اكتبي رقم المحفظة اللي حوّلتي منها ورقم العملية لو معاك — بنأكد التحويل وبعدها ننفّذ الطلب.</p>'
      + '<label class="fld"><span>رقم المحفظة اللي حوّلتي منها</span><input id="cPayFrom" placeholder="01xxxxxxxxx" inputmode="tel" dir="ltr" style="text-align:right" value="'+esc(f.cPayFrom||'')+'"></label>'
      + '<label class="fld"><span>رقم العملية (اختياري)</span><input id="cPayRef" placeholder="الرقم اللي ظهر في رسالة التحويل" dir="ltr" style="text-align:right" value="'+esc(f.cPayRef||'')+'"></label>'
      + '</div>';
  }
  function payBox(pay){
    var vc=vcashNum();
    if(!vc) return '<div class="payline"><span>الدفع عند الاستلام</span><span>شحن مجاني فوق '+money(freeOver())+'</span></div>';
    var onV = state.pay==='vcash';
    return '<div class="paysel">'
      + '<div class="payt">طريقة الدفع</div>'
      + '<button type="button" class="payopt'+(!onV?' on':'')+'" data-pay="cod"><span class="prd"></span><span class="ptx"><b>الدفع عند الاستلام</b><i>تدفعي للمندوب لما الطلب يوصلك</i></span></button>'
      + '<button type="button" class="payopt'+(onV?' on':'')+'" data-pay="vcash"><span class="prd"></span><span class="ptx"><b>فودافون كاش</b><i>تحوّلي المبلغ على المحفظة قبل التنفيذ</i></span></button>'
      + (onV ? vcashBlock(vc,pay) : '')
      + '</div>';
  }
  function checkoutHtml(items,total,hasAsk){
    var disc = couponVal(), pay = Math.max(0,total-disc) + shipCost(total);
    var c = custOf();
    return '<div class="sum"><div class="ln"><span>إجمالي المنتجات</span><span>'+money(total)+(hasAsk?' +':'')+'</span></div>'
      + (hasAsk?'<div class="ln" style="font-size:11.5px;color:#96733f">في قطع بسعرها بيتحدد على واتساب</div>':'')
      + (state.mode==='delivery'
          ? ((total>=freeOver()
                ? '<div class="ln ship"><span>الشحن</span><span>مجاني ✓</span></div>'
                : '<div class="ln ship"><span>الشحن ('+esc(state.gov)+')</span><span>'+money(shipCost(total))+'</span></div>')
             + freeShipBlock(total))
          : '')
      + (disc>0 ? '<div class="ln ship"><span>خصم الكوبون</span><span>−'+money(disc)+'</span></div>' : '')
      + '<div class="ln tot"><span>'+(state.mode==='delivery'?'المطلوب قبل التوصيل':'المطلوب عند الاستلام')+'</span><span>'+money(pay)+'</span></div>'
      + '</div>'
      + accountRow()
      + couponRow()
      + '<div class="seg"><button data-mode="delivery" class="'+(state.mode==='delivery'?'on':'')+'">توصيل</button>'
      + '<button data-mode="pickup" class="'+(state.mode==='pickup'?'on':'')+'">استلام من المحل</button></div>'
      + govRow()
      + '<div class="fields">'
      + '<label class="fld"><span>الاسم</span><input id="cName" placeholder="اكتبي اسمك" autocomplete="name" value="'+esc((c&&c.name)||'')+'"></label>'
      + '<label class="fld"><span>رقم الموبايل (واتساب)</span><input id="cPhone" placeholder="01xxxxxxxxx" inputmode="tel" autocomplete="tel" dir="ltr" style="text-align:right" value="'+esc((c&&c.phone)||'')+'"></label>'
      + (state.mode==='delivery' ? '<label class="fld"><span>العنوان بالتفصيل</span><input id="cAddr" placeholder="المحافظة / المنطقة / الشارع / علامة مميزة" autocomplete="street-address"></label>' : '<div style="font-size:12.5px;color:#8b8175;padding:4px 2px">الاستلام من: '+esc(S.addr)+'</div>')
      + '<label class="fld"><span>إيميل (اختياري — لمتابعة الأوردر)</span><input id="cEmail" type="email" dir="ltr" style="text-align:right" placeholder="name@mail.com" autocomplete="email"></label>'
      + '<label class="fld"><span>ملاحظات (اختياري)</span><textarea id="cNote" rows="2" placeholder="أي تفاصيل تحبي تضيفيها"></textarea></label>'
      + '</div>'
      + payBox(pay)
      + '<p class="reassure">هنكلمك على واتساب لتأكيد الطلب والتوصيل قبل التنفيذ.</p>'
      + '<div class="pbar"><button class="btn gold" id="sendOrder" style="flex:1">إتمام الطلب</button></div>';
  }
  function applyCoupon(){
    var el=$('#cCoupon'); if(!el) return;
    var code=(el.value||'').trim().toUpperCase();
    if(!code) return;
    var btn=$('#cpApply'); if(btn){ btn.disabled=true; btn.textContent='…'; }
    fetch(S.cloud,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'checkcoupon',code:code,total:cartTotal()})})
      .then(function(r){ return r.json(); })
      .then(function(j){
        if(j && j.ok){ state.coupon={code:j.code,val:j.val}; paintCart(); toast('الكود اتطبق ✓'); }
        else { if(btn){ btn.disabled=false; btn.textContent='تطبيق'; } var m=$('#cpMsg'); if(m) m.innerHTML='<div class="cperr">'+esc((j&&j.why)||'الكود مش صالح')+'</div>'; }
      })
      .catch(function(){ if(btn){ btn.disabled=false; btn.textContent='تطبيق'; } toast('مفيش اتصال'); });
  }

  function paintCart(){
    var keep={};
    /* لو العميل داخل بحساب، اسمه ورقمه بيتعبّوا لوحدهما */
    try{
      var c0 = custOf();
      if(c0){
        if(!state.form.cName && c0.name) state.form.cName = c0.name;
        if(!state.form.cPhone && c0.phone) state.form.cPhone = c0.phone;
      }
    }catch(e){}
    /* نحفظ اللي المستخدمة كتبته قبل أي إعادة رسم، حتى لو الخانة مش موجودة دلوقتي (وضع الاستلام) */
    ['cName','cPhone','cAddr','cNote','cEmail','cPayFrom','cPayRef'].forEach(function(id){
      var el=document.getElementById(id);
      if(el) state.form[id]=el.value;
      keep[id]=state.form[id]||'';
    });
    try{ save('wk_form_v1', state.form); }catch(e){}
    var items = cartItems(), n = items.reduce(function(s,i){return s+i.q},0);
    $('#cartCount').hidden = !n; $('#cartCount').textContent = n;
    $('#fab').classList.toggle('on', n>0); $('#fabCount').textContent = n;
    var nc=$('#navCartCount'); if(nc){ nc.hidden=!n; nc.textContent=n; }
    var hasAsk = items.some(function(i){ return i.p.p==null; });
    $('#cartBody').innerHTML = items.length ? items.map(function(i){
      var th = (i.p.ph&&i.p.ph[0]) ? '<img src="'+esc(i.p.ph[0])+'" alt="">' : '<img class="mk" src="logo.png" alt="">';
      var e=effPrice(i.p, liveOffer());
      var bu = unitPrice(i.p,i.q);
      var phtml = !state.pricesReady ? '<span class="psk"></span>' : ((e.now==null) ? 'اسأل عن السعر' : (e.was!=null ? '<s class="was">'+money(e.was)+'</s> '+money(bu) : money(bu)));
      if(isBundle(i.p) && Number(i.q)>=2 && state.pricesReady && e.now!=null) phtml += ' <span class="btag">−١٥٪ للقطعتين</span>';
      return '<div class="citem">'+th
        + '<div><div class="n">'+esc(i.p.n)+'</div><div class="p">'+phtml+'</div>'
        + (isRing(i.p) ? '<div class="csz"><span>المقاس</span><select data-szfor="'+esc(i.p.id)+'">'
            + '<option value=""'+(szOf(i.p.id)?'':' selected')+'>اختاري</option>'
            + RING_SIZES.map(function(n){ return '<option value="'+n+'"'+(String(szOf(i.p.id))===String(n)?' selected':'')+'>'+n+'</option>'; }).join('')
            + '</select></div>' : '')
        + '</div>'
        + '<div class="sp"></div>'
        + '<div class="qmini"><button data-m="'+esc(i.p.id)+'" aria-label="نقص">−</button><b>'+i.q+'</b><button data-p="'+esc(i.p.id)+'" aria-label="زود">+</button></div>'
        + '<button class="cdel" data-del="'+esc(i.p.id)+'" aria-label="حذف من السلة" title="حذف">🗑</button></div>';
    }).join('') : '<div class="empty"><div class="big">🛒</div>السلة فاضية<br>اختاري قطعة وابدئي</div>';
    var total = cartTotal();
    $('#checkoutArea').innerHTML = items.length ? checkoutHtml(items,total,hasAsk) : '';
    Object.keys(keep).forEach(function(id){ var el=document.getElementById(id); if(el) el.value=keep[id]; });
    ['cName','cPhone','cAddr','cNote','cEmail','cPayFrom','cPayRef'].forEach(function(id){
      var el=document.getElementById(id);
      if(el) el.addEventListener('input', function(){ state.form[id]=el.value; save('wk_form_v1', state.form); });
    });
    document.querySelectorAll('[data-pay]').forEach(function(b){
      b.onclick = function(){ state.pay = b.dataset.pay; paintCart(); };
    });
    var vcp = $('#vcCopy');
    if(vcp) vcp.onclick = function(){
      var v = vcashNum(); if(!v) return;
      var done=function(){ vcp.textContent='اتنسخ ✓'; setTimeout(function(){ vcp.textContent='نسخ الرقم'; },2000); };
      if(navigator.clipboard){ navigator.clipboard.writeText(v).then(done).catch(function(){ toast('رقم المحفظة: '+v); }); }
      else { toast('رقم المحفظة: '+v); }
    };
    var send = $('#sendOrder');
    if(send) send.onclick = sendOrder;
    var ap = $('#cpApply'); if(ap) ap.onclick = applyCoupon;
    var cpIn = $('#cCoupon'); if(cpIn) cpIn.addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); applyCoupon(); } });
    var ccl = $('#cpClear'); if(ccl) ccl.onclick = function(){ state.coupon=null; paintCart(); };
  }
  function sendOrder(){
    if(!state.pricesReady){ toast('استني لحظة — بنحمّل الأسعار الحالية قبل أي أوردر'); return; }
    var items = cartItems(); if(!items.length) return;
    var name = ($('#cName')||{}).value || '';
    var phone = ($('#cPhone')||{}).value || '';
    var emailV = ($('#cEmail')||{}).value || '';
    var addr = ($('#cAddr')||{}).value || '';
    var note = ($('#cNote')||{}).value || '';
    var email = ($('#cEmail')||{}).value || '';
    if(!name.trim()){ toast('اكتبي الاسم الأول'); $('#cName').focus(); return; }
    var ph=phone.replace(/[٠-٩]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'.indexOf(c);}).replace(/[^\d+]/g,'');
    if(ph.indexOf('+20')===0) ph='0'+ph.slice(3);
    else if(ph.indexOf('0020')===0) ph='0'+ph.slice(4);
    else if(ph.indexOf('20')===0 && ph.length===12) ph='0'+ph.slice(2);
    if(!/^01[0125]\d{8}$/.test(ph)){ toast('اكتبي رقم موبايل مصري صحيح من 11 رقم يبدأ بـ 01'); var pe=$('#cPhone'); pe.setAttribute('aria-invalid','true'); pe.focus(); return; }
    phone=ph;
    if(state.mode==='delivery' && addr.trim().length<6){ toast('اكتبي العنوان بالتفصيل للتوصيل'); $('#cAddr').focus(); return; }
    var payFrom='';
    if(state.pay==='vcash' && vcashNum()){
      var pfEl=$('#cPayFrom');
      var pv=((pfEl&&pfEl.value)||'').replace(/[٠-٩]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'.indexOf(c);}).replace(/[^\d+]/g,'');
      if(pv.indexOf('+20')===0) pv='0'+pv.slice(3);
      else if(pv.indexOf('0020')===0) pv='0'+pv.slice(4);
      else if(pv.indexOf('20')===0 && pv.length===12) pv='0'+pv.slice(2);
      if(!/^01[0125]\d{8}$/.test(pv)){ toast('اكتبي رقم المحفظة اللي حوّلتي منها'); if(pfEl){ pfEl.setAttribute('aria-invalid','true'); pfEl.focus(); } return; }
      payFrom=pv;
    }
    var miss = items.filter(function(i){ return isRing(i.p) && !szOf(i.p.id); });
    if(miss.length){ toast('اختاري مقاس الخاتم: '+miss[0].p.n); var sel=document.querySelector('[data-szfor="'+miss[0].p.id+'"]'); if(sel){ sel.focus(); } return; }
    submitOrder(items,name,phone,addr,note,payFrom);
  }
  function sendOrderWhatsApp(items,name,phone,addr,note,go){
    var L = [];
    L.push('طلب جديد من متجر ' + (S.name||''));
    L.push('----------------------');
    items.forEach(function(i){
      var ee=effPrice(i.p, liveOffer());
      L.push('• '+i.p.n+' × '+i.q+' — '+(ee.now!=null? money(ee.now*i.q) + (ee.was!=null? ' (قبل الخصم '+money(ee.was*i.q)+')' : '') : 'السعر على واتساب'));
      L.push('  '+shareUrl(i.p.id));
    });
    L.push('----------------------');
    L.push('إجمالي المنتجات: '+money(cartTotal()));
    if(state.mode==='delivery') L.push(cartTotal()>=freeOver()
      ? ('التوصيل: مجاني ✓ (الأوردر من '+money(freeOver())+' أو أكتر)')
      : 'التوصيل: رسوم الشحن حسب المحافظة زي ما ظاهرة في السلة');
    L.push('الاستلام: '+(state.mode==='delivery'?'توصيل':'استلام من المحل'));
    L.push('الاسم: '+name.trim());
    L.push('الموبايل: '+phone.trim());
    if(state.mode==='delivery') L.push('العنوان: '+addr.trim());
    if(note.trim()) L.push('ملاحظات: '+note.trim());
    var wurl='https://wa.me/'+(S.wa||'')+'?text='+encodeURIComponent(L.join('\n'));
    if(go){ location.href=wurl; } else { window.open(wurl,'_blank'); }
  }

  /* ---------- أوردر داخلي: بيتسجل في المتجر وبيوصل إشعار لصاحب المحل ---------- */
  function orderPayload(items,name,phone,addr,note,payFrom){
    return { cid:'c'+Date.now()+Math.random().toString(36).slice(2,7),
      name:name.trim(), phone:phone, mode:state.mode, addr:addr.trim(), note:note.trim(),
      gov: state.mode==='delivery' ? state.gov : '', ship: shipCost(cartTotal()),
      pay: (payFrom ? 'vcash' : 'cod'),
      payFrom: payFrom || '',
      payRef: ((($('#cPayRef')||{}).value)||'').trim(),
      email: ($('#cEmail')||{}).value || '',
      items: items.map(function(i){
        var e=effPrice(i.p,liveOffer());
        var nm=i.p.n + (isRing(i.p) && szOf(i.p.id) ? ' — مقاس '+szOf(i.p.id) : '');
        return {n:nm,q:i.q,pr:(e.now==null?null:unitPrice(i.p,i.q))};
      }) };
  }
  function orderDone(j){
    var plPay = (state.pay==='vcash' && vcashNum()) ? 'vcash' : 'cod';
    state.cart = {}; save('wk_cart_v1', state.cart);
    state.coupon = null;
    if(j && j.pts){
      try{ var cu2=JSON.parse(localStorage.getItem('wk_cust_v1')||'null');
        if(cu2 && cu2.token){ cu2.points=Number(cu2.points||0)+Number(j.pts); localStorage.setItem('wk_cust_v1',JSON.stringify(cu2)); }
      }catch(e){}
    }
    try{ save('wk_last_order_v1', {id:j.id,tok:j.tok,total:j.total,ts:Date.now()}); }catch(e){}
    var inv = location.origin + '/invoice.html?t=' + encodeURIComponent(j.tok||'');
    var cb=$('#cartBody'), ca=$('#checkoutArea');
    if(cb) cb.innerHTML = '<div class="odone"><div class="odone-ic">✓</div>'
      + '<h3>تم استلام طلبك</h3>'
      + '<p class="odone-no">رقم الطلب <b dir="ltr">'+esc(j.id||'')+'</b></p>'
      + '<p class="odone-tot">الإجمالي '+money(j.total)+'</p>'
      + (plPay==='vcash' ? '<p class="odone-vc">حوّلتِ على فودافون كاش — طلبك محجوز و<b>بانتظار تأكيد التحويل</b>. هنأكد ونكمّل على طول.</p>' : '')
      + (j.pts?'<p class="odone-pts">كسبت '+Number(j.pts)+' نقطة 🎁</p>':'')
      + '<p class="reassure" style="margin-top:8px">هنكلمك على واتساب لتأكيد التفاصيل والتوصيل.</p>'
      + '<a class="btn ghost" href="'+esc(inv)+'" target="_blank" rel="noopener" style="width:100%;margin-top:6px">عرض الفاتورة</a></div>';
    if(ca) ca.innerHTML = '<div class="pbar"><button class="btn gold" id="ordDone" style="flex:1">تمام</button></div>';
    var d=$('#ordDone'); if(d) d.onclick=function(){ backOrClose(); };
    $('#cartCount').hidden=true; $('#fab').classList.remove('on'); var nc=$('#navCartCount'); if(nc) nc.hidden=true;
    var fc=$('#fabCount'); if(fc) fc.textContent='0';
    toast('تم تسجيل طلبك ✓');
  }
  function submitOrder(items,name,phone,addr,note,payFrom){
    var btn=$('#sendOrder'); if(btn){ btn.disabled=true; btn.textContent='بنسجّل طلبك…'; }
    var fallback=function(){
      if(btn){ btn.disabled=false; btn.textContent='إتمام الطلب'; }
      toast('بنكمّل الطلب على واتساب');
      sendOrderWhatsApp(items,name,phone,addr,note,true);
    };
    if(!S.cloud){ fallback(); return; }
    var pl = orderPayload(items,name,phone,addr,note,payFrom);
    var cu = custOf();
    if(cu){ pl.token = cu.token; }
    if(state.coupon){ pl.coupon = state.coupon.code; }
    var body = { action:'order', order: pl };
    fetch(S.cloud,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)})
      .then(function(r){ return r.json(); })
      .then(function(j){ if(j && j.ok){ orderDone(j); } else { fallback(); } })
      .catch(fallback);
  }
  function orderOne(){
    var p = state.cur; if(!p) return;
    var L = ['استفسار/طلب من متجر '+(S.name||''),'----------------------',
      '• '+p.n+' × '+state.qty+' — '+(function(){var e=effPrice(p,liveOffer()); return e.now!=null? money(e.now*state.qty):'السعر على واتساب';})(),
      shareUrl(p.id),
      '----------------------','عايز أطلب القطعة دي'];
    window.open('https://wa.me/'+(S.wa||'')+'?text='+encodeURIComponent(L.join('\n')),'_blank');
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function(e){
    var szb = e.target && e.target.closest ? e.target.closest('[data-sz]') : null;
    if(szb){
      e.stopPropagation();
      state.sizes[szb.dataset.sz] = szb.dataset.v;
      save('wk_sizes_v1', state.sizes);
      document.querySelectorAll('[data-sz]').forEach(function(b){
        b.classList.toggle('on', b.dataset.sz===szb.dataset.sz && b.dataset.v===szb.dataset.v);
      });
      var hh=document.getElementById('szHint');
      if(hh){ hh.classList.remove('warn'); hh.textContent='المقاس المختار: '+szb.dataset.v; }
      return;
    }
  }, true);
  document.addEventListener('change', function(e){
    if(e.target && e.target.id==='cGov'){
      state.gov = e.target.value; save('wk_gov_v1', state.gov); paintCart(); return;
    }
    var sel = e.target && e.target.closest ? e.target.closest('[data-szfor]') : null;
    if(sel){
      state.sizes[sel.dataset.szfor] = sel.value;
      save('wk_sizes_v1', state.sizes);
    }
  });
  document.addEventListener('click', function(e){
    var t = e.target;
    if(t.id==='vClose' || t.id==='viewer'){ if(viewerPushed){ history.back(); } else { closeViewer(); } return; }
    if(t.closest('[data-close]')) { backOrClose(); return; }
    if(t.closest('[data-offer]')){ goView('offers'); return; }
    var favB=t.closest('[data-fav]');
    if(favB){ e.stopPropagation(); toggleFav(favB.dataset.fav);
      if(favB.classList.contains('favline')){ favB.classList.toggle('on',isFav(favB.dataset.fav)); favB.textContent=isFav(favB.dataset.fav)?'♥ في المفضلة':'♡ ضيفي للمفضلة'; }
      return; }
    if(t.closest('[data-clear-filters]')){
      state.q=''; state.cat='الكل'; state.price='all'; state.material='all'; state.favOnly=false; resetLimit();
      var si=$('#searchInput'); if(si) si.value='';
      var ps=$('#priceSel'); if(ps) ps.value='all';
      var ms=$('#materialSel'); if(ms) ms.value='all';
      paintFav(); render(); applyView('cats',null,true); return;
    }
    var sim=t.closest('[data-similar]');
    if(sim){ openProduct(sim.dataset.similar); var sc=$('#pBody'); if(sc) sc.scrollTop=0; return; }
    var rec=t.closest('[data-recent]');
    if(rec){ openProduct(rec.dataset.recent); return; }
    var sugAll=t.closest('[data-suggest-all]');
    if(sugAll){ state.q=sugAll.dataset.suggestAll; var si2=$('#searchInput'); if(si2) si2.value=state.q; var cs2=$('#clearSearch'); if(cs2) cs2.hidden=false; goView('cats'); return; }
    var sugCat=t.closest('[data-suggest-cat]');
    if(sugCat){ state.q=sugCat.dataset.suggestLabel; var si3=$('#searchInput'); if(si3) si3.value=state.q; var cs3=$('#clearSearch'); if(cs3) cs3.hidden=false; goView('cat',sugCat.dataset.suggestCat); return; }
    var adEl=t.closest('[data-ad-dest]');
    if(adEl){ goAdDest({type:adEl.dataset.adDest,value:adEl.dataset.adValue||''}); return; }
    if(t.closest('[data-go-home]')){ goView('home'); return; }
    if(t.closest('[data-go-cats]')){ goView('cats'); return; }
    if(t.closest('[data-go-all]')){ goView('cats'); return; }
    var chip = t.closest('.chip');
    if(chip){ var cc=chip.dataset.cat; if(cc==='الكل') goView('cats'); else if(cc==='__offer__') goView('offers'); else goView('cat',cc); return; }
    var add = t.closest('[data-add]');
    if(add){ e.stopPropagation(); addToCart(add.dataset.add,1); return; }
    var card = t.closest('.card');
    if(card){ openProduct(card.dataset.id); return; }
    var mi = t.closest('[data-m]'), pl = t.closest('[data-p]');
    if(mi){ var id=mi.dataset.m; state.cart[id]--; if(state.cart[id]<=0) delete state.cart[id]; save('wk_cart_v1',state.cart); paintCart(); return; }
    if(pl){ var id2=pl.dataset.p; state.cart[id2]++; save('wk_cart_v1',state.cart); paintCart(); return; }
    var del = t.closest('[data-del]');
    if(del){ delete state.cart[del.dataset.del]; save('wk_cart_v1',state.cart); paintCart(); toast('اتحذف من السلة'); return; }
    var md = t.closest('[data-mode]');
    if(md){ state.mode = md.dataset.mode; paintCart(); return; }
  });
  var btnAbout=$('#btnAbout');
  if(btnAbout) btnAbout.onclick=function(){
    var src=$('#socialRow'), dst=$('#aboutSocial');
    if(src && dst && !dst.children.length) dst.innerHTML=src.innerHTML;
    renderSocial(state.data && state.data.shop);
    openSheet('#aboutSheet','about');
  };
  window.__wkNtfOpen = function(){ openSheet('#ntfSheet','ntf'); };
  $('#btnCart').onclick = function(){ paintCart(); openSheet('#cartSheet','cart'); paintNav(); };
  var btnFav=$('#btnFav');
  if(btnFav) btnFav.onclick=function(){ goView('fav'); };
  var favT=$('#favToggle');
  if(favT) favT.onclick=function(){ if(state.favOnly) goView('cats'); else goView('fav'); };
  var priceSel=$('#priceSel');
  if(priceSel) priceSel.addEventListener('change',function(){ state.price=priceSel.value; resetLimit(); grid(); });
  var matSel=$('#materialSel');
  if(matSel) matSel.addEventListener('change',function(){ state.material=matSel.value; resetLimit(); grid(); });
  var loadMore=$('#loadMore');
  if(loadMore) loadMore.onclick=function(){ state.limit+=48; grid(); };
  var clearS=$('#clearSearch');
  if(clearS) clearS.onclick=function(){ state.q=''; $('#searchInput').value=''; clearS.hidden=true; resetLimit(); grid(); $('#searchInput').focus(); };
  document.querySelectorAll('[data-nav]').forEach(function(b){
    b.onclick=function(){
      var k=b.dataset.nav;
      if(k==='home'){ goView('home'); }
      else if(k==='cats'){ goView('cats'); }
      else if(k==='fav'){ goView('fav'); }
      else if(k==='cart'){ paintCart(); openSheet('#cartSheet','cart'); paintNav(); }
      else if(k==='account'){ location.href='account.html'; }
    };
  });
  var vPrev=$('#vPrev'), vNext=$('#vNext');
  if(vPrev) vPrev.onclick=function(e){ e.stopPropagation(); viewerGo(-1); };
  if(vNext) vNext.onclick=function(e){ e.stopPropagation(); viewerGo(1); };
  $('#fab').onclick = function(){ paintCart(); openSheet('#cartSheet','cart'); paintNav(); };
  $('#btnSearch').onclick = function(){ if(state.view==='home') applyView('cats',null,true); var b=$('#searchBox'); b.classList.add('on'); $('#searchInput').focus(); };
  $('#searchInput').addEventListener('input', function(e){ state.q = e.target.value; resetLimit(); var cs=$('#clearSearch'); if(cs) cs.hidden=!state.q; if(state.view==='home') applyView('cats',null,true); else grid(); });
  var sortSel=document.getElementById('sortSel');
  if(sortSel) sortSel.addEventListener('change', function(){ state.sort=sortSel.value; resetLimit(); grid(); });
  var photoTgl=document.getElementById('onlyPhotos');
  if(photoTgl){ photoTgl.checked=state.onlyPhotos; photoTgl.addEventListener('change', function(){ state.onlyPhotos=photoTgl.checked; resetLimit(); grid(); }); }
  var footWa=$('#footWa'); if(footWa) footWa.href = 'https://wa.me/'+(S.wa||'');
  var heroWa=$('#heroWa'); if(heroWa) heroWa.href='https://wa.me/'+(S.wa||'');
  document.addEventListener('keydown', function(e){ var adEl=e.target&&e.target.closest?e.target.closest('.adbanner-link'):null; if(adEl&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); goAdDest({type:adEl.dataset.adDest,value:adEl.dataset.adValue||''}); return; } if(e.key==='Escape'){ if($('#viewer').classList.contains('on')){ if(viewerPushed){ history.back(); } else { closeViewer(); } } else backOrClose(); } else if($('#viewer').classList.contains('on') && e.key==='ArrowLeft'){ viewerGo(1); } else if($('#viewer').classList.contains('on') && e.key==='ArrowRight'){ viewerGo(-1); } });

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
    var later=$('#updLater');
    if(later) later.onclick=function(){ b.hidden=true; };
  }
  function wkApplyUpdate(v){
    if(!v) return;
    if(wkSeen()===v) return;
    if(wkSeen()===''){ wkMark(v); return; }   /* أول فتحة: مفيش تحديث مطلوب */
    /* مفيش ريلود لوحدنا أبدًا: شريط صغير والمستخدمة هي اللي تحدّث وقت ما تحب */
    wkBanner(v);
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
    setInterval(function(){ if(!document.hidden) wkCheck(); }, 5*60*1000);
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) wkCheck(); });
    window.addEventListener('focus', function(){ wkCheck(); });
    window.addEventListener('online', function(){ wkCheck(); });
  }
  /* ---------- تثبيت التطبيق على الشاشة الرئيسية ---------- */
  var deferredPrompt = null;
  var installCard = $('#installCard');
  var installBtn = $('#installBtn');
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  function installDismissed(){
    try{ var t=+localStorage.getItem('wk_install_dismissed_at')||0; return t && (Date.now()-t < 14*24*60*60*1000); }catch(e){ return false; }
  }
  function showInstallCard(){
    if(standalone || installDismissed()) return;
    if(installCard) installCard.hidden=false;
  }
  function hideInstallCard(){ if(installCard) installCard.hidden=true; }
  function promptInstall(){
    if(!deferredPrompt){ openInstallHelp(); return; }
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function(choice){
      if(choice && choice.outcome!=='accepted'){ try{ localStorage.setItem('wk_install_dismissed_at', String(Date.now())); }catch(e){} }
      deferredPrompt=null; hideInstallCard();
    }).catch(function(){ deferredPrompt=null; });
  }
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault(); deferredPrompt=e;
    var nowBtn=$('#installNowBtn'); if(nowBtn) nowBtn.hidden=false;
    showInstallCard();
  });
  if(installBtn) installBtn.onclick=promptInstall;
  var installDismiss=$('#installDismiss');
  if(installDismiss) installDismiss.onclick=function(){
    try{ localStorage.setItem('wk_install_dismissed_at', String(Date.now())); }catch(e){}
    hideInstallCard();
  };
  window.addEventListener('appinstalled', function(){
    standalone=true; hideInstallCard(); closeInstallHelp();
    try{ localStorage.removeItem('wk_install_dismissed_at'); }catch(e){}
    toast('اتثبّت التطبيق على شاشتك ✓');
  });
  function openInstallHelp(){
    var sh=$('#installSheet'); if(!sh) return;
    var nowBtn=$('#installNowBtn'); if(nowBtn) nowBtn.hidden=!deferredPrompt;
    sh.classList.add('on'); document.body.style.overflow='hidden';
  }
  function closeInstallHelp(){
    var sh=$('#installSheet'); if(sh) sh.classList.remove('on');
    if(!document.querySelector('.sheet.on')) document.body.style.overflow='';
  }
  var helpBtn=$('#installHelpBtn');
  if(helpBtn){
    if(standalone) helpBtn.hidden=true;
    helpBtn.onclick=openInstallHelp;
  }
  document.addEventListener('click', function(e){
    if(e.target.closest('[data-close-install]')){ closeInstallHelp(); return; }
    if(e.target.closest('#installNowBtn')){ closeInstallHelp(); promptInstall(); }
  });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape') closeInstallHelp(); });
  if(isIOS && !standalone) showInstallCard();

  /* ---------- حالة الاتصال ---------- */
  function paintOnline(){
    var bar=$('#offlineBar'); if(bar) bar.hidden=!!navigator.onLine;
  }
  window.addEventListener('offline', paintOnline);
  window.addEventListener('online', function(){ paintOnline(); toast('رجع النت ✓ بنحدّث المنتجات'); });
  paintOnline();

  window.__wk = { open:function(id){ openProduct(id,true); }, get:function(){ return state.data; } };
  renderSocial((window.SHOP||{}));
  function captureRef(){
    try{
      var m=location.search.match(/[?&]ref=([^&]+)/);
      if(m && m[1]){ localStorage.setItem('wk_ref', decodeURIComponent(m[1])); }
    }catch(e){}
  }
  function startStore(){
    var cached=load('wk_data_v1',null);
    if(cached&&cached.products&&cached.products.length){
      try{ state.data=cached; state.pricesReady=true; render(); paintCart(); renderSocial(cached.shop); if(window.__wkHideSplash) window.__wkHideSplash(); }catch(e){}
    }
    loadData().then(function(d){ state.data = d; state.pricesReady=true; render(); paintCart(); renderSocial(d.shop); if(window.__wkHideSplash) window.__wkHideSplash();
        if(!new URLSearchParams(location.search).get('p')) applyHash(true);
        var pid=new URLSearchParams(location.search).get('p') || ((location.hash.match(/^#p=(.+)$/)||[])[1]||'');
        if(pid) openProduct(decodeURIComponent(pid), true);
      })
      .catch(function(){
        if(window.__wkHideSplash) window.__wkHideSplash();
        /* فشل تحديث الأسعار: لو فيه نسخة محفوظة بنكمل بيها (هي اللي معروضة أصلاً).
           لو مفيش، بنعرض المنتجات بس من غير أي سعر لحد ما الأسعار توصل. */
        if(state.data){ toast('مش قادرين نحدّث الأسعار دلوقتي — دي آخر أسعار وصلتنا'); return; }
        fetchJson('data.json', 8000).then(function(d){
          if(!validData(d)) throw 0;
          state.data = d; state.pricesReady = false; render(); paintCart();
          if(!new URLSearchParams(location.search).get('p')) applyHash(true);
          toast('الأسعار لسه بتتحمّل — الأوردر مقفول لحد ما توصل');
        }).catch(function(){
          var err='<div class="empty" style="grid-column:1/-1">مش قادر أحمّل المنتجات دلوقتي، اتأكدي من النت وجرّبي تاني<br><button type="button" class="btn gold" id="dataRetry" style="margin-top:12px">إعادة المحاولة</button></div>';
          $('#grid').innerHTML=err;
          var ads=$('#homeAds'); if(ads) ads.innerHTML=err.replace('id="dataRetry"','id="dataRetry2"');
          ['dataRetry','dataRetry2'].forEach(function(id){ var b=document.getElementById(id); if(b) b.onclick=startStore; });
        });
      });
  }
  /* زر السلة العايم: يختفي وهو فوق كارت التثبيت، ويرجع لما الكارت يطلع من الشاشة */
  (function(){
    var card=$('#installCard');
    if(!card || !('IntersectionObserver' in window)) return;
    try{
      new IntersectionObserver(function(es){
        es.forEach(function(e){ document.body.classList.toggle('fab-hold', !!e.isIntersecting); });
      },{threshold:0.04}).observe(card);
    }catch(e){}
  })();
  captureRef();
  startStore();
})();
