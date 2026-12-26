/* Lionhearts Kingdoms – free matches against other people: lobby, waiting room, clock and playback.
   The server (lhk-pvp) knows the rules and the state; this file only shows what it reports. */
(function(){
'use strict';
const UI=window.LHKUI,E=window.LHKEngine,S=window.LHKScene,DU=window.LHKDuel,W=window.LHKWorld,Net=window.LHKNet,{$,esc,store,L,frame,box,unbox,toast,play,sleep,HEX}=UI;
if(!Net){window.LHKOnline={lobby(){toast(L().nErr.offline,true)},start(){},back(){return false},move(){},quit(){},ended(){}};return}
let N=null,olist=null,otime=0,nbusy=false,nmsg='',inv=null; // N: the room as the server reports it
const nset=Object.assign({name:'',size:2,open:true,boost:true,mode:'sudden'},store.get('lhk-net-setup',{})),nkeep=()=>store.set('lhk-net-setup',nset);
const myName=()=>nset.name.trim()||(UI.lion().id?'Lion '+UI.lion().id:L().basic),tag=l=>`${L().r[l.rar]}${l.tat==='none'?'':', '+L().t[l.tat][0]}`,pic=l=>l.image||'lion.jpg';
if(!E.MODES.includes(nset.mode))nset.mode='sudden';
const gm=r=>r&&r.mode==='normal'?'normal':'sudden',lobbyOn=()=>UI.view==='page'&&UI.page==='net';
function lobby(){UI.go('page',N?'room':'net');if(!N)openLoad()}
/* ---------- lobby ---------- */
function openHtml(){if(olist===null)return`<p>${L().nLoad}</p>`;if(olist==='off')return`<p class="warnp">${L().nErr.offline}</p>`;if(!olist.length)return`<p>${L().nNone}</p>`;
  return olist.map(o=>`<button type="button" class="om" data-o="${esc(o.code)}"${nbusy?' disabled':''}><img src="${esc(pic(o.lion))}" alt=""><span><b>${esc(o.host)}</b><small>${L().modes[gm(o)]}. ${o.boost?tag(o.lion):L().nEqual}</small></span><em>${o.n}/${o.size}</em></button>`).join('')}
async function openLoad(){if(!lobbyOn()||N||document.hidden)return;otime=Date.now();try{olist=await Net.open()}catch(e){olist='off'}const e=$('ol');if(e)e.innerHTML=openHtml()}
setInterval(()=>{if(Date.now()-otime>9500)openLoad()},2500);
UI.PAGES.net=()=>{const l=UI.lion(),iv=inv&&inv.room;
  $('menu').innerHTML=frame(L().online,`${inv?`<section class="inv"><h2>${iv?L().nInv(esc(iv.host)):L().nInvC(esc(inv.code))}</h2>${iv?`<p>${L().nSeats(iv.n,iv.size)} ${L().mode}: ${L().modes[gm(iv)]}.${iv.boost?'':' '+L().nEqual+'.'}</p>`:''}<div class="two"><button type="button" class="ln" id="ix">${L().cancel}</button><button type="button" class="go" id="ij"${nbusy?' disabled':''}>${L().nJoin}</button></div></section>`:''}
  ${nmsg?`<p class="warnp" role="alert">${nmsg}</p>`:''}${inv?'':`<section><p>${L().nIntro}</p></section>`}
  <section><h2>${L().yourLion}</h2>${UI.wmsg?`<p role="status">${UI.wmsg}</p>`:''}${UI.lionCard(l)}${UI.lionRow()}${UI.addr?'':`<div>${UI.walletBtn()}</div>`}<label class="fld">${L().nName}<input id="nn" type="text" maxlength="14" autocomplete="nickname" placeholder="${esc(l.id?'Lion '+l.id:L().basic)}" value="${esc(nset.name)}"></label></section>
  ${inv?'':`<section><h2>${L().nList}</h2><div id="ol">${openHtml()}</div></section>
  <section><h2>${L().nNew}</h2><div class="sg" role="group" aria-label="${L().nSize}">${[2,3,4].map(n=>`<button type="button" data-n="${n}" aria-pressed="${nset.size===n}">${n} ${L().nSize}</button>`).join('')}</div><h3>${L().mode}</h3>${UI.modePick(nset.mode,nset.size,1)}${UI.sw('open',L().nOpen,L().nOpenS,nset.open)}${UI.sw('boost',L().nBoost,L().nBoostS,nset.boost)}<div class="two"><button type="button" class="go" id="nc"${nbusy?' disabled':''}>${nbusy?L().nLoad:L().nCreate}</button></div></section>
  <section><form id="cf"><label class="fld">${L().nCode}<span><input id="cc" type="text" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE"><button type="submit" class="ln"${nbusy?' disabled':''}>${L().nJoin}</button></span></label></form><p>${L().nRules(90,15)}</p></section>`}`);
  $('nn').oninput=e=>{nset.name=e.target.value;nkeep()};
  if(inv){$('ij').onclick=()=>enter(o=>Net.join(Object.assign(o,{code:inv.code})));$('ix').onclick=()=>{inv=null;nmsg='';plain();UI.refresh();openLoad()};return}
  $('nc').onclick=()=>enter(o=>Net.create(Object.assign(o,{size:nset.size,open:nset.open,boost:nset.boost,mode:nset.mode})));
  $('cf').onsubmit=e=>{e.preventDefault();const c=$('cc').value.trim().toUpperCase();if(c.length===5)enter(o=>Net.join(Object.assign(o,{code:c})));else{$('cc').focus();toast(L().nErr.code,true)}}};
$('menu').addEventListener('click',e=>{if(UI.view!=='page')return;const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.o)enter(o=>Net.join(Object.assign(o,{code:d.o})));else if(d.n){nset.size=+d.n;nkeep();play('pick');UI.refresh()}else if(d.m&&lobbyOn()){nset.mode=d.m;nkeep();play('pick');UI.refresh()}else if(d.s==='open'||d.s==='boost'){nset[d.s]=!nset[d.s];nkeep();play('pick');UI.refresh()}});
const plain=()=>{if(/[?&]g=/.test(location.search))history.replaceState(null,'',location.pathname+location.hash)};
/* own Lions need one free signature, otherwise anybody could play with them */
const askSign=()=>new Promise(ok=>box(`<h2>${L().nSign}</h2><p>${L().nSignT}</p><div class="vs"><button type="button" class="go" data-x="s">${L().nSignY}</button><button type="button" class="ln" data-x="b">${L().nSignN}</button></div>`,{s:()=>ok('sign'),b:()=>ok('basic')},()=>ok(null)));
async function enter(f){
  if(nbusy)return;const l=UI.lion(),o={name:myName(),lion:l.id||0};
  try{
    if(l.id&&UI.addr){o.token=Net.token(UI.addr);if(!o.token){const a=await askSign();if(!a)return;if(a==='basic'){o.lion=0;if(!nset.name.trim())o.name=L().basic}else{nbusy=true;nmsg=L().nSignW;UI.refresh();o.token=await Net.prove(UI.addr)}}}
    nbusy=true;nmsg='';if(UI.view==='page')UI.refresh();await f(o);inv=null;plain();
  }catch(e){if(e.message==='token')Net.forget();nmsg=L().nErr[e.code===4001?'refused':e.message]||L().nErr.error}
  nbusy=false;if(!N&&UI.view==='page'){UI.refresh();const w=$('menu').querySelector('.warnp');if(w)w.scrollIntoView({block:'center'})}}

/* ---------- waiting room ---------- */
const link=()=>(UI.LIVE?location.origin+location.pathname.replace(/index\.html$/,''):'https://thecronosfamily.com/game/')+'?g='+N.code;
async function share(){const url=link(),text=L().nShareT;try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:'Lionhearts Kingdoms',text,url});return}await navigator.clipboard.writeText(url);toast(L().nCopied)}catch(e){if(e.name==='AbortError')return;box(`<h2>${L().nInvite}</h2><p style="overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${esc(url)}</p><div class="vs"><button type="button" class="go" data-x="c">${L().close}</button></div>`)}}
UI.PAGES.room=()=>{const r=N;if(!r)return UI.PAGES.net();const cnt=r.phase==='count',host=r.host===r.you;
  $('menu').innerHTML=frame(L().online,`<section><p>${L().nCodeL}</p><div class="code">${esc(r.code)}</div></section>
  <section aria-live="polite">${cnt?`<h2>${L().nStart} <span id="cd"></span></h2>`:`<h2>${r.pl.length<r.size?L().nWait(r.size-r.pl.length):L().nWaitOn}</h2>`}${cnt||r.pl.length>=r.size?'':`<div class="two"><button type="button" class="go" id="sh">${L().nInvite}</button></div>`}
  <div>${r.pl.map((p,i)=>`<div class="om${p.on?'':' off'}"><img src="${esc(pic(p.lion))}" alt=""><span><b>${esc(p.name)}${i===r.you?` (${L().you})`:''}</b><small>${p.on?tag(p.lion):L().nAway}</small></span></div>`).join('')}${Array.from({length:r.size-r.pl.length},()=>`<div class="om free"><i></i><span>${L().nFree}</span></div>`).join('')}</div>
  ${host&&!cnt&&r.pl.length>1&&r.pl.length<r.size&&r.pl.every(p=>p.on)?`<div class="two"><button type="button" class="ln" id="gg">${L().nGo(r.pl.length)}</button></div>`:''}</section>
  <section><p>${L().mode}</p><h2>${L().modes[gm(r)]}</h2><p>${UI.modeT(gm(r),Math.max(2,cnt?r.pl.length:r.size),1)} ${L().nRules(Math.round(r.turn/1000),r.limit)}</p><p>${L().nKing}${r.boost?'':' '+L().nEqual+'.'}</p><div><button type="button" class="lk" id="lv" style="padding:0">${L().nLeave}</button></div></section>`);
  if($('sh'))$('sh').onclick=share;if($('gg'))$('gg').onclick=()=>out({a:'go'});$('lv').onclick=()=>{Net.leave();N=null;lobby()}};

/* ---------- match ---------- */
const out=m=>{if(Net.send(m))return true;toast(L().nLost,true);return false};
/* setting up may go on at once, everything else waits for the answer of the server */
function move(m){if(m.a==='put'||m.a==='undo')return void out(m);if(!out(m))return;UI.busy=true;UI.busyDock();W.look({})}
const who=(p,i)=>UI.G&&i===UI.G.me?L().you:p.name;
function table(r,log){const me=r.pl[r.you];return{st:r.st,me:r.you,name:r.pl.map(p=>p.name),img:r.pl.map((p,i)=>i===r.you||p.lion.image?pic(p.lion):`r${(i-r.you+r.pl.length)%r.pl.length}.webp`),lion:Object.assign({},me.lion,{rar:r.st.players[r.you].rar,tat:r.st.players[r.you].tat}),lvl:'net',log:log||[],calls:0,realm:{},net:r.pl,limit:r.limit,match:r.match}}
const Q=[];let pump=false;
function drop(){Q.length=0;UI.bump();S.stop();DU.stop();UI.busy=false;UI.fast=false;unbox();const e=document.querySelector('.end');if(e)e.remove()}
function onNet(m){const g=UI.G;
  if(m.t==='closed'){Q.length=0;const was=g&&g.net;if(was&&g.st.winner>=0){N=null;again();return}N=null;if(was){drop();UI.G=null}
    if(m.why==='tab'){if(was)lobby();box(`<h2>${L().nTab}</h2><div class="vs"><button type="button" class="go" data-x="h">${L().nHere}</button></div>`,{h:()=>Net.resume()});return}
    if(m.why!=='left')nmsg=L().nErr[m.why]||'';if(was||UI.page==='room')lobby();return}
  if(m.room&&m.room.you<0){Net.quit();return onNet({t:'closed',why:'gone'})}
  if(m.t==='pres'){N=m.room;if(g&&g.net){if(g.net.length===N.pl.length)g.net=N.pl;UI.hud()}else if(UI.page==='room')UI.refresh();return}
  if(m.t==='sync'){Q.length=0;N=m.room;
    if(N.st&&(N.phase==='play'||N.phase==='done')){const old=g&&g.net&&g.match===N.match,done=old&&g.st.winner>=0;if(done&&N.phase==='done')return again();drop();UI.begin(table(N,old?g.log:[]),false)}
    else{if(g&&g.net){drop();UI.G=null}if(UI.G)return;UI.go('page','room')}return}
  if(m.t==='no'){N=m.room;if(g&&g.net&&N.st&&!Q.length&&!pump){DU.stop();g.st=N.st;UI.busy=false;UI.U={m:'idle'};UI.sync();UI.paint();UI.hud();UI.dock()}if(m.why==='notready')toast(L().nWaitOn,true);return}
  Q.push(m);if(!pump)drain()}
async function drain(){pump=true;try{while(Q.length){UI.fast=Q.length>5||document.hidden;await one(Q.shift())}}finally{pump=false;UI.fast=false}}
async function one(m){const e=m.ev,r=m.room,id=UI.run,g=UI.G;N=r;
  if(e.k==='join'){play('horn');if(navigator.vibrate)navigator.vibrate(80);if(g&&g.net)return again();if(UI.view==='page')UI.go('page','room');return}
  if(e.k==='room'){if(g&&g.net&&g.st.winner>=0&&r.phase==='done')return again();if(g&&g.net){drop();UI.G=null}return UI.go('page','room')}
  if(e.k==='start'){drop();if(navigator.vibrate)navigator.vibrate([60,60,60]);return UI.begin(table(r),true)}
  if(!g||!g.net||!r.st)return;g.st=r.st;if(g.net.length===r.pl.length)g.net=r.pl;const p=e.p,me=p===g.me,U=UI.U;
  if(e.k==='late'){if(DU.on)await UI.shut();if(UI.run!==id)return;const s=me?L().nLateMe:L().nLate(g.name[p]);UI.note(L().nLate(who(r.pl[p],p)),p);toast(s,true);for(const[t,n]of e.put||[]){await UI.show({k:'put',p,t,n});if(UI.run!==id)return}UI.U={m:'idle'};UI.sync();UI.paint();UI.dock();return}
  if(e.k==='out'){if(DU.on)await UI.shut();if(UI.run!==id)return;const w=me?L().nOutMe:(e.why==='time'?L().nOutT:L().nOutL)(g.name[p]);UI.note(w,p);UI.sync();UI.paint();UI.hud();UI.dock();if(g.st.winner>=0)return UI.finish();toast(w,true);await sleep(500);return}
  if(e.k!=='put'&&e.k!=='undo'){if(me)UI.U={m:'idle'};UI.busy=true}
  await UI.show(e);if(UI.run!==id)return;UI.busy=false;
  if(e.k==='put'||e.k==='undo'){UI.sync();if(me&&g.st.phase==='act')UI.U={m:'idle'};UI.paint();UI.hud();UI.dock();return}
  UI.sync();if(g.st.winner>=0)return UI.finish();
  if(e.k==='turn'){UI.turn();if(g.st.cur===g.me){if(navigator.vibrate)navigator.vibrate([60,60,60])}else if(!UI.fast&&UI.view==='game'){play('enemy');S.ribbon({img:g.img[g.st.cur],title:g.name[g.st.cur],sub:L().round(g.st.round),col:HEX[(g.st.cur-g.me+g.st.players.length)%g.st.players.length],ms:1000})}return}
  UI.paint();UI.hud();if(me)UI.after(e,U);else UI.dock()}
function quit(){box(`<h2>${L().nLeaveQ}</h2><p>${L().nLeaveT}</p><div class="vs"><button type="button" class="go" data-x="n">${L().cancel}</button><button type="button" class="ln" data-x="y">${L().nLeaveY}</button></div>`,{y:exit})}
function exit(){Net.leave();drop();N=null;UI.G=null;lobby()}
/* after the match: once more, or back */
function again(){const e=$('eb');if(!e||!UI.G||!UI.G.net)return;const o=N?N.pl.filter((p,i)=>i!==N.you&&!p.left):[],me=N&&N.pl[N.you],x=e.querySelector('a');
  e.querySelectorAll('p,button').forEach(b=>b.remove());const d=document.createElement('template');d.innerHTML=(!o.length?`<p>${L().nAlone}</p>`:me&&me.again?`<p>${L().nAgainW}</p>`:`${o.some(p=>p.again)?`<p>${L().nAgainO(esc(o.filter(p=>p.again).map(p=>p.name).join(', ')))}</p>`:''}<button type="button" class="go" data-b="a">${L().nAgain}</button>`);
  e.insertBefore(d.content,x||null);const b=document.createElement('button');b.type='button';b.className='ln';b.dataset.b='l';b.textContent=L().nLobby;e.append(b);
  e.onclick=v=>{const t=v.target.closest('[data-b]');if(!t)return;if(t.dataset.b==='l')exit();else if(out({a:'again'})&&me){me.again=true;again()}}}
/* clock of the match, runs on the time of the server */
let warned='';const mmss=ms=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function tick(){const c=$('clk'),g=UI.G,on=!!(g&&g.net&&N&&N.phase==='play'&&N.st&&UI.view==='game');c.hidden=!on;const cd=$('cd');if(cd&&N&&N.phase==='count')cd.textContent=Math.max(1,Math.ceil((N.end-Net.now())/1000));
  const mine=on&&N.st.cur===g.me;document.title=(mine?'● '+L().yourTurn+' – ':'')+'Lionhearts Kingdoms';if(!on)return;if(!Net.up){c.className='low';c.textContent=L().nLost;return}
  const left=Math.max(0,Math.min(N.turn,N.end-Net.now())),low=left<15000;c.className=(mine?'me':'')+(low?' low':'');c.textContent=(mine?L().yourTurn:g.name[N.st.cur])+' '+mmss(left);
  if(mine&&left<10500&&warned!==N.match+':'+N.st.round){warned=N.match+':'+N.st.round;play('lift');if(navigator.vibrate)navigator.vibrate(120)}}
setInterval(tick,250);
function start(){
  Net.on(onNet,()=>{if(N)tick()});const g=(/[?&]g=([2-9a-zA-Z]{5})(?:&|$)/.exec(location.search)||[])[1],sv=Net.saved(),code=g&&g.toUpperCase();
  const look=()=>{inv={code,room:null};lobby();Net.info(code).then(r=>{if(!inv||inv.code!==code)return;if(r.phase!=='wait'||r.n>=r.size){inv=null;nmsg=r.phase==='wait'?L().nErr.full:L().nErr.started;plain()}else inv.room=r;if(!N&&lobbyOn())UI.refresh()}).catch(e=>{if(!inv)return;if(e.message==='gone'){inv=null;plain()}nmsg=L().nErr[e.message]||L().nErr.error;if(!N&&lobbyOn())UI.refresh()})};
  if(sv&&(!code||code===sv.code)){Net.resume();plain()}
  else if(sv)Net.info(sv.code).then(r=>{if(r.phase==='play'){Net.resume();plain()}else look()}).catch(look);
  else if(code)look()}
window.LHKOnline={lobby,start,move,quit,ended:again,back(){if(UI.page==='room'){Net.leave();N=null;lobby();return true}return false},get room(){return N}};
})();
