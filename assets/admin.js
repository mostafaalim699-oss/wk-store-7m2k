(function(){
  var S = window.SHOP || {};
  var LS='wk_admin_v1', LSCODE='wk_code';
  var st={ data:null, tab:'products', q:'', afilter:'all', catFilter:'all', stockFilter:'all', editing:null };
  var $=function(s,r){return (r||document).querySelector(s)};
  function load(k,d){ try{var v=JSON.parse(localStorage.getItem(k)); return v||d}catch(e){return d} }
  function save(k,v){ try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('الذاكرة اتملّت — امسحي صور قديمة')} }
  function money(n){ return n==null?'—':'\u2066'+n.toLocaleString('en-US')+' ج.م\u2069' }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}) }
  function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},2000)}
  function retail(w){ return Math.round((w*(S.markup||0.15)+w)/5)*5 }

  function cloud(path){ return S.cloud ? S.cloud+(S.cloud.indexOf('?')>-1?'&':'?')+path : ''; }
  var GH = (S.gh||{});
  function ghToken(){ return localStorage.getItem('wk_gh_token')||''; }
  function b64utf8(str){ var bytes=new TextEncoder().encode(str); var bin=''; for(var i=0;i<bytes.length;i++) bin+=String.fromCharCode(bytes[i]); return btoa(bin); }
  function ghHeaders(){ return {'Authorization':'token '+ghToken(),'Accept':'application/vnd.github+json'}; }
  function ghGet(path){ return fetch('https://api.github.com/repos/'+GH.owner+'/'+GH.repo+'/contents/'+path+'?ref='+GH.branch,{headers:ghHeaders()}).then(function(r){ return r.ok? r.json(): null; }); }
  function ghPut(path,contentB64,message,sha){
    var body={message:message,content:contentB64,branch:GH.branch};
    if(sha) body.sha=sha;
    return fetch('https://api.github.com/repos/'+GH.owner+'/'+GH.repo+'/contents/'+path,{method:'PUT',headers:Object.assign({'Content-Type':'application/json'},ghHeaders()),body:JSON.stringify(body)})
      .then(function(r){ return r.json().then(function(j){ return {ok:r.ok,status:r.status,j:j}; }); });
  }
  function api(body){
    if(!S.cloud) return Promise.reject('no-cloud');
    return fetch(S.cloud,{method:'POST',body:JSON.stringify(body)}).then(function(r){return r.json()});
  }

  /* ---------- boot ---------- */
  function boot(){
    var code = localStorage.getItem(LSCODE);
    if(code) enter();
    $('#go').onclick=function(){
      var v=$('#code').value.trim();
      if(!v){ toast('اكتب الكود'); return; }
      toast('بنتأكد من الكود…');
      fetch(cloud('action=admin&code='+encodeURIComponent(v)),{cache:'no-store'})
        .then(function(r){ return r.json(); })
        .then(function(d){
          if(d && d.products){ localStorage.setItem(LSCODE, v); enter(); }
          else { toast('الكود غلط'); }
        })
        .catch(function(){ toast('مش قادر أوصل للسيرفر — جرّب تاني'); });
    };
    $('#code').addEventListener('keydown',function(e){ if(e.key==='Enter') $('#go').click(); });
  }
  function enter(){
    $('#gate').hidden=true; $('#app').hidden=false; $('#bar').hidden=false;
    var local = load(LS, null);
    if(local){ st.data=local; renderAll(); refreshFromCloud(); }
    else {
      fetch(cloud('action=admin&code='+(localStorage.getItem(LSCODE)||''))||'data.json',{cache:'no-store'}).then(function(r){return r.json()}).then(function(d){
        if(!d||d.error==='code'){ localStorage.removeItem(LSCODE); $('#gate').hidden=false; $('#app').hidden=true; $('#bar').hidden=true; toast('ادخل الكود'); return; }
        st.data={shop:d.shop||{},cats:d.cats||[],products:(d.products||[]).map(function(p){return {id:p.id,n:p.n,c:p.c,p:p.p,w:p.w==null?null:p.w,ph:p.ph||[],d:p.d||'',s:p.s==null?1:p.s,post:p.post||null,material:p.material||p.m||'',size:p.size||p.sz||'',color:p.color||p.col||'',was:p.was==null?null:p.was}}), hidden:d.hidden||[]};
        renderAll();
      });
    }
  }
  function refreshFromCloud(){
    if(!S.cloud) return;
    fetch(cloud('action=admin&code='+(localStorage.getItem(LSCODE)||'')),{cache:'no-store'}).then(function(r){return r.json()}).then(function(d){
      if(d&&d.error==='code'){ localStorage.removeItem(LSCODE); $('#gate').hidden=false; $('#app').hidden=true; $('#bar').hidden=true; return; }
      if(!d||!d.products) return;
      var cur=JSON.stringify(st.data.products)+'|'+JSON.stringify((st.data.shop||{}).offers||[])+'|'+JSON.stringify((st.data.shop||{}).ads||[]);
      var fresh=(d.products||[]).map(function(p){return {id:p.id,n:p.n,c:p.c,p:p.p,w:p.w==null?null:p.w,ph:p.ph||[],d:p.d||'',s:p.s==null?1:p.s,post:p.post||null,material:p.material||p.m||'',size:p.size||p.sz||'',color:p.color||p.col||'',was:p.was==null?null:p.was}});
      var freshOffers=(d.shop&&d.shop.offers)||[];
      var freshAds=(d.shop&&d.shop.ads)||[];
      var localHeader={headerImg:(st.data.shop||{}).headerImg,headerDest:(st.data.shop||{}).headerDest,headerDestValue:(st.data.shop||{}).headerDestValue,headerLink:(st.data.shop||{}).headerLink};
      if(JSON.stringify(fresh)+'|'+JSON.stringify(freshOffers)+'|'+JSON.stringify(freshAds)!==cur){
        st.data.products=fresh; st.data.cats=d.cats||st.data.cats; if(d.shop){ st.data.shop=Object.assign({},st.data.shop,d.shop); } st.data.hidden=d.hidden||[];
        st.data.shop=st.data.shop||{}; st.data.shop.offers=freshOffers; st.data.shop.ads=freshAds;
        ['headerImg','headerDest','headerDestValue','headerLink'].forEach(function(k){ if(st.data.shop[k]===undefined && localHeader[k]!==undefined) st.data.shop[k]=localHeader[k]; });
        renderAll();
      }
    }).catch(function(){});
  }

  function normAdm(v){ return String(v==null?'':v).toLowerCase().replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/زيركون|ذركون/g,'زركون').replace(/ستانلس|ستنلس/g,'ستانلس').trim(); }
  function hasPh(p){ return !!(p.ph&&p.ph[0]); }
  function missingSpecs(p){ return !String(p.material||'').trim() || !String(p.size||'').trim(); }
  function isReady(p){ return hasPh(p) && p.p!=null && p.s!==0; }
  function renderStats(){
    var el=$('#admStats'); if(!el||!st.data) return;
    var ps=st.data.products||[];
    var stats=[
      ['all',ps.length,'إجمالي المنتجات',0],
      ['ready',ps.filter(isReady).length,'جاهز بصورة وسعر',0],
      ['nophoto',ps.filter(function(p){return !hasPh(p)}).length,'ناقص صورة',1],
      ['noprice',ps.filter(function(p){return p.p==null}).length,'ناقص سعر',1],
      ['nospecs',ps.filter(missingSpecs).length,'ناقص خامة/مقاس',1],
      ['out',ps.filter(function(p){return p.s===0}).length,'خلص حاليًا',0]
    ];
    el.innerHTML=stats.map(function(x){ return '<button type="button" class="stat'+(x[3]&&x[1]?' warn':'')+(st.afilter===x[0]?' on':'')+'" data-afilter="'+x[0]+'"><b>'+x[1]+'</b><span>'+x[2]+'</span></button>'; }).join('');
    var cf=$('#admCatFilter');
    if(cf){
      var cur=st.catFilter;
      cf.innerHTML='<option value="all">كل الأقسام</option>'+(st.data.cats||[]).map(function(c){
        var n=ps.filter(function(p){return p.c===c}).length;
        return '<option value="'+esc(c)+'"'+(cur===c?' selected':'')+'>'+esc(c)+' ('+n+')</option>';
      }).join('');
    }
    document.querySelectorAll('#quickFilters .qf').forEach(function(b){ b.classList.toggle('on',b.dataset.afilter===st.afilter); });
  }

  /* ---------- render ---------- */
  function renderAll(){ renderStats(); renderList(); renderCats(); renderOffers(); renderHeaderAdmin(); renderAds(); renderSettings(); }
  function renderList(){
    var q=normAdm(st.q);
    var list=st.data.products.filter(function(p){
      if(q && normAdm(p.n+' '+p.c+' '+(p.material||'')).indexOf(q)<0) return false;
      if(st.catFilter!=='all' && p.c!==st.catFilter) return false;
      if(st.stockFilter==='in' && p.s===0) return false;
      if(st.stockFilter==='out' && p.s!==0) return false;
      if(st.afilter==='nophoto' && hasPh(p)) return false;
      if(st.afilter==='noprice' && p.p!=null) return false;
      if(st.afilter==='nospecs' && !missingSpecs(p)) return false;
      if(st.afilter==='ready' && !isReady(p)) return false;
      if(st.afilter==='out' && p.s!==0) return false;
      return true;
    });
    $('#plist').innerHTML = list.length ? list.map(function(p){
      var th = (p.ph&&p.ph[0]) ? '<img src="'+esc(p.ph[0])+'" alt="">' : '<img class="mk" src="logo.png" alt="">';
      return '<div class="arow" data-id="'+esc(p.id)+'">'
        + th
        +'<div class="t"><b>'+esc(p.n)+(hasPh(p)?'':' <span class="badge2">محتاج صورة</span>')+(p.p==null?' <span class="badge2">ناقص سعر</span>':'')+(missingSpecs(p)?' <span class="badge2">ناقص خامة/مقاس</span>':'')+'</b><span>'+esc(p.c)+' • '+money(p.p)+(p.w?(' • جملة '+money(p.w)):'')+(p.s===0?' • <span class="pill">خلص</span>':'')+(p.post?' • <a class="postlink" href="https://t.me/'+esc(S.channel||'M2ks1662017')+'/'+p.post+'" target="_blank" rel="noopener">البوست</a>':'')+'</span></div>'
        +'<button class="e" data-edit="'+esc(p.id)+'" aria-label="تعديل"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L20 8l-4-4L4 16v4z"/></svg></button></div>';
    }).join('') : '<div class="empty">مفيش منتجات</div>';
    var need = st.data.products.filter(function(p){ return !hasPh(p) }).length;
    if(need && st.afilter==='all' && !q) $('#plist').innerHTML = '<div class="hint" id="needPh" style="margin:0 0 10px">'+need+' منتج لسه محتاج صورة — دوس «ناقص صورة» فوق واشتغل عليهم واحد واحد.</div>' + $('#plist').innerHTML;
    if(list.length) $('#plist').innerHTML = '<div class="hint" style="margin:0 0 10px">ظاهر '+list.length+' من '+st.data.products.length+' منتج</div>' + $('#plist').innerHTML;
  }
  function renderCats(){
    var hidden=(st.data.shop&&st.data.shop.hiddenCats)||[];
    $('#catList').innerHTML = (st.data.cats||[]).map(function(c,i){
      var n=st.data.products.filter(function(p){return p.c===c}).length;
      var hid=hidden.indexOf(c)>-1;
      return '<div class="arow" style="padding:7px 10px"><div class="t"><b>'+esc(c)+(hid?' <span class="pill">مخفي من المتجر</span>':'')+'</b><span>'+n+' منتج</span></div>'
        +'<div class="catbtns">'
        +(i>0?'<button data-catup="'+esc(c)+'" aria-label="تقديم القسم">↑</button>':'')
        +(i<(st.data.cats.length-1)?'<button data-catdown="'+esc(c)+'" aria-label="تأخير القسم">↓</button>':'')
        +'<button data-catrename="'+esc(c)+'" aria-label="تعديل اسم القسم">✎</button>'
        +'<button data-cathide="'+esc(c)+'" aria-label="'+(hid?'إظهار القسم':'إخفاء القسم')+'">'+(hid?'👁':'🙈')+'</button>'
        +'<button data-delcat="'+esc(c)+'" aria-label="حذف القسم">✕</button>'
        +'</div></div>';
    }).join('') || '<div class="empty">مفيش أقسام لسه</div>';
  }
  function renderSettings(){
    $('#setWa').value = st.data.shop.wa || S.wa || '';
    var so = st.data.shop.social || S.social || {};
    $('#setFb').value = so.facebook || '';
    $('#setTt').value = so.tiktok || '';
    $('#setIg').value = so.instagram || '';
    $('#setTg').value = so.telegram || (S.social&&S.social.telegram) || '';
    $('#setWa2').value = so.whatsapp || st.data.shop.wa || S.wa || '';
    $('#setFreeOver').value = st.data.shop.freeDeliveryOver || 1000;
    $('#setDeliveryNote').value = st.data.shop.deliveryNote || 'رسوم التوصيل على حسب المكان وبالاتفاق، وتُؤكد على واتساب قبل تأكيد الطلب';
    $('#setName').value = st.data.shop.name || S.name || '';
    $('#setAddr').value = st.data.shop.addr || S.addr || '';
  }


  /* ---------- العروض ---------- */
  function offersArr(){ st.data.shop=st.data.shop||{}; st.data.shop.offers=st.data.shop.offers||[]; return st.data.shop.offers; }
  function offerState(o){
    var t=new Date(); var m=t.getMonth()+1,d=t.getDate();
    var today=t.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(d<10?'0':'')+d;
    if(o.on===0) return ['متوقف','pill'];
    if(!o.from||!o.to) return ['ناقص تواريخ','pill'];
    if(today<o.from) return ['هيبدأ '+o.from,'pill'];
    if(today>o.to) return ['انتهى','pill'];
    return ['شغال دلوقتي','badge2'];
  }
  function renderOffers(){
    var el=$('#olist'); if(!el) return;
    var list=offersArr();
    el.innerHTML = list.length ? list.map(function(o){
      var stt=offerState(o);
      return '<div class="arow" data-oid="'+esc(o.id)+'">'
        + '<div class="t"><b>'+esc(o.name)+' <span class="'+stt[1]+'">'+stt[0]+'</span></b>'
        + '<span>'+esc(o.from||'—')+' ← '+esc(o.to||'—')+(o.pct?(' • خصم '+o.pct+'%'):' • بدون خصم')
        + ((o.cats&&o.cats.length)?(' • '+o.cats.join('، ')):'')+((o.ids&&o.ids.length)?(' • '+o.ids.length+' منتج'):'')+'</span></div>'
        + '<button class="e" data-oedit="'+esc(o.id)+'" aria-label="تعديل"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L20 8l-4-4L4 16v4z"/></svg></button></div>';
    }).join('') : '<div class="empty">مفيش عروض. اضغط «+ عرض جديد».</div>';
  }
  function newOffer(){ st.editingOffer={id:'o'+Date.now().toString(36),name:'',img:'',imgs:[],copy:'',cats:[],ids:[],pct:'',from:'',to:'',on:1}; paintOffer(); }
  function editOffer(id){ var o=offersArr().filter(function(x){return x.id===id})[0]; if(!o) return; st.editingOffer=JSON.parse(JSON.stringify(o)); if(!st.editingOffer.imgs){ st.editingOffer.imgs = st.editingOffer.img?[st.editingOffer.img]:[]; } paintOffer(); }
  function paintOffer(){
    var o=st.editingOffer, el=$('#olist');
    var cats=(st.data.cats||[]).map(function(c){
      var on=(o.cats||[]).indexOf(c)>-1;
      return '<label style="display:inline-flex;gap:6px;align-items:center;margin:0 0 8px 12px;font-size:12.5px"><input type="checkbox" data-ocat="'+esc(c)+'"'+(on?' checked':'')+'> '+esc(c)+'</label>';
    }).join('');
    var prods=(st.data.products||[]).map(function(p){
      var on=(o.ids||[]).indexOf(p.id)>-1;
      return '<option value="'+esc(p.id)+'"'+(on?' selected':'')+'>'+esc(p.n)+' — '+esc(p.c)+'</option>';
    }).join('');
    el.innerHTML =
      '<div class="form"><h3>'+(o.name?'تعديل عرض':'عرض جديد')+'</h3>'
      +'<div class="f"><label>اسم العرض (زي: عروض رأس السنة)</label><input id="oName" value="'+esc(o.name)+'"></div>'
      +'<div class="f"><label>صور البانر (اختياري — تقدر تختار أكتر من صورة وتترتب)</label>'
      +'<label class="btn ghost" style="display:flex;padding:11px">📷 ضيف صور من الجاليري<input type="file" id="oFile" accept="image/*" multiple hidden></label>'
      +((o.imgs||[]).length?'<div class="thumbs">'+(o.imgs||[]).map(function(src,i){return '<div class="th"><img src="'+esc(src)+'"><b data-ormimg="'+i+'">✕</b>'+(i>0?'<i data-oleft="'+i+'">‹</i>':'')+(i<(o.imgs.length-1)?'<i data-oright="'+i+'">›</i>':'')+'</div>'}).join('')+'</div>':'')+'</div>'
      +'<div class="f"><label>جملة قصيرة (اختياري)</label><textarea id="oCopy" rows="2">'+esc(o.copy)+'</textarea></div>'
      +'<div class="f"><label>الأقسام اللي عليها العرض (سيبها فاضية لو العرض بالمنتجات)</label><div>'+cats+'</div></div>'
      +'<div class="f"><label>أو اختار منتجات بعينها (اضغط Ctrl لاختيار أكتر من واحد)</label><select id="oIds" multiple size="6" style="width:100%">'+prods+'</select></div>'
      +'<div class="f"><label>نسبة الخصم % (سيبها فاضية لو العرض للعرض بس)</label><input id="oPct" inputmode="numeric" value="'+(o.pct||'')+'" placeholder="مثال: 20"></div>'
      +'<div class="f"><label>من تاريخ</label><input id="oFrom" type="date" value="'+esc(o.from||'')+'"></div>'
      +'<div class="f"><label>إلى تاريخ</label><input id="oTo" type="date" value="'+esc(o.to||'')+'"></div>'
      +'<div class="f"><label>الحالة</label><select id="oOn"><option value="1"'+(o.on!==0?' selected':'')+'>شغال</option><option value="0"'+(o.on===0?' selected':'')+'>متوقف</option></select></div>'
      +'<div style="display:flex;gap:8px;margin-top:6px"><button class="btn primary" id="oSave" style="flex:1">حفظ العرض</button><button class="btn ghost" id="oCancel" style="flex:0 0 auto;padding:14px 16px">إلغاء</button>'
      +'<button class="btn ghost" id="oDel" style="flex:0 0 auto;padding:14px 16px;color:#b3261e">حذف</button></div></div>';
    $('#oFile').onchange=function(e){
      var files=[].slice.call(e.target.files||[]); if(!files.length) return;
      st.editingOffer.imgs=st.editingOffer.imgs||[];
      Promise.all(files.map(function(f){ return compress(f).then(function(r){ return r.dataUrl; }); })).then(function(urls){
        urls.forEach(function(u){ st.editingOffer.imgs.push(u); });
        st.editingOffer.img=st.editingOffer.imgs[0]||'';
        paintOffer(); toast('الصور اتظبطت ('+st.editingOffer.imgs.length+')');
      });
    };
    document.querySelectorAll('[data-ormimg]').forEach(function(b){
      b.onclick=function(){ st.editingOffer.imgs.splice(+b.dataset.ormimg,1); st.editingOffer.img=st.editingOffer.imgs[0]||''; paintOffer(); };
    });
    document.querySelectorAll('[data-oleft]').forEach(function(b){
      b.onclick=function(){ var i=+b.dataset.oleft, im=st.editingOffer.imgs; var t=im[i-1]; im[i-1]=im[i]; im[i]=t; st.editingOffer.img=im[0]||''; paintOffer(); };
    });
    document.querySelectorAll('[data-oright]').forEach(function(b){
      b.onclick=function(){ var i=+b.dataset.oright, im=st.editingOffer.imgs; var t=im[i+1]; im[i+1]=im[i]; im[i]=t; st.editingOffer.img=im[0]||''; paintOffer(); };
    });
    $('#oCancel').onclick=function(){ st.editingOffer=null; renderOffers(); };
    $('#oDel').onclick=function(){
      if(!confirm('تحذف العرض؟')) return;
      st.data.shop.offers=offersArr().filter(function(x){return x.id!==o.id});
      st.editingOffer=null; persist(); renderOffers(); toast('اتحذف');
    };
    $('#oSave').onclick=function(){
      o.name=$('#oName').value.trim();
      o.copy=$('#oCopy').value.trim();
      o.cats=[].slice.call(document.querySelectorAll('[data-ocat]')).filter(function(c){return c.checked}).map(function(c){return c.dataset.ocat});
      o.ids=[].slice.call($('#oIds').selectedOptions||[]).map(function(x){return x.value});
      var pc=parseInt($('#oPct').value,10); o.pct=(isNaN(pc)||pc<=0)?0:Math.min(pc,90);
      o.imgs=(o.imgs||[]).slice(); o.img=o.imgs[0]||'';
      o.from=$('#oFrom').value; o.to=$('#oTo').value; o.on=+$('#oOn').value;
      if(!o.name){ toast('اكتب اسم العرض'); return; }
      if(!o.from||!o.to){ toast('حدد تاريخ البداية والنهاية'); return; }
      if(o.to<o.from){ toast('تاريخ النهاية قبل البداية'); return; }
      var list=offersArr(); var i=-1;
      for(var k=0;k<list.length;k++) if(list[k].id===o.id) i=k;
      if(i>-1) list[i]=o; else list.push(o);
      st.editingOffer=null; persist(); renderOffers(); toast('اتحفظ ✓ — اضغط نشر');
    };
  }

  /* ---------- إعلانات الرئيسية (بنرات يضيفها صاحب المحل) ---------- */
  function adDestOf(a){
    if(a.dest) return {dest:a.dest,value:a.destValue||''};
    var l=String(a.link||'').trim();
    if(l==='#offers'||l==='#cat=__offer__') return {dest:'offers',value:''};
    if(/^#cat=/.test(l)) return {dest:'cat',value:decodeURIComponent(l.slice(5))};
    if(/^#search=/.test(l)) return {dest:'search',value:decodeURIComponent(l.slice(8))};
    if(/^https?:\/\//i.test(l)) return {dest:'url',value:l};
    return {dest:'none',value:''};
  }
  function adDestLabel(a){
    var d=adDestOf(a);
    return d.dest==='offers'?'الزر يفتح: صفحة العروض':d.dest==='cat'?('الزر يفتح: قسم '+d.value):d.dest==='search'?('الزر يفتح: تشكيلة '+d.value):d.dest==='url'?('الزر يفتح: '+d.value):'بدون زر';
  }
  /* ---------- صورة الهيدر الكبيرة فوق البنرات ----------
     shop.headerImg اختيار صاحب المحل وله الأولوية؛ فاضي = الصورة
     الافتراضية img/header-home.svg. الربط اختياري بنفس وجهات البنرات. */
  function headerShop(){ st.data.shop=st.data.shop||{}; return st.data.shop; }
  function renderHeaderAdmin(){
    var prev=$('#headerPreview'); if(!prev||!st.data) return;
    var shop=headerShop();
    var img=String(shop.headerImg||'').trim();
    var isDefault=!/^(https?:\/\/|data:image\/|img\/)/i.test(img);
    if(isDefault) img='img/header-home.svg';
    prev.innerHTML='<img src="'+esc(img)+'" alt="" style="width:100%;height:auto;display:block">'
      +'<div style="padding:8px 12px;color:#F3D98B;font-size:13px">'+(isDefault?'دي الصورة الافتراضية المستلهمة من اللوجو':'دي صورتك المختارة — ليها الأولوية على الافتراضية')+'</div>';
    var urlEl=$('#headerImgUrl'); if(urlEl && document.activeElement!==urlEl) urlEl.value=/^https?:/.test(shop.headerImg||'')?shop.headerImg:'';
    var cur=adDestOf({dest:shop.headerDest,destValue:shop.headerDestValue,link:shop.headerLink});
    var destEl=$('#headerDest'); if(destEl) destEl.value=cur.dest||'none';
    var catEl=$('#headerDestCat');
    if(catEl) catEl.innerHTML=(st.data.cats||[]).map(function(c){return '<option value="'+esc(c)+'"'+(cur.dest==='cat'&&cur.value===c?' selected':'')+'>'+esc(c)+'</option>'}).join('');
    var sEl=$('#headerDestSearch'); if(sEl && document.activeElement!==sEl) sEl.value=cur.dest==='search'?cur.value:'';
    var uEl=$('#headerDestUrl'); if(uEl && document.activeElement!==uEl) uEl.value=cur.dest==='url'?cur.value:'';
    headerDestState();
  }
  function headerDestState(){
    var destEl=$('#headerDest'); if(!destEl) return;
    var d=destEl.value;
    var cw=$('#headerDestCatWrap'), sw=$('#headerDestSearchWrap'), uw=$('#headerDestUrlWrap');
    if(cw) cw.hidden=d!=='cat';
    if(sw) sw.hidden=d!=='search';
    if(uw) uw.hidden=d!=='url';
  }
  function wireHeaderAdmin(){
    var fileEl=$('#headerFile'); if(!fileEl||fileEl._wired) return; fileEl._wired=true;
    var destEl=$('#headerDest'); if(destEl) destEl.addEventListener('change',headerDestState);
    fileEl.onchange=function(e){
      var f=(e.target.files||[])[0]; if(!f) return;
      toast('جاري تجهيز صورة الهيدر…');
      compress(f,1600).then(function(o){
        function done(src){ headerShop().headerImg=src; persist(); renderHeaderAdmin(); toast('صورة الهيدر اتجهزت ✓ — اضغط نشر عشان تظهر في الرئيسية'); }
        if(ghToken()){
          var fn='img/header_'+Date.now()+'.jpg';
          ghPut(fn,o.b64,'صورة هيدر '+fn,null).then(function(r){ done(r&&r.ok?fn:o.dataUrl); }).catch(function(){ done(o.dataUrl); });
        } else done(o.dataUrl);
      });
    };
    var saveEl=$('#headerSave');
    if(saveEl) saveEl.onclick=function(){
      var shop=headerShop();
      var url=($('#headerImgUrl')?$('#headerImgUrl').value:'').trim();
      if(url){
        if(!/^https?:\/\//i.test(url)){ toast('رابط الصورة لازم يبدأ بـ https://'); return; }
        shop.headerImg=url;
      }
      var d=destEl?destEl.value:'none';
      var val=d==='cat'?($('#headerDestCat')?$('#headerDestCat').value:''):d==='search'?($('#headerDestSearch')?$('#headerDestSearch').value.trim():''):d==='url'?($('#headerDestUrl')?$('#headerDestUrl').value.trim():''):'';
      if(d==='search'&&!val){ toast('اكتب كلمة البحث أو التشكيلة'); return; }
      if(d==='url'&&!/^https?:\/\//i.test(val)){ toast('الرابط الخارجي لازم يبدأ بـ https://'); return; }
      shop.headerDest=d; shop.headerDestValue=val;
      shop.headerLink=d==='offers'?'#offers':d==='cat'?('#cat='+encodeURIComponent(val)):d==='search'?('#search='+encodeURIComponent(val)):d==='url'?val:'';
      persist(); renderHeaderAdmin(); toast('اتحفظ ✓ — اضغط نشر عشان يظهر في الرئيسية');
    };
    var resetEl=$('#headerReset');
    if(resetEl) resetEl.onclick=function(){
      if(!confirm('ترجع لصورة الهيدر الافتراضية؟')) return;
      var shop=headerShop(); shop.headerImg=''; shop.headerDest='none'; shop.headerDestValue=''; shop.headerLink='';
      persist(); renderHeaderAdmin(); toast('رجعت للافتراضي ✓ — اضغط نشر');
    };
  }
  function adsArr(){ st.data.shop=st.data.shop||{}; st.data.shop.ads=st.data.shop.ads||[]; return st.data.shop.ads; }
  function renderAds(){
    var el=$('#adlist'); if(!el||!st.data) return;
    var list=adsArr();
    el.innerHTML=list.length?list.map(function(a,i){
      var img=a.img?'<img src="'+esc(a.img)+'" alt="">':'<img class="mk" src="logo.png" alt="">';
      return '<div class="arow" data-adid="'+esc(a.id)+'">'+img
        +'<div class="t"><b>'+esc(a.title||'إعلان بدون عنوان')+' '+(a.on===0?'<span class="pill">متوقف</span>':'<span class="badge2">ظاهر في الرئيسية</span>')+'</b>'
        +'<span>'+esc(a.text||'')+(a.btn?(' • زر: '+esc(a.btn)):'')+' • '+esc(adDestLabel(a))+'</span></div>'
        +'<div class="catbtns">'
        +(i>0?'<button data-adup="'+esc(a.id)+'" aria-label="تقديم الإعلان">↑</button>':'')
        +(i<list.length-1?'<button data-addown="'+esc(a.id)+'" aria-label="تأخير الإعلان">↓</button>':'')
        +'<button data-adtoggle="'+esc(a.id)+'" aria-label="'+(a.on===0?'تفعيل الإعلان':'إيقاف الإعلان')+'">'+(a.on===0?'▶':'⏸')+'</button>'
        +'<button data-adedit="'+esc(a.id)+'" aria-label="تعديل الإعلان">✎</button>'
        +'</div></div>';
    }).join(''):'<div class="empty">لسه ما ضفتش إعلانات. اضغط «+ إعلان جديد» وضيف أول بنر للرئيسية.</div>';
  }
  function newAd(){ st.editingAd={id:'ad'+Date.now().toString(36),img:'',title:'',text:'',btn:'',link:'#offers',dest:'offers',destValue:'',on:1}; paintAd(); }
  function editAd(id){ var a=adsArr().filter(function(x){return x.id===id})[0]; if(!a) return; st.editingAd=JSON.parse(JSON.stringify(a)); paintAd(); }
  function paintAd(){
    var a=st.editingAd, el=$('#adlist'); if(!a||!el) return;
    var curDest=adDestOf(a);
    var catOpts=(st.data.cats||[]).map(function(c){return '<option value="'+esc(c)+'"'+(curDest.dest==='cat'&&curDest.value===c?' selected':'')+'>'+esc(c)+'</option>'}).join('');
    el.innerHTML=
      '<div class="form"><h3>'+(a.title?'تعديل إعلان':'إعلان جديد للرئيسية')+'</h3>'
      +'<div class="f"><label>معاينة البنر (بالعرض الكامل زي ما هيظهر في الرئيسية)</label><div id="adPreview" style="border:1px solid var(--line);border-radius:16px;overflow:hidden;background:#0B1119;color:#F5EFE0"></div></div>'
      +'<div class="f"><label>صورة البنر</label><label class="btn ghost" style="display:flex;padding:11px">📷 اختار صورة من موبايلك<input type="file" id="adFile" accept="image/*" hidden></label>'
      +'<p class="hint">البنر بيظهر بالعرض الكامل، فاختار صورة عريضة (أفقية) عشان تبان بأحلى شكل من غير قص.</p><input id="adImgUrl" placeholder="أو حط رابط صورة https://…" dir="ltr" style="margin-top:8px" value="'+esc(/^https?:/.test(a.img||'')?a.img:'')+'"></div>'
      +'<div class="f"><label>العنوان</label><input id="adTitle" value="'+esc(a.title||'')+'" placeholder="مثال: تشكيلة جديدة وصلت"></div>'
      +'<div class="f"><label>النص (اختياري)</label><textarea id="adText" rows="2" placeholder="جملة قصيرة تحت العنوان">'+esc(a.text||'')+'</textarea></div>'
      +'<div class="f"><label>الزر والبنر يدخّلوا العميلة على إيه؟</label><select id="adDest">'
      +'<option value="offers"'+(curDest.dest==='offers'?' selected':'')+'>صفحة العروض (كل اللي عليه خصم)</option>'
      +'<option value="cat"'+(curDest.dest==='cat'?' selected':'')+'>قسم معين من أقسام المتجر</option>'
      +'<option value="search"'+(curDest.dest==='search'?' selected':'')+'>بحث / تشكيلة بكلمة (زي فرزاتشي)</option>'
      +'<option value="url"'+(curDest.dest==='url'?' selected':'')+'>رابط خارجي (واتساب / صفحة)</option>'
      +'<option value="none"'+(curDest.dest==='none'?' selected':'')+'>بدون زر (بنر للعرض بس)</option></select>'
      +'<p class="hint">مثال: بنر «خصم 10%» اختار «صفحة العروض» فيظهر زر يدخّلها على العروض على طول، والضغط على البنر نفسه كمان بيودّي لنفس المكان.</p></div>'
      +'<div class="f" id="adDestCatWrap"><label>اختار القسم</label><select id="adDestCat">'+catOpts+'</select></div>'
      +'<div class="f" id="adDestSearchWrap"><label>كلمة البحث / التشكيلة</label><input id="adDestSearch" value="'+esc(curDest.dest==='search'?curDest.value:'')+'" placeholder="مثال: فرزاتشي"></div>'
      +'<div class="f" id="adDestUrlWrap"><label>الرابط الخارجي</label><input id="adDestUrl" dir="ltr" value="'+esc(curDest.dest==='url'?curDest.value:'')+'" placeholder="https://…"></div>'
      +'<div class="f" id="adBtnWrap"><label>نص الزر (سيبه فاضي وهيتكتب تلقائيًا)</label><input id="adBtn" value="'+esc(a.btn||'')+'" placeholder="مثال: شوفي العروض"></div>'
      +'<div class="f"><label>الحالة</label><select id="adOn"><option value="1"'+(a.on!==0?' selected':'')+'>ظاهر في الرئيسية</option><option value="0"'+(a.on===0?' selected':'')+'>متوقف</option></select></div>'
      +'<div style="display:flex;gap:8px;margin-top:6px"><button class="btn primary" id="adSave" style="flex:1">حفظ الإعلان</button><button class="btn ghost" id="adCancel" style="flex:0 0 auto;padding:14px 16px">إلغاء</button>'
      +'<button class="btn ghost" id="adDel" style="flex:0 0 auto;padding:14px 16px;color:#b3261e">حذف</button></div></div>';
    function destState(){
      var d=$('#adDest').value;
      $('#adDestCatWrap').hidden=d!=='cat';
      $('#adDestSearchWrap').hidden=d!=='search';
      $('#adDestUrlWrap').hidden=d!=='url';
      $('#adBtnWrap').hidden=d==='none';
      var def=d==='offers'?'شوفي العروض':d==='cat'?('شوفي قسم '+$('#adDestCat').value):d==='search'?('شوفي تشكيلة '+($('#adDestSearch').value.trim()||'…')):'شوفي التفاصيل';
      $('#adBtn').placeholder='مثال: '+def;
      return {dest:d,def:def};
    }
    function preview(){
      var ds=destState();
      var img=($('#adImgUrl').value.trim()||a.img||'');
      var t=$('#adTitle').value.trim(), x=$('#adText').value.trim(), b=ds.dest==='none'?'':($('#adBtn').value.trim()||ds.def);
      $('#adPreview').innerHTML=(img?'<img src="'+esc(img)+'" alt="" style="width:100%;aspect-ratio:21/9;object-fit:cover;object-position:center;display:block">':'')
        +'<div style="padding:14px 16px">'+(t?'<b style="font-size:19px;color:#F3D98B">'+esc(t)+'</b>':'<b style="color:#F3D98B">عنوان الإعلان</b>')
        +(x?'<div style="margin-top:5px;color:#E8E0CD">'+esc(x)+'</div>':'')
        +(b?'<div style="margin-top:10px"><span style="background:linear-gradient(135deg,#F3D98B,#D4AF37);color:#0B1119;font-weight:900;border-radius:999px;padding:8px 16px;display:inline-block">'+esc(b)+'</span></div>':'')
        +'</div>';
    }
    ['adTitle','adText','adBtn','adImgUrl','adDestSearch','adDestUrl'].forEach(function(id){ document.getElementById(id).addEventListener('input',preview); });
    ['adDest','adDestCat'].forEach(function(id){ document.getElementById(id).addEventListener('change',preview); });
    preview();
    $('#adFile').onchange=function(e){
      var f=(e.target.files||[])[0]; if(!f) return;
      toast('جاري تجهيز صورة الإعلان…');
      compress(f).then(function(o){
        function done(src){ a.img=src; $('#adImgUrl').value=/^https?:/.test(src)?src:''; preview(); toast('الصورة اتجهزت ✓'); }
        if(ghToken()){
          var fn='img/ad_'+Date.now()+'.jpg';
          ghPut(fn,o.b64,'صورة إعلان '+fn,null).then(function(r){ done(r&&r.ok?fn:o.dataUrl); }).catch(function(){ done(o.dataUrl); });
        } else done(o.dataUrl);
      });
    };
    $('#adCancel').onclick=function(){ st.editingAd=null; renderAds(); };
    $('#adDel').onclick=function(){
      if(!confirm('تحذف الإعلان؟')) return;
      st.data.shop.ads=adsArr().filter(function(x){return x.id!==a.id});
      st.editingAd=null; persist(); renderAds(); toast('اتحذف — اضغط نشر');
    };
    $('#adSave').onclick=function(){
      var url=$('#adImgUrl').value.trim();
      if(url) a.img=url;
      a.title=$('#adTitle').value.trim();
      a.text=$('#adText').value.trim();
      a.btn=$('#adBtn').value.trim();
      a.dest=$('#adDest').value;
      a.destValue=a.dest==='cat'?$('#adDestCat').value:a.dest==='search'?$('#adDestSearch').value.trim():a.dest==='url'?$('#adDestUrl').value.trim():'';
      a.link=a.dest==='offers'?'#offers':a.dest==='cat'?('#cat='+encodeURIComponent(a.destValue)):a.dest==='search'?('#search='+encodeURIComponent(a.destValue)):a.dest==='url'?a.destValue:'';
      a.on=+$('#adOn').value;
      if(!a.img&&!a.title&&!a.text){ toast('ضيف صورة أو عنوان على الأقل'); return; }
      if(a.dest==='search'&&!a.destValue){ toast('اكتب كلمة البحث أو التشكيلة'); return; }
      if(a.dest==='url'&&!/^https?:\/\//i.test(a.destValue)){ toast('الرابط الخارجي لازم يبدأ بـ https://'); return; }
      var list=adsArr(), i=-1;
      for(var k=0;k<list.length;k++) if(list[k].id===a.id) i=k;
      if(i>-1) list[i]=a; else list.push(a);
      st.editingAd=null; persist(); renderAds(); toast('اتحفظ ✓ — اضغط نشر عشان يظهر في الرئيسية');
    };
  }

  /* ---------- editor ---------- */
  function edit(id){
    var p = st.data.products.filter(function(x){return x.id===id})[0];
    if(!p) return;
    st.editing = JSON.parse(JSON.stringify(p));
    paintEditor();
  }
  function paintEditor(){
    var p=st.editing;
    var cats=(st.data.cats||[]).map(function(c){return '<option value="'+esc(c)+'"'+(c===p.c?' selected':'')+'>'+esc(c)+'</option>'}).join('');
    $('#plist').innerHTML =
      '<div class="form"><h3>'+(p.id?'تعديل منتج':'منتج جديد')+'</h3>'
      +'<div class="previewwrap"><div class="previewcard" id="prodPreview"></div><div class="warnbox" id="prodWarn" aria-live="polite"></div></div>'
      +'<div class="f"><label>اسم المنتج</label><input id="fName" value="'+esc(p.n)+'"></div>'
      +'<div class="f"><label>القسم</label><select id="fCat">'+cats+'</select></div>'
      +'<div class="f"><label>سعر الجملة (هو اللي بيتحسب منه القطاعي +'+(Math.round((S.markup||0.15)*100))+'%)</label><input id="fW" inputmode="numeric" value="'+(p.w==null?'':p.w)+'" placeholder="مثال: 90"></div>'
      +'<div class="f"><label>سعر القطاعي المعروض (يتحسب تلقائي)</label><input id="fP" inputmode="numeric" value="'+(p.p==null?'':p.p)+'"></div>'
      +'<div class="f"><label>السعر قبل الخصم (اختياري — يظهر مشطوب لو أكبر من سعر البيع)</label><input id="fWas" inputmode="numeric" value="'+(p.was==null?'':p.was)+'" placeholder="مثال: 300"></div>'
      +'<div class="f"><label>الوصف (اختياري)</label><textarea id="fD" rows="2">'+esc(p.d||'')+'</textarea></div>'
      +'<div class="f"><label>الخامة (اختياري)</label><input id="fMaterial" list="materialOpts" value="'+esc(p.material||'')+'" placeholder="مثال: استانلس / دهب صيني"><datalist id="materialOpts"><option value="استانلس"><option value="دهب صيني"><option value="استانلس مطلي دهب"></datalist></div>'
      +'<div class="f"><label>المقاس أو الطول (اختياري)</label><input id="fSize" list="sizeOpts" value="'+esc(p.size||'')+'" placeholder="مثال: مقاس 17 / طول 45 سم"><datalist id="sizeOpts"><option value="مقاس حر"><option value="طول 40 سم"><option value="طول 45 سم"><option value="طول 50 سم"></datalist></div>'
      +'<div class="f"><label>اللون (اختياري)</label><input id="fColor" list="colorOpts" value="'+esc(p.color||'')+'" placeholder="مثال: ذهبي / فضي"><datalist id="colorOpts"><option value="ذهبي"><option value="فضي"><option value="روز جولد"></datalist></div>'
      +(p.post?'<div class="f"><label>بوست تليجرام</label><div class="hint">https://t.me/'+esc(S.channel||'M2ks1662017')+'/'+p.post+'</div></div>':'')
      +'<div class="f"><label>الصور</label><label class="btn ghost" style="display:flex;padding:11px">📷 ضيف صور من الجاليري<input type="file" id="fFiles" accept="image/*" multiple hidden></label>'
      +'<p class="hint" style="margin:0 0 6px">أول صورة هي الرئيسية. استخدم الأسهم للترتيب و★ لاختيار الرئيسية.</p><div class="thumbs" id="thumbs">'+(p.ph||[]).map(function(src,i){return '<div class="th'+(i===0?' main':'')+'"><img src="'+esc(src)+'"><b data-rm="'+i+'" title="حذف الصورة">✕</b>'+(i>0?'<i data-imgmain="'+i+'" title="اجعلها الرئيسية">★</i><i data-imgleft="'+i+'" title="تقديم">›</i>':'')+(i<((p.ph||[]).length-1)?'<i data-imgright="'+i+'" title="تأخير">‹</i>':'')+'</div>'}).join('')+'</div></div>'
      +'<div class="f"><label>الكمية متوفرة؟</label><select id="fS"><option value="1"'+(p.s!==0?' selected':'')+'>متوفر</option><option value="0"'+(p.s===0?' selected':'')+'>خلص</option></select></div>'
      +'<div style="display:flex;gap:8px;margin-top:6px"><button class="btn primary" id="saveProd" style="flex:1">حفظ</button><button class="btn ghost" id="cancelProd" style="flex:0 0 auto;padding:14px 16px">إلغاء</button>'
      +(p.id?'<button class="btn ghost" id="delProd" style="flex:0 0 auto;padding:14px 16px;color:#b3261e">حذف</button>':'')
      +'</div></div>';
    $('#fW').oninput=function(){ var w=parseFloat(this.value); $('#fP').value = isNaN(w)?'':retail(w); paintPreview(); };
    ['fName','fCat','fP','fWas','fD','fMaterial','fSize','fColor','fS'].forEach(function(id){
      var el=document.getElementById(id); if(el){ el.addEventListener('input',paintPreview); el.addEventListener('change',paintPreview); }
    });
    paintPreview();
    $('#fFiles').onchange=addPhotos;
    $('#saveProd').onclick=saveProd;
    $('#cancelProd').onclick=function(){ st.editing=null; renderList(); };
    if($('#delProd')) $('#delProd').onclick=function(){
      if(!confirm('تحذف المنتج؟')) return;
      st.data.products=st.data.products.filter(function(x){return x.id!==p.id});
      st.editing=null; persist(); renderAll(); toast('اتحذف');
    };
    document.querySelectorAll('#thumbs [data-rm]').forEach(function(b){
      b.onclick=function(){ if(!confirm('تحذف الصورة دي من المنتج؟')) return; st.editing.ph.splice(+b.dataset.rm,1); paintEditor(); };
    });
    document.querySelectorAll('#thumbs [data-imgmain]').forEach(function(b){
      b.onclick=function(){ var i=+b.dataset.imgmain, ph=st.editing.ph; var x=ph.splice(i,1)[0]; ph.unshift(x); paintEditor(); toast('بقت الصورة الرئيسية ✓'); };
    });
    document.querySelectorAll('#thumbs [data-imgleft]').forEach(function(b){
      b.onclick=function(){ var i=+b.dataset.imgleft, ph=st.editing.ph; var t=ph[i-1]; ph[i-1]=ph[i]; ph[i]=t; paintEditor(); };
    });
    document.querySelectorAll('#thumbs [data-imgright]').forEach(function(b){
      b.onclick=function(){ var i=+b.dataset.imgright, ph=st.editing.ph; var t=ph[i+1]; ph[i+1]=ph[i]; ph[i]=t; paintEditor(); };
    });
  }
  function dupCandidates(name,cat,selfId){
    var n=normAdm(name); if(!n) return [];
    return (st.data.products||[]).filter(function(x){
      if(selfId && x.id===selfId) return false;
      var xn=normAdm(x.n);
      return xn===n || (x.c===cat && n.length>5 && (xn.indexOf(n)>-1 || n.indexOf(xn)>-1));
    }).slice(0,4);
  }
  function paintPreview(){
    var box=$('#prodPreview'), warn=$('#prodWarn'); if(!box||!st.editing) return;
    var name=($('#fName')||{}).value||'', cat=($('#fCat')||{}).value||'';
    var price=parseFloat(($('#fP')||{}).value), wholesale=parseFloat(($('#fW')||{}).value), was=parseFloat((($('#fWas')||{}).value));
    var mat=($('#fMaterial')||{}).value||'', size=($('#fSize')||{}).value||'', color=($('#fColor')||{}).value||'';
    var stock=+((($('#fS')||{}).value)||1);
    var img=(st.editing.ph&&st.editing.ph[0])?'<img src="'+esc(st.editing.ph[0])+'" alt="">':'<img src="logo.png" alt="" style="object-fit:contain;padding:22px">';
    box.innerHTML=img+'<div class="pb"><div class="pn2">'+esc(name||'اسم المنتج')+'</div><div class="pc">'+esc(cat)+(mat?' • '+esc(mat):'')+(size?' • '+esc(size):'')+(color?' • '+esc(color):'')+'</div><div class="pp">'+(!isNaN(was)&&!isNaN(price)&&was>price?'<s style="color:#a99e8d;font-size:11px">'+money(was)+'</s> ':'')+(isNaN(price)?'اسأل عن السعر':money(price))+(stock===0?' • خلص حاليًا':'')+'</div></div>';
    var msgs=[];
    if(!name.trim()) msgs.push('اكتب اسم المنتج.');
    if(!(st.editing.ph&&st.editing.ph[0])) msgs.push('لسه مفيش صورة — المنتج مش هيظهر افتراضيًا في المتجر لحد ما تضيف صورة.');
    if(isNaN(price)) msgs.push('لسه مفيش سعر قطاعي.');
    if(!isNaN(price)&&price<0) msgs.push('السعر ما ينفعش يبقى بالسالب.');
    if(!isNaN(wholesale)&&!isNaN(price)&&price<wholesale) msgs.push('تنبيه: سعر القطاعي أقل من الجملة.');
    if(!isNaN(was)&&!isNaN(price)&&was<=price) msgs.push('السعر قبل الخصم لازم يبقى أكبر من سعر البيع عشان يظهر كخصم.');
    if(!mat.trim()||!size.trim()) msgs.push('الخامة أو المقاس/الطول ناقصين — إضافتهم بتقلل أسئلة العملاء.');
    var dups=dupCandidates(name,cat,st.editing.id);
    if(dups.length) msgs.push('في منتج مشابه موجود: '+dups.map(function(x){return '«'+x.n+'»'}).join('، ')+' — اتأكد إنه مش تكرار قبل الحفظ.');
    warn.innerHTML=msgs.length?msgs.map(function(m){return '• '+esc(m)}).join('<br>'):'✓ المنتج جاهز من ناحية الصورة والسعر والبيانات الأساسية.';
  }
  function compress(file,maxPx){
    return new Promise(function(res){
      var img=new Image(), fr=new FileReader();
      fr.onload=function(){ img.src=fr.result };
      img.onload=function(){
        var m=Math.max(img.width,img.height), sc=Math.min(1,(maxPx||900)/m);
        var c=document.createElement('canvas'); c.width=img.width*sc; c.height=img.height*sc;
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        res({dataUrl:c.toDataURL('image/jpeg',0.78), b64:c.toDataURL('image/jpeg',0.78).split(',')[1]});
      };
      fr.readAsDataURL(file);
    });
  }
  function addPhotos(e){
    var files=[].slice.call(e.target.files||[]); if(!files.length) return;
    toast('جاري رفع الصور…');
    var p=st.editing; p.ph=p.ph||[];
    var seq=files.reduce(function(pr,f){return pr.then(function(){
      return compress(f).then(function(o){
        if(ghToken()){
          var fn='img/'+(p.id||('n'+Date.now().toString(36)))+'_'+Date.now()+'.jpg';
          return ghPut(fn,o.b64,'صورة '+fn,null).then(function(r){
            if(r&&r.ok){ p.ph.push(fn); } else { p.ph.push(o.dataUrl); toast('الصورة اتحفظت محلياً بس'); }
          });
        } else { p.ph.push(o.dataUrl); }
      });
    })},Promise.resolve());
    seq.then(function(){ paintEditor(); toast('تم'); });
  }
  function saveProd(){
    var p=st.editing;
    p.n=$('#fName').value.trim();
    p.c=$('#fCat').value;
    var w=parseFloat($('#fW').value); p.w=isNaN(w)?null:w;
    var pr=parseFloat($('#fP').value); p.p=isNaN(pr)?(p.w?retail(p.w):null):pr;
    var was=parseFloat($('#fWas').value); p.was=isNaN(was)?null:was;
    p.d=$('#fD').value.trim();
    p.material=$('#fMaterial').value.trim();
    p.size=$('#fSize').value.trim();
    p.color=$('#fColor').value.trim();
    p.s=+$('#fS').value;
    if(!p.n){ toast('اكتب اسم المنتج'); return; }
    if(!p.c){ toast('اختار قسم'); return; }
    if((p.p!=null&&p.p<0)||(p.w!=null&&p.w<0)||(p.was!=null&&p.was<0)){ toast('السعر ما ينفعش يبقى بالسالب'); return; }
    var dups=dupCandidates(p.n,p.c,p.id);
    var exact=dups.some(function(x){return normAdm(x.n)===normAdm(p.n)});
    if(exact && !confirm('في منتج بنفس الاسم موجود أصلًا. تحفظ برضه؟')) return;
    if((!hasPh(p)||p.p==null) && !confirm('المنتج لسه ناقص '+( !hasPh(p)?'صورة':'سعر')+'. تحفظه كمسودة وتكمله بعدين؟')) return;
    if(!p.id){ p.id='p'+Date.now().toString(36); st.data.products.unshift(p); }
    else { st.data.products=st.data.products.map(function(x){return x.id===p.id?p:x}); }
    st.editing=null; persist(); renderAll(); toast('اتحفظ ✓');
  }
  function persist(){ save(LS, st.data); }
  function publicData(){
    return { shop:Object.assign({},S,st.data.shop), cats:st.data.cats,
      products:st.data.products.map(function(p){ return {id:p.id,n:p.n,c:p.c,p:p.p,w:p.w,ph:p.ph||[],d:p.d||'',s:p.s==null?1:p.s,post:p.post||null,material:p.material||'',size:p.size||'',color:p.color||'',was:p.was==null?null:p.was} }) };
  }
  function publish(){
    if(S.cloud){ cloudPublish(); return; }
    if(!ghToken()){ toast('افتح الإعدادات وحط رمز النشر الأول'); return; }
    toast('جاري النشر…');
    var data=b64utf8(JSON.stringify(publicData()));
    ghGet('data.json').then(function(ex){
      var sha=ex&&ex.sha?ex.sha:null;
      return ghPut('data.json',data,'تحديث المتجر '+new Date().toISOString(),sha);
    }).then(function(res){
      if(res&&res.ok){ toast('اتنشر ✓ المتجر هيتحدّث خلال دقيقة'); }
      else if(res&&res.status===401){ toast('الرمز غلط أو منتهي'); }
      else { toast('فشل النشر: '+((res&&res.j&&res.j.message)||'')); }
    }).catch(function(){ toast('مش قادر أوصل لجيت هاب'); });
  }
  function cloudPublish(){
    toast('جاري النشر…');
    fetch(S.cloud,{method:'POST',body:JSON.stringify({code:localStorage.getItem(LSCODE)||'',action:'save',data:publicData()}),headers:{'Content-Type':'text/plain;charset=utf-8'}})
      .then(function(r){return r.json()})
      .then(function(j){ if(j&&j.ok){ toast('اتنشر ✓ المتجر هيتحدّث في ثانية'); }
        else if(j&&j.error==='code'){ localStorage.removeItem(LSCODE); toast('الكود اتغير — ادخل بالكود الجديد'); }
        else { toast('فشل النشر: '+((j&&j.error)||'')); } })
      .catch(function(){ toast('مش قادر أوصل للسيرفر'); });
  }
  function exportData(){
    var blob=new Blob([JSON.stringify(publicData(),null,1)],{type:'application/json'});
    var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='wk-store-backup-'+new Date().toISOString().slice(0,10)+'.json'; setTimeout(function(){URL.revokeObjectURL(a.href)},2000); a.click();
  }

  /* ---------- events ---------- */
  document.addEventListener('click',function(e){
    var t=e.target;
    var af=t.closest('[data-afilter]');
    if(af && !st.editing){ st.afilter=af.dataset.afilter; renderStats(); renderList(); return; }
    var ed=t.closest('[data-edit]'); if(ed){ edit(ed.dataset.edit); return; }
    var oe=t.closest('[data-oedit]'); if(oe){ editOffer(oe.dataset.oedit); return; }
    var ae=t.closest('[data-adedit]'); if(ae){ editAd(ae.dataset.adedit); return; }
    var at=t.closest('[data-adtoggle]');
    if(at){ var ad=adsArr().filter(function(x){return x.id===at.dataset.adtoggle})[0];
      if(ad){ ad.on=ad.on===0?1:0; persist(); renderAds(); toast(ad.on===0?'الإعلان اتوقف — اضغط نشر':'الإعلان بقى ظاهر — اضغط نشر'); } return; }
    var au=t.closest('[data-adup]'), adn=t.closest('[data-addown]');
    if(au||adn){
      var aid=(au||adn).dataset.adup||(au||adn).dataset.addown;
      var list=adsArr(), ix=-1;
      for(var k2=0;k2<list.length;k2++) if(list[k2].id===aid) ix=k2;
      var jx=au?ix-1:ix+1;
      if(ix>-1&&jx>=0&&jx<list.length){ var tmp=list[ix]; list[ix]=list[jx]; list[jx]=tmp; persist(); renderAds(); }
      return;
    }
    var cr=t.closest('[data-catrename]');
    if(cr){
      var old=cr.dataset.catrename;
      var nv=prompt('اسم القسم الجديد:',old);
      if(nv==null) return;
      nv=nv.trim();
      if(!nv){ toast('اكتب اسم القسم'); return; }
      if(nv!==old && st.data.cats.indexOf(nv)>-1){ toast('في قسم بنفس الاسم'); return; }
      st.data.cats=st.data.cats.map(function(x){return x===old?nv:x});
      st.data.products.forEach(function(p){ if(p.c===old) p.c=nv; });
      st.data.shop=st.data.shop||{}; st.data.shop.hiddenCats=(st.data.shop.hiddenCats||[]).map(function(x){return x===old?nv:x});
      persist(); renderAll(); toast('اتعدل اسم القسم ✓ — اضغط نشر'); return;
    }
    var ch=t.closest('[data-cathide]');
    if(ch){
      var hc=ch.dataset.cathide;
      st.data.shop=st.data.shop||{}; var hid=st.data.shop.hiddenCats||[];
      if(hid.indexOf(hc)>-1){ hid=hid.filter(function(x){return x!==hc}); toast('القسم بقى ظاهر في المتجر — اضغط نشر'); }
      else { hid.push(hc); toast('القسم اتخفى من المتجر — اضغط نشر'); }
      st.data.shop.hiddenCats=hid; persist(); renderCats(); return;
    }
    var cu=t.closest('[data-catup]'), cd=t.closest('[data-catdown]');
    if(cu||cd){
      var cc=(cu||cd).dataset.catup||(cu||cd).dataset.catdown;
      var ix=st.data.cats.indexOf(cc), jx=cu?ix-1:ix+1;
      if(ix>-1&&jx>=0&&jx<st.data.cats.length){ var tmp=st.data.cats[ix]; st.data.cats[ix]=st.data.cats[jx]; st.data.cats[jx]=tmp; persist(); renderCats(); }
      return;
    }
    var dc=t.closest('[data-delcat]');
    if(dc){
      var c=dc.dataset.delcat;
      if(st.data.products.some(function(p){return p.c===c})){ toast('القسم فيه منتجات — انقلها الأول'); return; }
      st.data.cats=st.data.cats.filter(function(x){return x!==c}); persist(); renderCats(); return;
    }
    var tab=t.closest('.tabs button');
    if(tab){
      st.tab=tab.dataset.tab;
      document.querySelectorAll('.tabs button').forEach(function(b){b.classList.toggle('on',b===tab)});
      ['products','cats','offers','ads','settings'].forEach(function(x){ $('#tab-'+x).hidden = x!==st.tab });
      return;
    }
  });
  function wireAll(){
  var _np=document.getElementById('newOffer'); if(_np) _np.onclick=newOffer;
  var _na=document.getElementById('newAd'); if(_na) _na.onclick=newAd;
  wireHeaderAdmin();
  $('#newProd').onclick=function(){ st.editing={id:null,n:'',c:(st.data.cats||['حلق'])[0],w:null,p:null,ph:[],d:'',s:1,material:'',size:'',color:'',was:null}; paintEditor(); };
  $('#admSearch').addEventListener('input',function(e){ st.q=e.target.value; if(!st.editing) renderList(); });
  var acf=$('#admCatFilter'); if(acf) acf.addEventListener('change',function(){ st.catFilter=acf.value; if(!st.editing) renderList(); });
  var asf=$('#admStockFilter'); if(asf) asf.addEventListener('change',function(){ st.stockFilter=asf.value; if(!st.editing) renderList(); });
  var eb2=$('#exportBtn2'); if(eb2) eb2.onclick=exportData;
  $('#addCat').onclick=function(){
    var v=$('#newCat').value.trim(); if(!v) return;
    if(st.data.cats.indexOf(v)>-1){ toast('القسم موجود'); return; }
    st.data.cats.push(v); $('#newCat').value=''; persist(); renderCats(); toast('اتضاف');
  };
  $('#saveSettings').onclick=function(){
    st.data.shop=st.data.shop||{};
    st.data.shop.wa=$('#setWa').value.replace(/\D/g,'');
    var fo=parseFloat($('#setFreeOver').value); st.data.shop.freeDeliveryOver=(isNaN(fo)||fo<=0)?1000:fo;
    st.data.shop.deliveryNote=$('#setDeliveryNote').value.trim();
    st.data.shop.name=$('#setName').value.trim();
    st.data.shop.addr=$('#setAddr').value.trim();
    st.data.shop.social = {
      facebook: $('#setFb').value.trim(),
      tiktok: $('#setTt').value.trim(),
      instagram: $('#setIg').value.trim(),
      telegram: $('#setTg').value.trim(),
      whatsapp: $('#setWa2').value.trim()
    };
    persist(); toast('اتحفظ ✓');
  };

  $('#publish').onclick=publish; $('#publish2').onclick=publish;
  $('#exportBtn').onclick=exportData;
  $('#importFile').onchange=function(e){
    var f=e.target.files[0]; if(!f) return;
    var fr=new FileReader();
    fr.onload=function(){ try{ var d=JSON.parse(fr.result); st.data.cats=d.cats||st.data.cats; st.data.products=(d.products||[]).map(function(p){return {id:p.id,n:p.n,c:p.c,p:p.p,w:p.w==null?null:p.w,ph:p.ph||[],d:p.d||'',s:p.s==null?1:p.s,post:p.post||null,material:p.material||p.m||'',size:p.size||p.sz||'',color:p.color||p.col||'',was:p.was==null?null:p.was}}); persist(); renderAll(); toast('تم الاستيراد'); }catch(err){ toast('ملف غير صالح'); } };
    fr.readAsText(f);
  };
  boot();
  }
  /* التجهيز بعد تحميل الصفحة، وأي غلط ما يوقفش اللوحة */
  try { wireAll(); } catch(e){}
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded', function(){ try{ wireAll(); }catch(e){} }); }

})();

/* QR المحل: نسخ رابط المتجر */
(function(){
  var b=document.getElementById('copyStoreLink'); if(!b) return;
  b.onclick=function(){
    var url='https://mostafaalim699-oss.github.io/wk-store-7m2k/';
    function done(){ b.textContent='اتنسخ الرابط ✓'; setTimeout(function(){ b.textContent='نسخ رابط المتجر'; },2200); }
    if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(url).then(done).catch(function(){ window.prompt('انسخ رابط المتجر:',url); }); }
    else window.prompt('انسخ رابط المتجر:',url);
  };
})();
