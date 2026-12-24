'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const T = require('../../assets/js/core/text.js');

test('word counter', () => {
  const c = T.count("Hello world. It's fine!\n\nनमस्ते दुनिया। 👨‍👩‍👧");
  assert.equal(c.words, 6); assert.equal(c.sentences, 3); assert.equal(c.paragraphs, 2); assert.equal(c.lines, 3);
  assert.equal(T.count('👨‍👩‍👧').characters, 1);
  assert.equal(T.count('').words, 0); assert.equal(T.count('   ').words, 0);
  assert.equal(T.count('word '.repeat(100000)).words, 100000);
  assert.throws(() => T.count('a'.repeat(2 * 1024 * 1024 + 1)));
});
test('case converter', () => {
  const s = 'parseJSON data_value-now';
  assert.equal(T.convertCase(s, 'camel'), 'parseJsonDataValueNow');
  assert.equal(T.convertCase(s, 'pascal'), 'ParseJsonDataValueNow');
  assert.equal(T.convertCase(s, 'snake'), 'parse_json_data_value_now');
  assert.equal(T.convertCase(s, 'kebab'), 'parse-json-data-value-now');
  assert.equal(T.convertCase(s, 'constant'), 'PARSE_JSON_DATA_VALUE_NOW');
  assert.equal(T.convertCase("it's a TEST", 'title'), "It's A Test");
  assert.equal(T.convertCase('HI. there', 'sentence'), 'Hi. There');
  assert.equal(T.convertCase('Éa नमस्ते', 'upper'), 'ÉA नमस्ते');
  assert.equal(T.convertCase('Hello World\nfoo bar', 'snake'), 'hello_world\nfoo_bar');
  assert.throws(() => T.convertCase('', 'upper')); assert.throws(() => T.convertCase('a', 'nope'));
});
test('text diff: ops reconstruct both sides, including random inputs', () => {
  const d = T.diff('a\nb\nc', 'a\nx\nc\nd');
  assert.equal(d.added, 2); assert.equal(d.removed, 1);
  assert.equal(T.unified(d), '  a\n- b\n+ x\n  c\n+ d');
  assert.equal(T.diff('same', 'same').added, 0);
  assert.equal(T.diff('', 'a').added, 1);
  assert.equal(T.diff(' a  b ', 'a b', { ignoreSpace: true }).added, 0);
  assert.throws(() => T.diff('', ''));
  const rnd = () => Array.from({ length: 1 + Math.floor(Math.random() * 30) }, () => 'abc🚀'.split(/(?:)/u)[Math.floor(Math.random() * 4)]).join('\n');
  for (let i = 0; i < 500; i++) {
    const a = rnd(), b = rnd(), ops = T.diff(a, b).ops;
    assert.equal(ops.filter((o) => o.type !== 'add').map((o) => o.text).join('\n'), a);
    assert.equal(ops.filter((o) => o.type !== 'del').map((o) => o.text).join('\n'), b);
  }
  const many = (p) => Array.from({ length: 5000 }, (_, i) => p + i).join('\n');
  assert.throws(() => T.diff(many('a'), many('b')), /too different/);
  assert.equal(T.diff(many('a'), many('a') + '\nz').added, 1);
});
test('lorem ipsum', () => {
  assert.equal(T.lorem({ unit: 'words', count: 50 }).split(' ').length, 50);
  assert.ok(T.lorem({ count: 3 }).startsWith('Lorem ipsum'));
  assert.equal(T.lorem({ count: 4 }).split('\n\n').length, 4);
  assert.equal(T.lorem({ unit: 'sentences', count: 200 }).match(/\./g).length, 200);
  for (const bad of [{ count: 0 }, { count: 201 }, { count: '' }, { count: 'x' }, { unit: 'words', count: 5001 }]) assert.throws(() => T.lorem(bad));
});
test('markdown: structure, escaping and unsafe links', () => {
  const html = (s) => T.toHtml(T.markdown(s));
  assert.equal(html('# Hi **you**'), '<h1>Hi <strong>you</strong></h1>');
  assert.equal(html('- a\n- b'), '<ul><li>a</li><li>b</li></ul>');
  assert.equal(html('1. a\n   - b'), '<ol><li>a<ul><li>b</li></ul></li></ol>');
  assert.match(html('| a | b |\n|---|---|\n| 1 | 2 |'), /<table><thead>.*<td>2<\/td>/);
  assert.equal(html('```js\n<x> **no**\n```'), '<pre><code>&lt;x&gt; **no**</code></pre>');
  assert.equal(html('<img src=x onerror=alert(1)>'), '<p>&lt;img src=x onerror=alert(1)&gt;</p>');
  for (const bad of ['[x](javascript:alert)', '[x](data:text/html,a)', '![x](vbscript:a)', '[x](JAVASCRIPT:a)']) assert.ok(!/href=/.test(html(bad)), bad);
  assert.ok(html('[a](https://x.in/"onmouseover=1)').includes('&quot;'));
  assert.equal(html('snake_case_name'), '<p>snake_case_name</p>');
  assert.equal(html(''), '');
  const t = Date.now();
  html('*a '.repeat(20000)); html('['.repeat(20000)); html('>'.repeat(5000));
  assert.ok(Date.now() - t < 5000, 'pathological input stays fast');
});
