/* Lionhearts Kingdoms – a battle: both packs, the disc of dice between them, one roll after the other.
   The dice live in dice.js, the rules in engine.js. This file only leads through what happened. */
(function(){
'use strict';
const W=window.LHKWorld,D=window.LHKDice,S=D.S,F=W.fx,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),io=t=>{t=cl(t);return t*t*(3-2*t)},esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),css=c=>`rgb(${c.map(v=>Math.round(v*255)).join()})`;
let root=null,on=false,id=0,o=null,wide=false,fast=false,asked=null,wake=[],n={a:0,d:0};
const $=s=>root.querySelector(s),calm=()=>W.calm(),play=(k,x)=>window.LHKSfx.play(k,x);
/* waits that a tap can end */
const wait=ms=>new Promise(r=>{let t=0;const f=()=>{clearTimeout(t);wake=wake.filter(x=>x!==f);r()};t=setTimeout(f,fast?Math.min(ms,60):ms);wake.push(f)});
const panel=(k,x)=>`<div class="dp ${k}" style="--c:${css(x.col)}"><div class="pi"><img src="${esc(x.img)}" alt=""${x.flip?' class="fl"':''}${x.at?` style="${x.at}"`:''}></div><div class="nm"><b>${esc(x.name)}</b><span>${esc(x.land)}</span><div class="cs">${(x.chips||[]).map(c=>`<i>${esc(c)}</i>`).join('')}</div></div><div class="ct"><b>${x.n}</b></div></div>`;
function layout(){const w=innerWidth,h=innerHeight;wide=w>h*1.02;root.classList.toggle('wide',wide);const a=$('.dp.a').getBoundingClientRect(),d=$('.dp.d').getBoundingClientRect(),b=$('.db').offsetHeight;
  S.wide=wide;S.box=wide?{x:a.width-14,y:4,w:w-a.width-d.width+28,h:h-Math.max(56,b*.78)}:{x:0,y:d.height-16,w,h:h-d.height-a.height-b+20}}
const count=(k,v)=>{const e=$('.dp.'+k+' .ct b');if(+e.textContent===v)return;const dn=v<+e.textContent;e.textContent=v;e.classList.remove('dn','up');void e.offsetWidth;e.classList.add(dn?'dn':'up')};
const caption=(t,c)=>{const e=$('.cp');e.className='cp';void e.offsetWidth;e.innerHTML=t;e.classList.add('on');if(c)e.classList.add(c)};
const chip=(k,t)=>{const e=document.createElement('i');e.className='nw';e.textContent=t;$('.dp.'+k+' .cs').append(e)};
/* x: a, d {img, name, land, n, col, chips}, frame [lands], key */
async function open(x){
  const me=++id;o=x;on=true;fast=false;n={a:x.a.n,d:x.d.n};root.className='';root.innerHTML=panel('d',x.d)+`<p class="cp" aria-live="polite"></p><div class="tg2"></div><div class="wd"><b></b><span></span></div>`+panel('a',x.a)+`<div class="db"><p>${esc(x.hint||'')}</p></div>`;root.hidden=false;document.body.classList.add('duel');
  layout();const b=S.box,H=innerHeight,w=innerWidth;W.inset({t:b.y,b:H-b.y-b.h,l:b.x,r:w-b.x-b.w});D.open({ca:x.a.col,cd:x.d.col,box:S.box,wide});
  const fr=W.frame(x.frame,70,330,560);W.fly(fr,calm()?0:560);void root.offsetWidth;root.classList.add('in');play('duel');
  await F.anim(calm()?1:560,u=>{if(!on||id!==me)return;S.blur=io(u*1.2);S.open=io(cl((u-.18)/.82))});if(id===me&&on)S.still=true}
const pips=v=>`<em>${v}</em>`;
/* one roll of the rules. t: words, rate: speed */
async function roll(r,t,rate){
  const me=id,on_=()=>on&&id===me;if(!on_())return;fast=false;const q=$('.tg2');q.innerHTML='';$('.cp').className='cp';
  if(r.pre){chip('d',t.fx('loaded')+' −'+r.pre);n.d-=r.pre;D.spark([0,3.5,1],50,[1,.62,.2],16,{s:.8});D.impact(0,3.5,1.6,[1,.55,.15]);S.shake=.9;play('hit');count('d',n.d);await wait(620);if(!on_())return}
  const chips=l=>r.fx.filter(f=>l.includes(f)).forEach(f=>chip(t.side(f),t.fx(f)+(f==='crobinhood'&&r.re?' '+r.re[0]+' → '+r.re[1]:'')));chips(['caw','mery','ultdeg','ulton']);
  const m=r.w.length,lostA=r.w.filter(x=>!x).length,safeA=lostA-r.la,safeD=m-lostA-r.ld;let sa=safeA,sd=safeD;const safe=r.w.map(w=>w?sd-->0:sa-->0),v=(i,k)=>k?r.d[i]+(i?0:r.bd):r.a[i]+(i?0:r.ba),txt=(i,k)=>{const b=i?0:k?r.bd:r.ba,x=k?r.d[i]:r.a[i];return b?pips(x)+'<s>+'+b+'</s>':pips(x)};
  const after=i=>{if(!safe[i])r.w[i]?n.d--:n.a--;count('a',n.a);count('d',n.d)};
  const line=i=>{const w=r.w[i],eq=v(i,0)===v(i,1),A=txt(i,0),B=txt(i,1);caption(w?eq?t.tieA(A,B):t.beat(A,B):eq?t.tie(A,B):t.hold(A,B),w?'a':'d')};
  if(calm()){D.place(r);for(let i=0;i<m;i++){line(i);after(i);await wait(900);if(!on_())return}return}
  let last=0;play('cast');const p=D.throw(r,{rate,bonus:!!(r.ba||r.bd),safe,on(k,x){if(!on_())return;
    if(k==='hit'){const z=performance.now();if(z-last>34&&x.v>.12){last=z;play('tick',{v:cl(.25+x.v),r:.86+Math.random()*.34})}}
    else if(k==='rise'){play('rise');chips(['crobinhood','kult'])}
    else if(k==='bonus'){const d=S.dice.filter(y=>y.j===0&&(y.s?r.bd:r.ba));q.innerHTML='';d.forEach(y=>{const e=document.createElement('b');e.className=y.s?'d':'a';e.textContent='+'+(y.s?r.bd:r.ba);e.d=y;q.append(e)});tags();}
    else if(k==='pair')line(x.i);
    else if(k==='clash'){if(x.i===m-1)chips(['obsidian','armor','crobone','ulti']);after(x.i);play(x.safe?'parry':'shatter');if(navigator.vibrate&&t.buzz)navigator.vibrate(x.safe?12:28)}}});
  await p;if(on_())await wait(120)}
/* buttons: [[id, label, class]] */
function ask(list,info){fast=false;if(info)caption(info);return new Promise(r=>{const e=$('.db');e.innerHTML=list.map(([k,t,c])=>`<button type="button" class="${c}" data-b="${k}">${t}</button>`).join('');e.classList.add('on');asked=k=>{asked=null;e.classList.remove('on');e.innerHTML=k==='gone'?'':`<p>${esc(o&&o.hint||'')}</p>`;r(k)};const g=e.querySelector('.go');if(g&&matchMedia('(hover:hover)').matches)g.focus({preventScroll:true})})}
/* the last blow. w: attacker won, good for the player */
async function end(x){
  const me=id;if(!on)return;fast=false;$('.cp').className='cp';$('.tg2').innerHTML='';const e=$('.wd');e.querySelector('b').textContent=x.word;e.querySelector('span').textContent=x.sub||'';e.classList.toggle('good',!!x.good);e.classList.toggle('bad',!x.good);e.classList.toggle('long',x.word.length>9);
  D.blow(x.win?1:-1);if(!calm())W.warp((S.box.x+S.box.w/2),(S.box.y+S.box.h/2),{s:true,r:.5,a:.034,ms:760});S.dice.forEach(d=>{const lose=x.win?d.s:!d.s;if(lose&&!d.dead&&!calm()){d.dead=true;d.a=0;D.spark(d.p,30,d.c,12)}});
  $('.dp.'+(x.win?'d':'a')).classList.add('out');$('.dp.'+(x.win?'a':'d')).classList.add('win');e.classList.add('on');if(x.sound)x.sound();
  const u=F.anim(420,k=>{if(on&&id===me)S.dice.forEach(d=>{if(!d.dead){d.a=1-k;d.k=1.24*(1-k*.4)}})});await wait(calm()?1000:x.ms||1500);await u}
async function close(){if(!on)return;const me=id;on=false;if(asked){const f=asked;asked=null;f('gone')}root.classList.remove('in');root.classList.add('off');document.body.classList.remove('duel');S.still=false;S.run=null;S.dice=[];
  await F.anim(calm()?1:300,u=>{if(id===me){S.open=1-io(u*1.3);S.blur=1-io(u)}});if(id===me){D.close();root.hidden=true;root.innerHTML=''}}
/* leave at once */
function stop(){id++;on=false;if(asked){const f=asked;asked=null;f('gone')}wake.slice().forEach(f=>f());if(root){root.hidden=true;root.innerHTML='';root.className=''}document.body.classList.remove('duel');D.close()}
/* a tap makes it quicker */
function skip(){if(!on)return;fast=true;if(S.run)S.rate=7;wake.slice().forEach(f=>f())}
function init(e){root=e;root.addEventListener('click',x=>{const b=x.target.closest('[data-b]');if(b){if(asked)asked(b.dataset.b);return}if(!asked)skip()});
  addEventListener('resize',()=>{if(on)requestAnimationFrame(()=>{if(on){S.still=false;layout();setTimeout(()=>{if(on)S.still=true},400)}})});
  const f=W.after;W.after=()=>{f&&f();if(on&&root&&!root.hidden)tags()}}
/* the +1 follows its die */
function tags(){root.querySelectorAll('.tg2 b').forEach(b=>{const d=b.d;if(d.dead){b.remove();return}const p=D.project([d.p[0],d.p[1],d.p[2]+1]);b.style.transform=`translate3d(${(p.x+(p.k*.95)).toFixed(1)}px,${(p.y-p.k*1.25).toFixed(1)}px,0)`})}
window.LHKDuel={init,chip,open,say:t=>caption(t),roll,ask,end,close,stop,skip,get on(){return on},get asking(){return!!asked},get key(){return o&&o.key},set key(k){if(o)o.key=k},layout};
})();
