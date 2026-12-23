/* Lionhearts Kingdoms – sound. Everything is synthesised in the browser, no audio files. */
(function(){
'use strict';
let A=null,out=null,wet=null,on=true,live=[];
try{on=JSON.parse(localStorage.getItem('lhk-sound')??'true')!==false}catch(e){}
function graph(ctx){const g=ctx.createGain(),c=ctx.createDynamicsCompressor(),v=ctx.createConvolver(),w=ctx.createGain(),n=Math.floor(ctx.sampleRate*1.5),b=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let k=0;k<2;k++){const d=b.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}
  v.buffer=b;w.gain.value=.34;g.gain.value=.62;c.threshold.value=-16;c.ratio.value=5;g.connect(c);w.connect(v);v.connect(g);c.connect(ctx.destination);A=ctx;out=g;wet=w;return ctx}
function ready(){if(!on||document.hidden)return false;if(!A){const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;try{graph(new C())}catch(e){return false}}if(A.state!=='running'&&A.resume)A.resume().catch(()=>{});return A.state==='running'}
const keep=(n,end)=>{live.push(n);n.onended=()=>{live=live.filter(x=>x!==n)};n.stop(end)};
function env(t,a,peak,d,room){const g=A.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(out);if(room){const s=A.createGain();s.gain.value=room;g.connect(s);s.connect(wet)}return g}
function tone(f,t,d,p,type,room,f2,a){const o=A.createOscillator(),e=env(t,a||.005,p,d,room);o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(e);o.start(t);keep(o,t+d+(a||.005)+.05)}
let nb=null,nr=0;function noise(t,d,p,type,f,q,room,f2,a){if(!nb||nr!==A.sampleRate){nr=A.sampleRate;nb=A.createBuffer(1,nr,nr);const x=nb.getChannelData(0);for(let i=0;i<nr;i++)x[i]=Math.random()*2-1}
  const s=A.createBufferSource(),b=A.createBiquadFilter();s.buffer=nb;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q||1;s.connect(b);b.connect(env(t,a||.002,p,d,room));s.start(t,Math.random()*.8);keep(s,t+d+(a||.002)+.05)}
/* brass: detuned saws through a filter that opens and closes */
function brass(f,t,d,p){const g=A.createGain(),l=A.createBiquadFilter(),s=A.createGain();l.type='lowpass';l.Q.value=1.2;l.frequency.setValueAtTime(f*1.5,t);l.frequency.linearRampToValueAtTime(f*5.5,t+.13);l.frequency.linearRampToValueAtTime(f*2.2,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+.07);g.gain.setValueAtTime(p,t+Math.max(.08,d*.6));g.gain.exponentialRampToValueAtTime(.0001,t+d+.12);l.connect(g);g.connect(out);s.gain.value=.9;g.connect(s);s.connect(wet);
  for(const c of[-7,0,6]){const o=A.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f*.97,t);o.frequency.linearRampToValueAtTime(f,t+.06);o.detune.value=c;o.connect(l);o.start(t);keep(o,t+d+.2)}}
const drum=(t,p)=>{tone(130,t,.42,p,'sine',.5,44);noise(t,.07,p*.35,'lowpass',900,.7,.3)};
const bell=(f,t,p)=>{tone(f,t,.9,p,'sine',.9);tone(f*2.76,t,.4,p*.35,'sine',.7);tone(f*5.4,t,.2,p*.15,'sine',.5)};
const S={
 lift(t){noise(t,.16,.1,'bandpass',420,1.2,.2,1300,.03);tone(210,t,.13,.1,'triangle',.1,330)},
 pick(t){tone(660,t,.07,.1,'triangle',.2);tone(990,t+.05,.09,.08,'triangle',.2)},
 drop(t){tone(190,t+.17,.16,.42,'sine',.15,70);noise(t+.17,.045,.24,'bandpass',1500,1.4,.15)},
 deal(t){for(let i=0;i<21;i++){const q=t+.2+i*.041;tone(170+Math.random()*60,q,.08,.13,'sine',.1,80);noise(q,.03,.1,'bandpass',1400+Math.random()*900,1.6,.1)}},
 whoosh(t){noise(t,.3,.22,'bandpass',500,1.4,.3,2600,.09)},
 dice(t,ms){const n=Math.max(4,Math.round(ms/62)),T=ms/1000;for(let i=0;i<n;i++){const u=i/n,q=t+T*(u*.55+u*u*.42)+Math.random()*.018,p=.34*(1-u*.45);noise(q,.03,p,'bandpass',2100+Math.random()*2100,3.5,.12);tone(520+Math.random()*420,q,.035,p*.35,'triangle',.08)}},
 clash(t){for(const[f,p,d]of[[1180,.12,.9],[1873,.1,1.1],[2710,.085,.8],[3520,.06,.6],[4790,.045,.45]]){tone(f*(.98+Math.random()*.04),t,d,p,'square',.7,f*.995);}noise(t,.09,.42,'highpass',3200,.8,.5);noise(t+.02,.4,.07,'bandpass',6200,2,.6);tone(150,t,.14,.3,'sine',.2,60)},
 hit(t){tone(150,t,.18,.5,'sine',.25,48);noise(t,.1,.3,'lowpass',1300,.8,.3)},
 horn(t){brass(146.8,t,.34,.15);brass(220,t+.36,.95,.17);brass(146.8,t+.36,.95,.08)},
 enemy(t){brass(98,t,.7,.13);brass(103.8,t,.7,.05);drum(t,.3)},
 win(t){drum(t,.5);[[196,0],[246.9,.13],[293.7,.26]].forEach(([f,d])=>brass(f,t+d,.2,.11));[196,293.7,392].forEach(f=>brass(f,t+.4,.7,.09))},
 lose(t){drum(t,.5);brass(146.8,t,.32,.12);brass(138.6,t+.3,.32,.12);brass(110,t+.6,.8,.13)},
 held(t){drum(t,.4);brass(146.8,t,.2,.11);brass(196,t+.2,.6,.12);noise(t,.2,.12,'bandpass',2400,2,.5)},
 shard(t){[659.3,830.6,987.8,1318.5].forEach((f,i)=>bell(f,t+i*.09,.11))},
 kingdom(t){drum(t,.6);drum(t+.24,.45);[[196,0],[196,.24],[261.6,.48]].forEach(([f,d])=>brass(f,t+d,.22,.12));[196,261.6,329.6,392].forEach(f=>brass(f,t+.76,1.2,.075));[1046.5,1318.5,1568].forEach((f,i)=>bell(f,t+.8+i*.1,.07))},
 bonus(t){bell(880,t,.13);bell(1318.5,t+.07,.09)},
 victory(t){for(let i=0;i<10;i++)bell([523.3,587.3,659.3,784,880][i%5]*(i>4?2:1),t+i*.09,.07);for(const q of[1.65,1.95,2.75,3.05])tone(74,t+q,.3,.65,'sine',.4,42);[[261.6,1.1],[329.6,1.3],[392,1.5]].forEach(([f,d])=>brass(f,t+d,.2,.11));[261.6,329.6,392,523.3].forEach(f=>brass(f,t+1.75,2,.08))},
 defeat(t){drum(t,.6);drum(t+.9,.5);[[146.8,0],[130.8,.5],[116.5,1],[73.4,1.5]].forEach(([f,d],i)=>brass(f,t+d,i>2?1.8:.55,.13))}
};
const GAIN={lift:5,pick:4,drop:1.5,deal:2.4,whoosh:5,dice:3.6,clash:2.2,hit:3.2,bonus:1.7,shard:1.4,horn:.8,victory:.8};
/* every sound gets its own level, then runs through the shared room */
function voice(n,t,x){const m=out,g=A.createGain();g.gain.value=GAIN[n]||1;g.connect(m);out=g;try{S[n](t,x)}finally{out=m}}
const last={};
function play(n,x){if(!ready())return;const t=A.currentTime+.01;if(last[n]&&t-last[n]<.05)return;last[n]=t;voice(n,t,x)}
function cut(){if(!A||!live.length)return;const t=A.currentTime;live.splice(0).forEach(n=>{try{n.stop(t+.03)}catch(e){}})}
/* browsers start audio only after a touch */
for(const e of['pointerup','touchend','keydown'])addEventListener(e,()=>{if(on)ready()},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!A)return;if(document.hidden)A.suspend();else if(on)A.resume()});
window.LHKSfx={play,cut,get on(){return on},set(v){on=v;try{localStorage.setItem('lhk-sound',v)}catch(e){}if(!v)cut();else ready()},names:Object.keys(S),
 async render(n,x){const k=[A,out,wet],o=new OfflineAudioContext(2,44100*4,44100);graph(o);voice(n,.01,x||700);const b=await o.startRendering();[A,out,wet]=k;live=[];return b}};
})();
