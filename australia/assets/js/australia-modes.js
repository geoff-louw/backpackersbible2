(function(){
if(window.BB_MODES||!/^\/australia\/en\//.test(location.pathname))return;window.BB_MODES=1;
function start(){
 var row=document.querySelector('.map-filter-bar__row');if(!row)return;
 var native=/\/itineraries/.test(location.pathname)?'it':/\/work/.test(location.pathname)?'work':'host';
 var shell=document.getElementById('hostel-map')||document.getElementById('route-map'),orig=[].slice.call(row.children),others=[].slice.call(row.parentNode.children).filter(function(x){return x!==row});
 var over,mode=native,subs={it:[],work:[]},lib;
 var st=document.createElement('style');st.textContent='.map-filter-bar__row .bbr-hide,.bbr-hide{display:none!important}.bbr-in{animation:bbrin .2s ease}@keyframes bbrin{from{opacity:0;transform:translateX(12px)}}@media(prefers-reduced-motion:reduce){.bbr-in{animation:none}}.bbr-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}.bbr-over{position:absolute!important;inset:0;z-index:20;min-height:0!important;background:#fff}.bbr-over .bbr-live{height:100%!important}html.bb-map-locked .bbr-over{position:fixed!important;top:60px;z-index:100000}';document.head.appendChild(st);
 function btn(text,bg,fg,short){var b=document.createElement('button');b.type='button';b.className='map-filter-btn';b.style.cssText='background:'+bg+';color:'+fg;b.textContent=short&&matchMedia('(max-width:767px)').matches?short:text;return b}
 var bIt=btn('Itineraries','#6A1B9A','#fff','Routes'),bWork=btn('Working holidays','#00796B','#fff','Work'),bHost=btn('Hostels','#ffd400','#000');
 [bHost,bIt,bWork].reverse().forEach(function(b){row.insertBefore(b,row.firstChild)});
 function load(){return lib||(lib=new Promise(function(ok,no){if(window.BBR)return ok();var s=document.createElement('script');s.src='/australia/assets/js/itinerary-map.js?v=17';s.onload=ok;s.onerror=no;document.head.appendChild(s)}))}
 function onMap(id){load().then(function(){
  if(native==='it'){var h=document.querySelector('[data-auto]');window.BBR.make(h).then(function(m){window.BBR.show(m,id)});return}
  if(!over){over=document.createElement('div');over.className='bbr-map bbr-over';over.dataset.route=id;shell.style.position='relative';shell.appendChild(over)}
  over.classList.remove('bbr-hide');over.dataset.route=id;window.BBR.make(over).then(function(m){m.map.resize();window.BBR.show(m,id)})})}
 function press(list,b){list.forEach(function(x){x.setAttribute('aria-pressed',x===b);x.classList.toggle('map-filter-btn--active',x===b)})}
 function sub(kind,id,text,color){var b=btn(text,kind==='it'?'#E1BEE7':'#B2DFDB','#000');if(color){var d=document.createElement('span');d.className='bbr-dot';d.style.background=color;b.insertBefore(d,b.firstChild)}
  b.dataset.sub=id;b.classList.add('bbr-hide');row.appendChild(b);subs[kind].push(b)}
 [['work','★ All work'],['work:farm','Farms'],['work:hostel','Working hostels'],['work:labour','Labour hire'],['work:hospitality','Pubs & roadhouses'],['work:resort','Ski & resorts']].forEach(function(w){if(native!=='work')sub('work',w[0],w[1])});
 if(native!=='it')fetch('/australia/assets/data/itineraries.json').then(function(r){return r.json()}).then(function(R){sub('it','all','★ All routes');R.forEach(function(r){sub('it',r.id,r.name,r.color)});if(mode==='it')set('it',true)});
 function set(m,keep){
  mode=m;var own=m===native;
  orig.forEach(function(x){x.classList.toggle('bbr-hide',!own);x.classList.toggle('bbr-in',own)});
  others.forEach(function(x){x.classList.toggle('bbr-hide',!own)});
  ['it','work'].forEach(function(k){subs[k].forEach(function(x){x.classList.toggle('bbr-hide',k!==m);x.classList.toggle('bbr-in',k===m)})});
  bHost.classList.toggle('bbr-hide',m==='host');
  [[bHost,'host'],[bIt,'it'],[bWork,'work']].forEach(function(p){p[0].setAttribute('aria-pressed',p[1]===m);p[0].style.boxShadow=p[1]===m?'inset 0 0 0 3px #000':''});
  if(keep)return;row.parentNode.scrollLeft=0;row.scrollLeft=0;
  if(own){if(over)over.classList.add('bbr-hide');if(m==='it')onMap('all')}
  else{var id=m==='it'?'all':'work';if(subs[m][0])press(subs[m],subs[m][0]);onMap(id)}}
 function own(b,fn){b.addEventListener('click',function(e){e.preventDefault();e.stopImmediatePropagation();fn()},true)}
 own(bIt,function(){set('it')});own(bWork,function(){set('work')});
 own(bHost,function(){if(native==='host')set('host');else location.href='/australia/en/'});
 row.addEventListener('click',function(e){var b=e.target.closest('[data-sub]');if(!b)return;e.preventDefault();e.stopPropagation();press(subs[mode],b);onMap(b.dataset.sub)});
 // itineraries page: its own route buttons take the purple tint and line dots
 if(native==='it')fetch('/australia/assets/data/itineraries.json').then(function(r){return r.json()}).then(function(R){orig.forEach(function(x){x.style.background='#E1BEE7';var r=R.filter(function(y){return y.id===x.dataset.r})[0];if(r){var d=document.createElement('span');d.className='bbr-dot';d.style.background=r.color;x.insertBefore(d,x.firstChild)}})});
 set(native,true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
