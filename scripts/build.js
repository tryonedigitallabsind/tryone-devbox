/* Generates HTML pages, sitemap, manifest, service worker and dist/. No dependencies.
   Usage: node scripts/build.js            (set SITE_URL to your domain before deploying) */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const reg = require('../assets/js/registry.js');

const ROOT = path.join(__dirname, '..');
const SITE = (process.env.SITE_URL || 'https://tryonedigitallabsind.github.io/tryone-devbox').replace(/\/+$/, '');
const REPO = 'https://github.com/tryonedigitallabsind/tryone-devbox';
const COMPANY = 'https://tryonedigitallabsind.com';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const write = (rel, data) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; worker-src 'self' blob:; manifest-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'";

function page({ file, title, description, main, tool = '', scripts = [], home = false }) {
  const root = '../'.repeat(file.split('/').length - 1) || './';
  const url = `${SITE}/${file === 'index.html' ? '' : file}`;
  write(file, `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#101210">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="TRYONE DEVBOX">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/images/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}assets/icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}assets/icons/icon-180.png">
<link rel="manifest" href="${root}manifest.json">
<link rel="stylesheet" href="${root}assets/css/app.css">
<script src="${root}assets/js/theme.js"></script>
</head>
<body data-root="${root}"${tool ? ` data-tool="${tool}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
<header id="topbar"></header>
<div class="layout">
<nav id="sidebar" aria-label="Tools"></nav>
<main id="main" tabindex="-1">
<div class="wrap">
<noscript><p>DevBox needs JavaScript: every tool runs inside your browser.</p></noscript>
${main(root)}
<footer><a class="foot-logo" href="${COMPANY}" rel="noopener"><img class="logo on-dark" src="${root}assets/images/tryone-logo-light.webp" alt="Tryone Digital Labs" width="126" height="72"><img class="logo on-light" src="${root}assets/images/tryone-logo.webp" alt="Tryone Digital Labs" width="126" height="72"></a><span>© 2026 <a href="${COMPANY}" rel="noopener">Tryone Digital Labs</a> · Tryone Open Source Initiative · MIT</span><span><a href="${root}about.html">About</a> · <a href="${root}privacy.html">Privacy</a> · <a href="${REPO}" rel="noopener">GitHub</a></span></footer>
</div>
</main>
</div>
<script src="${root}assets/js/registry.js"></script>
<script src="${root}assets/js/shell.js"></script>
${scripts.map((s) => `<script src="${root}${s}"></script>`).join('\n')}
</body>
</html>
`);
}

const list = (items) => items.map((i) => `<li>${esc(i)}</li>`).join('');

page({
  file: 'index.html',
  title: 'TRYONE DEVBOX — Every Developer’s Toolbox. Free online developer tools',
  description: '25 free browser-based developer tools: JSON, Base64, JWT, UUID, QR, hashes, regex, SQL, XML and more. No signup, no API keys, your data stays in your browser.',
  main: (r) => `<section class="hero">
<div>
<h1>Every Developer’s <em>Toolbox.</em></h1>
<p>25+ powerful developer tools. 100% free. No signup. No API keys. Your data stays in your browser.</p>
<div class="cta"><a class="btn primary" href="#tools">Explore Tools</a><a class="btn" href="${REPO}" rel="noopener">View on GitHub</a></div>
</div>
<ul class="board" aria-label="Open a tool">${reg.tools.map((t) => `<li><a href="${r}${reg.pathOf(t)}" title="${esc(t.name)}" aria-label="${esc(t.name)}">${esc(t.glyph)}</a></li>`).join('')}</ul>
</section>
<section class="section" aria-labelledby="h-fav"><h2 id="h-fav">Favourites</h2><ul class="cards" id="favourites"></ul></section>
<section class="section" aria-labelledby="h-recent"><h2 id="h-recent">Recently used</h2><ul class="cards" id="recent"></ul></section>
<section class="section" aria-labelledby="h-popular"><h2 id="h-popular">Popular tools</h2><ul class="cards" id="popular"></ul></section>
<section class="section" id="tools" aria-labelledby="h-all">
<h2 id="h-all">All tools</h2>
<div class="find"><input type="search" id="home-search" placeholder="Search tools: json, hash, date…" aria-label="Search all tools" autocomplete="off"><span class="muted" id="result-count" aria-live="polite"></span></div>
<div class="find" role="group" aria-label="Filter by category"><button type="button" class="chip" data-filter="all" aria-pressed="true">All</button>${reg.categories.map((c) => `<button type="button" class="chip" data-filter="${c.id}" aria-pressed="false">${esc(c.short)}</button>`).join('')}</div>
<ul class="cards" id="all-tools"></ul>
</section>
<section class="section" aria-labelledby="h-cats"><h2 id="h-cats">Categories</h2>
<ul class="cats">${reg.categories.map((c) => `<li><h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p>${reg.tools.filter((t) => t.category === c.id).map((t) => `<a href="${r}${reg.pathOf(t)}">${esc(t.name)}</a>`).join('')}</li>`).join('')}</ul></section>
<section class="section" aria-labelledby="h-why"><h2 id="h-why">Why Tryone DevBox</h2>
<div class="points">
<div><h3>Nothing to sign up for</h3><p>Open a tool and use it. No account, subscription, API key or paid tier.</p></div>
<div><h3>Works offline</h3><p>Install it as an app from a supported browser. After the first visit the tools keep working without a connection.</p></div>
<div><h3>Small and readable</h3><p>Plain HTML, CSS and JavaScript with no third-party libraries, so you can audit what runs.</p></div>
</div></section>
<section class="section band" aria-labelledby="h-priv"><h2 id="h-priv">Privacy first</h2><p>Your text is processed on your device. The pages block outgoing data connections through their Content Security Policy, use no analytics, and never save what you type.</p><p><a href="${r}privacy.html">Read the privacy policy</a></p></section>
<section class="section band" aria-labelledby="h-oss"><h2 id="h-oss">Open source, MIT licensed</h2><p>DevBox is part of the Tryone Open Source Initiative. Use it, fork it, host your own copy.</p></section>
<section class="section" aria-labelledby="h-contrib"><h2 id="h-contrib">Contribute on GitHub</h2><div class="prose"><p>Found a bug or want a tool? Open an issue or send a pull request.</p><p class="cta"><a class="btn" href="${REPO}/issues" rel="noopener">Report an issue</a><a class="btn" href="${REPO}/blob/main/CONTRIBUTING.md" rel="noopener">Contribution guide</a></p></div></section>`
});

for (const t of reg.tools) {
  const cat = reg.categories.find((c) => c.id === t.category);
  const scripts = [`assets/js/core/${t.category}.js`];
  if (['base64', 'url-encoder', 'html-entities', 'jwt-decoder', 'unicode-converter'].includes(t.id)) scripts.length = 0, scripts.push('assets/js/core/encoding.js');
  if (t.id === 'qr-generator') scripts.push('assets/js/core/qr.js');
  scripts.push('assets/js/workbench.js', `tools/${t.category}/${t.category}.js`);
  page({
    file: reg.pathOf(t), tool: t.id, scripts,
    title: `${t.name} — free, private, in your browser | TRYONE DEVBOX`,
    description: `${t.summary} Free ${t.name} that runs entirely in your browser. No signup, nothing uploaded.`,
    main: () => `<div class="crumbs">${esc(cat.name)}</div>
<div class="tool-head"><div><h1>${esc(t.name)}</h1><p>${esc(t.summary)}</p></div>
<button type="button" class="btn" id="fav-toggle" aria-pressed="false"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.2 5.8.9-4.2 4.1 1 5.7-5.2-2.7-5.2 2.7 1-5.7-4.2-4.1 5.8-.9z"/></svg><span>Favourite</span></button></div>
<div id="workbench"></div>
<div class="help-grid">
<section><h2>How to use</h2><ol>${list(t.steps)}</ol></section>
<section><h2>Limitations</h2><p>${esc(t.limits)}</p></section>
<section><h2>Your data</h2><p>Processed on this device. Nothing you enter is uploaded or saved. <kbd>Ctrl</kbd> <kbd>Enter</kbd> runs the tool.</p></section>
</div>`
  });
}

page({
  file: 'about.html', title: 'About — TRYONE DEVBOX', description: 'About TRYONE DEVBOX, a free open-source developer toolkit by Tryone Digital Labs.',
  main: () => `<div class="prose"><h1>About DevBox</h1>
<p>TRYONE DEVBOX is a free toolkit of ${reg.tools.length} everyday developer utilities that run in the browser.</p>
<p>It is built by <a href="${COMPANY}" rel="noopener">Tryone Digital Labs</a>, Siliguri, as part of the Tryone Open Source Initiative.</p>
<h2>Mission</h2><p>Build the world’s most useful free browser-based developer toolkit.</p>
<h2>How it is built</h2><p>Vanilla JavaScript, HTML and CSS. No frameworks, no third-party runtime libraries, no server.</p>
<h2>Browser support</h2><p>Designed for current Chrome, Edge, Firefox and Safari on Windows, macOS and Linux. Some features, such as clipboard access and installation, differ between browsers.</p>
<h2>Licence</h2><p>MIT. <a href="${REPO}" rel="noopener">Source code on GitHub</a>.</p></div>`
});

page({
  file: 'privacy.html', title: 'Privacy policy — TRYONE DEVBOX', description: 'How TRYONE DEVBOX handles data: processing stays on your device, no analytics, no tracking.',
  main: () => `<div class="prose"><h1>Privacy policy</h1><p>Last updated: 24 December 2026</p>
<h2>What we collect</h2><p>DevBox has no accounts, analytics, advertising or cookies, and the app sends none of your input anywhere.</p>
<h2>Your input</h2><p>Text, files, passwords and tokens are processed in your browser’s memory and are gone when you leave the page. They are not written to browser storage and not logged.</p>
<h2>What is stored on your device</h2><p>Only your theme, favourite tools and recently opened tool names (localStorage). The offline cache holds the app’s own files. Clearing site data removes both.</p>
<h2>Hosting</h2><p>The company that hosts a copy of DevBox may keep standard server logs, such as IP address and pages requested. Those logs never contain what you type into a tool.</p>
<h2>Outside your control and ours</h2><p>Browser extensions, clipboard managers and other software on your device can read what you type or copy. Downloaded files stay on your device until you delete them.</p>
<h2>Links</h2><p>Links to GitHub and other sites are governed by their own policies.</p>
<h2>Contact</h2><p>businessdevelopmentofficer@tryonedigitallabsind.com</p></div>`
});

/* 404 must be self-contained: hosts serve it at any depth. */
const logo404 = 'data:image/webp;base64,' + fs.readFileSync(path.join(ROOT, 'assets/images/tryone-logo-light.webp')).toString('base64');
const style404 = 'img{width:180px;height:auto}body{margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;background:#101210;color:#fff;font:16px/1.6 system-ui,sans-serif}b{display:block;font:800 5rem ui-monospace,monospace;color:#83D161}a{color:#83D161}';
const script404 = "var p=location.pathname.split('/');document.getElementById('home').href=/\\.github\\.io$/.test(location.hostname)?'/'+p[1]+'/':'/';";
const sha = (s) => `'sha256-${crypto.createHash('sha256').update(s).digest('base64')}'`;
write('404.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src ${sha(style404)}; script-src ${sha(script404)}; base-uri 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<link rel="icon" href="data:,">
<title>Page not found — TRYONE DEVBOX</title>
<style>${style404}</style>
</head>
<body>
<main><img src="${logo404}" alt="Tryone Digital Labs" width="320" height="183"><b>404</b><h1>That tool isn’t in the box.</h1><p><a id="home" href="/">Back to TRYONE DEVBOX</a></p></main>
<script>${script404}</script>
</body>
</html>
`);

write('manifest.json', JSON.stringify({
  name: 'TRYONE DEVBOX', short_name: 'DevBox', description: 'Every Developer’s Toolbox. Free, private browser tools.',
  id: './', start_url: './index.html', scope: './', display: 'standalone', background_color: '#101210', theme_color: '#101210',
  icons: [
    { src: 'assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'assets/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'assets/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
}, null, 2) + '\n');

const pages = ['index.html', 'about.html', 'privacy.html', ...reg.tools.map(reg.pathOf)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${SITE}/${p === 'index.html' ? '' : p}</loc></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);

/* Security headers for hosts that support them (Netlify / Cloudflare Pages, and Apache / LiteSpeed). */
const headerCsp = CSP.replace("connect-src 'none'", "connect-src 'self'") + "; frame-ancestors 'none'";
write('_headers', `/*\n  Content-Security-Policy: ${headerCsp.replace("script-src 'self'", `script-src 'self' ${sha(script404)}`).replace("style-src 'self'", `style-src 'self' ${sha(style404)}`)}\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n`);
write('.htaccess', `ErrorDocument 404 /404.html\n<IfModule mod_headers.c>\n  Header set X-Content-Type-Options "nosniff"\n  Header set Referrer-Policy "no-referrer"\n  Header set Content-Security-Policy "frame-ancestors 'none'"\n  <FilesMatch "sw\\.js$">\n    Header set Cache-Control "no-cache"\n  </FilesMatch>\n</IfModule>\n`);

const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const assets = [...pages, '404.html', 'manifest.json', ...walk('assets').filter((f) => !f.endsWith('og.png')), ...walk('tools').filter((f) => f.endsWith('.js'))].sort();
const hash = crypto.createHash('sha256');
assets.forEach((a) => hash.update(a).update(/\.(png|webp)$/.test(a) ? fs.readFileSync(path.join(ROOT, a)) : fs.readFileSync(path.join(ROOT, a), 'utf8').replace(/\r\n/g, '\n')));
const version = hash.digest('hex').slice(0, 12);
write('sw.js', `/* Generated by scripts/build.js — do not edit. */
'use strict';
const CACHE = 'devbox-${version}';
const ASSETS = ${JSON.stringify(assets, null, 1)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(ASSETS.map((a) => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('devbox-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname === new URL('./', self.location).pathname) url.pathname += 'index.html';
  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(url.href, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); } catch (e) {
      if (req.mode === 'navigate') { const nf = await cache.match('404.html'); if (nf) return nf; }
      return Response.error();
    }
  }));
});
`);

/* Production build: only what a web host needs. */
fs.rmSync(path.join(ROOT, 'dist'), { recursive: true, force: true });
for (const f of [...assets, 'assets/images/og.png', 'sw.js', 'robots.txt', 'sitemap.xml', '_headers', '.htaccess', 'LICENSE']) {
  if (!fs.existsSync(path.join(ROOT, f))) continue;
  const to = path.join(ROOT, 'dist', f);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(ROOT, f), to);
}
console.log(`Built ${pages.length + 1} pages, cache ${version}, dist/ ready. Site URL: ${SITE}`);
