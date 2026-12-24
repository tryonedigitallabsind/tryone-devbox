'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const E = require('../../assets/js/core/encoding.js');
const uni = 'Hello नमस्ते 👋 <&"\'> \n\t';

test('base64: round trip, url-safe, binary, invalid, empty, large', () => {
  assert.equal(E.base64Encode('hello'), 'aGVsbG8=');
  assert.equal(E.base64Encode(uni), Buffer.from(uni).toString('base64'));
  assert.equal(E.base64Decode(E.base64Encode(uni)).text, uni);
  assert.equal(E.base64Encode('>>>???', true), Buffer.from('>>>???').toString('base64url'));
  assert.equal(E.base64Decode('aGVsbG8').text, 'hello');
  assert.equal(E.base64Decode('/w==').text, null);
  for (const bad of ['', '!!!', 'a', 'abc==', 'ab=c', '====']) assert.throws(() => E.base64Decode(bad), Error, bad);
  assert.throws(() => E.base64Encode('\ud800'), /surrogate/);
  const big = 'x'.repeat(1_000_000);
  assert.equal(E.base64Decode(E.base64Encode(big)).text, big);
});
test('url encoder/decoder', () => {
  assert.equal(E.urlEncode('a b&c=d/é'), 'a%20b%26c%3Dd%2F%C3%A9');
  assert.equal(E.urlEncode('a b', { plus: true }), 'a+b');
  assert.equal(E.urlDecode('a+b%20c', { plus: true }), 'a b c');
  assert.equal(E.urlEncode('https://x.in/a b?q=1&r=%20', { mode: 'full' }), 'https://x.in/a%20b?q=1&r=%20');
  assert.equal(E.urlDecode(E.urlEncode(uni)), uni);
  for (const bad of ['', '%', '%zz', '%E0%A4']) assert.throws(() => E.urlDecode(bad), Error, bad);
  assert.throws(() => E.urlEncode(''));
});
test('html entities', () => {
  assert.equal(E.htmlEncode('<a href="x">\'&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  assert.equal(E.htmlEncode('é🚀', true), '&#xE9;&#x1F680;');
  assert.equal(E.htmlDecode('&lt;b&gt; &amp;amp; &copy; &#128640; &#x41; &unknown; &'), '<b> &amp; © 🚀 A &unknown; &');
  assert.equal(E.htmlDecode('&#0; &#xD800;'), '\ufffd \ufffd');
  assert.equal(E.htmlDecode(E.htmlEncode(uni, true)), uni);
  assert.throws(() => E.htmlEncode(''));
  assert.throws(() => E.htmlDecode(''));
});
test('jwt decoder', () => {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const t = `${b({ alg: 'HS256' })}.${b({ name: 'आशा', exp: 100 })}.sig`;
  const r = E.jwtDecode('Bearer ' + t);
  assert.equal(r.payload.name, 'आशा');
  assert.ok(r.notes.includes('Status: EXPIRED'));
  assert.ok(E.jwtDecode(`${b({ alg: 'none' })}.${b({})}.`).notes.some((n) => n.includes('unsigned')));
  assert.ok(!E.jwtDecode(`${b({})}.${b({ exp: 1e20 })}.x`).notes.includes('Status: EXPIRED'));
  for (const bad of ['', 'abc', 'a.b', 'a.b.c', 'a.b.c.d.e', `${b([1])}.${b({})}.x`, `${b({})}.${b({})}.!!`]) assert.throws(() => E.jwtDecode(bad), Error, bad);
});
test('unicode converter: every format round trips', () => {
  assert.equal(E.toUnicode('A🚀'), 'U+0041 U+1F680');
  assert.equal(E.toUnicode('A🚀', 'js'), '\\u0041\\uD83D\\uDE80');
  assert.equal(E.toUnicode('é', 'utf8'), 'C3 A9');
  for (const f of ['uplus', 'js', 'html', 'decimal', 'utf8']) assert.equal(E.fromUnicode(E.toUnicode(uni, f), f), uni, f);
  assert.equal(E.fromUnicode('\\u{1F680} ok', 'js'), '🚀 ok');
  for (const [s, f] of [['', 'uplus'], ['U+110000', 'uplus'], ['hello', 'uplus'], ['U+D800', 'uplus'], ['FF', 'utf8'], ['\\u12', 'js'], ['1114112', 'decimal']]) assert.throws(() => E.fromUnicode(s, f), Error, s);
});
