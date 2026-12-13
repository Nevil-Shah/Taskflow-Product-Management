const id=new URLSearchParams(location.search).get('id');
async function load(){
  const p=(await api('products')).find(x=>x.id===id);if(!p)return location.replace('home page.html');
  const pct=Math.min(100,Math.round(p.stock/p.capacity*100));
  const set=(k,v)=>$(k).textContent=v;
  set('prod-title',p.name);set('prod-category',p.category);set('prod-sku','SKU: '+p.sku);set('prod-price','₹'+p.price);
  set('prod-capacity',p.capacity);set('prod-zone',p.zone);set('prod-desc',p.category+' · '+p.zone);
  set('prod-count',p.stock);set('prod-status',p.stock<10?'Low stock':'In stock');set('capacity-pct',pct+'% of max shelf capacity');
  $('prod-img').src=p.image;$('progress-fill').style.width=pct+'%';
  $('activity-list').innerHTML=(await api('activity?id='+encodeURIComponent(id))).map(a=>`<li class="activity-item">${esc(a.type)} ${a.qty} → ${a.stock} units · ${new Date(a.at).toLocaleString()}</li>`).join('')||'<li>No activity yet</li>';
}
$('kind').onchange=()=>{const a=$('kind').value==='arrival';$('supplier').hidden=!a;$('reason').hidden=a;};
$('move').onsubmit=async e=>{e.preventDefault();await api('stock',{id,kind:$('kind').value,qty:+$('qty').value,supplier:$('supplier').value,reason:$('reason').value});$('qty').value='';toast('Saved');load();};
api('me').then(u=>{if(u.role!=='worker')$('move').remove();});
load();
