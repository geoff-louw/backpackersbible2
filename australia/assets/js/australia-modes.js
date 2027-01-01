/* Phones: a pinch zooms the map only, never the page, so the sheets stay readable (hostels, work, itineraries, things to do).
   Sits above the BB_MODES check so that it still runs if an older cached copy of this file got in first. */
(function(){
if(window.BB_NOZOOM||!/^\/australia\/en\//.test(location.pathname))return;window.BB_NOZOOM=1;
var root=document.documentElement,vv=window.visualViewport,S='html:not(.bb-page-zoomed)',st=document.createElement('style');
st.textContent=S+' .bb-sheet,'+S+' .bb-sheet *,'+S+'.bb-map-locked body,'+S+'.bb-map-locked body *{touch-action:pan-x pan-y}'+S+' .bb-sheet .bb-sheet-head,'+S+' .bb-sheet .bb-sheet-head *,'+S+' .maplibregl-ctrl-group button.maplibregl-ctrl-compass,'+S+' .maplibregl-ctrl-group button.maplibregl-ctrl-compass *{touch-action:none}';
document.head.appendChild(st);
// if the page is somehow zoomed already, let go, so the visitor can pinch back out
if(vv){var zoomed=function(){root.classList.toggle('bb-page-zoomed',vv.scale>1.01)};vv.addEventListener('resize',zoomed);zoomed()}
// back-up for iPhones, which do not always obey touch-action
function hold(e){
 if(!e.cancelable||root.classList.contains('bb-page-zoomed')||(e.type==='touchmove'&&e.touches.length<2))return;
 if(root.classList.contains('bb-map-locked')||e.target.closest('.bb-sheet'))e.preventDefault()}
function watch(x){x.addEventListener('touchmove',hold,{passive:false})}
function bind(){
 [].forEach.call(document.querySelectorAll('#hostel-map,#route-map,.map-filter-bar'),watch);
 // the hostel sheets are added straight to <body>, outside the map
 new MutationObserver(function(list){list.forEach(function(m){[].forEach.call(m.addedNodes,function(n){if(n.classList&&n.classList.contains('bb-sheet'))watch(n)})})}).observe(document.body,{childList:true})}
['gesturestart','gesturechange'].forEach(function(n){document.addEventListener(n,hold,{passive:false})});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();
(function(){
if(window.BB_MODES||!/^\/australia\/en\//.test(location.pathname))return;window.BB_MODES=1;
function start(){
 var row=document.querySelector('.map-filter-bar__row');if(!row)return;var routes=!!row.querySelector('[data-r]');
 var native=routes||/\/itineraries/.test(location.pathname)?'it':/\/work/.test(location.pathname)?'work':'host';
 var shell=document.getElementById('hostel-map')||document.getElementById('route-map'),orig=[].slice.call(row.children),others=[].slice.call(row.parentNode.children).filter(function(x){return x!==row});
 var over,mode=native,subs={it:[],work:[],host:[],things:[]},lib;
 var T={"host":["HOSTEL FINDER:","Find the best hostels on our interactive map. Tap a pin for hostel details, contacts and booking options. Use the buttons to filter by travel style, or switch to Itineraries for routes, or Work for jobs."],"it":["ITINERARY FINDER:","Explore backpacking routes on our interactive map. Tap a line or a day for distances, costs, things to do and hostels. Use the buttons to choose a route, or switch to Hostels for beds, or Work for jobs."],"work":["WORK FINDER:","Find places where backpackers work in Australia on our interactive map. Tap a pin for job details and contacts, and check the pay. Use the buttons to choose work, or switch to Hostels for beds, or Itineraries for routes."]};
 var desc=document.querySelector('.map-description__text');
 if(!desc){var d0=document.createElement('div');d0.className='map-description';desc=document.createElement('span');desc.className='map-description__text';d0.appendChild(desc);var barEl=row.closest('.map-filter-bar');barEl.parentNode.insertBefore(d0,barEl)}
 var own0=native==='host'?desc.innerHTML:null;
 var place=((desc.textContent.match(/(?:hostels|backpackers) in ((?:the )?[A-Z][^,.]*?)(?: on |,|\.)/)||[])[1])||'Australia';
 desc.textContent='The easiest way to find the best backpackers in '+place+', activities, work and itineraries.';
 function describe(){}
 if(native==='work')orig.forEach(function(x){if(x.classList.contains('map-filter-btn')){x.style.backgroundColor='#00796B';x.style.color='#fff';x.classList.add('bbr-sub')}});
 var st=document.createElement('style');st.textContent='.map-filter-bar__row .bbr-hide,.bbr-hide{display:none!important}.bbr-bar{display:flex!important;align-items:flex-start;flex-wrap:nowrap}.bbr-modes{display:flex;align-items:center;min-height:45px;margin-top:6px;gap:6px;flex:0 0 auto;padding:0 8px;position:relative;z-index:2}.bbr-modes button{flex:0 0 auto;white-space:nowrap}.bbr-modes button:first-child{min-width:8.5em}.bbr-bar>.map-filter-bar__scroll{flex:1 1 auto;min-width:0;text-align:left!important;padding-left:0!important}@media(min-width:768px){.bbr-bar>.map-filter-bar__scroll{overflow-x:scroll!important}}@media(max-width:767px){.bbr-bar{overflow-x:auto;scrollbar-width:none}.bbr-bar>.map-filter-bar__scroll{flex:0 0 auto;overflow:visible!important;width:auto}html.bb-map-locked .bbr-bar{flex-direction:column;align-items:stretch;overflow:visible}html.bb-map-locked .bbr-modes{justify-content:center;margin-top:0}html.bb-map-locked .bbr-bar>.map-filter-bar__scroll{overflow-x:auto!important;width:100%;padding-left:8px!important}}.bbr-modes-on .maplibregl-marker:not(.bbr-mine){display:none!important}.bbr-mine{animation:bbrfade .6s ease}@keyframes bbrfade{from{opacity:0}}.bbr-in{animation:bbrin .2s ease}@keyframes bbrin{from{opacity:0;transform:translateX(12px)}}@media(prefers-reduced-motion:reduce){.bbr-in{animation:none}}.bbr-over{position:absolute!important;inset:0;z-index:20;min-height:0!important;background:#fff}.bbr-over .bbr-live{height:100%!important}html.bb-map-locked .bbr-over{position:fixed!important;top:60px;z-index:100000}';document.head.appendChild(st);
 function btn(text,bg,fg,short){var b=document.createElement('button');b.type='button';b.className='map-filter-btn';b.style.cssText='background:'+bg+';color:'+fg;b.textContent=short&&matchMedia('(max-width:767px)').matches?short:text;return b}
 var bIt=btn('Itineraries','#6A1B9A','#fff'),bWork=btn('Work','#00796B','#fff'),bHost=btn('Hostels','#ffd400','#000'),bDo=btn('Things to do','#0047AB','#fff');
 var bar=row.closest('.map-filter-bar'),pins=document.createElement('div');pins.className='bbr-modes';pins.setAttribute('role','group');pins.setAttribute('aria-label','Choose what the map shows');
 [bHost,bIt,bWork,bDo].forEach(function(b){pins.appendChild(b)});bar.insertBefore(pins,bar.firstChild);bar.classList.add('bbr-bar');
 function load(){return lib||(lib=new Promise(function(ok,no){if(window.BBR)return ok();var s=document.createElement('script');s.src='/australia/assets/js/itinerary-map.js?v=35';s.onload=ok;s.onerror=no;document.head.appendChild(s)}))}
 var wrap=document.getElementById('bb-map-wrap'),hidden=[];
 function hostMap(){return new Promise(function(ok){if(window.BB_MAP)return ok(window.BB_MAP);var b=document.getElementById('bb-map-load-btn');if(b)b.click();var t=setInterval(function(){if(window.BB_MAP){clearInterval(t);ok(window.BB_MAP)}},150)})}
 function tidy(map,on){wrap.classList.toggle('bbr-modes-on',on);
  if(on){[].forEach.call(document.querySelectorAll('.bb-sheet-close'),function(x){x.click()});[].forEach.call(wrap.querySelectorAll('.maplibregl-popup'),function(x){x.remove()});
   (map.getStyle().layers||[]).forEach(function(l){if(/^(region-|coast-|bb-route)/.test(l.id)&&map.getLayoutProperty(l.id,'visibility')!=='none'){hidden.push(l.id);map.setLayoutProperty(l.id,'visibility','none')}})}
  else while(hidden.length){var i=hidden.pop();if(map.getLayer(i))map.setLayoutProperty(i,'visibility','visible')}}
 var wanted,tap=false;
 function phone(){return matchMedia('(max-width:767px)').matches}
 function openWrap(){if(!phone())return;shell.click();var n=0,t=setInterval(function(){var a=window.BB_MAP_API;if(a&&a.openFullscreen){a.openFullscreen();clearInterval(t)}else if(++n>60)clearInterval(t)},150)}
 function openIt(){if(phone())load().then(function(){window.BBR.make(document.querySelector('[data-auto]')).then(window.BBR_full)})}
 function reopen(){if(wrap)openWrap();else if(native==='it')openIt()}
 function onMap(id){wanted=id;load().then(function(){
  if(wrap){hostMap().then(function(map){wrap.classList.add('bbr-map');window.BBR.attach(map,wrap).then(function(m){if(wanted!==id)return;tidy(map,true);window.BBR.show(m,id);if(tap)openWrap()})});return}
  if(native==='it'){var h=document.querySelector('[data-auto]');window.BBR.make(h).then(function(m){window.BBR.show(m,id);if(tap&&phone())window.BBR_full(m)});return}
  if(!over){over=document.createElement('div');over.className='bbr-map bbr-over';over.dataset.route=id;shell.style.position='relative';shell.appendChild(over)}
  over.classList.remove('bbr-hide');over.dataset.route=id;window.BBR.make(over).then(function(m){m.map.resize();window.BBR.show(m,id)})})}
 function press(list,b){list.forEach(function(x){x.setAttribute('aria-pressed',x===b);x.classList.toggle('map-filter-btn--active',x===b)})}
 function sub(kind,id,text,color){var b=btn(text,kind==='it'?'#6A1B9A':'#00796B','#fff');b.classList.add('bbr-sub');
  b.dataset.sub=id;b.classList.add('bbr-hide');row.appendChild(b);subs[kind].push(b)}
 [['work','★ All work'],['work:farm','Farms'],['work:hostel','Working hostels'],['work:labour','Labour hire'],['work:hospitality','Pubs & roadhouses'],['work:resort','Ski & resorts']].forEach(function(w){if(native!=='work')sub('work',w[0],w[1])});
 if(native!=='it')fetch('/australia/assets/data/itineraries.json?v=2').then(function(r){return r.json()}).then(function(R){sub('it','all','★ All routes');R.forEach(function(r){sub('it',r.id,r.name,r.color);var x=subs.it[subs.it.length-1];x.style.background=r.color;x.style.color=r.ink});if(mode==='it')set('it',true)});
 var chosen=[],work='',sel={};
 function hosts(){onMap('hosts:'+chosen.join(','));bHost.classList.toggle('map-filter-btn--active',!chosen.length)}
 if(native!=='host')[["best_overall","Top Picks"],["party","Best Parties"],["best_value","Best Value"],["budget","Budget"],["flashpacker","Flashpackers"],["social","Most Social"],["peaceful","Peaceful"],["solo_women","Solo Women"],["digital_nomad","Digital Nomads"],["couples","Couples"],["cyclists","Cyclists"],["activities","Activities"],["accessible","Accessible"],["eco","Eco-Friendly"],["camping","Camping"],["near_airport","Near Airport"],["groups","Groups"],["surfers","Surfers"]].forEach(function(x){var b=btn(x[1],x[0]==='best_overall'?'#bc1d23':'#ffd400',x[0]==='best_overall'?'#fff':'#000');b.classList.add('bbr-hide');b.setAttribute('aria-pressed','false');
  b.onclick=function(){var on=chosen[0]!==x[0];chosen=on?[x[0]]:[];subs.host.forEach(function(y){y.classList.remove('map-filter-btn--active');y.setAttribute('aria-pressed','false')});b.classList.toggle('map-filter-btn--active',on);b.setAttribute('aria-pressed',on);hosts()};row.appendChild(b);subs.host.push(b)});
 function jobs(){onMap(['work',[work,sel.state&&sel.state.value,sel.month&&sel.month.value].filter(Boolean).join(',')].join(':'))}
 if(native!=='work'){var months='January February March April May June July August September October November December'.split(' ');
  [['state','All States',['NSW','VIC','QLD','WA','SA','TAS','NT','ACT'].map(function(x){return ['st-'+x,x]})],['month','Any Month',months.map(function(x,i){return ['m'+(i+1),x]})]].forEach(function(d){
   var s=document.createElement('select');s.className='map-filter-btn bbr-hide';s.style.cssText='background:#00796B;color:#fff';s.setAttribute('aria-label',d[0]);s.add(new Option(d[1],''));d[2].forEach(function(o){s.add(new Option(o[1],o[0]))});
   s.onchange=jobs;sel[d[0]]=s;subs.work.splice(subs.work.length,0,s);row.insertBefore(s,row.querySelector('[data-sub]'))})}
 (function(){var cta=document.getElementById('bb-it-open-btn'),b=btn('Build your own itinerary','#bc1d23','#fff');
  b.onclick=function(){if(!cta){location.href='/australia/en/itineraries/#bb-it-open-btn';return}var x=document.getElementById('bb-map-close');if(x)x.click();cta.scrollIntoView({behavior:'smooth',block:'center'});cta.click()};
  if(cta){var sync=function(){b.disabled=cta.disabled;b.style.opacity=cta.disabled?.55:1;b.title=cta.disabled?'Coming soon':''};sync();new MutationObserver(sync).observe(cta,{attributes:true,attributeFilter:['disabled']})}
  if(native==='it'){orig.push(b);row.insertBefore(b,row.firstChild)}else{b.classList.add('bbr-hide');row.appendChild(b);subs.it.push(b)}})();
 var allH=orig.filter(function(x){return x.dataset.filter==='all'})[0];
 if(native==='host')row.addEventListener('click',function(){setTimeout(function(){if(mode==='host'&&allH)bHost.classList.toggle('map-filter-btn--active',allH.classList.contains('map-filter-btn--active'))},60)});
 function apply(m,keep){
  mode=m;var own=m===native;
  orig.forEach(function(x){x.classList.toggle('bbr-hide',!own)});others.forEach(function(x){x.classList.toggle('bbr-hide',!own)});
  bHost.textContent=m==='host'?'All Hostels':'Hostels';if(allH)allH.classList.add('bbr-hide');
  ['it','work','host','things'].forEach(function(k){subs[k].forEach(function(x){x.classList.toggle('bbr-hide',k!==m||own)})});
  [[bHost,'host'],[bIt,'it'],[bWork,'work'],[bDo,'things']].forEach(function(p){p[0].setAttribute('aria-pressed',p[1]===m);p[0].classList.toggle('map-filter-btn--active',p[1]===m)});
  ({host:[bIt,bWork,bDo,bHost],it:[bHost,bWork,bDo,bIt],work:[bHost,bIt,bDo,bWork],things:[bHost,bIt,bWork,bDo]})[m].forEach(function(x){pins.appendChild(x)});
  if(keep)return;row.parentNode.scrollLeft=0;bar.scrollLeft=0;row.scrollLeft=0;
  if(own){wanted=null;if(wrap&&wrap.m)wrap.m.then(function(x){window.BBR.show(x,'none');tidy(window.BB_MAP,false)});if(over)over.classList.add('bbr-hide');if(m==='it')onMap('all');if(tap&&wrap)openWrap()}
  else{if(m!=='host'&&subs[m][0]&&subs[m][0].tagName==='BUTTON')press(subs[m],subs[m][0]);if(m==='things')onMap('things');else if(m==='it')onMap('all');else if(m==='work'){work='';jobs()}else{chosen=[];subs.host.forEach(function(x){x.classList.remove('map-filter-btn--active')});hosts()}}}
 // fade the buttons and text out, swap them, fade back in
 var busy;
 function set(m,keep){if(keep)return apply(m,true);if(m===mode){reopen();return}if(busy)return;busy=true;
  row.style.transition='transform .2s ease-in,opacity .2s ease-in';row.style.transform='translateX(-70px)';row.style.opacity=0;desc.style.transition='opacity .2s ease';desc.style.opacity=0;
  setTimeout(function(){apply(m);void row.offsetWidth;row.style.transition='transform .25s ease-out,opacity .25s ease-out';row.style.transform='none';row.style.opacity=1;desc.style.opacity=1;setTimeout(function(){row.style.transform='';busy=false},260)},210)}
 document.addEventListener('bbr-closed',function(){tap=false;if(mode!==native)apply(native,true);if(native==='it')orig.forEach(function(x){if(x.dataset.r){var on=x.dataset.r==='all';x.classList.toggle('map-filter-btn--active',on);x.setAttribute('aria-pressed',on)}})});
 window.addEventListener('pageshow',function(e){tap=false;if(e.persisted&&mode!==native)apply(native)});
 function own(b,fn){b.addEventListener('click',function(e){e.preventDefault();e.stopImmediatePropagation();tap=true;fn()},true)}
 [['','★ All things to do'],['surfing','Surfing'],['hiking','Hiking'],['horse riding','Horse riding'],['ocean tours','Ocean tours'],['beach','Beaches'],['viewpoint','Viewpoints'],['waterfall','Waterfalls'],['museum','Museums'],['gallery','Galleries'],['historic','Historic'],['cave','Caves']].forEach(function(t){var b=btn(t[1],'#0047AB','#fff');b.dataset.sub='things:'+t[0];b.classList.add('bbr-hide');row.appendChild(b);subs.things.push(b)});
 own(bDo,function(){set('things')});own(bIt,function(){set('it')});own(bWork,function(){set('work')});
 own(bHost,function(){if(mode!=='host')return set('host');if(native==='host'){if(allH)allH.click()}else{chosen=[];subs.host.forEach(function(x){x.classList.remove('map-filter-btn--active')});hosts()}});
 row.addEventListener('click',function(e){var b=e.target.closest('[data-sub]');if(!b)return;tap=true;e.preventDefault();e.stopPropagation();press(subs[mode].filter(function(x){return x.tagName==='BUTTON'}),b);if(mode==='work'){work=b.dataset.sub.split(':')[1]||'';jobs()}else onMap(b.dataset.sub)});
 // itineraries page: its own route buttons take the purple tint and line dots
  if(native==='it')row.addEventListener('click',function(e){if(e.target.closest('[data-r]'))openIt()});
 if(native==='it')fetch('/australia/assets/data/itineraries.json?v=2').then(function(r){return r.json()}).then(function(R){orig.forEach(function(x){var r=R.filter(function(y){return y.id===x.dataset.r})[0];x.style.background=r?r.color:'#6A1B9A';x.style.color=r?r.ink:'#fff';x.classList.add('bbr-sub');if(x.dataset.r==='all')x.textContent='★ All routes';})});
 set(native,true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
