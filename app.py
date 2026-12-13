import urllib.request,os,re,json,time,hmac,hashlib,base64,secrets,random,math,datetime as dt
import numpy as np, psycopg
from psycopg.rows import dict_row
from flask import Flask,request,session,g,jsonify,redirect,send_from_directory,abort
from werkzeug.security import generate_password_hash as hpw, check_password_hash as vpw
app=Flask(__name__,static_folder=None)
SECRET=os.environ['SECRET'];app.secret_key=SECRET
app.config.update(SESSION_COOKIE_SAMESITE='Strict',MAX_CONTENT_LENGTH=3_000_000)
UTC=dt.timezone.utc
def connect(): return psycopg.connect(os.environ['DATABASE_URL'],row_factory=dict_row)
def q(sql,*a):
    if 'db' not in g: g.db=connect()
    c=g.db.execute(sql,a); return c.fetchall() if c.description else []
def one(sql,*a): return next(iter(q(sql,*a)),None)
@app.after_request
def finish(r):
    if 'db' in g:
        g.db.commit() if r.status_code<400 else g.db.rollback(); g.db.close()
    return r
def fail(msg,code=400): abort(app.response_class(json.dumps({'error':msg}),code,mimetype='application/json'))
def num(v,lo=0,hi=9999):
    if type(v) is not int or not lo<=v<=hi: fail(f'Enter a whole number from {lo} to {hi}')
    return v
def me(*roles,fresh=False):
    u=one('SELECT * FROM employees WHERE id=%s AND active',session.get('id'))
    if not u or u['version']!=session.get('v'): fail('Please sign in',401)
    if u['must_change'] and not fresh: fail('Change your password first',403)
    if roles and u['role'] not in roles: fail('Not allowed for your role',403)
    return u
def body():
    if not request.is_json: fail('JSON only')
    return request.get_json()
HOME={'worker':'home page.html','admin':'ware.html','hr':'hr.html'}
PAGES={'home page.html':('worker','admin'),'product.html':('worker','admin'),'ware.html':('admin',),'planner.html':('admin',),'hr.html':('hr',)}
@app.get('/')
@app.get('/<path:name>')
def page(name='login page.html'):
    if name in PAGES:
        u=one('SELECT * FROM employees WHERE id=%s AND active',session.get('id'))
        if not u or u['version']!=session.get('v'): return redirect('/login%20page.html')
        if u['must_change']: return redirect('/change.html')
        if u['role'] not in PAGES[name]: return redirect('/'+HOME[u['role']])
    return send_from_directory('public',name)

@app.post('/api/login')
def login():
    b=body();u=one('SELECT * FROM employees WHERE id=%s AND active',str(b.get('email','')).strip().upper())
    if u and u['locked_until'] and u['locked_until']>dt.datetime.now(UTC): fail('Too many attempts. Try in 5 minutes',429)
    if not u or not vpw(u['hash'],str(b.get('password',''))):
        if u:
            q("UPDATE employees SET fails=fails+1,locked_until=CASE WHEN fails>=4 THEN now()+interval '5 min' END WHERE id=%s",u['id']);g.db.commit()
        fail('Wrong employee ID or password',401)
    q('UPDATE employees SET fails=0,locked_until=NULL WHERE id=%s',u['id'])
    session.clear();session.update(id=u['id'],v=u['version'])
    return jsonify(next='change.html' if u['must_change'] else HOME[u['role']])
@app.post('/api/logout')
def logout(): session.clear();return jsonify(ok=True)
@app.post('/api/password')
def password():
    u=me(fresh=True);b=body();new=str(b.get('new',''))
    if not vpw(u['hash'],str(b.get('old',''))): fail('Current password is wrong')
    if len(new)<10 or new==b.get('old'): fail('Use a new password of 10+ characters')
    q('UPDATE employees SET hash=%s,must_change=false,version=version+1 WHERE id=%s',hpw(new),u['id'])
    session['v']=u['version']+1;return jsonify(next=HOME[u['role']])
@app.get('/api/me')
def whoami(): u=me();return jsonify(id=u['id'],name=u['name'],role=u['role'])

# HR
def audit(hr,emp,action): q('INSERT INTO hr_audit_log(hr,employee,action) VALUES(%s,%s,%s)',hr,emp,action)
@app.get('/api/employees')
def employees():
    me('hr');return jsonify(q("SELECT id,name,title,role,active FROM employees WHERE role<>'hr' ORDER BY id"))
@app.post('/api/employees')
def hire():
    hr=me('hr');b=body();name=str(b.get('name','')).strip();role=b.get('role')
    if not name or role not in('worker','admin'): fail('Enter a name and access level')
    eid=f"KE{one('SELECT nextval(%s) n','emp_seq')['n']:04d}";pw=secrets.token_urlsafe(9)
    q('INSERT INTO employees(id,name,title,role,hash) VALUES(%s,%s,%s,%s,%s)',eid,name,str(b.get('title','')),role,hpw(pw))
    audit(hr['id'],eid,'hired as '+role);return jsonify(id=eid,password=pw)
@app.post('/api/employees/<eid>')
def change(eid):
    hr=me('hr');b=body()
    u=one("SELECT * FROM employees WHERE id=%s AND role<>'hr' AND active",eid) or fail('No such active employee',404)
    if b.get('action')=='deactivate':
        q('UPDATE employees SET active=false,version=version+1 WHERE id=%s',eid);audit(hr['id'],eid,'deactivated');return jsonify(ok=True)
    role=b.get('role');pw=secrets.token_urlsafe(9)
    if role not in('worker','admin'): fail('Choose an access level')
    q('UPDATE employees SET role=%s,title=%s,hash=%s,must_change=true,version=version+1,fails=0,locked_until=NULL WHERE id=%s',role,str(b.get('title') or u['title']),hpw(pw),eid)
    audit(hr['id'],eid,'promoted to '+role);return jsonify(id=eid,password=pw)

# Stock
def notify(msg,key=None):
    n=one('INSERT INTO notifications(message,key) VALUES(%s,%s) ON CONFLICT(key) DO NOTHING RETURNING id',msg,key)
    if n: q('SELECT pg_notify(%s,%s)','notes',json.dumps({'role':'admin','message':msg}))
@app.get('/api/products')
def products(): me('worker','admin');return jsonify(q('SELECT * FROM products ORDER BY sku'))
@app.post('/api/products')
def add_product():
    me('admin');b=body();img=str(b.get('image',''))
    if not re.fullmatch(r'data:image/(png|jpeg|webp);base64,[\w+/=]+|[\w.+-]+\.(jpg|webp)',img) or not str(b.get('name','')).strip(): fail('Enter a name and a JPG, PNG or WEBP photo')
    pid=secrets.token_hex(4)
    q('INSERT INTO products(id,sku,name,category,price,stock,capacity,zone,image) VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s)',pid,'KE-'+pid.upper(),b['name'],str(b.get('category')),num(b.get('price')),num(b.get('stock')),num(b.get('capacity'),1),str(b.get('zone')),img)
    return jsonify(id=pid)
@app.post('/api/stock')
def stock():
    u=me('worker');b=body();n=num(b.get('qty'),1);kind=b.get('kind')
    p=one('SELECT * FROM products WHERE id=%s FOR UPDATE',b.get('id')) or fail('Unknown product',404)
    if kind=='arrival': reason,left=str(b.get('supplier','')).strip()[:80] or fail('Enter the supplier'),p['stock']+n
    elif kind=='departure' and b.get('reason') in('sale','damage','return'): reason,left=b['reason'],p['stock']-n
    else: fail('Choose arrival or departure and a reason')
    if left<0: fail('Not enough stock')
    num(left)
    q('UPDATE products SET stock=%s WHERE id=%s',left,p['id'])
    q('INSERT INTO stock_movements(pid,kind,reason,qty,stock,who) VALUES(%s,%s,%s,%s,%s,%s)',p['id'],kind,reason,n,left,u['id'])
    notify(f"{kind.title()}: {n} × {p['name']} by {u['id']}")
    if left==0: notify(p['name']+' is out of stock')
    elif left<10<=p['stock']: notify(f"{p['name']} is low: {left} left")
    reorder_check();return jsonify(stock=left)
@app.get('/api/activity')
def activity():
    me('worker','admin');pid=request.args.get('id','')
    return jsonify(q("SELECT m.kind||' ('||m.reason||')' AS type,m.qty,m.stock,m.at,m.who,p.name FROM stock_movements m JOIN products p ON p.id=m.pid WHERE NOT sample AND (%s='' OR pid=%s) ORDER BY m.id DESC LIMIT 50",pid,pid))

# Forecast: ridge regression on trend, weekday and yearly season
def feats(d,today):
    a=2*math.pi*d.toordinal()/365.25
    return [1,(d-today).days/365,*[int(d.weekday()==i) for i in range(1,7)],math.sin(a),math.cos(a)]
def fit(days,y,ref):
    mean=y.mean() if len(days) else 0
    if len(days)<56: return lambda d:mean
    X=np.array([feats(d,ref) for d in days]);pen=np.eye(X.shape[1]);pen[0,0]=0
    w=np.linalg.solve(X.T@X+pen,X.T@y);return lambda d:max(0,float(np.dot(feats(d,ref),w)))
def backtest(days,y,span):
    # Rolling test on held-out days: fit on data before a past date, forecast the next `span` days, compare with what was sold.
    errs,pct=[],[]
    for off in range(0,91,7):
        j=len(days)-span-off
        if j<56: break
        f=fit(days[:j],y[:j],days[j]);dem=sum(f(days[j+k]) for k in range(span));real=float(y[j:j+span].sum())
        errs.append(real-dem);pct.append(abs(real-dem)/max(real,1))
    return errs,pct
def forecast(p):
    today=dt.datetime.now(UTC).date()
    by={r['d']:r['n'] for r in q("SELECT (at AT TIME ZONE 'UTC')::date d,sum(qty)::int n FROM stock_movements WHERE pid=%s AND reason='sale' AND kind='departure' GROUP BY 1",p['id'])}
    first=max(min(by,default=today),today-dt.timedelta(730))
    days=[first+dt.timedelta(i) for i in range((today-first).days)];y=np.array([by.get(d,0) for d in days],float)
    mean=y.mean() if days else 0;predict=fit(days,y,today)
    span=p['lead']+7;demand=sum(predict(today+dt.timedelta(i)) for i in range(span))
    # Safety buffer from errors on held-out windows (in-sample error is too optimistic); fall back to a widened in-sample estimate.
    errs,pct=backtest(days,y,span) if days else ([],[])
    insd=float(np.sqrt(np.mean([(v-predict(d))**2 for d,v in zip(days,y)]))) if days else 0
    sd=float(np.sqrt(np.mean(np.square(errs)))) if len(errs)>=4 else 1.4*insd*math.sqrt(span)
    safety=1.28*sd;tests=len(errs);err_pct=round(100*float(np.mean(pct))) if tests>=4 else None
    room=max(0,p['capacity']-p['stock']);clamp=lambda v:min(room,max(0,math.ceil(v-p['stock'])))
    left,i=p['stock'],0
    while i<365 and left-predict(today+dt.timedelta(i))>safety: left-=predict(today+dt.timedelta(i));i+=1
    wait=max(0,i-p['lead']);known=mean>0 and i<365
    return dict(demand=round(demand),horizon=span,low=clamp(demand-safety),qty=clamp(demand),high=clamp(demand+safety),
      orderBy=str(today+dt.timedelta(wait)) if known else None,urgent=bool(known and wait==0),
      confidence='Good' if len(days)>=365 else 'Medium' if len(days)>=56 else 'Low',capped=bool(demand+safety-p['stock']>room),errPct=err_pct,tests=tests,safety=round(safety))
def reorder_check():
    for p in q('SELECT * FROM products'):
        f=forecast(p)
        if f['urgent'] and f['high']: notify(f"Order {p['name']} now: {f['low']}–{f['high']} units",f"reorder:{p['id']}:{dt.date.today()}")
@app.get('/api/forecast')
def forecasts(): me('admin');return jsonify([{**p,**forecast(p)} for p in q('SELECT * FROM products')])
@app.post('/api/ask')
def ask():
    me('admin');p=one('SELECT * FROM products WHERE id=%s',body().get('id'))
    url=os.environ.get('ASSISTANT_URL')
    if not p or not url: return jsonify(text='Assistant is offline. Use the forecast above.')
    f=forecast(p)
    prompt=(f"Product: {p['name']}. In stock: {p['stock']}. Shelf capacity: {p['capacity']}. Delivery time: {p['lead']} days. "
            f"Forecast sales over the next {f['horizon']} days: {f['demand']} units (about {f['demand']/f['horizon']:.1f} per day, uncertainty +/-{f['safety']}). Should I order, and how much?")
    req=urllib.request.Request(url,json.dumps({'prompt':prompt}).encode(),{'Content-Type':'application/json','X-Key':os.environ.get('ASSISTANT_KEY',''),'User-Agent':'karma'})
    try:
        with urllib.request.urlopen(req,timeout=90) as r: text=json.load(r)['text']
    except Exception as e:
        print('assistant error:',e);text='Assistant did not reply. Use the forecast above.'
    return jsonify(text=text)
@app.post('/api/lead')
def lead():
    me('admin');b=body();q('UPDATE products SET lead=%s WHERE id=%s',num(b.get('lead'),1,90),b.get('id'));return jsonify(ok=True)
@app.get('/api/notifications')
def notes(): me('admin');reorder_check();return jsonify(q('SELECT message,at FROM notifications ORDER BY id DESC LIMIT 20'))
@app.get('/api/token')
def token():
    u=me('admin');data=base64.urlsafe_b64encode(json.dumps({'role':u['role'],'exp':int(time.time())+60}).encode()).decode()
    return jsonify(token=data+'.'+hmac.new(SECRET.encode(),data.encode(),hashlib.sha256).hexdigest())

def setup():
    with connect() as db:
        db.execute(open('schema.sql').read())
        if not db.execute('SELECT 1 FROM employees').fetchone():
            pw=secrets.token_urlsafe(9)
            db.execute("INSERT INTO employees(id,name,title,role,hash) VALUES('HR001','HR Admin','HR','hr',%s)",(hpw(pw),))
            print(f'FIRST HR LOGIN (shown once): HR001 / {pw}',flush=True)
        if not db.execute('SELECT 1 FROM products').fetchone():
            rows=[('fruit-infusion','KE-DW-101','Karma Fruit Infusion Bottle','Drinkware',499,24,50,'Shelf A-1','KW_3_Bottles_Fruit.webp',2.4),
             ('flowery-bottle','KE-DW-102','Flowery Water Bottle','Drinkware',299,8,40,'Shelf A-2','61Y8g0qxEhL._SX466_.jpg',1.6),
             ('steel-bottle','KE-DW-103','Stainless Steel Bottle','Drinkware',699,32,60,'Shelf A-3','51s0gjf05cL._SX569_.jpg',2.8),
             ('lunch-box','KE-FS-201','Lunch Box','Food storage',349,18,45,'Shelf B-1','31F5Qh8rnsL.jpg',1.9),
             ('travel-mug','KE-DW-104','Travel Mug','Drinkware',449,6,35,'Shelf A-4','square-mason-jar-400ml-400-1-potlid-original-imahqyd7exnbzbfh.webp',1.3),
             ('storage-set','KE-FS-202','Storage Container Set','Food storage',899,36,60,'Shelf B-2','614uD+sypML._SX569_.jpg',1.5)]
            random.seed(7)
            for *p,base in rows:
                db.execute('INSERT INTO products(id,sku,name,category,price,stock,capacity,zone,image) VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s)',p)
                for i in range(365,0,-1):
                    at=dt.datetime.now(UTC)-dt.timedelta(i)
                    n=round(base*(1.4 if at.weekday()>4 else .85)*(1+.2*math.sin(i/58))*(.5+random.random()))
                    if n: db.execute("INSERT INTO stock_movements(pid,kind,reason,qty,who,at,sample) VALUES(%s,'departure','sale',%s,'sample',%s,true)",(p[0],n,at))
if __name__=='__main__': setup();app.run(host='0.0.0.0',port=3000,threaded=True)
