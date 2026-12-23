/* Lionhearts Kingdoms – rules engine (no DOM). Runs in the browser (window.LHKEngine) and in Node (tests, future server). */
(function(root,make){const E=make();if(typeof module==='object'&&module.exports)module.exports=E;else root.LHKEngine=E})(typeof self!=='undefined'?self:this,function(){
'use strict';
/* ---- balancing: change numbers here ---- */
const RARITY={common:0,uncommon:1,rare:2,epic:3,legendary:3};          // extra armies, spread at random over the own land before the first turn
const TATTOOS={
 none:{start:1},                       // Free Lion: +1 army on the first turn
 crofam:{every:3,plus:1},              // +1 army every 3rd turn
 crobinhood:{reroll:1},                // first battle: reroll lowest attack die
 wolfswap:{fortify:2},                 // two troop moves instead of one
 bark:{conquest:1,every:2},            // every 2nd turn: +1 army on the first conquest
 caw:{scout:1},                        // first battle: defender rolls one die less
 obsidian:{wall:1,every:2},            // every 2nd round: first loss on defence is ignored
 loaded:{cannon:1,min:3},              // first attack on 3+ armies: defender loses 1 before the roll
 croots:{every:2,plus:1},              // every 2nd turn: +1 army on the weakest border territory
 crobone:{revive:1,every:2},           // every 2nd turn: the first lost attacker returns
 kult:{ritual:1,every:2},              // every 2nd turn: reroll all own dice if both comparisons are lost
 ultcat:{escape:1,every:2},            // every 2nd round: 1 army escapes when a territory falls
 ultdeg:{rage:1},                      // first battle: 4 dice, best 3 count
 ulti:{ties:1,every:2},                // every 2nd turn, first battle: attacker wins ties
 ulton:{shield:1},                     // once per round: +1 on the highest defence die
 mery:{fear:1}                         // once per round: attacker rolls one die less
};
const START={2:34,3:19,4:13};          // extra armies per player on top of 1 per territory
const SHARDS={2:8,3:7,4:6};            // royal seats (heart shards) needed at the start of your turn
const CATCHUP={2:[0,6],3:[0,1,1],4:[0,1,1,1]}; // extra first-turn armies for later seats

let M=null; // {T:[{k,seat,nb:[]}],K:{key:{bonus,terr:[]}}}
function setMap(m){M=m}
const d6=r=>1+Math.floor(r()*6);
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

function create(players,rng){
  rng=rng||Math.random;const P=players.length,N=M.T.length;
  const st={owner:Array(N).fill(-1),n:Array(N).fill(1),players:players.map((p,i)=>({name:p.name,ai:p.ai||null,king:p.king||null,tat:TATTOOS[p.tat]?p.tat:'none',rar:p.rar in RARITY?p.rar:'common',alive:true,turns:0,lost:0,won:0})),cur:0,phase:'reinforce',pool:0,round:1,once:players.map(()=>({})),fort:0,conq:0,winner:-1,win:null,need:SHARDS[P]};
  const seats=shuffle(M.T.map((t,i)=>i).filter(i=>M.T[i].seat),rng),rest=shuffle(M.T.map((t,i)=>i).filter(i=>!M.T[i].seat),rng);
  const cnt=Array(P).fill(0);let c=0;
  seats.forEach(i=>{st.owner[i]=c;cnt[c]++;c=(c+1)%P});
  rest.forEach(i=>{const m=cnt.indexOf(Math.min(...cnt));st.owner[i]=m;cnt[m]++});
  st.bonus=[]; // where the rarity armies landed: [player, territory]
  for(let p=0;p<P;p++){const own=owned(st,p);for(let i=0;i<START[P]+RARITY[st.players[p].rar];i++){const b=own.filter(t=>st.n[t]<4);const l=b.length?b:own;const t=l[Math.floor(rng()*l.length)];st.n[t]++;if(i>=START[P])st.bonus.push([p,t])}}
  beginTurn(st);return st;
}
const owned=(st,p)=>{const o=[];for(let i=0;i<st.owner.length;i++)if(st.owner[i]===p)o.push(i);return o};
const kingdoms=(st,p)=>Object.keys(M.K).filter(k=>M.K[k].terr.every(t=>st.owner[t]===p));
const shards=(st,p)=>M.T.reduce((a,t,i)=>a+(t.seat&&st.owner[i]===p?1:0),0);
const isBorder=(st,t)=>M.T[t].nb.some(x=>st.owner[x]!==st.owner[t]);
function income(st,p){
  const base=Math.max(3,Math.floor(owned(st,p).length/3)),kb=kingdoms(st,p).reduce((a,k)=>a+M.K[k].bonus,0);
  const pl=st.players[p],ab=TATTOOS[pl.tat],tn=pl.turns+1;let x=0;
  if(pl.tat==='crofam'&&tn%ab.every===0)x+=ab.plus;
  let first=0;if(pl.turns===0)first=(ab.start||0)+CATCHUP[st.players.length][p];
  return{base,kingdoms:kb,tattoo:x,first,total:base+kb+x+first};
}
function beginTurn(st){
  const p=st.cur,pl=st.players[p],ev=[];
  if(st.winner<0&&pl.turns>0&&shards(st,p)>=st.need){st.winner=p;st.win='shards';return ev}
  const inc=income(st,p);pl.turns++;st.pool=inc.total;st.phase='reinforce';st.once[p]={};st.conq=0;
  st.fort=pl.tat==='wolfswap'?TATTOOS.wolfswap.fortify:1;
  if(pl.tat==='croots'&&pl.turns%TATTOOS.croots.every===0){
    const b=owned(st,p).filter(t=>isBorder(st,t)).sort((a,c)=>st.n[a]-st.n[c]);if(b.length){st.n[b[0]]+=TATTOOS.croots.plus;ev.push({t:'croots',at:b[0]})}}
  return ev;
}
function place(st,t,k){k=Math.min(k||1,st.pool);if(st.phase!=='reinforce'||st.owner[t]!==st.cur||k<1)return false;st.n[t]+=k;st.pool-=k;if(!st.pool)st.phase='attack';return true}
const canAttack=(st,f,t)=>st.phase==='attack'&&st.owner[f]===st.cur&&st.owner[t]!==st.cur&&st.n[f]>1&&M.T[f].nb.includes(t);
/* one battle round. returns {a:[dice],d:[dice],la,ld,taken,fx:[ability keys]} */
function battle(st,f,t,rng){
  rng=rng||Math.random;if(!canAttack(st,f,t))return null;
  const p=st.cur,q=st.owner[t],A=st.players[p],D=st.players[q],oa=st.once[p],od=st.once[q],fx=[];
  const roll=k=>Array.from({length:k},()=>d6(rng)).sort((x,y)=>y-x);
  const on=z=>z.turns%(TATTOOS[z.tat].every||1)===0,first=!oa.fought;oa.fought=1;let la=0,ld=0;
  if(A.tat==='loaded'&&first&&st.n[t]>=TATTOOS.loaded.min){ld+=TATTOOS.loaded.cannon;fx.push('loaded')}
  let na=Math.min(3,st.n[f]-1),nd=Math.min(2,st.n[t]-ld);
  if(D.tat==='mery'&&!od.used&&na>1){na--;od.used=1;fx.push('mery')}
  if(A.tat==='caw'&&first&&nd>1){nd--;fx.push('caw')}
  let a=roll(na),d=roll(nd);
  if(A.tat==='ultdeg'&&first){a=roll(na+1).slice(0,na);fx.push('ultdeg')}
  if(A.tat==='crobinhood'&&first){const lo=a.pop();a.push(Math.max(lo,d6(rng)));a.sort((x,y)=>y-x);fx.push('crobinhood')}
  if(D.tat==='ulton'&&!od.used&&d[0]<6){d[0]++;od.used=1;fx.push('ulton')}
  const m=Math.min(a.length,d.length);
  const cmp=(A0,D0,tie)=>{let x=0,y=0;for(let i=0;i<m;i++){if(A0[i]>D0[i]||(tie&&A0[i]===D0[i]))y++;else x++}return[x,y]};
  const tie=A.tat==='ulti'&&on(A)&&first;let[x,y]=cmp(a,d,tie);if(tie&&a.some((v,i)=>i<m&&v===d[i]))fx.push('ulti');
  if(A.tat==='kult'&&on(A)&&!oa.used&&x===m&&m===2){a=roll(na);[x,y]=cmp(a,d,false);oa.used=1;fx.push('kult')}
  la+=x;ld+=y;
  if(D.tat==='obsidian'&&on(D)&&!od.used&&y>0){ld--;od.used=1;fx.push('obsidian')}
  if(A.tat==='crobone'&&on(A)&&!oa.used&&la>0){la--;oa.used=1;fx.push('crobone')}
  ld=Math.min(ld,st.n[t]);st.n[f]-=la;st.n[t]-=ld;A.lost+=la;D.lost+=ld;
  const res={a,d,la,ld,taken:false,fx,from:f,to:t,def:q,dice:na,out:-1};
  if(st.n[t]<=0){
    if(D.tat==='ultcat'&&on(D)&&!od.used){const nb=M.T[t].nb.filter(z=>st.owner[z]===q);if(nb.length){nb.sort((z,w)=>st.n[z]-st.n[w]);st.n[nb[0]]++;od.used=1;fx.push('ultcat');res.escape=nb[0]}}
    const mv=Math.max(1,Math.min(st.n[f]-1,na));st.owner[t]=p;st.n[t]=mv;st.n[f]-=mv;res.taken=true;res.moved=mv;A.won++;st.conq++;
    if(A.tat==='bark'&&st.conq===1&&A.turns%TATTOOS.bark.every===0){st.n[t]+=TATTOOS.bark.conquest;fx.push('bark')}
    if(!owned(st,q).length){D.alive=false;res.out=q;if(st.players.filter(z=>z.alive).length===1){st.winner=p;st.win='all'}}
  }
  return res;
}
function moveAfter(st,f,t,k){k=Math.max(0,Math.min(k,st.n[f]-1));if(st.owner[f]!==st.cur||st.owner[t]!==st.cur)return;st.n[f]-=k;st.n[t]+=k}
function reach(st,f){const p=st.owner[f],s=new Set([f]),q=[f];while(q.length)for(const x of M.T[q.pop()].nb)if(st.owner[x]===p&&!s.has(x)){s.add(x);q.push(x)}s.delete(f);return s}
function toFortify(st){if(st.phase==='attack')st.phase='fortify'}
function fortify(st,f,t,k){if(st.phase!=='fortify'||st.fort<1||st.owner[f]!==st.cur||k<1||k>st.n[f]-1||!reach(st,f).has(t))return false;st.n[f]-=k;st.n[t]+=k;st.fort--;return true}
function endTurn(st){if(st.winner>=0)return[];let c=st.cur;do{c=(c+1)%st.players.length;if(c===0)st.round++}while(!st.players[c].alive);st.cur=c;return beginTurn(st)}

/* ---- computer opponents ---- */
const LEVEL={easy:{edge:3,noise:9,stop:3,kingdom:.4,max:3},normal:{edge:2,noise:3,stop:1,kingdom:1,max:99},hard:{edge:1,noise:.6,stop:1,kingdom:1.2,max:99}};
function value(st,p,t,L,rng){
  const T=M.T[t],K=M.K[T.k],own=K.terr.filter(x=>st.owner[x]===p).length,sz=K.terr.length,q=st.owner[t];
  let v=2+L.kingdom*(own/sz)*(K.bonus+2);
  if(own===sz-1)v+=K.bonus*3*L.kingdom;
  if(K.terr.every(x=>st.owner[x]===q))v+=K.bonus*2.5*L.kingdom;
  if(T.seat)v+=2.5+(shards(st,p)>=st.need-2?5:0)+(shards(st,q)>=st.need-1?9:0);
  if(owned(st,q).length<=3)v+=3;
  return v+rng()*L.noise;
}
function aiReinforce(st,rng){
  rng=rng||Math.random;const p=st.cur,L=LEVEL[st.players[p].ai]||LEVEL.normal,out=[];
  let best=null;
  for(const f of owned(st,p))for(const t of M.T[f].nb)if(st.owner[t]!==p){
    const s=value(st,p,t,L,rng)+Math.max(-6,Math.min(4,st.n[f]+st.pool-st.n[t]*1.3))*.7;if(!best||s>best.s)best={s,f,t}}
  let pool=st.pool;
  if(st.players[p].ai!=='easy'&&pool>4){ // guard the weakest own seat
    const w=owned(st,p).filter(t=>M.T[t].seat&&isBorder(st,t)).sort((a,b)=>st.n[a]-st.n[b])[0];
    if(w!==undefined&&st.n[w]<3&&w!==best.f){const k=Math.min(2,pool-3);place(st,w,k);out.push([w,k]);pool-=k}}
  const f=best?best.f:owned(st,p)[0];place(st,f,pool);out.push([f,pool]);return out;
}
function aiAttack(st,rng,done){
  rng=rng||Math.random;const p=st.cur,L=LEVEL[st.players[p].ai]||LEVEL.normal;let b=null;
  if(done>=L.max)return null;
  for(const f of owned(st,p)){if(st.n[f]<3)continue;for(const t of M.T[f].nb)if(st.owner[t]!==p){
    const e=st.n[f]-1-st.n[t];if(e<L.edge)continue;const s=value(st,p,t,L,rng)+Math.min(e,6)*.6;if(!b||s>b.s)b={s,f,t}}}
  return b?{from:b.f,to:b.t,stop:L.stop}:null;
}
const aiKeepOn=(st,o)=>st.n[o.from]>1&&st.n[o.from]-1-st.n[o.to]>=o.stop-1&&st.n[o.from]>2;
function aiMoveIn(st,f,t){const e=x=>M.T[x].nb.reduce((a,y)=>a+(st.owner[y]!==st.cur?st.n[y]:0),0),ef=e(f),et=e(t),sp=st.n[f]-1;if(!ef)return sp;if(!et)return 0;const keep=M.T[f].seat?2:1;return Math.max(0,Math.min(sp,Math.round((st.n[f]-keep)*(et/(et+ef*.5)))))}
function aiFortify(st){
  const p=st.cur;let b=null;
  for(const f of owned(st,p)){if(st.n[f]<2||isBorder(st,f))continue;for(const t of reach(st,f))if(isBorder(st,t)){
    const th=M.T[t].nb.reduce((a,y)=>a+(st.owner[y]!==p?st.n[y]:0),0),s=(st.n[f]-1)*3+(M.T[t].seat?4:0)+th-st.n[t];if(!b||s>b.s)b={s,f,t}}}
  return b?{from:b.f,to:b.t,k:st.n[b.f]-1}:null;
}
function aiTurn(st,rng){ // whole turn without animation (tests)
  aiReinforce(st,rng);let o,c=0;
  while(st.winner<0&&(o=aiAttack(st,rng,c))){let r;do{r=battle(st,o.from,o.to,rng)}while(r&&!r.taken&&aiKeepOn(st,o));if(r&&r.taken){moveAfter(st,o.from,o.to,aiMoveIn(st,o.from,o.to))}c++;if(c>60)break}
  if(st.winner<0){toFortify(st);let g;while(st.fort>0&&(g=aiFortify(st)))fortify(st,g.from,g.to,g.k)}
}
return{RARITY,TATTOOS,START,SHARDS,CATCHUP,LEVEL,setMap,map:()=>M,create,owned,kingdoms,shards,income,isBorder,place,canAttack,battle,moveAfter,reach,toFortify,fortify,endTurn,aiReinforce,aiAttack,aiKeepOn,aiMoveIn,aiFortify,aiTurn};
});
