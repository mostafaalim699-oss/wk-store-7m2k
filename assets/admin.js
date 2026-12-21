(function(){
  var S = window.SHOP || {};
  var LS='wk_admin_v1', LSCODE='wk_code';
  var st={ data:null, tab:'products', q:'', editing:null };
  var $=function(s,r){return (r||document).querySelector(s)};
  function load(k,d){ try{var v=JSON.parse(localStorage.getItem(k)); return v||d}catch(e){return d} }
  function save(k,v){ try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('الذاكرة اتملّت — امسحي صور قديمة')} }
  function money(n){ return n==null?'—':'\u2066'+n.toLocaleString('en-US')+' ج.م\u2069' }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}) }
  function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},2000)}
  function retail(w){ return Math.round((w*(S.markup||0.15)+w)/5)*5 }

  function cloud(path){ return S.cloud ? S.cloud+(S.cloud.indexOf('?')>-1?'&':'?')+path : ''; }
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
      if(v === (S.code||'4471')){ localStorage.setItem(LSCODE,v); enter(); }
      else toast('الكود غلط');
    };
    $('#code').addEventListener('keydown',function(e){ if(e.key==='Enter') $('#go').click(); });
  }
  function enter(){
    $('#gate').hidden=true; $('#app').hidden=false; $('#bar').hidden=false;
    var local = load(LS, null);
    if(local){ st.data=local; renderAll(); refreshFromCloud(); }
    else {
      fetch(cloud('action=data')||'data.json',{cache:'no-store'}).then(function(r){return r.json()}).then(function(d){
        st.data={shop:d.shop||{},cats:d.cats||[],products:(d.products||[]).map(function(p){return {id:p.id,n:p.n,c:p.c,p:p.p,w:null,ph:p.ph||[],d:p.d||'',s:p.s==null?1:p.s}}), hidden:d.hidden||[]};
        renderAll();
      });
    }
  }
  function refreshFromCloud(){
    if(!S.cloud) return;
    fetch(cloud('action=data'),{cache:'no-store'}).then(function(r){return r.json()}).then(function(d){
      if(!d||!d.products) return;
      var cur=JSON.stringify(st.data.products);
      var fresh=(d.products||[]).map(function(p){return {id:p.id,n:p.n,c:p.c,p:p.p,w:p.w==null?null:p.w,ph:p.ph||[],d:p.d||'',s:p.s==null?1:p.s}});
      if(JSON.stringify(fresh)!==cur){ st.data.products=fresh; st.data.cats=d.cats||st.data.cats; st.data.hidden=d.hidden||[]; renderAll(); }
    }).catch(function(){});
  }

  /* ---------- render ---------- */
  function renderAll(){ renderList(); renderCats(); renderSettings(); }
  function renderList(){
    var q=st.q.trim();
    var list=st.data.products.filter(function(p){ return !q || (p.n+' '+p.c).indexOf(q)>-1 });
    $('#plist').innerHTML = list.length ? list.map(function(p){
      return '<div class="arow" data-id="'+esc(p.id)+'">'
        +'<img src="'+esc((p.ph||[])[0]||'')+'" alt="">'
        +'<div class="t"><b>'+esc(p.n)+'</b><span>'+esc(p.c)+' • '+money(p.p)+(p.w?(' • جملة '+money(p.w)):'')+(p.s===0?' • <span class="pill">خلص</span>':'')+'</span></div>'
        +'<button class="e" data-edit="'+esc(p.id)+'">✎</button></div>';
    }).join('') : '<div class="empty">مفيش منتجات</div>';
  }
  function renderCats(){
    $('#catList').innerHTML = (st.data.cats||[]).map(function(c){
      var n=st.data.products.filter(function(p){return p.c===c}).length;
      return '<div class="arow" style="padding:7px 10px"><div class="t"><b>'+esc(c)+'</b><span>'+n+' منتج</span></div><button class="e" data-delcat="'+esc(c)+'">✕</button></div>';
    }).join('');
  }
  function renderSettings(){
    $('#setWa').value = st.data.shop.wa || S.wa || '';
    $('#setName').value = st.data.shop.name || S.name || '';
    $('#setAddr').value = st.data.shop.addr || S.addr || '';
    $('#setCode').value = S.code || '4471';
    $('#cloudState').textContent = S.cloud ? 'النشر متصل ✓ — أي تعديل بيوصل للمتجر على طول.' : 'النشر مش متوصل لسه: التعديلات محفوظة على الموبايل ده بس. اضغط «تنزيل نسخة» وابعت الملف.';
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
      +'<div class="f"><label>اسم المنتج</label><input id="fName" value="'+esc(p.n)+'"></div>'
      +'<div class="f"><label>القسم</label><select id="fCat">'+cats+'</select></div>'
      +'<div class="f"><label>سعر الجملة (هو اللي بيتحسب منه القطاعي +'+(Math.round((S.markup||0.15)*100))+'%)</label><input id="fW" inputmode="numeric" value="'+(p.w==null?'':p.w)+'" placeholder="مثال: 90"></div>'
      +'<div class="f"><label>سعر القطاعي المعروض (يتحسب تلقائي)</label><input id="fP" inputmode="numeric" value="'+(p.p==null?'':p.p)+'"></div>'
      +'<div class="f"><label>الوصف (اختياري)</label><textarea id="fD" rows="2">'+esc(p.d||'')+'</textarea></div>'
      +'<div class="f"><label>الصور</label><label class="btn ghost" style="display:flex;padding:11px">📷 ضيف صور من الجاليري<input type="file" id="fFiles" accept="image/*" multiple hidden></label>'
      +'<div class="thumbs" id="thumbs">'+(p.ph||[]).map(function(src,i){return '<div class="th"><img src="'+esc(src)+'"><b data-rm="'+i+'">✕</b></div>'}).join('')+'</div></div>'
      +'<div class="f"><label>الكمية متوفرة؟</label><select id="fS"><option value="1"'+(p.s!==0?' selected':'')+'>متوفر</option><option value="0"'+(p.s===0?' selected':'')+'>خلص</option></select></div>'
      +'<div style="display:flex;gap:8px;margin-top:6px"><button class="btn primary" id="saveProd" style="flex:1">حفظ</button><button class="btn ghost" id="cancelProd" style="flex:0 0 auto;padding:14px 16px">إلغاء</button>'
      +(p.id?'<button class="btn ghost" id="delProd" style="flex:0 0 auto;padding:14px 16px;color:#b3261e">حذف</button>':'')
      +'</div></div>';
    $('#fW').oninput=function(){ var w=parseFloat(this.value); $('#fP').value = isNaN(w)?'':retail(w); };
    $('#fFiles').onchange=addPhotos;
    $('#saveProd').onclick=saveProd;
    $('#cancelProd').onclick=function(){ st.editing=null; renderList(); };
    if($('#delProd')) $('#delProd').onclick=function(){
      if(!confirm('تحذف المنتج؟')) return;
      st.data.products=st.data.products.filter(function(x){return x.id!==p.id});
      st.editing=null; persist(); renderAll(); toast('اتحذف');
    };
    document.querySelectorAll('#thumbs [data-rm]').forEach(function(b){
      b.onclick=function(){ st.editing.ph.splice(+b.dataset.rm,1); paintEditor(); };
    });
  }
  function compress(file){
    return new Promise(function(res){
      var img=new Image(), fr=new FileReader();
      fr.onload=function(){ img.src=fr.result };
      img.onload=function(){
        var m=Math.max(img.width,img.height), sc=Math.min(1,900/m);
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
        if(S.cloud){
          return api({code:localStorage.getItem(LSCODE),action:'upload',name:'p'+Date.now()+'.jpg',mime:'image/jpeg',b64:o.b64})
            .then(function(r){ if(r&&r.url) p.ph.push(r.url); })
            .catch(function(){ p.ph.push(o.dataUrl); });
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
    p.d=$('#fD').value.trim();
    p.s=+$('#fS').value;
    if(!p.n){ toast('اكتب اسم المنتج'); return; }
    if(!p.c){ toast('اختار قسم'); return; }
    if(!p.id){ p.id='p'+Date.now().toString(36); st.data.products.unshift(p); }
    else { st.data.products=st.data.products.map(function(x){return x.id===p.id?p:x}); }
    st.editing=null; persist(); renderAll(); toast('اتحفظ ✓');
  }
  function persist(){ save(LS, st.data); }
  function publicData(){
    return { shop:Object.assign({},S,st.data.shop), cats:st.data.cats,
      products:st.data.products.map(function(p){ return {id:p.id,n:p.n,c:p.c,p:p.p,ph:p.ph||[],d:p.d||'',s:p.s==null?1:p.s} }) };
  }
  function publish(){
    if(!S.cloud){ exportData(); toast('نزّلنا نسخة — ابعتها عشان تتنشر'); return; }
    toast('جاري النشر…');
    api({code:localStorage.getItem(LSCODE),action:'save',data:publicData()}).then(function(r){
      if(r&&r.ok){ toast('تم النشر ✓ المتجر اتحدّث'); } else { toast('فشل النشر: '+(r&&r.error||'')); }
    }).catch(function(){ toast('مش قادر أوصل للسيرفر'); });
  }
  function exportData(){
    var blob=new Blob([JSON.stringify(publicData(),null,1)],{type:'application/json'});
    var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='data.json'; a.click();
  }

  /* ---------- events ---------- */
  document.addEventListener('click',function(e){
    var t=e.target;
    var ed=t.closest('[data-edit]'); if(ed){ edit(ed.dataset.edit); return; }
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
      ['products','cats','settings'].forEach(function(x){ $('#tab-'+x).hidden = x!==st.tab });
      return;
    }
  });
  $('#newProd').onclick=function(){ st.editing={id:null,n:'',c:(st.data.cats||['حلق'])[0],w:null,p:null,ph:[],d:'',s:1}; paintEditor(); };
  $('#admSearch').addEventListener('input',function(e){ st.q=e.target.value; if(!st.editing) renderList(); });
  $('#addCat').onclick=function(){
    var v=$('#newCat').value.trim(); if(!v) return;
    if(st.data.cats.indexOf(v)>-1){ toast('القسم موجود'); return; }
    st.data.cats.push(v); $('#newCat').value=''; persist(); renderCats(); toast('اتضاف');
  };
  $('#saveSettings').onclick=function(){
    st.data.shop=st.data.shop||{};
    st.data.shop.wa=$('#setWa').value.replace(/\D/g,'');
    st.data.shop.name=$('#setName').value.trim();
    st.data.shop.addr=$('#setAddr').value.trim();
    var c=$('#setCode').value.trim(); if(c) { S.code=c; localStorage.setItem(LSCODE,c); }
    persist(); toast('اتحفظ ✓');
  };
  $('#publish').onclick=publish; $('#publish2').onclick=publish;
  $('#exportBtn').onclick=exportData;
  $('#importFile').onchange=function(e){
    var f=e.target.files[0]; if(!f) return;
    var fr=new FileReader();
    fr.onload=function(){ try{ var d=JSON.parse(fr.result); st.data.cats=d.cats||st.data.cats; st.data.products=(d.products||[]).map(function(p){return {id:p.id,n:p.n,c:p.c,p:p.p,w:p.w==null?null:p.w,ph:p.ph||[],d:p.d||'',s:p.s==null?1:p.s}}); persist(); renderAll(); toast('تم الاستيراد'); }catch(err){ toast('ملف غير صالح'); } };
    fr.readAsText(f);
  };
  boot();
})();
