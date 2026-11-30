/* CROFAM Wallet: EINE Wallet-Verbindung für die ganze Website (Startseite, My Lionhearts, Votes, Raids, PFP Studio).
 * - Der Wallet-Knopf oben rechts ist auf jeder Seite derselbe.
 * - WalletConnect (Reown AppKit) wird nur hier gestartet, nie zweimal.
 * - Die Verbindung bleibt beim Seitenwechsel und nach einem Reload erhalten.
 * Seiten nutzen nur: CrofamWallet.account, .on(fn), .connect(), .disconnect(), .sign(message)
 */
(function () {
  'use strict';
  const WC = {
    projectId: '559a8d8afa8c3d926aeccbf226e67239',   // Reown-Projekt CROFAM, Allowlist: thecronosfamily.com + www
    cdn: 'https://cdn.jsdelivr.net/npm/@reown/appkit-cdn@1.8.24/dist/appkit.js'
  };
  const CRONOS = { chainId: '0x19', chainName: 'Cronos', nativeCurrency: { name: 'Cronos', symbol: 'CRO', decimals: 18 },
    rpcUrls: ['https://evm.cronos.org'], blockExplorerUrls: ['https://explorer.cronos.org'] };
  const KEY = 'crofam-wallet';
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } },
    set(v) { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) { /* privat-Modus */ } }
  };
  const short = a => a.slice(0, 6) + '…' + a.slice(-4);

  let account = null, provider = null, via = null;      // via: 'inj' | 'wc'
  let appkit = null, wcAcc = null, wcProv = null, loading = null;
  const subs = new Set();
  function emit() { updateHeader(); subs.forEach(fn => { try { fn(account); } catch (e) { console.error(e); } }); }
  function set(a, p, how) {
    const changed = (a || null) !== account;
    account = a || null; provider = a ? p : null; via = a ? how : null;
    if (changed) emit(); else updateHeader();
  }

  /* ---- Browser-Wallets (EIP-6963, sonst window.ethereum) ---- */
  const found = new Map();
  window.addEventListener('eip6963:announceProvider', e => { const d = e.detail; if (d && d.info && d.provider) found.set(d.info.rdns || d.info.uuid || d.info.name, d); });
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  function injectedList() {
    const list = [...found.values()];
    if (!list.length && window.ethereum) list.push({ info: { name: 'Browser wallet', rdns: 'injected' }, provider: window.ethereum });
    return list;
  }
  function watch(p) {
    if (!p.on || p._crofam) return; p._crofam = true;
    p.on('accountsChanged', a => { if (provider === p) { set(a && a[0] ? a[0] : null, p, 'inj'); if (!account) store.set(null); } });
  }
  async function useInjected(d, silent) {
    const p = d.provider;
    const accs = await p.request({ method: silent ? 'eth_accounts' : 'eth_requestAccounts' });
    if (!accs || !accs[0]) { if (!silent) throw Object.assign(new Error('noacc'), { user: 'No account was shared.' }); return; }
    if (!silent) {
      try { await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CRONOS.chainId }] }); }
      catch (err) {
        const code = err && (err.code || (err.data && err.data.originalError && err.data.originalError.code));
        if (code === 4902 || code === -32603) { try { await p.request({ method: 'wallet_addEthereumChain', params: [CRONOS] }); } catch (e2) { /* Lesen geht trotzdem */ } }
      }
    }
    watch(p); store.set({ via: 'inj', id: d.info.rdns || d.info.name }); set(accs[0], p, 'inj');
  }

  /* ---- WalletConnect (Reown AppKit), genau eine Instanz ---- */
  function loadAppKit() {
    if (appkit) return Promise.resolve(appkit);
    if (loading) return loading;
    loading = import(WC.cdn).then(m => {
      const cronos = (m.networks && m.networks.cronos) || { id: 25, name: 'Cronos', nativeCurrency: CRONOS.nativeCurrency,
        rpcUrls: { default: { http: CRONOS.rpcUrls } }, blockExplorers: { default: { name: 'Cronos Explorer', url: CRONOS.blockExplorerUrls[0] } },
        chainNamespace: 'eip155', caipNetworkId: 'eip155:25' };
      const adapter = new m.WagmiAdapter({ projectId: WC.projectId, networks: [cronos] });
      appkit = m.createAppKit({
        adapters: [adapter], networks: [cronos], defaultNetwork: cronos, projectId: WC.projectId,
        metadata: { name: 'The Cronos Family', description: 'See your Lionhearts, vote and raid with $CROFAM.', url: location.origin, icons: [location.origin + '/assets/crofam-logo-96.png'] },
        features: { analytics: false, email: false, socials: false, swaps: false, onramp: false, send: false, history: false },
        themeMode: 'dark', themeVariables: { '--w3m-accent': '#ffc247', '--w3m-border-radius-master': '2px' }
      });
      appkit.subscribeAccount(st => {
        wcAcc = st && st.isConnected && st.address ? st.address : null;
        if (wcAcc) { store.set({ via: 'wc' }); set(wcAcc, wcProv || (appkit.getWalletProvider && appkit.getWalletProvider()), 'wc'); }
        else if (via === 'wc') { set(null); }
      });
      try { if (appkit.subscribeState) appkit.subscribeState(st => { if (st && st.open === false && !account) settle(false); }); } catch (e) { /* ältere Version */ }
      try { if (appkit.subscribeProviders) appkit.subscribeProviders(st => { wcProv = st && st.eip155 ? st.eip155 : null; if (via === 'wc' && wcProv) provider = wcProv; }); } catch (e) { /* ältere Version */ }
      return appkit;
    });
    loading.catch(() => { loading = null; });
    return loading;
  }
  async function useWC() {
    const k = await loadAppKit().catch(() => { throw Object.assign(new Error('wc'), { user: 'WalletConnect could not be loaded. Please check your connection and try again.' }); });
    if (wcAcc) { set(wcAcc, wcProv || (k.getWalletProvider && k.getWalletProvider()), 'wc'); return; }
    await k.open();
  }

  /* ---- Auswahl-Dialog ---- */
  let dlg = null, waiters = [];
  function settle(ok) { const w = waiters; waiters = []; w.forEach(fn => fn(ok)); }
  subs.add(a => { if (a) { closeDialog(); settle(true); } });
  function closeDialog() { if (dlg) { dlg.remove(); dlg = null; } }
  function dialogMsg(t) { if (dlg) dlg.querySelector('.wpick-msg').textContent = t || ''; }
  function openDialog() {
    const list = injectedList();
    if (!list.length) { useWC().catch(e => { settle(false); alert(e.user || 'The wallet could not connect.'); }); return; }
    closeDialog();
    dlg = document.createElement('div'); dlg.className = 'wpick'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', 'Connect a wallet');
    const box = document.createElement('div'); box.className = 'wpick-box';
    const h = document.createElement('h2'); h.textContent = 'Connect a wallet';
    const x = document.createElement('button'); x.type = 'button'; x.className = 'wpick-x'; x.setAttribute('aria-label', 'Close'); x.textContent = '×';
    x.onclick = () => { closeDialog(); settle(false); };
    const ul = document.createElement('div'); ul.className = 'wallet-picker';
    list.forEach(d => {
      const b = document.createElement('button'); b.type = 'button';
      if (d.info.icon) { const i = document.createElement('img'); i.src = d.info.icon; i.alt = ''; b.append(i); }
      b.append(d.info.name || 'Wallet');
      b.onclick = async () => { dialogMsg('Confirm the connection in your wallet…'); try { await useInjected(d, false); } catch (e) { dialogMsg(e.user || (e.code === 4001 ? 'The connection was cancelled in the wallet.' : 'The wallet could not connect. Please try again.')); } };
      ul.append(b);
    });
    const wc = document.createElement('button'); wc.type = 'button'; wc.className = 'wc';
    wc.innerHTML = '<span class="wc-icon" aria-hidden="true"></span><span>WalletConnect<small>QR code or mobile wallet</small></span>';
    wc.onclick = async () => { closeDialog(); try { await useWC(); } catch (e) { settle(false); alert(e.user || 'WalletConnect could not be loaded.'); } };
    ul.append(wc);
    const msg = document.createElement('p'); msg.className = 'wpick-msg'; msg.setAttribute('role', 'status');
    box.append(x, h, ul, msg); dlg.append(box);
    dlg.addEventListener('click', e => { if (e.target === dlg) { closeDialog(); settle(false); } });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { document.removeEventListener('keydown', esc); closeDialog(); settle(false); } });
    document.body.append(dlg); (ul.querySelector('button') || x).focus();
  }

  /* ---- Kopfzeilen-Knopf (auf jeder Seite gleich) ---- */
  let menu = null;
  function headerBtn() { return document.querySelector('.site-header .header-wallet'); }
  function updateHeader() {
    const b = headerBtn(); if (!b) return;
    const label = b.querySelector('span:last-child');
    b.classList.toggle('is-connected', Boolean(account));
    if (label) label.textContent = account ? short(account) : 'Connect wallet';
    b.setAttribute('aria-label', account ? 'Wallet ' + short(account) : 'Connect wallet');
    if (!account) closeMenu();
  }
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function toggleMenu(b) {
    if (menu) { closeMenu(); return; }
    menu = document.createElement('div'); menu.className = 'wmenu';
    const a = document.createElement('p'); a.className = 'wmenu-addr'; a.textContent = short(account);
    const lions = document.createElement('a'); lions.href = (location.pathname.endsWith('/') || /index\.html$/.test(location.pathname) ? '' : 'index.html') + '#my-lions'; lions.textContent = 'My Lionhearts';
    const raid = document.createElement('a'); raid.href = 'raid.html'; raid.textContent = 'Raid to Earn';
    const off = document.createElement('button'); off.type = 'button'; off.textContent = 'Disconnect';
    off.onclick = () => { api.disconnect(); };
    lions.onclick = raid.onclick = closeMenu;
    menu.append(a, lions, raid, off);
    const r = b.getBoundingClientRect();
    menu.style.top = (r.bottom + 8) + 'px'; menu.style.right = Math.max(12, window.innerWidth - r.right) + 'px';
    document.body.append(menu);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.site-header .header-wallet');
    if (b) { e.preventDefault(); e.stopImmediatePropagation(); if (account) toggleMenu(b); else api.connect(); return; }
    if (menu && !e.target.closest('.wmenu')) closeMenu();
  }, true);
  window.addEventListener('resize', closeMenu);

  /* ---- Öffentliche Schnittstelle ---- */
  const api = {
    get account() { return account; },
    get via() { return via; },
    on(fn) { subs.add(fn); if (account) setTimeout(() => fn(account), 0); return () => subs.delete(fn); },
    /* öffnet die Auswahl; das Promise wird true, sobald eine Wallet verbunden ist */
    connect() {
      if (account) return Promise.resolve(true);
      return new Promise(res => { waiters.push(res); openDialog(); });
    },
    async disconnect() {
      closeMenu();
      if (via === 'wc' && appkit) { try { await appkit.disconnect(); } catch (e) { /* egal */ } }
      store.set(null); set(null);
    },
    /* signiert eine Textnachricht (kostenlos, keine Transaktion) */
    async sign(message) {
      if (!account) throw Object.assign(new Error('noacc'), { user: 'Connect your wallet first.' });
      const p = via === 'wc' ? (wcProv || (appkit && appkit.getWalletProvider && appkit.getWalletProvider())) : provider;
      if (!p) throw Object.assign(new Error('noprov'), { user: 'Reconnect your wallet to sign.' });
      const hex = '0x' + [...new TextEncoder().encode(message)].map(x => x.toString(16).padStart(2, '0')).join('');
      return p.request({ method: 'personal_sign', params: [hex, account] });
    }
  };
  window.CrofamWallet = api;

  /* ---- Verbindung von vorher wiederherstellen (ohne Rückfrage) ---- */
  function restore() {
    const s = store.get(); if (!s) return;
    if (s.via === 'wc') loadAppKit().catch(() => {});      // AppKit stellt die gespeicherte Sitzung selbst wieder her
    else if (s.via === 'inj') {
      setTimeout(() => {   // kurz warten, bis die Browser-Wallets sich gemeldet haben
        const d = injectedList().find(x => (x.info.rdns || x.info.name) === s.id) || injectedList()[0];
        if (d) useInjected(d, true).catch(() => {});
      }, 250);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { updateHeader(); restore(); });
  else { updateHeader(); restore(); }
})();
