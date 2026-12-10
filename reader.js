// قارئ أرقام محلي لبطاقات اللعبة
const REF=[[265,731],[340,705],[473,692],[604,739],[630,821],[253,858],[295,981]];
function glyphRuns(img,th=150){
 const {data:d,width:W,height:H}=img,m=new Uint8Array(W*H),runs=[],G=[];
 for(let i=0;i<W*H;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2];m[i]=r>th&&g>th-30&&(b>th-20||r-b>80)?1:0}
 const seen=new Uint8Array(W*H);
 for(let i=0;i<W*H;i++){if(!m[i]||seen[i])continue;
  const st=[i],px=[];seen[i]=1;let x0=W,x1=0,y0=H,y1=0;
  while(st.length){const p=st.pop(),x=p%W,y=p/W|0;px.push(p);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
   for(const q of [x>0?p-1:-1,x<W-1?p+1:-1,p-W,p+W])if(q>=0&&q<W*H&&m[q]&&!seen[q]){seen[q]=1;st.push(q)}}
  const w=x1-x0+1,h=y1-y0+1;
  if(h<W*.01||h>W*.045||w>h||px.length<h)continue;
  const v=new Array(97).fill(0),n=new Array(96).fill(0);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=((y-y0)*12/h|0)*8+((x-x0)*8/w|0);n[k]++;v[k]+=m[y*W+x]}
  for(let k=0;k<96;k++)v[k]=n[k]?v[k]/n[k]:0;v[96]=w/h*4;
  G.push({x0,x1,y0,h,v});
 }
 G.sort((a,b)=>a.x0-b.x0);
 for(const g of G){const r=runs.find(r=>{const l=r[r.length-1];return Math.abs(l.y0-g.y0)<g.h*.25&&Math.abs(l.h-g.h)<g.h*.2&&g.x0-l.x1<g.h*.5&&g.x0>l.x1-2});r?r.push(g):runs.push([g])}
 return runs.map(r=>({g:r,h:r[0].h,x:(r[0].x0+r[r.length-1].x1)/2,y:r[0].y0+r[0].h/2}));
}
function readCard(img,TPL,th){
 const digit=(v,set=TPL)=>{let best=0,bd=1e9;for(const [k,t] of set){let s=0;for(let i=0;i<97;i++)s+=(v[i]-t[i])**2;if(s<bd){bd=s;best=k}}return [best,bd]};
 const runs=glyphRuns(img,th).filter(r=>r.g.length===3||r.g.length===4).map(r=>{const a=r.g.map(g=>digit(g.v,r.g.length===4&&typeof PRICE!=='undefined'?TPL.concat(PRICE):TPL));return{...r,n:+a.map(x=>x[0]).join(''),err:Math.max(...a.map(x=>x[1]))}}).filter(r=>r.err<(r.g.length===4?40:45));
 const three=runs.filter(r=>r.g.length===3);let best=null;
 for(const a of three)for(const b of three){ // a=الرقبة b=السنام
  const s=(b.x-a.x)/(REF[4][0]-REF[6][0]);if(s<=0)continue;
  const found=[];let off=0;
  for(const [rx,ry] of REF){const x=a.x+(rx-REF[6][0])*s,y=a.y+(ry-REF[6][1])*s;let c=null,cd=25*s;
   for(const r of three){const d=Math.hypot(r.x-x,r.y-y);if(d<cd){cd=d;c=r}}
   if(!c)break;found.push(c);off+=cd/s}
  if(found.length===7&&(!best||off<best.off))best={found,off,s};
 }
 if(!best)return null;
 const v=best.found.map(r=>r.n),top=best.found[1].y;
 const t=runs.filter(r=>r.g.length===4&&r.y<top&&top-r.y<200*best.s&&r.n>=1000&&r.n<=9999).sort((a,b)=>b.y-a.y)[0];
 const low=best.found.some(r=>r.err>=13),ok=t&&t.err<24&&v.reduce((a,b)=>a+b)===t.n;
 return{weak:low&&!ok,verified:!!ok,values:v,total:t?t.n:0,pos:best.found,s:best.s,...extra(img,best,digit)};
}
// كلمات الصفوف: نقص صفوف الحبر البيضاء قرب العمود الأيسر ونطابقها مع أشكال محفوظة
function wordVec(img,x0,y0,x1,y1){
 const {data:d,width:W}=img;let a=x1,b=x0,c=y1,e=y0;
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*W+x)*4;if(d[i]>170&&d[i+1]>170&&d[i+2]>150){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);e=Math.max(e,y)}}
 if(b<a||e<c)return null;const w=b-a+1,h=e-c+1,v=new Array(192).fill(0),n=new Array(192).fill(0);
 for(let y=c;y<=e;y++)for(let x=a;x<=b;x++){const i=(y*W+x)*4,k=((y-c)*8/h|0)*24+((x-a)*24/w|0);n[k]++;if(d[i]>170&&d[i+1]>170&&d[i+2]>150)v[k]++}
 return v.map((q,k)=>n[k]?+(q/n[k]).toFixed(2):0);
}
function bands(img,a,s){
 const {data:d,width:W,height:H}=img,x0=Math.round(a.x-70*s),x1=Math.round(a.x+45*s),out=[];
 let y=Math.max(0,Math.round(a.y-800*s)),end=Math.round(a.y-520*s),st=-1,gap=0;
 for(;y<=end;y++){let k=0;for(let x=x0;x<x1;x++){const i=(y*W+x)*4;if(d[i]>170&&d[i+1]>170&&d[i+2]>150)k++}
  if(k>=2){if(st<0)st=y;gap=0}else if(st>=0&&++gap>2){if(y-gap-st>=6*s&&y-gap-st<=34*s)out.push([st,y-gap]);st=-1}}
 return out.map(([p,q])=>({y:(p+q)/2,v:wordVec(img,x0,p,x1,q+1)})).filter(b=>b.v);
}
function nearest(v,list,max){const by={};for(const [k,t] of list){let e=0;for(let i=0;i<192;i++)e+=Math.abs(v[i]-t[i]);e/=192;if(!(k in by)||e<by[k])by[k]=e}
 const s=Object.entries(by).sort((p,q)=>p[1]-q[1]);if(!s.length||s[0][1]>max)return null;
 return s.length>1&&s[1][1]-s[0][1]<.025?null:s[0][0]}  // التباس بين كلمتين: لا أخمّن
function words(img,a,s){
 const W=typeof WORDS!=='undefined'?WORDS:[];let breed=null,sex=null;
 for(const b of bands(img,a,s)){const k=nearest(b.v,W,.14);if(!k)continue;if((k==='أنثى'||k==='ذكر')&&!sex)sex=k;else if(k!=='أنثى'&&k!=='ذكر'&&!breed)breed=k}
 return{breed,sex,bands:bands(img,a,s)};
}
// السوق: زر أخضر أسفل البطاقة وفيه السعر
function extra(img,best,digit){
 const {data:d,width:W,height:H}=img,s=best.s,a=best.found[6];
 const box=(x0,y0,x1,y1)=>[a.x+x0*s,a.y+y0*s,(x1-x0)*s,(y1-y0)*s].map(Math.round);
 const [bx,by,bw,bh]=box(-75,115,375,185);let green=0,n=0;
 for(let y=by;y<Math.min(H,by+bh);y++)for(let x=Math.max(0,bx);x<Math.min(W,bx+bw);x++){const i=(y*W+x)*4;n++;if(d[i+1]>60&&d[i+1]>d[i]*1.4&&d[i+1]>d[i+2]*1.1)green++}
 const market=n>0&&green/n>.5,unsure=n>0&&green/n>.15&&!market;let price=0;
 if(market){
  const only=new Uint8ClampedArray(d.length);
  for(let y=by;y<Math.min(H,by+bh);y++)for(let x=bx;x<bx+bw;x++){const i=(y*W+x)*4;if(d[i]>165&&d[i+1]>165&&d[i+2]>150){only[i]=only[i+1]=only[i+2]=255}}
  const g=glyphRuns({data:only,width:W,height:H}).flatMap(r=>r.g).sort((p,q)=>p.x0-q.x0),h=Math.max(0,...g.map(q=>q.h));
  const t=g.filter(q=>q.h>h*.8).map(q=>{let b=0,m=1e9;for(const [k,t] of PRICE){let e=0;for(let i=0;i<97;i++)e+=(q.v[i]-t[i])**2;if(e<m){m=e;b=k}}return b}).join('');
  if(t.length>=4&&t.length<=9)price=+t;
 }
 // بطاقة الفحل فيها صف أخضر إضافي (الحد اليومي) يرفع الاسم
 const [gx,gy,gw,gh]=box(250,-578,375,-542);let gr=0;
 for(let y=Math.max(0,gy);y<gy+gh;y++)for(let x=gx;x<Math.min(W,gx+gw);x++){const i=(y*W+x)*4;if(d[i+1]>90&&d[i+1]>d[i]*1.3&&d[i+1]>d[i+2]*1.15)gr++}
 const male=!market&&gr>gw*gh*.03,up=male?-43:0;
 const wd=words(img,a,s);return{male:wd.sex?wd.sex==='ذكر':male,breed:wd.breed,sexRead:wd.sex,bands:wd.bands.map(b=>b.v),market,unsure,price,title:market?box(0,-762,395,-704):box(0,-797+up,395,-739+up),owner:market?box(-89,-673,395,-633):null};
}
function mkVec(v){return v}
if(typeof module!=='undefined')module.exports={glyphRuns,readCard};
