/* Pure JSON logic. No DOM. */
(function (root) {
  'use strict';
  const MAX = 5 * 1024 * 1024, MAX_DEPTH = 500;
  function guard(s) {
    if (typeof s !== 'string' || !s.trim()) throw new Error('Input is empty. Paste some JSON first.');
    if (s.length > MAX) throw new Error('Input is larger than the 5 MB limit.');
  }
  /* Strict RFC 8259 tokenizer + grammar check. Returns raw tokens so numbers keep full precision. */
  function scan(src) {
    guard(src);
    if (src.charCodeAt(0) === 0xfeff) src = src.slice(1);
    let i = 0, depth = 0;
    const tokens = [];
    const fail = (msg, at = i) => {
      const before = src.slice(0, at).split('\n');
      throw new Error(`Invalid JSON at line ${before.length}, column ${before[before.length - 1].length + 1}: ${msg}`);
    };
    const ws = () => { while (i < src.length && ' \t\n\r'.includes(src[i])) i++; };
    const str = () => {
      const start = i++;
      for (;;) {
        if (i >= src.length) fail('unterminated string', start);
        const c = src[i];
        if (c === '"') { i++; break; }
        if (c < ' ') fail('control character inside a string (escape it)');
        if (c === '\\') {
          const n = src[i + 1];
          if (n === 'u') { if (!/^[0-9a-fA-F]{4}$/.test(src.slice(i + 2, i + 6))) fail('bad \\u escape'); i += 6; continue; }
          if (!n || !'"\\/bfnrt'.includes(n)) fail('bad escape sequence');
          i += 2; continue;
        }
        i++;
      }
      tokens.push(src.slice(start, i));
    };
    const value = () => {
      ws();
      const c = src[i];
      if (c === undefined) fail('unexpected end of input');
      if (c === '"') return str();
      if (c === '{' || c === '[') {
        if (++depth > MAX_DEPTH) fail(`nesting deeper than ${MAX_DEPTH} levels`);
        const close = c === '{' ? '}' : ']';
        tokens.push(c); i++; ws();
        if (src[i] !== close) {
          for (;;) {
            if (c === '{') {
              ws();
              if (src[i] !== '"') fail('expected a property name in double quotes');
              str(); ws();
              if (src[i] !== ':') fail("expected ':' after property name");
              tokens.push(':'); i++;
            }
            value(); ws();
            if (src[i] === ',') {
              tokens.push(','); i++; ws();
              if (src[i] === close) fail('trailing comma is not allowed');
              continue;
            }
            if (src[i] === close) break;
            fail(`expected ',' or '${close}'`);
          }
        }
        tokens.push(close); i++; depth--;
        return;
      }
      const m = /^(?:-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/.exec(src.slice(i, i + 1100));
      if (!m) fail(c === "'" ? 'strings must use double quotes' : `unexpected character '${c}'`);
      tokens.push(m[0]); i += m[0].length;
    };
    value(); ws();
    if (i < src.length) fail('unexpected extra content after the JSON value');
    return tokens;
  }
  function format(src, indent = 2) {
    const t = scan(src), unit = indent === 'tab' ? '\t' : ' '.repeat(Number(indent) || 2);
    let out = '', d = 0;
    const nl = () => '\n' + unit.repeat(d);
    for (let i = 0; i < t.length; i++) {
      const k = t[i];
      if (k === '{' || k === '[') {
        const close = k === '{' ? '}' : ']';
        if (t[i + 1] === close) { out += k + close; i++; } else { d++; out += k + nl(); }
      } else if (k === '}' || k === ']') { d--; out += nl() + k; }
      else if (k === ',') out += ',' + nl();
      else if (k === ':') out += ': ';
      else out += k;
      if (out.length > MAX * 8) throw new Error('Formatted output would be too large. Use a smaller indent or minify instead.');
    }
    return out;
  }
  const minify = (src) => scan(src).join('');
  const parse = (src) => JSON.parse(minify(src));
  function typeOf(v) { return v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v; }
  function describe(src) {
    const v = parse(src), type = typeOf(v);
    const size = type === 'array' ? `${v.length} items` : type === 'object' ? `${Object.keys(v).length} keys` : 'single value';
    return { type, size };
  }
  function flatten(obj, prefix, out) {
    for (const [k, v] of Object.entries(obj)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length) flatten(v, key, out);
      else out.set(key, v);
    }
    return out;
  }
  function toCsv(src, { delimiter = ',', protect = true } = {}) {
    let data = parse(src);
    if (!Array.isArray(data)) data = [data];
    if (!data.length) throw new Error('The array is empty, so there are no rows to convert.');
    if (!data.every((r) => typeOf(r) === 'object')) throw new Error('JSON to CSV needs an object or an array of objects.');
    const rows = data.map((r) => flatten(r, '', new Map()));
    const headers = new Set();
    rows.forEach((r) => r.forEach((_, k) => headers.add(k)));
    if (!headers.size) throw new Error('The objects have no properties to use as columns.');
    if (headers.size * rows.length > 2e6) throw new Error('Too many cells (limit 2,000,000).');
    const cell = (v) => {
      if (v === undefined || v === null) return '';
      let s = typeof v === 'object' ? JSON.stringify(v) : String(v);
      if (protect && typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return s.includes(delimiter) || /["\r\n]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const head = [...headers];
    const lines = [head.map(cell).join(delimiter)];
    for (const r of rows) lines.push(head.map((h) => cell(r.get(h))).join(delimiter));
    return { csv: lines.join('\r\n'), rows: rows.length, columns: head.length };
  }
  const api = { scan, format, minify, parse, describe, typeOf, toCsv };
  (root.DevBoxCore = root.DevBoxCore || {}).json = api;
  if (typeof module === 'object') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
