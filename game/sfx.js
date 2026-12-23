/* Lionhearts Kingdoms – sound. War drums, horns, low strings and choir.
   sounds.mp3 holds every effect, one after the other (table below: start, length in seconds); music.mp3 loops quietly under the board.
   Played with the FluidR3 GM sound library (MIT licence, Frank Wen). */
(function(){
'use strict';
const MAP={"lift": [0.1, 0.75], "pick": [1.05, 0.6], "drop": [1.85, 0.8], "deal": [2.85, 2.9], "whoosh": [5.95, 0.75], "dice": [6.9, 1.21], "dice2": [8.31, 0.91], "clash": [9.42, 1.7], "hit": [11.32, 1.1], "horn": [12.62, 3.3], "enemy": [16.12, 2.5], "win": [18.82, 3.1], "lose": [22.12, 3.3], "held": [25.62, 2.4], "shard": [28.22, 3.6], "kingdom": [32.02, 5.0], "bonus": [37.22, 1.5], "victory": [38.92, 9.6], "defeat": [48.72, 8.0]},LOOP=51.2,VOL={horn:.8,enemy:.7,win:.85,lose:.8,kingdom:.9,shard:.8,pick:.7,lift:.8};
let A=null,fx=null,bed=null,buf={},raw={},on=true,live=[],bg=null,want=false;const last={};
try{on=JSON.parse(localStorage.getItem('lhk-sound')??'true')!==false}catch(e){}
const load=n=>raw[n]||(raw[n]=fetch(n+'.mp3').then(r=>{if(!r.ok)throw new Error(n);return r.arrayBuffer()}).catch(()=>{raw[n]=null;return null}));
const decode=n=>{if(buf[n]||!A)return;const p=load(n);p.then(b=>b&&!buf[n]?new Promise((ok,no)=>A.decodeAudioData(b.slice(0),ok,no)):null).then(b=>{if(b){buf[n]=b;if(n==='music')bgStart()}}).catch(()=>{})};
function ready(){
  if(!on||document.hidden)return false;
  if(!A){const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;try{A=new C()}catch(e){return false}
    const c=A.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=4;c.connect(A.destination);fx=A.createGain();fx.gain.value=.95;fx.connect(c);bed=A.createGain();bed.gain.value=.26;bed.connect(c);decode('sounds');if(want)decode('music')}
  if(A.state!=='running'&&A.resume)A.resume().catch(()=>{});return A.state==='running'}
function play(n,x){
  if(!ready()||!buf.sounds)return;if(n==='dice'&&x<500)n='dice2';const m=MAP[n];if(!m)return;const t=A.currentTime;if(last[n]&&t-last[n]<.05)return;last[n]=t;
  const s=A.createBufferSource(),g=A.createGain(),skip=n==='clash'?.12:0;s.buffer=buf.sounds;g.gain.value=VOL[n]||1;s.connect(g);g.connect(fx);s.start(t,m[0]+skip,m[1]-skip);s.g=g;live.push(s);s.onended=()=>{live=live.filter(z=>z!==s)};
  if(bed&&m[1]>2.2){const b=bed.gain;b.cancelScheduledValues(t);b.setTargetAtTime(.1,t,.12);b.setTargetAtTime(.26,t+m[1]*.8,.7)}}
function cut(){if(!A)return;const t=A.currentTime;live.splice(0).forEach(s=>{try{s.g.gain.setTargetAtTime(0,t,.05);s.stop(t+.3)}catch(e){}})}
function bgStart(){if(bg||!want||!on||!A||!buf.music)return;bg=A.createBufferSource();bg.buffer=buf.music;bg.loop=true;bg.loopStart=.05;bg.loopEnd=.05+LOOP;const g=A.createGain(),t=A.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+2.5);bg.connect(g);g.connect(bed);bg.g=g;bg.start(t,.05)}
function bgStop(){if(!bg)return;const b=bg,t=A.currentTime;bg=null;try{b.g.gain.cancelScheduledValues(t);b.g.gain.setTargetAtTime(0,t,.25);b.stop(t+1.4)}catch(e){}}
function music(v){if(want===v)return;want=v;if(v){if(on)load('music');if(A){decode('music');bgStart()}}else bgStop()}
/* browsers start audio only after a touch */
for(const e of['pointerup','touchend','keydown'])addEventListener(e,()=>{if(on&&ready()){decode('sounds');if(want){decode('music');bgStart()}}},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!A)return;if(document.hidden)A.suspend();else if(on)A.resume()});
if(on)load('sounds');
window.LHKSfx={play,cut,music,get on(){return on},set(v){on=v;try{localStorage.setItem('lhk-sound',v)}catch(e){}if(v){ready();decode('sounds');if(want){decode('music');bgStart()}}else{cut();bgStop()}},names:Object.keys(MAP),get state(){return{ctx:A&&A.state,sounds:!!buf.sounds,music:!!bg,live:live.length}}};
})();
