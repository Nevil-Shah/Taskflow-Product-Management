let items=[];
async function load(){
  items=await api('products');
  const units=items.reduce((s,p)=>s+p.stock,0),cap=items.reduce((s,p)=>s+p.capacity,0);
  $('kpi-units').textContent=units;$('kpi-util').textContent=Math.round(units/cap*100)+'%';
  $('kpi-cap-sub').textContent=`Of ${cap} max shelf capacity`;$('kpi-alerts').textContent=items.filter(p=>p.stock<10).length;
  $('shelf-list').innerHTML=items.map(p=>{const pct=Math.min(100,Math.round(p.stock/p.capacity*100));return `<div class="shelf-row">
  <img class="shelf-thumb" src="${p.image}" alt=""><div><a href="product.html?id=${p.id}" class="shelf-name">${esc(p.name)}</a>
  <div class="shelf-meta"><span class="zone-tag">${esc(p.zone)}</span><span>${p.sku}</span></div></div>
  <div class="bar-wrap"><div class="bar-numbers"><span>${p.stock} / ${p.capacity} units</span><span>${pct}%</span></div>
  <div class="mini-track"><div class="mini-fill ${p.stock<10?'low':''}" style="width:${pct}%"></div></div></div></div>`}).join('');
  $('feed-list').innerHTML=(await api('activity')).map(a=>`<li class="feed-item"><div class="feed-top"><span class="feed-prod">${esc(a.name)}</span><span class="feed-time">${new Date(a.at).toLocaleTimeString()}</span></div><div class="feed-msg">${esc(a.type)} ${a.qty} → ${a.stock} units</div></li>`).join('');
}
$('wh-signout-btn').onclick=()=>{fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true});};
load();setInterval(load,10000);
