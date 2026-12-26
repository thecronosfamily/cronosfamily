/* Lionhearts Kingdoms – screens, touch and turn flow. Rules live in engine.js, words in texts.js, the map in world.js. */
(function(){
'use strict';
const D=window.LHK_MAP,E=window.LHKEngine,KG=window.LHK_KINGS,TX=window.LHK_TEXT,W=window.LHKWorld,S=window.LHKScene,F=window.LHKPowers,DU=window.LHKDuel,Sfx=window.LHKSfx;
E.setMap({T:D.T,K:D.K});
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const mem={},store={get(k,d){try{const v=localStorage.getItem(k);if(v!==null)return JSON.parse(v)??d}catch(e){}return k in mem?mem[k]:d},set(k,v){mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){delete mem[k];try{localStorage.removeItem(k)}catch(e){}}};
/* kings by name */
const KB={},ORDER=['ignarok','nyxar','aurelius','sylvarion','zeravex','maremor','auron','adamantis','amorin','glacior'],TOK=['nyxar','aurelius','sylvarion','ignarok','maremor','glacior','auron','adamantis','zeravex','amorin'];
for(const k in KG){const a=KG[k];KB[a[0]]={k,name:a[1].replace('Captain ',''),title:a[2],no:a[3],text:{en:a[4],de:a[5],fr:a[6],es:a[7]},c:S.KING[a[0]].c,i:TOK.indexOf(a[0])}}
const HEX=['#f7c23d','#ff5a48','#4d97ff','#b872ff'],css=c=>`rgb(${c.map(v=>Math.round(v*255)).join()})`,kimg=w=>`b-${w}.webp`,rimg=i=>`r${i+1}.webp`,ktok=w=>`k-${w}.webp`,kcol=w=>css(KB[w].c);
const kingdom=k=>D.K[k].name.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()),land=i=>D.T[i].n;
const LANGS={en:'English',de:'Deutsch',fr:'Français',es:'Español'};
let lang=store.get('lhk-lang','en'),cine=store.get('lhk-cine2',true)!==false;
if(!LANGS[lang])lang='en';
const L=()=>TX[lang];
const cfg=Object.assign({home:'ignarok',num:2,mode:'sudden',lvl:'easy',rar:'common',tat:'none'},store.get('lhk2-setup',{}));
if(!KB[cfg.home]||cfg.home==='glacior')cfg.home='ignarok';if(![1,2,3].includes(cfg.num))cfg.num=2;if(!E.MODES.includes(cfg.mode))cfg.mode='sudden';
const LIVE=/(^|\.)thecronosfamily\.com$/.test(location.hostname)||/(^|\.)github\.io$/.test(location.hostname);
let view='boot',page='',G=null,V=null,U={m:'idle'},run=0,busy=false,fast=false,seen=null; // the match, what the map shows, what the player is doing
const tall=()=>innerHeight>innerWidth*1.02;

/* ---------- the Lion ---------- */
let lions=null,lionId=store.get('lhk-lion',0),addr=null,wmsg=null; // wmsg: what the wallet has to say, in the language of the moment
const wsay=()=>wmsg?wmsg():'';
const lion=()=>{const l=lions&&lions.find(x=>x.id===lionId);return l?{id:l.id,image:l.image||'lion.jpg',rar:l.rar,tat:l.tat,staked:l.staked,incomplete:l.incomplete}:{id:0,image:'lion.jpg',rar:LIVE?'common':cfg.rar,tat:LIVE?'none':cfg.tat}};
const lname=l=>l.id?L().lionNo(l.id):L().basic;
function lionCard(l){const n=E.RARITY[l.rar];return`<div class="lc" data-r="${l.rar}"><div><img src="${esc(l.image)}" alt=""></div><div><h3>${esc(lname(l))}</h3><div class="bo"><b>${L().r[l.rar]}${l.staked?', '+L().staked:''}</b><span>${L().atStart(n)}</span></div><div class="bo t"><b>${L().t[l.tat][0]}</b><span>${L().t[l.tat][1]}</span></div></div></div>${l.incomplete?`<p>${L().wGuess}</p>`:''}`}
const lionRow=()=>lions&&lions.length>1?`<div class="ll">${lions.map(x=>`<button type="button" data-l="${x.id}" data-r="${x.rar}" aria-pressed="${x.id===lionId}" aria-label="${L().lionNo(x.id)}, ${L().r[x.rar]}, ${L().t[x.tat][0]}"><img src="${esc(x.image||'lion.jpg')}" alt="" loading="lazy"></button>`).join('')}</div>`:'';
const tryRow=()=>LIVE||lions&&lions.length?'':`<details><summary class="lk" style="cursor:pointer;min-height:44px;display:flex;align-items:center;padding:0">${L().tryIt}</summary><div class="tg" style="margin:6px 0 12px">${Object.keys(L().r).map(r=>`<button type="button" data-rr="${r}" aria-pressed="${cfg.rar===r}">${L().r[r]}</button>`).join('')}</div><div class="tg">${Object.keys(L().t).map(t=>`<button type="button" data-tt="${t}" aria-pressed="${cfg.tat===t}">${L().t[t][0]}</button>`).join('')}</div></details>`;
async function loadLions(){if(!addr)return;const a=addr;wmsg=()=>L().wLoad;refresh();try{const r=await window.LHKWallet.lions(a);if(addr!==a)return;lions=r.list;if(!lions.some(l=>l.id===lionId))lionId=lions.length?lions[0].id:0;const s=lions.filter(l=>l.staked).length;const n=lions.length,k=r.stakedKnown;wmsg=()=>(n?L().wLions(n,s):L().wNone)+(k?'':' '+L().wNoStake)}catch(e){if(addr!==a)return;lions=null;wmsg=()=>L().wErr}refresh()}
async function wallet(){if(addr)return walletBox();try{const a=await window.LHKWallet.connect();if(a&&a!==addr){addr=a;loadLions()}}catch(e){const no=e.message==='nowallet';wmsg=e.code===4001?null:()=>no?L().wNo:L().wErr;if(wmsg)toast(wsay(),true);refresh()}}
function walletBox(){box(`<h2>${esc(addr.slice(0,6)+'…'+addr.slice(-4))}</h2><p>${wsay()}</p><div class="vs"><button type="button" class="ln sm" data-x="again">${L().reload}</button><button type="button" class="ln sm" data-x="off">${L().wOff}</button></div>`,{again:()=>{lions=null;loadLions()},off:()=>window.LHKWallet.disconnect()})}
const walletBtn=()=>`<button type="button" class="wl${addr?' in':''}" data-go="wallet">${addr?esc(addr.slice(0,6)+'…'+addr.slice(-4)):L().wallet}</button>`;
function startWallet(){if(!window.LHKWallet)return;window.LHKWallet.on(a=>{if(a===addr)return;addr=a||null;lions=null;wmsg=null;if(addr)loadLions();else refresh()})}

/* ---------- small things ---------- */
let tt=0;function toast(s,warn){const t=$('toast');t.textContent=s;t.className=(warn?'warn ':'')+'on';clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),Math.max(2200,s.length*62))}
const dlg=$('dlg');let dcb=null;
/* a dialog: html and what its buttons (data-x) do */
function box(html,acts,done){dlg.innerHTML=html;dcb=done||null;dlg.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{const f=acts&&acts[b.dataset.x];dcb=null;dlg.close();if(f)f();else if(done)done()});if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function unbox(){dcb=null;if(dlg.open)dlg.close()}
dlg.addEventListener('close',()=>{const f=dcb;dcb=null;if(f)f()});dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
const tell=s=>{$('say').textContent=s};
const play=(n,x)=>Sfx.play(n,x);

/* ---------- pages ---------- */
function go(v,p){lower();view=v;page=p||'';document.body.dataset.view=v;$('tip').hidden=true;W.drift(v==='home'||v==='page');if(v==='home'||v==='page'){U={m:'idle'};W.arrow(null)}refresh(true);insets();paint();
  /* back to the title: the camera glides up until the whole world lies below */
  if((v==='home'||v==='page')&&W.ok){const s=W.maxSpan()*.8;if(W.flying)W.flight(null,{d:1.7});if(Math.abs(Math.log(W.cam.s/s))>.12)W.fly({x:768,y:512,s},1700)}Sfx.music(v==='game')}
function refresh(fresh){const m=$('menu'),b=m.querySelector('.bd'),y=b&&!fresh?b.scrollTop:0,x=[...m.querySelectorAll('.kr,.ll')].map(e=>e.scrollLeft),a=!fresh&&document.activeElement&&m.contains(document.activeElement)?key(document.activeElement):'';
  if(view==='home')home();else if(view==='page')(PAGES[page]||home)();else m.innerHTML='';
  if(!fresh){const c=m.firstElementChild;if(c)c.style.animation='none';const n=m.querySelector('.bd');if(n)n.scrollTop=y;m.querySelectorAll('.kr,.ll').forEach((e,i)=>{e.scrollLeft=x[i]||0});if(a){const e=m.querySelector(a);if(e)e.focus({preventScroll:true})}}
  hud();dock()}
const key=e=>{for(const k of['data-h','data-v','data-d','data-l','data-rr','data-tt','data-m','data-n','data-go'])if(e.hasAttribute(k))return`[${k}="${e.getAttribute(k)}"]`;return e.id?'#'+e.id:''};
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',HOUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.500 12 4l8 7.500M6.500 9.500V20h11V9.500M10 20v-5.500h4V20"/></svg>';
/* small signs: crown, ice, shield, heart, gate, armour */
const svg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`,ARM6=[0,60,120,180,240,300].map(a=>`<path transform="rotate(${a} 12 12)" d="M12 12V2.500M12 6.300L9.300 4M12 6.300L14.700 4"/>`).join('');
const SIGN={crown:svg('<path class="f" d="M3 8.200l4.600 3.600L12 4.800l4.400 7L21 8.200l-1.900 10.300H4.900z"/>'),ice:svg(ARM6),dome:svg('<path d="M12 2.800l7.700 2.700v5.900c0 4.900-3.200 8.300-7.700 9.900-4.500-1.600-7.700-5-7.700-9.900V5.500z"/><path d="M8.300 11.800l2.700 2.700 4.900-5.200"/>'),heart:svg('<path d="M12 2.800l7.700 2.700v5.900c0 4.900-3.200 8.300-7.700 9.900-4.500-1.600-7.700-5-7.700-9.900V5.500z"/><path class="f" d="M12 16l-3.700-3.900a2.250 2.250 0 013.400-2.900l.3.400.3-.4a2.250 2.250 0 013.400 2.900z"/>'),gate:svg('<path d="M20.500 12a8.500 8.500 0 11-8.500-8.500c3.700 0 6.400 2.700 6.400 6.100 0 3.200-2.500 5.600-5.600 5.600-2.800 0-5-2-5-4.700 0-2.200 1.700-3.900 3.800-3.900 1.800 0 3.100 1.300 3.100 2.900 0 1.300-.9 2.200-2.100 2.200"/>'),arm:svg('<path d="M6 4h12l3.500 5.200L12 21 2.500 9.200zM2.500 9.200h19M9 9.200L12 21l3-11.800L12 4z"/>')};
const SGN={ice:['#9be2ff',()=>L().iceT],dome:['#4be8c8',()=>L().shield],heart:['#ff9ad4',()=>L().shieldH(E.B.shield[G?G.st.players.length:2]||5)],arm:['#dfe9ff',n=>L().armT(n||E.B.armor)],gate:['#c08bff',()=>L().actG]};
/* the language: a globe with the short name, and a list with every language in its own words */
const GLOBE='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c4.800 5.200 4.800 12.800 0 18M12 3c-4.800 5.200-4.800 12.800 0 18"/></svg>';
const langBtn=()=>`<div class="lg"><button type="button" class="lb" data-go="lang" aria-haspopup="menu" aria-expanded="false" aria-label="${L().lang}: ${LANGS[lang]}">${GLOBE}<b>${lang.toUpperCase()}</b><svg class="cv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500l6 6 6-6"/></svg></button></div>`;
function langMenu(open){const g=$('menu').querySelector('.lg');if(!g)return;const b=g.querySelector('.lb'),m=g.querySelector('.lm');if(open===undefined)open=!m;if(!open){if(m){const f=m.contains(document.activeElement);m.remove();if(f)b.focus({preventScroll:true})}b.setAttribute('aria-expanded',false);return}
  if(m)return;const e=document.createElement('div');e.className='lm';e.setAttribute('role','menu');e.innerHTML=Object.keys(LANGS).map(c=>`<button type="button" role="menuitemradio" data-lg="${c}" lang="${c}" aria-checked="${c===lang}"><span>${LANGS[c]}</span><small>${c.toUpperCase()}</small><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button>`).join('');g.append(e);b.setAttribute('aria-expanded',true);if(b.matches(':focus-visible'))e.querySelector('[aria-checked=true]').focus()}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.lg'))langMenu(false)});
$('menu').addEventListener('keydown',e=>{const g=e.target.closest('.lg');if(!g)return;const l=[...g.querySelectorAll('[data-lg]')],i=l.indexOf(document.activeElement);if(e.key==='Escape'){e.stopPropagation();langMenu(false)}else if(e.key==='Tab')langMenu(false);else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!l.length){langMenu(true);const c=g.querySelector('[aria-checked=true]');if(c)c.focus()}else l[(i+(e.key==='ArrowDown'?1:-1)+l.length)%l.length].focus()}});
function home(){const s=saved();
  $('menu').innerHTML=`<div class="home"><header><a class="ico" href="https://thecronosfamily.com/" aria-label="${L().site}">${HOUSE}</a><div>${langBtn()}${walletBtn()}</div></header><h1>Lionhearts <br>Kingdoms</h1><p class="sub">${L().sub}</p><div class="hb">${s?`<button type="button" class="go" data-go="resume">${L().resume}</button>`:''}<button type="button" class="${s?'ln':'go'}" data-go="prep">${L().play}</button><button type="button" class="ln" data-go="net">${L().online}</button><div class="hs"><button type="button" class="lk" data-go="map">${L().explore}</button><button type="button" class="lk" data-go="how">${L().how}</button></div></div></div>`}
const frame=(title,body,foot)=>`<div class="page"><header><button type="button" class="ico" data-go="back" aria-label="${L().back}">${X}</button><h2>${title}</h2></header><div class="bd"><div>${body}</div></div>${foot?`<div class="ft">${foot}</div>`:''}</div>`;
/* the two modes, and in one sentence what the chosen one means */
const modeT=(m,P,net)=>L().modeT[m](E.B.need[P],E.pulls(P,m),net),modePick=(m,P,net)=>`<div class="sg" role="group" aria-label="${L().mode}">${E.MODES.map(x=>`<button type="button" data-m="${x}" aria-pressed="${m===x}">${L().modes[x]}</button>`).join('')}</div><p aria-live="polite">${modeT(m,P,net)}</p>`;
const PAGES={
  prep(){const h=cfg.home,l=lion();
    $('menu').innerHTML=frame(L().prep,`<section><h2>${L().yourKing}</h2><p>${L().yourKingS}</p><div class="kr" role="group">${ORDER.filter(k=>k!=='glacior').map(k=>`<button type="button" class="kc" data-h="${k}" aria-pressed="${k===h}" style="--c:${kcol(k)}"><img src="p-${k}.webp" alt="" loading="lazy"><b>${KB[k].name}</b></button>`).join('')}</div><div class="kp" style="--c:${kcol(h)}" aria-live="polite"><b>${L().k[h][0]}</b><p>${L().k[h][1]}</p></div></section>
    <section><h2>${L().yourLion}</h2>${wmsg?`<p role="status">${wsay()}</p>`:''}${lionCard(l)}${lionRow()}${l.id?'':`<p>${L().basicT}</p>`}${addr?'':`<div>${walletBtn()}</div>`}${tryRow()}</section>
    <section><h2>${L().rivals}</h2><p>${L().rivalsS}</p><div class="rv" role="group">${[0,1,2].map(i=>`<button type="button" data-v="${i}" aria-pressed="${i<cfg.num}" style="--c:${HEX[i+1]}"><i><img src="${rimg(i)}" alt=""></i><span>${L().packs[i]}</span></button>`).join('')}</div></section>
    <section><h2>${L().mode}</h2>${modePick(cfg.mode,cfg.num+1)}</section>
    <section><h2>${L().level}</h2><div class="sg" role="group">${['easy','normal','hard'].map(x=>`<button type="button" data-d="${x}" aria-pressed="${cfg.lvl===x}">${L()[x]}</button>`).join('')}</div><p>${L().fair}</p></section>`,`<button type="button" class="go" data-go="start">${L().start}</button>`)},
  how(){$('menu').innerHTML=frame(L().how,howHtml(),`<button type="button" class="ln" data-go="tale">${L().story}</button>`)}
};
/* a crystal die as a small picture; k: y won, x lost */
const PIP={1:[[12,12]],2:[[7.5,16.5],[16.5,7.5]],3:[[7,17],[12,12],[17,7]],4:[[7.5,7.5],[16.5,7.5],[7.5,16.5],[16.5,16.5]],5:[[7,7],[17,7],[12,12],[7,17],[17,17]],6:[[7.5,6.8],[7.5,12],[7.5,17.2],[16.5,6.8],[16.5,12],[16.5,17.2]]};
const die=(v,c,k,b)=>`<i class="di ${k||''}" style="--c:${c}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="5"/><path d="M4 5.500Q12 1.500 20 5.500V9Q12 5 4 9z"/>${PIP[v].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="2.100"/>`).join('')}${k==='x'?'<path class="k" d="M3 9l6 3-2 4 7 1-1 5"/>':''}</svg><span class="sr">${v}</span>${b?`<u>+${b}</u>`:''}</i>`;
const demo=()=>`<div class="dd"><div aria-hidden="true"><div>${die(6,HEX[0],'y')}${die(4,HEX[0],'x')}${die(2,HEX[0])}</div><s></s><div>${die(5,HEX[1],'x')}${die(4,HEX[1],'y')}</div></div><p>${L().demo}</p></div>`;
/* a pennant as on the map, for the guide */
const flag=(n,crown)=>`<svg class="fg" viewBox="0 0 38 46" aria-hidden="true">${crown?'<path d="M11 13L9.500 4.500l5 2.700L19 1.500l4.500 5.700 5-2.700L27 13z" fill="#ffd766" stroke="#0e0910" stroke-width="2.200" paint-order="stroke"/>':''}<path d="M6 13h26v21L19 41 6 34z" fill="${HEX[0]}" stroke="#fbeecb" stroke-width="1.600"/><rect x="3.500" y="11.500" width="31" height="3.600" rx="1.800" fill="#f0cf7c"/><text x="19" y="32" text-anchor="middle" font-family="Alegreya Sans" font-weight="800" font-size="19" fill="#fffaf0" stroke="#0c090e" stroke-width="3.200" paint-order="stroke">${n}</text></svg>`;
const howHtml=()=>`<ol class="how">${L().howT.map((t,i)=>`<li><b>${t[0]}</b>${t[1]}${i===1?demo():''}</li>`).join('')}</ol><section><h2>${L().howS}</h2><ul class="kl sg0"><li>${flag(5,1)}<div>${L().signA}</div></li><li><div class="bf pn">3</div><div>${L().signB}</div></li>${['ice','dome','heart','arm','gate'].map(k=>`<li><div class="bf ${k}" style="--c:${SGN[k][0]}"><i>${SIGN[k]}</i></div><div>${k==='gate'?`<b>${L().k.nyxar[0]}</b>${L().k.nyxar[1]}`:k==='heart'?L().shieldH(5):SGN[k][1]()}</div></li>`).join('')}</ul></section><section><h2>${L().howK}</h2><p>${L().howF}</p><ul class="kl">${ORDER.map(k=>`<li style="--c:${kcol(k)}"><img src="${ktok(k)}" alt=""><div><b>${KB[k].name} <small>${L().k[k][0]}</small></b>${L().k[k][1]}</div></li>`).join('')}</ul></section><section><h2>${L().howR}</h2><p>${L().howRT}</p><dl class="tl">${Object.keys(L().t).map(t=>`<div><dt>${L().t[t][0]}</dt><dd>${L().t[t][1]}</dd></div>`).join('')}</dl></section>`;
$('menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,keep=()=>{store.set('lhk2-setup',cfg);play('pick');refresh()};
  if(d.lg){langMenu(false);play('pick');setLang(d.lg);const n=$('menu').querySelector('.lb');if(n)n.focus({preventScroll:true});return}
  if(d.go)return act(d.go);
  if(d.h){cfg.home=d.h;keep();const c=$('menu').querySelector('.kc[aria-pressed=true]');if(c)c.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'})}
  else if(d.v){const i=+d.v;cfg.num=i+1===cfg.num&&i>0?i:i+1;keep()}
  else if(d.m&&page==='prep'){cfg.mode=d.m;keep()}else if(d.d){cfg.lvl=d.d;keep()}else if(d.rr){cfg.rar=d.rr;keepOpen(keep)}else if(d.tt){cfg.tat=d.tt;keepOpen(keep)}
  else if(d.l){lionId=+d.l;store.set('lhk-lion',lionId);play('pick');refresh()}});
const keepOpen=f=>{f();const x=$('menu').querySelector('details');if(x)x.open=true};
function act(a){
  if(a==='back'){play('pick');if(window.LHKOnline&&window.LHKOnline.back())return;return go('home')}
  if(a==='wallet')return wallet();if(a==='lang')return langMenu();
  play('pick');
  if(a==='prep'||a==='how')go('page',a);else if(a==='net')window.LHKOnline.lobby();else if(a==='map'){seen=null;go('map');overview(700)}
  else if(a==='start')newGame();else if(a==='resume')resume();else if(a==='tale'){const id=++run;Promise.race([LHKHeart.warm(),sleep(3000)]).then(()=>run===id&&tale()).then(()=>{if(run===id)go('home')})}}
function setLang(c){if(!LANGS[c])return;lang=c;store.set('lhk-lang',lang);labels();refresh();tell(LANGS[lang])}
function labels(){document.documentElement.lang=lang;$('bMenu').setAttribute('aria-label',L().menu);$('bFit').setAttribute('aria-label',L().explore);snd()}
const snd=()=>{const b=$('bSnd');b.classList.toggle('off',!Sfx.on);b.setAttribute('aria-label',Sfx.on?L().sndOff:L().sndOn)};
$('bSnd').onclick=()=>{Sfx.toggle();snd();toast(Sfx.on?L().sndOn:L().sndOff)};

/* ---------- camera ---------- */
let camAll=false;const TRAY=50; // height of the row of shards on a phone
function insets(){const d=$('dock'),h=d.hidden?0:d.offsetHeight,wide=innerWidth>=900,low=innerHeight<=480&&innerWidth>innerHeight,rs=document.documentElement.style;rs.setProperty('--dock',(wide||low?0:h)+'px');rs.setProperty('--dh',(low?0:h)+'px');if(low)rs.setProperty('--dw',d.offsetWidth+'px');
  if(view==='game'||view==='map')W.inset({t:view==='game'?wide?82:58:10,b:low?view==='game'?52:6:wide?h*.55:h*.94+(view==='game'?TRAY:0),l:0,r:low?d.offsetWidth:0});else W.inset({t:0,b:0,l:0,r:0})}
const overview=ms=>{camAll=true;insets();return W.fly({x:768,y:520,s:W.maxSpan()},ms===undefined?750:ms)};
/* on a phone the camera goes to where something happens, on a wide screen the whole map stays in view */
function look2(list,ms,pad){insets();if(innerWidth>=700)return overview(ms);camAll=false;return W.fly(W.frame(list,pad||88,560,1150),ms||650)}
const realm=p=>{const o=E.owned(G.st,p),s=new Set(o);o.forEach(t=>{if(o.length<9)D.T[t].nb.forEach(x=>s.add(x))});return[...s]};
/* phone: the camera glides to what happens */
const inside=l=>l.every(i=>{const q=F.at(i),s=W.project(q.x,q.y,q.z);return s.x>44&&s.x<innerWidth-44&&s.y>112&&s.y<innerHeight-$('dock').offsetHeight-TRAY-6});
function follow(l,ms){if(innerWidth>=700||!lively()||inside(l))return Promise.resolve();camAll=false;insets();return W.fly(W.frame(l,120,900,1050),ms||420)}
$('bFit').onclick=()=>{if(view==='map'||!G)return overview();if(camAll)look2(realm(G.me));else overview()};

/* ---------- what the map shows ---------- */
const rel=p=>p<0?-1:(p-G.me+G.st.players.length)%G.st.players.length,mine=()=>!!(G&&view==='game'&&G.st.cur===G.me&&G.st.winner<0&&!fast);
const C={me:W.PAL[0],foe:[1,.30,.20],go:[.35,.86,1],ok:[1,.84,.45]};
/* the light tells how far the match has come: morning, day, red dusk when the heart pulls, alarm when somebody holds enough thrones */
function mood(){if(view!=='game'||!G||G.st.winner>=0)return W.mood();const s=G.st,r=s.round,al=s.players.some((p,i)=>i!==G.me&&p.alive&&E.thrones(s,i)>=s.need),pull=r>=E.B.pull&&s.mode!=='normal';W.mood(r<3?[1.05,1,.93]:pull?[1.05,.955,.96]:r>5?[1.03,.985,.95]:[1,1,1],al?[.95,.06,.05,.62]:pull?[.75,.05,.10,.34]:null)}
/* the lands of the player and everything next to them */
const near=()=>{const n=new Set();V.owner.forEach((o,i)=>{if(o===G.me){n.add(i);D.T[i].nb.forEach(x=>n.add(x))}});return n};
const sync=()=>{const s=G.st;V={owner:s.owner.slice(),n:s.n.slice(),done:s.done.slice(),ice:s.ice.slice(),dome:s.dome.slice(),lion:s.lion.slice(),gate:s.gate}};
const SPIRE={adamantis:72}; // over the citadel the crystal of the first view has to rise above the towers
const shieldOf=i=>{const st=G.st,o=st.owner[i];return o>=0&&st.players[o].home===i&&st.round-(o>st.cur?1:0)<=(E.B.shield[st.players.length]||0)?2:1},shieldSay=i=>shieldOf(i)===2?L().shieldH(E.B.shield[G.st.players.length]):G.st.owner[i]<0?L().shieldF:L().shield;
function paint(now){
  if(CT)return;
  if(!W.ok)return;mood();
  shards();
  if(view!=='game'||!G){const mp=view==='map',f=D.T.map((t,i)=>t.seat?i:-1).filter(i=>i>=0);
    W.state({owner:Array(42).fill(-1),now,awake:true,flags:mp?f.map(i=>({i,c:-1,n:143,king:KB[E.kingAt(i)].i,s:1.35})):[],gems:mp?[]:gems(30,1)});
    const k=mp&&seen?D.K[KB[seen].k].terr:null;W.look({dim:i=>k&&!k.includes(i)?.75:0,hl:i=>k&&k.includes(i)?KB[seen].c:null,lift:i=>k&&k.includes(i)?13:0});W.arrow(null);tokens();return}
  const st=G.st,my=mine()&&st.phase==='act';
  /* one sign for every land, and only what counts is loud: lands far away from the player step back, a throne with a master wears a crown, the lion of a pack carries the number of his land himself */
  const nr=near();W.state({owner:V.owner.map(rel),ice:V.ice,dome:V.dome.map((d,i)=>d&&shieldOf(i)===1?1:0),now,gems:[],flags:V.owner.map((o,i)=>{const t=my&&o===G.me&&(V.done[i]||V.ice[i]||V.n[i]<2);return{i,c:rel(o),n:V.n[i],tired:t,ready:my&&o===G.me&&!t,quiet:o<0&&!nr.has(i),crown:o>=0&&D.T[i].seat,king:o<0&&D.T[i].seat?KB[E.kingAt(i)].i:undefined,hide:V.lion.includes(i)}})});
  gates();mark();tokens()}
/* the gate of Nyxar stays open until the turn ends */
let GT=[];function gates(){const g=view==='game'&&V.gate,k=g?g.join():'';if((GT.k||'')===k)return;GT.forEach(d=>W.fx.anim(300,u=>{d.a=1-u;if(u>=1)W.fx.discs.splice(W.fx.discs.indexOf(d),1)}));GT=[];GT.k=k;if(g)GT=g.map(i=>{const q=F.at(i),d={x:q.x,y:q.y,z:q.z+12,r:58,c:KB.nyxar.c,k:1,w:0,a:0,p:0,sh:1};W.fx.discs.push(d);W.fx.anim(500,u=>{d.a=u});return d});GT.k=k}
/* which lands rise, glow or step back */
function mark(){
  const st=G.st;W.arrow(null);if(!mine()||busy)return W.look({});
  if(U.m==='king'){const c=KB[U.who].c,ts=U.ts||[];if(U.f!==undefined&&U.t!==undefined&&U.who!=='nyxar')W.arrow(U.f,U.t,c);return W.look({dim:i=>ts.includes(i)||i===U.f||i===U.t?0:.62,hl:i=>i===U.f?C.ok:i===U.t||U.t===undefined&&ts.includes(i)?c:null,lift:i=>i===U.t||i===U.f?14:ts.includes(i)&&U.t===undefined?6:0,loud:i=>ts.includes(i)||i===U.t})}
  if(st.phase==='muster')return W.look({lift:i=>st.owner[i]===G.me?8:0,dim:i=>st.owner[i]===G.me?0:.28});
  if(U.m==='pick')return W.look({dim:i=>U.ts.includes(i)||i===U.f?0:.58,hl:i=>i===U.f?C.ok:U.ts.includes(i)?st.owner[i]===G.me?C.go:C.foe:null,lift:i=>i===U.f?14:0,loud:i=>U.ts.includes(i)});
  if(U.m==='move'){W.arrow(U.f,U.t,C.go);return W.look({hl:i=>i===U.f?C.ok:i===U.t?C.go:null,lift:i=>i===U.f||i===U.t?12:0})}
  if(U.m==='aim'){const c=st.owner[U.t]===G.me?C.go:C.foe;W.arrow(U.f,U.t,c);return W.look({dim:i=>i===U.t||i===U.f?0:.62,hl:i=>i===U.f?C.ok:i===U.t?c:null,lift:i=>i===U.f||i===U.t?14:0,loud:i=>i===U.t})}
  const can=new Set(active());W.look({lift:i=>can.has(i)?8:0})}
const foes=f=>D.T.map((_,t)=>t).filter(t=>E.canAttack(G.st,f,t)),own=f=>D.T.map((_,t)=>t).filter(t=>E.canMarch(G.st,f,t)),reach=f=>foes(f).concat(own(f));
const active=()=>E.owned(G.st,G.me).filter(i=>E.canAct(G.st,i)&&foes(i).length);
/* ---------- Lions, rings and numbers over the map ---------- */
const over=$('over');let LT=[],wk=null,FL=[],BF=[]; // lions, ring, numbers, marks on enchanted lands
function tokens(){
  if(view!=='game'||!G){BF.splice(0).forEach(b=>b.el.remove());LT.forEach(l=>l.el.remove());LT=[];if(wk){wk.el.remove();wk=null}return}
  /* the lion of a pack: his picture, below it the pennant with the number of his land, on a throne a crown */
  if(LT.length!==G.st.players.length||LT.g!==G){LT.forEach(l=>l.el.remove());LT=G.st.players.map((p,i)=>{const e=document.createElement('div');e.className='lt';e.style.setProperty('--c',HEX[rel(i)]);e.innerHTML=`<svg viewBox="0 0 34 20" aria-hidden="true"><path d="M7 18.500L3.500 5.500l7.500 4.800L17 2.500l6 7.800 7.500-4.800L27 18.500z"/></svg><i><img alt=""></i><u><b></b></u>`;e.querySelector('img').src=G.img[i];over.append(e);return{el:e,n:e.querySelector('b'),at:-1,pos:null,o:1}});LT.g=G}
  LT.forEach((l,p)=>{const t=V.lion[p],c=l.el.classList;l.el.hidden=t<0;c.toggle('arm',!!G.st.arm[p]);if(t>=0){l.n.textContent=V.n[t];c.toggle('th',!!D.T[t].seat);c.toggle('ti',p===G.me&&mine()&&G.st.phase==='act'&&!!(V.done[t]||V.ice[t]||V.n[t]<2))}if(t!==l.at){if(l.at>=0&&t>=0&&!fast)hop(l,l.at,t);l.at=t}});
  /* a small mark on the sign of every land under a spell */
  const w=[];V.owner.forEach((o,i)=>{if(V.ice[i])w.push([i,'ice']);if(V.dome[i])w.push([i,shieldOf(i)===2?'heart':'dome']);if(V.gate&&V.gate.includes(i))w.push([i,'gate'])});G.st.players.forEach((p,i)=>{if(G.st.arm[i]&&V.lion[i]>=0)w.push([V.lion[i],'arm',G.st.arm[i]])});
  BF=BF.filter(b=>{if(w.some(([i,k])=>b.i===i&&b.k===k))return true;b.el.remove();return false});
  for(const[i,k,v]of w){let b=BF.find(x=>x.i===i&&x.k===k);if(!b){const e=document.createElement('div');e.className='bf '+k;e.style.setProperty('--c',SGN[k][0]);e.innerHTML=`<i>${SIGN[k]}</i>`;over.append(e);b={el:e,i,k,o:1};BF.push(b)}b.v=v;const m=b.el.querySelector('u');if(v&&(!m||m.textContent!==''+v)){if(m)m.remove();b.el.insertAdjacentHTML('beforeend',`<u>${v}</u>`)}}
  BF.forEach(b=>b.j=BF.filter(x=>x.i===b.i&&x.k!=='arm').indexOf(b));
  const n=G.st.next,s=n&&G.st.winner<0?E.seat(n):-1;if(wk&&(wk.at!==s)){wk.el.remove();wk=null}if(s>=0&&!wk&&V.owner[s]<0){const e=document.createElement('div');e.className='wk';e.style.setProperty('--c',kcol(n));over.append(e);wk={el:e,at:s}}else if(wk&&V.owner[wk.at]>=0){wk.el.remove();wk=null}
  place()}
function hop(l,a,b){const A=F.at(a),B=F.at(b),h=26+Math.hypot(A.x-B.x,A.y-B.y)*.16,c=l.el.classList;l.pos={x:A.x,y:A.y,z:A.z};c.add('hop');const my=l.pos;W.fx.anim(430,u=>{if(l.pos!==my)return;my.x=A.x+(B.x-A.x)*u;my.y=A.y+(B.y-A.y)*u;my.z=A.z+(B.z-A.z)*u+Math.sin(u*3.1416)*h;if(u>=1){l.pos=null;c.remove('hop')}})}
/* everything that steps back with its land becomes pale as well */
const pale=(e,i)=>{const o=Math.round((1-Math.min(.80,W.S.dim[i]*1.22))*50)/50;if(o!==e.o){e.o=o;e.el.style.opacity=o}};
function place(){
  if(!W.ok||view!=='game'||!G)return;const k=W.k();
  for(const l of LT){if(l.at<0)continue;const q=l.pos||F.at(l.at),s=W.project(q.x,q.y,q.z+(l.pos?0:W.S.lift[l.at])),z=l.pos?1.22:1;pale(l,l.at);l.el.style.transform=`translate3d(${s.x.toFixed(1)}px,${(s.y-13*k).toFixed(1)}px,0) scale(${(k*.677*z).toFixed(3)})`}
  for(const b of BF){const q=F.at(b.i),s=W.project(q.x,q.y,q.z+W.S.lift[b.i]),a=b.k==='arm',li=V.lion.includes(b.i),kg=V.owner[b.i]<0&&D.T[b.i].seat,m=Math.max(.47,k*.54);b.x=s.x+(a?-21:li||kg?15.500:14)*k;b.y=s.y-(a?13:li?26:kg?24:20)*k+b.j*29*m;b.r=Math.min(12,11*k);pale(b,b.i);b.el.style.transform=`translate3d(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px,0) scale(${m.toFixed(3)})`}
  if(wk){const q=F.at(wk.at),s=W.project(q.x,q.y,q.z);wk.el.style.transform=`translate3d(${s.x.toFixed(1)}px,${(s.y-12*k).toFixed(1)}px,0) scale(${k.toFixed(3)})`}
  for(const f of FL){const q=F.at(f.i),s=W.project(q.x,q.y,q.z);f.el.style.transform=`translate3d(${s.x.toFixed(1)}px,${(s.y-f.up*k).toFixed(1)}px,0)`}}
W.after=place;
function float(i,s,cls){if(fast||view!=='game')return;const e=document.createElement('b'),n=document.createElement('span');e.className='fl '+(cls||'');n.textContent=s;e.append(n);over.append(e);const f={el:e,i,up:40+FL.filter(x=>x.i===i).length*26};FL.push(f);place();setTimeout(()=>{e.remove();FL.splice(FL.indexOf(f),1)},1250)}

/* ---------- the ten shards of the heart ----------
   full colour: the throne is yours. Pale: it is not. The line below has the colour of the pack that holds it. */
const ROW=['ignarok','aurelius','sylvarion','auron','glacior','maremor','nyxar','zeravex','amorin','adamantis'],CEL=['aurelius','ignarok','maremor','sylvarion','amorin','adamantis','nyxar','zeravex','auron','glacior'],cry=k=>{const i=CEL.indexOf(k);return`--c:${kcol(k)};--x:${i%5*25}%;--y:${Math.floor(i/5)*100}%`};
let coming=''; // a shard that is still on its way
function shards(){const d=$('shards');if(!G||view!=='game')return;if(!d.firstChild)d.innerHTML=ROW.map(k=>`<button type="button" class="sh" data-k="${k}" style="${cry(k)}"><i></i></button>`).join('');d.setAttribute('aria-label',L().thrones);
  for(const b of d.children){const k=b.dataset.k,o=V.owner[E.seat(k)],me=o===G.me&&coming!==k;b.classList.toggle('on',me);b.style.setProperty('--o',o<0||coming===k?'transparent':HEX[rel(o)]);b.setAttribute('aria-label',`${KB[k].name}, ${kingdom(KB[k].k)}: ${o<0?L().free:pname(o)}`)}}
$('shards').addEventListener('click',e=>{const b=e.target.closest('.sh');if(!b||!G||busy&&!fast)return;const k=b.dataset.k,i=E.seat(k),o=V.owner[i];play('pick');if(innerWidth<900)look2([i],600,230);W.flash(i,KB[k].c,.9);toast(b.getAttribute('aria-label'))});
/* the shard rises from its throne and takes its place in the row */
async function gain(k){const id=run,b=$('shards').querySelector(`[data-k=${k}]`);if(!b||!lively()||W.calm()){coming='';shards();return}
  const q=F.at(E.seat(k)),s=W.project(q.x,q.y,q.z),z=W.k(),r0=b.querySelector('i').getBoundingClientRect(),x0=s.x,y0=s.y-20*z,x1=r0.left+r0.width/2,y1=r0.top+r0.height/2,sc=48*z/r0.height,e=document.createElement('i');e.className='shf';e.style.cssText=cry(k);document.body.append(e);play('rise',{v:.5});
  const y2=y0-44*z,mx=(x0+x1)/2+(x1-x0)*.1,my=Math.min(y2,y1)-50,fr=[];for(let i=0;i<=8;i++){const t=i/8,u=1-Math.pow(1-t,3);fr.push({offset:t*.30,opacity:Math.min(1,t*3),transform:`translate(${x0}px,${y0+(y2-y0)*u}px) translate(-50%,-50%) rotate(0deg) scale(${sc*(.2+1.15*u)})`})}
  for(let i=1;i<=22;i++){const t=i/22,u=t*t*(3-2*t),a=(1-u)*(1-u),c=2*u*(1-u),d=u*u;fr.push({offset:.30+t*.70,opacity:1,transform:`translate(${a*x0+c*mx+d*x1}px,${a*y2+c*my+d*y1}px) translate(-50%,-50%) rotate(${360*u}deg) scale(${sc*1.35+(1-sc*1.35)*u})`})}
  const an=e.animate(fr,{duration:1150,easing:'linear',fill:'both'});await Promise.race([an.finished.catch(()=>{}),sleep(1500)]);e.remove();if(run!==id)return;coming='';shards();b.classList.add('new');setTimeout(()=>b.classList.remove('new'),1000);play('shard',{v:.5})}
/* ---------- top: thrones of everyone ---------- */
const kingsOf=p=>ORDER.filter(k=>G.st.owner[E.seat(k)]===p);
const pname=p=>p===G.me?L().you:G.net?G.name[p]:L().packs[p-1],pimg=p=>G.img[p];
function hud(){
  const h=$('hud');if(!G||view!=='game'){h.innerHTML='';return}const st=G.st,P=st.players.length;h.className='n'+P;
  const ps=Array.from({length:P},(_,i)=>(i+G.me)%P);
  h.innerHTML=ps.map(p=>{const ow=kingsOf(p),s=ow.length,o=G.net&&!G.net[p].on&&!G.net[p].left;return`<button type="button" class="ch${p===st.cur&&st.winner<0?' on':''}${st.players[p].alive?'':' dead'}${o?' off':''}" data-p="${p}" style="--c:${HEX[rel(p)]}" aria-label="${esc(pname(p))}: ${s}/${st.need} ${L().thrones}, ${E.owned(st,p).length} ${L().lands}, ${E.armies(st,p)} ${L().warriors}"><img src="${esc(pimg(p))}" alt=""><div><b>${esc(pname(p))}</b><div class="sd">${Array.from({length:Math.max(st.need,s)},(_,i)=>i<s?`<i class="y" style="--c:${kcol(ow[i])}"></i>`:'<i></i>').join('')}</div></div><em>${s}<small>/${st.need}</small></em></button>`}).join('')}
$('hud').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b||!G)return;const p=+b.dataset.p,st=G.st,o=E.owned(st,p);if(!o.length)return;look2(o,600,120);const i=E.income(st,p);toast(`${pname(p)}: ${E.thrones(st,p)}/${st.need} ${L().thrones}${kingsOf(p).length?` (${kingsOf(p).map(k=>KB[k].name).join(', ')})`:''}, ${o.length} ${L().lands}, ${E.armies(st,p)} ${L().warriors} (+${i.base+i.land+i.thrones})`)});

/* ---------- bottom: what you can do ---------- */
const word=c=>c>=.995?4:c>=.72?3:c>=.36?2:c>.004?1:0,pct=c=>c>=.995||c<=.004?'':`, ${Math.round(c*100)} %`;
let intro=false; // the first look at the map, before anybody may do something
/* the kings of the player: who can come now, who rests and until when */
const frozen=k=>!!G.st.ice[E.seat(k)],myKings=()=>kingsOf(G.me).sort((x,y)=>(G.st.rest[x]||0)+(frozen(x)?.5:0)-(G.st.rest[y]||0)-(frozen(y)?.5:0));
function kingRow(ks,my){const st=G.st;if(!ks.length)return st.players[G.me].alive?`<p class="nk"><i></i>${L().noKing}</p>`:'';const can=!st.called&&ks.some(k=>!st.rest[k]&&!frozen(k));
  return(my?`<div class="rf${can?' on':''}">${SIGN.crown}<span>${can?L().call1:st.called?L().call0:L().call2}</span></div>`:'')+`<div class="ks" role="group" aria-label="${L().kings}">${ks.map(k=>{const r=st.rest[k]||0,f=frozen(k),c=r?'rest':f?'ice':my&&st.called?'wait':'ok',w=r?L().restS(r):f?L().iceS:c==='wait'?L().nextS:L().ready;return`<button type="button" class="kg ${c}" data-w="${k}" aria-pressed="${U.m==='king'&&U.who===k}" style="--c:${kcol(k)};--r:${Math.round((1-r/E.B.rest)*100)}%" aria-label="${KB[k].name}, ${L().k[k][0]}, ${w}"><i><img src="${ktok(k)}" alt="">${r?`<u>${r}</u>`:f?`<u>${SIGN.ice}</u>`:''}</i><span>${KB[k].name}<small>${w}</small></span></button>`}).join('')}</div>`}
function dock(){
  const d=$('dock');if(view==='map'){mapDock();return}if(!G||view!=='game'||intro||G.st.winner>=0){d.hidden=true;insets();return}
  const st=G.st,my=mine(),was=d.hidden;d.hidden=false;d.style.setProperty('--c',HEX[rel(st.cur)]);d.className=my?'':'foe';let b='',s='',ctl='',a=[];
  const ks=myKings(),row=kingRow(ks,my);
  if(!my){b=st.players[G.me].alive?L().turnOf(esc(pname(st.cur))):L().overOut;s=G.net&&!st.players[G.me].alive?L().nWatch:G.last||L().foeT;a=G.net?[]:[['ff','ln',L().ff]]}
  else if(U.m==='king'){const k=L().k[U.who],t=E.KINGS[U.who].t;b=`${KB[U.who].name}: ${k[0]}`;s=k[1];
    const two=t==='gate'||t==='move';if(!(U.ts||[]).length&&U.t===undefined&&t!=='none')s+=' '+L().noT;else if(two)s=U.f===undefined?k[1]+' '+L().callF:U.t===undefined?L().callG:t==='gate'?L().gateT(esc(land(U.f)),esc(land(U.t))):s;else if(t!=='none'&&U.t===undefined)s+=' '+L().callT;else if(t!=='none'){const o=st.owner[U.t];s=`${esc(land(U.t))} (${o<0?L().free:esc(pname(o))}, ${L().w(st.n[U.t])}). ${s}`}
    if(t==='move'&&U.t!==undefined){b=L().marchTo(esc(land(U.t)));s=L().stay(st.n[U.f]-U.n);ctl=slider(1,st.n[U.f]-1)}
    a=[['x','ln',L().cancel],['do','go',L().call,!(t==='none'||U.t!==undefined)]]}
  else if(st.phase==='muster'){b=L().muster(st.pool);s=L().musterT;a=st.put.length?[['undo','ln',L().undo],['all','go',U.at!==undefined?L().allHere:L().allLion]]:[['all','go',L().allLion]]}
  else if(U.m==='pick'){const x=foes(U.f).length,y=own(U.f).length;b=U.on?st.lion[G.me]===U.f?L().goOn:L().goOnW:L().picked(esc(land(U.f)),st.n[U.f]);s=U.on?L().goOnT:st.done[U.f]?L().pickedR:x&&y?L().pickedT:x?L().pickedA:L().pickedM;a=[['x','ln',L().cancel],['end','ln',L().endTurn]]}
  else if(U.m==='move'){b=L().moveQ(esc(land(U.t)));s=moveText();ctl=slider(0,U.max);a=[['stay','ln',L().moveNo],['mv','go',L().moveGo(U.in+U.n)]]}
  else if(U.m==='aim'){const at=st.owner[U.t]!==G.me;if(at){const f=E.forecast(st,U.f,U.t),w=word(f.c);b=`<span class="w${w}">${L()['c'+w]}${pct(f.c)}</span>`;s=U.roll?rollLine(U.roll):esc(aimText(f));ctl=bar(f);a=[['x','ln ic','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'],['toend','ln',L().toEnd],['do','go',L().roll]]}else{b=L().marchTo(esc(land(U.t)));s=L().stay(st.n[U.f]-U.n);ctl=slider(1,st.n[U.f]-1);a=[['x','ln',L().cancel],['do','go',L().march]]}}
  else{const n=active(),i=U.info,arm=st.arm[G.me]?L().armT(st.arm[G.me]):'',left=n.some(x=>foes(x).length);b=L().act;s=n.length?arm||(st.gate?L().actG:L().actT):st.marches>0?L().actM:L().actNone;const kr=ks.find(k=>!st.rest[k]&&!st.ice[E.seat(k)]);if(kr&&!st.called&&st.round<3&&!G.calls)s=(n.length?L().actT+' ':'')+L().tipK(KB[kr].name);else if(n.length&&!arm&&st.round<4&&!st.gate&&foes(st.lion[G.me]).length)s+=' '+L().lionT;
    if(i!==undefined){const o=st.owner[i],k=E.kingAt(i);b=esc(land(i));s=`${o<0?L().free:esc(pname(o))}, ${L().w(st.n[i])}. ${st.dome[i]?shieldSay(i):st.ice[i]?L().iceT:o===G.me?st.done[i]?L().tired:st.n[i]<2?L().alone:L().inner:k?`${L().throne}: ${KB[k].name}. ${L().k[k][1]}`:L().far}`}
    a=[['end',left?'ln':'go',L().endTurn]]}
  d.innerHTML=`<div class="dk${ctl?' aim':''}${ctl||a.length>1?' tight':''}">${row}<div class="dm" aria-live="polite"><b>${b}</b><span id="ds">${s}</span></div>${ctl?`<div class="cx">${ctl}</div>`:''}<div class="da">${a.map(([x,c,t,off])=>`<button type="button" class="${c}" data-a="${x}"${off?' disabled':''}>${t}</button>`).join('')}</div></div>`;
  {const k=d.querySelector('.ks');if(k)k.classList.toggle('more',k.scrollWidth>k.clientWidth+6)}
  const r=$('rg');if(r)r.oninput=()=>{U.n=+r.value;fill(r);live()};if(r)fill(r);if(was&&!W.calm()&&d.animate)d.animate([{translate:'0 45%',opacity:0},{translate:'0 0',opacity:1}],{duration:340,easing:'cubic-bezier(.2,.8,.3,1)'});if(was||dock.h!==d.offsetHeight){dock.h=d.offsetHeight;insets()}}
const aimText=f=>L().versus(land(U.t),f.a,f.d)+(f.ba?' '+L().lionP:'')+(f.bd?' '+(G.st.owner[U.t]<0?L().kingP(KB[E.kingAt(U.t)].name):L().lionQ):''),moveText=()=>L().moveS(G.st.n[U.f]-U.n,esc(land(U.f)))+' '+(G.st.lion[G.me]===U.t?L().moveL:G.st.done[U.t]?L().moveR:L().moveW);
/* a small crystal for every die that will be thrown */
const cube='<svg viewBox="0 0 24 26" aria-hidden="true"><path class="a" d="M12 1l10 5.800L12 12.500 2 6.800z"/><path class="b" d="M2 6.800l10 5.700V25L2 19z"/><path class="c" d="M22 6.800L12 12.500V25l10-6z"/></svg>',cubes=(n,b)=>cube.repeat(n)+(b?`<u>+${b}</u>`:'');
const bar=f=>`<div class="fc" style="--p:${Math.max(38,Math.min(62,Math.round(50+(f.c-.5)*24)))}%;--e:${st0(U.t)}" role="img" aria-label="${f.na} : ${f.nd}"><i><b>${f.a}</b>${cubes(f.na,f.ba)}</i><i>${cubes(f.nd,f.bd)}<b>${f.d}</b></i></div>`;
/* the last roll in words and small squares, when the battle scenes are off */
const rollLine=r=>{const k=(i,d)=>r.w[i]===undefined?'':r.w[i]!==d?'y':'x';return`<span class="rl">${r.a.map((v,i)=>die(v,HEX[0],k(i,false),i?0:r.ba)).join('')}<s></s>${r.d.map((v,i)=>die(v,st0(U.t),k(i,true),i?0:r.bd)).join('')}</span>${esc(L().rolled(r.la,r.ld))}`};
const st0=t=>G.st.owner[t]<0?'#7d86b0':HEX[rel(G.st.owner[t])],slider=(mn,mx)=>mx>mn?`<div class="sl"><input type="range" id="rg" min="${mn}" max="${mx}" value="${U.n}" aria-label="${L().send}"><output id="ro">${(U.in||0)+U.n}</output></div>`:'';
const fill=r=>r.style.setProperty('--v',(r.max>+r.min?(r.value-r.min)/(r.max-r.min)*100:100)+'%');
/* while the slider moves only words and numbers change */
function live(){const st=G.st,ds=$('ds');$('ro').textContent=(U.in||0)+U.n;if(U.m==='move'){ds.innerHTML=moveText();const b=$('dock').querySelector('[data-a=mv]');if(b)b.textContent=L().moveGo(U.in+U.n)}else ds.textContent=L().stay(st.n[U.f]-U.n)}
$('dock').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const w=b.dataset.w,a=b.dataset.a;if(w)return king(w);if(b.dataset.k)return;
  if(a==='x')cancel();else if(a==='undo')send({a:'undo'});else if(a==='all')put(U.at!==undefined&&G.st.owner[U.at]===G.me?U.at:G.st.lion[G.me],999);else if(a==='do')commit();else if(a==='toend')commit(true);else if(a==='mv')send({a:'mv',n:U.n});else if(a==='stay')send({a:'mv',n:0});else if(a==='end')send({a:'end'});else if(a==='ff')hurry();
  else if(a==='mapx'){play('pick');go('home')}else if(a==='with'){cfg.home=seen;store.set('lhk2-setup',cfg);play('pick');go('page','prep')}});
function mapDock(){const d=$('dock');d.hidden=false;d.className='';const k=seen&&KB[seen];
  d.innerHTML=k?`<div class="dk"><div class="kx" style="--c:${kcol(seen)}"><img src="p-${seen}.webp" alt=""><div class="dm"><b>${k.name}</b><span>${esc(kingdom(k.k))}, ${L().lionNo(k.no)}</span></div><i class="kcr" style="${cry(seen)}"></i></div><div class="tx"><p>${k.text[lang]}</p><p><b>${L().k[seen][0]}.</b> ${L().k[seen][1]}</p></div><div class="da"><button type="button" class="ln" data-a="mapx">${L().back}</button>${seen==='glacior'?'':`<button type="button" class="go" data-a="with">${L().playK}</button>`}</div></div>`:`<div class="dk"><div class="dm"><b>${L().explore}</b><span>${L().exploreT}</span></div><div class="da"><button type="button" class="ln" data-a="mapx">${L().back}</button></div></div>`;insets()}

/* ---------- touch ---------- */
function cancel(){U={m:'idle'};mark();dock()}
function tap(i){
  if(view==='map'){const k=i<0?null:E.kingAt(D.K[D.T[i].k].terr.find(t=>D.T[t].seat));seen=k&&k!==seen?k:null;play(seen?'lift':'pick');paint();dock();if(seen){const t=D.K[D.T[i].k].terr;camAll=false;W.fly(W.frame(t,130,620,1300),650)}else overview();return}
  if(!G||view!=='game'||G.st.winner>=0)return;const st=G.st;
  if(!mine()||busy){if(i>=0&&!fast){const o=st.owner[i];toast(`${land(i)}: ${o<0?L().free:pname(o)}, ${L().w(st.n[i])}`)}return}
  if(i<0)return U.m==='idle'?undefined:cancel();
  if(U.m==='king')return kingTap(i);
  if(st.phase==='muster'){if(st.owner[i]===G.me)return put(i,1);const o=st.owner[i],k=E.kingAt(i);return toast(`${land(i)}: ${o<0?L().free:pname(o)}, ${L().w(st.n[i])}${k?`. ${KB[k].name}: ${L().k[k][1]}`:''}`)}
  /* how many go on: tap the target for all, the old land for none, anything else goes on at once */
  if(U.m==='move'){if(i===U.t||i===U.f){play('pick');U.n=i===U.t?U.max:0;return dock()}const n=U.n;U.n=n;return send({a:'mv',n},()=>tap(i))}
  if(U.m==='aim'&&i===U.t&&st.owner[i]!==G.me)return commit();
  if((U.m==='pick'||U.m==='aim')&&U.ts.includes(i)&&!(U.m==='aim'&&i===U.t))return aim(U.f,i);
  if(st.owner[i]===G.me){if(i===U.f)return cancel();if(E.canMove(st,i)&&reach(i).length)return pick(i);play('pick');U={m:'idle',info:i};mark();return dock()}
  /* a foreign land: the own pack next door with the best chance goes */
  const b=E.owned(st,G.me).filter(f=>E.canAttack(st,f,i)).map(f=>[E.forecast(st,f,i).c+(st.lion[G.me]===f?.04:0)+st.n[f]*.001,f]).sort((x,y)=>y[0]-x[0])[0];
  if(b)return aim(b[1],i);play('pick');U={m:'idle',info:i};mark();dock()}
function pick(f){play('lift');U={m:'pick',f,ts:reach(f)};mark();dock();inView([f,...foes(f)])}
function aim(f,t,roll){if(!roll)play('lift');U={m:'aim',f,t,ts:reach(f),n:G.st.n[f]-1,roll};mark();dock();inView([f,t])}
/* after a conquest: how many go on */
function move(){const[f,t,x]=G.st.mv;U={m:'move',f,t,n:x,max:x,in:G.st.n[t]};mark();dock();inView([f,t])}
/* move the camera only if something would be hidden */
function inView(l){const d=$('dock'),h=innerHeight-(innerWidth>=900?20:d.offsetHeight+TRAY);if(l.some(i=>{const q=F.at(i),s=W.project(q.x,q.y,q.z);return s.x<26||s.x>innerWidth-26||s.y<96||s.y>h-6}))look2(l,480)}
function put(t,n){U.at=t;play('drop');send({a:'put',t,n})}
function king(w){const st=G.st;if(!mine()||busy)return;if(U.m==='move')return send({a:'mv',n:U.n},()=>king(w));const r=st.rest[w]||0;if(U.m==='king'&&U.who===w)return cancel();
  play('lift');if(r||st.called||frozen(w))W.flash(E.seat(w),KB[w].c,.9);if(r)return toast(`${KB[w].name}, ${L().k[w][0]}: ${L().k[w][1]} ${L().rest(r)}.`);if(st.ice[E.seat(w)])return toast(L().frozen,true);if(st.called)return toast(L().called,true);
  U={m:'king',who:w,at:U.at,ts:E.KINGS[w].t==='none'?[]:E.targets(st,G.me,w)};mark();dock();if(U.ts.length&&innerWidth<700)overview(500)}
function kingTap(i){const st=G.st,t=E.KINGS[U.who].t;if(t==='none')return;
  if(i===U.t)return commit();
  if(t==='gate'||t==='move'){if(U.f===undefined){if(!U.ts.includes(i))return play('pick');play('lift');U.f=i;U.ts=E.targets(st,G.me,U.who,i)}else if(i===U.f){U.f=U.t=undefined;U.ts=E.targets(st,G.me,U.who)}else if(U.ts.includes(i)){play('lift');U.t=i;U.n=U.n||st.n[U.f]-1}else return}
  else{if(!U.ts.includes(i))return play('pick');play('lift');U.t=i}
  mark();dock()}
function commit(all){if(U.m==='aim')return send(G.st.owner[U.t]===G.me?{a:'march',f:U.f,t:U.t,n:U.n}:all===true?{a:'go',f:U.f,t:U.t,all:true}:{a:'go',f:U.f,t:U.t});if(U.m!=='king')return;const t=E.KINGS[U.who].t;if(t==='none')return send({a:'king',who:U.who});if(U.t===undefined)return;send(t==='gate'?{a:'king',who:U.who,f:U.f,t:U.t}:t==='move'?{a:'king',who:U.who,f:U.f,t:U.t,n:U.n}:{a:'king',who:U.who,t:U.t})}
/* fingers and mouse on the map: tap, drag, pinch, wheel */
(function(){const c=$('map'),pt=new Map();let mv=0,pd=0,t0=0,sx=0,sy=0;
  c.addEventListener('pointerdown',e=>{if(!W.ok)return;c.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===1){mv=0;t0=performance.now();sx=e.clientX;sy=e.clientY}else{mv=99;const p=[...pt.values()];pd=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])}});
  c.addEventListener('pointermove',e=>{const o=pt.get(e.pointerId);if(!o){if(e.pointerType==='mouse')hover(e);return}const dx=e.clientX-o[0],dy=e.clientY-o[1];pt.set(e.pointerId,[e.clientX,e.clientY]);
    if(pt.size===1){mv=Math.max(mv,Math.hypot(e.clientX-sx,e.clientY-sy));if(mv>9&&(view==='game'||view==='map')){W.pan(dx,dy);camAll=false;c.classList.add('drag');$('tip').hidden=true}}
    else if(pt.size===2){const p=[...pt.values()],n=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),x=(p[0][0]+p[1][0])/2,y=(p[0][1]+p[1][1])/2;if(pd>20&&n>20)W.zoom(pd/n,x,y);W.pan(dx/2,dy/2);pd=n;camAll=false}});
  const up=e=>{if(!pt.has(e.pointerId))return;pt.delete(e.pointerId);c.classList.remove('drag');if(e.type==='pointerup'&&mv<=9&&!pt.size&&performance.now()-t0<700){const b=view==='game'&&mine()&&!busy&&U.m==='idle'&&BF.find(b=>Math.hypot(b.x-e.clientX,b.y-e.clientY)<b.r);if(b){play('pick');W.flash(b.i,W.hexc(SGN[b.k][0]),.7);toast(`${land(b.i)}: ${V.dome[b.i]&&(b.k==='dome'||b.k==='heart')?shieldSay(b.i):SGN[b.k][1](b.v)}`)}else tap(W.hit(e.clientX,e.clientY))}};
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('pointerleave',()=>{$('tip').hidden=true});
  c.addEventListener('wheel',e=>{if(view!=='game'&&view!=='map')return;e.preventDefault();W.zoom(Math.exp(Math.max(-90,Math.min(90,e.deltaY))*.0017),e.clientX,e.clientY);camAll=false},{passive:false});
  let hv=-2;function hover(e){if(view!=='game'&&view!=='map'||!W.ok)return;const i=W.hit(e.clientX,e.clientY),t=$('tip');c.classList.toggle('hand',i>=0);if(i<0||view==='map'){t.hidden=true;hv=-2;return}if(i!==hv){hv=i;const st=G.st,o=st.owner[i],k=E.kingAt(i);t.innerHTML=`<b>${esc(land(i))}</b>${o<0?L().free:esc(pname(o))}, ${L().w(st.n[i])}${k?`<br>${L().throne}: ${KB[k].name}`:''}${st.ice[i]?`<br>${SIGN.ice}${L().iceS}`:''}${st.dome[i]?`<br>${SIGN[shieldOf(i)===2?'heart':'dome']}${shieldSay(i)}`:''}`}t.hidden=false;t.style.left=Math.min(innerWidth-t.offsetWidth-8,e.clientX+18)+'px';t.style.top=Math.max(8,e.clientY-t.offsetHeight-14)+'px'}
})();
/* the same lands as a list, for keyboard and screen reader */
function landList(){const l=$('lands');l.innerHTML=D.T.map((t,i)=>`<button type="button" data-i="${i}">${esc(t.n)}</button>`).join('');l.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)tap(+b.dataset.i)});l.addEventListener('focusin',e=>{const b=e.target.closest('[data-i]');if(!b||!G||view!=='game')return;const i=+b.dataset.i,o=G.st.owner[i];b.setAttribute('aria-label',`${land(i)}, ${kingdom(D.T[i].k)}, ${o<0?L().free:pname(o)}, ${L().w(G.st.n[i])}${D.T[i].seat?', '+L().throne:''}`);W.flash(i,[1,1,1],.7)})}
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(S.on)S.skip();else if(DU.on)DU.skip();else if(!dlg.open&&view==='game'&&U.m!=='idle')cancel()});

/* ---------- playing back what happened ---------- */
const lively=()=>!fast&&view==='game'&&!document.hidden,note=(s,p)=>{G.log.push([G.st.round,p===undefined?-1:rel(p),s]);if(G.log.length>120)G.log.shift();G.last=s;const x=$('ds');if(x&&!mine())x.textContent=s};
const who=pname,fxN=t=>L().t[t]?L().t[t][0]:'';
/* words and sides of the small powers, for the battle scene */
const DT={fx:f=>f==='armor'?KB.adamantis.name:fxN(f),side:f=>['mery','ulton','obsidian','ultcat'].includes(f)?'d':'a',beat:(a,b)=>L().beat(a,b),hold:(a,b)=>L().beatD(a,b),tie:(a,b)=>L().tie(a,b),tieA:(a,b)=>L().tieA(a,b),buzz:true},quick=(i,n,my)=>Math.min(3.2,(my?1.22:1.5)*Math.pow(1.26,i)*Math.max(1,n/6));
const paintOf=t=>`inset:auto;left:50%;top:50%;width:760%;height:auto;max-width:none;object-fit:fill;transform:translate(-${(D.T[t].x/1536*100).toFixed(1)}%,-${((D.T[t].y-14)/1024*100).toFixed(1)}%)`;
/* e: event of the rules. Everything is shown first, then the map takes over the state. */
async function show(e){const id=run;if(!e)return;
  if(DU.on&&e.k!=='go'){await shut();if(run!==id)return}
  if(e.k==='put'){if(e.p!==G.me&&lively()){await follow([e.t]);if(run!==id)return}V.n[e.t]+=e.n;if(lively()){F.put(e.t,W.PAL[rel(e.p)],e.n);float(e.t,'+'+e.n,'up');if(e.p!==G.me)play('drop')}paint();if(e.p!==G.me&&lively())await sleep(130);return}
  if(e.k==='undo'){V.n[e.t]-=e.n;paint();return}
  if(e.k==='march'){if(e.p!==G.me){await follow([e.f,e.t]);if(run!==id)return}V.n[e.f]-=e.n;if(lively()){play('march');if(e.lead){V.lion[e.p]=e.t}paint();if(e.way&&e.way.length>2)for(let i=1;i<e.way.length;i++)await F.march(e.way[i-1],e.way[i],W.PAL[rel(e.p)]);else await F.march(e.f,e.t,W.PAL[rel(e.p)]);if(run!==id)return;float(e.t,'+'+e.n,'up')}sync();paint();return}
  if(e.k==='mv'){if(e.n>0){V.n[e.f]-=e.n;if(lively()){play('march');paint();await F.march(e.f,e.t,W.PAL[rel(e.p)]);if(run!==id)return;float(e.t,'+'+e.n,'up')}}sync();paint();return}
  if(e.k==='go'){await fight(e);return}
  if(e.k==='king'){await call(e);return}
  if(e.k==='turn'){for(const x of e.evs){await between(x);if(run!==id)return}sync()}}
/* the battle scene goes, the camera draws back over the map */
async function shut(l){const c=DU.close();insets();if(l){if(innerWidth>=700)overview(420);else{camAll=false;W.fly(W.frame(l,l.length>2?88:120,l.length>2?560:700,1150),380)}}await c}
let idleT=0; // online: the attacker may simply stop, then the scene closes by itself
async function fight(e){const id=run,{p,q,f,t}=e,my=p===G.me,me=my||q===G.me,cp=W.PAL[rel(p)],cq=q<0?W.PAL[4]:W.PAL[rel(q)],big=lively()&&cine&&me,seat=D.T[t].seat,K=e.king,over=e.win||!E.canAttack(G.st,f,t)||!my&&!G.net,key=[G.match||0,p,f,t].join();
  clearTimeout(idleT);if(DU.on&&(!big||DU.key!==key)){await shut();if(run!==id)return}
  if(lively()&&!DU.on){const c=follow([f,t]);await Promise.race([c,sleep(big?60:210)]);if(run!==id)return}
  if(lively()){if(!big){paint();play('whoosh');await F.charge(f,t,cp,seat);play('clash');if(run!==id)return}
    else{
      if(!DU.on){paint();if(K&&my&&!(G.met||(G.met={}))[K]){G.met[K]=1;play('stir');await S.king(K,{name:KB[K].name,quote:L().k[K][2],ms:1700});if(run!==id)return}
        const lp=(x,c)=>x?[c+' +'+E.B.lion]:[],r0=e.rolls[0],a={img:G.img[p],name:who(p),land:land(f),n:e.n0,col:cp,chips:lp(e.lead,L().lion)},d=q<0?K?{img:kimg(K),name:KB[K].name,land:land(t),n:e.was,col:KB[K].c,chips:lp(1,L().king)}:{img:'map.webp?v=11',at:paintOf(t),name:land(t),land:L().guards,n:e.was,col:W.PAL[4]}:{img:G.img[q],flip:/^(r\d\.webp|lion\.jpg)$/.test(G.img[q]),name:who(q),land:land(t),n:e.was,col:cq,chips:lp(r0.bd>(r0.fx.includes('ulton')?1:0),L().lion)};
        await DU.open({a,d,frame:[f,t],key,hint:L().faster});if(run!==id)return}
      const n=e.rolls.length;for(let i=0;i<n;i++){await DU.roll(e.rolls[i],DT,quick(i,n,my));if(run!==id)return}
      if(over){const good=e.win===my,kn=K&&KB[K].name,last=e.rolls[n-1];if(last.fx.includes('bark'))DU.chip('a','BARK +'+e.plus);if(last.fx.includes('ultcat'))DU.chip('d',fxN('ultcat'));if(last.fx.includes('wolfswap'))DU.chip('a',fxN('wolfswap'));
        await DU.end({win:e.win,good,word:K&&my?e.win?L().passed:L().failed:my?e.win?L().won:L().repel:e.win?L().lost:L().held,sub:K&&my?e.win?L().passS(kn):L().failS(kn):my?e.win?L().wonS(land(t)):L().repelS(land(t)):e.win?L().lostS(land(t)):L().heldS(land(t)),ms:my?seat||q>=0?1450:900:1300,sound:()=>play(good?my?'win':'held':'lose')});if(run!==id)return;
        await shut([f,t]);if(run!==id)return}
      else if(!my){DU.say(L().thinks(esc(who(p))));idleT=setTimeout(()=>{if(run===id&&DU.on&&DU.key===key)shut(realm(G.me))},8000)}}}
  const old=q<0?-1:rel(q);V.n[f]=e.n0-e.al;V.n[t]=Math.max(1,e.was-e.dl);
  if(e.win){V.owner[t]=p;V.n[f]-=e.in;V.n[t]=e.in+(e.plus||0)+(e.oath||0);V.ice[t]=V.dome[t]=0;V.done[f]=1;V.done[t]=E.canAct(G.st,t)?0:1;if(e.lead)V.lion[p]=t;if(e.flee!==undefined)V.lion[q]=e.flee;if(e.esc!==undefined)V.n[e.esc]++;if(e.out!==undefined)V.lion[e.out]=-1;
    note(L().l.take(who(p),land(t),q<0?'':who(q),my),p);if(e.crown)note(L().l.join(KB[e.crown].name,who(p),my),p);if(e.out!==undefined)note(L().l.out(who(e.out),e.out===G.me),e.out);
    if(e.crown&&my&&lively())coming=e.crown;
    if(lively()){F.won(f,t,old,seat?KB[E.kingAt(t)].c:cp,seat);if(e.al&&!big)float(f,'−'+e.al,'dn');if(e.esc!==undefined)float(e.esc,'+1','up')}paint();
    if(e.crown&&my&&lively()){play('shard');if(cine&&S.ok){await sleep(420);if(run!==id)return;const k=e.crown;setTimeout(()=>play(k),160);await S.king(k,{name:KB[k].name,text:L().follows('').trim(),quote:L().k[k][3],ms:1750});if(run!==id)return}else await sleep(700);if(run!==id)return;await gain(e.crown);if(run!==id)return}
    else if(lively())await sleep(seat?700:me?380:300)}
  else{if(over&&(q>=0||my))note(q>=0?L().l.hold(who(q),land(t),who(p),q===G.me,my):L().l.fail(who(p),land(t),my),q>=0?q:p);if(lively()&&!DU.on){F.held(t,cq);if(!big){if(e.dl)float(t,'−'+e.dl,'dn');if(e.al)float(f,'−'+e.al,'dn')}}paint();if(lively()&&!DU.on)await sleep(me?420:360)}
  if(run!==id)return;sync();await wholes();paint();hud()}
/* a kingdom in one hand */
async function wholes(){const st=G.st;for(let p=0;p<st.players.length;p++)for(const k of E.kingdoms(st,p))if(G.realm[k]!==p){G.realm[k]=p;note(L().l.realm(who(p),kingdom(k),p===G.me),p);if(lively()&&p===G.me){play('kingdom');F.realm(D.K[k].terr,KB[E.kingAt(D.K[k].terr.find(t=>D.T[t].seat))].c);S.ribbon({img:G.img[p],title:L().realm(kingdom(k)),sub:L().realmS,col:HEX[0],ms:1300});await sleep(1150)}}
  for(const k in G.realm)if(!E.full(st,G.realm[k],k))delete G.realm[k]}
function applyHits(e){(e.hit||[]).forEach(([l,v])=>{V.n[l]+=v});if(e.who==='auron')V.dome[e.t===undefined?e.at:e.t]=1;if(e.who==='glacior')V.ice[e.t===undefined?e.at:e.t]=1;if(e.who==='amorin')V.owner[e.t===undefined?e.at:e.t]=e.p;paint()}
async function call(e){const id=run,k=e.who,me=e.p===G.me||e.q===G.me||e.t!==undefined&&V.owner[e.t]===G.me;if(e.p===G.me)G.calls++;note(L().l.king(who(e.p),KB[k].name,L().k[k][0],e.p===G.me),e.p);
  if(lively()){setTimeout(()=>play(k),120);if(cine&&S.ok&&me)await S.king(k,{name:KB[k].name,text:L().k[k][0],quote:e.p===G.me?'':L().by(who(e.p)),ms:e.p===G.me?1400:1650});else{S.ribbon({img:ktok(k),title:KB[k].name,sub:`${who(e.p)}: ${L().k[k][0]}`,col:kcol(k),ms:1200});await sleep(620)}if(run!==id)return;
    const ctx={t:e.t===undefined?G.st.lion[e.p]:e.t,f:e.f,hit:e.hit,text:float,apply(){if(k==='maremor'){V.n[e.f]-=e.n;V.n[e.t]+=e.n;if(e.lead)V.lion[e.p]=e.t;float(e.t,'+'+e.n,'up');paint()}else if(k==='nyxar'){V.gate=[e.f,e.t];paint()}else if(k==='adamantis')paint();else applyHits(e)},early:k==='nyxar'};
    if(ctx.t<0)ctx.t=E.seat(k);await follow(e.f===undefined?[ctx.t]:[e.f,ctx.t]);if(run!==id)return;await F.power(k,ctx);if(run!==id)return}
  {sync();if(e.out!==undefined)note(L().l.out(who(e.out),e.out===G.me),e.out);await wholes();paint();hud()}}
/* between two turns: the heart pulls, a free king wakes, Croots grow */
async function between(x){const id=run;
  if(x.t==='croots'){V.n[x.at]++;note(L().l.croots(land(x.at)),G.st.cur);if(lively()){float(x.at,'+1','up');F.put(x.at,[.4,1,.5],1);play('bonus')}paint();return}
  if(x.t==='pull'){note(L().pull(x.need));if(lively()){play('heart');W.shake(.3);D.T.forEach((t,i)=>{if(t.seat){const p=F.at(i);W.fx.ring(p.x,p.y,{z:p.z+2,r:120,c:KB[E.kingAt(i)].c,ms:900})}});hud();$('hud').classList.add('pop');setTimeout(()=>$('hud').classList.remove('pop'),1500);await sleep(900)}return}
  if(x.t==='fade'){if(G.st.round===E.B.fade.from)note(L().l.fade);x.hit.forEach(([t,v])=>{V.n[t]+=v;if(lively())float(t,'−'+-v,'dn')});paint();if(lively())await sleep(420);return}
  if(x.t==='stir'){const k=x.who,me=x.p===G.me;note(L().l.stir(KB[k].name,L().k[k][4]));
    if(lively()){play('stir');if(cine&&S.ok&&me){setTimeout(()=>play(k),500);await S.king(k,{name:KB[k].name,text:cap(L().k[k][4]),ms:1700})}else{S.ribbon({img:ktok(k),title:KB[k].name,sub:cap(L().k[k][4]),col:kcol(k),ms:1500});await sleep(780);play(k)}if(run!==id)return;
      await follow([x.at]);if(run!==id)return;await F.power(k,{t:x.at,hit:x.hit,text:float,apply(){applyHits(Object.assign({},x,{p:-1,t:x.at}))}});if(run!==id)return;hud()}
    else applyHits(Object.assign({},x,{p:-1,t:x.at}))}}
const cap=s=>s[0].toUpperCase()+s.slice(1);

/* ---------- a match against kings ---------- */
const saved=()=>{const s=store.get('lhk2-save',null);return s&&s.st&&s.st.v===4&&s.st.winner<0?s:null};
function save(){if(!G||G.net)return;if(G.st.winner>=0)store.del('lhk2-save');else store.set('lhk2-save',{st:G.st,img:G.img,lion:G.lion,lvl:G.lvl,log:G.log.slice(-60),calls:G.calls,realm:G.realm,soon:G.soon})}
function newGame(){
  const l=lion(),r=[0,1,2].slice(0,cfg.num),pl=[{name:'You',tat:l.tat,rar:l.rar}].concat(r.map(i=>({name:TX.en.packs[i],ai:cfg.lvl,tat:'none',rar:'common'}))),st=E.create(pl,Math.random,{homes:[E.seat(cfg.home)],mode:cfg.mode});
  begin({st,me:0,img:[l.image,...r.map(rimg)],lion:l,lvl:cfg.lvl,log:[],calls:0,realm:{},net:null},true)}
function resume(){const s=saved();if(!s)return go('home');begin(Object.assign({me:0,net:null},s),false)}
/* set the table; fresh: with the story and the big entrance */
async function begin(g,fresh){
  run++;const id=run;let told=false;intro=!!fresh;if(W.flying)W.flight(null,{cut:true});S.stop();DU.stop();lower();unbox();const e=document.querySelector('.end');if(e)e.remove();G=g;G.last='';coming='';busy=true;fast=false;U={m:'idle'};sync();if(cine)window.LHKDice.warm();E.owned(G.st,G.me).map(E.kingAt).filter(Boolean).forEach(S.want);for(let p=0;p<G.st.players.length;p++)E.kingdoms(G.st,p).forEach(k=>G.realm[k]=p);
  if(fresh&&!G.net&&!store.get('lhk7-tale',0)){store.set('lhk7-tale',1);await Promise.race([LHKHeart.warm(),sleep(3000)]);if(run!==id)return;await tale();if(run!==id)return;told=true}
  /* the flight of the story ends in the view of the match, otherwise the camera rises from the ground */
  go('game');if(told){paint();W.flight(null,{d:2.3});overview(2500)}else{overview(0);paint(true)}if(fresh){note(L().l.start);play('deal');if(!told){W.cam.s=720;W.cam.y=640;W.sweep(2300);overview(2300)}await sleep(told?1900:1500);if(run!==id)return;G.st.players.forEach((_,p)=>setTimeout(()=>{if(run!==id)return;const s=G.st.players[p].home,q=F.at(s),c=W.PAL[rel(p)];W.fx.light(q.x,q.y,{z:130,r:250,c:c.map(v=>v*1.05),ms:1300,hold:.3});W.fx.ring(q.x,q.y,{z:q.z+2,r:150,c,ms:900});W.flash(s,c,.62)},p*260));await sleep(700+G.st.players.length*260);if(run!==id)return}
  busy=intro=false;save();turn()}
const got=new Set();function ahead(){const st=G.st,k=new Set();D.T.forEach((t,i)=>{const w=E.kingAt(i);if(!w)return;if(st.owner[i]>=0)S.want(w);if(st.owner[i]===G.me||t.nb.some(x=>st.owner[x]===G.me)){k.add(w);S.want(w)}});if(st.next)S.want(st.next);k.forEach(w=>{if(!got.has(w)){got.add(w);new Image().src=kimg(w)}})}
function turn(){
  if(!G)return;const st=G.st;sync();if(cine&&view==='game')ahead();if(st.winner>=0)return finish();U={m:'idle'};
  if(st.cur===G.me){fast=false;hud();paint();dock();if(view==='game'){play('horn');S.ribbon({img:G.img[G.me],title:L().yourTurn,sub:L().round(st.round),col:HEX[0],ms:1150});look2(realm(G.me),700)}tell(L().yourTurn);warn(soon());if(st.mv)move();return}
  hud();paint();dock();if(!G.net)rivals()}
/* Sudden Death: said once, one round before a shard less is enough */
function soon(){const st=G.st,g=G,r=st.round,n=E.needAt(st.players.length,r+1,st.mode);if(n>=st.need||g.soon===r)return 0;g.soon=r;save();const s=L().soon(n);note(s);tell(s);
  setTimeout(()=>{if(G===g&&view==='game'&&g.st.winner<0&&g.st.round===r&&lively()){play('heart',{v:.6});S.ribbon({img:'herz.webp',cls:'hz',title:L().modes.sudden,sub:s,col:'#c79bff',ms:2900})}},1250);return 2900}
/* someone is about to win */
function warn(late){const st=G.st;if(st.winner>=0)return;for(let p=0;p<st.players.length;p++)if(p!==G.me&&st.players[p].alive&&E.thrones(st,p)>=st.need){const g=G;setTimeout(()=>{if(G===g&&view==='game'&&G.st.winner<0&&mine())toast(L().warn(pname(p),E.thrones(G.st,p)),true)},1300+(late||0));return}
  if(st.next&&st.round>=E.B.stir-1){const n=st.next;setTimeout(()=>{if(G&&mine()&&view==='game'&&G.st.next===n)toast(L().wakesT(KB[n].name,cap(L().k[n][4])))},1300+(late||0))}}
async function rivals(){const id=run;busy=true;let shown=-1;
  while(G&&run===id&&G.st.winner<0&&G.st.cur!==G.me){const p=G.st.cur;if(p!==shown){shown=p;hud();dock();if(lively()){play('enemy');await sleep(420)}if(run!==id)return}
    const m=E.ai(G.st),e=E.act(G.st,m)||E.act(G.st,{a:'end'})||E.act(G.st,{a:'put',t:E.owned(G.st,p)[0],n:999});if(!e)break;await show(e);if(run!==id)return;if(!fast&&e.k!=='put'){save();hud();await sleep(e.k==='turn'?120:150)}else if(fast)await 0;
    if(!E.owned(G.st,G.me).length)break}
  if(!G||run!==id)return;busy=false;fast=false;save();if(!G.st.players[G.me].alive&&G.st.winner<0)return finish();turn()}
function hurry(){if(!G||G.net)return;fast=true;S.stop();DU.stop();dock()}
/* a move of the player */
async function send(m,then){
  if(!mine()||busy)return;if(then)U.then=then;if(G.net)return window.LHKOnline.move(m);
  const id=run,e=E.act(G.st,m);if(!e)return;const f=U;U={m:'idle',at:m.a==='put'||m.a==='undo'?U.at:undefined};
  if(m.a==='put'||m.a==='undo'){show(e);sync();if(G.st.phase==='act')U={m:'idle'};paint();hud();dock();save();return}
  busy=true;if(m.a==='end'){play('march');if(E.thrones(G.st,G.me)>=G.st.need&&G.st.winner<0)toast(L().warnMe)}mark();dockBusy();await show(e);if(run!==id)return;busy=false;save();if(G.st.winner>=0)return finish();if(m.a==='end')return turn();after(e,f)}
const dockBusy=()=>$('dock').querySelectorAll('button').forEach(b=>b.disabled=true);
/* what comes next after a move of the player */
async function after(e,f){hud();paint();const id=run,st=G.st;
  if(f&&f.then&&e.k==='mv'){dock();return f.then()}
  if(e.k==='go'&&!e.win){const can=E.canAttack(st,e.f,e.t);
    if(DU.on){if(can){dock();const c=E.forecast(st,e.f,e.t),x=await DU.ask([['x',L().retreat,'ln'],['all',L().toEnd,'ln'],['go',L().rollOn,'go']],L().chance(word(c.c)===4?100:Math.max(1,Math.round(c.c*100))));if(run!==id||!mine()||x==='gone')return;if(x!=='x')return send(x==='all'?{a:'go',f:e.f,t:e.t,all:true}:{a:'go',f:e.f,t:e.t})}
      await shut(realm(G.me));if(run!==id)return;return dock()}
    if(can)return aim(e.f,e.t,e.rolls[e.rolls.length-1]);return dock()}
  if(st.mv)return move();
  if(e.k==='king'&&e.who==='nyxar'&&E.canAttack(st,e.f,e.t))return aim(e.f,e.t);
  const t=e.k==='king'?undefined:e.t;if(t!==undefined&&E.canAct(st,t)&&foes(t).length){U={m:'pick',f:t,ts:reach(t),on:e.k!=='march'};mark();inView([t,...foes(t)])}else if(innerWidth<700&&(e.k==='king'||e.k==='go'))look2(realm(G.me),520);dock()}
/* ---------- end ---------- */
function finish(){
  const st=G.st,w=st.winner,win=w===G.me,out=!win&&!st.players[G.me].alive&&w<0,s=w>=0?E.thrones(st,w):0;S.stop();DU.stop();$('toast').classList.remove('on');busy=false;fast=false;U={m:'idle'};sync();paint();hud();dock();store.del('lhk2-save');if(view!=='game')return;
  const me=st.players[G.me],lost=out||!win&&!me.alive&&w<0,wn=w>=0?esc(pname(w)):'';play(win?'victory':'defeat');if(win)setTimeout(()=>play('heart'),5200);
  const e=document.createElement('div');e.className='end'+(win?' win':'');curtain(win);
  e.innerHTML=`${win||w<0?'':`<img src="${esc(G.img[w])}" alt="" style="--c:${HEX[rel(w)]}">`}<h2>${win?L().heart:lost?L().overOut:G.net?L().nOver(wn):L().over(wn)}</h2><p>${win?st.win==='all'?L().heartAll:st.win==='heart'?L().heartS(s):st.win==='left'?L().nWin.left:L().nWin.limit(G.limit,s):lost?L().overOutS:G.net&&st.win!=='heart'?st.win==='left'?L().nWin.left:st.win==='limit'?L().nWin.limit(G.limit,s):'':L().overS(s)}</p>
  <div class="st"><div><b>${G.limit?Math.min(st.round,G.limit):st.round}</b>${L().rounds}</div><div><b>${me.won}</b>${L().conq}</div><div><b>${me.lost}</b>${L().fallen}</div><div><b>${G.calls}</b>${L().calls}</div></div><div class="eb" id="eb">${G.net?'':`<button type="button" class="go" data-e="again">${L().again}</button>`}${win?`<a class="ln" style="color:inherit;text-decoration:none" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${encodeURIComponent(L().shareT(G.limit?Math.min(st.round,G.limit):st.round,G.lion.id))}&url=${encodeURIComponent('https://thecronosfamily.com/game/')}">${L().share}</a>`:''}${G.net?'':`<button type="button" class="ln" data-e="menu">${L().toMenu}</button>`}</div>`;
  document.body.append(e);if(win)sparks(e);e.addEventListener('click',x=>{const b=x.target.closest('[data-e]');if(!b)return;play('pick');e.remove();lower();G=null;run++;if(b.dataset.e==='again')newGame();else go('home')});
  dispatchEvent(new CustomEvent('lhk:result',{detail:{mode:G.net?'pvp':'kings',win,rounds:st.round,players:st.players.length,level:G.lvl,lion:G.lion.id,address:addr}}));if(G.net)window.LHKOnline.ended(e)}
/* the world after the last turn: with the whole heart over the golden mountain, or in the red dusk */
let CT=null;
const crown=()=>Object.fromEntries(ORDER.map(k=>[k,{i:E.seat(k),c:KB[k].c,z:SPIRE[k]||0}]));
function curtain(win){lower();document.body.classList.add('fin');const tall=innerWidth<innerHeight,o=V?V.owner.map(rel):Array(42).fill(-1),k=tall?1.42:.98,q=win?[]:gems(30,.55);W.arrow(null);W.look({});W.drift(false);W.inset({t:0,b:innerHeight*(tall?.46:.40),l:0,r:0});W.state({owner:o,awake:win,flags:[],gems:win?gems(26,1):q});LT.forEach(l=>l.el.hidden=true);if(wk){wk.el.remove();wk=null}
  W.mood(win?[1.08,1.01,.90]:[.92,.86,.98],win?[.95,.62,.20,.22]:[.75,.05,.10,.42]);const y=tall?0:-128,q2=tall?0:-.05;W.flight([[tall?854:800,470+y,1150*k,.84+q2,-.40],[818,440+y,1020*k,.92+q2,0],[tall?782:836,470+y,1150*k,.84+q2,.40],[818,500+y,1280*k,.76+q2,0]],{d:6.5,loop:true,ease:2.4});
  /* victory: the ten crystals leave their thrones and become one heart again, joined to every kingdom by light */
  let stop=()=>{},H=null;const R=tall?212:150,g=win?gems(26,1):[],go=setTimeout(()=>{if(!win)return;if(!LHKHeart.ok){stop=F.unite(CORE,rays(),120);return}H=LHKHeart.scene({at:CORE,kings:crown(),R,up:26,take:j=>{const k=g.findIndex(q=>q.i===j);if(k>=0)g.splice(k,1);W.state({owner:o,awake:true,flags:[],gems:g})}});play('rise');H.join().then(()=>{if(CT===me)stop=F.unite(CORE,rays(),R*.80+26)})},900),me=()=>{clearTimeout(go);stop();if(H)H.stop();W.flight(null,{d:1.6});W.mood()};CT=me}
function lower(){document.body.classList.remove('fin');if(CT){const f=CT;CT=null;f()}}
/* light rises over the whole heart */
function sparks(e){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const c=document.createElement('canvas'),x=c.getContext('2d');e.append(c);const d=Math.min(2,devicePixelRatio||1),cs=ORDER.map(k=>KB[k].c.map(v=>Math.round(v*255)).join()),p=Array.from({length:70},()=>({x:Math.random(),y:Math.random(),v:.03+Math.random()*.08,s:1+Math.random()*3.4,c:cs[Math.floor(Math.random()*cs.length)],f:Math.random()*9}));let l=0;
  const f=t=>{if(!c.isConnected)return;requestAnimationFrame(f);const w=e.clientWidth,h=e.clientHeight;if(c.width!==Math.round(w*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const dt=Math.min(.05,(t-l)/1000);l=t;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);x.globalCompositeOperation='lighter';for(const q of p){q.y-=q.v*dt;if(q.y<-.05){q.y=1.05;q.x=Math.random()}const a=.35+.6*Math.pow(.5+.5*Math.sin(t/420+q.f),2),X=(q.x+Math.sin(t/1700+q.f)*.012)*w,Y=q.y*h,g=x.createRadialGradient(X,Y,0,X,Y,q.s*5);g.addColorStop(0,`rgba(${q.c},${a})`);g.addColorStop(.25,`rgba(${q.c},${a*.5})`);g.addColorStop(1,`rgba(${q.c},0)`);x.fillStyle=g;x.fillRect(X-q.s*5,Y-q.s*5,q.s*10,q.s*10)}};requestAnimationFrame(f)}

/* ---------- the story, once before the first match ---------- */
const SEATS=D.T.map((t,i)=>t.seat?i:-1).filter(i=>i>=0),CORE=E.seat('aurelius'),rays=()=>SEATS.map(i=>[i,KB[E.kingAt(i)].c]),gems=(up,on)=>SEATS.map(i=>({i,c:KB[E.kingAt(i)].c,on,up,z:SPIRE[E.kingAt(i)]||0}));
/* the First Heart beats over the golden mountain, breaks into ten crystals, and the camera follows them from throne to throne */
function tale(){return new Promise(done=>{const t=$('tale'),n=L().tale.length,tall=innerWidth<innerHeight,far=tall?1.18:.92;let i=-1,to=0,b1=0,over=false,g=[],tm=[];
  const sky=now=>W.state({owner:Array(42).fill(-1),awake:true,flags:[],gems:g,now}),all=gems(30,1);
  document.body.dataset.view='tale';W.drift(false);W.inset({t:0,b:0,l:0,r:0});W.arrow(null);W.look({});sky(true);
  W.flight([...(tall?[[800,640,1463,.84,-.16],[822,600,1333,.87,-.02],[806,585,1263,.90,.08]]:[[800,535,1000,.86,-.16],[822,492,910,.90,-.02],[806,482,870,.92,.08]]),[560,570,800*far,.98,-.30],[420,650,720*far,1.0,-.10],[700,700,760*far,1.0,.34],[1060,540,760*far,.98,.30],[1100,360,820*far,.94,.05],[800,420,1050*far,.90,-.12]],{d:2});
  const ok=LHKHeart.ok;if(!ok){g=[{i:CORE,c:[1,.80,.52],on:4.6,up:92}];sky(true)}
  const H=ok&&LHKHeart.scene({at:CORE,kings:crown(),R:tall?236:172,up:30,beat:()=>{if(!b1)play('heart')},land:j=>{if(over)return;g.push(all.find(q=>q.i===j));sky()}});if(H)H.show();
  const burst=()=>{if(b1)return;b1=1;tm.forEach(clearTimeout);play('shatter');play('sweep',{v:.7});if(H)H.burst().then(H.stop);else{g=all;sky();F.shatter(CORE,rays(),120)}};
  tm.push(setTimeout(()=>{if(!b1&&H){H.crack();play('shatter',{v:.4,r:1.6})}},2650),setTimeout(()=>{if(!over)burst()},3350));
  const next=()=>{clearTimeout(to);if(++i>=n){if(over)return;over=true;burst();t.onclick=null;t.className='out';setTimeout(()=>{t.hidden=true;t.innerHTML=''},620);return done()}const s=L().tale[i],img=i===n-1?`<img class="li" src="${esc(lion().image)}" alt="">`:'',old=t.querySelector('div:not(.bye)'),d=document.createElement('div');if(i>0)burst();
    if(old){old.classList.add('bye');setTimeout(()=>old.remove(),480)}d.innerHTML=`${img}<p>${s[0]}</p><p>${s[1]}</p>`;t.append(d);play(['sweep','stir','horn'][i]);to=setTimeout(next,i===0?6600:i===n-1?4200:4800)};
  t.className='';t.innerHTML=`<button type="button">${L().skip}</button>`;t.querySelector('button').onclick=e=>{e.stopPropagation();i=99;next()};t.hidden=false;t.onclick=next;next()})}
/* ---------- menu during a match ---------- */
const sw=(x,t,s,v)=>`<button type="button" class="sw" data-s="${x}" role="switch" aria-checked="${v}"><span>${t}${s?`<small>${s}</small>`:''}</span><i aria-hidden="true"></i></button>`;
function menu(again){if(again!==1)play('pick');box(`<h2>${L().menu}</h2>${sw('snd',L().sound,'',Sfx.on)}${sw('cine',L().scenes,L().scenesS,cine)}<div class="lr"><span>${GLOBE}${L().lang}</span><div class="sg" role="group" aria-label="${L().lang}">${Object.keys(LANGS).map(c=>`<button type="button" data-lg="${c}" lang="${c}" aria-label="${LANGS[c]}" aria-pressed="${c===lang}">${c.toUpperCase()}</button>`).join('')}</div></div><div class="vs"><button type="button" class="go" data-x="close">${L().back}</button><button type="button" class="ln sm" data-x="how">${L().how}</button><button type="button" class="ln sm" data-x="log">${L().log}</button><button type="button" class="ln sm" data-x="quit">${G&&G.net?L().nLeave:L().toMenu}</button></div>`,{how:()=>box(`<h2>${L().how}</h2><div class="bd" style="overflow:visible"><div style="padding:0">${howHtml()}</div></div><div class="vs"><button type="button" class="go" data-x="ok">${L().close}</button></div>`),log:logBox,quit:()=>{if(G&&G.net)return window.LHKOnline.quit();run++;S.stop();DU.stop();busy=false;fast=false;save();go('home')}});
  dlg.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{if(b.dataset.s==='snd'){Sfx.toggle();snd();b.setAttribute('aria-checked',Sfx.on)}else{cine=!cine;store.set('lhk-cine2',cine);b.setAttribute('aria-checked',cine)}});
  dlg.querySelectorAll('[data-lg]').forEach(b=>b.onclick=()=>{play('pick');setLang(b.dataset.lg);menu(1);const n=dlg.querySelector('[data-lg][aria-pressed=true]');if(n)n.focus()})}
function logBox(){let r=0;box(`<h2>${L().log}</h2><ul class="lo">${G.log.slice().reverse().map(([n,p,s])=>`${n!==r&&(r=n)?`<h3>${L().round(n)}</h3>`:''}<li style="--c:${p<0?'#5a68a8':HEX[p]}">${esc(s)}</li>`).join('')}</ul><div class="vs"><button type="button" class="go" data-x="ok">${L().close}</button></div>`)}
$('bMenu').onclick=()=>menu();

/* ---------- start ---------- */
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{insets();if(view==='game'&&G){if(camAll)overview(300);else look2(realm(G.me),300)}else if(view==='map')overview(300)},180)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
window.LHKUI={$,esc,store,L,cfg,lion,lname,lionCard,lionRow,walletBtn,box,unbox,toast,frame,go,refresh,PAGES,begin,show,sync,paint,hud,dock,turn,after,finish,tell,play,sleep,sw,KB,HEX,note,ktok,LIVE,overview,shut,modePick,modeT,send,tap,king,commit,
  get G(){return G},set G(v){G=v},get V(){return V},get U(){return U},set U(v){U=v},get view(){return view},get page(){return page},get addr(){return addr},get wmsg(){return wsay()},get run(){return run},bump(){return++run},set busy(v){busy=v},get busy(){return busy},set fast(v){fast=v},get fast(){return fast},busyDock:dockBusy};
(async()=>{
  labels();landList();const B=window.LHKStart||{step(){},fail(){},done:()=>({})};B.step(.24);
  W.kings=TOK.map(k=>({src:ktok(k),c:KB[k].c}));let ok=false;try{await Promise.race([document.fonts.load('800 40px "Alegreya Sans"','0123456789'),sleep(2500)]);ok=await W.init($('map'),D,'',B.step)}catch(e){console.error(e);return B.fail(L().noFile)}
  if(!ok)return B.fail(L().noGL,false);S.init($('scene'));DU.init($('duel'));LHKHeart.warm();startWallet();
  /* from the picture to the living map: the same view, the same moment. A button that was tapped in the meantime does its work now */
  const b=B.done(),c=b&&b.cam;go('home');paint(true);$('menu').firstElementChild.style.animation='none';if(c){W.start(c,3.6);W.fly({x:768,y:512,s:c.rest},3600)}else W.fly({x:768,y:512,s:W.maxSpan()*.80},0);
  dispatchEvent(new Event('lhk:ready'));if(window.LHKOnline)window.LHKOnline.start();if(b&&b.tap&&view==='home')act(b.tap)})();
})();
