/* الواجهة الرئيسية: بنر بتدرّج + أقسام بالصور + مختارة من المحل + شريط ثقة */
(function(){
  var WA='201224075198';
  try{ if(window.SHOP && window.SHOP.wa) WA=String(window.SHOP.wa); }catch(e){}

  function el(html){ var d=document.createElement('div'); d.innerHTML=html.trim(); return d.firstChild; }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function scrollTo(sel){ var t=document.querySelector(sel); if(t) t.scrollIntoView({behavior:'smooth',block:'start'}); }

  /* البنر: جملة تانية + أزرار + شرايط ثقة */
  function hero(){
    var card=document.getElementById('homeIntroCard'); if(!card || card.dataset.h) return;
    card.dataset.h='1';
    var h2=card.querySelector('h2');
    if(h2) h2.innerHTML='كل اللي بتدوري عليه في مكان واحد';
    var cats=card.querySelector('.home-intro-cats');
    if(cats) cats.textContent='حلق • سلاسل • خواتم • أساور • غوايش • انسيالات • كوليهات • أطقم';
    var cta=el('<div class="hcta"><button class="hbtn gold" id="hGoCats" type="button">تصفّحي الأقسام</button>'
      +'<a class="hbtn ghost" href="https://wa.me/'+WA+'" target="_blank" rel="noopener">اطلبي على واتساب</a></div>');
    var tr=el('<div class="htrust"><span>🚚 توصيل لكل مكان</span><span>🏬 استلام من المحل</span></div>');
    if(!card.querySelector('.hcta')) card.appendChild(cta);
    if(!card.querySelector('.htrust')) card.appendChild(tr);
    var go=document.getElementById('hGoCats');
    if(go) go.onclick=function(){ var b=document.querySelector('[data-nav="cats"]'); if(b) b.click(); else scrollTo('#shop'); };
  }

  function catsSection(d){
    if(document.getElementById('hCats')) return;
    var host=document.getElementById('catsHost')||document.getElementById('catsView'); if(!host) return;
    var prods=d.products||[];
    var order=(d.cats&&d.cats.length)?d.cats:[];
    if(!order.length){ order=[]; prods.forEach(function(p){ if(order.indexOf(p.c)<0) order.push(p.c); }); }
    var count={}, firstImg={};
    prods.forEach(function(p){
      count[p.c]=(count[p.c]||0)+1;
      if(!firstImg[p.c] && p.ph && p.ph[0]) firstImg[p.c]=p.ph[0];
    });
    var tiles=order.filter(function(c){ return count[c]; }).map(function(c){
      var im=firstImg[c] ? '<img src="'+esc(firstImg[c])+'" alt="" decoding="async">' : '<img src="logo.png" alt="" style="object-fit:contain;padding:6px">';
      return '<button class="ctile" type="button" data-cat="'+esc(c)+'"><span class="cth">'+im+'</span><b>'+esc(c)+'</b><i>'+count[c]+' قطعة</i></button>';
    }).join('');
    /* كارتين مميزين في أول الشبكة: كل المنتجات + العروض */
    var special='<button class="ctile csp" type="button" data-go="all">'
        +'<span class="cth"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="8" height="8" rx="2.2"/><rect x="13.5" y="2.5" width="8" height="8" rx="2.2"/><rect x="2.5" y="13.5" width="8" height="8" rx="2.2"/><rect x="13.5" y="13.5" width="8" height="8" rx="2.2"/></svg></span>'
        +'<b>كل المنتجات</b></button>'
      +'<button class="ctile csp" type="button" data-go="offers">'
        +'<span class="cth"><span class="csp-pct" aria-hidden="true">%</span></span>'
        +'<b>العروض</b></button>';
    var sec=el('<section class="hcats" id="hCats"><div class="hhead"><h2>الأقسام</h2><span>'+prods.length+' منتج</span></div><div class="cgrid">'+special+tiles+'</div></section>');
    host.appendChild(sec);
    function jumpToProducts(){
      var t=document.getElementById('hAllHead')||document.querySelector('.toolbar')||document.getElementById('grid');
      if(t) t.scrollIntoView({behavior:'smooth',block:'start'});
    }
    sec.addEventListener('click', function(e){
      var t=e.target.closest('.ctile'); if(!t) return;
      var go=t.getAttribute('data-go');
      if(go==='all'){ jumpToProducts(); return; }
      if(go==='offers'){
        var chipOff=document.querySelector('#chips .chip[data-cat="__offer__"]');
        if(chipOff) chipOff.click();
        else { var ob=document.querySelector('[data-offer]'); if(ob) ob.click(); }
        return;
      }
      var c=t.getAttribute('data-cat');
      var chip=document.querySelector('#chips .chip[data-cat="'+c.replace(/"/g,'\\"')+'"]');
      if(chip){ chip.click(); }
      var s=document.getElementById('shop'); if(s) s.scrollIntoView({behavior:'smooth',block:'start'});
    });
  }

  function picksSection(d){
    if(document.getElementById('hPicks')) return;
    var prods=(d.products||[]).filter(function(p){ return p.ph && p.ph[0]; });
    prods.sort(function(a,b){
      var sa=(a.s===0?0:2)+(a.was&&a.p&&a.was>a.p?1:0)+(Math.min(3,(a.ph||[]).length)*0.1);
      var sb=(b.s===0?0:2)+(b.was&&b.p&&b.was>b.p?1:0)+(Math.min(3,(b.ph||[]).length)*0.1);
      return sb-sa;
    });
    var items=prods.slice(0,12);
    if(items.length<3) return;
    var cards=items.map(function(p){
      return '<button class="hpick" type="button" data-pid="'+esc(p.id)+'"><img src="'+esc(p.ph[0])+'" alt="" loading="lazy" decoding="async"><b>'+esc(p.n)+'</b><span>'+esc(p.c)+'</span></button>';
    }).join('');
    var sec=el('<section class="hpicks-sec" id="hPicks"><div class="hhead"><h2>مختارة من المحل</h2><button type="button" data-all>شوفي كل حاجة</button></div><div class="hpicks">'+cards+'</div></section>');
    var cats=document.getElementById('hCats');
    var anchor=cats?cats.nextSibling:document.getElementById('homeIntroCard').nextSibling;
    anchor.parentNode.insertBefore(sec, anchor);
    sec.addEventListener('click', function(e){
      var all=e.target.closest('[data-all]');
      if(all){ var s=document.getElementById('shop'); if(s) s.scrollIntoView({behavior:'smooth',block:'start'}); return; }
      var c=e.target.closest('.hpick'); if(!c) return;
      var id=c.getAttribute('data-pid');
      if(window.__wk && window.__wk.open){ window.__wk.open(id); window.scrollTo({top:0,behavior:'smooth'}); }
    });
  }

  function trustBand(){
    if(document.getElementById('hTrust')) return;
    var main=document.querySelector('main.wrap'); if(!main) return;
    var b=el('<section class="htrust-band" id="hTrust">'
      +'<div class="row"><span class="ic">🏬</span><span><b>المحل</b>زنقة الستات، المنشية، الإسكندرية — استلام مباشر.</span></div>'
      +'<div class="row"><span class="ic">🚚</span><span><b>التوصيل</b>لكل مكان، والتفاصيل بتتأكد على واتساب قبل الشحن.</span></div>'
      +'<div class="row"><span class="ic">💬</span><span><b>الطلب</b>ابعتي القطع اللي عجبتك، وبنأكدلك المتاح والسعر النهائي.</span></div>'
      +'<a class="wa2" href="https://wa.me/'+WA+'" target="_blank" rel="noopener">💬 اطلبي على واتساب</a>'
      +'<a class="hpol" href="trust.html">كل التفاصيل والسياسات ←</a></section>');
    main.appendChild(b);
    var ic=document.getElementById('installCard');
    if(ic && ic.previousElementSibling!==b){ try{ b.after(ic); }catch(e){} }
  }

  function allHead(){
    if(document.getElementById('hAllHead')) return;
    var chips=document.getElementById('chips'); if(!chips) return;
    var head=el('<div class="hhead" id="hAllHead"><h2>كل المنتجات</h2><span id="hAllCount"></span></div>');
    var g=document.getElementById('grid');
    if(g && g.classList.contains('viewhide')) head.classList.add('viewhide');
    chips.parentNode.insertBefore(head, chips);
  }
  function paintCount(){
    var c=document.getElementById('hAllCount'); var m=document.getElementById('resultMeta');
    if(c && m && m.textContent) c.textContent=m.textContent;
  }

  function hideEmptyAds(){
    var ads=document.getElementById('homeAdsTop'); if(ads && ads.querySelector('.home-ads-empty')) ads.style.display='none';
  }

  hero(); allHead(); trustBand(); hideEmptyAds();
  var tries=0;
  var t=setInterval(function(){
    tries++;
    var d=null;
    try{ d=(window.__wk && window.__wk.get)?window.__wk.get():null; }catch(e){}
    if(d && d.products && d.products.length){
      clearInterval(t);
      catsSection(d); paintCount(); hideEmptyAds();
      setTimeout(hideEmptyAds, 600); setTimeout(hideEmptyAds, 1800);
      setInterval(function(){ paintCount(); hideEmptyAds(); }, 1200);
    } else if(tries>40){ clearInterval(t); }
  },250);
})();
