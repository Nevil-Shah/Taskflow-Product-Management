const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
async function api(url,body){
  const r=await fetch('/api/'+url,body&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const d=await r.json();if(!r.ok){toast(d.error);throw new Error(d.error);}return d;
}
function toast(m){const t=$('toast');if(!t)return;t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400);}
// live notifications for the admin team
addEventListener('DOMContentLoaded',async()=>{
  if(!/ware|planner|home|product/.test(location.pathname))return;
  const me=await fetch('/api/me').then(r=>r.json());if(me.role!=='admin')return;
  const box=document.createElement('details');
  box.style.cssText='position:fixed;right:12px;bottom:12px;z-index:99;background:#fff;color:#111;border:1px solid #ccc;border-radius:12px;padding:10px;max-width:300px;max-height:50vh;overflow:auto';
  box.innerHTML='<summary>🔔 Notifications</summary><div></div>';document.body.append(box);
  const list=async()=>box.lastChild.innerHTML=(await api('notifications')).map(n=>`<p>${esc(n.message)}</p>`).join('')||'<p>None yet</p>';
  const connect=async()=>{
    const {token}=await api('token');
    const s=new EventSource(`http://${location.hostname}:4000/events?token=${token}`);
    s.onopen=list;
    s.onmessage=e=>{toast(JSON.parse(e.data).message);list();};
    s.onerror=()=>{s.close();setTimeout(connect,2000);};
  };
  list();connect();
});
