function solve(pool,k,ms,goal,X){
 const pen=d=>goal==='exact'?Math.abs(d-X):goal==='upto'?Math.max(0,d-X):d;
 const V=pool.map(c=>T.map(t=>+c[t])),free=[],fixed=[];
 pool.forEach((c,i)=>(c.mode==1?fixed:free).push(i));
 const need=k-fixed.length;if(need<0||free.length<need)return null;
 const rnd=rng(12345);let rounds=ms>10000?600:200;
 let combos=1;for(let i=0;i<need;i++)combos=combos*(free.length-i)/(i+1);
 let best=null;
 const score=s=>{const mx=Math.max(...s),mn=Math.min(...s);let dev=0,tot=0;for(const x of s){dev+=mx-x;tot+=x}const d=mx-mn,p=pen(d);return{d,p,tot,v:p*1000+(p?dev*200:0)-tot*10}};
 if(combos<=3e6){
  const pick=[],s=T.map((_,j)=>fixed.reduce((x,i)=>x+V[i][j],0));
  const walk=from=>{if(pick.length===need){const c=score(s);if(!best||c.p<best.p||(c.p===best.p&&c.tot>best.tot))best={p:c.p,d:c.d,tot:c.tot,ids:[...fixed,...pick],s:s.slice(),exact:true};return}
   for(let n=from;n<=free.length-(need-pick.length);n++){const i=free[n];pick.push(i);for(let j=0;j<7;j++)s[j]+=V[i][j];walk(n+1);pick.pop();for(let j=0;j<7;j++)s[j]-=V[i][j]}};
  walk(0);return best;
 }
 do{
  let inn,out;const a=free.slice().sort(()=>rnd()-.5);
  if(best&&rnd()<.6){
   inn=best.ids.slice(fixed.length);out=a.filter(i=>!inn.includes(i));
   for(let m=0;m<3&&need&&out.length;m++){const p=rnd()*need|0,q=rnd()*out.length|0;[inn[p],out[q]]=[out[q],inn[p]]}
  }else{inn=a.slice(0,need);out=a.slice(need)}
  const s=T.map((_,j)=>[...fixed,...inn].reduce((x,i)=>x+V[i][j],0));
  let cur=score(s),temp=3000;
  for(let it=0;it<30000;it++){
   if(!best||cur.p<best.p||(cur.p===best.p&&cur.tot>best.tot))best={p:cur.p,d:cur.d,tot:cur.tot,ids:[...fixed,...inn],s:s.slice()};
   if(!need||!out.length)break;
   if(it%3===0&&need>1&&out.length>1){
    const p=rnd()*need|0,p2=(p+1+(rnd()*(need-1)|0))%need,q=rnd()*out.length|0,q2=(q+1+(rnd()*(out.length-1)|0))%out.length;
    const a1=inn[p],a2=inn[p2],b1=out[q],b2=out[q2],mv=g=>{for(let j=0;j<7;j++)s[j]+=g*(V[b1][j]+V[b2][j]-V[a1][j]-V[a2][j])};
    mv(1);const n2=score(s);
    if(n2.v<cur.v||rnd()<Math.exp((cur.v-n2.v)/temp)){inn[p]=b1;inn[p2]=b2;out[q]=a1;out[q2]=a2;cur=n2}else mv(-1);
    continue;
   }
   const p=rnd()*need|0,q=rnd()*out.length|0,x=inn[p],y=out[q];
   for(let j=0;j<7;j++)s[j]+=V[y][j]-V[x][j];
   const nx=score(s);
   if(nx.v<cur.v||rnd()<Math.exp((cur.v-nx.v)/temp)){inn[p]=y;out[q]=x;cur=nx}
   else for(let j=0;j<7;j++)s[j]-=V[y][j]-V[x][j];
   temp=Math.max(8,temp*.9997);
  }
 }while(--rounds>0&&need&&free.length>need);
 return best;
}


function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// مستشار الشراء: أقل عدد مشتريات يحقق الفرق، ثم الأرخص
function advise(own,mkt,k,X){
 const all=[...own,...mkt],V=all.map(c=>T.map(t=>+c[t])),cost=all.map(c=>c.market?+c.price:0),rnd=rng(777);
 const found=[];let near=null,before=null;
 for(let b=0;b<=Math.min(k,mkt.length)&&found.length<3;b++){
  if(k-b>own.length)continue;let best=null;
  for(let r=0;r<(b?250:400);r++){
   const mix=(from,n)=>{const a=Array.from({length:n},(_,i)=>from+i);for(let i=n-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
   const o=mix(0,own.length),m=mix(own.length,mkt.length),G=[[o.slice(0,k-b),o.slice(k-b)],[m.slice(0,b),m.slice(b)]].filter(g=>g[0].length&&g[1].length);
   const ids=()=>[...(G.find(g=>g[0][0]<own.length||g[1][0]<own.length)?.[0]??o.slice(0,k-b)),...(G.find(g=>g[0][0]>=own.length)?.[0]??m.slice(0,b))];
   const eval_=()=>{const i=ids(),s=T.map((_,j)=>i.reduce((x,q)=>x+V[q][j],0)),mx=Math.max(...s),d=mx-Math.min(...s);let dev=0,tot=0,c=0;for(const x of s){dev+=mx-x;tot+=x}for(const q of i)c+=cost[q];const p=Math.max(0,d-X);return{p,d,tot,cost:c,ids:i,v:p*1000+(p?dev*200:0)+c/2000-tot}};
   let cur=eval_(),temp=2000;
   for(let it=0;it<2500&&G.length;it++){
    if(!best||cur.p<best.p||(cur.p===best.p&&(cur.cost<best.cost||(cur.cost===best.cost&&cur.tot>best.tot))))best={...cur,b};
    const g=G[rnd()*G.length|0],i=rnd()*g[0].length|0,j=rnd()*g[1].length|0;
    [g[0][i],g[1][j]]=[g[1][j],g[0][i]];const nx=eval_();
    if(nx.v<cur.v||rnd()<Math.exp((cur.v-nx.v)/temp))cur=nx;else[g[0][i],g[1][j]]=[g[1][j],g[0][i]];
    temp=Math.max(5,temp*.997);
   }
   if(!G.length){best={...cur,b};break}
  }
  if(!best)continue;if(b===0)before=best;
  if(!best.p)found.push(best);else if(!near||best.p<near.p||(best.p===near.p&&best.cost<near.cost))near=best;
 }
 return{found,near,before};
}
