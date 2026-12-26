/* Lionhearts Kingdoms – connection to the match server (free play against other people, no tokens, no stakes).
   Holds one match, reconnects by itself and hands every message to the game. */
(function(){
'use strict';
const API=String(window.LHK_PVP_API||'https://lhk-pvp.thecronosfamily.workers.dev').replace(/\/$/,''),KEY='lhk-net',TOK='lhk-net-sign';
const mem={};const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return mem[k]||null}},set(k,v){mem[k]=v;try{v?localStorage.setItem(k,JSON.stringify(v)):localStorage.removeItem(k)}catch(e){}}};
let S=null,ws=null,up=false,tries=0,timer=0,beat=0,last=0,off=0,onMsg=()=>{},onLine=()=>{};
async function http(path,body){
  let r;try{r=await fetch(API+path,Object.assign({signal:AbortSignal.timeout?AbortSignal.timeout(25000):undefined},body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{}))}catch(e){throw new Error('offline')}
  const j=await r.json().catch(()=>null);if(!j)throw new Error('offline');if(!j.ok)throw new Error(j.error||'error');return j}
/* game and server must know the same rules */
const RULES=5;let fits=false;async function fit(){if(fits)return;if((await http('/')).version!==RULES)throw new Error('version');fits=true}
const line=v=>{if(up!==v){up=v;onLine(v)}};
function drop(){clearTimeout(timer);clearInterval(beat);const w=ws;ws=null;if(w){w.onopen=w.onmessage=w.onclose=w.onerror=null;try{w.close()}catch(e){}}}
function dial(){
  if(!S)return;drop();const w=ws=new WebSocket(API.replace(/^http/,'ws')+'/ws/'+S.code);last=Date.now();
  w.onopen=()=>w.send(JSON.stringify({a:'hi',key:S.key}));
  w.onmessage=e=>{last=Date.now();if(e.data==='pong')return;let m;try{m=JSON.parse(e.data)}catch(x){return}
    if(m.room&&m.room.now)off=m.room.now-Date.now();if(m.t==='sync'){tries=0;line(true)}onMsg(m)};
  w.onclose=e=>{if(ws!==w)return;ws=null;clearInterval(beat);line(false);
    if(e.code>=4000&&e.code<4100){const why={4001:'tab',4003:'out',4004:'gone'}[e.code]||'left';if(e.code!==4001)store.set(KEY,null);S=null;onMsg({t:'closed',why});return}
    again()};
  w.onerror=()=>{};
  /* a dead mobile connection does not always report itself: ask every few seconds */
  beat=setInterval(()=>{if(ws!==w)return;if(Date.now()-last>24000){drop();line(false);again();return}if(w.readyState===1)try{w.send('ping')}catch(e){}},8000)}
function again(){clearTimeout(timer);if(!S)return;const n=tries++;timer=setTimeout(async()=>{
    if(n&&n%3===2){try{await http('/info/'+S.code)}catch(e){if(e.message==='gone'){store.set(KEY,null);S=null;onMsg({t:'closed',why:'gone'});return}}}dial()},Math.min(8000,[300,900,2000,4000][n]||6000))}
/* back from the wallet app, the lock screen or a tunnel: reconnect at once */
const wake=()=>{if(!S||document.hidden)return;if(!ws||ws.readyState>1||Date.now()-last>12000){tries=0;dial()}else if(ws.readyState===1)try{ws.send('ping')}catch(e){}};
document.addEventListener('visibilitychange',wake);addEventListener('online',wake);addEventListener('pageshow',wake);
const enter=r=>{S={code:r.code,key:r.key};store.set(KEY,Object.assign({at:Date.now()},S));tries=0;dial();return S};
window.LHKNet={
  api:API,
  on(m,l){onMsg=m;onLine=l},
  open:()=>http('/open').then(j=>j.list),info:c=>http('/info/'+encodeURIComponent(c)).then(j=>j.room),
  create:o=>fit().then(()=>http('/create',o)).then(enter),join:o=>fit().then(()=>http('/join',o)).then(enter),
  saved(){const s=store.get(KEY);return s&&s.code&&s.key&&Date.now()-s.at<6*36e5?s:null},
  resume(){const s=this.saved();if(!s||S)return!!S;S={code:s.code,key:s.key};tries=0;dial();return true},
  send(m){if(ws&&ws.readyState===1&&up){ws.send(JSON.stringify(m));return true}return false},
  quit(){store.set(KEY,null);S=null;drop();up=false},
  leave(){this.send({a:'leave'});const w=ws;store.set(KEY,null);S=null;clearInterval(beat);clearTimeout(timer);ws=null;up=false;if(w){w.onmessage=w.onclose=null;setTimeout(()=>{try{w.close()}catch(e){}},600)}},
  now:()=>Date.now()+off,get up(){return up},get code(){return S&&S.code},
  /* one free signature a week shows that the wallet is yours; it is never a transaction */
  token(a){const t=store.get(TOK);return t&&t.a===a.toLowerCase()&&t.x>Date.now()+6e5?t.t:''},
  async prove(a){const message='Lionhearts Kingdoms\nThis free signature shows that the Lions in this wallet are yours. It is not a transaction.\nWallet: '+a+'\nIssued: '+new Date().toISOString();
    const signature=await window.LHKWallet.sign(message,a),t=(await http('/auth',{message,signature})).token;store.set(TOK,{a:a.toLowerCase(),t,x:+t.split('.')[1]});return t},
  forget(){store.set(TOK,null)}
};
})();
