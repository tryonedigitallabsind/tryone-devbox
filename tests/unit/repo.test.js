'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const reg = require('../../assets/js/registry.js');
const root = path.join(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('25 tools, each with a page, instructions, limits and a UI spec', () => {
  assert.equal(reg.tools.length, 25);
  assert.equal(new Set(reg.tools.map((t) => t.id)).size, 25);
  for (const t of reg.tools) {
    assert.ok(fs.existsSync(path.join(root, reg.pathOf(t))), t.id);
    assert.ok(t.steps.length && t.limits && t.summary);
    assert.match(read(`tools/${t.category}/${t.category}.js`), new RegExp(`(['"]?)${t.id}\\1:`), t.id);
  }
});
test('no network APIs, eval or HTML injection in shipped code', () => {
  const files = ['assets/js/shell.js', 'assets/js/workbench.js', 'assets/js/registry.js', ...fs.readdirSync(path.join(root, 'assets/js/core')).map((f) => 'assets/js/core/' + f), ...reg.categories.map((c) => `tools/${c.id}/${c.id}.js`)];
  for (const f of files) assert.doesNotMatch(read(f), /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\beval\(|new Function|innerHTML|outerHTML|insertAdjacentHTML|document\.write|console\.log/, f);
});
test('service worker precaches every page and script; CSP present everywhere', () => {
  const sw = read('sw.js');
  for (const t of reg.tools) assert.ok(sw.includes(`"${reg.pathOf(t)}"`) && sw.includes(`"tools/${t.category}/${t.category}.js"`));
  for (const f of ['index.html', 'about.html', 'privacy.html', '404.html', ...reg.tools.map(reg.pathOf)]) {
    assert.match(read(f), /Content-Security-Policy/, f);
    assert.doesNotMatch(read(f), /<script[^>]+src="https?:/, f);
  }
});
test('every local link and asset reference resolves', () => {
  for (const f of ['index.html', 'about.html', 'privacy.html', ...reg.tools.map(reg.pathOf)]) {
    for (const [, url] of read(f).matchAll(/(?:href|src)="(?!https?:|#|mailto:)([^"]+)"/g)) assert.ok(fs.existsSync(path.join(root, path.dirname(f), url)), `${f} -> ${url}`);
  }
});
