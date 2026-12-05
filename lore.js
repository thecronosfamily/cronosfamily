/* Lionhearts Lore "The Shattered Heart": lädt die freigegebenen Kapitel vom Vote-Server.
 * Noch nicht erschienene Kapitel liefert der Server gar nicht aus (kein Text, kein Titel, kein Bild). */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const API = window.CROFAM_VOTE_API || 'https://crofam-votes.thecronosfamily.workers.dev';

  /* Menü und Jahr wie auf den anderen Seiten */
  const toggle = $('.menu-toggle'), nav = $('#primary-nav');
  function closeMenu() { nav.classList.remove('is-open'); toggle.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); }
  toggle.addEventListener('click', () => { const o = nav.classList.toggle('is-open'); toggle.classList.toggle('is-open', o); toggle.setAttribute('aria-expanded', String(o)); });
  document.addEventListener('click', e => { if (!e.target.closest('.site-header')) closeMenu(); });
  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  /* *kursiv* aus dem Text als <em>, alles andere als reiner Text (kein HTML aus den Daten) */
  function para(text) {
    const p = el('p');
    text.split(/(\*[^*]+\*)/).forEach(part => {
      if (/^\*[^*]+\*$/.test(part)) p.append(el('em', '', part.slice(1, -1)));
      else if (part) p.append(document.createTextNode(part));
    });
    return p;
  }
  function left(ms) {
    if (ms <= 0) return 'any moment';
    const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    return d ? `${d}d ${h}h ${m}m` : h ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`;
  }
  const when = ms => new Date(ms).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  let data = null, timer = null;

  function chapterEl(c, isNew) {
    const art = el('article', 'lore-ch'); art.id = 'chapter-' + c.n;
    if (c.book) {
      const b = el('header', 'lore-book');
      b.append(el('h2', 'gold-text', c.book.title), para('*' + c.book.intro + '*'));
      art.append(b);
    }
    const wide = c.w / c.h > 1.3;
    const fig = el('figure', 'lore-fig' + (wide ? ' is-wide' : ''));
    const img = el('img'); img.src = c.img; img.width = c.w; img.height = c.h; img.loading = c.n <= 2 ? 'eager' : 'lazy';
    img.alt = `Illustration for chapter ${c.n}: ${c.title}`;
    fig.append(img);
    const head = el('div', 'lore-head');
    const kick = el('p', 'lore-kick', 'Chapter ' + c.n);
    if (isNew) kick.append(el('span', 'lore-new', 'New'));
    head.append(kick, el('h2', '', c.title));
    if (c.kingdom) head.append(el('p', 'lore-kingdom', c.kingdom));
    const body = el('div', 'lore-body');
    body.append(fig, head);
    c.paras.forEach(t => body.append(para(t)));
    art.append(body);
    return art;
  }

  function lockedEl(next) {
    const box = el('div', 'lore-next');
    box.append(el('p', 'lore-kick', 'Chapter ' + next.n));
    box.append(el('h2', '', 'The story continues…'));
    const t = el('p', 'lore-count'); t.dataset.at = next.releaseAt; box.append(t);
    box.append(el('p', 'lore-sub', 'Unlocks ' + when(next.releaseAt) + ' (your time). Follow @TheCronosFamily on X so you do not miss it.'));
    return box;
  }

  function endEl() {
    const box = el('div', 'lore-end'); box.id = 'the-end';
    box.append(el('span', 'lore-end-rule'), el('h2', 'gold-text', 'The End'), el('span', 'lore-end-rule'));
    box.append(el('p', 'lore-sub', 'The Shattered Heart · A Lionhearts Lore'));
    return box;
  }

  function render() {
    const list = $('#lore-chapters'), toc = $('#lore-toc');
    list.replaceChildren(); toc.replaceChildren();
    const ch = data.chapters, now = data.now, newest = ch[ch.length - 1];
    ch.forEach(c => {
      const isNew = c === newest && now - c.releaseAt < 2 * 864e5;
      list.append(chapterEl(c, isNew));
      const a = el('a', 'lore-toc-item'); a.href = '#chapter-' + c.n;
      const im = el('img'); im.src = c.img; im.alt = ''; im.loading = 'lazy';
      const tx = el('span'); tx.append(el('b', '', String(c.n)), el('span', '', c.title));
      a.append(im, tx); if (isNew) a.classList.add('is-new');
      toc.append(a);
    });
    if (data.next) {
      list.append(lockedEl(data.next));
      const a = el('a', 'lore-toc-item is-locked'); a.href = '#chapter-next';
      const tx = el('span'); tx.append(el('b', '', String(data.next.n)), el('span', 'lore-toc-count'));
      tx.lastChild.dataset.at = data.next.releaseAt;
      a.append(el('i', '', '🔒'), tx); toc.append(a);
      list.lastChild.id = 'chapter-next';
    } else if (data.end) {
      list.append(endEl());
    }
    tick();
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView(), 50); }
  }

  function tick() {
    document.querySelectorAll('[data-at]').forEach(t => {
      const ms = Number(t.dataset.at) - Date.now();
      t.textContent = t.classList.contains('lore-toc-count') ? (ms > 0 ? 'in ' + left(ms) : 'soon') : (ms > 0 ? 'Unlocks in ' + left(ms) : 'Unlocking now…');
      if (ms <= 0 && !t.dataset.reloading) { t.dataset.reloading = '1'; setTimeout(load, 5000 + Math.random() * 5000); }
    });
  }

  async function load() {
    try {
      const r = await fetch(API + '/lore', { cache: 'no-store' });
      const j = await r.json();
      if (!j.ok) throw new Error('bad');
      data = j; render();
    } catch (e) {
      if (!data) $('#lore-chapters').replaceChildren(el('p', 'lore-msg', 'The story could not be loaded right now. Please try again in a moment.'));
    }
  }

  load();
  timer = setInterval(tick, 1000);
})();
