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
    $('#signin-opts').hidden = Boolean(me); $('#x-logout').hidden = !me; $('#x-tip').hidden = Boolean(me); $('#x-title').textContent = me ? 'Signed in' : 'Sign in';
    $('#step-x').classList.toggle('is-done', Boolean(me));
    $('#step-w').classList.toggle('is-done', Boolean(me && me.wallet));
    if (me) { xi.textContent = ''; const b = document.createElement('strong'); b.className = 'raid-handle'; b.textContent = '@' + me.handle; xi.append('Logged in as ', b); }
    else xi.textContent = 'So we know which replies are yours. Choose one:';
    const wb = $('#w-link');
    if (me && me.wallet) { wi.textContent = 'Linked to ' + short(me.wallet) + '. This link is permanent.'; wb.hidden = true; }
    else {
      wi.textContent = W.account ? `Link ${short(W.account)} to your X account. One wallet per X account, for good. Free signature, no transaction.` : 'One wallet per X account, for good. Free signature, no transaction.';
      wb.hidden = false; wb.disabled = !me; wb.textContent = W.account ? 'Link this wallet' : 'Connect and link wallet';
    }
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

  /* Wallet kommt aus wallet.js: dieselbe Verbindung wie oben rechts und auf allen anderen Seiten */
  const W = window.CrofamWallet;
  async function ensureWallet() {
    if (W.account) return W.account;
    status('Connect your wallet…');
    const ok = await W.connect();
    if (!ok || !W.account) throw Object.assign(new Error('nowallet'), { user: 'No wallet was connected.' });
    return W.account;
  }
  W.on(() => renderMe());

  $('#w-link').addEventListener('click', async () => {
    if (!me) { status('Log in with X first.', true); return; }
    const b = $('#w-link'); b.disabled = true;
    try {
      const a = (await ensureWallet()).toLowerCase();
      status('Confirm the signature in your wallet. It is free and sends nothing.');
      const message = `CROFAM X link\nX: @${me.handle}\nX ID: ${me.xId}\nWallet: ${a}\nIssued: ${new Date().toISOString()}`;
      const signature = await W.sign(message);
      const j = await api('/x/link', { method: 'POST', body: JSON.stringify({ message, signature }) });
      if (!j.ok) throw Object.assign(new Error('link'), { user: j.error });
      status('Wallet linked. You can raid now.'); load();
    } catch (e) {
      status(e.user || (e.code === 4001 ? 'The signature was cancelled in the wallet.' : 'The wallet could not be linked. Please try again.'), true);
    }
    b.disabled = !me;
  });
  /* Schon verknüpft? Dann reicht die Wallet zum Anmelden, auch im Wallet-Browser und ohne X-Login */
  $('#w-login').addEventListener('click', async () => {
    const b = $('#w-login'); b.disabled = true;
    try {
      const a = (await ensureWallet()).toLowerCase();
      status('Confirm the sign-in in your wallet. It is free and sends nothing.');
      const message = `CROFAM login\nWallet: ${a}\nIssued: ${new Date().toISOString()}`;
      const signature = await W.sign(message);
      const j = await api('/x/wallet-login', { method: 'POST', body: JSON.stringify({ message, signature }) });
      if (!j.ok) throw Object.assign(new Error('login'), { user: j.error });
      store.set(j.token); status('Signed in as @' + j.handle + '.'); load();
    } catch (e) {
      status(e.user || (e.code === 4001 ? 'The signature was cancelled in the wallet.' : 'The sign-in did not work. Please try again.'), true);
    }
    b.disabled = false;
  });

  if (loginError) status(loginError + ' If X says you cannot log in right now, open thecronosfamily.com/raid.html in Safari or Chrome instead of the wallet browser.', true);
  load();
  timer = setInterval(tick, 1000);
  setInterval(() => { if (!document.hidden) load(); }, 60000);
})();
