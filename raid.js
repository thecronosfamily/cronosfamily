/* Raid to Earn: X-Login, Wallet einmalig verknüpfen, Antwort-Link einreichen. Prüfung und Verteilung macht der Vote-Server. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const API = window.CROFAM_VOTE_API || 'https://crofam-votes.thecronosfamily.workers.dev';
  const KEY = 'crofam-x-session';

  /* ---------- Menü und Jahr (wie auf den anderen Seiten) ---------- */
  const toggle = $('.menu-toggle'), nav = $('#primary-nav');
  function closeMenu() { nav.classList.remove('is-open'); toggle.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); }
  toggle.addEventListener('click', () => { const o = nav.classList.toggle('is-open'); toggle.classList.toggle('is-open', o); toggle.setAttribute('aria-expanded', String(o)); });
  document.addEventListener('click', e => { if (!e.target.closest('.site-header')) closeMenu(); });
  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Sitzung (kommt nach dem X-Login im Adress-Anker zurück) ---------- */
  const store = { get() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return mem; } }, set(v) { mem = v; try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) { /* nur im Speicher */ } } };
  let mem = '';
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.get('xs')) store.set(hash.get('xs'));
  const loginError = hash.get('xerr');
  if (hash.get('xs') || loginError) history.replaceState(null, '', location.pathname + location.search);

  async function api(path, opt = {}) {
    const s = store.get();
    const res = await fetch(API + path, { ...opt, headers: { ...(opt.headers || {}), ...(s ? { 'x-session': s } : {}), ...(opt.body ? { 'content-type': 'application/json' } : {}) } });
    return res.json().catch(() => ({ ok: false, error: 'The server sent no readable answer.' }));
  }

  /* ---------- Anzeige ---------- */
  const fmt = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const short = a => a.slice(0, 6) + '…' + a.slice(-4);
  const status = (t, err) => { const el = $('#me-status'); el.textContent = t || ''; el.classList.toggle('is-error', Boolean(err)); };
  let me = null, raids = [], timer = null;

  function left(ms) {
    if (ms <= 0) return 'ended';
    const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    return d ? `${d}d ${h}h ${m}m` : h ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`;
  }

  function renderMe() {
    const xi = $('#x-info'), wi = $('#w-info');
    $('#x-login').hidden = Boolean(me); $('#x-logout').hidden = !me; $('#x-tip').hidden = Boolean(me);
    $('#step-x').classList.toggle('is-done', Boolean(me));
    $('#step-w').classList.toggle('is-done', Boolean(me && me.wallet));
    if (me) { xi.textContent = ''; const b = document.createElement('strong'); b.className = 'raid-handle'; b.textContent = '@' + me.handle; xi.append('Logged in as ', b); }
    else xi.textContent = 'So we know which replies are yours.';
    const wb = $('#w-link');
    if (me && me.wallet) { wi.textContent = 'Linked to ' + short(me.wallet) + '. This link is permanent.'; wb.hidden = true; $('#raid-connect-label').textContent = short(me.wallet); }
    else { wi.textContent = 'One wallet per X account, for good. Free signature, no transaction.'; wb.hidden = false; wb.disabled = !me; }
  }

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  function copyBtn(label, text) {
    const b = el('button', 'button button-ghost raid-small', label); b.type = 'button';
    b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; setTimeout(() => { b.textContent = label; }, 1600); } catch (e) { status('Copy is not available here. Please select the text and copy it manually.', true); } });
    return b;
  }

  async function copyImage(url, b) {
    try {
      const blob = await (await fetch(url)).blob();
      let png = blob;
      if (blob.type !== 'image/png') {   // die Zwischenablage nimmt nur PNG sicher an
        const im = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        c.getContext('2d').drawImage(im, 0, 0); png = await new Promise(r => c.toBlob(r, 'image/png'));
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      b.textContent = 'Image copied'; setTimeout(() => { b.textContent = 'Copy image'; }, 1600);
    } catch (e) { status('Your browser cannot copy images. Use "Save image" instead and attach it to your reply.', true); }
  }

  function raidCard(r) {
    const card = el('article', 'studio-panel raid-card is-' + r.status);
    const top = el('div', 'raid-top');
    const badge = el('span', 'raid-badge', { active: 'Live', upcoming: 'Soon', ended: 'Ended, results soon', finalized: 'Paid out' }[r.status] || r.status);
    const pool = el('span', 'raid-pool'); pool.append(el('strong', 'gold-text', fmt(r.pool)), ' $CROFAM pool');
    top.append(badge, pool); card.append(top);

    const time = el('p', 'raid-time');
    if (r.status === 'active') time.dataset.end = r.endsAt;
    else if (r.status === 'upcoming') time.dataset.start = r.startsAt;
    else time.textContent = 'Ended ' + new Date(r.endsAt).toLocaleString();
    card.append(time);

    const facts = el('p', 'raid-facts', `${r.participants} raider${r.participants === 1 ? '' : 's'}`);
    if (r.result) facts.textContent += ` · ${fmt(r.result.distributed)} $CROFAM shared by ${r.result.recipients} Lionhearts holder${r.result.recipients === 1 ? '' : 's'}`;
    card.append(facts);
    if (r.note) card.append(el('p', 'raid-note', r.note));

    if (r.status === 'active' || r.status === 'upcoming') {
      const s1 = el('div', 'raid-block');
      s1.append(el('h3', '', 'Reply with this text'));
      const t = el('div', 'raid-text'); t.append(el('code', '', r.requiredText), copyBtn('Copy text', r.requiredText)); s1.append(t);
      if (r.hasImage) {
        const url = `${API}/raids/${r.id}/image`, fig = el('figure', 'raid-img');
        const im = el('img'); im.src = url; im.alt = 'Raid image'; im.loading = 'lazy'; im.crossOrigin = 'anonymous'; fig.append(im);
        const acts = el('div', 'raid-actions');
        if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) { const cb = el('button', 'button button-ghost raid-small', 'Copy image'); cb.type = 'button'; cb.addEventListener('click', () => copyImage(url, cb)); acts.append(cb); }
        const dl = el('a', 'button button-ghost raid-small', 'Save image'); dl.href = url; dl.download = `crofam-raid-${r.id}`; dl.target = '_blank'; dl.rel = 'noopener'; acts.append(dl);
        fig.append(acts); s1.append(fig);
        if (r.requireImage) s1.append(el('p', 'raid-sub', 'Attach this image to your reply. Replies without an image do not count.'));
      }
      const go = el('a', 'button button-gold', 'Open the post on X ↗'); go.href = r.tweetUrl; go.target = '_blank'; go.rel = 'noopener noreferrer';
      s1.append(go); card.append(s1);
    }

    if (r.status === 'active') {
      const f = el('form', 'raid-submit'); f.noValidate = true;
      const lab = el('label', '', 'Paste the link of your reply'); lab.htmlFor = 'reply-' + r.id;
      const row = el('div', 'studio-inline'), inp = el('input'); inp.id = 'reply-' + r.id; inp.type = 'url'; inp.placeholder = 'https://x.com/yourname/status/…'; inp.autocomplete = 'off';
      const sb = el('button', 'button button-solid', 'Submit'); sb.type = 'submit';
      row.append(inp, sb); const st = el('p', 'raid-state'); st.setAttribute('role', 'status');
      f.append(lab, row, st);
      if (r.mine) showMine(st, r.mine, f);
      f.addEventListener('submit', async e => {
        e.preventDefault();
        if (!me) { st.textContent = 'Log in with X first (step 1).'; st.className = 'raid-state is-error'; return; }
        if (!me.wallet) { st.textContent = 'Link your wallet first (step 2).'; st.className = 'raid-state is-error'; return; }
        sb.disabled = true; st.className = 'raid-state'; st.textContent = 'Checking your reply on X…';
        const j = await api(`/raids/${r.id}/submit`, { method: 'POST', body: JSON.stringify({ url: inp.value.trim() }) }).catch(() => ({ ok: false, error: 'The server could not be reached.' }));
        sb.disabled = false;
        if (j.ok) { showMine(st, { status: j.status, reason: j.message }, f); load(); }
        else { st.className = 'raid-state is-error'; st.textContent = j.error + (j.triesLeft !== undefined ? ` (${j.triesLeft} tries left)` : ''); }
      });
      card.append(f);
    } else if (r.mine) {
      const st = el('p', 'raid-state'); showMine(st, r.mine); card.append(st);
    }
    return card;
  }

  function showMine(st, m, form) {
    st.className = 'raid-state';
    if (m.status === 'valid') {
      st.classList.add('is-ok');
      st.textContent = m.amount !== undefined ? `✓ You earned ${fmt(m.amount)} $CROFAM in this raid.` : m.reason || '✓ Your reply counts. Keep it online until the raid ends.';
      if (form) form.querySelector('.studio-inline').hidden = true;
    } else if (m.status === 'pending') st.textContent = m.reason || 'Saved. Your reply will be checked when the raid ends.';
    else { st.classList.add('is-error'); st.textContent = m.reason || 'Your reply does not count.'; }
  }

  function tick() {
    document.querySelectorAll('.raid-time[data-end]').forEach(t => { const ms = Number(t.dataset.end) - Date.now(); t.textContent = ms > 0 ? 'Ends in ' + left(ms) : 'Ended'; if (ms <= 0) load(); });
    document.querySelectorAll('.raid-time[data-start]').forEach(t => { const ms = Number(t.dataset.start) - Date.now(); t.textContent = ms > 0 ? 'Starts in ' + left(ms) : 'Starting…'; if (ms <= 0) load(); });
  }

  let loading = false;
  async function load() {
    if (loading) return; loading = true;
    const box = $('#raid-list');
    try {
      const j = await api('/raids');
      if (!j.ok) throw new Error(j.error);
      if (!j.me && store.get()) store.set('');   // Sitzung abgelaufen
      me = j.me; raids = j.raids; renderMe();
      box.replaceChildren();
      const open = raids.filter(r => r.status === 'active' || r.status === 'upcoming'), past = raids.filter(r => !open.includes(r)).slice(0, 4);
      if (!open.length) { const p = el('div', 'studio-panel raid-empty'); p.append(el('h2', '', 'No raid running right now'), el('p', 'raid-sub', 'Follow @TheCronosFamily on X so you do not miss the next one. Log in and link your wallet now, then you are ready.')); box.append(p); }
      open.forEach(r => box.append(raidCard(r)));
      if (past.length) { box.append(el('h2', 'raid-past-h', 'Past raids')); past.forEach(r => box.append(raidCard(r))); }
      tick();
    } catch (e) {
      box.replaceChildren(el('div', 'studio-panel raid-empty', 'The raids could not be loaded. Please try again in a moment.'));
    }
    loading = false;
  }

  /* ---------- Aktionen ---------- */
  $('#x-login').addEventListener('click', () => { location.href = API + '/x/login'; });
  $('#x-logout').addEventListener('click', async () => { await api('/x/logout', { method: 'POST' }).catch(() => {}); store.set(''); me = null; renderMe(); load(); });

  /* Wallet: Browser-Wallet (z. B. im Wallet-Browser), sonst WalletConnect über Reown AppKit (wie auf der Startseite) */
  const WC = { projectId: '559a8d8afa8c3d926aeccbf226e67239', cdn: 'https://cdn.jsdelivr.net/npm/@reown/appkit-cdn@1.8.24/dist/appkit.js' };
  let appkit = null, wcAcc = null, wcProv = null;
  async function loadAppKit() {
    if (appkit) return appkit;
    const m = await import(WC.cdn);
    const cronos = (m.networks && m.networks.cronos) || { id: 25, name: 'Cronos', nativeCurrency: { name: 'Cronos', symbol: 'CRO', decimals: 18 },
      rpcUrls: { default: { http: ['https://evm.cronos.org'] } }, blockExplorers: { default: { name: 'Cronos Explorer', url: 'https://explorer.cronos.org' } }, chainNamespace: 'eip155', caipNetworkId: 'eip155:25' };
    const adapter = new m.WagmiAdapter({ projectId: WC.projectId, networks: [cronos] });
    appkit = m.createAppKit({ adapters: [adapter], networks: [cronos], defaultNetwork: cronos, projectId: WC.projectId,
      metadata: { name: 'The Cronos Family', description: 'Raid to Earn: link your wallet to your X account.', url: location.origin, icons: [location.origin + '/assets/crofam-logo-96.png'] },
      features: { analytics: false, email: false, socials: false, swaps: false, onramp: false, send: false, history: false },
      themeMode: 'dark', themeVariables: { '--w3m-accent': '#ffc247', '--w3m-border-radius-master': '2px' } });
    appkit.subscribeAccount(st => { wcAcc = st && st.isConnected && st.address ? st.address : null; });
    try { if (appkit.subscribeProviders) appkit.subscribeProviders(st => { wcProv = st && st.eip155 ? st.eip155 : null; }); } catch (e) { /* ältere Version */ }
    return appkit;
  }
  async function viaWalletConnect() {
    status('Loading WalletConnect…');
    let k;
    try { k = await loadAppKit(); } catch (e) { throw Object.assign(new Error('wc'), { user: 'WalletConnect could not be loaded. Please check your connection and try again.' }); }
    if (!wcAcc) {
      status('Choose your wallet and approve the connection.');
      await k.open();
      const t0 = Date.now();
      while (!wcAcc) {   // warten, bis die Wallet verbunden ist (höchstens 3 Minuten)
        await new Promise(r => setTimeout(r, 500));
        if (Date.now() - t0 > 180000) throw Object.assign(new Error('timeout'), { user: 'No wallet was connected. Please try again.' });
      }
      try { k.close(); } catch (e) { /* egal */ }
    }
    const p = wcProv || (k.getWalletProvider && k.getWalletProvider());
    if (!p) throw Object.assign(new Error('noprov'), { user: 'The wallet connection is not ready yet. Please tap "Link wallet" again.' });
    return { p, a: wcAcc };
  }
  async function walletAccount() {
    const p = window.ethereum;
    if (!p) return viaWalletConnect();
    const [a] = await p.request({ method: 'eth_requestAccounts' });
    if (!a) throw Object.assign(new Error('noacc'), { user: 'No account was shared.' });
    return { p, a };
  }
  $('#w-link').addEventListener('click', async () => {
    if (!me) { status('Log in with X first.', true); return; }
    const b = $('#w-link'); b.disabled = true;
    try {
      const { p, a } = await walletAccount();
      status('Confirm the signature in your wallet app. It is free and sends nothing.');
      const message = `CROFAM X link\nX: @${me.handle}\nX ID: ${me.xId}\nWallet: ${a.toLowerCase()}\nIssued: ${new Date().toISOString()}`;
      const hex = '0x' + [...new TextEncoder().encode(message)].map(x => x.toString(16).padStart(2, '0')).join('');
      const signature = await p.request({ method: 'personal_sign', params: [hex, a] });
      const j = await api('/x/link', { method: 'POST', body: JSON.stringify({ message, signature }) });
      if (!j.ok) throw Object.assign(new Error('link'), { user: j.error });
      status('Wallet linked. You can raid now.'); load();
    } catch (e) {
      status(e.user || (e.code === 4001 ? 'The signature was cancelled in the wallet.' : 'The wallet could not be linked. Please try again.'), true);
    }
    b.disabled = !me;
  });
  $('#raid-connect').addEventListener('click', () => { $('#h-me').scrollIntoView({ behavior: 'smooth', block: 'center' }); });

  if (loginError) status(loginError + ' If X says you cannot log in right now, open thecronosfamily.com/raid.html in Safari or Chrome instead of the wallet browser.', true);
  load();
  timer = setInterval(tick, 1000);
  setInterval(() => { if (!document.hidden) load(); }, 60000);
})();
