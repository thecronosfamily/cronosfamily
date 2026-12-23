/* Lionhearts Kingdoms – effects: living map, particles and the battle scene. No rules in here.
   LHKFx  = canvas above the map (all positions in map units 1536 x 1024)
   LHKCine = battle scene with portraits and 3D dice, turn ribbons */
(function(){
'use strict';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
let cv,cx,view,stage,dpr=1,cw=0,ch=0,last=0,P=[],rings=[],shots=[],texts=[],amb=true;

/* soft light sprites, one per colour */
const sprites={};
function glow(c){if(sprites[c])return sprites[c];const s=document.createElement('canvas');s.width=s.height=64;const x=s.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.18,c);g.addColorStop(.5,c+'55');g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,64,64);return sprites[c]=s}
function mist(c){const k='m'+c;if(sprites[k])return sprites[k];const s=document.createElement('canvas');s.width=s.height=128;const x=s.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,c+'b0');g.addColorStop(.5,c+'50');g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,128,128);return sprites[k]=s}

/* what flies when a kingdom is fought over */
const THEME={dark:['glow',['#a45cff','#6b3dff','#e6c8ff']],golden:['glow',['#ffd34d','#ffb020','#fff1b8']],aurora:['leaf',['#4be07a','#a8f06a','#38c7a0']],molten:['ember',['#ff6a1f','#ffb23d','#ff3414']],lagoon:['drop',['#4fd0ff','#2b86ec','#d2f6ff']],iceland:['shard',['#bfeaff','#7cc8ff','#ffffff']],polar:['shard',['#6ff5d8','#a9c8ff','#c79bff']],diamond:['shard',['#ffffff','#cfd8ff','#a9b8ff']],blocked:['shard',['#c56bff','#7d6bff','#f0c8ff']],wonder:['heart',['#ff5fa8','#ff9ccb','#ff3d7f']]};

function add(o){if(P.length<520)P.push(Object.assign({x:0,y:0,vx:0,vy:0,g:0,l:1,s:4,c:'#ffffff',k:'glow',r:rnd(0,TAU),vr:rnd(-5,5),t:0,a:1},o))}
function burst(x,y,theme,n,pow){if(calm)return;const T=THEME[theme]||THEME.golden;pow=pow||1;
  for(let i=0;i<(n||26);i++){const a=rnd(0,TAU),v=rnd(30,170)*pow;add({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40*pow,g:T[0]==='ember'?40:150,l:rnd(.5,1.15),s:rnd(3,8)*(pow>1?1.25:1),c:pick(T[1]),k:T[0]})}
  add({x,y,l:.28,s:70*pow,c:'#fff3d0',k:'flash'})}
function dust(x,y){if(calm)return;for(let i=0;i<12;i++){const a=i/12*TAU;add({x:x+Math.cos(a)*10,y:y+8+Math.sin(a)*4,vx:Math.cos(a)*rnd(26,52),vy:Math.sin(a)*rnd(8,18)-6,l:.5,s:rnd(5,10),c:'#ffe9b0',k:'mist',a:.8})}}
function ring(x,y,c,R,l){if(!calm)rings.push({x,y,c,R:R||60,l:l||.6,t:0})}
function text(x,y,s,c){texts.push({x,y,s,c,t:0,l:1.15})}
/* flying strike along an arc, resolves on impact */
function shot(a,b,c,theme,ms){if(calm)return Promise.resolve();return new Promise(ok=>{const d=Math.hypot(b.x-a.x,b.y-a.y),n=3;for(let i=0;i<n;i++)shots.push({a,b,c,theme,h:d*.22+14+i*9,off:(i-1)*7,t:-i*.07,l:(ms||380)/1000,ok:i===n-1?ok:null});setTimeout(ok,(ms||380)+700)})}
function fountain(x,y,theme,secs){if(calm)return;const T=THEME[theme]||THEME.golden,end=performance.now()+secs*1000;(function go(){if(performance.now()>end)return;for(let i=0;i<4;i++)add({x:x+rnd(-14,14),y,vx:rnd(-90,90),vy:rnd(-250,-120),g:240,l:rnd(.8,1.5),s:rnd(3,8),c:pick(T[1]),k:T[0]});setTimeout(go,45)})()}

/* ---- living map: [chance per second, make] ---- */
const A=[
 [7,()=>add({x:423+rnd(-8,8),y:672,vx:rnd(-16,22),vy:rnd(-64,-26),g:16,l:rnd(.9,1.9),s:rnd(2,4.6),c:pick(['#ff7a26','#ffc04d','#ff4a1c']),k:'ember'})],
 [2.2,()=>add({x:426,y:664,vx:rnd(12,22),vy:rnd(-20,-12),l:4.2,s:rnd(16,26),gs:9,c:'#8d8187',k:'mist',a:.5})],
 [4,()=>{const p=pick([[245,690],[300,715],[350,800],[480,770],[560,690],[520,840],[600,610]]);add({x:p[0]+rnd(-26,26),y:p[1]+rnd(-14,14),vy:rnd(-20,-8),l:rnd(.8,1.7),s:rnd(1.8,3.4),c:'#ff8a33',k:'ember'})}],
 [9,()=>{const a=rnd(0,TAU),r=Math.sqrt(Math.random());add({x:458+Math.cos(a)*r*104,y:186+Math.sin(a)*r*52,l:rnd(.7,1.8),s:rnd(1.6,4.2),c:pick(['#d9a6ff','#9f7bff','#ffffff','#7fb4ff']),k:'twinkle'})}],
 [2.4,()=>add({x:rnd(1020,1255),y:rnd(78,150),vx:rnd(-9,9),l:rnd(3,5),s:rnd(34,62),c:pick(['#57ffb0','#4de0ff','#a86bff']),k:'veil',a:.32})],
 [8,()=>{const p=Math.random()<.6?[rnd(960,1280),rnd(70,260)]:[rnd(1270,1430),rnd(280,390)];add({x:p[0],y:p[1],vx:rnd(-7,3),vy:rnd(9,20),l:rnd(1.6,3),s:rnd(1.2,2.6),c:'#eefaff',k:'dot',a:.85})}],
 [5,()=>add({x:rnd(230,740),y:rnd(290,460),vx:rnd(-9,9),vy:rnd(-9,5),l:rnd(1.6,3.2),s:rnd(2,3.8),c:pick(['#7dffb8','#6fe8ff','#d6ff7a']),k:'twinkle'})],
 [2.6,()=>add({x:rnd(980,1330),y:rnd(430,680),vx:rnd(-5,5),vy:rnd(-20,-9),l:rnd(1.8,3),s:rnd(3,6),c:pick(['#ff6fae','#ff9fd0']),k:'heart',a:.75,vr:rnd(-.6,.6),r:0})],
 [3.4,()=>{const p=pick([[705,235],[760,150],[790,60],[843,275],[905,170],[700,190]]);add({x:p[0]+rnd(-24,24),y:p[1]+rnd(-20,20),l:rnd(.5,1.1),s:rnd(3,7),c:pick(['#f0c8ff','#c9b8ff','#ffffff']),k:'star'})}],
 [2.6,()=>add({x:rnd(290,460),y:rnd(410,590),l:rnd(.5,1),s:rnd(3,7),c:'#ffffff',k:'star'})],
 [3,()=>{const p=pick([[816,335],[790,400],[850,430],[700,500],[745,560],[930,520]]);add({x:p[0]+rnd(-26,26),y:p[1]+rnd(-18,18),l:rnd(.5,1.1),s:rnd(3,7),c:'#ffe27a',k:'star'})}],
 [5,()=>add({x:rnd(790,1130),y:rnd(690,820),l:rnd(.7,1.5),s:rnd(5,11),c:'#9ff0ff',k:'glint',a:.6})],
 [7,()=>{const p=pick([[60,520],[120,780],[330,930],[840,960],[1200,880],[1430,560],[1320,220],[500,60],[1450,700],[90,330]]);add({x:p[0]+rnd(-60,60),y:p[1]+rnd(-46,46),l:rnd(.9,1.9),s:rnd(6,14),c:'#7fe4ff',k:'glint',a:.42})}]
];
const clouds=Array.from({length:5},(_,i)=>({x:i*380-200,y:rnd(80,900),s:rnd(170,300),v:rnd(5,11)}));

function heart(x,s){x.beginPath();x.moveTo(0,s*.9);x.bezierCurveTo(-s*1.3,-s*.1,-s*.7,-s,0,-s*.35);x.bezierCurveTo(s*.7,-s,s*1.3,-s*.1,0,s*.9);x.fill()}
function frame(now){
  requestAnimationFrame(frame);if(document.hidden||!cw)return;const dt=Math.min(.05,(now-last)/1000||.016);last=now;step(dt,now)}
function step(dt,now){
  const v=view(),k=cw/v.w;
  cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);cx.setTransform(dpr*k,0,0,dpr*k,-v.x*k*dpr,-v.y*k*dpr);
  const x0=v.x-80,x1=v.x+v.w+80,y0=v.y-80,y1=v.y+ch/k+80;
  if(amb&&!calm){
    for(const[c,f]of A)if(Math.random()<c*dt)f();
    for(const c of clouds){c.x+=c.v*dt;if(c.x>1800)c.x=-320;cx.globalAlpha=.17;const m=mist('#dfe9ff');cx.drawImage(m,c.x-c.s,c.y-c.s*.4,c.s*2,c.s*.8);cx.globalAlpha=.1;cx.drawImage(m,c.x-c.s*.4,c.y-c.s*.55,c.s*1.6,c.s*.8)}
    cx.globalCompositeOperation='lighter';
    const b=.5+.24*Math.sin(now/620)+.1*Math.sin(now/170);cx.globalAlpha=b;cx.drawImage(glow('#ff6a1f'),423-46,676-40,92,80);
    cx.globalAlpha=.2+.1*Math.sin(now/1300);cx.drawImage(glow('#b06bff'),454-70,189-38,140,76);
    cx.globalCompositeOperation='source-over';
  }
  P=P.filter(p=>(p.t+=dt)<p.l);
  for(const p of P){
    p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;if(p.gs)p.s+=p.gs*dt;if(p.x<x0||p.x>x1||p.y<y0||p.y>y1)continue;
    const u=p.t/p.l,f=p.k==='twinkle'||p.k==='veil'||p.k==='star'||p.k==='glint'||p.k==='mist'?Math.sin(u*Math.PI):1-u*u,s=p.s;
    cx.globalAlpha=Math.max(0,f*p.a);cx.globalCompositeOperation='lighter';
    if(p.k==='glow'||p.k==='ember'||p.k==='twinkle'||p.k==='flash')cx.drawImage(glow(p.c),p.x-s*2,p.y-s*2,s*4,s*4);
    else if(p.k==='mist'){cx.globalCompositeOperation='source-over';cx.drawImage(mist(p.c),p.x-s,p.y-s,s*2,s*2)}
    else if(p.k==='veil')cx.drawImage(mist(p.c),p.x-s*.42,p.y-s*1.1,s*.84,s*2.2);
    else if(p.k==='glint')cx.drawImage(glow(p.c),p.x-s*1.6,p.y-s*.3,s*3.2,s*.6);
    else if(p.k==='star'){const g=glow(p.c);cx.drawImage(g,p.x-s*1.7,p.y-s*.32,s*3.4,s*.64);cx.drawImage(g,p.x-s*.32,p.y-s*1.7,s*.64,s*3.4)}
    else{cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);cx.fillStyle=p.c;cx.globalCompositeOperation='source-over';
      if(p.k==='shard'){cx.beginPath();cx.moveTo(0,-s*1.5);cx.lineTo(s*.6,0);cx.lineTo(0,s);cx.lineTo(-s*.6,0);cx.fill();cx.fillStyle='#ffffff88';cx.beginPath();cx.moveTo(0,-s*1.5);cx.lineTo(s*.6,0);cx.lineTo(0,0);cx.fill()}
      else if(p.k==='leaf'){cx.beginPath();cx.ellipse(0,0,s*1.2,s*.5,0,0,TAU);cx.fill()}
      else if(p.k==='heart')heart(cx,s);
      else{cx.beginPath();cx.arc(0,0,s*(p.k==='drop'?.7:1),0,TAU);cx.fill()}
      cx.restore()}
  }
  cx.globalCompositeOperation='lighter';
  shots=shots.filter(s=>{s.t+=dt;if(s.t<0)return true;const u=Math.min(1,s.t/s.l),e=u*u*(3-2*u);
    const dx=s.b.x-s.a.x,dy=s.b.y-s.a.y,d=Math.hypot(dx,dy)||1,at=q=>[s.a.x+dx*q-dy/d*s.off*Math.sin(q*Math.PI),s.a.y+dy*q+dx/d*s.off*Math.sin(q*Math.PI)-Math.sin(q*Math.PI)*s.h];
    for(let i=0;i<14;i++){const q=e-i*.022;if(q<0)break;const[a,b]=at(q),z=15-i;cx.globalAlpha=(1-i/14)*.9;cx.drawImage(glow(i<2?'#fff3d0':s.c),a-z,b-z,z*2,z*2)}
    if(u>=1){if(s.ok)s.ok();return false}return true});
  cx.globalCompositeOperation='source-over';
  rings=rings.filter(r=>(r.t+=dt)<r.l);for(const r of rings){const u=r.t/r.l,e=1-(1-u)**3;cx.globalAlpha=1-u;cx.strokeStyle=r.c;cx.lineWidth=7*(1-u)+1;cx.beginPath();cx.ellipse(r.x,r.y,r.R*e,r.R*e*.72,0,0,TAU);cx.stroke()}
  texts=texts.filter(t=>(t.t+=dt)<t.l);const fs=Math.max(24,24/k);
  for(const t of texts){const u=t.t/t.l;cx.globalAlpha=Math.min(1,(1-u)*2.2);cx.font=`900 ${fs*(u<.12?.6+u*4:1.08-u*.1)}px Cinzel,Georgia,serif`;cx.textAlign='center';cx.lineWidth=fs*.24;cx.lineJoin='round';cx.strokeStyle='#0a0f26';cx.fillStyle=t.c;const y=t.y-18-34*(1-(1-u)**2);cx.strokeText(t.s,t.x,y);cx.fillText(t.s,t.x,y)}
  cx.globalAlpha=1;
}
function size(){dpr=Math.min(1.6,devicePixelRatio||1);cw=stage.clientWidth;ch=stage.clientHeight;cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr)}
function shake(p){if(calm)return;const e=document.getElementById('map');e.animate([0,1,-1,.7,-.6,.3,0].map((q,i)=>({transform:`translate(${q*p}px,${(i%2?-1:1)*q*p*.6}px)`})),{duration:340})}
window.LHKFx={calm,burst,dust,ring,text,shot,fountain,shake,step,get count(){return P.length},init(o){stage=o.stage;view=o.view;cv=document.getElementById('fx');cx=cv.getContext('2d');new ResizeObserver(size).observe(stage);size();requestAnimationFrame(frame)}};

/* ================= battle scene ================= */
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const FACE={1:'rotateY(0deg)',6:'rotateY(180deg)',3:'rotateY(90deg)',4:'rotateY(-90deg)',5:'rotateX(90deg)',2:'rotateX(-90deg)'},SHOW={1:[0,0],6:[0,180],3:[0,-90],4:[0,90],5:[-90,0],2:[90,0]};
let on=false,rush=false,wake=[];const snd=(n,x)=>{if(!rush&&window.LHKSfx)window.LHKSfx.play(n,x)};
const wait=ms=>new Promise(ok=>{if(rush||calm&&ms<200)return ok();const t=setTimeout(ok,ms);wake.push(()=>{clearTimeout(t);ok()})});
const hurry=()=>{if(!rush&&on&&window.LHKSfx)window.LHKSfx.cut();rush=true;wake.splice(0).forEach(f=>f());$('cine').querySelectorAll('*').forEach(e=>e.getAnimations().forEach(a=>{try{a.finish()}catch(x){}}))};
const cube=c=>`<div class="cu" style="--c:${c}"><div class="cb">${[1,2,3,4,5,6].map(n=>`<i style="transform:${FACE[n]} translateZ(var(--h))">${Array.from({length:9},(_,j)=>`<b${PIPS[n].includes(j)?' class="p"':''}></b>`).join('')}</i>`).join('')}</div></div>`;
function throwDice(el,v,dir,i,ms){const b=el.firstChild,[x,y]=SHOW[v],end=`rotateX(${x-0}deg) rotateY(${y}deg)`,tilt='rotateX(-14deg) rotateY(12deg) ';b.style.transform=tilt+end;if(calm||rush)return;
  b.animate([{transform:`${tilt}rotateX(${x+720+rnd(0,200)}deg) rotateY(${y+dir*900}deg)`},{transform:tilt+end}],{duration:ms+i*70,easing:'cubic-bezier(.16,.8,.3,1)'});
  el.animate([{transform:`translate(${-dir*90}px,-80px) scale(1.5)`,opacity:0},{transform:'translate(0,0) scale(1)',opacity:1,offset:.45},{transform:'translate(0,-16px)',offset:.62},{transform:'translate(0,0)',offset:.78},{transform:'translate(0,-5px)',offset:.88},{transform:'none'}],{duration:ms*.95+i*70,easing:'ease-out'})}
const half=(s,p)=>`<div class="fi ${s}" style="--c:${p.col}"><img src="${esc(p.img)}" alt="" style="--fx:${p.fx||50}%"><div class="ft"><b>${esc(p.name)}</b><span>${esc(p.land)}</span></div><em id="c${s}">${p.n}</em></div>`;
async function open(a,d,quick){
  rush=false;wake=[];on=true;const c=$('cine');c.className='on'+(quick?' quick':'');c.innerHTML=half('a',a)+half('d',d)+'<div class="mid"><div class="dr" id="da"></div><div class="cl" aria-hidden="true"><svg viewBox="0 0 64 64"><g fill="#ffe9a8" stroke="#2a1700" stroke-width="2" stroke-linejoin="round"><path id="s1" d="M10 6l6 1 26 30-5 5L8 13zM33 45l12-12 3 3-4 5 10 10-3 3-10-10-5 4z"/><path id="s2" d="M54 6l-6 1-26 30 5 5L56 13zM31 45L19 33l-3 3 4 5-10 10 3 3 10-10 5 4z"/></g></svg></div><div class="dr" id="dd"></div><p id="cfx"></p></div><div id="cwin" hidden></div>';
  const t=quick?300:520;
  if(!calm){c.querySelector('.fi.a').animate([{transform:'translateX(-110%)'},{transform:'translateX(3%)',offset:.72},{transform:'none'}],{duration:t,easing:'cubic-bezier(.2,.9,.3,1)'});c.querySelector('.fi.d').animate([{transform:'translateX(110%)'},{transform:'translateX(-3%)',offset:.72},{transform:'none'}],{duration:t,easing:'cubic-bezier(.2,.9,.3,1)'});
    c.querySelector('.cl').animate([{transform:'scale(3.4) rotate(-40deg)',opacity:0},{transform:'scale(.85)',opacity:1,offset:.7},{transform:'none'}],{duration:t+120,easing:'ease-in'});}
  await wait(t+(quick?0:80));if(!on)return;bang();snd('clash');await wait(quick?80:220);
}
function bang(){if(calm)return;$('cine').animate([{filter:'brightness(2.1)'},{filter:'none'}],{duration:260});shakeC(7)}
function shakeC(p){if(!calm)$('cine').animate([0,1,-1,.6,-.4,0].map(q=>({transform:`translate(${q*p}px,${-q*p*.5}px)`})),{duration:260})}
/* r: engine result, n: armies before, cols, tie: attacker wins ties, sp: speed 1 = full */
async function roll(r,n,cols,label,sp){
  if(!on)return;const A0=$('da'),D0=$('dd'),ms=760*sp;A0.innerHTML=r.a.map(()=>cube(cols[0])).join('');D0.innerHTML=r.d.map(()=>cube(cols[1])).join('');$('cfx').textContent='';snd('dice',ms);
  [...A0.children].forEach((e,i)=>throwDice(e,Math.min(6,r.a[i]),1,i,ms));[...D0.children].forEach((e,i)=>throwDice(e,Math.min(6,r.d[i]),-1,i,ms));
  await wait(ms+120);if(!on)return;
  const m=Math.min(r.a.length,r.d.length),tie=r.fx.includes('ulti');
  if(label)$('cfx').textContent=label;
  for(let i=0;i<m;i++){const w=r.a[i]>r.d[i]||(tie&&r.a[i]===r.d[i]);(w?A0:D0).children[i].classList.add('win');(w?D0:A0).children[i].classList.add('out');if(sp>.6)await wait(190);if(!on)return}
  for(let i=m;i<r.a.length;i++)A0.children[i].classList.add('idle');for(let i=m;i<r.d.length;i++)D0.children[i].classList.add('idle');
  lose('a',n[0],r.la);lose('d',n[1],r.ld);if(r.la||r.ld)snd('hit');if(r.la||r.ld)shakeC(4+3*Math.max(r.la,r.ld));
  await wait(sp>.6?520:260);
}
function lose(s,n,k){const e=$('c'+s);if(!e)return;e.textContent=Math.max(0,n-k);if(!k)return;const f=e.parentNode;if(calm)return;
  f.animate([{filter:'brightness(3) saturate(0)'},{filter:'none'}],{duration:300});e.animate([{transform:'scale(1.7)'},{transform:'none'}],{duration:320});
  const t=document.createElement('u');t.textContent='−'+k;f.append(t);t.animate([{transform:'translateY(0) scale(.6)',opacity:0},{transform:'translateY(-14px) scale(1.25)',opacity:1,offset:.25},{transform:'translateY(-54px)',opacity:0}],{duration:900}).onfinish=()=>t.remove()}
async function end(won,title,sub,sp,good){ // good: is this good news for the player
  if(!on)return;const w=$('cwin'),c=$('cine');w.hidden=false;w.className=(good===undefined?won:good)?'w':'l';if(window.LHKSfx)window.LHKSfx.play(good===undefined?(won?'win':'lose'):good?'held':'lose');w.innerHTML=`<b>${esc(title)}</b><span>${esc(sub)}</span>`;c.classList.add(won?'aw':'dw');
  if(!calm)w.animate([{transform:'scaleX(0)',opacity:0},{transform:'scaleX(1.06)',opacity:1,offset:.7},{transform:'none'}],{duration:300,easing:'ease-out'});bang();await wait(sp>.6?1050:560);close()}
function close(){if(!on)return;on=false;wake.splice(0).forEach(f=>f());const c=$('cine');if(calm){c.className='';c.innerHTML='';return}c.classList.add('bye');setTimeout(()=>{if(!on){c.className='';c.innerHTML=''}},200)}

/* ribbon across the stage: turn change, whole kingdom, shard */
let rt;function ribbon(img,title,sub,col,ms){const r=$('ribbon');r.innerHTML=`<img src="${esc(img)}" alt=""><div><b>${esc(title)}</b>${sub?`<span>${esc(sub)}</span>`:''}</div>`;r.style.setProperty('--c',col);r.className='';void r.offsetWidth;r.className='on';clearTimeout(rt);rt=setTimeout(()=>r.className='off',ms||1300)}
addEventListener('DOMContentLoaded',()=>{});
window.LHKCine={open,roll,end,close,hurry,ribbon,get on(){return on}};

/* ten shards fly together to the First Heart */
window.LHKHeart=cols=>{const n=cols.length,R=90;return`<svg class="hs" viewBox="-70 -66 140 128" aria-hidden="true"><defs><clipPath id="hcl"><path d="M0 52C-66 6-62-38-36-50-18-57-4-47 0-32 4-47 18-57 36-50 62-38 66 6 0 52Z"/></clipPath></defs><g clip-path="url(#hcl)" class="hw">${cols.map((c,i)=>{const a=i/n*TAU,b=(i+1)/n*TAU,m=(a+b)/2,p=q=>`${(Math.cos(q)*R).toFixed(1)} ${(Math.sin(q)*R).toFixed(1)}`;return`<path d="M0 0L${p(a)}L${p(b)}Z" fill="${c}" stroke="#fff" stroke-width="1.4" style="--x:${(Math.cos(m)*120).toFixed(0)}px;--y:${(Math.sin(m)*120).toFixed(0)}px;animation-delay:${i*90}ms"/>`}).join('')}</g><path class="ho" d="M0 52C-66 6-62-38-36-50-18-57-4-47 0-32 4-47 18-57 36-50 62-38 66 6 0 52Z"/></svg>`};
})();
