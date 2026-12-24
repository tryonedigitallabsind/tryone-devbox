/* App shell: preferences, sidebar, command search, shortcuts, home lists. Stores preferences only, never tool input. */
(function () {
  'use strict';
  const reg = window.DevBoxRegistry;
  const rootPath = document.body.dataset.root || './';
  const KEY = 'devbox.prefs';
  const ids = new Set(reg.tools.map((t) => t.id));

  let prefs = { theme: 'dark', fav: [], recent: [] };
  function load() {
    try {
      const p = JSON.parse(localStorage.getItem(KEY) || '{}');
      prefs = {
        theme: p.theme === 'light' ? 'light' : 'dark',
        fav: Array.isArray(p.fav) ? p.fav.filter((x) => ids.has(x)) : [],
        recent: Array.isArray(p.recent) ? p.recent.filter((x) => ids.has(x)).slice(0, 6) : []
      };
    } catch (e) { /* corrupted or blocked storage: keep defaults */ }
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* private mode */ } };
  load();

  /* ---- tiny DOM helper (text is always set as text, never HTML) ---- */
  function h(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'class') n.className = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) n.append(c);
    return n;
  }
  const PATHS = {
    search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
    star: 'M12 3.6l2.6 5.2 5.8.9-4.2 4.1 1 5.7-5.2-2.7-5.2 2.7 1-5.7-4.2-4.1 5.8-.9z',
    moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
    menu: 'M4 7h16M4 12h16M4 17h16',
    keys: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M8 14h8'
  };
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'icon');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', PATHS[name]); svg.append(p);
    return svg;
  }
  const href = (t) => rootPath + reg.pathOf(t);
  const current = document.body.dataset.tool || '';

  function search(q) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return reg.tools.map((t) => {
      const name = t.name.toLowerCase(), hay = `${name} ${t.summary} ${t.keywords} ${t.category}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return null;
      return { t, score: words.reduce((s, w) => s + (name.startsWith(w) ? 3 : name.includes(w) ? 2 : 0), 0) };
    }).filter(Boolean).sort((a, b) => b.score - a.score).map((x) => x.t);
  }

  const card = (t) => {
    const fav = prefs.fav.includes(t.id);
    return h('li', { class: 'card', 'data-tool-card': t.id },
      h('a', { href: href(t) }, h('span', { class: 'glyph', 'aria-hidden': 'true' }, t.glyph), h('span', { class: 'card-text' }, h('strong', {}, t.name), h('span', {}, t.summary))),
      h('button', { class: 'fav', type: 'button', 'aria-pressed': String(fav), 'aria-label': `${fav ? 'Remove' : 'Add'} ${t.name} ${fav ? 'from' : 'to'} favourites`, onclick: () => toggleFav(t.id) }, icon('star')));
  };

  function toggleFav(id) {
    load();
    prefs.fav = prefs.fav.includes(id) ? prefs.fav.filter((x) => x !== id) : [...prefs.fav, id];
    save(); renderDynamic();
    const again = document.querySelector(`[data-tool-card="${id}"] .fav`);
    if (again) again.focus();
  }

  let filter = 'all';
  function renderDynamic() {
    const fill = (sel, list, empty) => {
      const box = document.querySelector(sel);
      if (!box) return;
      box.replaceChildren(...(list.length ? list.map(card) : [h('li', { class: 'empty' }, empty)]));
    };
    fill('#favourites', prefs.fav.map(reg.byId), 'Star any tool to pin it here.');
    fill('#recent', prefs.recent.map(reg.byId), 'Tools you open will show up here.');
    fill('#popular', reg.tools.filter((t) => t.popular), '');
    const q = (document.querySelector('#home-search') || {}).value || '';
    const found = search(q).filter((t) => filter === 'all' || t.category === filter);
    fill('#all-tools', found, 'No tool matches. Try “json”, “hash” or “date”.');
    const n = document.querySelector('#result-count');
    if (n) n.textContent = `${found.length} of ${reg.tools.length} tools`;
    const fb = document.querySelector('#fav-toggle');
    if (fb && current) {
      const on = prefs.fav.includes(current);
      fb.setAttribute('aria-pressed', String(on));
      fb.querySelector('span').textContent = on ? 'Favourited' : 'Favourite';
    }
  }

  function setTheme(t) {
    load(); prefs.theme = t; save();
    document.documentElement.setAttribute('data-theme', t);
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'light' ? '#f4f6f2' : '#101210');
  }
  const flipTheme = () => setTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light');

  function buildHeader() {
    const header = document.querySelector('#topbar');
    header.append(
      h('button', { class: 'btn icon-btn menu-btn', type: 'button', 'aria-label': 'Toggle navigation', 'aria-expanded': 'false', 'aria-controls': 'sidebar', onclick: () => toggleNav() }, icon('menu')),
      h('a', { class: 'brand', href: rootPath + 'index.html' }, h('img', { class: 'logo on-dark', src: rootPath + 'assets/images/tryone-logo-light.webp', alt: 'Tryone Digital Labs', width: '91', height: '52' }), h('img', { class: 'logo on-light', src: rootPath + 'assets/images/tryone-logo.webp', alt: 'Tryone Digital Labs', width: '91', height: '52' }), h('span', {}, h('b', {}, 'DEVBOX'))),
      h('button', { class: 'search-trigger', type: 'button', onclick: openPalette, 'aria-label': 'Search all tools' }, icon('search'), h('span', {}, 'Search tools'), h('kbd', {}, '/')),
      h('button', { class: 'btn icon-btn', type: 'button', 'aria-label': 'Keyboard shortcuts', onclick: openHelp }, icon('keys')),
      h('button', { class: 'btn icon-btn', id: 'theme-toggle', type: 'button', 'aria-label': 'Switch light or dark theme', onclick: flipTheme }, icon('moon'))
    );
  }
  function buildSidebar() {
    const nav = document.querySelector('#sidebar');
    nav.append(h('a', { class: 'side-home', href: rootPath + 'index.html' }, 'Home'));
    for (const c of reg.categories) {
      nav.append(h('h2', {}, c.name), h('ul', {}, reg.tools.filter((t) => t.category === c.id).map((t) =>
        h('li', {}, h('a', { href: href(t), 'aria-current': t.id === current ? 'page' : null }, h('span', { class: 'mini', 'aria-hidden': 'true' }, t.glyph), t.name)))));
    }
    nav.append(h('ul', { class: 'side-foot' }, h('li', {}, h('a', { href: rootPath + 'about.html' }, 'About')), h('li', {}, h('a', { href: rootPath + 'privacy.html' }, 'Privacy'))));
    const cur = nav.querySelector('[aria-current]');
    if (cur) nav.scrollTop = cur.offsetTop - nav.clientHeight / 2;
  }
  function toggleNav(force) {
    const open = document.body.classList.toggle('nav-open', force);
    document.querySelector('.menu-btn').setAttribute('aria-expanded', String(open));
  }

  /* ---- command palette and help, using native <dialog> (focus trap + Esc built in) ---- */
  let palette, help;
  function openPalette() {
    if (!palette) {
      const input = h('input', { type: 'search', placeholder: 'Search 25 tools…', 'aria-label': 'Search tools', autocomplete: 'off' });
      const list = h('ul', { class: 'palette-list' });
      let sel = 0;
      const draw = () => {
        const found = search(input.value);
        sel = Math.max(0, Math.min(sel, found.length - 1));
        list.replaceChildren(...(found.length ? found.map((t, i) => h('li', {}, h('a', { href: href(t), class: i === sel ? 'sel' : '' }, h('span', { class: 'mini', 'aria-hidden': 'true' }, t.glyph), t.name))) : [h('li', { class: 'empty' }, 'No matching tool.')]));
        const s = list.querySelector('.sel'); if (s) s.scrollIntoView({ block: 'nearest' });
      };
      input.addEventListener('input', () => { sel = 0; draw(); });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { sel++; draw(); e.preventDefault(); }
        if (e.key === 'ArrowUp') { sel--; draw(); e.preventDefault(); }
        if (e.key === 'Enter') { const a = list.querySelector('.sel'); if (a) a.click(); e.preventDefault(); }
      });
      palette = h('dialog', { class: 'palette', 'aria-label': 'Search tools', onclick: (e) => { if (e.target === palette) palette.close(); } }, input, list);
      palette.reset = () => { input.value = ''; sel = 0; draw(); };
      document.body.append(palette);
    }
    if (palette.open) return;
    palette.reset(); palette.showModal(); palette.querySelector('input').focus();
  }
  function openHelp() {
    if (!help) {
      const rows = [['/ or Ctrl+K', 'Search tools'], ['Ctrl+Enter', 'Run the main action'], ['Ctrl+Shift+C', 'Copy output'], ['Alt+L', 'Clear the tool'], ['Alt+F', 'Favourite this tool'], ['Alt+T', 'Switch theme'], ['?', 'Show shortcuts'], ['Esc', 'Close dialogs']];
      help = h('dialog', { class: 'help', 'aria-labelledby': 'help-title' }, h('h2', { id: 'help-title' }, 'Keyboard shortcuts'),
        h('dl', {}, rows.map(([k, v]) => h('div', {}, h('dt', {}, h('kbd', {}, k)), h('dd', {}, v)))), h('p', {}, 'On macOS use ⌘ in place of Ctrl.'),
        h('button', { class: 'btn primary', type: 'button', onclick: () => help.close() }, 'Close'));
      document.body.append(help);
    }
    if (!help.open) help.showModal();
  }

  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
    else if (!typing && !mod && !e.altKey && e.key === '/') { e.preventDefault(); openPalette(); }
    else if (!typing && !mod && e.key === '?') { e.preventDefault(); openHelp(); }
    else if (e.altKey && !mod && e.code === 'KeyT') { e.preventDefault(); flipTheme(); }
    else if (e.altKey && !mod && e.code === 'KeyF' && current) { e.preventDefault(); toggleFav(current); }
    else if (e.key === 'Escape') toggleNav(false);
  });

  buildHeader();
  buildSidebar();
  if (current && ids.has(current)) {
    load();
    prefs.recent = [current, ...prefs.recent.filter((x) => x !== current)].slice(0, 6);
    save();
    document.querySelector('#fav-toggle').addEventListener('click', () => toggleFav(current));
  }
  const hs = document.querySelector('#home-search');
  if (hs) hs.addEventListener('input', renderDynamic);
  document.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderDynamic();
  }));
  renderDynamic();
  window.addEventListener('pageshow', () => { load(); document.documentElement.setAttribute('data-theme', prefs.theme); renderDynamic(); });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register(rootPath + 'sw.js').catch(() => { /* offline support unavailable */ }));
  }
  window.DevBox = { h, icon, openPalette };
})();
