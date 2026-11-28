'use strict';
const http=require('http'), fs=require('fs'), path=require('path'), crypto=require('crypto');
const PORT=Number(process.env.PORT)||3000, ADMIN=process.env.ADMIN_PASSWORD, SECRET=process.env.SESSION_SECRET;
if(!ADMIN||!SECRET){console.error('ADMIN_PASSWORD ve SESSION_SECRET gerekli.');process.exit(1)}
const DB=path.join(__dirname,'emrezci-demo-data.json');
let data={users:[],products:[],news:[],events:[],tickets:[],orders:[],categoryImages:{}};
try{if(fs.existsSync(DB))data=JSON.parse(fs.readFileSync(DB,'utf8'));}catch(e){console.error('Veri okunamadi:',e.message);process.exit(1)}
data.categoryImages ||= {};
function save(){fs.writeFileSync(DB+'.tmp',JSON.stringify(data,null,2),{mode:0o600});fs.renameSync(DB+'.tmp',DB)}
const id=()=>crypto.randomUUID(), now=()=>new Date().toISOString();
const hash=(p,s)=>crypto.scryptSync(p,s,64).toString('hex');
function equal(a,b){const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)}
const sessions=new Map(), attempts=new Map();
function token(){return crypto.randomBytes(32).toString('hex')}
function sign(t){return crypto.createHmac('sha256',SECRET).update(t).digest('hex')}
function auth(req){const raw=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('ezsid='));if(!raw)return null;const [t,s]=raw.slice(6).split('.');if(!t||!s||!equal(sign(t),s))return null;const v=sessions.get(t);if(!v||v.expires<Date.now()){sessions.delete(t);return null}return {...v,t}}
function session(res,role,uid){const t=token();sessions.set(t,{role,uid,expires:Date.now()+8*3600000});res.setHeader('Set-Cookie',`ezsid=${t}.${sign(t)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${process.env.RENDER||process.env.NODE_ENV==='production'?'; Secure':''}`)}
function fail(status,msg){throw Object.assign(new Error(msg),{status})}
function str(x,max=150){return typeof x==='string'?x.trim().slice(0,max):''}
function number(x,min,max){const n=Number(x);if(!Number.isInteger(n)||n<min||n>max)fail(400,'Geçersiz sayı.');return n}
function json(res,n,obj){res.writeHead(n,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
async function body(req){let parts=[],size=0;for await(const c of req){size+=c.length;if(size>20000)fail(413,'İstek çok büyük.');parts.push(c)}try{return JSON.parse(Buffer.concat(parts).toString()||'{}')}catch{fail(400,'Geçersiz istek.')}}
function limited(req){let key=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',').pop().trim(), a=attempts.get(key)||{n:0,until:Date.now()+600000};if(a.until<Date.now())a={n:0,until:Date.now()+600000};if(++a.n>15)fail(429,'Çok fazla deneme. Daha sonra tekrar dene.');attempts.set(key,a)}
function user(a){return a&&a.role==='user'?data.users.find(u=>u.id===a.uid):null}
function admin(a){if(a?.role!=='admin')fail(403,'Yönetici girişi gerekli.')}
function member(a){const u=user(a);if(!u)fail(401,'Önce üye girişi yap.');return u}
function visibleTickets(a,u){return (a?.role==='admin'?data.tickets:u?data.tickets.filter(t=>t.uid===u.id):[]).map(t=>({...t,unread:t.messages.length>(t.reads?.[a.role]||0)}))}
const html=fs.readFileSync(path.join(__dirname,'emrezci-v3.html'),'utf8');
const client=fs.readFileSync(path.join(__dirname,'emrezci-v3.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'emrezci-v3.css'),'utf8');
http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
 try{
 const p=new URL(req.url,'http://localhost').pathname,a=auth(req),u=user(a);
 if(req.method==='GET'){
 if(p==='/googlebe3c4ede4c01aaae.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,'googlebe3c4ede4c01aaae.html')))}
 if(p==='/'||p==='/admin.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(html)}
 if(p==='/emrezci-v3.js'||p==='/emrezci-v3.css'){res.writeHead(200,{'Content-Type':p.endsWith('.js')?'application/javascript; charset=utf-8':'text/css; charset=utf-8'});return res.end(p.endsWith('.js')?client:css)}
 if(p==='/api/state')return json(res,200,{products:data.products,categoryImages:data.categoryImages,news:data.news,events:data.events.map(e=>({id:e.id,title:e.title,description:e.description,count:e.entries.length,joined:!!u&&e.entries.includes(u.id)})),me:u?{name:u.name,balance:0}:a?.role==='admin'?{admin:true}:null,tickets:visibleTickets(a,u),orders:a?.role==='admin'?data.orders:u?data.orders.filter(o=>o.uid===u.id):[]});
 return json(res,404,{error:'Sayfa bulunamadı.'});}
 if(req.method!=='POST'||!p.startsWith('/api/'))fail(405,'İşlem desteklenmiyor.');
 if(req.headers['x-emrezci-request']!=='1'||!(req.headers['content-type']||'').startsWith('application/json'))fail(403,'Geçersiz istek.');
 const b=await body(req);
 if(p==='/api/register'){limited(req);const name=str(b.name,24),pw=typeof b.password==='string'?b.password:'';if(!/^[a-zA-Z0-9_]{3,24}$/.test(name)||pw.length<10||pw.length>128)fail(400,'Kullanıcı adı 3–24 harf/rakam/alt çizgi, test şifresi 10–128 karakter olmalı.');if(data.users.some(x=>x.name.toLowerCase()===name.toLowerCase()))fail(409,'Bu kullanıcı adı alınmış.');if(data.users.length>=200)fail(400,'Demo üye sınırına ulaşıldı.');const salt=token(),v={id:id(),name,salt,password:hash(pw,salt),balance:0};data.users.push(v);save();if(a)sessions.delete(a.t);session(res,'user',v.id)}
 else if(p==='/api/login'){limited(req);const v=data.users.find(x=>x.name.toLowerCase()===str(b.name,24).toLowerCase()),pw=typeof b.password==='string'?b.password:'';if(!v||pw.length>128||!equal(hash(pw,v.salt),v.password))fail(401,'Kullanıcı adı veya şifre hatalı.');if(a)sessions.delete(a.t);session(res,'user',v.id)}
 else if(p==='/api/admin-login'){limited(req);if(!equal(b.password||'',ADMIN))fail(401,'Yönetici şifresi hatalı.');if(a)sessions.delete(a.t);session(res,'admin',null)}
 else if(p==='/api/logout'){if(a)sessions.delete(a.t);res.setHeader('Set-Cookie','ezsid=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0')}
 else if(p==='/api/credit'||p==='/api/buy'){fail(503,'Gerçek ödeme henüz etkin değil. Para tahsil edilmedi.')}
 else if(p==='/api/ticket'){const v=member(a),subject=str(b.subject,100),message=str(b.message,1000);if(!subject||!message)fail(400,'Konu ve mesaj gerekli.');if(data.tickets.filter(t=>t.uid===v.id).length>=20)fail(400,'Demo destek sınırı.');data.tickets.push({id:id(),uid:v.id,user:v.name,subject,reads:{user:1,admin:0},messages:[{by:v.name,text:message,date:now()}]});save()}
 else if(p==='/api/reply'){const t=data.tickets.find(t=>t.id===b.id),message=str(b.message,1000);if(!t||!(a?.role==='admin'||u?.id===t.uid))fail(403,'Erişim yok.');if(!message||t.messages.length>=100)fail(400,'Mesaj geçersiz veya sınır dolu.');t.messages.push({by:a.role==='admin'?'EMREZCİ Destek':u.name,text:message,date:now()});t.reads ||= {};t.reads[a.role]=t.messages.length;save()}
 else if(p==='/api/read-tickets'){if(a?.role!=='admin')member(a);const ts=a.role==='admin'?data.tickets:data.tickets.filter(t=>t.uid===u.id);for(const t of ts){if(!b.id||t.id===b.id){t.reads ||= {};t.reads[a.role]=t.messages.length}}save()}
 else if(p==='/api/category-image'){admin(a);const category=str(b.category,40),img=str(b.image,500);if(!['PUBG','Roblox','Steam','Valorant','Diğer'].includes(category))fail(400,'Geçersiz kategori.');if(img){try{if(new URL(img).protocol!=='https:')throw Error()}catch{fail(400,'HTTPS adresi gerekli.')}}data.categoryImages[category]=img;save()}
 else if(p==='/api/join'){const v=member(a),e=data.events.find(e=>e.id===b.id);if(!e)fail(404,'Etkinlik bulunamadı.');if(!e.entries.includes(v.id))e.entries.push(v.id);save()}
 else if(p==='/api/product'){admin(a);const title=str(b.title,100),description=str(b.description,500),category=str(b.category,40),price=number(b.price,1,10000000),stock=number(b.stock,0,10000);if(!title||!category)fail(400,'Ürün adı ve kategori gerekli.');let img=str(b.image,500);if(img){try{if(new URL(img).protocol!=='https:')throw Error()}catch{fail(400,'Fotoğraf adresi HTTPS olmalı.')}}const x=data.products.find(x=>x.id===b.id);if(x)Object.assign(x,{title,description,category,price,stock,image:img});else data.products.unshift({id:id(),title,description,category,price,stock,image:img});save()}
 else if(p==='/api/delete-product'){admin(a);data.products=data.products.filter(x=>x.id!==b.id);save()}
 else if(p==='/api/news'){admin(a);const title=str(b.title,100),description=str(b.description,1000);if(!title||!description)fail(400,'Başlık ve açıklama gerekli.');data.news.unshift({id:id(),title,description,date:now()});save()}
 else if(p==='/api/event'){admin(a);const title=str(b.title,100),description=str(b.description,1000);if(!title||!description)fail(400,'Başlık ve açıklama gerekli.');data.events.unshift({id:id(),title,description,entries:[]});save()}
 else if(p==='/api/delete-news'){admin(a);data.news=data.news.filter(x=>x.id!==b.id);save()}
 else if(p==='/api/delete-event'){admin(a);data.events=data.events.filter(x=>x.id!==b.id);save()}
 else fail(404,'İşlem bulunamadı.');return json(res,200,{ok:true});
 }catch(e){if(!e.status)console.error(e);if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Sunucu hatası.'});else res.end()}
}).listen(PORT,'0.0.0.0',()=>console.log('EMREZCI V3 listening on '+PORT));
