/* Lionhearts Kingdoms – the rules (no DOM). Runs in the browser (window.LHKEngine), in Node and on the match server.
   One entry point: act(state, action, rng) checks a move, changes the state and returns the event that the screens play. */
(function(root,make){const E=make();if(typeof module==='object'&&module.exports)module.exports=E;else root.LHKEngine=E})(typeof self!=='undefined'?self:this,function(){
'use strict';
/* ---- balancing: change numbers here ---- */
const B={
  lion:1,            // whoever leads a pack adds this to the highest die: the Lion, or a free king on his own throne
  home:4,            // lands of every player at the start
  start:[5,3],       // warriors on the home throne, on the other home lands
  free:[1,3],        // guard of free lands
  shield:{2:5,3:5,4:5}, // the heart shields every home throne until the owner's turn after this round
  guard:6,           // guard of a free king, unless the table of fair starts says something else
  base:3,land:4,throne:1, // warriors per turn: base + 1 per so many lands + per throne
  marches:1,         // so many times a turn warriors may march through the own lands
  armor:3,           // so many losses the diamond of Adamantis takes
  rest:3,            // a king who was called is back on your third turn after it
  restFull:2,        // the same with his whole kingdom in your hands
  stir:3,            // first round in which a free king uses his power himself
  need:{2:7,3:6,4:5},// thrones that make the heart whole
  pull:8,step:3,least:4, // Sudden Death: from this round on, every three rounds, one throne less is enough, but never fewer than four
  fade:{from:8,by:2,still:11}, // the longer the heart is broken, the weaker the free kings: so many guards leave them every round, later they no longer strike
  oath:2,            // guards who join you when you win the throne of a free king
  late:{2:[0,3],3:[1,3,6],4:[2,1,2,4]} // extra warriors on the first turn for later seats
};
const RARITY={common:0,uncommon:1,rare:2,epic:3,legendary:3};
/* one small power per tattoo */
const TATTOOS={
  none:{start:1},               // +1 warrior on the first turn
  crofam:{every:3,plus:1},      // every 3rd turn more warriors
  crobinhood:{reroll:1},        // first roll of the turn: the lowest die is rolled again, the better one counts
  wolfswap:{again:1},           // the first other pack that wins may go on too, just like the pack of the Lion
  bark:{every:3,plus:1},        // every 3rd turn: +1 on the first conquest
  caw:{scout:1},                // first roll of the turn: the defender has one die less
  obsidian:{every:3,wall:1},    // every 3rd round: the first loss in defence does not count
  loaded:{cannon:1,min:3},      // first attack of the turn on 3 or more: the defender loses 1 before the roll
  croots:{every:2,plus:1},      // every 2nd turn: +1 on the weakest border land
  crobone:{every:3,back:1},     // every 3rd turn: the first fallen attacker returns
  kult:{every:3,again:1},       // every 3rd turn: if all own dice lose, they are rolled again once
  ultcat:{every:3,escape:1},    // every 3rd round: one escapes when a land falls
  ultdeg:{rage:1},              // first roll of the turn: one die more, the best ones count
  ulti:{every:2,ties:1},        // every 2nd turn, first roll: the attacker wins ties
  ulton:{shield:1},             // once a round: +1 on the highest die in defence
  mery:{every:2,fear:1}         // every 2nd round, once: the attacker has one die less
};
/* what a king does when he is called, and what the call needs */
const KINGS={
  nyxar:   {k:'dark',   t:'gate'},   // a gate from one own land to any land on the map: attack through it this turn
  zeravex: {k:'blocked',t:'foe'},    // 2 warriors, then 1 in up to two neighbours of the same owner
  auron:   {k:'polar',  t:'own'},    // land cannot be attacked until your next turn
  sylvarion:{k:'aurora',t:'own'},    // +1 on the land and every own neighbour
  adamantis:{k:'diamond',t:'none'},  // the next losses of this turn in attack do not count
  aurelius:{k:'golden', t:'own'},    // +4 on one land
  ignarok: {k:'molten', t:'foe'},    // burns half of a pack
  maremor: {k:'lagoon', t:'move'},   // carries warriors to any own land
  amorin:  {k:'wonder', t:'charm'},  // a neighbouring land with up to 3 warriors joins you
  glacior: {k:'iceland',t:'rival'}   // pack cannot attack or march on the next turn of its owner
};
/* fair starts, found by simulation: who sits where, and how strong the guards of the free kings are.
   One sign per throne in the order of KINGS: H = home of a player, a digit = guard of the free king */
const STARTS={
  2:'H5646867H8 6666HH6666 9H99747H44 H8H5456668 766H7676H6 H56566H766 5H79H48474 6666H666H7 677556H5H7 5H6665H766 999H44H498 66H676H765 4H448449H9 H768844H66 59444HH449 99H4444H49'.split(' '),
  3:'6H6H765H66 4H66HH9447 H559HH4458 49HH4H9949 H9H4679H44 4H984HH947 H999H49H44 H6999HH494 9H4H5H4594 H99HH64444 4HH4849H64 4H47H944H8 H49H84H846 9HH94459H4'.split(' '),
  4:'H6H87H69H6 5HH55H75H5 496HHH9H45 H87H7H4H99 H4H9546HH4 4HH9484HH8 49HH95H9H5 49HHH594H4 H9H499H6H9'.split(' ')};
const GOLD=4,CHARM=3;
let M=null,SEAT={},KOF={},SEATS=[]; // map, throne of a king, king of a kingdom
function setMap(m){M=m;SEAT={};KOF={};SEATS=[];for(const w in KINGS)KOF[KINGS[w].k]=w;m.T.forEach((t,i)=>{if(t.seat){SEATS.push(i);SEAT[KOF[t.k]]=i}})}
const kingAt=t=>M.T[t].seat?KOF[M.T[t].k]:'';
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const owned=(st,p)=>{const o=[];for(let i=0;i<st.owner.length;i++)if(st.owner[i]===p)o.push(i);return o};
const thrones=(st,p)=>SEATS.reduce((a,t)=>a+(st.owner[t]===p?1:0),0);
const full=(st,p,k)=>M.K[k].terr.every(t=>st.owner[t]===p);
const kingdoms=(st,p)=>Object.keys(M.K).filter(k=>full(st,p,k));
const isBorder=(st,t)=>M.T[t].nb.some(x=>st.owner[x]!==st.owner[t]);
const armies=(st,p)=>st.n.reduce((a,v,i)=>a+(st.owner[i]===p?v:0),0);
const on=(pl)=>pl.turns%(TATTOOS[pl.tat].every||1)===0;

const shieldFor=P=>B.shield[P]||0;
/* two modes: 'sudden' (fewer thrones are enough late in the match) and 'normal' (the number stays) */
const MODES=['sudden','normal'];
const needAt=(P,r,mode)=>mode==='normal'||r<B.pull?B.need[P]:Math.max(B.least,B.need[P]-1-Math.floor((r-B.pull)/B.step));
/* the rounds in which the number changes: [[8,5],[11,4]] */
const pulls=(P,mode)=>{const o=[];for(let r=2;r<60;r++){const n=needAt(P,r,mode);if(n<needAt(P,r-1,mode))o.push([r,n])}return o};
/* home of a throne: the throne and the nearest lands, own kingdom first, never another throne */
function homeOf(s,taken){const out=[s],k=M.T[s].k;let ring=[s];
  while(out.length<B.home&&ring.length){const nx=[];for(const a of ring)for(const b of M.T[a].nb)if(!out.includes(b)&&!nx.includes(b)&&!M.T[b].seat&&!(taken&&taken.has(b)))nx.push(b);
    nx.sort((a,b)=>(M.T[b].k===k)-(M.T[a].k===k));for(const b of nx)if(out.length<B.home)out.push(b);ring=nx}
  return out}
function dist(a,b){if(a===b)return 0;const s=new Set([a]);let r=[a],d=0;while(r.length){d++;const n=[];for(const x of r)for(const y of M.T[x].nb)if(!s.has(y)){if(y===b)return d;s.add(y);n.push(y)}r=n}return 99}
/* the thrones of the players and the guards of the free kings; want: thrones that are already chosen, first player first */
function homes(P,rng,want){
  const f=(want||[]).filter(x=>x!==undefined&&x!==null),W=Object.keys(KINGS),at=(s,t)=>s[W.indexOf(kingAt(t))],l=STARTS[P].filter(s=>f.every(t=>at(s,t)==='H')),s=l[Math.floor(rng()*l.length)];
  const rest=shuffle(SEATS.filter(t=>!f.includes(t)&&(s?at(s,t)==='H':M.T[t].k!=='iceland')),rng),guard={};
  if(s)for(const t of SEATS)if(at(s,t)!=='H')guard[t]=+at(s,t);
  return{home:f.concat(rest).slice(0,P),guard}}

function create(players,rng,opt){
  rng=rng||Math.random;opt=opt||{};const P=players.length,N=M.T.length;
  const st={v:4,mode:opt.mode==='normal'?'normal':'sudden',owner:Array(N).fill(-1),n:Array(N).fill(0),done:Array(N).fill(0),ice:Array(N).fill(0),dome:Array(N).fill(0),
    players:players.map(p=>({name:p.name,ai:p.ai||null,king:p.king||null,tat:TATTOOS[p.tat]?p.tat:'none',rar:p.rar in RARITY?p.rar:'common',alive:true,turns:0,lost:0,won:0,home:-1})),
    lion:Array(P).fill(-1),arm:Array(P).fill(0),marches:0,mv:null,gate:null,once:players.map(()=>({})),rest:{},called:0,put:[],cur:0,phase:'muster',pool:0,round:1,next:'',winner:-1,win:null,need:B.need[P]};
  const{home:h,guard}=homes(P,rng,opt.homes),taken=new Set(h);
  h.forEach((s,p)=>{st.players[p].home=s});
  h.forEach((s,p)=>{homeOf(s,taken).forEach((t,i)=>{taken.add(t);st.owner[t]=p;st.n[t]=B.start[i?1:0]});st.lion[p]=s;if(shieldFor(P)>0)st.dome[s]=1});
  for(let i=0;i<N;i++)if(st.owner[i]<0)st.n[i]=M.T[i].seat?guard[i]||B.guard:B.free[0]+Math.floor(rng()*(B.free[1]-B.free[0]+1));
  st.bonus=[];
  for(let p=0;p<P;p++){const o=owned(st,p);for(let i=0;i<RARITY[st.players[p].rar];i++){const t=o[i%o.length];st.n[t]++;st.bonus.push([p,t])}}
  for(const w in KINGS)st.rest[w]=0;
  st.need=needAt(P,1,st.mode);begin(st);return st;
}
function income(st,p){
  const pl=st.players[p],ab=TATTOOS[pl.tat],land=Math.floor(owned(st,p).length/B.land),thr=thrones(st,p)*B.throne,first=pl.turns===0?B.late[st.players.length][p]+(ab.start||0):0;
  const tat=pl.tat==='crofam'&&(pl.turns+1)%ab.every===0?ab.plus:0;
  const base=B.base-(pl.ai&&LEVEL[pl.ai]&&LEVEL[pl.ai].less||0); // easy rivals get a warrior less
  return{base,land,thrones:thr,tattoo:tat,first,total:base+land+thr+tat+first}}
function begin(st){
  const p=st.cur,pl=st.players[p],ev=[];
  if(st.winner<0&&pl.turns>0&&thrones(st,p)>=st.need){st.winner=p;st.win='heart';return ev}
  st.pool=income(st,p).total;pl.turns++;st.phase='muster';st.once[p]={};st.arm[p]=0;st.called=0;st.marches=B.marches;st.mv=null;st.gate=null;st.put=[];
  for(let i=0;i<st.owner.length;i++)if(st.owner[i]===p){st.done[i]=0;st.dome[i]=i===pl.home&&st.round<=shieldFor(st.players.length)?1:0;}
  for(const w in KINGS)if(st.owner[SEAT[w]]===p&&st.rest[w]>0)st.rest[w]--;
  if(pl.tat==='croots'&&on(pl)){const b=owned(st,p).filter(t=>isBorder(st,t)).sort((a,c)=>st.n[a]-st.n[c]);if(b.length){st.n[b[0]]+=TATTOOS.croots.plus;ev.push({t:'croots',at:b[0]})}}
  return ev}

/* ---- a battle: up to three dice against up to two, highest against highest, ties go to the defender ---- */
/* chances: every roll that is possible, then all battles up to 70 against 70 */
const BIG=70,ROLL={},TAB={};
function rolls(na,nd,ba,bd){const key=na+'/'+nd+'/'+ba+'/'+bd;if(ROLL[key])return ROLL[key];
  /* how often each pair (highest, second) comes up with n dice */
  const top=n=>{const o={},x=Array(n).fill(1);for(;;){let a=0,b=0;for(const v of x)if(v>a){b=a;a=v}else if(v>b)b=v;const k=a*10+b;o[k]=(o[k]||0)+1;let i=0;while(i<n&&x[i]===6)x[i++]=1;if(i===n)return Object.keys(o).map(k=>[k/10|0,k%10,o[k]]);x[i]++}},c=[0,0,0],m=Math.min(na,nd),A=top(na),D=top(nd);let all=0;
  for(const[a,b,p]of A)for(const[d,e,q]of D){const la=(a+ba<=d+bd?1:0)+(m>1&&b<=e?1:0);c[la]+=p*q;all+=p*q}
  return ROLL[key]=c.map((v,la)=>[v/all,la,m-la]).filter(x=>x[0]>0)}
/* table[a][d]: chance to take the land, warriors left if it works, defenders left if not (both already weighted) */
function table(ba,bd){const key=ba+'/'+bd;if(TAB[key])return TAB[key];const T=[];for(let a=0;a<=BIG;a++){T.push([]);for(let d=0;d<=BIG;d++){if(!d){T[a].push([1,a,0]);continue}if(!a){T[a].push([0,0,d]);continue}const o=[0,0,0];for(const[p,la,ld]of rolls(Math.min(3,a),Math.min(2,d),ba,bd)){const r=T[a-la][d-ld];for(let i=0;i<3;i++)o[i]+=p*r[i]}T[a].push(o)}}return TAB[key]=T}
/* a warriors that may fall against d defenders */
function odds(a,d,ba,bd){a=Math.max(0,a);const k=Math.max(1,a/BIG,d/BIG),o=table(ba?1:0,bd?1:0)[Math.min(BIG,Math.round(a/k))][Math.min(BIG,Math.max(d>0?1:0,Math.round(d/k)))];return{c:o[0],left:o[0]>1e-9?Math.max(1,o[1]/o[0]*k):0,rest:o[0]<1-1e-9?o[2]/(1-o[0])*k:0}}
const leads=(st,t)=>{const q=st.owner[t];return q<0?!!kingAt(t):st.lion[q]===t};
/* what a player sees before the attack; k: so many warriors stay behind */
function forecast(st,f,t,k){const p=st.owner[f],a=st.n[f]-(k||1),ba=st.lion[p]===f,bd=leads(st,t),o=odds(a+(st.arm[p]||0)*.9,st.n[t],ba,bd);
  return{c:o.c,left:Math.min(a,o.left),rest:o.rest,a:st.n[f],d:st.n[t],na:Math.min(3,st.n[f]-1),nd:Math.min(2,st.n[t]),ba:ba?B.lion:0,bd:bd?B.lion:0}}
const near=(st,f,t)=>M.T[f].nb.includes(t)||!!st.gate&&st.gate[0]===f&&st.gate[1]===t;
/* a pack that has won rests until the next turn, only the pack of the Lion may go on */
const canMove=(st,f)=>st.owner[f]===st.cur&&!st.ice[f]&&st.n[f]>1;
const canAct=(st,f)=>canMove(st,f)&&!st.done[f];
const canAttack=(st,f,t)=>canAct(st,f)&&st.owner[t]!==st.cur&&!st.dome[t]&&near(st,f,t);
/* own lands that hang together with f; way: the lands on the way there */
function reach(st,f){const p=st.owner[f],from={[f]:-1},q=[f];while(q.length){const x=q.shift();for(const y of M.T[x].nb)if(st.owner[y]===p&&!(y in from)){from[y]=x;q.push(y)}}return from}
function way(st,f,t){const r=reach(st,f);if(!(t in r)||f===t)return null;const o=[t];while(o[0]!==f)o.unshift(r[o[0]]);return o}
const canMarch=(st,f,t)=>canMove(st,f)&&st.marches>0&&f!==t&&st.owner[t]===st.cur&&(t in reach(st,f));
/* one roll. a, d: the dice, highest first; ba, bd: what is added to the highest; w: who wins each pair */
function roll(st,f,t,rng){
  const p=st.cur,q=st.owner[t],A=st.players[p],D=q<0?null:st.players[q],oa=st.once[p],od=D?st.once[q]:{},first=!oa.fought,die=()=>1+Math.floor(rng()*6),cast=k=>Array.from({length:k},die).sort((x,y)=>y-x),r={fx:[]};oa.fought=1;
  if(A.tat==='loaded'&&first&&st.n[t]>=TATTOOS.loaded.min){st.n[t]-=TATTOOS.loaded.cannon;if(D)D.lost+=TATTOOS.loaded.cannon;r.pre=TATTOOS.loaded.cannon;r.fx.push('loaded')}
  let na=Math.min(3,st.n[f]-1),nd=Math.min(2,st.n[t]);
  if(D&&D.tat==='mery'&&on(D)&&!od.used&&na>1){na--;od.used=1;r.fx.push('mery')}
  if(A.tat==='caw'&&first&&nd>1){nd--;r.fx.push('caw')}
  r.a=cast(na);r.d=cast(nd);r.ba=st.lion[p]===f?B.lion:0;r.bd=leads(st,t)?B.lion:0;
  if(A.tat==='ultdeg'&&first){const x=cast(na+1);r.drop=x.pop();r.a=x;r.fx.push('ultdeg')}
  if(A.tat==='crobinhood'&&first){const o=r.a.pop(),n=die();r.re=[o,n];r.a.push(Math.max(o,n));r.a.sort((x,y)=>y-x);r.fx.push('crobinhood')}
  if(D&&D.tat==='ulton'&&!od.used){r.bd+=TATTOOS.ulton.shield;od.used=1;r.fx.push('ulton')}
  const tie=A.tat==='ulti'&&on(A)&&first,m=Math.min(na,nd),see=()=>{r.w=[];for(let i=0;i<m;i++){const x=r.a[i]+(i?0:r.ba),y=r.d[i]+(i?0:r.bd);r.w.push(x>y||tie&&x===y)}};see();
  if(tie&&r.w.some((w,i)=>w&&r.a[i]+(i?0:r.ba)===r.d[i]+(i?0:r.bd)))r.fx.push('ulti');
  if(A.tat==='kult'&&on(A)&&!oa.again&&!r.w.includes(true)){r.old=r.a;r.a=cast(na);see();oa.again=1;r.fx.push('kult')}
  let la=r.w.filter(x=>!x).length,ld=m-la;
  if(ld&&D&&D.tat==='obsidian'&&on(D)&&!od.used){ld--;od.used=1;r.fx.push('obsidian')}
  if(la&&st.arm[p]){const x=Math.min(la,st.arm[p]);la-=x;st.arm[p]-=x;r.fx.push('armor')}
  if(la&&A.tat==='crobone'&&on(A)&&!oa.bone){la--;oa.bone=1;r.fx.push('crobone')}
  st.n[f]-=la;st.n[t]-=ld;A.lost+=la;if(D)D.lost+=ld;r.la=la;r.ld=ld;r.n=[st.n[f],st.n[t]];return r}
/* an attack: one roll, or roll after roll until the land falls or only min warriors are left */
function fight(st,f,t,m,rng){
  const p=st.cur,q=st.owner[t],A=st.players[p],D=q<0?null:st.players[q],od=D?st.once[q]:{},oa=st.once[p],lead=st.lion[p]===f,e={k:'go',p,q,f,t,n0:st.n[f],was:st.n[t],lead,far:!M.T[f].nb.includes(t),king:q<0?kingAt(t):'',rolls:[],win:false},stop=Math.max(1,int(m.min,1,999)?m.min:1);
  do e.rolls.push(roll(st,f,t,rng));while(m.all===true&&st.n[t]>0&&st.n[f]>stop);
  e.al=e.n0-st.n[f];e.dl=e.was-Math.max(0,st.n[t]);if(st.n[t]>0)return e;
  e.win=true;const last=e.rolls[e.rolls.length-1];
  if(D&&D.tat==='ultcat'&&on(D)&&!od.cat){const nb=M.T[t].nb.filter(z=>st.owner[z]===q).sort((x,y)=>st.n[x]-st.n[y]);if(nb.length){st.n[nb[0]]++;od.cat=1;last.fx.push('ultcat');e.esc=nb[0]}}
  /* those who rolled go in first */
  e.in=Math.max(1,Math.min(st.n[f]-1,last.a.length));st.owner[t]=p;st.n[f]-=e.in;st.n[t]=e.in;st.ice[t]=0;st.dome[t]=0;st.done[f]=1;const wolf=!lead&&A.tat==='wolfswap'&&!oa.wolf;if(wolf){oa.wolf=1;last.fx.push('wolfswap')}st.done[t]=lead||wolf?0:1;A.won++;
  if(A.tat==='bark'&&on(A)&&!oa.bark){oa.bark=1;st.n[t]+=TATTOOS.bark.plus;last.fx.push('bark');e.plus=TATTOOS.bark.plus}
  if(lead)st.lion[p]=t;
  const w=kingAt(t);if(w){st.rest[w]=1;e.crown=w;if(q<0){st.n[t]+=B.oath;e.oath=B.oath}if(st.next===w)st.next=''}
  if(D){if(st.lion[q]===t){st.lion[q]=flee(st,q,t);e.flee=st.lion[q]}
    if(!owned(st,q).length){D.alive=false;st.lion[q]=-1;e.out=q;if(st.players.filter(z=>z.alive).length===1){st.winner=p;st.win='all'}}}
  if(st.n[f]>1&&st.winner<0){st.mv=[f,t,st.n[f]-1];e.more=st.n[f]-1}
  return e}
function flee(st,q,t){const own=owned(st,q);if(!own.length)return-1;const s=own.filter(x=>M.T[x].seat),l=s.length?s:own;return l.map(x=>[dist(t,x),x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])[0][1]}

/* ---- calling a king ---- */
const ready=(st,p,w)=>st.owner[SEAT[w]]===p&&!(st.rest[w]>0)&&!st.ice[SEAT[w]];
function targets(st,p,w,f){ // lands that can be chosen
  const all=st.owner.map((_,i)=>i),mine=owned(st,p);
  switch(KINGS[w].t){
    case'own':return w==='auron'?mine.filter(t=>!st.dome[t]):mine;
    case'foe':return all.filter(t=>st.owner[t]!==p&&!st.dome[t]&&st.n[t]>1);
    case'rival':return all.filter(t=>st.owner[t]!==p&&st.owner[t]>=0&&!st.ice[t]);
    case'charm':return all.filter(t=>st.owner[t]!==p&&!M.T[t].seat&&!st.dome[t]&&st.n[t]<=CHARM&&!(st.owner[t]>=0&&st.lion[st.owner[t]]===t)&&M.T[t].nb.some(x=>st.owner[x]===p));
    case'gate':return f===undefined?mine.filter(t=>canAct(st,t)):all.filter(t=>st.owner[t]!==p&&!st.dome[t]&&!M.T[f].nb.includes(t));
    case'move':return f===undefined?mine.filter(t=>st.n[t]>1&&!st.ice[t]):mine.filter(t=>t!==f);
  }return[]}
function call(st,m,rng){
  const p=st.cur,w=m.who;if(typeof w!=='string'||!Object.keys(KINGS).includes(w)||st.called||!ready(st,p,w))return null;const K=KINGS[w],e={k:'king',p,who:w,hit:[]};
  if(K.t==='gate'||K.t==='move'){if(!targets(st,p,w).includes(m.f)||!targets(st,p,w,m.f).includes(m.t)||K.t==='move'&&!int(m.n,1,st.n[m.f]-1))return null}
  else if(K.t!=='none'&&!targets(st,p,w).includes(m.t))return null;
  const t=m.t,ch=(x,v)=>{st.n[x]+=v;e.hit.push([x,v])};
  if(w==='nyxar'){st.gate=[m.f,t];e.f=m.f;e.t=t}
  else if(w==='maremor'){st.n[m.f]-=m.n;st.n[t]+=m.n;st.done[t]=0;e.f=m.f;e.t=t;e.n=m.n;if(st.lion[p]===m.f){st.lion[p]=t;e.lead=true}}
  else if(w==='adamantis')st.arm[p]=B.armor;
  else{e.t=t;strike(st,w,t,p,ch,e)}
  st.called=1;st.rest[w]=full(st,p,K.k)?B.restFull:B.rest;return e}
function strike(st,w,t,p,ch,e){
  if(w==='zeravex'){const q=st.owner[t];ch(t,-Math.min(2,st.n[t]-1));M.T[t].nb.filter(x=>st.owner[x]===q&&st.n[x]>1&&!st.dome[x]).sort((a,b)=>st.n[b]-st.n[a]).slice(0,2).forEach(x=>ch(x,-1))}
  else if(w==='ignarok')ch(t,-Math.floor(st.n[t]/2));
  else if(w==='auron')st.dome[t]=1;
  else if(w==='sylvarion')[t,...M.T[t].nb.filter(x=>st.owner[x]===p)].forEach(x=>ch(x,1));
  else if(w==='aurelius')ch(t,GOLD);
  else if(w==='glacior')st.ice[t]=1;
  else if(w==='amorin'){e.q=st.owner[t];st.owner[t]=p;st.ice[t]=0;st.done[t]=1;if(e.q>=0&&!owned(st,e.q).length){st.players[e.q].alive=false;st.lion[e.q]=-1;e.out=e.q}}}
/* a free king keeps the balance: once a round one of them uses his own power, against the strongest or for himself */
function strongest(st){return st.players.map((p,i)=>[i,p.alive?thrones(st,i):-1,owned(st,i).length,armies(st,i)]).sort((a,b)=>b[1]-a[1]||b[2]-a[2]||b[3]-a[3])[0][0]}
function stir(st,rng){
  const free=()=>SEATS.filter(s=>st.owner[s]<0).map(kingAt),ev=[];SEATS.forEach(s=>{if(st.owner[s]<0)st.dome[s]=0});
  if(st.round>=B.fade.from){const hit=[];SEATS.forEach(s=>{const v=st.owner[s]<0?Math.min(B.fade.by,st.n[s]-1):0;if(v>0){st.n[s]-=v;hit.push([s,-v])}});if(hit.length)ev.push({t:'fade',hit})}
  const w=st.next;
  if(w&&st.owner[SEAT[w]]<0&&st.round>=B.stir&&st.round<B.fade.still){
    const p=strongest(st),s=SEAT[w],own=owned(st,p).filter(t=>!st.dome[t]),big=own.slice().sort((a,b)=>st.n[b]-st.n[a]),e={t:'stir',who:w,p,hit:[]},ch=(x,v)=>{st.n[x]+=v;e.hit.push([x,v])};
    if(w==='ignarok'){if(big.length&&st.n[big[0]]>1){e.at=big[0];ch(big[0],-Math.min(3,Math.floor(st.n[big[0]]/2)))}}
    else if(w==='zeravex'){big.filter(t=>st.n[t]>1).slice(0,3).forEach(t=>ch(t,-1));e.at=e.hit.length?e.hit[0][0]:s}
    else if(w==='glacior'){if(big.length){e.at=big[0];st.ice[big[0]]=1}}
    else if(w==='nyxar'){if(big.length&&st.n[big[0]]>2){e.at=big[0];ch(big[0],-2);ch(s,2)}}
    else if(w==='maremor'){const c=own.filter(t=>M.T[t].k==='lagoon'||M.T[t].nb.some(x=>M.T[x].k==='lagoon')).concat(big).filter((t,i,l)=>st.n[t]>1&&l.indexOf(t)===i).slice(0,2);c.forEach(t=>ch(t,-1));e.at=c.length?c[0]:s}
    else if(w==='amorin'){const c=own.filter(t=>!M.T[t].seat&&st.lion[p]!==t&&st.n[t]<=CHARM&&own.length>3).map(t=>[dist(s,t),t]).sort((a,b)=>a[0]-b[0]);if(c.length){const t=c[0][1];st.owner[t]=-1;st.ice[t]=0;e.at=t}}
    else if(w==='auron'){st.dome[s]=1;e.at=s}
    else if(w==='sylvarion'){[s,...M.T[s].nb.filter(x=>st.owner[x]<0)].forEach(x=>ch(x,1));e.at=s}
    else{ch(s,w==='aurelius'?3:2);e.at=s} // Aurelius, Adamantis
    if(e.at!==undefined)ev.push(e)}
  const f=free().filter(x=>x!==w),l=f.length?f:free();st.next=l.length&&st.round>=B.stir-1&&st.round<B.fade.still-1?l[Math.floor(rng()*l.length)]:'';return ev}

/* ---- every move of a player ---- */
function act(st,m,rng){
  rng=rng||Math.random;if(!m||st.winner>=0)return null;const p=st.cur,N=st.owner.length,T=x=>int(x,0,N-1);
  if(m.a==='put'){if(!T(m.t)||st.phase!=='muster'||st.owner[m.t]!==p||!st.pool)return null;const n=int(m.n,1,999)?Math.min(m.n,st.pool):1;st.n[m.t]+=n;st.pool-=n;st.put.push([m.t,n]);if(!st.pool)st.phase='act';return{k:'put',p,t:m.t,n}}
  if(m.a==='undo'){if(!st.put.length)return null;const[t,n]=st.put.pop();st.n[t]-=n;st.pool+=n;st.phase='muster';return{k:'undo',p,t,n}}
  if(m.a==='mv'){if(!st.mv||!int(m.n,0,st.mv[2]))return null;const[f,t]=st.mv;st.mv=null;st.n[f]-=m.n;st.n[t]+=m.n;return{k:'mv',p,f,t,n:m.n}}
  if(m.a==='king'){const e=call(st,m,rng);if(e){st.put=[];st.mv=null}return e}
  if(m.a==='go'){if(!T(m.f)||!T(m.t)||st.phase!=='act'||!canAttack(st,m.f,m.t))return null;st.put=[];st.mv=null;return fight(st,m.f,m.t,m,rng)}
  if(m.a==='march'){if(!T(m.f)||!T(m.t)||st.phase!=='act'||!int(m.n,1,st.n[m.f]-1)||!canMarch(st,m.f,m.t))return null;st.put=[];st.mv=null;const lead=st.lion[p]===m.f,w=way(st,m.f,m.t);st.n[m.f]-=m.n;st.n[m.t]+=m.n;st.marches--;if(lead)st.lion[p]=m.t;return{k:'march',p,f:m.f,t:m.t,n:m.n,lead,way:w}}
  if(m.a==='end'){if(st.phase!=='act')return null;return{k:'turn',p,evs:next(st,rng)}}
  return null}
function next(st,rng){
  if(st.winner>=0)return[];const p=st.cur,P=st.players.length;for(let i=0;i<st.owner.length;i++)if(st.owner[i]===p)st.ice[i]=0;st.arm[p]=0;st.put=[];st.mv=null;st.gate=null;
  let c=p,ev=[],need=0,guard=0;do{c=(c+1)%P;if(c===0){st.round++;const nd=needAt(P,st.round,st.mode);if(nd<st.need)need=nd;ev=ev.concat(stir(st,rng||Math.random))}}while(!st.players[c].alive&&guard++<8);
  /* whoever opens the round is measured before the heart pulls: everybody gets a turn to stop him */
  st.cur=c;const b=begin(st);if(need&&st.winner<0){st.need=need;ev.unshift({t:'pull',need})}return ev.concat(b)}
/* a player leaves: the lands stay on the map without a leader */
function leave(st,p){st.players[p].alive=false;st.lion[p]=-1;const a=st.players.map((x,i)=>x.alive?i:-1).filter(i=>i>=0);if(a.length===1&&st.winner<0){st.winner=a[0];st.win='left'}return a}
/* round limit of online matches: thrones, lands, armies, fewer losses */
function decide(st){const v=st.players.map((x,i)=>({i,a:x.alive?1:0,s:thrones(st,i),l:owned(st,i).length,n:armies(st,i),x:x.lost})).sort((a,b)=>b.a-a.a||b.s-a.s||b.l-a.l||b.n-a.n||a.x-b.x||b.i-a.i);st.winner=v[0].i;st.win='limit'}

/* ---- computer opponents ---- */
const LEVEL={easy:{noise:7,safe:.62,king:.25,greed:.5,lionCare:.4,less:1},normal:{noise:1.4,safe:.60,king:.85,greed:1,lionCare:1},hard:{smart:1,noise:.25,bold:14}};
/* how a pack plays right now: after many rounds strong packs take more risks, otherwise they would guard their thrones for ever */
const level=st=>{const L=LEVEL[st.players[st.cur].ai]||LEVEL.normal;return st.round>=L.bold?LEVEL.normal:L};
function worth(st,p,t){
  const T=M.T[t],q=st.owner[t],K=M.K[T.k],own=K.terr.filter(x=>st.owner[x]===p).length;let v=2.2+1.6*own/K.terr.length;
  if(q>=0)v+=1.2+(st.lion[q]===t?1.5:0)+(owned(st,q).length<=2?3:0);
  if(own===K.terr.length-1)v+=1.5;
  if(T.seat){v+=8;const s=thrones(st,p);if(s>=st.need-2)v+=3;if(s>=st.need-1)v+=8;if(q>=0&&thrones(st,q)>=st.need-1)v+=26;else if(q>=0&&thrones(st,q)>=st.need-2)v+=7}
  else if(T.nb.some(x=>M.T[x].seat&&st.owner[x]!==p))v+=.9;
  return v}
/* strongest pack next door that could strike this land, the Lion counts a little more */
function threat(st,p,t){let m=0;for(const x of M.T[t].nb){const q=st.owner[x];if(q>=0&&q!==p&&st.players[q].alive&&!st.ice[x])m=Math.max(m,st.n[x]-1+(st.lion[q]===x?1.5:0))}return m}
/* so many warriors are needed in the attack to take the land with this chance */
function needFor(st,f,t,safe){const ba=st.lion[st.owner[f]]===f,bd=leads(st,t),d=st.n[t];let a=1;while(a<BIG&&odds(a,d,ba,bd).c<safe)a++;return a}
/* so many stay on a throne that is in danger */
function hold(st,p,f){if(!M.T[f].seat)return 1;const h=threat(st,p,f);if(!h)return 1;return Math.max(1,Math.min(st.n[f],Math.ceil(h*(thrones(st,p)>=st.need-1?.9:.6))))}
function plans(st,p,L,rng,pool){const o=[];
  for(const f of owned(st,p)){if(st.ice[f]||st.done[f]||st.n[f]+pool<2)continue;const lead=st.lion[p]===f,h=hold(st,p,f),to=st.gate&&st.gate[0]===f?M.T[f].nb.concat(st.gate[1]):M.T[f].nb;
    for(const t of to)if(st.owner[t]!==p&&!st.dome[t]){const need=needFor(st,f,t,L.safe),have=st.n[f]-h,v=worth(st,p,t)*L.greed+(lead?.6:0)+rng()*L.noise;o.push({f,t,need,have,h,extra:Math.max(0,need-have),v,s:v-need*.42-Math.max(0,need-have)*.35})}}
  return o.sort((a,b)=>b.s-a.s)}
function aiMuster(st,rng){
  rng=rng||Math.random;const p=st.cur,L=level(st);let pool=st.pool;const uf=new Set(),ut=new Set(),safe=L.safe?L:LEVEL.normal;
  /* a throne in danger first */
  const d=owned(st,p).filter(t=>M.T[t].seat).map(t=>[threat(st,p,t)*(thrones(st,p)>=st.need?1:.7)-st.n[t]-(st.lion[p]===t?1:0),t]).sort((a,b)=>b[0]-a[0])[0];
  if(d&&d[0]>0&&L.noise<4)return{a:'put',t:d[1],n:Math.min(pool,Math.ceil(d[0]))};
  for(const x of plans(st,p,safe,rng,pool)){if(uf.has(x.f)||ut.has(x.t)||x.extra>pool||x.s<0)continue;uf.add(x.f);ut.add(x.t);if(x.extra>0)return{a:'put',t:x.f,n:x.extra}}
  /* rest: to the front, best where the Lion stands */
  const fr=owned(st,p).filter(t=>isBorder(st,t)).map(t=>[Math.max(...M.T[t].nb.map(x=>st.owner[x]!==p?worth(st,p,x):0))+(st.lion[p]===t?4:0)+threat(st,p,t)*.15+rng()*L.noise,t]).sort((a,b)=>b[0]-a[0])[0];
  return{a:'put',t:fr?fr[1]:owned(st,p)[0],n:pool}}
function aiKing(st,rng){
  const p=st.cur,L=level(st);if(st.called)return null;let b=null;
  const add=(s,m)=>{s+=rng()*L.noise*.6;if(!b||s>b.s)b={s,m:Object.assign({a:'king'},m)}};
  const danger=q=>q<0?0:thrones(st,q)>=st.need?14:thrones(st,q)>=st.need-1?6:thrones(st,q);
  for(const who in KINGS){if(!ready(st,p,who))continue;const ts=targets(st,p,who);if(KINGS[who].t!=='none'&&!ts.length)continue;
    const adj=t=>M.T[t].nb.some(x=>st.owner[x]===p&&st.n[x]>1);
    if(who==='ignarok')for(const t of ts)add(Math.floor(st.n[t]/2)*1.25*(adj(t)?1.3:.75)+(M.T[t].seat&&adj(t)?2:0)+danger(st.owner[t])*(M.T[t].seat?.6:.15)-2.4,{who,t});
    else if(who==='zeravex')for(const t of ts){const q=st.owner[t],c=M.T[t].nb.filter(x=>st.owner[x]===q&&st.n[x]>1).length;add(Math.min(2,st.n[t]-1)*1.2+Math.min(2,c)*.8+(M.T[t].seat&&adj(t)?1.5:0)+danger(q)*.2-2,{who,t})}
    else if(who==='glacior')for(const t of ts)add((st.n[t]-2)*.8*(M.T[t].nb.some(x=>st.owner[x]===p)?1:.5)+(st.lion[st.owner[t]]===t?2.2:0)+danger(st.owner[t])*.2-2,{who,t});
    else if(who==='auron')for(const t of ts){const h=threat(st,p,t)*.8-st.n[t];if(st.phase==='act')add((M.T[t].seat?3:0)+(h>0?2+h*.5:-1)+(thrones(st,p)>=st.need&&M.T[t].seat&&h>-3?9:0)-3.2,{who,t})}
    else if(who==='sylvarion')for(const t of ts)add(1+M.T[t].nb.filter(x=>st.owner[x]===p).length-1.2,{who,t});
    else if(who==='aurelius'){const g=ts.filter(t=>isBorder(st,t)).map(t=>[(st.lion[p]===t?2:0)+Math.max(0,...M.T[t].nb.map(x=>st.owner[x]!==p?worth(st,p,x)*.3:0))+(M.T[t].seat?threat(st,p,t)*.3:0),t]).sort((a,b)=>b[0]-a[0])[0];if(g)add(3+g[0]*.4,{who,t:g[1]})}
    else if(who==='amorin')for(const t of ts)add(worth(st,p,t)*.8+st.n[t]*.7-1,{who,t});
    else if(who==='adamantis'){if(st.phase!=='act')continue;let g=0;for(const x of plans(st,p,LEVEL.normal,()=>0,0))if(!x.extra)g=Math.max(g,Math.min(3,st.n[x.t]*.8)+.1*x.v);add(g*1.2-2.2,{who})}
    else if(who==='nyxar'){if(st.phase!=='act')continue;for(const f of ts){const k=st.n[f]-hold(st,p,f);if(k<3)continue;for(const t of targets(st,p,who,f)){const c=odds(k,st.n[t],st.lion[p]===f,leads(st,t));if(c.c<.65)continue;add(worth(st,p,t)*c.c-(k-c.left)*.5-4,{who,f,t})}}}
    else if(who==='maremor'){if(st.phase!=='act')continue;for(const f of ts){if(isBorder(st,f))continue;const k=st.n[f]-hold(st,p,f);if(k<3)continue;for(const t of owned(st,p))if(t!==f&&isBorder(st,t))add(k*.55+Math.max(0,...M.T[t].nb.map(x=>st.owner[x]!==p?worth(st,p,x)*.25:0))-2.5,{who,f,t,n:k})}}
  }
  return b&&b.s>0&&rng()<L.king?b.m:null}
/* after a conquest: how many go on */
function aiMove(st){const p=st.cur,[f,t,x]=st.mv;const back=isBorder(st,f)||M.T[f].seat?threat(st,p,f):0,h=M.T[f].seat?Math.min(st.n[f],Math.max(1,Math.ceil(back*.7))):back>threat(st,p,t)*1.2?Math.min(st.n[f],Math.ceil(st.n[f]*.4)):1;return{a:'mv',n:Math.max(0,Math.min(x,st.n[f]-h))}}
/* one march a turn: from the back to the front */
function aiMarch(st){const p=st.cur;if(st.marches<1)return null;let b=null;
  for(const f of owned(st,p)){if(!canMove(st,f)||isBorder(st,f))continue;const n=st.n[f]-(M.T[f].seat?Math.min(2,st.n[f]-1):1);if(n<1)continue;const r=reach(st,f);
    for(const y in r){const t=+y;if(t===f||!isBorder(st,t))continue;const s=n*1.2+Math.max(...M.T[t].nb.map(x=>st.owner[x]!==p?worth(st,p,x)*.3:0))+Math.max(0,threat(st,p,t)-st.n[t])*.5+(st.lion[p]===f?1.5:0);if(!b||s>b.s)b={s,m:{a:'march',f,t,n}}}}
  return b&&b.m}
function aiAct(st,rng){
  const p=st.cur,L=level(st);let b=null;
  for(const x of plans(st,p,L,rng,0)){const spare=st.n[x.f]-x.h;if(spare<1)continue;const lead=st.lion[p]===x.f,c=odds(spare,st.n[x.t],lead,leads(st,x.t));if(c.c<L.safe)continue;
    const th=threat(st,p,x.t),s=x.v*c.c-(spare-c.left)*.42-(1-c.c)*spare*.6-(th>c.left+1?(lead?1.6*L.lionCare:.5):0);if(s>0&&(!b||s>b.s))b={s,m:{a:'go',f:x.f,t:x.t,all:true,min:x.h}}}
  return b?b.m:aiMarch(st)}
/* ---- the thinking opponent: tries every move on a copy and keeps the one that leaves the best position ---- */
const man=x=>({name:x.name,ai:x.ai,king:x.king,tat:x.tat,rar:x.rar,alive:x.alive,turns:x.turns,lost:x.lost,won:x.won,home:x.home});
/* one shape for every copy: that keeps the thinking quick on phones */
const copy=st=>({v:st.v,mode:st.mode,owner:st.owner.slice(),n:st.n.slice(),done:st.done.slice(),ice:st.ice.slice(),dome:st.dome.slice(),players:st.players.map(man),lion:st.lion.slice(),arm:st.arm.slice(),marches:st.marches,mv:st.mv&&st.mv.slice(),gate:st.gate&&st.gate.slice(),once:st.once.map(x=>({...x})),rest:{...st.rest},called:st.called,put:[],cur:st.cur,phase:st.phase,pool:st.pool,round:st.round,next:st.next,winner:st.winner,win:st.win,need:st.need,bonus:st.bonus});
function rate(st,p){
  if(st.winner>=0)return st.winner===p?999:-999;
  const P=st.players.length,N=st.owner.length,s=Array(P).fill(0),T=Array(P).fill(0),risk=Array(P).fill(0),L=Array(P).fill(0);
  /* how far a land is from the next foreign one */
  const d=Array(N).fill(9);let r=[];for(let i=0;i<N;i++)if(st.owner[i]>=0&&M.T[i].nb.some(x=>st.owner[x]!==st.owner[i])){d[i]=0;r.push(i)}
  for(let k=1;r.length&&k<5;k++){const nx=[];for(const a of r)for(const y of M.T[a].nb)if(st.owner[y]===st.owner[a]&&d[y]>k){d[y]=k;nx.push(y)}r=nx}
  for(let i=0;i<N;i++){const q=st.owner[i];if(q<0||!st.players[q].alive)continue;const t=M.T[i],lion=st.lion[q]===i;L[q]++;
    s[q]+=1.3+(st.n[i]-1)*[1,.80,.68,.58,.5,.44,.38,.3,.3,.3][d[i]]+.5;
    if(t.seat){T[q]++;s[q]+=7}
    if(!st.dome[i]){let a=0,la=false;for(const x of t.nb){const o=st.owner[x];if(o>=0&&o!==q&&st.players[o].alive&&!(st.ice[x]&&o!==st.cur)&&st.n[x]-1>a){a=st.n[x]-1;la=st.lion[o]===x}}
      if(a>0){const c=odds(a,st.n[i],la,lion).c;if(c>.25){const w=c*(q===p?.62:.3);s[q]-=w*((t.seat?7.5:1.2)+(st.n[i]-1)*.55+(lion?1.5:0));if(t.seat)risk[q]+=c}}}
    if(lion)for(const x of t.nb)if(M.T[x].seat&&st.owner[x]!==q){s[q]+=1.1;break}
    if(st.ice[i]&&q!==p)s[q]-=Math.min(6,(st.n[i]-1)*.35)}
  for(const k in M.K){const q=st.owner[M.K[k].terr[0]];if(q>=0&&full(st,q,k))s[q]+=1.8}
  for(let q=0;q<P;q++){s[q]+=Math.floor(L[q]/B.land)*1.2+T[q]*.8;if(T[q]>=st.need)s[q]+=q===p?(T[q]-risk[q]>=st.need-.35?55:22):60;else if(T[q]===st.need-1)s[q]+=q===p?3:9}
  for(const w in KINGS){const q=st.owner[SEAT[w]];if(q>=0)s[q]-=(st.rest[w]||0)*.35}
  if(st.arm[p])s[p]+=.2;
  const o=[];for(let q=0;q<P;q++)if(q!==p&&st.players[q].alive)o.push(s[q]);const mx=Math.max(...o),av=o.reduce((x,y)=>x+y,0)/o.length;
  return s[p]-(P===2?mx*.85:mx*.5+av*.3)}
/* the position after an attack that works, or that does not */
function after(st,p,f,t,h,win,o){const x=copy(st),q=x.owner[t],lead=x.lion[p]===f,k=x.n[f]-h;x.mv=null;
  if(!win){x.n[f]=h;x.n[t]=Math.max(1,Math.round(o.rest));return x}
  const left=Math.max(1,Math.round(o.left));x.n[f]=h;x.n[t]=left+(q<0&&M.T[t].seat?B.oath:0);x.owner[t]=p;x.ice[t]=0;x.done[f]=1;x.done[t]=lead?0:1;if(lead)x.lion[p]=t;const w=kingAt(t);if(w)x.rest[w]=1;
  if(q>=0){if(x.lion[q]===t)x.lion[q]=flee(x,q,t);if(!owned(x,q).length){x.players[q].alive=false;x.lion[q]=-1;if(x.players.filter(z=>z.alive).length===1){x.winner=p;x.win='all'}}}
  return x}
function gain(st,p,m,base){
  if(m.a==='go'||m.who==='nyxar'){const h=m.min||1,k=st.n[m.f]-h;if(k<1)return-99;const o=odds(k+(st.arm[p]||0)*.9,st.n[m.t],st.lion[p]===m.f,leads(st,m.t));if(o.c<.38)return-99;o.left=Math.min(k,o.left);const v=rate(after(st,p,m.f,m.t,h,true,o),p);return(o.c>.985?v:o.c*v+(1-o.c)*rate(after(st,p,m.f,m.t,h,false,o),p))-base}
  const x=copy(st);return act(x,m,()=>.5)?rate(x,p)-base:-99}
function moves(st,p){const o=[];
  for(const f of owned(st,p)){if(!canMove(st,f))continue;const h=hold(st,p,f),to=st.gate&&st.gate[0]===f?M.T[f].nb.concat(st.gate[1]):M.T[f].nb;
    for(const t of to)if(canAttack(st,f,t)){if(h<st.n[f])o.push({a:'go',f,t,all:true,min:h});if(h>1)o.push({a:'go',f,t,all:true,min:1})}
    if(st.marches>0){const r=reach(st,f),n=st.n[f]-1,back=!isBorder(st,f);for(const y in r){const t=+y;if(t===f||!isBorder(st,t))continue;o.push({a:'march',f,t,n});if(!back&&h>1&&st.n[f]>h)o.push({a:'march',f,t,n:st.n[f]-h})}}}
  if(!st.called)for(const who in KINGS){if(!ready(st,p,who))continue;const K=KINGS[who].t;
    if(K==='none')continue;
    if(K==='gate'||K==='move'){const fs=targets(st,p,who).sort((a,b)=>st.n[b]-st.n[a]).slice(0,5);for(const f of fs)for(const t of targets(st,p,who,f)){if(K==='move'&&!isBorder(st,t))continue;const n=st.n[f]-1;o.push(K==='gate'?{a:'king',who,f,t,min:hold(st,p,f)}:{a:'king',who,f,t,n})}}
    else for(const t of targets(st,p,who))o.push({a:'king',who,t})}
  return o}
/* a king is worth keeping for a better moment */
const price={nyxar:1.4,zeravex:.9,auron:1.6,sylvarion:.9,aurelius:.4,ignarok:1.5,maremor:1.2,amorin:.7,glacior:1.4,adamantis:1};
function smart(st,rng,L){
  const p=st.cur,base=rate(st,p),j=()=>rng()*L.noise;
  if(st.phase==='muster'){
    const danger=owned(st,p).filter(t=>M.T[t].seat).map(t=>[threat(st,p,t)*.85-st.n[t]-(st.lion[p]===t?1:0),t]).filter(x=>x[0]>=0&&x[0]+1<=st.pool&&!st.dome[x[1]]);
    let b=null;for(const f of owned(st,p)){if(st.ice[f]||!isBorder(st,f))continue;const x=copy(st);x.n[f]+=x.pool;x.pool=0;x.phase='act';const r0=rate(x,p);
      for(const t of M.T[f].nb)if(x.owner[t]!==p&&!x.dome[t]){const m={a:'go',f,t,all:true,min:1},g=gain(x,p,m,r0)+(st.lion[p]===f?1.5:0)+j();if(!b||g>b.g)b={g,f,t}}}
    if(danger.length&&(!b||b.g<9)){const w=danger.sort((x,y)=>x[0]-y[0])[0];return{a:'put',t:w[1],n:Math.max(1,Math.min(st.pool,Math.ceil(w[0]+.6)))}}
    if(!b||b.g<0){const w=owned(st,p).filter(t=>isBorder(st,t)).sort((x,y)=>threat(st,p,y)-st.n[y]-threat(st,p,x)+st.n[x])[0];return{a:'put',t:w===undefined?owned(st,p)[0]:w,n:st.pool}}
    const e=needFor(st,b.f,b.t,.86)+hold(st,p,b.f)-st.n[b.f];return{a:'put',t:b.f,n:e<=0?Math.max(1,st.lion[p]===b.f?st.pool:Math.min(st.pool,2)):Math.min(st.pool,e)}}
  let b=null;for(const m of moves(st,p)){const g=gain(st,p,m,base)-(m.a==='king'?price[m.who]:m.a==='march'?.25:0)+j();if(!b||g>b.g)b={g,m}}
  if(b&&b.g>.15+L.noise*.5){if(!st.called&&!st.arm[p]&&b.m.a==='go'&&ready(st,p,'adamantis')&&st.n[b.m.t]>=3)return{a:'king',who:'adamantis'};
    /* marching ends no chance: first strike, then march */
    if(b.m.a==='march'){let c=null;for(const m of moves(st,p))if(m.a==='go'){const g=gain(st,p,m,base)+j();if(g>.3&&(!c||g>c.g))c={g,m}}if(c)return c.m}
    if(b.m.who==='nyxar')return{a:'king',who:'nyxar',f:b.m.f,t:b.m.t};return b.m}
  return{a:'end'}}
/* the next move of the computer */
function ai(st,rng){rng=rng||Math.random;const L=level(st);if(st.mv)return aiMove(st);if(L.smart)return smart(st,rng,L);
  const k=rng()<.75||st.phase==='act'?aiKing(st,rng):null;if(st.phase==='muster')return aiMuster(st,rng);
  if(k)return k;return aiAct(st,rng)||{a:'end'}}
return{B,RARITY,TATTOOS,KINGS,LEVEL,GOLD,CHARM,setMap,map:()=>M,seat:w=>SEAT[w],kingAt,thrones,needAt,pulls,MODES,owned,kingdoms,full,isBorder,armies,income,create,homes,homeOf,dist,odds,rolls,forecast,leads,reach,way,canMove,canAct,canAttack,canMarch,ready,targets,act,next,leave,decide,strongest,threat,rate,aiMuster,ai};
});
