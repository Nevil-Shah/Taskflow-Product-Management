let items=[],cat='all',photo;
const grid=$('product-grid'), empty=$('empty-state');
function draw(){
  const q=($('search')?.value||'').toLowerCase();
  const list=items.filter(p=>(cat==='all'||p.category.toLowerCase().includes(cat))&&(p.name+p.sku).toLowerCase().includes(q));
  grid.querySelectorAll('.product-card').forEach(c=>c.remove());
  empty.style.display=list.length?'none':'block';
  empty.insertAdjacentHTML('beforebegin',list.map(p=>`<a class="product-card" href="product.html?id=${p.id}" style="opacity:1;transform:none">
  <div class="product-visual"><span class="hover-badge">Manage Stock →</span><img src="${p.image}" alt="${esc(p.name)}"></div>
  <div class="product-info"><div class="category">${esc(p.category)}</div><div class="product-name">${esc(p.name)}</div>
  <div class="stock-line"><div class="stock-count"><strong class="count-num">${p.stock}</strong> <span>units available</span></div>
  <span class="status ${p.stock<10?'low':''}">${p.stock<10?'Low stock':'In stock'}</span></div></div></a>`).join(''));
  $('stat-types').textContent=items.length;
  $('stat-total').textContent=items.reduce((s,p)=>s+p.stock,0);
  $('stat-value').textContent='₹'+items.reduce((s,p)=>s+p.stock*p.price,0).toLocaleString('en-IN');
  $('stat-low').textContent=items.filter(p=>p.stock<10).length;
}
const load=async()=>{items=await api('products');draw();};
document.querySelectorAll('.reveal').forEach(e=>e.classList.add('visible','show','active'));
document.querySelectorAll('.pill').forEach(b=>b.onclick=()=>{cat=b.dataset.category;document.querySelectorAll('.pill').forEach(x=>x.classList.toggle('active',x===b));draw();});
$('search')&&($('search').oninput=draw);
$('reset-filters').onclick=()=>{cat='all';if($('search'))$('search').value='';draw();};
const modal=on=>{const m=$('add-modal-backdrop');m.classList.toggle('open',on);m.classList.toggle('active',on);m.classList.toggle('show',on);m.setAttribute('aria-hidden',!on);};
$('open-add-modal').onclick=()=>modal(true);
$('close-add-modal').onclick=$('cancel-add-modal').onclick=()=>modal(false);
$('new-image').onchange=e=>{photo=null;$('upload-preview').src=e.target.value;};
$('new-image-file').onchange=e=>{const r=new FileReader();r.onload=()=>$('upload-preview').src=photo=r.result;r.readAsDataURL(e.target.files[0]);};
$('add-product-form').onsubmit=async e=>{e.preventDefault();
  await api('products',{name:$('new-name').value,category:$('new-category').value,price:+$('new-price').value,stock:+$('new-stock').value,capacity:+$('new-capacity').value,zone:$('new-zone').value,image:photo||$('new-image').value});
  modal(false);toast('Product added');load();};
$('export-csv-btn').onclick=()=>{
  const cell=v=>'"'+String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
  const csv=[['SKU','Name','Stock','Price'],...items.map(p=>[p.sku,p.name,p.stock,p.price])].map(r=>r.map(cell).join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='stock.csv';a.click();};
document.querySelector('a[href="login page.html"]').onclick=()=>{fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true});};
api('me').then(u=>{if(u.role!=='admin')$('open-add-modal').remove();});
load();setInterval(load,10000);
