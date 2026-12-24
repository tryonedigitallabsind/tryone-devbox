/* Pure generator logic using Web Crypto only. */
(function (root) {
  'use strict';
  const crypt = () => {
    if (!root.crypto || !root.crypto.getRandomValues) throw new Error('Secure random generation is not available in this browser.');
    return root.crypto;
  };
  const bytes = (n) => crypt().getRandomValues(new Uint8Array(n));
  const toInt = (v, name, min, max) => {
    const n = typeof v === 'number' ? v : /^\s*-?\d+\s*$/.test(String(v)) ? Number(v) : NaN;
    if (!Number.isSafeInteger(n) || n < min || n > max) throw new Error(`${name} must be a whole number from ${min} to ${max}.`);
    return n;
  };
  /* Uniform integer in [0, range) using rejection sampling (no modulo bias). */
  function below(range) {
    const r = BigInt(range);
    if (r <= 0n) throw new Error('Range must be positive.');
    if (r === 1n) return 0n;
    const bits = (r - 1n).toString(2).length, len = Math.ceil(bits / 8), shift = BigInt(len * 8 - bits);
    for (;;) {
      let x = 0n;
      for (const b of bytes(len)) x = (x << 8n) | BigInt(b);
      x >>= shift;
      if (x < r) return x;
    }
  }
  const pick = (s) => s[Number(below(s.length))];

  function uuid(version = 4, now = Date.now()) {
    const b = bytes(16);
    if (version === 7) { let t = now; for (let i = 5; i >= 0; i--) { b[i] = t % 256; t = Math.floor(t / 256); } }
    b[6] = (b[6] & 0x0f) | (version === 7 ? 0x70 : 0x40);
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  function uuids(count, version = 4) {
    const n = toInt(count, 'Quantity', 1, 1000);
    return Array.from({ length: n }, () => uuid(version));
  }

  const SETS = { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789', symbols: '!@#$%^&*()-_=+[]{};:,.?' };
  function password({ length = 20, lower = true, upper = true, digits = true, symbols = true, noAmbiguous = false } = {}) {
    const len = toInt(length, 'Length', 8, 256);
    const chosen = Object.entries({ lower, upper, digits, symbols }).filter(([, on]) => on)
      .map(([k]) => (noAmbiguous ? SETS[k].replace(/[Il1O0o]/g, '') : SETS[k]));
    if (!chosen.length) throw new Error('Select at least one character type.');
    const pool = chosen.join('');
    let pw;
    // Regenerate until every chosen type appears: keeps the distribution uniform over valid passwords.
    do { pw = Array.from({ length: len }, () => pick(pool)).join(''); }
    while (!chosen.every((set) => [...pw].some((c) => set.includes(c))));
    return { password: pw, entropy: Math.floor(len * Math.log2(pool.length)) };
  }

  async function hash(text, algorithm = 'SHA-256') {
    if (!['SHA-256', 'SHA-384', 'SHA-512'].includes(algorithm)) throw new Error('Unsupported algorithm.');
    if (typeof text !== 'string') throw new Error('Input must be text.');
    if (text.length > 5 * 1024 * 1024) throw new Error('Input is larger than the 5 MB limit.');
    const subtle = crypt().subtle;
    if (!subtle) throw new Error('Web Crypto needs a secure page (https, localhost, or a local file).');
    const digest = await subtle.digest(algorithm, new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, '0')).join('');
  }

  function randomNumbers({ min = 1, max = 100, count = 1, unique = false } = {}) {
    const lim = Number.MAX_SAFE_INTEGER;
    const a = toInt(min, 'Minimum', -lim, lim), b = toInt(max, 'Maximum', -lim, lim), n = toInt(count, 'Count', 1, 10000);
    if (a > b) throw new Error('Minimum cannot be greater than maximum.');
    const range = BigInt(b) - BigInt(a) + 1n;
    if (unique && BigInt(n) > range) throw new Error(`Only ${range} unique values exist in that range.`);
    const out = [];
    if (unique) {
      // Partial Fisher-Yates over a sparse map: fast even when count is close to range.
      const moved = new Map();
      for (let i = 0n; i < BigInt(n); i++) {
        const j = i + below(range - i);
        out.push(Number(BigInt(a) + (moved.has(j) ? moved.get(j) : j)));
        moved.set(j, moved.has(i) ? moved.get(i) : i);
      }
    } else for (let i = 0; i < n; i++) out.push(Number(BigInt(a) + below(range)));
    return out;
  }
  const api = { below, uuid, uuids, password, hash, randomNumbers, toInt, SETS };
  (root.DevBoxCore = root.DevBoxCore || {}).generators = api;
  if (typeof module === 'object') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
