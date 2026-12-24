/* Pure text logic. No DOM. */
(function (root) {
  'use strict';
  const MAX = 2 * 1024 * 1024;
  const need = (s) => {
    if (typeof s !== 'string' || s === '') throw new Error('Input is empty.');
    if (s.length > MAX) throw new Error('Input is larger than the 2 MB limit.');
  };
  const seg = (s, granularity) => (typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity }).segment(s)] : null);

  function count(s) {
    if (s.length > MAX) throw new Error('Input is larger than the 2 MB limit.');
    const w = seg(s, 'word'), g = seg(s, 'grapheme');
    const words = w ? w.filter((x) => x.isWordLike).length : (s.match(/[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu) || []).length;
    return {
      words,
      characters: g ? g.length : [...s].length,
      'characters (no spaces)': g ? g.filter((x) => !/^\s+$/.test(x.segment)).length : [...s.replace(/\s/g, '')].length,
      sentences: s.split(/(?:[.!?]+(?=\s|$)|[।॥。！？]+)/u).filter((x) => /[\p{L}\p{N}]/u.test(x)).length,
      lines: s ? s.split(/\r\n|\r|\n/).length : 0,
      paragraphs: s.split(/(?:\r?\n\s*){2,}/).filter((x) => x.trim()).length,
      'bytes (UTF-8)': new TextEncoder().encode(s).length,
      'reading time (min)': words ? Math.max(1, Math.ceil(words / 225)) : 0
    };
  }

  const splitWords = (line) => line
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2')
    .match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  const cap = (w) => { const [f = '', ...r] = [...w]; return f.toUpperCase() + r.join('').toLowerCase(); };
  const perLine = (s, fn) => s.split('\n').map((l) => fn(splitWords(l))).join('\n');
  const CASES = {
    upper: (s) => s.toUpperCase(),
    lower: (s) => s.toLowerCase(),
    title: (s) => s.toLowerCase().replace(/(^|[\s\-(["“])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
    sentence: (s) => s.toLowerCase().replace(/(^\s*|[.!?।]\s+|\n\s*)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
    camel: (s) => perLine(s, (w) => w.map((x, i) => (i ? cap(x) : x.toLowerCase())).join('')),
    pascal: (s) => perLine(s, (w) => w.map(cap).join('')),
    snake: (s) => perLine(s, (w) => w.join('_').toLowerCase()),
    kebab: (s) => perLine(s, (w) => w.join('-').toLowerCase()),
    constant: (s) => perLine(s, (w) => w.join('_').toUpperCase())
  };
  function convertCase(s, mode) { need(s); if (!CASES[mode]) throw new Error('Unknown case.'); return CASES[mode](s); }

  /* Myers O(ND) line diff with common prefix/suffix trimming. */
  function diff(a, b, { ignoreSpace = false } = {}) {
    if (a === '' && b === '') throw new Error('Both texts are empty.');
    if (a.length > MAX || b.length > MAX) throw new Error('Each text must be under 2 MB.');
    const A = a === '' ? [] : a.replace(/\r\n?/g, '\n').split('\n'), B = b === '' ? [] : b.replace(/\r\n?/g, '\n').split('\n');
    const key = (s) => (ignoreSpace ? s.trim().replace(/\s+/g, ' ') : s);
    const ka = A.map(key), kb = B.map(key);
    let s = 0;
    while (s < ka.length && s < kb.length && ka[s] === kb[s]) s++;
    let e = 0;
    while (e < ka.length - s && e < kb.length - s && ka[ka.length - 1 - e] === kb[kb.length - 1 - e]) e++;
    const n = ka.length - s - e, m = kb.length - s - e, LIMIT = 4000;
    const max = Math.min(n + m, LIMIT), off = max + 1, v = new Int32Array(2 * max + 3), trace = [];
    let found = -1;
    for (let d = 0; d <= max && found < 0; d++) {
      for (let k = -d; k <= d; k += 2) {
        let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1;
        let y = x - k;
        while (x < n && y < m && ka[s + x] === kb[s + y]) { x++; y++; }
        v[off + k] = x;
        if (x >= n && y >= m) { found = d; break; }
      }
      trace.push(v.slice(off - d, off + d + 1));
    }
    if (found < 0) throw new Error('The texts are too different to compare (more than 4,000 changed lines).');
    const mid = [];
    let x = n, y = m;
    for (let d = found; d > 0; d--) {
      const prev = trace[d - 1], at = (k) => (k >= -(d - 1) && k <= d - 1 ? prev[k + d - 1] : 0), k = x - y;
      const down = k === -d || (k !== d && at(k - 1) < at(k + 1));
      const pk = down ? k + 1 : k - 1, px = at(pk), py = px - pk;
      while (x > (down ? px : px + 1) && y > (down ? py + 1 : py)) { mid.push({ type: 'same', text: B[s + y - 1] }); x--; y--; }
      mid.push(down ? { type: 'add', text: B[s + py] } : { type: 'del', text: A[s + px] });
      x = px; y = py;
    }
    while (x > 0 && y > 0) { mid.push({ type: 'same', text: B[s + y - 1] }); x--; y--; }
    const same = (arr) => arr.map((t) => ({ type: 'same', text: t }));
    const ops = [...same(B.slice(0, s)), ...mid.reverse(), ...same(B.slice(B.length - e))];
    return { ops, added: ops.filter((o) => o.type === 'add').length, removed: ops.filter((o) => o.type === 'del').length };
  }
  const unified = (d) => d.ops.map((o) => ({ same: '  ', add: '+ ', del: '- ' })[o.type] + o.text).join('\n');

  const WORDS = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
  function lorem({ unit = 'paragraphs', count: c = 3, classic = true } = {}) {
    const n = Number(c), limit = unit === 'words' ? 5000 : 200;
    if (!Number.isInteger(n) || n < 1 || n > limit) throw new Error(`Quantity must be a whole number from 1 to ${limit}.`);
    const rnd = (k) => Math.floor(Math.random() * k);
    const words = (k) => Array.from({ length: k }, () => WORDS[rnd(WORDS.length)]);
    const sentence = () => { const w = words(7 + rnd(10)); return cap(w[0]) + ' ' + w.slice(1).join(' ') + '.'; };
    const start = ['lorem', 'ipsum', 'dolor', 'sit', 'amet'];
    if (unit === 'words') { const w = words(n); if (classic) start.slice(0, n).forEach((x, i) => { w[i] = x; }); return w.join(' '); }
    const first = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';
    if (unit === 'sentences') { const out = Array.from({ length: n }, sentence); if (classic) out[0] = first; return out.join(' '); }
    const out = Array.from({ length: n }, () => Array.from({ length: 3 + rnd(4) }, sentence).join(' '));
    if (classic) out[0] = first + ' ' + out[0];
    return out.join('\n\n');
  }

  /* Markdown -> node tree. Nodes: strings, or {tag, attrs, children}. Raw HTML stays text. */
  const el = (tag, children = [], attrs = {}) => ({ tag, attrs, children });
  const safeUrl = (u) => (/^(https?:|mailto:|#)/i.test(u) ? u : null);
  function inline(s, depth = 0) {
    const out = [];
    let text = '', i = 0;
    const flush = () => { if (text) { out.push(text); text = ''; } };
    const noMore = new Set();
    const find = (marker, from) => { if (noMore.has(marker)) return -1; const at = s.indexOf(marker, from); if (at < 0) noMore.add(marker); return at; };
    while (i < s.length) {
      const c = s[i];
      if (c === '\\' && /[\\`*_{}[\]()#+\-.!>|~]/.test(s[i + 1] || '')) { text += s[i + 1]; i += 2; continue; }
      if (c === '`') { const j = find('`', i + 1); if (j > i) { flush(); out.push(el('code', [s.slice(i + 1, j)])); i = j + 1; continue; } }
      if (depth < 6 && (c === '*' || c === '_' || c === '~')) {
        const two = s[i + 1] === c, marker = two ? c + c : c;
        const wordInner = c === '_' && /[\p{L}\p{N}]/u.test(s[i - 1] || '');
        if (!(c === '~' && !two) && !wordInner && s[i + marker.length] && !/\s/.test(s[i + marker.length])) {
          const j = find(marker, i + marker.length + 1);
          if (j > i && !/\s/.test(s[j - 1])) {
            flush(); out.push(el(c === '~' ? 'del' : two ? 'strong' : 'em', inline(s.slice(i + marker.length, j), depth + 1))); i = j + marker.length; continue;
          }
        }
        text += marker; i += marker.length; continue;
      }
      if ((c === '[' || (c === '!' && s[i + 1] === '['))) {
        const m = /^!?\[([^\[\]]{0,500})\]\(\s*([^()\s]{1,2000})(?:\s+"[^"]{0,200}")?\s*\)/.exec(s.slice(i, i + 2800));
        if (m) {
          flush();
          const url = safeUrl(m[2]), label = m[1] || m[2];
          out.push(url ? el('a', inline(label, depth + 1), { href: url, rel: 'noopener noreferrer', target: '_blank' }) : el('span', [label]));
          i += m[0].length; continue;
        }
      }
      text += c; i++;
    }
    flush();
    return out;
  }
  function markdown(src, depth = 0) {
    if (src.length > 500000) throw new Error('Markdown is larger than the 500 KB preview limit.');
    const lines = src.replace(/\r\n?/g, '\n').split('\n'), out = [];
    let i = 0;
    const row = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    const isRule = (l) => /^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l);
    const listRe = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
    const starts = (l) => /^\s{0,3}(#{1,6}\s|>|```|~~~)/.test(l) || isRule(l) || listRe.test(l);
    while (i < lines.length) {
      const line = lines[i];
      let m;
      if (!line.trim()) { i++; continue; }
      if ((m = /^\s{0,3}(```|~~~)\s*([\w+-]*)/.exec(line))) {
        const code = []; i++;
        while (i < lines.length && !lines[i].trim().startsWith(m[1])) code.push(lines[i++]);
        i++; out.push(el('pre', [el('code', [code.join('\n')])])); continue;
      }
      if ((m = /^\s{0,3}(#{1,6})\s+(.*)$/.exec(line))) { out.push(el('h' + m[1].length, inline(m[2].replace(/(^|\s)#+\s*$/, '')))); i++; continue; }
      if (isRule(line)) { out.push(el('hr')); i++; continue; }
      if (/^\s{0,3}>/.test(line)) {
        const q = [];
        while (i < lines.length && /^\s{0,3}>/.test(lines[i])) q.push(lines[i++].replace(/^\s{0,3}>\s?/, ''));
        out.push(el('blockquote', depth < 8 ? markdown(q.join('\n'), depth + 1) : [q.join(' ')])); continue;
      }
      if ((m = listRe.exec(line))) {
        const ordered = /\d/.test(m[2]), base = m[1].length, items = [];
        while (i < lines.length) {
          const x = listRe.exec(lines[i]);
          if (x && x[1].length <= base + 1) { if (/\d/.test(x[2]) !== ordered) break; items.push({ text: x[3], sub: [] }); i++; }
          else if (/^\s{2,}\S/.test(lines[i]) && items.length) { items[items.length - 1].sub.push(lines[i].slice(Math.min(base + 2, lines[i].search(/\S/)))); i++; }
          else break;
        }
        out.push(el(ordered ? 'ol' : 'ul', items.map((it) => el('li', [...inline(it.text), ...(it.sub.length && depth < 8 ? markdown(it.sub.join('\n'), depth + 1) : it.sub)]))));
        continue;
      }
      if (line.includes('|') && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(lines[i + 1] || '') && (lines[i + 1] || '').includes('-')) {
        const head = row(line), body = []; i += 2;
        while (i < lines.length && lines[i].includes('|') && lines[i].trim()) body.push(row(lines[i++]));
        out.push(el('table', [el('thead', [el('tr', head.map((c) => el('th', inline(c))))]), el('tbody', body.map((r) => el('tr', head.map((_, k) => el('td', inline(r[k] || ''))))))]));
        continue;
      }
      const para = [line]; i++;
      while (i < lines.length && lines[i].trim() && !starts(lines[i])) para.push(lines[i++]);
      out.push(el('p', inline(para.join('\n'))));
    }
    return out;
  }
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const toHtml = (nodes) => nodes.map((n) => {
    if (typeof n === 'string') return esc(n);
    const attrs = Object.entries(n.attrs).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
    if (n.tag === 'hr') return '<hr>';
    return `<${n.tag}${attrs}>${toHtml(n.children)}</${n.tag}>`;
  }).join('');

  const api = { count, convertCase, CASES, diff, unified, lorem, markdown, toHtml };
  (root.DevBoxCore = root.DevBoxCore || {}).text = api;
  if (typeof module === 'object') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
