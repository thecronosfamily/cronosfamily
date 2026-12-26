/* Lionhearts Kingdoms – sound. War drums, horns, low strings and choir.
   sounds.mp3 holds every effect, one after the other (table below: start, length in seconds); music.mp3 loops quietly under the board.
   Played with the FluidR3 GM sound library (MIT licence, Frank Wen). */
(function(){
'use strict';
const MAP={"lift": [0.1, 0.75], "pick": [1.05, 0.6], "drop": [1.85, 0.8], "deal": [2.85, 2.9], "whoosh": [5.95, 0.75], "clash": [6.9, 1.7], "hit": [8.8, 1.1], "horn": [10.1, 3.3], "enemy": [13.6, 2.5], "win": [16.3, 3.1], "lose": [19.6, 3.3], "held": [23.1, 2.4], "shard": [25.7, 3.6], "kingdom": [29.5, 5.0], "bonus": [34.7, 1.5], "victory": [36.4, 9.6], "defeat": [46.2, 8.0], "duel": [54.4, 1.45], "strike": [56.05, 2.2], "march": [58.45, 0.9], "sweep": [59.55, 1.5], "heart": [61.25, 1.9], "nyxar": [63.35, 2.9], "zeravex": [66.45, 2.5], "auron": [69.15, 3.0], "sylvarion": [72.35, 2.9], "adamantis": [75.45, 2.5], "aurelius": [78.15, 2.7], "ignarok": [81.05, 3.0], "maremor": [84.25, 3.0], "amorin": [87.45, 2.6], "glacior": [90.25, 2.8], "stir": [93.25, 2.6], "tick1": [96.05, 0.8], "tick2": [97.05, 0.8], "tick3": [98.05, 0.8], "cast": [99.05, 1.25], "rise": [100.5, 1.35], "shatter": [102.05, 1.5], "parry": [103.75, 1.6]},LOOP=51.2,VOL={horn:.75,enemy:.55,win:.8,lose:.75,held:.8,kingdom:.9,shard:.75,pick:.55,lift:.6,drop:.75,march:.8,whoosh:.7,stir:.8,duel:.8,strike:1,tick1:.5,tick2:.42,tick3:.36,cast:.6,rise:.55,shatter:.85,parry:.8,nyxar:.95,zeravex:.9,ignarok:1};
let A=null,fx=null,bed=null,buf={},raw={},on=true,live=[],bg=null,want=false;const last={};
try{on=JSON.parse(localStorage.getItem('lhk-sound')??'true')!==false}catch(e){}
const load=n=>raw[n]||(raw[n]=fetch(n+'.mp3?v=11').then(r=>{if(!r.ok)throw new Error(n);return r.arrayBuffer()}).catch(()=>{raw[n]=null;return null}));
const decode=n=>{if(buf[n]||!A)return;const p=load(n);p.then(b=>b&&!buf[n]?new Promise((ok,no)=>A.decodeAudioData(b.slice(0),ok,no)):null).then(b=>{if(b){buf[n]=b;if(n==='music')bgStart()}}).catch(()=>{})};
/* iPhone: the ring/silent switch mutes web sound. A page that says it is a player (iOS 16.4+), or that keeps a silent clip running (older), is heard anyway. */
let hush=null;
const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function session(v){
  try{if(navigator.audioSession){navigator.audioSession.type=v?'playback':'auto';return}}catch(e){}
  if(!ios)return;
  if(!hush){const n=8000,b=new Uint8Array(44+n).fill(128),d=new DataView(b.buffer),t=(o,x)=>[...x].forEach((c,i)=>b[o+i]=c.charCodeAt(0));
    t(0,'RIFF');d.setUint32(4,36+n,true);t(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);t(36,'data');d.setUint32(40,n,true);
    hush=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));hush.loop=true;hush.setAttribute('playsinline','')}
  if(v)hush.play().catch(()=>{});else hush.pause()}
function ready(){
  if(!on||document.hidden)return false;
  if(!A){session(true);const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;try{A=new C()}catch(e){return false}
    const c=A.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=4;c.connect(A.destination);fx=A.createGain();fx.gain.value=.95;fx.connect(c);bed=A.createGain();bed.gain.value=.26;bed.connect(c);decode('sounds');if(want)decode('music')}
  if(A.state!=='running'&&A.resume)A.resume().catch(()=>{});return A.state==='running'}
/* x: v volume, r speed; a sound with a number at the end is one of several of its kind */
function play(n,x){
  if(!ready()||!buf.sounds)return;if(n==='tick')n+=1+Math.floor(Math.random()*3);const m=MAP[n];if(!m)return;const t=A.currentTime,small=n.startsWith('tick');if(last[n]&&t-last[n]<(small?.02:.05))return;if(small&&live.length>14)return;last[n]=t;
  const s=A.createBufferSource(),g=A.createGain(),skip=n==='clash'?.12:n==='whoosh'?.05:0;s.buffer=buf.sounds;g.gain.value=(VOL[n]||1)*(x&&x.v||1);if(x&&x.r)s.playbackRate.value=x.r;s.connect(g);g.connect(fx);s.start(t,m[0]+skip,m[1]-skip);s.g=g;live.push(s);s.onended=()=>{live=live.filter(z=>z!==s)};
  if(bed&&m[1]>2.2){const b=bed.gain;b.cancelScheduledValues(t);b.setTargetAtTime(.1,t,.12);b.setTargetAtTime(.26,t+m[1]*.8,.7)}}
function cut(){if(!A)return;const t=A.currentTime;live.splice(0).forEach(s=>{try{s.g.gain.setTargetAtTime(0,t,.05);s.stop(t+.3)}catch(e){}})}
function bgStart(){if(bg||!want||!on||!A||!buf.music)return;bg=A.createBufferSource();bg.buffer=buf.music;bg.loop=true;bg.loopStart=.05;bg.loopEnd=.05+LOOP;const g=A.createGain(),t=A.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+2.5);bg.connect(g);g.connect(bed);bg.g=g;bg.start(t,.05)}
function bgStop(){if(!bg)return;const b=bg,t=A.currentTime;bg=null;try{b.g.gain.cancelScheduledValues(t);b.g.gain.setTargetAtTime(0,t,.25);b.stop(t+1.4)}catch(e){}}
function music(v){if(want===v)return;want=v;if(v){if(on)load('music');if(A){decode('music');bgStart()}}else bgStop()}
/* browsers start audio only after a touch */
for(const e of['pointerup','touchend','keydown'])addEventListener(e,()=>{if(!on)return;if(hush&&hush.paused)session(true);const go=()=>{decode('sounds');if(want){decode('music');bgStart()}};
  if(ready())go();else if(A)A.resume().then(go).catch(()=>{})},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!A)return;if(document.hidden){A.suspend();if(hush)hush.pause()}else if(on)A.resume().catch(()=>{})});
/* the map comes first, the sounds follow as soon as it stands (or with the first touch) */
addEventListener('lhk:ready',()=>{if(on)load('sounds')},{once:true});
const set=v=>{on=v;try{localStorage.setItem('lhk-sound',v)}catch(e){}if(v){session(true);ready();decode('sounds');if(want){decode('music');bgStart()}}else{cut();bgStop();session(false)}};
window.LHKSfx={play,cut,music,set,toggle(){set(!on)},get on(){return on},names:Object.keys(MAP),get state(){return{ctx:A&&A.state,sounds:!!buf.sounds,music:!!bg,live:live.length}}};
})();
