'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),WebSocket=require('ws');
const PORT=Number(process.env.PORT||8787);
const RESEND_API_KEY=process.env.RESEND_API_KEY;
const ADMIN_EMAIL='circlespy.agreements@proton.me';
const ADMIN_USER_ID='6363499280';
const FROM_EMAIL=process.env.OTP_FROM_EMAIL||'CircleSpy Security <security@notify.circle-spy.com>';
if(!RESEND_API_KEY){console.error('Set RESEND_API_KEY in the Render environment.');process.exit(1)}
const root=__dirname,clients=new Set(),otpRequests=new Map(),ipLimits=new Map();
let activeSession=null,adminSocket=null;
const OTP_TTL=5*60*1000,SESSION_TTL=8*60*60*1000;
function json(res,status,obj,headers={}){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});res.end(JSON.stringify(obj))}
function readBody(req){return new Promise((resolve,reject)=>{let b='';req.on('data',c=>{b+=c;if(b.length>4096){reject(new Error('too large'));req.destroy()}});req.on('end',()=>{try{resolve(JSON.parse(b||'{}'))}catch{reject(new Error('invalid json'))}});req.on('error',reject)})}
function ip(req){return String(req.headers['x-forwarded-for']||req.socket.remoteAddress||'unknown').split(',')[0].trim()}
function limited(req,key,max,windowMs){const k=key+':'+ip(req),now=Date.now(),a=(ipLimits.get(k)||[]).filter(t=>now-t<windowMs);a.push(now);ipLimits.set(k,a);return a.length>max}
function cookie(req,name){const s=req.headers.cookie||'';for(const p of s.split(';')){const i=p.trim().indexOf('=');if(i>0&&p.slice(0,i).trim()===name)return decodeURIComponent(p.slice(i+1))}return ''}
function validSession(req){const token=cookie(req,'cs_admin_session');return !!(activeSession&&token&&activeSession.token===token&&activeSession.expires>Date.now())}
function clearSessionCookie(){return 'cs_admin_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'}
async function api(req,res,url){
 if(req.method==='POST'&&url.pathname==='/api/admin/request-otp'){
  if(limited(req,'otp',4,15*60*1000))return json(res,429,{error:'Too many code requests. Please wait 15 minutes.'});
  let body;try{body=await readBody(req)}catch{return json(res,400,{error:'Invalid request.'})}
  if(String(body.email||'').trim().toLowerCase()!==ADMIN_EMAIL||String(body.userId||'').trim()!==ADMIN_USER_ID)return json(res,403,{error:'This investigator account is not authorized.'});
  const code=String(crypto.randomInt(0,1000000)).padStart(6,'0'),salt=crypto.randomBytes(16).toString('hex'),hash=crypto.createHash('sha256').update(salt+code).digest('hex');
  otpRequests.set(ADMIN_EMAIL,{salt,hash,expires:Date.now()+OTP_TTL,attempts:0});
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:FROM_EMAIL,to:[ADMIN_EMAIL],subject:'Your CircleSpy investigator sign-in code',text:'Your CircleSpy investigator sign-in code is '+code+'. It expires in 5 minutes. If you did not request this code, you can ignore this email.'})});
  if(!response.ok){otpRequests.delete(ADMIN_EMAIL);const detail=await response.text();console.error('Resend email failed:',response.status,detail.slice(0,500));return json(res,502,{error:'We could not send the email code. Please try again shortly.'})}
  return json(res,200,{ok:true,message:'A sign-in code has been sent to the authorized investigator email.'});
 }
 if(req.method==='POST'&&url.pathname==='/api/admin/verify-otp'){
  if(limited(req,'verify',10,15*60*1000))return json(res,429,{error:'Too many attempts. Please wait 15 minutes.'});
  let body;try{body=await readBody(req)}catch{return json(res,400,{error:'Invalid request.'})}
  const entry=otpRequests.get(ADMIN_EMAIL),code=String(body.code||'').trim();
  if(!entry||entry.expires<Date.now()||entry.attempts>=5){otpRequests.delete(ADMIN_EMAIL);return json(res,401,{error:'The code expired. Request a new one.'})}
  entry.attempts++;
  const supplied=crypto.createHash('sha256').update(entry.salt+code).digest(),expected=Buffer.from(entry.hash,'hex');
  if(!/^\d{6}$/.test(code)||!crypto.timingSafeEqual(supplied,expected)){return json(res,401,{error:'That code is not correct. Please try again.'})}
  otpRequests.delete(ADMIN_EMAIL);
  if(activeSession&&adminSocket&&adminSocket.readyState===WebSocket.OPEN){send(adminSocket,{type:'session-replaced'});adminSocket.close(4001,'Investigator session replaced')}
  const token=crypto.randomBytes(32).toString('hex');
  activeSession={token,expires:Date.now()+SESSION_TTL};
  return json(res,200,{ok:true,message:'Investigator login verified.'},{'Set-Cookie':'cs_admin_session='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+(SESSION_TTL/1000)});
 }
 if(req.method==='GET'&&url.pathname==='/api/admin/session'){
  return json(res,200,{authenticated:validSession(req),expires:validSession(req)?activeSession.expires:null});
 }
 if(req.method==='POST'&&url.pathname==='/api/admin/logout'){
  if(validSession(req)){activeSession=null;if(adminSocket&&adminSocket.readyState===WebSocket.OPEN){send(adminSocket,{type:'session-ended'});adminSocket.close(4001,'Signed out')} }
  return json(res,200,{ok:true},{'Set-Cookie':clearSessionCookie()});
 }
 return false;
}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname.startsWith('/api/')){const handled=await api(req,res,url);if(handled!==false)return;return json(res,404,{error:'Not found'})}
 if(url.pathname==='/admin') {res.writeHead(302,{Location:'/?mode=admin'});return res.end()}
 if(url.pathname!=='/'&&url.pathname!=='/chat.js') {res.writeHead(404);return res.end('Not found')}
 const file=url.pathname==='/chat.js'?'chat.js':'index.html';
 res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' https://api.resend.com ws: wss:;"});
 fs.createReadStream(path.join(root,file)).pipe(res);
});
const wss=new WebSocket.Server({noServer:true,maxPayload:8192});
server.on('upgrade',(req,socket,head)=>{
 const url=new URL(req.url,'http://localhost');if(url.pathname!=='/ws'){socket.destroy();return}
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
});
function send(ws,obj){if(ws&&ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj))}
wss.on('connection',(ws,req)=>{
 ws.role='unknown';clients.add(ws);
 const token=cookie(req,'cs_admin_session');
 if(activeSession&&token&&activeSession.token===token&&activeSession.expires>Date.now()){
  if(adminSocket&&adminSocket!==ws&&adminSocket.readyState===WebSocket.OPEN)adminSocket.close(4001,'Session moved to a new connection');
  ws.role='admin';adminSocket=ws;send(ws,{type:'admin-ready'});
  for(const c of clients)if(c.role==='visitor')send(c,{type:'presence',online:true});
 }
 ws.on('message',raw=>{
  let m;try{m=JSON.parse(raw.toString())}catch{return}
  if(m.type==='visitor-hello'){ws.role='visitor';ws.clientId=String(m.clientId||'').slice(0,80);send(ws,{type:'presence',online:!!(adminSocket&&adminSocket.readyState===WebSocket.OPEN)});return}
  if(m.type==='start'&&ws.role==='visitor'){ws.conversationId=String(m.conversationId||'').slice(0,80);ws.name=String(m.name||'').slice(0,80);ws.category=String(m.category||'').slice(0,100);if(adminSocket&&adminSocket.readyState===WebSocket.OPEN)send(adminSocket,{type:'message',conversationId:ws.conversationId,sender:'client',text:'New conversation started',time:Date.now(),name:ws.name,category:ws.category});return}
  if(m.type==='message'&&ws.role==='visitor'){
   if(!adminSocket||adminSocket.readyState!==WebSocket.OPEN){send(ws,{type:'presence',online:false});return}
   send(adminSocket,{type:'message',conversationId:String(m.conversationId||'').slice(0,80),sender:'client',text:String(m.text||'').slice(0,4000),time:Date.now(),name:String(m.name||'').slice(0,80),category:String(m.category||'').slice(0,100)});return;
  }
  if(m.type==='message'&&ws.role==='admin'&&activeSession&&activeSession.expires>Date.now()){
   const id=String(m.conversationId||'').slice(0,80);
   for(const c of clients)if(c.role==='visitor'&&c.clientId===id)send(c,{type:'message',conversationId:id,sender:'investigator',text:String(m.text||'').slice(0,4000),time:Date.now()});
  }
 });
 ws.on('close',()=>{clients.delete(ws);if(ws===adminSocket){adminSocket=null;for(const c of clients)if(c.role==='visitor')send(c,{type:'presence',online:false})}});
});
setInterval(()=>{
 if(activeSession&&activeSession.expires<=Date.now()){
  activeSession=null;
  if(adminSocket&&adminSocket.readyState===WebSocket.OPEN){send(adminSocket,{type:'session-ended'});adminSocket.close(4001,'Investigator session expired')}
  adminSocket=null;
  for(const c of clients)if(c.role==='visitor')send(c,{type:'presence',online:false});
 }
},30000).unref();
server.listen(PORT,'0.0.0.0',()=>console.log('CircleSpy chat listening on '+PORT));
