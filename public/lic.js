const $=id=>document.getElementById(id),get=k=>localStorage.getItem(k);
const un=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
let device=get('lic-device');if(!device){device=crypto.randomUUID();localStorage.setItem('lic-device',device)}
const open_=()=>{$('gate').hidden=true;document.querySelector('main').hidden=false};
async function call(action,code){const r=await fetch('/api/license',{method:'POST',body:JSON.stringify({action,code,device})});return{ok:r.ok,status:r.status,...await r.json()}}
const keep=(code,r)=>{localStorage.setItem('lic-code',code);localStorage.setItem('lic-token',r.token);localStorage.setItem('lic-pub',JSON.stringify(r.pub))};
async function offlineOk(){try{const [p,s]=get('lic-token').split('.');
 const key=await crypto.subtle.importKey('jwk',JSON.parse(get('lic-pub')),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 const ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,un(s),new TextEncoder().encode(p));
 const d=JSON.parse(new TextDecoder().decode(un(p)));return ok&&d.device===device&&d.exp>Date.now()}catch{return false}}
$('gate').onsubmit=async e=>{e.preventDefault();$('gmsg').textContent='أتحقق…';const code=$('code').value.trim().toUpperCase();
 try{const r=await call('activate',code);if(!r.ok){$('gmsg').textContent=r.error;return}keep(code,r);open_()}catch{$('gmsg').textContent='تعذر الاتصال بخادم التراخيص'}};
(async()=>{const code=get('lic-code');if(!code)return;
 try{const r=await call('check',code);if(r.ok){keep(code,r);open_()}else if(r.status<500&&r.status!==429){localStorage.removeItem('lic-token');$('gmsg').textContent=r.error}else if(await offlineOk())open_()}
 catch{if(await offlineOk())open_();else $('gmsg').textContent='اتصل بالإنترنت لتجديد صلاحية الاستخدام'}})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
