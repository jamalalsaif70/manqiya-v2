importScripts('templates.js','reader.js','solver.js');
const T=['nose','head','lashes','ear','hump','lips','neck'];
onmessage=({data:m})=>{try{postMessage({id:m.id,r:m.type==='read'?readCard(m.img,TPL,m.th):m.type==='advise'?advise(...m.args):solve(...m.args)})}catch(e){postMessage({id:m.id,error:e.message})}};
