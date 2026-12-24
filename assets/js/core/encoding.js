/* Pure encoding logic. No DOM. */
(function (root) {
  'use strict';
  const MAX = 2 * 1024 * 1024;
  const need = (s) => {
    if (typeof s !== 'string' || s === '') throw new Error('Input is empty.');
    if (s.length > MAX * 2) throw new Error('Input is too large (limit about 4 MB).');
  };
  const wellFormed = (s) => {
    if (/\p{Surrogate}/u.test(s)) throw new Error('Input contains a broken Unicode character (unpaired surrogate).');
  };
  const utf8 = (s) => new TextEncoder().encode(s);
  const fromUtf8 = (b) => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(b);

  function bytesToBase64(bytes, urlSafe) {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    const out = btoa(bin);
    return urlSafe ? out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : out;
  }
  function base64ToBytes(s) {
    need(s);
    let c = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(c) || !c) throw new Error('This is not valid Base64: it contains characters outside the Base64 alphabet.');
    c = c.replace(/=+$/, '');
    const pad = s.replace(/\s+/g, '').length - c.length;
    if (c.length % 4 === 1 || (pad && (c.length + pad) % 4 !== 0)) throw new Error('This is not valid Base64: the length or padding is wrong.');
    const bin = atob(c + '='.repeat((4 - (c.length % 4)) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  const base64Encode = (s, urlSafe) => { need(s); wellFormed(s); return bytesToBase64(utf8(s), urlSafe); };
  function base64Decode(s) {
    const bytes = base64ToBytes(s);
    try { return { text: fromUtf8(bytes), bytes }; } catch (e) { return { text: null, bytes }; }
  }

  function urlEncode(s, { mode = 'component', plus = false } = {}) {
    need(s); wellFormed(s);
    let out = mode === 'full' ? encodeURI(s).replace(/%25([0-9a-fA-F]{2})/g, '%$1') : encodeURIComponent(s);
    if (plus && mode !== 'full') out = out.replace(/%20/g, '+');
    return out;
  }
  function urlDecode(s, { mode = 'component', plus = false } = {}) {
    need(s);
    const v = plus && mode !== 'full' ? s.replace(/\+/g, ' ') : s;
    try { return mode === 'full' ? decodeURI(v) : decodeURIComponent(v); }
    catch (e) { throw new Error('Malformed percent-encoding: every % must be followed by two hex digits forming valid UTF-8.'); }
  }

  const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '©', reg: '®', trade: '™', euro: '€', pound: '£', yen: '¥', cent: '¢', sect: '§', deg: '°', plusmn: '±', times: '×', divide: '÷', ndash: '–', mdash: '—', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bull: '•', middot: '·', larr: '←', rarr: '→' };
  function htmlEncode(s, all) {
    need(s);
    let out = s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    if (all) out = out.replace(/[^\x00-\x7f]/gu, (c) => `&#x${c.codePointAt(0).toString(16).toUpperCase()};`);
    return out;
  }
  /* lookup(name) is an optional browser-provided resolver for the full HTML5 entity list. */
  function htmlDecode(s, lookup) {
    need(s);
    return s.replace(/&(#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);/g, (m, body) => {
      if (body[0] === '#') {
        const n = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
        return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '\ufffd';
      }
      if (Object.prototype.hasOwnProperty.call(NAMED, body)) return NAMED[body];
      const r = lookup && lookup(body);
      return r || m;
    });
  }

  function jwtDecode(token, now = Date.now()) {
    need(token);
    const parts = token.trim().replace(/^Bearer\s+/i, '').split('.');
    if (parts.length === 5) throw new Error('This looks like an encrypted token (JWE), which cannot be read without its key.');
    if (parts.length !== 3) throw new Error('A JWT has three parts separated by dots: header.payload.signature.');
    const part = (p, name) => {
      let obj;
      try { obj = JSON.parse(fromUtf8(base64ToBytes(p))); } catch (e) { throw new Error(`The ${name} is not valid Base64URL-encoded JSON.`); }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error(`The ${name} must be a JSON object.`);
      return obj;
    };
    if (!/^[A-Za-z0-9_-]*$/.test(parts[2])) throw new Error('The signature contains invalid characters.');
    const header = part(parts[0], 'header'), payload = part(parts[1], 'payload');
    const notes = [];
    for (const [claim, label] of [['iat', 'Issued at'], ['nbf', 'Not before'], ['exp', 'Expires']]) {
      if (typeof payload[claim] === 'number') {
        const d = new Date(payload[claim] * 1000);
        if (!Number.isNaN(d.getTime())) notes.push(`${label}: ${d.toISOString()}`);
      }
    }
    if (typeof payload.exp === 'number' && payload.exp * 1000 <= now) notes.push('Status: EXPIRED');
    else if (typeof payload.nbf === 'number' && payload.nbf * 1000 > now) notes.push('Status: not yet valid');
    if (String(header.alg).toLowerCase() === 'none') notes.push('Warning: alg is "none" — this token is unsigned.');
    return { header, payload, signature: parts[2], notes };
  }

  function toUnicode(s, format = 'uplus') {
    need(s); wellFormed(s);
    const cps = [...s].map((c) => c.codePointAt(0));
    const hex = (n, w) => n.toString(16).toUpperCase().padStart(w, '0');
    if (format === 'uplus') return cps.map((n) => 'U+' + hex(n, 4)).join(' ');
    if (format === 'js') return s.split('').map((c) => '\\u' + hex(c.charCodeAt(0), 4)).join('');
    if (format === 'html') return cps.map((n) => `&#x${hex(n, 1)};`).join('');
    if (format === 'decimal') return cps.join(' ');
    if (format === 'utf8') return [...utf8(s)].map((b) => hex(b, 2)).join(' ');
    throw new Error('Unknown format.');
  }
  function fromUnicode(s, format = 'uplus') {
    need(s);
    const cp = (n) => {
      if (!(n >= 0 && n <= 0x10ffff)) throw new Error('Code point is outside the Unicode range (0 to 10FFFF).');
      return String.fromCodePoint(n);
    };
    const tokens = () => s.trim().split(/[\s,]+/);
    let out;
    if (format === 'uplus') out = tokens().map((t) => { const m = /^U\+([0-9a-f]{1,6})$/i.exec(t); if (!m) throw new Error(`"${t}" is not a U+XXXX value.`); return cp(parseInt(m[1], 16)); }).join('');
    else if (format === 'decimal') out = tokens().map((t) => { if (!/^\d+$/.test(t)) throw new Error(`"${t}" is not a decimal code point.`); return cp(Number(t)); }).join('');
    else if (format === 'utf8') {
      const bytes = tokens().map((t) => { if (!/^(0x)?[0-9a-f]{2}$/i.test(t)) throw new Error(`"${t}" is not a two-digit hex byte.`); return parseInt(t.replace(/^0x/i, ''), 16); });
      try { out = fromUtf8(new Uint8Array(bytes)); } catch (e) { throw new Error('These bytes are not valid UTF-8.'); }
    } else if (format === 'js') {
      if (/\\u(?!\{[0-9a-f]{1,6}\}|[0-9a-f]{4})/i.test(s)) throw new Error('Found an incomplete \\u escape.');
      out = s.replace(/\\u\{([0-9a-f]{1,6})\}|\\u([0-9a-f]{4})/gi, (m, a, b) => (a ? cp(parseInt(a, 16)) : String.fromCharCode(parseInt(b, 16))));
    } else if (format === 'html') out = htmlDecode(s);
    else throw new Error('Unknown format.');
    wellFormed(out);
    return out;
  }
  const api = { bytesToBase64, base64ToBytes, base64Encode, base64Decode, urlEncode, urlDecode, htmlEncode, htmlDecode, jwtDecode, toUnicode, fromUnicode };
  (root.DevBoxCore = root.DevBoxCore || {}).encoding = api;
  if (typeof module === 'object') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
