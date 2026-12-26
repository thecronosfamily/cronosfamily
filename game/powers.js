/* Lionhearts Kingdoms – what happens on the map: marches, charges, conquests and the powers of the ten kings.
   Every effect gets c: {t, f, hit:[[land, change]], apply(), text(land, string, class)} and tells when it is over. */
(function(){
'use strict';
const W=window.LHKWorld,D=window.LHK_MAP,F=W.fx,rnd=(a,b)=>a+Math.random()*(b-a),lerp=(a,b,t)=>a+(b-a)*t;
const O=[1,.42,.10],Y=[1,.80,.35],V=[.70,.38,1],M=[1,.62,1],T=[.25,.95,.80],G=[.30,.95,.42],LG=[.78,1,.5],A=[1,.78,.28],B=[.22,.62,1],LB=[.72,.96,1],P=[1,.5,.76],LP=[1,.85,.92],I=[.62,.88,1],WH=[1,1,1];
/* pale colours need less light */
const soft=(c,k)=>{const l=c[0]*.3+c[1]*.55+c[2]*.15;return c.map(v=>v*Math.min(k,.62/l))};
const CRATER={x:424,y:655,z:92},at=i=>{const t=D.T[i];return{x:t.x,y:t.y,z:F.heightAt(t.x,t.y)}},wait=ms=>F.later(ms);
/* a line in the air that lives for a while; f(progress) gives the points */
function trail(ms,f,w,c,k,a){const o={u:0},g=r=>{const p=f(o.u);if(p&&p.length>1)r(p,w,c,q=>(a||1)*q*(o.u>.8?(1-o.u)*5:1),k===undefined?1:k)};F.ribs.push(g);return F.anim(ms,u=>{o.u=u;if(u>=1)F.ribs.splice(F.ribs.indexOf(g),1)})}
const part=(pts,u,len)=>{const n=pts.length-1,b=Math.min(1,u)*n,a=Math.max(0,(u-len))*n,o=[];for(let i=Math.floor(a);i<=Math.ceil(b)&&i<=n;i++)o.push(pts[i]);return o};
const say=(c,i)=>{(c.hit||[]).forEach(([l,v],j)=>{if(i===undefined||i===j)c.text(l,(v>0?'+':'−')+Math.abs(v),v>0?'up':'dn')})};
const seatOf=w=>window.LHKEngine.seat(w);

const POW={
  /* the volcano throws its fire over the whole map */
  async ignarok(c){const e=at(c.t);W.shake(.35);F.light(CRATER.x,CRATER.y,{z:130,r:190,c:[1.6,.6,.15],ms:900});F.burst(CRATER.x,CRATER.y,CRATER.z,46,{c:[O,Y,[1,.25,.05]],v:46,u0:120,u:320,g:-150,s:9,t:1.2,sw:20});F.burst(CRATER.x,CRATER.y,CRATER.z,9,{c:[[.20,.15,.16]],k:2,v:24,u0:40,u:110,g:0,s:38,t:1.6,gr:26,a:.8});
    await wait(180);const n=W.calm()?2:5,l=[];for(let j=0;j<n;j++){const b={x:e.x+(j?rnd(-34,34):0),y:e.y+(j?rnd(-22,22):0)},p=F.arc(Object.assign({up:40},CRATER),b,190+rnd(0,70),30);
      l.push(wait(j*85).then(()=>{let q=0;const ms=520;F.anim(ms,u=>{const i=Math.min(p.length-1,Math.floor(Math.pow(u,1.35)*(p.length-1)));if(u-q>.05){q=u;const v=p[i];F.burst(v[0],v[1],v[2],2,{c:[O,Y],v:10,u:14,g:-10,s:j?11:17,t:.45});F.burst(v[0],v[1],v[2],1,{c:[[.16,.12,.13]],k:2,v:6,u:10,g:8,s:20,t:.9,a:.7,gr:14})}});return trail(ms,u=>part(p,Math.pow(u,1.35),.34),j?7:12,j?O:Y,1)}).then(()=>{F.burst(b.x,b.y,e.z+4,j?12:30,{c:[O,Y,[1,.2,.05]],v:120,u0:30,u:170,g:-240,s:8,t:.8});F.ring(b.x,b.y,{z:e.z+2,r:j?46:105,c:O,ms:460});if(!j){c.boom&&c.boom();c.apply();say(c);W.flash(c.t,[1,.5,.15],1);W.burn(c.t,1);W.shake(.75);F.light(b.x,b.y,{z:60,r:200,c:[1.7,.7,.2],ms:900})}}))}
    await Promise.all(l);await wait(420)},
  /* a ray from the citadel, then lightning to the neighbours */
  async zeravex(c){const s=at(seatOf('zeravex')),e=at(c.t),a=[s.x,s.y,s.z+66],b=[e.x,e.y,e.z+4];F.light(s.x,s.y,{z:90,r:130,c:[1.1,.5,1.5],ms:900});F.burst(s.x,s.y,s.z+66,20,{c:[M,V],v:30,u:30,g:0,s:8,t:.5,dr:1.5});await wait(160);W.shake(.55);
    const beam=(ms,w)=>{const o={u:0},g=r=>{const u=Math.min(1,o.u*5),q=[lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2],b[2],u)],f=o.u>.75?(1-o.u)*4:1;r([a,q],w*3.2,V,.42*f,1);r([a,q],w*(1+.25*Math.sin(o.u*90)),M,.95*f,1);r([a,q],w*.35,WH,f,1);if(u>=1&&Math.random()<.8)F.burst(b[0],b[1],b[2],3,{c:[M,WH,V],k:1,v0:60,v:210,u:120,g:-120,s:11,t:.4})};F.ribs.push(g);return F.anim(ms,x=>{o.u=x;if(x>=1)F.ribs.splice(F.ribs.indexOf(g),1)})};
    const z=beam(720,11);await wait(150);c.boom&&c.boom();c.apply();say(c,0);W.flash(c.t,[1,.55,1],1);F.ring(e.x,e.y,{z:e.z+3,r:95,c:V,ms:520});F.light(e.x,e.y,{z:70,r:180,c:[1.2,.5,1.6],ms:800});
    (c.hit||[]).slice(1).forEach(([l],j)=>wait(140+j*110).then(()=>{const n=at(l);const g=r=>{for(let i=0;i<2;i++)r(F.bolt([e.x,e.y,e.z+16],[n.x,n.y,n.z+8],22),i?3:7,i?WH:V,.95,1)};F.ribs.push(g);wait(260).then(()=>F.ribs.splice(F.ribs.indexOf(g),1));say(c,j+1);W.flash(l,[1,.55,1],.85);F.burst(n.x,n.y,n.z+8,16,{c:[M,WH],k:1,v:140,u:110,g:-160,s:9,t:.5})}));await z;await wait(260)},
  /* the northern lights come down and stay */
  async auron(c){const e=at(c.t);F.light(e.x,e.y,{z:110,r:210,c:[.3,1.2,1],ms:1100});for(let j=0;j<3;j++){const y=e.y-22+j*20,o=[];for(let i=0;i<=20;i++)o.push([e.x-70+i*7,y+Math.sin(i*.7+j)*8,0]);wait(j*90).then(()=>trail(760,u=>o.map((p,i)=>[p[0],p[1],e.z+150*(1-u)+Math.sin(i*.8+u*8)*8]),16,j%2?V:T,1,.75))}
    F.burst(e.x,e.y,e.z+120,30,{c:[T,V,WH],r:60,v:12,u0:-120,u:-60,g:0,s:5,t:1});await wait(300);c.boom&&c.boom();c.apply();W.flash(c.t,T,.8);F.ring(e.x,e.y,{z:e.z+2,r:86,c:T,ms:620});await wait(620)},
  /* roots run from land to land and break into leaf */
  async sylvarion(c){const e=at(c.t);F.light(e.x,e.y,{z:80,r:200,c:[.4,1.3,.5],ms:1200});const grow=l=>{const n=at(l);W.flash(l,G,.8);F.ring(n.x,n.y,{z:n.z+2,r:72,c:G,ms:600});F.burst(n.x,n.y,n.z+4,16,{c:[G,LG,[.15,.7,.35]],k:4,r:26,v:36,u0:50,u:150,g:-46,s:8,t:1.3,sp:2,sw:40});F.burst(n.x,n.y,n.z+4,8,{c:[LG],r:24,v:14,u0:30,u:80,g:0,s:5,t:1.1})};
    grow(c.t);await wait(130);c.boom&&c.boom();c.apply();say(c,0);await Promise.all((c.hit||[]).slice(1).map(([l],j)=>wait(60+j*70).then(async()=>{const n=at(l),o=[];for(let i=0;i<=14;i++){const u=i/14;o.push([lerp(e.x,n.x,u)+Math.sin(u*9+l)*7*Math.sin(u*3.1),lerp(e.y,n.y,u),lerp(e.z,n.z,u)+5])}trail(620,u=>part(o,u*1.7,1),5,LG,1,.95);await wait(260);say(c,j+1);grow(l)})));await wait(480)},
  /* diamond closes around the pack of the Lion */
  async adamantis(c){const e=at(c.t),n=W.calm()?6:16;F.light(e.x,e.y,{z:80,r:180,c:[1,1.15,1.4],ms:1000});const o={u:0},g=r=>{for(let i=0;i<n;i++){const a=i/n*6.283+o.u*5,q=Math.pow(1-Math.min(1,o.u*1.25),1.6),d=22+120*q,x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d*.7,z=e.z+20+60*q+Math.sin(a*3)*8;r([[x-Math.cos(a)*9,y-Math.sin(a)*7,z-6],[x,y,z+9]],7,i%3?LB:WH,.95*(o.u>.85?(1-o.u)*6.6:1),1)}};F.ribs.push(g);const p=F.anim(760,u=>{o.u=u;if(u>=1)F.ribs.splice(F.ribs.indexOf(g),1)});
    await wait(560);c.boom&&c.boom();c.apply();W.flash(c.t,WH,1);F.ring(e.x,e.y,{z:e.z+2,r:80,c:LB,ms:460});F.burst(e.x,e.y,e.z+20,26,{c:[WH,LB,[1,.88,1]],k:3,v:90,u0:30,u:120,g:-140,s:8,t:.8,sp:3});await p;await wait(320)},
  /* gold light falls on the land */
  async aurelius(c){const e=at(c.t),d={x:e.x,y:e.y,z:e.z+2,r:20,c:A,k:2,w:0,a:0,p:0};F.discs.push(d);F.light(e.x,e.y,{z:120,r:230,c:[1.15,.78,.28],ms:1300,hold:.4});F.anim(1200,u=>{d.r=40+80*Math.min(1,u*3);d.a=1.25*Math.min(1,u*5)*(u>.6?(1-u)*2.5:1);if(u>=1)F.discs.splice(F.discs.indexOf(d),1)});
    for(let j=0;j<5;j++){const x=e.x+(j-2)*15;wait(j*50).then(()=>trail(900,u=>[[x+16,e.y,e.z+260],[x,e.y,e.z+260-256*Math.min(1,u*3.2)]],j===2?20:12,A,1,.55))}await wait(260);c.boom&&c.boom();c.apply();say(c);W.flash(c.t,A,.9);F.ring(e.x,e.y,{z:e.z+2,r:90,c:A,ms:560});F.burst(e.x,e.y,e.z+4,30,{c:[A,[1,.95,.7]],k:5,r:34,v:16,u0:30,u:110,g:-10,s:8,t:1.3});await wait(760)},
  /* the tide lifts a pack and sets it down elsewhere */
  async maremor(c){const from=c.f===undefined?seatOf('maremor'):c.f,a=at(from),b=at(c.t),h=40+Math.hypot(a.x-b.x,a.y-b.y)*.20,wet=(q,n)=>{F.burst(q.x,q.y,q.z+4,n,{c:[LB,B,WH],v:96,u0:60,u:180,g:-300,s:7,t:.8});F.ring(q.x,q.y,{z:q.z+2,r:84,c:B,ms:560});F.light(q.x,q.y,{z:60,r:150,c:[.4,.9,1.4],ms:700})};
    wet(a,26);W.flash(from,B,.8);const l=[];for(let j=0;j<5;j++){const o=(j-2)*9,p=F.arc({x:a.x+o,y:a.y+Math.abs(o)*.4},{x:b.x+o*.6,y:b.y},h+(j%2)*10,34);let q=0;l.push(wait(60+j*24).then(()=>{if(j===2)F.anim(700,u=>{if(u-q>.05){q=u;const v=p[Math.floor(u*33)];F.burst(v[0],v[1],v[2],4,{c:[LB,WH,B],v:26,u:20,g:-160,s:6,t:.6})}});return trail(700,u=>part(p,u,.42),j===2?17:10,j%2?LB:B,1,.85)}))}
    await wait(690);c.boom&&c.boom();c.apply();say(c);wet(b,34);W.flash(c.t,B,1);(c.hit||[]).slice(1).forEach(([l])=>{wet(at(l),20);W.flash(l,B,.9)});W.shake(.25);await Promise.all(l);await wait(330)},
  /* petals, and nobody is angry any more */
  async amorin(c){const s=at(seatOf('amorin')),e=at(c.t),p=F.arc(Object.assign({up:20},s),e,70+Math.hypot(s.x-e.x,s.y-e.y)*.2,32);let q=0;F.light(e.x,e.y,{z:90,r:200,c:[1.4,.6,1],ms:1400,hold:.4});F.anim(620,u=>{if(u-q>.03){q=u;const v=p[Math.floor(u*31)];F.burst(v[0],v[1],v[2],5,{c:[P,LP,[1,.7,.85]],k:4,r:8,v:26,u:22,g:-20,s:7,t:1.2,sp:4,sw:40})}});trail(620,u=>part(p,u,.3),8,P,1,.7);
    await wait(600);c.boom&&c.boom();c.apply();W.flash(c.t,P,.9);F.ring(e.x,e.y,{z:e.z+2,r:90,c:P,ms:700});F.burst(e.x,e.y,e.z+50,44,{c:[P,LP,[1,.7,.85]],k:4,r:52,v:26,u0:-20,u:50,g:-34,s:8,t:1.8,sp:4,sw:46});await wait(760)},
  /* frost creeps over the land */
  async glacior(c){const e=at(c.t);F.light(e.x,e.y,{z:90,r:200,c:[.7,1.1,1.5],ms:1100});F.burst(e.x,e.y,e.z+90,40,{c:[WH,I],r:70,v:50,u0:-130,u:-60,g:-20,s:5,t:.9,sw:60});for(let j=0;j<7;j++){const a=j/7*6.283,x=e.x+Math.cos(a)*62,y=e.y+Math.sin(a)*44;trail(560,u=>part([[x,y,e.z+4],[lerp(x,e.x,.35)+rnd(-3,3),lerp(y,e.y,.35),e.z+6],[lerp(x,e.x,.7),lerp(y,e.y,.7)+rnd(-3,3),e.z+7],[e.x,e.y,e.z+8]],u*1.5,.9),6,LB,1,.9)}
    await wait(330);c.boom&&c.boom();c.apply();say(c);W.flash(c.t,I,1);F.ring(e.x,e.y,{z:e.z+2,r:92,c:I,ms:560});F.burst(e.x,e.y,e.z+6,22,{c:[WH,LB],k:3,r:40,v:26,u0:40,u:120,g:-190,s:10,t:.8,sp:2});W.shake(.2);await wait(660)},
  /* two gates open: one where the pack stands, one where it falls on the enemy */
  async nyxar(c){const a=c.f===undefined?null:at(c.f),b=at(c.t),gate=(e,ms,r)=>{const d={x:e.x,y:e.y,z:e.z+16,r:4,c:V,k:1,w:0,a:1,p:0};F.discs.push(d);let q=0;F.light(e.x,e.y,{z:80,r:190,c:[.9,.35,1.5],ms:ms,hold:.6});return F.anim(ms,u=>{d.r=r*Math.min(1,u*4)*(u>.82?(1-u)/.18:1)+2;if(u-q>.04&&u<.8){q=u;for(let i=0;i<4;i++){const g=rnd(0,6.283),x=e.x+Math.cos(g)*r*1.2,y=e.y+Math.sin(g)*r*1.2;F.parts.push({x,y,z:e.z+20+rnd(0,26),vx:-Math.cos(g)*r*1.7-Math.sin(g)*r*1.5,vy:-Math.sin(g)*r*1.7+Math.cos(g)*r*1.5,vz:-8,g:0,dr:.1,l:0,t:.55,s:rnd(4,9),c:Math.random()<.5?M:V,a:1,k:0,ro:0,vr:0,gr:-4,sw:0,del:0})}}if(u>=1)F.discs.splice(F.discs.indexOf(d),1)})};
    if(a){gate(a,900,62);W.flash(c.f,V,.7);await wait(260)}const g=gate(b,c.long?1500:1050,74);W.flash(c.t,V,.8);W.shake(.35);await wait(420);c.boom&&c.boom();if(c.early)return g;c.apply();say(c);await g;await wait(160)}
};
const MAP={
  /* warriors join a land */
  put(i,c,n){const e=at(i);F.ring(e.x,e.y,{z:e.z+2,r:52,c,ms:420});F.burst(e.x,e.y,e.z+30,Math.min(16,5+n*2),{c:[c,WH],k:0,r:16,v:18,u0:-60,u:10,g:-160,s:5,t:.5});W.flash(i,c,.45)},
  /* a pack walks to the land next door */
  async march(f,t,c){const a=at(f),b=at(t),p=F.arc(a,b,20+Math.hypot(a.x-b.x,a.y-b.y)*.10,24);F.burst(a.x,a.y,a.z+3,8,{c:[[.62,.55,.45]],k:2,v:26,u:14,g:0,s:16,t:.7,gr:14,a:.6});const l=[];for(let j=0;j<3;j++)l.push(wait(j*50).then(()=>trail(420,u=>part(p.map(v=>[v[0]+(j-1)*6,v[1]+(j-1)*3,v[2]]),u,.38),6,j===1?WH:c,1,.9)));await wait(400);F.ring(b.x,b.y,{z:b.z+2,r:56,c,ms:420})},
  /* a pack storms the land next door */
  async charge(f,t,c,big){const a=at(f),b=at(t),h=30+Math.hypot(a.x-b.x,a.y-b.y)*.16,l=[],n=W.calm()?2:5;F.burst(a.x,a.y,a.z+3,12,{c:[[.55,.48,.42]],k:2,v:40,u:20,g:0,s:18,t:.7,gr:18,a:.65});for(let j=0;j<n;j++){const o=(j-(n-1)/2)*8,p=F.arc({x:a.x+o,y:a.y+o*.4},{x:b.x+o*.4,y:b.y},h+rnd(-8,14),24);l.push(wait(j*22).then(()=>trail(330,u=>part(p,Math.pow(u,1.3),.4),j%2?6:10,j%2?WH:c,1,.95)))}
    await wait(325);W.shake(big?.6:.32);F.light(b.x,b.y,{z:50,r:150,c:c.map(v=>v*1.5),ms:480});F.burst(b.x,b.y,b.z+10,26,{c:[c,WH,Y],k:1,v0:40,v:190,u0:10,u:130,g:-190,s:11,t:.5});F.burst(b.x,b.y,b.z+6,7,{c:[[.45,.40,.38]],k:2,v:46,u:26,g:0,s:22,t:.8,gr:22,a:.6});F.ring(b.x,b.y,{z:b.z+2,r:74,c,ms:400})},
  /* the land changes hands: light runs over it, the banner rises */
  won(f,t,old,c,throne){const e=at(t);W.wave(t,f,old);F.ring(e.x,e.y,{z:e.z+2,r:throne?150:92,c,ms:throne?900:620});if(throne){W.shake(.5);F.light(e.x,e.y,{z:130,r:240,c:soft(c,1.15).map(v=>v*.8),ms:1500,hold:.2});W.warp(e.x,e.y,{z:e.z,r:.34,a:.020,ms:700});for(let j=0;j<2;j++)trail(1100,u=>[[e.x,e.y,e.z],[e.x,e.y,e.z+320*Math.min(1,u*3)]],j?10:34,j?WH:c,1,j?.9:.5);F.burst(e.x,e.y,e.z+6,44,{c:[c,WH,A],k:5,r:20,v:80,u0:60,u:240,g:-90,s:9,t:1.5})}else F.burst(e.x,e.y,e.z+4,16,{c:[c,WH],r:18,v:60,u0:30,u:120,g:-120,s:6,t:.9})},
  /* the defenders stand */
  held(t,c){const e=at(t),d={x:e.x,y:e.y,z:e.z-2,r:18,c,a:0};F.domes.push(d);F.anim(620,u=>{d.r=30+30*Math.min(1,u*3);d.a=.9*(u<.2?u*5:1-(u-.2)/.8);if(u>=1)F.domes.splice(F.domes.indexOf(d),1)});W.flash(t,c,.5)},
  /* the heart over land i breaks: list [[land, colour]], every piece flies to its throne */
  shatter(i,list,up){const e=at(i),z=e.z+(up||130);W.shake(.5);W.warp(e.x,e.y,{z,r:.55,a:.036,ms:900});F.light(e.x,e.y,{z:170,r:420,c:[1.7,1.45,1.2],ms:1300});F.burst(e.x,e.y,z,W.calm()?16:80,{c:[WH,A,M,LB,P],k:3,v:210,u0:-70,u:240,g:-170,s:13,t:1.3,sp:4});F.burst(e.x,e.y,z,40,{c:[WH,A],k:5,v:150,u0:-40,u:160,g:-60,s:12,t:1.2});F.ring(e.x,e.y,{z:e.z+4,r:260,c:A,ms:1100});
    return Promise.all(list.map(([l,c],j)=>wait(90+j*70).then(()=>{const b=at(l),q=F.arc({x:e.x,y:e.y,up:up||130},b,90+Math.hypot(e.x-b.x,e.y-b.y)*.16,34);let u0=0;F.anim(980,u=>{if(u-u0>.05){u0=u;const v=q[Math.min(34,Math.floor(Math.pow(u,1.2)*34))];F.burst(v[0],v[1],v[2],2,{c:[c,WH],k:5,v:16,u:20,g:-20,s:8,t:.7})}});return trail(980,u=>part(q,Math.pow(u,1.2),.32),11,c,1)}).then(()=>{const b=at(l);F.ring(b.x,b.y,{z:b.z+3,r:92,c,ms:640});F.burst(b.x,b.y,b.z+16,18,{c:[c,WH],k:5,v:60,u0:30,u:130,g:-90,s:8,t:.9});F.light(b.x,b.y,{z:70,r:140,c:soft(c,.8),ms:900});W.flash(l,c,.42)})))},
  /* light from the thrones meets over land i and beats like a heart. Gives back a function that ends it */
  unite(i,list,up){const e=at(i),z=e.z+(up||150),t0=W.time(),L=list.map(([l,c],j)=>{const b=at(l);return{c,j,p:F.arc({x:b.x,y:b.y,up:14},{x:e.x,y:e.y,up:up||150},60+Math.hypot(e.x-b.x,e.y-b.y)*.10,22)}}),beat=t=>{const q=(t*.72)%1;return Math.exp(-q*8)+.7*Math.exp(-Math.abs(q-.24)*13)};
    const g=r=>{const t=W.time()-t0;for(const o of L){const u=Math.max(0,Math.min(1,(t-o.j*.12)/1.1));if(u<=0)continue;const k=(.34+.5*beat(t-.12))*(u<1?1:1);r(part(o.p,u,1),7,o.c,q=>k*(.35+.65*q),1);r(part(o.p,(t*.55+o.j*.17)%1.3,.16),9,WH,q=>.8*u*q,1)}};F.ribs.push(g);let on=true,n=0;
    (async()=>{await wait(1300);while(on){F.burst(e.x,e.y,z,n?10:30,{c:[WH,A,M,LB,P],k:5,v:n?60:170,u0:-20,u:n?70:170,g:-30,s:10,t:1.3});n++;await wait(1390)}})();return()=>{on=false;const k=F.ribs.indexOf(g);if(k>=0)F.ribs.splice(k,1)}},
  crown(i,c){const e=at(i);F.ring(e.x,e.y,{z:e.z+2,r:130,c,ms:900});F.burst(e.x,e.y,e.z+30,30,{c:[c,WH],k:5,r:22,v:60,u0:40,u:160,g:-60,s:8,t:1.4})},
  /* a kingdom is whole */
  realm(list,c){list.forEach((i,j)=>wait(j*90).then(()=>{const e=at(i);W.flash(i,c,1);F.ring(e.x,e.y,{z:e.z+2,r:86,c,ms:760});F.burst(e.x,e.y,e.z+6,14,{c:[c,WH],k:5,r:26,v:26,u0:40,u:140,g:-50,s:7,t:1.2})}));return wait(500+list.length*90)}
};
window.LHKPowers=Object.assign({power:(w,c)=>POW[w](c),wait,at},MAP);
})();
