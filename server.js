const crypto=require('crypto'),{Client}=require('pg'),app=require('fastify')();
const clients=new Set();
function verify(t=''){
  const [data,sig='']=String(t).split('.');
  const good=crypto.createHmac('sha256',process.env.SECRET).update(data).digest('hex');
  if(sig.length!==good.length||!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(good)))return;
  const p=JSON.parse(Buffer.from(data,'base64url'));return p.exp*1000>Date.now()?p:null;
}
app.get('/events',(req,reply)=>{
  const user=verify(req.query.token);if(!user)return reply.code(401).send();
  reply.hijack();
  reply.raw.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Access-Control-Allow-Origin':'*'});
  reply.raw.write(': connected\n\n');
  const c={role:user.role,res:reply.raw};clients.add(c);
  // close when the token expires so removed access cannot keep listening
  const t=setTimeout(()=>reply.raw.end(),user.exp*1000-Date.now());
  req.raw.on('close',()=>{clearTimeout(t);clients.delete(c);});
});
(async()=>{
  const db=new Client({connectionString:process.env.DATABASE_URL});await db.connect();
  db.on('notification',m=>{const n=JSON.parse(m.payload);for(const c of clients)if(c.role===n.role)c.res.write(`data: ${m.payload}\n\n`);});
  await db.query('LISTEN notes');
  await app.listen({port:4000,host:'0.0.0.0'});
})();
