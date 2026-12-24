(function(){
var B='/australia/assets/data/',maps=[],ready;
function el(t,a){var e=document.createElement(t);for(var k in a)e[k]=a[k];return e}
function esc(t){return String(t||'').replace(/[&<>"]/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function load(){return ready||(ready=new Promise(function(ok,no){
 document.head.appendChild(el('link',{rel:'stylesheet',href:'https://unpkg.com/maplibre-gl@4.1.3/dist/maplibre-gl.css'}));
 var s=el('script',{src:'https://unpkg.com/maplibre-gl@4.1.3/dist/maplibre-gl.js',onload:ok,onerror:no});document.head.appendChild(s)
}).then(function(){return Promise.all(['itineraries.json','hostels.json'].map(function(f){return fetch(B+f).then(function(r){return r.json()})}))}))}
function pop(m,c,h){if(m.p)m.p.remove();m.p=new maplibregl.Popup({maxWidth:'300px'}).setLngLat(c).setHTML(h).addTo(m.map)}
function hostel(p){
 var h='<h3>'+esc(p.name)+'</h3><p>'+esc(p.address)+'</p><p>'+esc(p.info)+'</p>';
 if(p.googleRating)h+='<p>Google: '+esc(p.googleRating)+'</p>';
 if(p.phone)h+='<p><a href="tel:'+esc(p.phone)+'">'+esc(p.phone)+'</a></p>';
 [['website','Website'],['booking','Booking.com'],['hostelworld','Hostelworld'],['anchor','Full listing']].forEach(function(x){var u=p[x[0]];if(u){if(!/^(https?:|\/)/.test(u))u='https://'+u;h+='<p><a href="'+esc(u)+'" target="_blank" rel="noopener">'+x[1]+'</a></p>'}});return h}
function title(r){return '<h3><a class="blue-link" href="#'+r.id+'" data-go="'+r.id+'">'+esc(r.name)+' (zoom in)</a></h3>'}
function day(r,d){return title(r)+'<p><strong>Day '+d.n+': '+esc(d.place)+'</strong></p><p>'+esc(d.act)+'</p><p>'+esc(d.about)+'</p><p>Distance: '+d.km+' km<br>Cost before transport: A$'+d.cost+' (€'+Math.round(d.cost*.6)+'), running A$'+d.run+' (€'+Math.round(d.run*.6)+')<br>Stay: '+(d.h?'<a href="#route-map" data-hostel="'+d.h+'">hostel in '+esc(d.place)+'</a>':'campsite or motel')+'</p>'}
function show(m,id){
 m.marks.forEach(function(x){x.remove()});m.marks=[];if(m.p)m.p.remove();
 var sel=m.routes.filter(function(r){return id==='all'||r.id===id}),b=new maplibregl.LngLatBounds();
 m.routes.forEach(function(r){m.map.setLayoutProperty(r.id,'visibility',sel.indexOf(r)<0?'none':'visible')});
 function mark(c,cls,txt,label,col,html,off){var e=el('button',{type:'button',className:'bbr-dot '+cls,textContent:txt});e.setAttribute('aria-label',label);if(col)e.style.background=col;e.onclick=function(ev){ev.stopPropagation();pop(m,c,html)};m.marks.push(new maplibregl.Marker({element:e,offset:off||[0,0]}).setLngLat(c).addTo(m.map))}
 m.hostels.forEach(function(f){var c=f.geometry.coordinates;if(id!=='all'&&!sel[0].days.some(function(d){return Math.hypot(d.c[0]-c[0],d.c[1]-c[1])<.15}))return;mark(c,'bbr-h','',f.properties.name,null,hostel(f.properties))});
 sel.forEach(function(r){var prev,i=0;r.days.forEach(function(d){b.extend(d.c);var c=d.c,off;if(d.spot){}else if(d.km&&prev)c=[(prev[0]+d.c[0])/2,(prev[1]+d.c[1])/2];else{off=[22*(i%4)-33,-22-22*Math.floor(i/4)];i++}
  if(d.km)i=0;prev=d.c;if(id!=='all')mark(c,'',d.n,'Day '+d.n+', '+d.place,r.color,day(r,d),off)})});
 m.map.fitBounds(b,{padding:60,maxZoom:13,duration:0})}
function make(box){
 if(box.m)return box.m;
 return box.m=load().then(function(res){return new Promise(function(ok){
  var d=el('div',{className:'bbr-live'});d.setAttribute('role','region');d.setAttribute('aria-label','Interactive itinerary map of Australia with daily distances, costs, activities and hostels. The routes are also written out on this page.');box.innerHTML='';box.appendChild(d);
  var m={box:box,routes:res[0],hostels:res[1].features,marks:[],map:new maplibregl.Map({container:d,style:'https://tiles.openfreemap.org/styles/liberty',center:[134,-26],zoom:3,cooperativeGestures:true})};
  m.map.addControl(new maplibregl.NavigationControl());
  m.map.on('load',function(){m.routes.forEach(function(r){m.map.addSource(r.id,{type:'geojson',data:{type:'Feature',geometry:{type:'LineString',coordinates:r.line}}});m.map.addLayer({id:r.id,type:'line',source:r.id,paint:{'line-color':r.color,'line-width':5},layout:{'line-cap':'round','line-join':'round'}});
    m.map.on('click',r.id,function(e){pop(m,e.lngLat,title(r)+''+r.info+r.days.map(function(x){return '<p>Day '+x.n+': '+esc(x.place)+', '+x.km+' km. '+esc(x.act)+'. A$'+x.cost+' (€'+Math.round(x.cost*.6)+') '+esc(x.about)+'</p>'}).join(''))})});
   show(m,box.dataset.route);ok(m)})})})}
var hero=document.querySelector('[data-auto]');
document.addEventListener('click',function(e){
 var t=e.target.closest('.load-map-btn,[data-r],[data-hostel],[data-go]');if(!t)return;
 if(t.matches('.load-map-btn'))return make(t.parentNode);
 e.preventDefault();
 if(t.dataset.go){var box=document.querySelector('.bbr-map[data-route="'+t.dataset.go+'"]');box.scrollIntoView({block:'center'});return make(box).then(function(m){if(m.p)m.p.remove();m.map.resize();show(m,t.dataset.go)})}
 hero.scrollIntoView();
 make(hero).then(function(m){
  if(t.dataset.r){show(m,t.dataset.r);document.querySelectorAll('[data-r]').forEach(function(b){var on=b===t;b.classList.toggle('map-filter-btn--active',on);b.setAttribute('aria-pressed',on)})}
  else{var f=m.hostels.find(function(x){return x.properties.id===t.dataset.hostel});if(f){m.map.jumpTo({center:f.geometry.coordinates,zoom:12});pop(m,f.geometry.coordinates,hostel(f.properties))}}})});

if(window.innerWidth>=1024&&'IntersectionObserver' in window){
 var ev=['pointermove','pointerdown','wheel','keydown','touchstart','scroll'],seen=[],go=false;
 var run=function(){if(go)seen.splice(0).forEach(function(b){io.unobserve(b);make(b)})};
 var io=new IntersectionObserver(function(es){es.forEach(function(x){var i=seen.indexOf(x.target);if(x.isIntersecting&&i<0)seen.push(x.target);if(!x.isIntersecting&&i>-1)seen.splice(i,1)});run()},{rootMargin:'200px'});
 var first=function(){go=true;ev.forEach(function(n){window.removeEventListener(n,first)});run()};
 ev.forEach(function(n){window.addEventListener(n,first,{passive:true})});
 document.querySelectorAll('.bbr-map').forEach(function(b){io.observe(b)});
}
})();
