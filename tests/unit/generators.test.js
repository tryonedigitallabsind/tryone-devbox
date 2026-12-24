'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const G = require('../../assets/js/core/generators.js');
const Q = require('../../assets/js/core/qr.js');

test('uuid generator', () => {
  const v4 = G.uuids(1000, 4);
  assert.equal(new Set(v4).size, 1000);
  v4.forEach((u) => assert.match(u, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/));
  assert.ok(G.uuid(7, 0x0123456789ab).startsWith('01234567-89ab-7'));
  for (const bad of ['', '0', 1001, 'abc', 1.5]) assert.throws(() => G.uuids(bad), Error, String(bad));
});
test('password generator: every chosen class present, options respected, limits', () => {
  for (let i = 0; i < 200; i++) {
    const { password } = G.password({ length: 8 });
    assert.equal(password.length, 8);
    assert.ok(/[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password) && /[^a-zA-Z0-9]/.test(password));
  }
  assert.match(G.password({ length: 256, lower: false, upper: false, symbols: false }).password, /^\d{256}$/);
  assert.doesNotMatch(G.password({ length: 256, noAmbiguous: true }).password, /[Il1O0o]/);
  for (const bad of [{ length: 7 }, { length: 257 }, { length: '' }, { lower: false, upper: false, digits: false, symbols: false }]) assert.throws(() => G.password(bad));
});
test('qr generator: sizes, versions, capacity, unicode, svg', () => {
  const a = Q.encode('HELLO', 'M');
  assert.equal(a.version, 1); assert.equal(a.size, 21); assert.equal(a.modules.length, 21);
  assert.equal(Q.encode('x'.repeat(2953), 'L').version, 40);
  assert.throws(() => Q.encode('x'.repeat(2954), 'L'), /Too much data/);
  assert.equal(Q.encode('नमस्ते', 'H').bytes, 18);
  assert.match(Q.toSvg(a), /^<svg [^>]+viewBox="0 0 29 29"/);
  assert.throws(() => Q.encode(''));
  assert.throws(() => Q.encode('a', 'Z'));
  // Golden matrix, verified with an independent decoder (see docs/TESTING.md).
  const digest = crypto.createHash('sha256').update(Q.encode('https://tryonedigitallabsind.com', 'M').modules.map((r) => r.map(Number).join('')).join('')).digest('hex');
  assert.equal(digest, require('./qr-golden.json').sha256);
});
test('hash generator: matches node crypto for all algorithms', async () => {
  for (const [alg, n] of [['SHA-256', 'sha256'], ['SHA-384', 'sha384'], ['SHA-512', 'sha512']]) {
    for (const s of ['', 'abc', 'नमस्ते 🚀', 'x'.repeat(100000)]) assert.equal(await G.hash(s, alg), crypto.createHash(n).update(s).digest('hex'));
  }
  await assert.rejects(G.hash('a', 'MD5'));
  await assert.rejects(G.hash(null));
});
test('random number generator: range, uniqueness, extremes, errors', () => {
  const r = G.randomNumbers({ min: -3, max: 3, count: 2000 });
  assert.ok(r.every((n) => n >= -3 && n <= 3)); assert.equal(new Set(r).size, 7);
  assert.deepEqual(G.randomNumbers({ min: 1, max: 10, count: 10, unique: true }).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(G.randomNumbers({ min: 5, max: 5 }), [5]);
  const m = Number.MAX_SAFE_INTEGER;
  assert.ok(G.randomNumbers({ min: -m, max: m, count: 100, unique: true }).every(Number.isSafeInteger));
  for (const bad of [{ min: 2, max: 1 }, { min: '' }, { max: '1e3' }, { count: 0 }, { count: 10001 }, { min: 1, max: 2, count: 3, unique: true }]) assert.throws(() => G.randomNumbers(bad), Error, JSON.stringify(bad));
});
