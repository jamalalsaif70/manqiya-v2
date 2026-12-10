const FILES=['./','index.html','lic.js','worker.js','reader.js','solver.js','templates.js','vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs'];
self.addEventListener('install',e=>e.waitUntil(caches.open('m2').then(c=>c.addAll(FILES))));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const x=r.clone();caches.open('m2').then(c=>c.put(e.request,x))}return r}).catch(()=>caches.match(e.request)))});
