'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const J = require('../../assets/js/core/json.js');

test('json formatter: valid, indent options, big numbers and unicode preserved', () => {
  assert.equal(J.format('{"a":[1,2],"b":{}}'), '{\n  "a": [\n    1,\n    2\n  ],\n  "b": {}\n}');
  assert.equal(J.format('[1]', 'tab'), '[\n\t1\n]');
  assert.equal(J.format('[1]', 4), '[\n    1\n]');
  assert.ok(J.format('{"n":12345678901234567890.50,"s":"नमस्ते 🚀 \\" \\u00e9"}').includes('12345678901234567890.50'));
});
test('json formatter: empty, invalid and oversized input are rejected', () => {
  for (const bad of ['', '   ', '{', '{a:1}', "{'a':1}", '[1,]', '{"a":1,}', '01', '"\t"', '"\\x"', '1 2', 'undefined', 'NaN']) assert.throws(() => J.format(bad), Error, bad);
  assert.throws(() => J.format('"' + 'a'.repeat(5 * 1024 * 1024) + '"'), /5 MB/);
});
test('json validator: reports line and column, limits depth', () => {
  assert.throws(() => J.describe('{\n  "a": 1,\n}'), /line 3, column 1/);
  assert.deepEqual(J.describe('{"a":1,"b":2}'), { type: 'object', size: '2 keys' });
  assert.deepEqual(J.describe('null'), { type: 'null', size: 'single value' });
  assert.throws(() => J.describe('['.repeat(100000)), /nesting/);
});
test('json minifier: strips whitespace only outside strings; large input', () => {
  assert.equal(J.minify('{ "a b" : " x \\n " , "c":[ true , null ] }'), '{"a b":" x \\n ","c":[true,null]}');
  const big = JSON.stringify(Array.from({ length: 50000 }, (_, i) => ({ i })), null, 2);
  assert.equal(J.minify(big), JSON.stringify(JSON.parse(big)));
  assert.throws(() => J.minify(''));
});
test('json to csv: nesting, quoting, formula protection, errors', () => {
  const r = J.toCsv('[{"a":1,"b":{"c":"x,y"}},{"a":-5,"d":"=SUM(A1)","e":[1,2]}]');
  assert.equal(r.csv, 'a,b.c,d,e\r\n1,"x,y",,\r\n-5,,\'=SUM(A1),"[1,2]"');
  assert.equal(r.rows, 2);
  assert.equal(J.toCsv('{"q":"say \\"hi\\""}', { delimiter: ';' }).csv, 'q\r\n"say ""hi"""');
  assert.equal(J.toCsv('[{"d":"=1"}]', { protect: false }).csv, 'd\r\n=1');
  assert.equal(J.toCsv('[{"__proto__":1,"नाम":"आशा"}]').columns, 2);
  for (const bad of ['', '[]', '[1,2]', '[{}]', '"x"', '[{"a":1},null]']) assert.throws(() => J.toCsv(bad), Error, bad);
});
test('json tree viewer: parsing used by the tree', () => {
  assert.deepEqual(J.parse('{"a":[{"b":null}]}'), { a: [{ b: null }] });
  assert.equal(J.typeOf([]), 'array');
  assert.equal(J.typeOf(null), 'null');
  assert.throws(() => J.parse('{"a":'));
});
