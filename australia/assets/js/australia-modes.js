(function(){
if(window.BB_MODES||!/^\/australia\/en\//.test(location.pathname))return;window.BB_MODES=1;
function start(){
 var row=document.querySelector('.map-filter-bar__row');if(!row)return;
 var native=/\/itineraries/.test(location.pathname)?'it':/\/work/.test(location.pathname)?'work':'host';
 var shell=document.getElementById('hostel-map')||document.getElementById('route-map'),orig=[].slice.call(row.children),others=[].slice.call(row.parentNode.children).filter(function(x){return x!==row});
 var over,mode=native,subs={it:[],work:[],host:[]},lib;
 var T={"host":["HOSTEL FINDER:","Find the best hostels on our interactive map. Tap a pin for hostel details, contacts and booking options. Use the buttons to filter by travel style, or switch to Itineraries for routes, or Working holidays for jobs."],"it":["ITINERARY FINDER:","Explore backpacking routes on our interactive map. Tap a line or a day for distances, costs, things to do and hostels. Use the buttons to choose a route, or switch to Hostels for beds, or Working holidays for jobs."],"work":["WORK FINDER:","Find places where backpackers work in Australia on our interactive map. Tap a pin for job details and contacts, and check the pay. Use the buttons to choose work, or switch to Hostels for beds, or Itineraries for routes."]};
 var desc=document.querySelector('.map-description__text');
 if(!desc){var d0=document.createElement('div');d0.className='map-description';desc=document.createElement('span');desc.className='map-description__text';d0.appendChild(desc);var barEl=row.closest('.map-filter-bar');barEl.parentNode.insertBefore(d0,barEl)}
 var own0=native==='host'?desc.innerHTML:null;
 function describe(m){desc.style.display='block';desc.style.minHeight=Math.max(desc.offsetHeight,parseFloat(desc.style.minHeight)||0)+'px';
  if(m==='host'&&own0){desc.innerHTML=own0;return}var s=document.createElement('strong');s.textContent=T[m][0];desc.textContent=' '+T[m][1];desc.insertBefore(s,desc.firstChild)}
 if(native==='work')orig.forEach(function(x){if(x.classList.contains('map-filter-btn')){x.style.backgroundColor='#00796B';x.style.color='#fff';x.classList.add('bbr-sub')}});
 var st=document.createElement('style');st.textContent='.map-filter-bar__row .bbr-hide,.bbr-hide{display:none!important}.bbr-modes-on .maplibregl-marker:not(.bbr-mine){display:none!important}.bbr-mine{animation:bbrfade .6s ease}@keyframes bbrfade{from{opacity:0}}.bbr-in{animation:bbrin .2s ease}@keyframes bbrin{from{opacity:0;transform:translateX(12px)}}@media(prefers-reduced-motion:reduce){.bbr-in{animation:none}}.bbr-over{position:absolute!important;inset:0;z-index:20;min-height:0!important;background:#fff}.bbr-over .bbr-live{height:100%!important}html.bb-map-locked .bbr-over{position:fixed!important;top:60px;z-index:100000}';document.head.appendChild(st);
 function btn(text,bg,fg,short){var b=document.createElement('button');b.type='button';b.className='map-filter-btn';b.style.cssText='background:'+bg+';color:'+fg;b.textContent=short&&matchMedia('(max-width:767px)').matches?short:text;return b}
 var bIt=btn('Itineraries','#6A1B9A','#fff','Routes'),bWork=btn('Working holidays','#00796B','#fff','Work'),bHost=btn('Hostels','#ffd400','#000');
 [bHost,bIt,bWork].reverse().forEach(function(b){row.insertBefore(b,row.firstChild)});
 function load(){return lib||(lib=new Promise(function(ok,no){if(window.BBR)return ok();var s=document.createElement('script');s.src='/australia/assets/js/itinerary-map.js?v=19';s.onload=ok;s.onerror=no;document.head.appendChild(s)}))}
 var wrap=document.getElementById('bb-map-wrap'),hidden=[];
 function hostMap(){return new Promise(function(ok){if(window.BB_MAP)return ok(window.BB_MAP);var b=document.getElementById('bb-map-load-btn');if(b)b.click();var t=setInterval(function(){if(window.BB_MAP){clearInterval(t);ok(window.BB_MAP)}},150)})}
 function tidy(map,on){wrap.classList.toggle('bbr-modes-on',on);
  if(on){[].forEach.call(document.querySelectorAll('.bb-sheet-close'),function(x){x.click()});[].forEach.call(wrap.querySelectorAll('.maplibregl-popup'),function(x){x.remove()});
   (map.getStyle().layers||[]).forEach(function(l){if(/^(region-|coast-|bb-route)/.test(l.id)&&map.getLayoutProperty(l.id,'visibility')!=='none'){hidden.push(l.id);map.setLayoutProperty(l.id,'visibility','none')}})}
  else while(hidden.length){var i=hidden.pop();if(map.getLayer(i))map.setLayoutProperty(i,'visibility','visible')}}
 var wanted;
 function onMap(id){wanted=id;load().then(function(){
  if(wrap){hostMap().then(function(map){wrap.classList.add('bbr-map');window.BBR.attach(map,wrap).then(function(m){if(wanted!==id)return;tidy(map,true);window.BBR.show(m,id)})});return}
  if(native==='it'){var h=document.querySelector('[data-auto]');window.BBR.make(h).then(function(m){window.BBR.show(m,id)});return}
  if(!over){over=document.createElement('div');over.className='bbr-map bbr-over';over.dataset.route=id;shell.style.position='relative';shell.appendChild(over)}
  over.classList.remove('bbr-hide');over.dataset.route=id;window.BBR.make(over).then(function(m){m.map.resize();window.BBR.show(m,id)})})}
 function press(list,b){list.forEach(function(x){x.setAttribute('aria-pressed',x===b);x.classList.toggle('map-filter-btn--active',x===b)})}
 function sub(kind,id,text,color){var b=btn(text,kind==='it'?'#6A1B9A':'#00796B','#fff');b.classList.add('bbr-sub');
  b.dataset.sub=id;b.classList.add('bbr-hide');row.appendChild(b);subs[kind].push(b)}
 [['work','★ All work'],['work:farm','Farms'],['work:hostel','Working hostels'],['work:labour','Labour hire'],['work:hospitality','Pubs & roadhouses'],['work:resort','Ski & resorts']].forEach(function(w){if(native!=='work')sub('work',w[0],w[1])});
 if(native!=='it')fetch('/australia/assets/data/itineraries.json').then(function(r){return r.json()}).then(function(R){sub('it','all','★ All routes');R.forEach(function(r){sub('it',r.id,r.name,r.color)});if(mode==='it')set('it',true)});
 if(native!=='host'){var f=btn('Filter hostels →','#ffd400','#000');f.classList.add('bbr-hide');f.onclick=function(){location.href='/australia/en/'};row.appendChild(f);subs.host.push(f)}
 function apply(m,keep){
  mode=m;var own=m===native;
  orig.forEach(function(x){x.classList.toggle('bbr-hide',!own)});others.forEach(function(x){x.classList.toggle('bbr-hide',!own)});
  ['it','work','host'].forEach(function(k){subs[k].forEach(function(x){x.classList.toggle('bbr-hide',k!==m||own)})});
  [[bHost,'host'],[bIt,'it'],[bWork,'work']].forEach(function(p){p[0].setAttribute('aria-pressed',p[1]===m);p[0].classList.toggle('map-filter-btn--active',p[1]===m)});
  var lead={host:[bIt,bWork,bHost],it:[bHost,bWork,bIt],work:[bHost,bIt,bWork]}[m];lead.slice().reverse().forEach(function(x){row.insertBefore(x,row.firstChild)});
  describe(m);if(keep)return;row.parentNode.scrollLeft=0;row.scrollLeft=0;
  if(own){wanted=null;if(wrap&&wrap.m)wrap.m.then(function(x){window.BBR.show(x,'none');tidy(window.BB_MAP,false)});if(over)over.classList.add('bbr-hide');if(m==='it')onMap('all')}
  else{if(m!=='host'&&subs[m][0])press(subs[m],subs[m][0]);onMap(m==='it'?'all':m==='work'?'work':'hosts')}}
 // fade the buttons and text out, swap them, fade back in
 function set(m,keep){if(keep)return apply(m,true);if(m===mode)return;var fade=[row,desc];fade.forEach(function(x){x.style.transition='opacity .18s ease';x.style.opacity=0});
  setTimeout(function(){apply(m);fade.forEach(function(x){x.style.opacity=1})},190)}
 window.addEventListener('pageshow',function(e){if(e.persisted&&mode!==native)apply(native)});
 function own(b,fn){b.addEventListener('click',function(e){e.preventDefault();e.stopImmediatePropagation();fn()},true)}
 own(bIt,function(){set('it')});own(bWork,function(){set('work')});
 own(bHost,function(){set('host')});
 row.addEventListener('click',function(e){var b=e.target.closest('[data-sub]');if(!b)return;e.preventDefault();e.stopPropagation();press(subs[mode],b);onMap(b.dataset.sub)});
 // itineraries page: its own route buttons take the purple tint and line dots
 if(native==='it')fetch('/australia/assets/data/itineraries.json').then(function(r){return r.json()}).then(function(R){orig.forEach(function(x){x.style.background='#6A1B9A';x.style.color='#fff';x.classList.add('bbr-sub');if(x.dataset.r==='all')x.textContent='★ All routes';})});
 set(native,true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
