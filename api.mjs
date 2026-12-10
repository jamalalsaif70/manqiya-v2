import {webcrypto as C,createHmac,createHash,timingSafeEqual,randomBytes} from 'node:crypto';
const ALG={name:'ECDSA',namedCurve:'P-256'},b64=b=>Buffer.from(b).toString('base64url');
const sha=s=>createHash('sha256').update(s).digest();
async function keys(db){
 let k=await db.get('keys',{type:'json'});
 if(!k){const p=await C.subtle.generateKey(ALG,true,['sign','verify']);
  await db.setJSON('keys',{priv:await C.subtle.exportKey('jwk',p.privateKey),pub:await C.subtle.exportKey('jwk',p.publicKey),secret:b64(randomBytes(32))},{onlyIfNew:true});
  k=await db.get('keys',{type:'json'})}
 return k;
}
const newCode=()=>'MQ-'+[...randomBytes(20)].map(x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('').match(/.{5}/g).join('-');
export async function handle(db,env,body,ip,now=Date.now()){
 const out=(status,data)=>({status,data});
 const slot='fail:'+b64(sha(ip))+':'+Math.floor(now/9e5);
 const fails=(await db.get(slot,{type:'json'}))?.n||0;
 if(fails>=10)return out(429,{error:'محاولات كثيرة. انتظر ربع ساعة.'});
 const deny=async(status,error)=>{await db.setJSON(slot,{n:fails+1});return out(status,{error})};
 const k=await keys(db),mac=s=>b64(createHmac('sha256',k.secret+(env.OWNER_CODE||'')).update(s).digest());
 const {action}=body;
 if(action==='login'){
  if(!env.OWNER_CODE)return out(500,{error:'لم يُضبط OWNER_CODE في Netlify.'});
  if(!timingSafeEqual(sha(String(body.password||'')),sha(env.OWNER_CODE)))return deny(401,'رمز المالك غير صحيح');
  const exp=String(now+36e5);return out(200,{session:exp+'.'+mac(exp)});
 }
 if(action==='activate'||action==='check'){
  const code=String(body.code||'').trim().toUpperCase(),device=String(body.device||'');
  if(!/^MQ(-[A-Z2-9]{5}){4}$/.test(code)||!/^[\w-]{16,64}$/.test(device))return deny(400,'الكود غير صحيح');
  const rec=await db.get('rec:'+code,{type:'json'});
  if(!rec)return deny(404,'الكود غير صحيح');
  if(rec.state!=='ok')return out(403,{error:rec.state==='revoked'?'الترخيص ملغي':'الترخيص موقوف'});
  const key='claim:'+code+':'+rec.epoch;
  if(action==='activate')await db.setJSON(key,{device,at:now},{onlyIfNew:true});
  const claim=await db.get(key,{type:'json'});
  if(!claim)return out(403,{error:'فُك ارتباط الجهاز. أدخل الكود من جديد.'});
  if(claim.device!==device)return out(409,{error:'هذا الكود سبق تفعيله على جهاز آخر'});
  const payload=b64(JSON.stringify({device,exp:now+14*864e5}));
  const priv=await C.subtle.importKey('jwk',k.priv,ALG,false,['sign']);
  const sig=await C.subtle.sign({name:'ECDSA',hash:'SHA-256'},priv,Buffer.from(payload));
  return out(200,{token:payload+'.'+b64(sig),pub:k.pub});
 }
 const [exp,m]=String(body.session||'').split('.');
 if(!(+exp>now)||!m||m.length!==mac(exp).length||!timingSafeEqual(Buffer.from(m),Buffer.from(mac(exp))))return out(401,{error:'انتهت الجلسة، ادخل من جديد'});
 if(action==='create'){
  const n=Math.min(100,Math.max(1,parseInt(body.count)||1)),codes=[];
  while(codes.length<n){const code=newCode();const r=await db.setJSON('rec:'+code,{code,created:now,state:'ok',epoch:0,note:String(body.note||'').slice(0,60)},{onlyIfNew:true});if(r.modified)codes.push(code)}
  return out(200,{codes});
 }
 if(action==='list'){
  const {blobs}=await db.list({prefix:'rec:'});
  const items=await Promise.all(blobs.map(async b=>{const r=await db.get(b.key,{type:'json'}),c=await db.get('claim:'+r.code+':'+r.epoch,{type:'json'});
   return{code:r.code,note:r.note,created:r.created,activated:c?.at||null,status:r.state==='revoked'?'ملغي':r.state==='suspended'?'موقوف':c?'نشط':'غير مستخدم'}}));
  return out(200,{items:items.sort((a,b)=>b.created-a.created)});
 }
 const rec=await db.get('rec:'+body.code,{type:'json'});
 if(!rec)return out(404,{error:'غير موجود'});
 if(rec.state==='revoked')return out(400,{error:'الملغي لا يعود. أنشئ كوداً جديداً.'});
 if(action==='suspend')rec.state='suspended';else if(action==='resume')rec.state='ok';else if(action==='revoke')rec.state='revoked';else if(action==='reset')rec.epoch++;else return out(400,{error:'أمر غير معروف'});
 await db.setJSON('rec:'+rec.code,rec);return out(200,{ok:true});
}
export default async(req,context)=>{
 if(req.method!=='POST')return new Response('',{status:405});
 const {getStore}=await import('@netlify/blobs');
 let body;try{body=await req.json()}catch{return new Response('',{status:400})}
 const r=await handle(getStore({name:'licenses',consistency:'strong'}),process.env,body||{},context.ip||'?');
 return Response.json(r.data,{status:r.status,headers:{'Cache-Control':'no-store'}});
};
export const config={path:'/api/license'};
