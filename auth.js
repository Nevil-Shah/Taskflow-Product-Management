document.querySelector('form').addEventListener('submit',async e=>{
  e.preventDefault();
  const changing=e.target.id==='change', err=$(changing?'err':'login-error');
  try{
    const r=await api(changing?'password':'login',changing?{old:$('old').value,new:$('new').value}:{email:$('storeEmail').value,password:$('storePass').value});
    location.href=r.next;
  }catch(x){err.textContent=x.message;err.style.display='block';}
});
