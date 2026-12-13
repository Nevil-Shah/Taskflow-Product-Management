const show=r=>{$('cred').hidden=false;$('cred').innerHTML=`<b>Copy now, shown once</b><br>ID: ${r.id}<br>Temporary password: <code>${esc(r.password)}</code>`;scrollTo(0,0);};
async function load(){
  $('list').innerHTML=(await api('employees')).map(u=>`<div class="c" data-id="${u.id}"><b>${esc(u.name)}</b> · ${u.id}<br>${esc(u.title)} · ${u.role}${u.active?`<br>
  <input value="${esc(u.title)}" aria-label="New title"> <select aria-label="Access"><option value="worker">Worker</option><option value="admin" ${u.role==='admin'?'selected':''}>Administrative</option></select>
  <button data-a="promote">Promote</button> <button data-a="deactivate">Deactivate</button>`:' · inactive'}</div>`).join('');
}
$('list').onclick=async e=>{
  const a=e.target.dataset.a;if(!a)return;const c=e.target.closest('.c');
  if(a==='deactivate'&&e.target.textContent!=='Confirm'){e.target.textContent='Confirm';return;}
  const r=await api('employees/'+c.dataset.id,{action:a,title:c.querySelector('input').value,role:c.querySelector('select').value});
  if(a==='promote')show(r);load();
};
$('hire').onsubmit=async e=>{e.preventDefault();show(await api('employees',{name:$('name').value,title:$('title').value,role:$('role').value}));e.target.reset();load();};
$('out').onclick=async()=>{await api('logout',{});location.href='login page.html';};
load();
