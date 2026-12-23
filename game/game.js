/* Lionhearts Kingdoms – map, interface and turn flow. Rules live in engine.js, words in texts.js. */
(function(){
'use strict';
const D=window.LHK_MAP,E=window.LHKEngine,KG=window.LHK_KINGS,TX=window.LHK_TEXT,W=1536,H=1024;
E.setMap({T:D.T,K:D.K});
const $=i=>document.getElementById(i),svg=$('map'),stage=$('stage'),side=$('side'),dlg=$('dlg'),NS='http://www.w3.org/2000/svg';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.append(e);return e};
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const COL=['#f0b429','#e23b30','#2f8df5','#9a55f0'],DCOL=['#6d4a08','#6b1511','#123f7d','#431f78'],Fx=window.LHKFx,Sfx=window.LHKSfx,Cine=window.LHKCine;
/* where the face sits in each king picture (share of width and height) */
const FACE={nyxar:[.56,.29],aurelius:[.31,.2],sylvarion:[.47,.32],ignarok:[.47,.16],maremor:[.42,.2],glacior:[.34,.17],auron:[.46,.18],adamantis:[.42,.17],zeravex:[.29,.2],amorin:[.47,.2]};
const KIND={none:'eco',crofam:'eco',croots:'eco',crobinhood:'atk',bark:'atk',caw:'atk',loaded:'atk',crobone:'atk',kult:'atk',ultdeg:'atk',ulti:'atk',obsidian:'def',ultcat:'def',ulton:'def',mery:'def',wolfswap:'mov'};
const ICON={eco:'M12 3v18M3 12h18',atk:'M5 3l11 12M4 9V3h6M13 18l5-5M17 17l4 4',def:'M12 3l8 3v6c0 5-3.5 8-8 9.500C7.500 20 4 17 4 12V6z',mov:'M3 12h17M14 5l7 7-7 7'};
const icon=k=>`<svg class="ic ${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
let lang=store.get('lhk-lang',(navigator.language||'').startsWith('de')?'de':'en');
const L=()=>TX[lang],nm=k=>KG[k][1],img=k=>'img/'+KG[k][0]+'.jpg',th=k=>'img/'+KG[k][0]+'_t.jpg',kname=k=>D.K[k].name.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());

/* ---------- map drawing ---------- */
const gImg=el('image',{href:'img/map.webp',width:W,height:H,preserveAspectRatio:'none'},svg);
const defs=el('defs',{},svg);[['l',1,0,0,0],['r',0,0,1,0],['t',0,1,0,0],['b',0,0,0,1]].forEach(([id,x1,y1,x2,y2])=>{const g=el('linearGradient',{id:'edge-'+id,x1,y1,x2,y2},defs);el('stop',{offset:0,'stop-color':'#0a1730','stop-opacity':0},g);el('stop',{offset:1,'stop-color':'#0a1730'},g)});
[['l',-2,-2,50,H+4],['r',W-48,-2,50,H+4],['t',-2,-2,W+4,30],['b',-2,H-48,W+4,50]].forEach(([id,x,y,width,height])=>el('rect',{x,y,width,height,fill:`url(#edge-${id})`},svg));
const gT=el('g',{},svg),gI=el('g',{},svg),gW=el('g',{},svg),gK=el('g',{},svg),gH=el('g',{},svg),gR=el('g',{},svg),gUp=el('g',{},svg),gA=el('g',{},svg),gL=el('g',{},svg),gM=el('g',{},svg),gP=el('g',{},svg);
D.T.forEach((t,i)=>el('path',{d:t.d},el('clipPath',{id:'c'+i},defs)));for(const k in D.K)el('path',{d:D.K[k].d},el('clipPath',{id:'k-'+k},defs));el('path',{d:'M0-29 25-14.500V14.500L0 29-25 14.500V-14.500Z'},el('clipPath',{id:'hex'},defs));
const tp=D.T.map((t,i)=>{const p=el('path',{d:t.d,class:'t',tabindex:0,role:'button','data-i':i},gT);el('path',{d:t.d,class:'tl'},gT);return p}),ib=D.T.map((t,i)=>el('path',{d:t.d,class:'ib','clip-path':`url(#c${i})`},gI));
for(const c of['a','b'])for(const k in D.K)el('path',{d:D.K[k].d,class:'kb '+c},gK);
const ROUTES=['M1237 236Q1243 280 1275 300','M1417 371C1445 430 1425 470 1341 496','M1072 835C1040 868 950 878 909 847'];
ROUTES.forEach(d=>{el('path',{d,class:'route u'},gR);el('path',{d,class:'route'},gR)});
const mk=[],lb=[];
D.T.forEach((t,i)=>{
  const[a,b]=(j=>[t.n.slice(0,j),t.n.slice(j+1)])(t.n.lastIndexOf(' ')),l=el('text',{class:'lb',x:t.x,y:t.y},gL);
  [a,b].forEach((s,j)=>{const x=el('tspan',{x:t.x,dy:j?14:0},l);x.textContent=s});lb.push(l);
  const g=el('g',{class:'mk'},gM),inn=el('g',{class:'in'},g),HEX='M0-16.500 14.500-8.300V8.300L0 16.500-14.500 8.300V-8.300Z',SG=t.seat?'#ffd66b':'#fff3d0';
  /* playing piece: discs stack up with the size of the army */
  el('ellipse',{cx:2,cy:15,rx:17,ry:6,class:'sh'},inn);const tk=el('g',{class:'tk'},inn);
  const piece=(q,cl)=>t.seat?el('path',{d:HEX,class:cl,stroke:SG},q):el('circle',{r:13.200,class:cl,stroke:SG},q);
  const base=[0,1,2,3].map(j=>{const e=piece(tk,'pc');e.setAttribute('transform',`translate(0 ${4-j*3.600})`);return e});
  const top=el('g',{},tk),s=piece(top,'pt');el(t.seat?'path':'circle',t.seat?{d:'M0-16.500 14.500-8.300V0H-14.500V-8.300Z',class:'gl'}:{r:9.800,class:'gl2'},top);
  if(t.seat)el('path',{d:'M-9-14.500-10.500-26-4.500-20.500 0-29 4.500-20.500 10.500-26 9-14.500Z',class:'cr'},top);
  const x=el('text',{y:5.400},top);
  if(t.seat){const n=KG[t.k][0],f=FACE[n],kp=el('g',{class:'kp'},inn);el('path',{d:'M2-28 28-12V18L2 34-24 18V-12Z',class:'ks'},kp);const c=el('g',{'clip-path':'url(#hex)'},kp);el('image',{href:'img/'+n+'_t.jpg',width:140,height:140,x:-f[0]*140,y:-f[1]*140},c);el('path',{d:'M0-29 25-14.500V14.500L0 29-25 14.500V-14.500Z',class:'kr'},kp);el('path',{d:'M-12-24-14-40-6-32.500 0-44 6-32.500 14-40 12-24Q0-30-12-24Z',class:'cr'},kp)}
  mk.push({g,inn,x,s,base,top});
});
const pl={};for(const k in D.K){const K=D.K[k],g=pl[k]=el('g',{class:'pl',transform:`translate(${K.px} ${K.py})`},gP),two=k==='golden',w=two?172:Math.max(120,K.name.length*13.2+58),h=two?62:34;
  el('rect',{x:-w/2,y:-h/2,width:w,height:h,rx:6},g);el('rect',{x:w/2-32,y:-h/2,width:32,height:h,rx:6,style:`fill:${K.color};fill-opacity:.8`},g);
  (two?K.name.split(' '):[K.name]).forEach((s,j)=>{el('text',{x:-16,y:two?-4+j*22:6},g).textContent=s});el('text',{class:'bn',x:w/2-16,y:6.5},g).textContent=K.bonus}

/* ---------- pan and zoom ---------- */
let V={x:0,y:0,w:W},unit=1,cam=0,back=null;const rise={};
const ratio=()=>Math.max(.2,stage.clientHeight/Math.max(1,stage.clientWidth));
const bar=()=>stage.classList.contains('war')?52/Math.max(1,stage.clientWidth):0; // room for the standings, as share of the width
function fitW(){return Math.max(W,H/Math.max(.1,ratio()-bar()))}
function apply(){
  const r=ratio(),mx=fitW();V.w=Math.min(mx,Math.max(260,V.w));const h=V.w*r;
  V.x=V.w>=W?(W-V.w)/2:Math.min(W-V.w,Math.max(0,V.x));const tp=bar()*V.w;V.y=h>=H+tp?(H-h-tp)/2:Math.min(H-h,Math.max(-tp,V.y));
  svg.setAttribute('viewBox',`${V.x} ${V.y} ${V.w} ${h}`);unit=V.w/Math.max(1,stage.clientWidth);
  const k=Math.min(2.05,Math.max(1,unit*.98)),far=unit>1.7,ls=Math.min(1.22,Math.max(1,unit*.82));svg.classList.toggle('far',far);
  D.T.forEach((t,i)=>{const y=t.y-(rise[i]||0);mk[i].g.setAttribute('transform',`translate(${t.x} ${y}) scale(${k})`);lb[i].setAttribute('transform',`translate(${t.x} ${y+17*k+9.5*ls}) scale(${ls}) translate(${-t.x} ${-t.y})`)});
}
function home(){const r=ratio();V.w=r>.8?Math.min(W,H/Math.max(.1,r-bar())):fitW();const h=V.w*r;V.x=(W-V.w)/2;V.y=(H-h)/2;apply()}
function zoomAt(cx,cy,f){cam++;back=null;const b=stage.getBoundingClientRect(),px=(cx-b.left)/b.width,py=(cy-b.top)/b.height,h=V.w*ratio(),X=V.x+px*V.w,Y=V.y+py*h;V.w=Math.min(fitW(),Math.max(260,V.w*f));V.x=X-px*V.w;V.y=Y-py*V.w*ratio();apply()}
const mid=f=>{const b=stage.getBoundingClientRect();zoomAt(b.left+b.width/2,b.top+b.height/2,f)};
/* glide to a view {x,y,w}; any touch of the map stops it */
function fly(to,ms){const id=++cam,a={...V},t0=performance.now();if(Fx.calm||document.hidden){Object.assign(V,to);apply();return}
  (function f(now){if(id!==cam)return;const u=Math.min(1,Math.max(0,(now-t0)/ms)),e=u*u*(3-2*u);for(const k of['x','y','w'])V[k]=a[k]+(to[k]-a[k])*e;apply();if(u<1)requestAnimationFrame(f)})(t0)}
function duelView(a,b){const r=ratio(),A=D.T[a],B=D.T[b],w=Math.min(fitW(),Math.max(400,Math.abs(A.x-B.x)*2.4,Math.abs(A.y-B.y)*2.6/r));return{w,x:(A.x+B.x)/2-w/2,y:(A.y+B.y)/2-w*r/2}}
function zoomDuel(a,b){if(!back)back={...V};fly(duelView(a,b),420)}
function zoomBack(){if(back){fly(back,420);back=null}}
function show(list){ // keep an AI battle in view on small screens
  const r=ratio(),h=V.w*r;if(V.w>=W&&h>=H)return;const x=list.reduce((a,i)=>a+D.T[i].x,0)/list.length,y=list.reduce((a,i)=>a+D.T[i].y,0)/list.length;
  const m=.16;if(list.some(i=>D.T[i].x<V.x+V.w*m||D.T[i].x>V.x+V.w*(1-m)||D.T[i].y<V.y+h*m||D.T[i].y>V.y+h*(1-m)))fly({w:V.w,x:Math.min(Math.max(0,W-V.w),Math.max(0,x-V.w/2)),y:h>=H?(H-h)/2:Math.min(H-h,Math.max(0,y-h/2))},260);
}
$('zIn').onclick=()=>mid(.7);$('zOut').onclick=()=>mid(1/.7);$('zFit').onclick=()=>{cam++;back=null;V={x:0,y:0,w:9999};apply()};
stage.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.004))},{passive:false});
const ptr=new Map();let moved=0,pinch=0,downI=-1;
svg.addEventListener('pointerdown',e=>{cam++;ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1){moved=0;downI=at(e)}else moved=99;pinch=0});
addEventListener('pointermove',e=>{
  if(!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId);
  if(ptr.size===1){const dx=e.clientX-o[0],dy=e.clientY-o[1];moved+=Math.abs(dx)+Math.abs(dy);if(moved>8){back=null;V.x-=dx*unit;V.y-=dy*unit;apply();svg.classList.add('drag');$('tip').hidden=true}}
  ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,pinch/d);pinch=d}
});
const up=e=>{if(!ptr.delete(e.pointerId))return;pinch=0;if(!ptr.size){svg.classList.remove('drag');if(e.type==='pointerup'&&moved<=8&&downI>=0)tap(downI);else if(e.type==='pointerup'&&moved<=8)tap(-1)}};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
const at=e=>e.target.dataset&&e.target.dataset.i!==undefined?+e.target.dataset.i:-1;
svg.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const i=at(e);if(i>=0){e.preventDefault();tap(i)}}});
let hov=-1;
svg.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||ptr.size)return;const i=at(e);if(i!==hov){hov=i;paintHover()}if(i>=0){const b=stage.getBoundingClientRect(),t=$('tip');t.hidden=false;const x=e.clientX-b.left,y=e.clientY-b.top;t.style.left=(x>b.width-210?x-t.offsetWidth-14:x+16)+'px';t.style.top=Math.max(4,y-56)+'px'}});
svg.addEventListener('pointerleave',()=>{hov=-1;paintHover()});
function paintHover(){
  document.querySelectorAll('.hl.hov').forEach(x=>x.remove());const tip=$('tip');if(hov<0){tip.hidden=true;return}
  const t=D.T[hov];
  if(view==='map'){el('path',{d:D.K[t.k].d,class:'hl hov'},gH);tip.innerHTML=`<b>${esc(kname(t.k))}</b>${esc(t.n)}`}
  else{el('path',{d:t.d,class:'hl hov'},gH);const s=G&&G.st;tip.innerHTML=`<b>${esc(t.n)}</b>${s?esc(pname(s.owner[hov]))+', '+s.n[hov]+' '+L().armies:esc(kname(t.k))}`}
}
new ResizeObserver(()=>{if(!sized&&stage.clientWidth){sized=true;home()}else apply()}).observe(stage);let sized=false;

/* ---------- state ---------- */
let cineOn=store.get('lhk-cine',true),view='map',sel=null,G=null,run=0,fast=false,busy=false;
const LIVE=!!window.CrofamWallet; // on the website; elsewhere rarity and tattoo can be tried out
const cfg=Object.assign({riv:['dark','golden'],lvl:'normal'},store.get('lhk-setup',{}),{rar:'common',tat:'none'});
let lions=null,lionId=null,wmsg='',addr='';
const lion=()=>{const l=lions&&lions.find(x=>x.id===lionId);return l?{id:l.id,image:l.image,rar:l.rar,tat:l.tat,staked:l.staked,incomplete:l.incomplete}:{id:0,image:'',rar:cfg.rar,tat:cfg.tat}};
const pname=p=>p===0?L().you:nm(G.riv[p-1]),pimg=p=>p===0?(G.lion.image||'img/lion.jpg'):th(G.riv[p-1]);

const head=k=>{const n=KG[k][0],f=FACE[n],z=2.7,q=v=>Math.max(0,Math.min(100,(v*z-.5)/(z-1)*100));return`background:url(img/${n}_t.jpg) ${q(f[0])}% ${q(f[1])}%/${z*100}%`};
const phead=p=>p===0?`background:url(${esc((G.lion.image||'img/lion.jpg').replace(/["'()\\\s]/g,encodeURIComponent))}) 50% 30%/cover`:head(G.riv[p-1]);

/* ---------- lands that rise from the map ---------- */
const lifts=new Map();let lraf=0;
function wanted(){ // id -> [path, clip, height, colour, opacity, rim class, lands]
  const o={};
  if(view==='map'){if(sel!==null)o['k'+sel]=[D.K[sel].d,'k-'+sel,24,D.K[sel].color,.08,'rk',D.K[sel].terr]}
  else if(!G)cfg.riv.forEach((k,i)=>o['k'+k]=[D.K[k].d,'k-'+k,15,COL[i+1],.16,'rk',D.K[k].terr]);
  else{const T=(i,h,c)=>o['t'+i]=[D.T[i].d,'c'+i,h,COL[G.st.owner[i]],.34,c,[i]];if(G.sel>=0)T(G.sel,17,'rs');if(G.to>=0)T(G.to,9,G.st.owner[G.to]?'rt':'rs')}
  return o}
function raise(){
  const w=wanted();
  for(const id in w)if(!lifts.has(id)){const[d,clip]=w[id],g=el('g',{},gUp),sh=el('path',{d,class:'ls'},g),wall=[0,1,2,3,4,5].map(()=>el('path',{d,class:'lw'},g)),top=el('g',{},g);
    el('image',{href:'img/map.webp',width:W,height:H,preserveAspectRatio:'none'},el('g',{'clip-path':`url(#${clip})`},top));const tint=el('path',{d},top),rim=el('path',{d},top);lifts.set(id,{g,sh,wall,top,tint,rim,h:0,v:0})}
  for(const[id,l]of lifts){const q=w[id];l.to=q?q[2]:0;l.gone=!q;if(q){l.tint.style.fill=q[3];l.tint.style.fillOpacity=q[4];l.rim.setAttribute('class','rim '+q[5]);l.ts=q[6];l.g.style.setProperty('--c',q[3]);l.kd=id[0]==='k'?id.slice(1):''}}
  if(!lraf&&lifts.size){let t=performance.now();const f=now=>{const dt=Math.min(.033,Math.max(.001,(now-t)/1000));t=now;let live=false;
    for(const[id,l]of lifts){
      if(Fx.calm){l.h=l.to;l.v=0}else{l.v+=((l.to-l.h)*210-l.v*(l.gone?26:17))*dt;l.h+=l.v*dt}
      const rest=Math.abs(l.v)<.4&&Math.abs(l.to-l.h)<.15;if(rest)l.h=l.to;else live=true;const h=Math.max(0,l.h);
      l.ts.forEach(i=>rise[i]=h);if(l.kd)pl[l.kd].setAttribute('transform',`translate(${D.K[l.kd].px} ${D.K[l.kd].py-h})`);
      l.sh.setAttribute('transform',`translate(${h*.5} ${h*.75})`);l.wall.forEach((p,j)=>p.setAttribute('transform',`translate(0 ${-h*j/6})`));l.top.setAttribute('transform',`translate(0 ${-h})`);
      if(l.gone&&(rest||h<=.2)){l.ts.forEach(i=>delete rise[i]);l.g.remove();lifts.delete(id)}}
    apply();lraf=live?requestAnimationFrame(f):0};lraf=requestAnimationFrame(f)}
}

/* ---------- painting ---------- */
function paint(){
  svg.classList.toggle('play',view==='play');document.body.classList.toggle('setup',view==='play'&&!G);svg.classList.toggle('fight',view==='play'&&!!G);
  const near=G&&view==='play'&&G.sel>=0&&!busy?new Set([G.sel,...(G.to>=0?[G.to]:G.targets||[])]):null;
  D.T.forEach((t,i)=>{
    let c=D.K[t.k].color,o=0,n='',edge='none',m=mk[i];
    if(view==='map'){if(sel!==null&&sel!==t.k){c='#070d20';o=.6}}
    else if(G){const p=G.st.owner[i],dim=near&&!near.has(i);c=dim?DCOL[p]:COL[p];o=dim?.66:.32;edge=dim?'none':COL[p];n=G.st.n[i];
      m.s.style.fill=dim?DCOL[p]:COL[p];m.base.forEach((e,j)=>{e.style.fill=DCOL[p];e.style.display=j<(n>=12?4:n>=7?3:n>=4?2:1)?'':'none'});m.top.setAttribute('transform',`translate(0 ${-((n>=12?4:n>=7?3:n>=4?2:1)-1)*3.6})`);m.g.classList.toggle('dim',!!dim)}
    else if(!cfg.riv.includes(t.k)){c='#070d20';o=.5}
    tp[i].style.fill=c;tp[i].style.fillOpacity=o;ib[i].style.stroke=edge;m.x.textContent=n;
    m.g.style.display=(view==='map'||!G)&&(!t.seat||(view==='play'&&!cfg.riv.includes(t.k)))?'none':'';
    tp[i].setAttribute('aria-label',t.n+(view==='play'&&G?`, ${pname(G.st.owner[i])}, ${n}`:`, ${kname(t.k)}`));
  });
  gH.querySelectorAll('.dst').forEach(x=>x.remove());
  if(near&&G.to<0)(G.targets||[]).forEach(i=>el('path',{d:D.T[i].d,class:'hl dst'},gH));
  if(view==='play'&&G&&G.st.phase==='attack'&&G.sel>=0&&G.to>=0&&G.mode!=='movein')arrow(G.sel,G.to,0);else if(!busy)arrow();
  raise();hud();
  paintHover();
}
function hud(){const h=$('hud'),on=view==='play'&&!!G;h.hidden=!on;stage.classList.toggle('war',on);if(!on)return;
  h.innerHTML=G.st.players.map((p,i)=>{const s=E.shards(G.st,i);return`<div class="${G.st.cur===i?'cur':''}${p.alive?'':' out'}" style="--c:${COL[i]};--p:${Math.min(1,s/G.st.need)}"><i style="${phead(i)}"></i><b><svg viewBox="-10 -9 20 19" aria-hidden="true"><path d="M0 8.500C-9 2-9-3.500-6-6-3.500-8-.8-6.800 0-4 .8-6.800 3.500-8 6-6 9-3.500 9 2 0 8.500Z"/></svg>${s}/${G.st.need}</b><u></u></div>`}).join('')}
function words(){
  document.documentElement.lang=lang;document.querySelectorAll('[data-t]').forEach(e=>e.textContent=L()[e.dataset.t]);
  $('btnLang').textContent=lang==='en'?'DE':'EN';$('zSnd').setAttribute('aria-pressed',Sfx.on);$('zSnd').title=Sfx.on?L().sndOn:L().sndOff;$('zSnd').setAttribute('aria-label',$('zSnd').title);$('zFx').setAttribute('aria-pressed',cineOn);$('zFx').title=cineOn?L().fxOn:L().fxOff;$('zFx').setAttribute('aria-label',$('zFx').title);$('btnWallet').textContent=addr?addr.slice(0,5)+'…'+addr.slice(-4):L().wallet;
  for(const[i,k]of[['zIn','zoomIn'],['zOut','zoomOut'],['zFit','zoomFit']]){$(i).setAttribute('aria-label',L()[k]);$(i).title=L()[k]}
  $('tabMap').setAttribute('aria-current',view==='map');$('tabPlay').setAttribute('aria-current',view==='play');
}
function draw(){words();paint();if(view==='map')sideMap();else if(!G)sideSetup();else sideGame()}
function go(v){if(v!==view){zoomBack();Cine.close()}view=v;hov=-1;if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);side.scrollTop=0;draw()}
$('tabMap').onclick=()=>go('map');$('tabPlay').onclick=()=>go('play');
addEventListener('hashchange',()=>{const v=location.hash.slice(1);if((v==='map'||v==='play')&&v!==view)go(v)});
$('btnLang').onclick=()=>{lang=lang==='en'?'de':'en';store.set('lhk-lang',lang);draw()};
let tt;function toast(s,w){const t=$('toast');t.textContent=s;t.className='on'+(w?' warn':'');clearTimeout(tt);tt=setTimeout(()=>t.className='',w?4200:2400)}

/* ---------- side: map ---------- */
function sideMap(){
  if(sel===null){
    side.innerHTML=`<h2>${L().mapHint}</h2><p>${L().mapIntro}</p><div class="kgrid all">${Object.keys(KG).map(k=>`<button type="button" data-k="${k}" aria-label="${esc(kname(k))}" title="${esc(kname(k))}"><img src="${th(k)}" alt=""></button>`).join('')}</div><button type="button" class="gold big" id="pn">${L().playNow}</button>`;
  }else{
    const K=D.K[sel],g=KG[sel],ts=K.terr.map(i=>D.T[i]);
    side.innerHTML=`<img class="kimg" src="${img(sel)}" alt="${esc(g[1])}"><div><h2>${esc(kname(sel))}</h2><p class="mut">${esc(g[1])} ${esc(g[2])}, Lionheart #${g[3]}</p></div><p>${esc(g[lang==='de'?5:4])}</p><div class="facts"><span><b>+${K.bonus}</b> ${L().perTurn}</span><span><b>${ts.length}</b> ${L().terr}</span></div><ul class="list">${ts.sort((a,b)=>b.seat-a.seat).map(t=>`<li>${esc(t.n)}${t.seat?` <span class="mut">(${L().seat})</span>`:''}</li>`).join('')}</ul><div class="btns"><button type="button" class="line" id="bk">${L().back}</button><button type="button" class="gold" id="pn">${L().playNow}</button></div>`;
    $('bk').onclick=()=>{sel=null;draw()};
  }
  $('pn').onclick=()=>go('play');
}
side.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b&&view==='map'){sel=b.dataset.k;side.scrollTop=0;draw()}});

/* ---------- side: setup ---------- */
const RAR=['common','uncommon','rare','epic','legendary'];
/* the whole Lion on the left, its two boosts right beside it */
function lionCard(l){const n=E.RARITY[l.rar],k=KIND[l.tat];return`<div class="hero" data-r="${l.rar}" aria-live="polite"><div class="hl1"><img src="${esc(l.image||'img/lion.jpg')}" alt=""><b>${l.id?'Lionheart #'+l.id:L().demo}</b><span>${L().r[l.rar]}${l.staked?` · ${L().staked}`:''}</span></div>
  <div class="hb"><div class="bx"><h3>${L().rarBoost}</h3><p class="bv">+${n}<span>${L().army(n)}<small>${L().atStart}</small></span></p><div class="pips" aria-hidden="true">${[0,1,2].map(i=>`<i class="${i<n?'on':''}"></i>`).join('')}</div></div>
  <div class="bx t ${k}"><h3>${L().tatBoost}</h3><p class="bn2">${icon(k)}<span>${L().t[l.tat][0]}</span></p><p class="bt">${L().t[l.tat][1]}</p></div></div></div>${l.incomplete?`<p class="mut">${L().wGuess}</p>`:''}`}
function sideSetup(){
  const l=lion(),sv=store.get('lhk-save',null);
  side.innerHTML=`${sv?`<button type="button" class="line big" id="rs">${L().resume}</button>`:''}<h2>${L().yourLion}</h2>${wmsg?`<p class="mut" role="status">${wmsg}</p>`:''}
  ${lionCard(l)}
  ${lions&&lions.length?`<div class="lions${lions.length>6?' two2':''}">${lions.map(x=>`<button type="button" data-l="${x.id}" aria-pressed="${x.id===lionId}" data-r="${x.rar}" aria-label="Lionheart #${x.id}, ${L().r[x.rar]} +${E.RARITY[x.rar]}, ${L().t[x.tat][0]}"><img src="${esc(x.image||'img/lion.jpg')}" alt="" loading="lazy"><b>+${E.RARITY[x.rar]}</b><span>${icon(KIND[x.tat])}</span></button>`).join('')}</div>`
  :`<p class="mut">${L().basicNote}</p>`}
  <p class="fair">${L().fair}</p>${LIVE||lions&&lions.length?'':`<div><h3>${L().pickR}</h3><div class="rs">${RAR.map(r=>`<button type="button" data-rr="${r}" data-r="${r}" aria-pressed="${r===cfg.rar}">${L().r[r]}<b>+${E.RARITY[r]}</b></button>`).join('')}</div></div><div><h3>${L().pickT}</h3><div class="ts">${Object.keys(L().t).map(t=>`<button type="button" data-tt="${t}" aria-pressed="${t===cfg.tat}">${icon(KIND[t])}${L().t[t][0]}</button>`).join('')}</div></div><p class="mut">${L().demoNote}</p>`}
  <h2>${L().rivals}</h2><p class="mut">${L().rivalsNote}</p><div class="kgrid">${Object.keys(KG).map(k=>`<button type="button" data-v="${k}" aria-pressed="${cfg.riv.includes(k)}" aria-label="${esc(nm(k))}" title="${esc(nm(k))}"><img src="${th(k)}" alt=""></button>`).join('')}</div><p><b>${cfg.riv.map((k,i)=>`<span style="color:${COL[i+1]}">${esc(nm(k))}</span>`).join(', ')}</b></p>
  <div><h3 style="margin-bottom:6px">${L().level}</h3><div class="seg">${['easy','normal','hard'].map(x=>`<button type="button" data-d="${x}" aria-pressed="${cfg.lvl===x}">${L()[x]}</button>`).join('')}</div></div>
  <p class="mut">${L().goal(E.SHARDS[cfg.riv.length+1])}</p><button type="button" class="gold big" id="sg">${L().start}</button>`;
  const save=()=>{store.set('lhk-setup',cfg);const y=side.scrollTop;sideSetup();paint();side.scrollTop=y},again=q=>{const b=side.querySelector(q);if(b)b.focus({preventScroll:true})};
  if($('rs'))$('rs').onclick=resume;
  side.querySelectorAll('[data-rr]').forEach(b=>b.onclick=()=>{Sfx.play('pick');cfg.rar=b.dataset.rr;save();again(`[data-rr=${cfg.rar}]`)});side.querySelectorAll('[data-tt]').forEach(b=>b.onclick=()=>{Sfx.play('pick');cfg.tat=b.dataset.tt;save();again(`[data-tt=${cfg.tat}]`)});
  side.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{lionId=+b.dataset.l;store.set('lhk-lion',lionId);Sfx.play('pick');const x=side.querySelector('.lions').scrollLeft;save();side.querySelector('.lions').scrollLeft=x;again(`[data-l='${lionId}']`)});
  side.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{cfg.lvl=b.dataset.d;save()});
  side.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{Sfx.play('lift');const k=b.dataset.v,i=cfg.riv.indexOf(k);if(i>=0){if(cfg.riv.length>1)cfg.riv.splice(i,1)}else{cfg.riv.push(k);if(cfg.riv.length>3)cfg.riv.shift()}save()});
  $('sg').onclick=newGame;
}
/* one wallet for the whole website: connect, change and disconnect all arrive here */
let wrun=0;
async function loadLions(){
  const me=++wrun;lions=null;lionId=null;if(!addr){wmsg='';return draw()}
  wmsg=L().wLoading;draw();
  try{const r=await window.LHKWallet.lions(addr);if(me!==wrun)return;lions=r.list;const k=store.get('lhk-lion',0);lionId=lions.some(l=>l.id===k)?k:lions.length?lions[0].id:null;const s=lions.filter(l=>l.staked).length;wmsg=(lions.length?L().wLions(lions.length,s):L().wNone)+(r.stakedKnown?'':' '+L().wNoStake)}
  catch(e){if(me!==wrun)return;wmsg=L().wErr}
  draw();
}
window.LHKWallet.on(a=>{if((a||'')===addr)return;addr=a||'';loadLions()});
$('btnWallet').onclick=async()=>{
  if(addr){const n=lions?lions.length:0;dlg.onclose=null;dlg.innerHTML=`<h2>${L().wConn}</h2><p style="overflow-wrap:anywhere">${esc(addr)}</p><p>${wmsg}</p><div class="btns" style="margin-top:16px">${n&&!G?`<button type="button" class="gold" id="wp">${L().wPick}</button>`:''}<button type="button" class="line" id="wr">${L().wReload}</button><button type="button" class="line" id="wo">${L().wOff}</button><button type="button" class="line" id="wc">${L().close}</button></div>`;
    if($('wp'))$('wp').onclick=()=>{dlg.close();go('play')};$('wr').onclick=()=>{dlg.close();loadLions()};$('wo').onclick=()=>{dlg.close();window.LHKWallet.disconnect()};$('wc').onclick=()=>dlg.close();dlg.showModal();return}
  try{const a=await window.LHKWallet.connect();if(!a)return;if(!G)go('play')}
  catch(e){if(e.code===4001)return;const m=/nowallet|noaddress/.test(e.message)?L().wNo:L().wErr;if(G)toast(m,true);else{wmsg=m;go('play')}}
};

/* ---------- game flow ---------- */
const sleep=ms=>new Promise(r=>setTimeout(r,fast?Math.min(ms,25):ms));
function newGame(){
  const l=lion(),riv=cfg.riv.slice();
  const st=E.create([{name:'you',tat:l.tat,rar:l.rar}].concat(riv.map(k=>({name:k,ai:cfg.lvl,king:k}))));
  G={st,riv,lion:l,lvl:cfg.lvl,sel:-1,to:-1,targets:[],mode:'',log:[],dice:null,put:[],kg:{},battles:0};
  run++;busy=false;fast=false;note(L().lStart);save();side.scrollTop=0;cam++;back=null;draw();home();if(innerWidth<=900)scrollTo({top:0});intro();
}
/* pieces drop in from west to east, then the rarity armies light up */
async function intro(){
  const my=run,st=G.st,l=G.lion,n=E.RARITY[l.rar];Sfx.play('deal');if(Fx.calm)return;
  D.T.map((t,i)=>i).sort((a,b)=>D.T[a].x-D.T[b].x).forEach((i,j)=>{mk[i].inn.style.animationDelay=j*20+'ms';act(i,'deal')});
  await sleep(1350);if(run!==my||!G)return;D.T.forEach((t,i)=>{mk[i].inn.classList.remove('deal');mk[i].inn.style.animationDelay=''});
  if(n){Cine.ribbon(l.image||'img/lion.jpg',L().rarStart(L().r[l.rar],n),'',COL[0],1500);for(const[p,t]of st.bonus)if(p===0){act(t,'drop');Fx.ring(D.T[t].x,D.T[t].y,'#ffe27a',70,.8);Fx.text(D.T[t].x,D.T[t].y,'+1','#ffe27a');Sfx.play('bonus');await sleep(300);if(run!==my||!G)return}await sleep(900);if(run!==my||!G)return}
  if(st.cur===0)Sfx.play('horn');if(st.cur===0)Cine.ribbon(l.image||'img/lion.jpg',L().yourTurn,L().turnSub(st.round),COL[0]);
}
function act(i,c){const g=mk[i].inn;g.classList.remove('hit','drop','deal');void g.getBBox();g.classList.add(c)}
const lively=()=>!fast&&view==='play',cinema=()=>lively()&&cineOn;
function drop(i,n){act(i,'drop');if(lively()){Sfx.play('drop');const t=D.T[i];Fx.text(t.x,t.y,'+'+n,'#ffe9a8');setTimeout(()=>Fx.dust(t.x,t.y+6),170)}}
/* colour floods a conquered land from the side of the attacker */
let wn=0;function wave(f,t){if(Fx.calm||!lively())return;const A=D.T[f],B=D.T[t],id='w'+(wn++),cp=el('clipPath',{id},defs),d=Math.hypot(A.x-B.x,A.y-B.y)||1,ci=el('circle',{cx:B.x+(A.x-B.x)/d*60,cy:B.y+(A.y-B.y)/d*60,r:0},cp),g=el('g',{'clip-path':`url(#c${t})`},gW),p=el('g',{'clip-path':`url(#${id})`},g);
  el('path',{d:B.d,fill:COL[G.st.owner[t]]},p);const o=el('path',{d:B.d,class:'flash'},gH),t0=performance.now();
  (function fr(now){const u=Math.min(1,Math.max(0,(now-t0)/750));ci.setAttribute('r',230*(1-(1-u)**2));g.style.opacity=.95*(1-u*u);o.style.opacity=1-u;if(u<1)requestAnimationFrame(fr);else{g.remove();cp.remove();o.remove()}})(t0)}
const party=[];
function celebrate(){while(party.length){const e=party.shift();if(!lively())continue;
  setTimeout(()=>Sfx.play(e.k?'kingdom':'shard'),e.k?250:0);
  if(e.k){const K=D.K[e.k],o=el('path',{d:K.d,class:'crownline',pathLength:1},gH);setTimeout(()=>o.remove(),2300);Fx.ring(K.px,K.py,COL[e.p],240,1.1);K.terr.forEach((i,j)=>setTimeout(()=>Fx.burst(D.T[i].x,D.T[i].y,e.k,16,.8),j*120));Cine.ribbon(e.p?th(G.riv[e.p-1]):th(e.k),kname(e.k),L().kDone(K.bonus),COL[e.p],2000)}
  else{const T=D.T[e.t];Fx.fountain(T.x,T.y,'wonder',.5);Fx.ring(T.x,T.y,'#ff7fb0',110,.9);if(!party.some(x=>x.k))Cine.ribbon(e.p?th(G.riv[e.p-1]):(G.lion.image||'img/lion.jpg'),L().shard,T.n,COL[e.p],1500)}}}

function resume(){const s=store.get('lhk-save',null);if(!s||!s.st)return;G=Object.assign(s,{sel:-1,to:-1,targets:[],mode:'',dice:null,put:[]});G.lion=Object.assign({id:0,image:'',rar:'common',tat:'none'},G.lion);run++;cam++;back=null;stage.classList.add('war');home();busy=false;fast=false;draw();if(G.st.winner<0&&G.st.cur!==0)aiLoop()}
const save=()=>{if(G.st.winner>=0)store.del('lhk-save');else store.set('lhk-save',{st:G.st,riv:G.riv,lion:G.lion,lvl:G.lvl,log:G.log.slice(0,14),kg:G.kg})};
function note(s,p){G.log.unshift([s,p]);G.log.length=Math.min(G.log.length,14)}
function unpick(){G.sel=G.to=-1;G.targets=[];G.mode='';zoomBack()}
const hit=i=>act(i,'hit');
function tap(i){
  if(view==='map'){sel=i<0?null:D.T[i].k===sel?null:D.T[i].k;if(sel!==null)Sfx.play('lift');draw();return}
  if(!G||busy||G.st.cur!==0||G.st.winner>=0||G.mode==='movein')return;const st=G.st;
  if(i<0){if(G.mode!=='amount')unpick();draw();return}
  if(st.phase==='reinforce'){if(st.owner[i]!==0)return;G.sel=i;G.targets=[];put(1)}
  else if(st.phase==='attack'){
    if(st.owner[i]===0){G.to=-1;zoomBack();if(st.n[i]<2||i===G.sel){unpick()}else{G.sel=i;G.targets=D.T[i].nb.filter(x=>st.owner[x]!==0);if(!G.targets.length)unpick()}G.dice=null}
    else if(G.sel>=0&&G.targets.includes(i)){G.to=i;G.dice=null;zoomDuel(G.sel,i)}
    else{const f=D.T[i].nb.filter(x=>st.owner[x]===0&&st.n[x]>1).sort((a,b)=>st.n[b]-st.n[a])[0];if(f!==undefined){G.sel=f;G.targets=D.T[f].nb.filter(x=>st.owner[x]!==0);G.to=i;G.dice=null;zoomDuel(f,i)}}
    if(G.sel>=0)Sfx.play(G.to>=0?'pick':'lift');draw();
  }else if(st.phase==='fortify'&&st.fort>0){
    if(G.sel>=0&&G.targets.includes(i)){G.to=i;G.mode='amount';draw()}
    else if(st.owner[i]===0&&st.n[i]>1&&i!==G.sel){G.sel=i;G.to=-1;G.mode='';G.targets=[...E.reach(st,i)];if(!G.targets.length)unpick();draw()}
    else{unpick();draw()}
  }
}
function put(k){const n=Math.min(k,G.st.pool);if(!n)return;G.st.n[G.sel]+=n;G.st.pool-=n;G.put.push([G.sel,n]);draw();drop(G.sel,n)}
function checkKingdoms(){for(let p=0;p<G.st.players.length;p++){const k=E.kingdoms(G.st,p);k.forEach(x=>{if(G.kg[x]!==p){G.kg[x]=p;note(L().lKing(pname(p),kname(x),D.K[x].bonus),p);party.push({k:x,p})}})}for(const x in G.kg)if(!E.kingdoms(G.st,G.kg[x]).includes(x))delete G.kg[x]}
function after(r){
  G.dice=r;hit(r.from);hit(r.to);const a=G.st.cur;
  if(r.taken){if(D.T[r.to].seat)party.push({t:r.to,p:a});note(L().lTake(pname(a),D.T[r.to].n,pname(r.def)),a);if(r.out>=0)note(L().lOut(pname(r.out)),r.out);checkKingdoms()}
}
const fxName=r=>r.fx.map(k=>L().t[k][0]+'!').join('  ');
const fighter=(p,t)=>({name:pname(p),land:D.T[t].n,n:G.st.n[t],col:COL[p],img:p===0?(G.lion.image||'img/lion.jpg'):img(G.riv[p-1]),fx:p===0?68:Math.max(0,Math.min(100,(FACE[KG[G.riv[p-1]][0]][0]-.22)/.56*100))});
function strike(r){ // result of one roll, shown on the map
  if(!lively())return;const A=D.T[r.from],B=D.T[r.to];if(!Cine.on&&!cinema())Sfx.play('hit');if(r.ld){Fx.burst(B.x,B.y,B.k,r.taken?44:20,r.taken?1.35:.8);Fx.text(B.x,B.y,'−'+r.ld,'#ff8d80');Fx.shake(r.taken?7:3)}if(r.la)Fx.text(A.x,A.y,'−'+r.la,'#ff8d80')}
async function attack(all){
  const st=G.st,my=run,f=G.sel,t=G.to,q=st.owner[t],cin=cinema(),key=f+'>'+t;busy=true;draw();let r,c=0;
  if(cin){await Cine.open(fighter(0,f),fighter(q,t),G.duel===key);if(run!==my)return}
  G.duel=key;
  do{
    const n=[st.n[f],st.n[t]];if(!cin&&!c)Sfx.play('whoosh');if(!cin&&!c)await Fx.shot(D.T[f],D.T[t],COL[0],D.T[t].k,300);
    r=E.battle(st,f,t);if(!r)break;
    if(cin)await Cine.roll(r,n,[COL[0],COL[q]],fxName(r),all?(c?.5:.8):1);else{strike(r);await sleep(330)}
    if(run!==my)return;after(r);save();if(!cin)draw();c++;
  }while(all&&!r.taken&&st.n[f]>1);
  if(!r){busy=false;Cine.close();return draw()}
  if(cin){if(r.taken)await Cine.end(true,L().conquered,D.T[t].n,1);else if(st.n[f]<2)await Cine.end(false,L().repelled,D.T[t].n,1);else Cine.close();if(run!==my)return}
  busy=false;
  if(st.winner>=0){draw();return finish()}
  if(r.taken){G.mode='movein';if(st.n[f]<2){unpick();if(st.n[t]>1){G.sel=t;G.targets=D.T[t].nb.filter(x=>st.owner[x]!==0);if(!G.targets.length)unpick()}}}
  else if(st.n[f]<2)unpick();
  draw();if(cin)strike(r);if(r.taken){wave(f,t);act(t,'drop');celebrate()}
}
function movedIn(k){const f=G.sel,t=G.to,st=G.st;E.moveAfter(st,f,t,k);unpick();if(k)drop(t,k);const s=st.n[t]>1&&D.T[t].nb.some(x=>st.owner[x]!==0)?t:st.n[f]>1&&D.T[f].nb.some(x=>st.owner[x]!==0)?f:-1;if(s>=0){G.sel=s;G.targets=D.T[s].nb.filter(x=>st.owner[x]!==0)}save();draw()}
function next(){unpick();G.dice=null;const ev=E.endTurn(G.st);events(ev);save();if(G.st.winner>=0)return finish();draw();warn();if(G.st.cur!==0)aiLoop();else{fast=false;G.put=[];myTurn();if(innerWidth<=900)scrollTo({top:0,behavior:'smooth'})}}
const myTurn=()=>{if(view==='play'&&G&&G.st.winner<0)Sfx.play('horn');if(view==='play'&&G&&G.st.winner<0)Cine.ribbon(pimg(0),L().yourTurn,L().turnSub(G.st.round),COL[0])};
function events(ev){(ev||[]).forEach(e=>{if(e.t==='croots'){note(L().lCroots(D.T[e.at].n),G.st.cur);setTimeout(()=>G&&drop(e.at,1),500)}})}
function warn(){const st=G.st;if(st.cur===0)for(let p=1;p<st.players.length;p++){const s=E.shards(st,p);if(st.players[p].alive&&s>=st.need)toast(L().warn(pname(p),s),true)}}
function arrow(a,b,p){gA.textContent='';if(a===undefined)return;const A=D.T[a],B=D.T[b],ay=A.y-(p===0?14:0),d=Math.hypot(B.x-A.x,B.y-ay)||1,h=Math.min(46,d*.28),qx=(A.x+B.x)/2,qy=(ay+B.y)/2-h,tl=Math.hypot(B.x-qx,B.y-qy)||1,ux=(B.x-qx)/tl,uy=(B.y-qy)/tl,ex=B.x-ux*20,ey=B.y-uy*20,z=`M${A.x} ${ay}Q${qx} ${qy} ${ex-ux*12} ${ey-uy*12}`,hd=`M${ex} ${ey}L${ex-ux*20-uy*13} ${ey-uy*20+ux*13}L${ex-ux*20+uy*13} ${ey-uy*20-ux*13}Z`;
  el('path',{class:'ar o',d:z},gA);el('path',{class:'ah',d:hd,style:`fill:${COL[p]}`},gA);el('path',{class:'ar',d:z,style:`stroke:${COL[p]}`},gA);el('path',{class:'ar w',d:z},gA)}
async function aiLoop(){
  const my=run,st=G.st;busy=true;const stop=()=>run!==my;draw();
  while(!stop()&&st.winner<0&&st.cur!==0){
    if(lively())Sfx.play('enemy');if(lively())Cine.ribbon(pimg(st.cur),pname(st.cur),L().turnSub(st.round),COL[st.cur],1000);await sleep(950);if(stop())return;
    for(const[t,k]of E.aiReinforce(st)){if(!fast)show([t]);draw();drop(t,k)}await sleep(650);if(stop())return;
    let o,c=0;
    while(st.winner<0&&(o=E.aiAttack(st,Math.random,c))&&c<60){
      const p=st.cur,d=st.owner[o.to],cin=d===0&&cinema();let r,k=0;if(!fast)show([o.from,o.to]);arrow(o.from,o.to,p);
      if(cin){await sleep(380);if(stop())return;await Cine.open(fighter(p,o.from),fighter(d,o.to));if(stop())return}
      do{
        const n=[st.n[o.from],st.n[o.to]];if(!cin&&!k&&lively()){Sfx.play('whoosh');await Fx.shot(D.T[o.from],D.T[o.to],COL[p],D.T[o.to].k,260);if(stop())return}
        r=E.battle(st,o.from,o.to);if(!r)break;
        if(cin&&Cine.on)await Cine.roll(r,n,[COL[p],COL[d]],fxName(r),k?.45:.62);if(stop())return;
        after(r);if(!cin){strike(r);draw();if(r.taken)wave(o.from,o.to);await sleep(d===0?420:240)}k++;if(stop())return;
      }while(!r.taken&&E.aiKeepOn(st,o));
      arrow();if(cin){if(r)await Cine.end(r.taken,r.taken?L().landLost:L().held,D.T[o.to].n,.5,!r.taken);if(stop())return;draw();if(r){strike(r);if(r.taken)wave(o.from,o.to)}}
      celebrate();
      if(r&&r.taken&&st.winner<0)E.moveAfter(st,o.from,o.to,E.aiMoveIn(st,o.from,o.to));else if(r&&d===0)note(L().lHold(pname(d),D.T[o.to].n,pname(st.cur)),d);
      c++;draw();if(!st.players[0].alive)break;await sleep(220);if(stop())return;
    }
    arrow();if(st.winner>=0||!st.players[0].alive)return finish();
    E.toFortify(st);const g=E.aiFortify(st);if(g){E.fortify(st,g.from,g.to,g.k);hit(g.from);hit(g.to);draw();await sleep(350);if(stop())return}
    G.dice=null;events(E.endTurn(st));checkKingdoms();celebrate();save();if(st.winner>=0)return finish();
  }
  if(stop())return;busy=false;fast=false;G.put=[];draw();myTurn();warn();
}
function finish(){
  party.length=0;Cine.close();arrow();busy=false;fast=false;const st=G.st,me=st.players[0],win=st.winner===0;store.del('lhk-save');if(st.winner<0)st.winner=99;unpick();draw();
  const pts=win?Math.round((1000*G.riv.length+Math.max(0,30-st.round)*25)*({easy:.5,normal:1,hard:1.5}[G.lvl])-5*me.lost):0,score=Math.max(win?100:0,pts),best=Math.max(store.get('lhk-best',0),score);store.set('lhk-best',best);if(view==='play')Sfx.play(win?'victory':'defeat');
  const wk=win?null:(st.winner<4?G.riv[st.winner-1]:G.riv[0]);
  dlg.innerHTML=`${win?`<div class="vic"><img src="${esc(G.lion.image||'img/lion.jpg')}" alt="">${window.LHKHeart(Object.values(D.K).map(k=>k.color))}${Array.from({length:34},(_,i)=>`<i style="left:${(i*37)%100}%;animation-delay:${(i*.31)%3}s;animation-duration:${2.2+(i*.17)%1.6}s;background:${['#ffd34d','#ff6fae','#4fdcff','#fff'][i%4]}"></i>`).join('')}</div>`:`<img class="endimg" src="${img(wk)}" alt="">`}<h2>${win?L().won:L().lost}</h2><p>${win?(st.win==='shards'?L().wonShards(E.shards(st,0)):L().wonAll):(st.winner<4?L().lostShards(esc(nm(wk))):L().lostAll)}</p>${win?`<p class="score">${score} ${L().points}</p>`:''}<p class="mut">${L().round} ${st.round}. ${L().conq}: ${me.won}. ${L().lostA}: ${me.lost}.${best?` ${L().best}: ${best}.`:''}</p>${G.lion.id?'':`<p class="mut">${L().demoPts}</p>`}<div class="btns" style="margin-top:14px"><button type="button" class="gold big" id="ag">${L().again}</button></div>`;
  $('ag').onclick=()=>dlg.close();dlg.onclose=()=>{G=null;draw()};
  /* website hook: send the result to your leaderboard server */
  dispatchEvent(new CustomEvent('lhk:result',{detail:{win,score,rounds:st.round,level:G.lvl,rivals:G.riv,lion:G.lion.id,address:addr}}));
  dlg.showModal();
}

/* ---------- side: game ---------- */
const PIP={1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[2,0],[0,2],[2,2]],5:[[0,0],[2,0],[1,1],[0,2],[2,2]],6:[[0,0],[2,0],[0,1],[2,1],[0,2],[2,2]]};
const die=(v,c,l)=>`<svg class="die${l?' l':''}" viewBox="0 0 42 42" role="img" aria-label="${v}"><rect x="1" y="1" width="40" height="40" rx="9" fill="${c}" stroke="#fff" stroke-width="2"/>${v>6?`<text x="21" y="29" text-anchor="middle" font-size="22" font-weight="800" fill="#fff">${v}</text>`:PIP[v].map(([x,y])=>`<circle cx="${11+x*10}" cy="${11+y*10}" r="3.8" fill="#fff"/>`).join('')}</svg>`;
function diceHtml(){const r=G.dice;if(!r)return'';const a=G.st.cur,m=Math.min(r.a.length,r.d.length),tie=r.fx.includes('ulti'),w=i=>r.a[i]>r.d[i]||(tie&&r.a[i]===r.d[i]);
  return`<div class="dice"><div>${r.a.map((v,i)=>die(v,COL[a],i<m&&!w(i))).join('')}</div><div>${r.d.map((v,i)=>die(v,COL[r.def],i<m&&w(i))).join('')}</div></div>${r.fx.map(k=>`<p class="fx">${L().t[k][0]}!</p>`).join('')}`}
const memo=new Map();
function odds(a,d){ // chance to conquer with a attackers (without the one that stays) against d defenders, plain dice
  if(d<=0)return 1;if(a<=0)return 0;const k=a*200+d;if(memo.has(k))return memo.get(k);
  const P={'1,1':[.4167,.5833],'2,1':[.5787,.4213],'3,1':[.6597,.3403],'1,2':[.2546,.7454],'2,2':[.2276,.3241,.4483],'3,2':[.3717,.3358,.2926]}[Math.min(3,a)+','+Math.min(2,d)];
  const v=P.length===2?P[0]*odds(a,d-1)+P[1]*odds(a-1,d):P[0]*odds(a,d-2)+P[1]*odds(a-1,d-1)+P[2]*odds(a-2,d);memo.set(k,v);return v;
}
function sideGame(){
  const st=G.st,me=st.cur===0&&st.winner<0,cine=cinema(),ph=['reinforce','attack','fortify'].indexOf(st.phase);let act='';
  const say=s=>`<p class="say">${s}</p>`,range=(q,mn,mx,v)=>`<label>${q}<input type="range" id="rg" min="${mn}" max="${mx}" value="${v}"></label><p style="text-align:center"><b id="rv">${v}</b> / ${mx}</p>`;
  if(!me)act=say(L().thinking(esc(pname(st.cur))))+(cine?'':diceHtml())+`<div class="btns"><button type="button" class="line" id="ff"${fast?' disabled':''}>${L().skip}</button></div>`;
  else if(st.phase==='reinforce'){
    const pl=st.players[0];if(G.inc===undefined||G.incR!==pl.turns){const lands=Math.max(3,Math.floor(E.owned(st,0).length/3)),kb=E.kingdoms(st,0).reduce((a,k)=>a+D.K[k].bonus,0),tot=st.pool+G.put.reduce((a,x)=>a+x[1],0);G.inc=[lands,kb,Math.max(0,tot-lands-kb)];G.incR=pl.turns}
    act=(st.pool?say(L().tReinf(st.pool)):say(L().ok+'?'))+`<p class="mut">${L().income(...G.inc)}</p><div class="btns">${G.sel>=0&&st.pool?`<button type="button" class="gold" id="pa">${L().placeAll}</button>`:''}${G.put.length?`<button type="button" class="line" id="un">${L().undo}</button>`:''}${st.pool?'':`<button type="button" class="gold" id="rd">${L().attack}</button>`}</div>`;
  }else if(st.phase==='attack'){
    if(G.mode==='movein')act=(cine?'':diceHtml())+range(L().moveIn,0,st.n[G.sel]-1,D.T[G.sel].nb.some(x=>st.owner[x]!==0)?Math.floor((st.n[G.sel]-1)*.7):st.n[G.sel]-1)+`<button type="button" class="gold" id="mi">${L().ok}</button>`;
    else if(G.to>=0){const a=st.n[G.sel],d=st.n[G.to];act=`<div class="vs"><div><b>${esc(D.T[G.sel].n)}</b><i style="color:${COL[0]}">${a}</i></div><span aria-hidden="true">⚔</span><div><b>${esc(D.T[G.to].n)}</b><i style="color:${COL[st.owner[G.to]]}">${d}</i></div></div><p class="mut" style="text-align:center">${L().chance}: <b>${Math.round(odds(a-1,d)*100)} %</b></p>${cine?'':diceHtml()}<div class="btns"><button type="button" class="gold" id="r1"${busy?' disabled':''}>${L().roll}</button><button type="button" class="gold" id="ra"${busy?' disabled':''}>${L().blitz}</button><button type="button" class="line" id="cn"${busy?' disabled':''}>${L().cancel}</button></div>`}
    else act=say(G.sel>=0?L().tAttack2:L().tAttack)+(cine?'':diceHtml())+`<div class="btns"><button type="button" class="line" id="fm">${L().toMove}</button></div>`;
  }else if(G.mode==='amount')act=range(L().moveK,1,st.n[G.sel]-1,st.n[G.sel]-1)+`<div class="btns"><button type="button" class="gold" id="mo">${L().ok}</button><button type="button" class="line" id="cn">${L().cancel}</button></div>`;
  else act=say(st.fort<1?'':G.sel>=0?L().tMove2:L().tMove)+`<div class="btns"><button type="button" class="gold" id="et">${L().endTurn}</button></div>`;
  side.innerHTML=`<div class="steps"><span class="${me&&ph===0?'on':''}">${L().reinforce}</span><span class="${me&&ph===1?'on':''}">${L().attack}</span><span class="${me&&ph===2?'on':''}">${L().move}</span></div><div class="act">${act}</div>
  <div class="pls"><div class="pr hd"><span></span><b>${L().round} ${st.round}</b><span>${L().seats}</span><span>${lang==='de'?'Land':L().lands}</span><span>${lang==='de'?'Armee':'Army'}</span></div>${st.players.map((p,i)=>{const o=E.owned(st,i);return`<div class="pr${st.cur===i?' cur':''}${p.alive?'':' out'}"><img src="${esc(pimg(i))}" alt="" style="--c:${COL[i]}"><b>${esc(pname(i))}</b><span>${E.shards(st,i)}/${st.need}</span><span>${o.length}</span><span>${o.reduce((a,t)=>a+st.n[t],0)}</span></div>`}).join('')}</div>
  <p class="mut">${L().goal(st.need)}</p><div><h3>${L().t[G.lion.tat][0]}</h3><p class="mut">${L().t[G.lion.tat][1]}</p></div>
  <div><h3 style="margin-bottom:6px">${L().log}</h3><ul class="log">${G.log.map(([s,p])=>`<li${p===undefined?'':` style="--c:${COL[p]}"`}>${esc(s)}</li>`).join('')}</ul></div><button type="button" class="line" id="qt">${L().quit}</button>`;
  const on=(i,f)=>{const b=$(i);if(b)b.onclick=f};
  on('ff',()=>{fast=true;Sfx.cut();Cine.hurry();Cine.close();draw()});on('pa',()=>put(999));on('un',()=>{const[t,n]=G.put.pop();st.n[t]-=n;st.pool+=n;draw()});
  on('rd',()=>{G.put=[];st.phase='attack';unpick();save();draw()});on('r1',()=>attack(false));on('ra',()=>attack(true));on('cn',()=>{unpick();draw()});
  on('mi',()=>movedIn(+$('rg').value));on('fm',()=>{unpick();G.dice=null;E.toFortify(st);save();draw()});
  on('mo',()=>{const k=+$('rg').value,t=G.to;E.fortify(st,G.sel,t,k);unpick();drop(t,k);save();if(st.fort<1)next();else draw()});on('et',next);
  const rg=$('rg');if(rg)rg.oninput=()=>$('rv').textContent=rg.value;
  on('qt',()=>{dlg.innerHTML=`<h2>${L().quitQ}</h2><div class="btns" style="margin-top:16px"><button type="button" class="gold" id="qy">${L().yes}</button><button type="button" class="line" id="qn">${L().cancel}</button></div>`;dlg.onclose=null;$('qy').onclick=()=>{dlg.close();run++;busy=false;Cine.close();store.del('lhk-save');G=null;draw();arrow()};$('qn').onclick=()=>dlg.close();dlg.showModal()});
}
$('btnRules').onclick=()=>{dlg.onclose=null;dlg.innerHTML=`<h2>${L().rules}</h2>${L().rulesHtml}<dl>${Object.keys(L().t).map(k=>`<dt>${L().t[k][0]}</dt><dd>${L().t[k][1]}</dd>`).join('')}</dl><button type="button" class="gold big" id="cl">${L().close}</button>`;$('cl').onclick=()=>dlg.close();dlg.showModal();dlg.scrollTop=0};
$('zFx').onclick=()=>{const v=!cineOn;store.set('lhk-cine',v);cineOn=v;if(!v)Cine.hurry();toast(v?L().fxOn:L().fxOff);draw()};
$('zSnd').onclick=()=>{Sfx.set(!Sfx.on);if(Sfx.on)Sfx.play('bonus');toast(Sfx.on?L().sndOn:L().sndOff);words()};
$('cine').onclick=()=>Cine.hurry();
Fx.init({stage,view:()=>V});
if(location.hash==='#play')view='play';
window.LHKGame={state:()=>G};draw();
})();
