/* Browser tests: every tool, errors, copy, download, mobile layout, offline, file://.
   Env: BROWSER=chromium|firefox|webkit, CHROME_PATH (optional), SCREENSHOTS=1 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const pw = require('playwright');
const serve = require('../../scripts/serve.js');
const reg = require('../../assets/js/registry.js');

const ROOT = path.join(__dirname, '../..');
const ENGINE = process.env.BROWSER || 'chromium';
const results = [];
let problems = [];

async function check(name, fn) {
  problems = [];
  try {
    await fn();
    assert.deepEqual(problems, [], 'console/page errors');
    results.push([true, name]);
  } catch (e) { results.push([false, name, e.message.split('\n').slice(0, 6).join(' | ')]); }
}
function watch(page) {
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
}
const status = (p) => p.locator('#status');
const kind = async (p, k) => p.waitForFunction((x) => document.querySelector('#status').dataset.kind === x, k, { timeout: 8000 });
const out = (p) => p.locator('#output').inputValue();

// Input that must produce an error for each tool (null selector => option field).
const BAD = {
  'json-formatter': ['#input', '{a:1}'], 'json-validator': ['#input', '[1,]'], 'json-minifier': ['#input', '{'], 'json-to-csv': ['#input', '[1,2]'], 'json-tree': ['#input', 'nope'],
  base64: ['#input', '!!!', 'decode'], 'url-encoder': ['#input', '%zz', 'decode'], 'html-entities': ['#input', ''], 'jwt-decoder': ['#input', 'abc.def'], 'unicode-converter': ['#input', 'U+ZZ', 'from'],
  'uuid-generator': ['#opt-count', '0'], 'password-generator': ['#opt-length', '3'], 'qr-generator': ['#input', ''], 'hash-generator': ['#input', ''], 'random-number': ['#opt-count', '-1'],
  'word-counter': ['#input', ''], 'case-converter': ['#input', ''], 'text-diff': ['#input', ''], 'lorem-ipsum': ['#opt-count', '9999'], 'markdown-editor': ['#input', ''],
  'regex-tester': ['#opt-pattern', '('], 'timestamp-converter': ['#input', 'yesterday'], 'css-formatter': ['#input', 'a{'], 'sql-formatter': ['#input', "select 'x"], 'xml-formatter': ['#input', '<a><b></a>']
};

(async () => {
  const server = await serve(ROOT, 0);
  const base = `http://localhost:${server.address().port}/`;
  const browser = await pw[ENGINE].launch(ENGINE === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const perms = ENGINE === 'chromium' ? { permissions: ['clipboard-read', 'clipboard-write'] } : {};
  const context = await browser.newContext({ acceptDownloads: true, serviceWorkers: 'block', ...perms });
  const page = await context.newPage();
  watch(page);
  const external = [];
  context.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(base)) external.push(r.url()); });

  for (const t of reg.tools) {
    await check(`${t.id}: example succeeds, copy + download work`, async () => {
      await page.goto(base + reg.pathOf(t));
      await page.click('#example');
      await kind(page, t.id === 'jwt-decoder' ? 'info' : 'ok');
      const nodeOutput = await page.locator('#output-node').count();
      if (!nodeOutput) assert.ok((await out(page)).length > 0, 'empty output');
      else assert.ok(await page.locator('#output-node > *').count(), 'empty output node');
      if (ENGINE === 'chromium' && await page.locator('#copy').isEnabled()) {
        await page.click('#copy');
        await page.waitForFunction(() => /Copied/.test(document.querySelector('#status').textContent));
        const clip = await page.evaluate(() => navigator.clipboard.readText());
        assert.ok(clip.length > 0);
        if (!nodeOutput) assert.equal(clip.replace(/\r\n/g, '\n'), await out(page));
        await page.click('#example'); await page.waitForSelector('.downloads button, #copy:enabled');
      }
      const buttons = page.locator('.downloads button');
      for (let i = 0; i < await buttons.count(); i++) {
        const [dl] = await Promise.all([page.waitForEvent('download'), buttons.nth(i).click()]);
        assert.ok(fs.statSync(await dl.path()).size > 0, 'empty download');
      }
    });
    await check(`${t.id}: bad input shows an error and no result; clear and reset`, async () => {
      await page.goto(base + reg.pathOf(t));
      await page.click('#example');
      await page.waitForFunction(() => document.querySelector('#status').textContent !== '');
      const [sel, value, action] = BAD[t.id];
      if (t.id === 'html-entities' || value === '') { await page.fill(sel, ''); if (t.id === 'text-diff') await page.fill('#input2', ''); } else await page.fill(sel, value);
      await page.click(action ? `[data-action="${action}"]` : '.actions [data-action] >> nth=0');
      await kind(page, 'error');
      assert.ok(await page.locator('#copy').isDisabled(), 'copy still enabled');
      assert.equal(await page.locator('.downloads button').count(), 0);
      if (await page.locator('#output').count()) assert.equal(await out(page), '');
      else assert.equal(await page.locator('#output-node > *').count(), 0);
      await page.click('#clear');
      if (await page.locator('#input').count()) assert.equal(await page.inputValue('#input'), '');
      await page.click('#reset');
      assert.match(await status(page).textContent(), /Reset/);
    });
    await check(`${t.id}: no horizontal overflow on a 360px phone`, async () => {
      await page.setViewportSize({ width: 360, height: 760 });
      await page.goto(base + reg.pathOf(t));
      await page.click('#example');
      await page.waitForFunction(() => document.querySelector('#status').textContent !== '');
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      await page.setViewportSize({ width: 1280, height: 800 });
      assert.ok(over <= 0, `overflows by ${over}px`);
    });
  }

  await check('large and unicode input in the UI', async () => {
    await page.goto(base + 'tools/json/json-formatter.html');
    await page.fill('#input', JSON.stringify(Array.from({ length: 5000 }, (_, i) => ({ i, s: 'नमस्ते 🚀 <script>' }))));
    await page.click('[data-action="format"]');
    await kind(page, 'ok');
    assert.ok((await out(page)).includes('नमस्ते 🚀 <script>'));
  });
  await check('untrusted markup is never injected', async () => {
    let dialogs = 0;
    page.once('dialog', (d) => { dialogs++; d.dismiss(); });
    await page.goto(base + 'tools/text/markdown-editor.html');
    await page.fill('#input', '<img src=x onerror=alert(1)> [x](javascript:alert(1))');
    await page.click('[data-action="preview"]');
    await kind(page, 'ok');
    assert.equal(await page.locator('.markdown img, .markdown a').count(), 0);
    assert.equal(dialogs, 0);
  });
  await check('runaway regex is stopped', async () => {
    await page.goto(base + 'tools/developer/regex-tester.html');
    await page.fill('#opt-pattern', '^(a+)+$');
    await page.fill('#input', 'a'.repeat(40) + '!');
    await page.click('[data-action="test"]');
    // V8 and SpiderMonkey keep backtracking (our 2 s limit fires); JavaScriptCore gives up by itself.
    await page.waitForFunction(() => document.querySelector('#status').textContent !== '', null, { timeout: 8000 });
    assert.match(await status(page).textContent(), ENGINE === 'webkit' ? /2 seconds|matched nothing/ : /2 seconds/);
  });
  await check('file encode (base64)', async () => {
    await page.goto(base + 'tools/encoding/base64.html');
    await page.setInputFiles('#file', { name: 'a.bin', mimeType: 'application/octet-stream', buffer: Buffer.from([0, 255, 16]) });
    await kind(page, 'ok');
    assert.equal(await out(page), 'AP8Q');
  });
  await check('search, filters, favourites, recent, theme persist; input is never stored', async () => {
    await page.goto(base);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.fill('#home-search', 'hash');
    assert.equal(await page.locator('#all-tools .card').count(), 1);
    await page.fill('#home-search', '');
    await page.click('[data-filter="json"]');
    assert.equal(await page.locator('#all-tools .card').count(), 5);
    await page.click('#popular [data-tool-card="base64"] .fav');
    assert.equal(await page.locator('#favourites .card').count(), 1);
    await page.click('#theme-toggle');
    await page.goto(base + 'tools/encoding/jwt-decoder.html');
    await page.fill('#input', 'super-secret-token-value');
    await page.click('[data-action="decode"]');
    await page.goto(base);
    assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
    assert.equal(await page.locator('#favourites .card').count(), 1);
    assert.equal(await page.locator('#recent .card').count(), 1);
    const store = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]));
    assert.ok(!store.includes('super-secret'));
    await page.click('#theme-toggle');
  });
  await check('keyboard: / opens search, Enter navigates, Ctrl+Enter runs, ? shows help', async () => {
    await page.goto(base);
    await page.keyboard.press('/');
    await page.keyboard.type('uuid');
    await page.keyboard.press('Enter');
    await page.waitForURL(/uuid-generator/);
    await page.goto(base + 'tools/json/json-minifier.html');
    await page.fill('#input', '[ 1 ]');
    await page.keyboard.press('Control+Enter');
    await kind(page, 'ok');
    assert.equal(await out(page), '[1]');
    await page.locator('body').click({ position: { x: 600, y: 90 } });
    await page.keyboard.press('?');
    assert.ok(await page.locator('dialog.help[open]').count());
  });
  await check('mobile: home has no overflow and the menu opens', async () => {
    await page.setViewportSize({ width: 360, height: 760 });
    await page.goto(base);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await page.click('.menu-btn');
    await page.locator('#sidebar').getByText('JSON Validator').click();
    await page.waitForURL(/json-validator/);
    await page.setViewportSize({ width: 1280, height: 800 });
  });
  await check('about, privacy, 404', async () => {
    for (const f of ['about.html', 'privacy.html']) { await page.goto(base + f); assert.ok(await page.locator('h1').count()); }
    const res = await page.goto(base + 'no/such/page');
    assert.equal(res.status(), 404);
    assert.match(await page.textContent('h1'), /isn’t in the box/);
    problems = problems.filter((m) => !/404/.test(m));
  });
  await check('no requests to any other server', async () => assert.deepEqual(external, []));

  if (ENGINE !== 'webkit') {
    await check('opening index.html straight from disk (file://) works', async () => {
      await page.goto(pathToFileURL(path.join(ROOT, 'index.html')).href);
      assert.equal(await page.locator('#all-tools .card').count(), 25);
      for (const [f, expect] of [['tools/generators/hash-generator.html', 'ok'], ['tools/developer/regex-tester.html', 'ok'], ['tools/generators/qr-generator.html', 'ok']]) {
        await page.goto(pathToFileURL(path.join(ROOT, f)).href);
        await page.click('#example');
        await kind(page, expect);
      }
    });
  }

  await check('offline: service worker serves every tool with the network off', async () => {
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    watch(p);
    const dist = await serve(path.join(ROOT, 'dist'), 0);
    const url = `http://localhost:${dist.address().port}/`;
    await p.goto(url);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    dist.closeAllConnections();
    await new Promise((r) => dist.close(r));
    // Playwright's WebKit offline emulation also blocks the service worker; the stopped server is the real test there.
    if (ENGINE !== 'webkit') await ctx.setOffline(true);
    await p.goto(url);
    for (const t of reg.tools) {
      await p.goto(url + reg.pathOf(t));
      await p.click('#example');
      await p.waitForFunction(() => ['ok', 'info'].includes(document.querySelector('#status').dataset.kind), null, { timeout: 8000 });
    }
    await ctx.close();
  });

  if (process.env.SCREENSHOTS) {
    const shot = async (file, name, { width = 1280, height = 800, example = false } = {}) => {
      await page.setViewportSize({ width, height });
      await page.goto(base + file);
      if (example) { await page.click('#example'); await page.waitForFunction(() => document.querySelector('#status').textContent !== ''); }
      await page.screenshot({ path: path.join(ROOT, 'screenshots', name) });
    };
    await page.goto(base); await page.evaluate(() => localStorage.clear());
    await shot('index.html', 'home.png');
    await shot('tools/developer/sql-formatter.html', 'sql-formatter.png', { example: true });
    await shot('tools/generators/qr-generator.html', 'qr-generator.png', { example: true });
    await shot('index.html', 'mobile-home.png', { width: 390, height: 844 });
    await page.goto(base); await page.evaluate(() => localStorage.setItem('devbox.prefs', '{"theme":"light"}'));
    await shot('tools/text/markdown-editor.html', 'markdown-light.png', { example: true });
  }

  await browser.close();
  server.close();
  const failed = results.filter((r) => !r[0]);
  failed.forEach((r) => console.log(`FAIL  ${r[1]}\n      ${r[2]}`));
  console.log(`\n${ENGINE}: ${results.length - failed.length} passed, ${failed.length} failed, ${results.length} total`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
