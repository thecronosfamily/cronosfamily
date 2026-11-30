/* Lionhearts PFP Studio: Weihnachts-Profilbild mit Mütze (1000×1000) und X-Banner (1500×500) direkt im Browser. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const NFT = '0x25aaba3c218ebe3bbf8423c56c0084aa79aa249a';            // Lionhearts
  const VOTE_API = 'https://crofam-votes.thecronosfamily.workers.dev';  // gestakte Löwen + Bild-Proxy
  const RPCS = ['https://evm.cronos.org', 'https://cronos-evm-rpc.publicnode.com'];
  const IMG = id => `https://ebisusimages.b-cdn.net/cronos/lionhearts/images/${id}.jpg`;
  const META = id => `https://ebisusimages.b-cdn.net/cronos/lionhearts/jsons/${id}.json`;
  const pad = a => a.toLowerCase().replace('0x', '').padStart(64, '0');
  const word = n => BigInt(n).toString(16).padStart(64, '0');

  /* ---------- Menü (wie auf der Startseite) ---------- */
  const toggle = $('.menu-toggle'), nav = $('#primary-nav');
  function closeMenu() { nav.classList.remove('is-open'); toggle.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); }
  toggle.addEventListener('click', () => { const o = nav.classList.toggle('is-open'); toggle.classList.toggle('is-open', o); toggle.setAttribute('aria-expanded', String(o)); });
  document.addEventListener('click', e => { if (!e.target.closest('.site-header')) closeMenu(); });
  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- RPC (höchstens 10 Aufrufe pro Paket) ---------- */
  async function rpc(calls) {
    const body = JSON.stringify(calls.map((c, i) => ({ jsonrpc: '2.0', id: i, method: 'eth_call', params: [c, 'latest'] })));
    for (const u of RPCS) {
      try {
        const j = await (await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body })).json();
        const a = Array.isArray(j) ? j : [j];
        const out = calls.map((_, i) => { const r = a.find(x => x.id === i); return r && r.result && r.result !== '0x' ? r.result : null; });
        if (out.some(v => v !== null)) return out;
      } catch (e) { /* nächster Endpunkt */ }
    }
    throw new Error('rpc');
  }
  async function rpcMany(calls) { const out = []; for (let i = 0; i < calls.length; i += 10) out.push(...await rpc(calls.slice(i, i + 10))); return out; }

  async function heldIds(owner) {
    const [bal] = await rpc([{ to: NFT, data: '0x70a08231' + pad(owner) }]);
    const n = bal ? Number(BigInt(bal)) : 0; if (!n) return [];
    try {
      const r = await rpcMany([...Array(n)].map((_, i) => ({ to: NFT, data: '0x2f745c59' + pad(owner) + word(i) })));
      if (r.every(Boolean)) return r.map(x => Number(BigInt(x)));
    } catch (e) { /* weiter mit ownerOf */ }
    const ids = [...Array(777)].map((_, i) => i + 1), me = owner.toLowerCase();
    const r = await rpcMany(ids.map(id => ({ to: NFT, data: '0x6352211e' + word(id) })));
    return ids.filter((_, i) => r[i] && ('0x' + r[i].slice(-40)) === me);
  }
  async function stakedIds(owner) {
    try { const j = await (await fetch(`${VOTE_API}/staked?wallet=${owner}`)).json(); return j && j.ok ? j.ids.map(Number) : []; }
    catch (e) { return []; }
  }
  const metaCache = new Map();
  async function meta(id) {
    if (metaCache.has(id)) return metaCache.get(id);
    let m = { rarity: '' };
    try {
      const j = await (await fetch(META(id))).json();
      const r = (j.attributes || []).find(a => String(a.trait_type).toLowerCase() === 'rarity');
      m = { rarity: r ? String(r.value) : '' };
    } catch (e) { /* ohne Rarity weiter */ }
    metaCache.set(id, m); return m;
  }

  /* ---------- Bilder laden (CDN, sonst über den Vote-Server) ---------- */
  function loadImg(src, cors = true) {
    return new Promise((res, rej) => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
  }
  const imgCache = new Map();
  async function lionImg(id) {
    if (imgCache.has(id)) return imgCache.get(id);
    let im;
    try { im = await loadImg(IMG(id)); } catch (e) { im = await loadImg(`${VOTE_API}/img/${id}`); }
    imgCache.set(id, im); return im;
  }
  let logo = null; loadImg('assets/crofam-logo.webp', false).then(i => { logo = i; draw(); }).catch(() => {});

  /* ---------- Zustand ---------- */
  const st = { id: null, img: null, rarity: '', format: 'pfp', hat: true };
  const cv = $('#st-canvas'), g = cv.getContext('2d');
  const status = t => { $('#st-status').textContent = t || ''; };

  /* ---------- Zeichnen ---------- */
  const GOLD = (y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#fff3c4'); gr.addColorStop(.4, '#ffd04f'); gr.addColorStop(.75, '#e8981c'); gr.addColorStop(1, '#ffdc7a'); return gr; };
  function navyBg(w, h) {
    const bg = g.createRadialGradient(w * .55, h * .45, 0, w * .55, h * .45, Math.max(w, h) * .75);
    bg.addColorStop(0, '#173a8c'); bg.addColorStop(.5, '#0b2160'); bg.addColorStop(1, '#040d2a');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    honeycomb(w, h, Math.max(w, h) / 22);
  }
  function honeycomb(w, h, r) {
    g.save(); g.strokeStyle = w > h ? 'rgba(47,200,255,.08)' : 'rgba(47,200,255,.16)'; g.lineWidth = Math.max(1.5, r / 22);
    const dx = r * Math.sqrt(3), dy = r * 1.5;
    for (let row = -1, y = 0; y < h + r * 2; row++, y = row * dy) {
      for (let col = -1; col * dx < w + dx; col++) {
        const cx = col * dx + (row % 2 ? dx / 2 : 0); hexPath(cx, y, r); g.stroke();
      }
    }
    g.restore();
  }
  function hexPath(cx, cy, r) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a)); } g.closePath(); }
  function roundPath(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

  function lionAt(x, y, s) { g.drawImage(st.img, x, y, s, s); }

  /* Weihnachtsmütze: Position und Größe exakt wie in der Vorlage (1092×1092, Ausschnitt ab 329/62) */
  const HAT = { x: 329 / 1092, y: 62 / 1092, w: 627 / 1092, h: 615 / 1092 };
  let hat = null; loadImg('assets/santa-hat.webp', false).then(i => { hat = i; draw(); }).catch(() => {});

  function drawPfp() {
    const S = 1000; cv.width = S; cv.height = S;
    lionAt(0, 0, S);
    if (st.hat && hat) g.drawImage(hat, HAT.x * S, HAT.y * S, HAT.w * S, HAT.h * S);
  }

  function drawBanner() {
    const W = 1500, H = 500; cv.width = W; cv.height = H;
    const bg = g.createRadialGradient(W * .62, H * .4, 0, W * .62, H * .4, W * .7);
    bg.addColorStop(0, '#0c2654'); bg.addColorStop(.55, '#061636'); bg.addColorStop(1, '#02091a');
    g.fillStyle = bg; g.fillRect(0, 0, W, H); honeycomb(W, H, W / 22);
    const glow = g.createRadialGradient(1180, 250, 0, 1180, 250, 420); glow.addColorStop(0, 'rgba(47,232,255,.2)'); glow.addColorStop(1, 'rgba(47,232,255,0)');
    g.fillStyle = glow; g.fillRect(700, 0, 800, H);
    // Löwe rechts
    const s = 400, x = 985, y = 50;
    g.save(); roundPath(x, y, s, s, 46); g.clip(); lionAt(x, y, s); g.restore();
    g.save(); roundPath(x, y, s, s, 46); g.lineWidth = 12; g.strokeStyle = GOLD(y, y + s); g.shadowColor = 'rgba(255,201,61,.5)'; g.shadowBlur = 24; g.stroke(); g.restore();
    // Text links (unten links liegt auf X das Profilbild, daher Text oben/mittig)
    const tx = 400;
    g.textBaseline = 'alphabetic';
    g.font = '600 26px Inter, sans-serif'; g.fillStyle = '#45ecff';
    const kick = `LIONHEART #${st.id}${st.rarity ? ' · ' + st.rarity.toUpperCase() : ''}`;
    spaced(kick, tx, 120, 6);
    g.font = '700 64px Poppins, Inter, sans-serif'; g.fillStyle = '#ffffff'; g.fillText('WE ARE THE', tx, 205);
    g.font = '700 128px Poppins, Inter, sans-serif'; g.fillStyle = GOLD(215, 330);
    g.shadowColor = 'rgba(255,201,61,.35)'; g.shadowBlur = 30; g.fillText('CROFAM', tx - 6, 325); g.shadowBlur = 0;
    g.font = '600 30px Inter, sans-serif'; g.fillStyle = '#c9d6f2'; g.fillText('Stronger together. Further together.', tx, 385);
    if (logo) g.drawImage(logo, 215, 95, 160, 160);
    // feiner Goldrahmen
    g.save(); roundPath(14, 14, W - 28, H - 28, 26); g.lineWidth = 3; g.strokeStyle = 'rgba(240,178,60,.75)'; g.stroke(); g.restore();
  }
  function spaced(t, x, y, sp) { for (const ch of t) { g.fillText(ch, x, y); x += g.measureText(ch).width + sp; } }

  function draw() {
    const wrap = $('#st-wrap'); wrap.classList.toggle('is-banner', st.format === 'banner');
    if (!st.img) { $('#st-empty').hidden = false; cv.hidden = true; $('#st-download').disabled = true; return; }
    $('#st-empty').hidden = true; cv.hidden = false;
    g.clearRect(0, 0, cv.width, cv.height);
    st.format === 'banner' ? drawBanner() : drawPfp();
    $('#st-download').disabled = false;
  }

  /* ---------- Auswahl ---------- */
  async function selectLion(id) {
    status(`Loading Lionheart #${id}…`);
    try {
      const [img, m] = await Promise.all([lionImg(id), meta(id)]);
      st.id = id; st.img = img; st.rarity = m.rarity;
      $$('#st-lions li').forEach(li => li.classList.toggle('is-on', Number(li.dataset.id) === id));
      status(''); draw();
    } catch (e) { status('This lion could not be loaded. Please try again.'); }
  }
  function listLions(ids, staked) {
    const ul = $('#st-lions'); ul.replaceChildren();
    ids.forEach(id => {
      const li = document.createElement('li'); li.dataset.id = id;
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Lionheart #${id}`);
      const im = document.createElement('img'); im.loading = 'lazy'; im.alt = ''; im.src = IMG(id) + '?width=200';
      const n = document.createElement('span'); n.textContent = '#' + id;
      b.append(im, n);
      if (staked.includes(id)) { const t = document.createElement('em'); t.textContent = 'Staked'; b.append(t); }
      b.addEventListener('click', () => selectLion(id));
      li.append(b); ul.append(li);
    });
  }
  async function loadWallet(addr) {
    if (!/^0x[0-9a-fA-F]{40}$/.test(addr)) { status('Please enter a valid wallet address.'); return; }
    status('Looking for your Lionhearts…');
    try {
      const [held, staked] = await Promise.all([heldIds(addr), stakedIds(addr)]);
      const ids = [...new Set([...held, ...staked])].sort((a, b) => a - b);
      if (!ids.length) { listLions([], []); status('No Lionhearts found in this wallet. You can still open any lion by number.'); return; }
      listLions(ids, staked.filter(id => !held.includes(id)));
      status(`${ids.length} Lionheart${ids.length === 1 ? '' : 's'} found. Pick one.`);
      selectLion(ids[0]);
    } catch (e) { status('The Cronos network could not be reached. Please try again.'); }
  }

  $('#st-addr-form').addEventListener('submit', e => { e.preventDefault(); loadWallet($('#st-addr').value.trim()); });
  $('#st-id-form').addEventListener('submit', e => {
    e.preventDefault(); const id = Number($('#st-id').value);
    if (!Number.isInteger(id) || id < 1 || id > 777) { status('Lion numbers go from 1 to 777.'); return; }
    selectLion(id);
  });
  async function connect() {
    const p = window.ethereum;
    if (!p) { status('No wallet found in this browser. Paste your wallet address instead, or open this page in your wallet app.'); $('#st-addr').focus(); return; }
    try {
      const [a] = await p.request({ method: 'eth_requestAccounts' });
      if (a) { $('#st-addr').value = a; $('#studio-connect-label').textContent = a.slice(0, 6) + '…' + a.slice(-4); loadWallet(a); }
    } catch (e) { status('The wallet connection was cancelled.'); }
  }
  $('#st-wallet').addEventListener('click', connect);
  $('#studio-connect').addEventListener('click', connect);

  /* Tabs und Optionen */
  function setFormat(f) {
    st.format = f;
    $('#tab-pfp').classList.toggle('is-on', f === 'pfp'); $('#tab-pfp').setAttribute('aria-selected', String(f === 'pfp'));
    $('#tab-banner').classList.toggle('is-on', f === 'banner'); $('#tab-banner').setAttribute('aria-selected', String(f === 'banner'));
    $('#st-hat').closest('label').hidden = f === 'banner';
    draw();
  }
  $('#tab-pfp').addEventListener('click', () => setFormat('pfp'));
  $('#tab-banner').addEventListener('click', () => setFormat('banner'));
  $('#st-hat').addEventListener('change', e => { st.hat = e.target.checked; draw(); });

  $('#st-download').addEventListener('click', () => {
    try {
      cv.toBlob(b => {
        if (!b) { status('Download failed. Please try again.'); return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(b);
        a.download = `lionheart-${st.id}-${st.format === 'banner' ? 'x-banner' : st.hat ? 'christmas-pfp' : 'pfp'}.png`;
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }, 'image/png');
    } catch (e) { status('Your browser blocked the download of this image. Please try another browser.'); }
  });

  /* Schriften laden, dann zeichnen; ?lion=123 öffnet direkt einen Löwen */
  Promise.all([new FontFace('Poppins', 'url(assets/fonts/poppins-700.woff)', { weight: '700' }), new FontFace('Inter', 'url(assets/fonts/inter-600.woff)', { weight: '600' })]
    .map(f => f.load().then(x => document.fonts.add(x)).catch(() => {}))).then(draw);
  const q = Number(new URLSearchParams(location.search).get('lion'));
  if (Number.isInteger(q) && q >= 1 && q <= 777) selectLion(q); else draw();
})();
