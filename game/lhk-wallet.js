/* Lionhearts Kingdoms – wallet and NFT loading. Read only: no transaction, never a seed phrase.
   Online matches ask once a week for a free text signature, so nobody can play with someone else's Lion.

   On thecronosfamily.com the game uses the ONE wallet connection of the whole website (window.CrofamWallet from
   /wallet.js). Whoever is connected there is connected here as well, and the other way round.
   Lions are read the same way as in "Your Lionhearts": held in the wallet + staked on Obsidian (vote server).
   Elsewhere a browser wallet (window.ethereum) is used if there is one. */
(function(){
'use strict';
const CFG=Object.assign({contract:'0x25AaBa3C218eBE3bBF8423C56C0084AA79aA249A',supply:777,firstId:1,rpcs:['https://evm.cronos.org','https://cronos-evm-rpc.publicnode.com'],ipfs:'https://ipfs.io/ipfs/',api:window.CROFAM_VOTE_API||'https://crofam-votes.thecronosfamily.workers.dev'},window.LHK_CONFIG||{});
const LEGEND=new Set([1,100,200,212,300,400,500,600,700,777]);
const TAT=['crofam','crobinhood','wolfswap','bark','caw','obsidian','loaded','croots','crobone','kult','ultcat','ultdeg','ulton','ulti','mery'];
const isAddr=a=>/^0x[0-9a-fA-F]{40}$/.test(a||''),site=()=>window.CrofamWallet||null;
let own=null;const subs=new Set(),tell=()=>subs.forEach(f=>f(own));
async function connect(){ // resolves with the address, or null if the dialog was closed
  const W=site();if(W)return await W.connect()&&isAddr(W.account)?W.account:null;
  if(!(window.ethereum&&window.ethereum.request))throw new Error('nowallet');
  const a=(await window.ethereum.request({method:'eth_requestAccounts'}))[0];if(!isAddr(a))throw new Error('noaddress');own=a;tell();return a;
}
async function disconnect(){const W=site();if(W)return W.disconnect();own=null;tell()}
/* calls fn(address|null) now and whenever the wallet changes */
function on(fn){const W=site();if(W){W.on(fn);return}subs.add(fn);if(window.ethereum&&window.ethereum.on)window.ethereum.on('accountsChanged',a=>{if(own){own=isAddr(a&&a[0])?a[0]:null;tell()}})}
const hex=n=>BigInt(n).toString(16).padStart(64,'0'),pad=a=>a.toLowerCase().slice(2).padStart(64,'0');
async function get(u,o,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||10000);try{const r=await fetch(u,Object.assign({signal:c.signal},o));if(!r.ok)throw new Error('http');return await r.json()}finally{clearTimeout(t)}}
async function calls(list,size){ // eth_call batches; second endpoint if the first one fails
  const out=[];
  for(let i=0;i<list.length;i+=size||80){
    const part=list.slice(i,i+(size||80)),body=JSON.stringify(part.map((data,j)=>({jsonrpc:'2.0',id:j,method:'eth_call',params:[{to:CFG.contract,data},'latest']})));let ok=null;
    for(const url of CFG.rpcs){try{const j=await get(url,{method:'POST',headers:{'content-type':'application/json'},body}),r=Array.isArray(j)?j:[j],o=part.map((_,k)=>{const x=r.find(y=>y.id===k);return x&&x.result&&x.result!=='0x'?x.result:null});if(o.some(Boolean)||r.every(x=>x.error&&x.error.code===3)){ok=o;break}}catch(e){}}
    if(!ok)throw new Error('rpc');out.push(...ok);
  }
  return out;
}
const str=h=>{try{const b=h.slice(2),off=parseInt(b.slice(0,64),16)*2,len=parseInt(b.slice(off,off+64),16);return new TextDecoder().decode(Uint8Array.from(b.slice(off+64,off+64+len*2).match(/../g)||[],x=>parseInt(x,16)))}catch(e){return''}};
const url=u=>{u=String(u||'').replace(/^ipfs:\/\/(ipfs\/)?/,CFG.ipfs);return/^https:\/\/|^data:image\/(png|jpe?g|webp|gif);/.test(u)?u:''};
async function held(addr){
  const n=Number(BigInt((await calls(['0x70a08231'+pad(addr)]))[0]||0));if(!n)return[];
  try{const r=await calls(Array.from({length:n},(_,i)=>'0x2f745c59'+pad(addr)+hex(i)),10);if(r.every(Boolean))return r.map(Number)}catch(e){}
  const ids=Array.from({length:CFG.supply},(_,i)=>CFG.firstId+i),r=await calls(ids.map(i=>'0x6352211e'+hex(i))),me=BigInt(addr);return ids.filter((_,i)=>r[i]&&BigInt(r[i])===me);
}
async function staked(addr){try{const r=await get(CFG.api.replace(/\/$/,'')+'/staked?wallet='+addr);return r&&r.ok&&Array.isArray(r.ids)?r.ids.map(Number).filter(Number.isInteger):[]}catch(e){return null}}
async function meta(ids){
  const uris=(await calls(ids.map(n=>'0xc87b56dd'+hex(n)),10)).map(x=>x?str(x):''),out=[];let i=0;
  const work=async()=>{while(i<ids.length){const k=i++,u=uris[k];let m=null;
    for(let t=0;t<2&&!m;t++)try{m=u.startsWith('data:application/json;base64,')?JSON.parse(atob(u.split(',')[1])):u.startsWith('data:application/json')?JSON.parse(decodeURIComponent(u.slice(u.indexOf(',')+1))):await get(url(u),{},12000)}catch(e){}
    out[k]={id:ids[k],image:m&&m.image,attributes:m&&m.attributes,incomplete:!m}}};
  await Promise.all(Array.from({length:Math.min(6,ids.length)},work));return out;
}
function normal(l){
  const id=Number(l.id),at=Array.isArray(l.attributes)?l.attributes:[],tt=a=>String(a.trait_type||'').toLowerCase(),val=n=>String((at.find(a=>tt(a)===n)||{}).value||'').toLowerCase();
  const clean=v=>String(v||'').toLowerCase().replace(/^\s*tattoo\b/,'').replace(/\b(kopie|copy)\s*\d*\s*$/,'').replace(/[^a-z0-9]/g,'');
  const tat=at.filter(a=>tt(a).includes('arm')||tt(a).includes('tattoo')||/^\s*tattoo/i.test(String(a.value||''))).map(a=>clean(a.value)).find(v=>TAT.includes(v))||'none';
  const fur=val('fur'),given=val('rarity');let rar=['uncommon','common','rare','epic','legendary'].find(r=>given.includes(r));
  if(LEGEND.has(id))rar='legendary';
  if(!rar)rar=/opal/.test(fur)?'epic':/gold|silver/.test(fur)?'rare':!fur||/brown/.test(fur)?'common':'uncommon';
  return{id,image:url(l.image),tat,rar,staked:!!l.staked,incomplete:!!l.incomplete};
}
const RANK={legendary:4,epic:3,rare:2,uncommon:1,common:0};
async function lions(addr){ // {list, stakedKnown}
  const[h,s]=await Promise.all([held(addr),staked(addr)]),ids=[...new Set([...h,...(s||[])])].filter(n=>n>0&&n<=CFG.supply);
  const list=ids.length?(await meta(ids)).map(l=>normal(Object.assign(l,{staked:!h.includes(l.id)}))).sort((a,b)=>RANK[b.rar]-RANK[a.rar]||a.id-b.id):[];
  return{list,stakedKnown:!!s};
}
/* free text signature, never a transaction */
async function sign(message,a){const W=site();if(W)return W.sign(message);const hex='0x'+[...new TextEncoder().encode(message)].map(b=>b.toString(16).padStart(2,'0')).join('');return window.ethereum.request({method:'personal_sign',params:[hex,a]})}
window.LHKWallet={sign,connect,disconnect,on,lions,normal};
})();
