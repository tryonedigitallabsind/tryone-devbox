/* Pure developer-utility logic. No DOM. */
(function (root) {
  'use strict';
  const MAX = 1024 * 1024;
  const need = (s, what = 'Input') => {
    if (typeof s !== 'string' || !s.trim()) throw new Error(`${what} is empty.`);
    if (s.length > MAX) throw new Error(`${what} is larger than the 1 MB limit.`);
  };

  /* Self-contained so it can also run inside a Web Worker via toString(). */
  function regexRun(pattern, flags, text, replacement) {
    var re = new RegExp(pattern, flags);
    if (replacement !== null && replacement !== undefined) return { replaced: text.replace(re, replacement) };
    var out = [], m, global = re.global || re.sticky;
    while ((m = re.exec(text)) !== null) {
      out.push({ index: m.index, match: m[0], groups: m.slice(1), named: m.groups ? Object.assign({}, m.groups) : null });
      if (!global || out.length >= 1000) break;
      if (m[0] === '') re.lastIndex += (re.unicode || re.unicodeSets) && text.codePointAt(re.lastIndex) > 0xffff ? 2 : 1;
    }
    return { matches: out };
  }
  function regexCheck(pattern, flags, text) {
    if (!pattern) throw new Error('Enter a pattern.');
    if (!/^[dgimsuvy]*$/.test(flags) || new Set(flags).size !== flags.length) throw new Error('Flags can only be d g i m s u v y, each used once.');
    if (text.length > MAX) throw new Error('Test text is larger than the 1 MB limit.');
    try { new RegExp(pattern, flags); } catch (e) { throw new Error('Invalid pattern: ' + e.message); }
  }

  function timestamp(input) {
    need(input);
    const s = input.trim();
    let ms, unit;
    if (/^-?\d+(\.\d+)?$/.test(s)) {
      const n = Number(s), digits = s.replace(/^-/, '').split('.')[0].length;
      if (digits <= 11) { unit = 'seconds'; ms = n * 1000; }
      else if (digits <= 14) { unit = 'milliseconds'; ms = n; }
      else if (digits <= 17) { unit = 'microseconds'; ms = n / 1000; }
      else { unit = 'nanoseconds'; ms = n / 1e6; }
    } else {
      const iso = /^(\d{4})-(\d\d)-(\d\d)(?:[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)?)?$/i.exec(s);
      if (!iso && !/^[A-Za-z]{3},? /.test(s)) throw new Error('Use a Unix timestamp or a date like 2026-01-31T18:30:00Z.');
      if (iso) {
        const [, y, mo, d] = iso.map(Number);
        const check = new Date(Date.UTC(2000, mo - 1, d)); check.setUTCFullYear(y);
        if (check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) throw new Error('That calendar date does not exist.');
      }
      ms = Date.parse(iso && s.length === 10 ? s + 'T00:00:00' : s.replace(' ', iso ? 'T' : ' '));
      unit = 'date text';
    }
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) throw new Error('That value is not a valid date or is out of range.');
    return { unit, ms: date.getTime(), seconds: Math.floor(date.getTime() / 1000), iso: date.toISOString(), utc: date.toUTCString() };
  }

  /* ---------- CSS ---------- */
  function cssTokens(src) {
    const t = [];
    let i = 0, buf = '';
    const flush = () => { if (buf) { t.push({ type: 'text', v: buf }); buf = ''; } };
    while (i < src.length) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '*') {
        const j = src.indexOf('*/', i + 2);
        if (j < 0) throw new Error('Unclosed comment.');
        flush(); t.push({ type: 'comment', v: src.slice(i, j + 2) }); i = j + 2; continue;
      }
      if (c === '"' || c === "'") {
        let j = i + 1;
        while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
        if (src[j] !== c) throw new Error('Unclosed string.');
        buf += '\u0000' + t.length + ':' ; flush(); t.push({ type: 'string', v: src.slice(i, j + 1) }); i = j + 1; continue;
      }
      const url = /^url\(\s*(?!["'\s])/i.exec(src.slice(i, i + 12));
      if (url) {
        const j = src.indexOf(')', i);
        if (j < 0) throw new Error('Unclosed url().');
        flush(); t.push({ type: 'string', v: src.slice(i, j + 1) }); i = j + 1; continue;
      }
      if (c === '\\') { buf += src.slice(i, i + 2); i += 2; continue; }
      if ('{};():,'.includes(c)) { flush(); t.push({ type: c, v: c }); i++; continue; }
      if (/\s/.test(c)) { flush(); if (t.length && t[t.length - 1].type !== 'space') t.push({ type: 'space', v: ' ' }); i++; continue; }
      buf += c; i++;
    }
    flush();
    return t.filter((x) => !x.v.includes('\u0000'));
  }
  function cssCheck(tokens) {
    let brace = 0, paren = 0;
    for (const t of tokens) {
      if (t.type === '{') brace++;
      if (t.type === '}' && --brace < 0) throw new Error("Unexpected '}' without a matching '{'.");
      if (t.type === '(') paren++;
      if (t.type === ')' && --paren < 0) throw new Error("Unexpected ')' without a matching '('.");
    }
    if (brace) throw new Error("Missing closing '}'.");
    if (paren) throw new Error("Missing closing ')'.");
  }
  function cssMinify(src) {
    need(src, 'CSS');
    const t = cssTokens(src).filter((x) => x.type !== 'comment' || x.v.startsWith('/*!'));
    cssCheck(t);
    let out = '', paren = 0;
    for (let i = 0; i < t.length; i++) {
      const k = t[i];
      if (k.type === '(') paren++;
      if (k.type === ')') paren--;
      if (k.type === 'space') {
        const prev = out[out.length - 1], next = t[i + 1];
        if (!prev || !next) continue;
        // Spaces are significant before ':' and '(' in selectors and media queries, and around + - in calc().
        if ('{};,'.includes(prev) || (prev === ':') || prev === '(' || ['{', '}', ';', ',', ')', 'space'].includes(next.type)) continue;
        out += ' ';
        continue;
      }
      if (k.type === '}' && out.endsWith(';')) out = out.slice(0, -1);
      if (k.type === ';' && (out.endsWith(';') || out.endsWith('{') || out.endsWith('}')) && !paren) continue;
      out += k.v;
    }
    return out.trim();
  }
  function cssFormat(src, indent = 2) {
    need(src, 'CSS');
    const t = cssTokens(src);
    cssCheck(t);
    const unit = ' '.repeat(Number(indent) || 2);
    let out = '', depth = 0, line = '', paren = 0;
    const emit = (s) => { out += unit.repeat(depth) + s + '\n'; };
    const take = () => { const s = line.trim(); line = ''; return s; };
    const decl = (s) => (depth ? s.replace(/^((?:--)?[^\s:(]+)\s*:\s*/, '$1: ') : s);
    for (const k of t) {
      if (k.type === '(') paren++;
      if (k.type === ')') paren--;
      if (k.type === '{') { emit((take() + ' {').trimStart()); depth++; }
      else if (k.type === '}') {
        const rest = take(); if (rest) emit(decl(rest) + ';');
        depth--; emit('}'); if (!depth) out += '\n';
      } else if (k.type === ';' && !paren) { const s = take(); if (s) emit(decl(s) + ';'); }
      else if (k.type === 'comment' && !line.trim()) { line = ''; emit(k.v); }
      else if (k.type === ',' && !paren) line = line.trimEnd() + ', ';
      else if (k.type === 'space') { if (line && !/\s$/.test(line)) line += ' '; }
      else line += k.v;
    }
    const rest = take(); if (rest) emit(rest);
    return out.trim();
  }

  /* ---------- SQL ---------- */
  const SQL_KW = new Set('select from where and or not null is in like between exists as on join inner left right full outer cross group by order having limit offset union all intersect except insert into values update set delete create table alter drop view index distinct case when then else end asc desc with returning primary key foreign references default unique check constraint using over partition recursive true false count sum avg min max coalesce cast if replace truncate add column fetch next rows only top ilike lateral window'.split(' '));
  const CLAUSE = ['select', 'from', 'where', 'group by', 'order by', 'having', 'limit', 'offset', 'union all', 'union', 'intersect', 'except', 'insert into', 'values', 'update', 'set', 'delete from', 'create table', 'alter table', 'drop table', 'returning', 'with', 'window'];
  const JOIN = /^((natural )?((left|right|full)( outer)? |inner |cross )?join)$/;
  function sqlTokens(src) {
    const re = /(\s+)|(--[^\n]*|#(?![>\-])[^\n]*)|(\/\*[\s\S]*?\*\/)|('(?:[^'\\]|\\[\s\S]|'')*'|"(?:[^"]|"")*"|`(?:[^`]|``)*`|\[[^\]\n]*\]|\$(\w*)\$[\s\S]*?\$\5\$)|((?:[\p{L}_@$]|:(?=[\p{L}_]))[\p{L}\p{N}_$@]*)|(\d+(?:\.\d+)?(?:e[+-]?\d+)?)|(<=|>=|<>|!=|\|\||::|->>|->|#>>|#>|[(),;.=<>+\-*/%!&|^~?{}\[\]:#])/giuy;
    const t = [];
    let m, last = 0;
    while (last < src.length) {
      re.lastIndex = last;
      m = re.exec(src);
      const ch = src[last];
      if (!m || (m[8] && (ch === '[') && !m[4])) {
        if (!m) {
          if ('\'"`'.includes(ch)) throw new Error('Unclosed quoted text starting near: ' + src.slice(last, last + 20));
          throw new Error(`Unexpected character "${ch}".`);
        }
      }
      if (src.startsWith('/*', last) && !m[3]) throw new Error('Unclosed block comment.');
      last = re.lastIndex;
      const type = m[1] ? 'space' : m[2] ? 'line' : m[3] ? 'block' : m[4] ? 'quoted' : m[6] ? 'word' : m[7] ? 'number' : 'punct';
      t.push({ type, v: m[0] });
    }
    return t;
  }
  function sqlFormat(src, { upper = true, indent = 2 } = {}) {
    need(src, 'SQL');
    const raw = sqlTokens(src), t = [];
    let spaced = false;
    for (const k of raw) { if (k.type === 'space') spaced = true; else { t.push(Object.assign({ spaced }, k)); spaced = false; } }
    const low = (i) => (t[i] && t[i].type === 'word' ? t[i].v.toLowerCase() : '');
    const unit = ' '.repeat(Number(indent) || 2);
    let out = '', depth = 0, lineStart = true, between = false;
    const stack = [{ sub: true }];
    const nl = (extra = 0) => { out = out.replace(/[ \t]+$/, ''); if (out && !out.endsWith('\n')) out += '\n'; out += unit.repeat(Math.max(0, depth + extra)); lineStart = true; };
    const add = (s, space) => { if (!lineStart && space) out += ' '; out += s; lineStart = false; };
    const kw = (s) => (upper && SQL_KW.has(s.toLowerCase()) ? s.toUpperCase() : s);
    let prev = null;
    for (let i = 0; i < t.length; i++) {
      const k = t[i];
      if (k.type === 'line') { add(k.v.trimEnd(), true); nl(1); prev = null; continue; }
      if (k.type === 'block') { add(k.v, true); prev = k; continue; }
      if (k.type === 'word' && (!prev || prev.v !== '.')) {
        const one = low(i), two = one + ' ' + low(i + 1), three = two + ' ' + low(i + 2), four = three + ' ' + low(i + 3);
        const join = [four, three, two, one].find((x) => JOIN.test(x.trim()) && x.trim() === x);
        const clause = [two, three, one].find((x) => CLAUSE.includes(x));
        const top = stack[stack.length - 1];
        if (join) { const n = join.split(' ').length; nl(); add(t.slice(i, i + n).map((x) => kw(x.v)).join(' '), false); i += n - 1; prev = t[i]; continue; }
        if (clause && top.sub && !(clause === 'set' && prev && prev.v.toLowerCase() === 'character') && !(clause === 'update' && prev && /^(on|for|key)$/i.test(prev.v))) {
          const n = clause.split(' ').length;
          nl(); add(t.slice(i, i + n).map((x) => kw(x.v)).join(' '), false); i += n - 1; prev = t[i];
          if (!['union', 'union all', 'intersect', 'except'].includes(clause) && t[i + 1] && low(i + 1) !== 'distinct') nl(1); else if (low(i + 1) === 'distinct') { add(kw(t[++i].v), true); prev = t[i]; nl(1); }
          continue;
        }
        if (one === 'between') between = true;
        if ((one === 'and' || one === 'or') && top.sub) {
          if (one === 'and' && between) between = false;
          else { nl(1); add(kw(k.v), false); prev = k; continue; }
        }
      }
      if (k.v === '(') {
        const sub = ['select', 'with'].includes(low(i + 1));
        add('(', prev && (k.spaced || SQL_KW.has(prev.v.toLowerCase()) && !/^(count|sum|avg|min|max|coalesce|cast)$/i.test(prev.v)) && prev.v !== '(');
        stack.push({ sub, depth });
        if (sub) { depth += 2; nl(-1); }
        prev = k; continue;
      }
      if (k.v === ')') {
        if (stack.length === 1) throw new Error("Unexpected ')' without a matching '('.");
        const top = stack.pop();
        if (top.sub) { depth = top.depth; nl(1); }
        add(')', false); prev = k; continue;
      }
      if (k.v === ',') { add(',', false); if (stack[stack.length - 1].sub) nl(1); prev = k; continue; }
      if (k.v === ';') { add(';', false); depth = 0; if (stack.length > 1) throw new Error("Missing ')' before ';'."); out += '\n'; nl(); prev = null; continue; }
      const tight = k.v === '.' || k.v === '::' || (prev && (prev.v === '.' || prev.v === '::' || prev.v === '(')) || (prev && /^[-+]$/.test(prev.v) && prev.unary) || ((k.v === '[' || k.v === ']') && !k.spaced) || (prev && prev.v === '[');
      if (/^[-+]$/.test(k.v)) k.unary = !prev || prev.v === '(' || prev.v === ',' || (prev.type === 'punct' && prev.v !== ')' && prev.v !== ']') || SQL_KW.has(prev.v.toLowerCase());
      add(k.type === 'word' && !(prev && prev.v === '.') ? kw(k.v) : k.v, !tight);
      prev = k;
    }
    if (stack.length > 1) throw new Error("Missing closing ')'.");
    return out.trim();
  }

  /* ---------- XML ---------- */
  const NAME = /^[\p{L}_:][\p{L}\p{M}\p{N}_.:\-·]*/u;
  function xmlParse(src) {
    need(src, 'XML');
    src = src.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
    let i = 0;
    const fail = (msg, at = i) => { const b = src.slice(0, at).split('\n'); throw new Error(`Invalid XML at line ${b.length}, column ${b[b.length - 1].length + 1}: ${msg}`); };
    const bad = /[^\t\n\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.exec(src);
    if (bad) fail('character not allowed in XML', bad.index);
    const doc = [], stack = [], entities = new Set(['amp', 'lt', 'gt', 'quot', 'apos']);
    let rootSeen = false, doctype = false;
    const push = (n) => (stack.length ? stack[stack.length - 1].children : doc).push(n);
    const refs = (s, at) => {
      const re = /&([^;&<\s]*)(;?)/g; let m;
      while ((m = re.exec(s))) {
        const [, body, semi] = m;
        const num = /^#(\d+)$|^#x([0-9a-fA-F]+)$/.exec(body);
        if (!semi || !(entities.has(body) || (num && (num[1] ? +num[1] : parseInt(num[2], 16)) <= 0x10ffff && (num[1] ? +num[1] : parseInt(num[2], 16)) > 0))) fail(`bad or unknown entity "&${body}${semi}" (write & as &amp;)`, at + m.index);
      }
    };
    const until = (end, what) => { const j = src.indexOf(end, i); if (j < 0) fail('unclosed ' + what); const s = src.slice(i, j + end.length); i = j + end.length; return s; };
    const name = (what) => { const m = NAME.exec(src.slice(i, i + 1000)); if (!m) fail('expected ' + what); i += m[0].length; return m[0]; };
    const space = () => { const s = i; while (i < src.length && ' \t\n'.includes(src[i])) i++; return i > s; };
    while (i < src.length) {
      if (src[i] !== '<') {
        const j = src.indexOf('<', i), end = j < 0 ? src.length : j, text = src.slice(i, end);
        if (!stack.length) { if (/[^ \t\n]/.test(text)) fail('text is not allowed outside the root element'); }
        else { if (text.includes(']]>')) fail("']]>' is not allowed in text"); refs(text, i); push({ type: 'text', raw: text }); }
        i = end; continue;
      }
      if (src.startsWith('<!--', i)) {
        const at = i; i += 4; const rest = until('-->', 'comment');
        const body = rest.slice(0, -3);
        if (body.includes('--') || body.endsWith('-')) fail("'--' is not allowed inside a comment", at);
        push({ type: 'comment', raw: src.slice(at, i) });
      } else if (src.startsWith('<![CDATA[', i)) {
        if (!stack.length) fail('CDATA must be inside an element');
        push({ type: 'cdata', raw: until(']]>', 'CDATA section') });
      } else if (src.startsWith('<!DOCTYPE', i)) {
        if (rootSeen || doctype) fail('DOCTYPE must appear once, before the root element');
        const at = i; let depth = 0, q = '';
        for (; i < src.length; i++) {
          const c = src[i];
          if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '[') depth++; else if (c === ']') depth--; else if (c === '>' && !depth) break;
        }
        if (i >= src.length) fail('unclosed DOCTYPE', at);
        i++;
        const raw = src.slice(at, i);
        for (const m of raw.matchAll(/<!ENTITY\s+([^\s%]+)\s/g)) entities.add(m[1]);
        doctype = true; push({ type: 'doctype', raw });
      } else if (src.startsWith('<?', i)) {
        const at = i; i += 2; const target = name('processing instruction name');
        if (target.toLowerCase() === 'xml' && (at !== 0 || target !== 'xml')) fail('the XML declaration must be the very first thing', at);
        until('?>', 'processing instruction'); push({ type: 'pi', raw: src.slice(at, i) });
      } else if (src.startsWith('</', i)) {
        const at = i; i += 2; const n = name('closing tag name'); space();
        if (src[i] !== '>') fail("expected '>' to end the closing tag");
        i++;
        const open = stack.pop();
        if (!open) fail(`closing tag </${n}> has no opening tag`, at);
        if (open.name !== n) fail(`expected </${open.name}> but found </${n}>`, at);
      } else {
        const at = i; i++;
        const node = { type: 'element', name: name('element name'), attrs: [], children: [] };
        const seen = new Set();
        let selfClose = false;
        for (;;) {
          const had = space();
          if (src[i] === '>') { i++; break; }
          if (src.startsWith('/>', i)) { i += 2; selfClose = true; break; }
          if (i >= src.length) fail(`unclosed tag <${node.name}>`, at);
          if (!had) fail('expected a space before the attribute');
          const a = name('attribute name'); space();
          if (src[i] !== '=') fail(`attribute "${a}" needs a value`);
          i++; space();
          const q = src[i];
          if (q !== '"' && q !== "'") fail(`attribute "${a}" value must be quoted`);
          const j = src.indexOf(q, i + 1);
          if (j < 0) fail('unclosed attribute value');
          const v = src.slice(i + 1, j);
          if (v.includes('<')) fail("'<' is not allowed in an attribute value");
          refs(v, i + 1);
          if (seen.has(a)) fail(`duplicate attribute "${a}"`);
          seen.add(a); node.attrs.push(`${a}=${q}${v}${q}`); i = j + 1;
        }
        if (!stack.length) { if (rootSeen) fail('only one root element is allowed', at); rootSeen = true; }
        push(node);
        if (!selfClose) { stack.push(node); if (stack.length > 200) fail('nesting deeper than 200 levels'); }
      }
    }
    if (stack.length) fail(`missing closing tag </${stack[stack.length - 1].name}>`, src.length);
    if (!rootSeen) fail('no root element found', src.length);
    return doc;
  }
  function xmlFormat(src, indent = 2) {
    const doc = xmlParse(src), unit = ' '.repeat(Number(indent) || 2);
    const open = (n, end) => `<${[n.name, ...n.attrs].join(' ')}${end}>`;
    const inlineNode = (n) => (n.type !== 'element' ? n.raw : n.children.length ? open(n, '') + n.children.map(inlineNode).join('') + `</${n.name}>` : open(n, '/'));
    const block = (n, d) => {
      const pad = unit.repeat(d);
      if (n.type !== 'element') return pad + n.raw.trim();
      const kids = n.children.filter((c) => !(c.type === 'text' && !c.raw.trim()));
      const preserve = n.attrs.some((a) => /^xml:space=["']preserve/.test(a));
      if (preserve || kids.some((c) => c.type === 'text' || c.type === 'cdata')) return pad + inlineNode(n);
      if (!kids.length) return pad + open(n, '/');
      return [pad + open(n, ''), ...kids.map((c) => block(c, d + 1)), `${pad}</${n.name}>`].join('\n');
    };
    return doc.map((n) => block(n, 0)).join('\n');
  }
  const api = { regexRun, regexCheck, timestamp, cssFormat, cssMinify, sqlFormat, xmlParse, xmlFormat };
  (root.DevBoxCore = root.DevBoxCore || {}).developer = api;
  if (typeof module === 'object') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
