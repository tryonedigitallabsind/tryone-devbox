'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const D = require('../../assets/js/core/developer.js');

test('regex tester', () => {
  const r = D.regexRun('(?<u>\\w+)@(\\w+)', 'g', 'a@b c@d', null);
  assert.equal(r.matches.length, 2); assert.equal(r.matches[0].named.u, 'a'); assert.equal(r.matches[1].index, 4);
  assert.equal(D.regexRun('a', '', 'aaa', null).matches.length, 1);
  assert.equal(D.regexRun('', 'gu', '🚀a', null).matches.length, 3);
  assert.equal(D.regexRun('a', 'g', 'a'.repeat(5000), null).matches.length, 1000);
  assert.equal(D.regexRun('(\\d)', 'g', 'a1b2', '<$1>').replaced, 'a<1>b<2>');
  assert.throws(() => D.regexCheck('(', 'g', ''), /Invalid pattern/);
  assert.throws(() => D.regexCheck('', 'g', 'a'));
  assert.throws(() => D.regexCheck('a', 'gg', 'a'));
  assert.throws(() => D.regexCheck('a', 'z', 'a'));
});
test('timestamp converter', () => {
  assert.equal(D.timestamp('0').iso, '1970-01-01T00:00:00.000Z');
  assert.equal(D.timestamp('1767225600').iso, '2026-01-01T00:00:00.000Z');
  assert.equal(D.timestamp('1767225600000').unit, 'milliseconds');
  assert.equal(D.timestamp('1767225600000000').unit, 'microseconds');
  assert.equal(D.timestamp('1767225600000000000').unit, 'nanoseconds');
  assert.equal(D.timestamp('-86400').iso, '1969-12-31T00:00:00.000Z');
  assert.equal(D.timestamp('2026-01-01T05:30:00+05:30').seconds, 1767225600);
  for (const bad of ['', 'abc', '2026-02-30', '2026-13-01', '99999999999999999999999', 'March 5']) assert.throws(() => D.timestamp(bad), Error, bad);
});
test('css formatter and minifier', () => {
  const css = 'a :hover , b{color : red;width:calc(100% - 2px);content:"} ; {  ";background:url(data:image/png;base64,AA==)}\n/* c */\n@media (max-width: 10px){a{margin:0 0}}';
  const min = D.cssMinify(css);
  assert.equal(min, 'a :hover,b{color :red;width:calc(100% - 2px);content:"} ; {  ";background:url(data:image/png;base64,AA==)}@media (max-width:10px){a{margin:0 0}}');
  const pretty = D.cssFormat(css);
  assert.ok(pretty.includes('\n  width: calc(100% - 2px);\n'));
  assert.ok(pretty.includes('content: "} ; {  ";'));
  assert.equal(D.cssMinify(pretty), D.cssMinify(D.cssFormat(min)).replace('color :red', 'color:red'));
  assert.equal(D.cssMinify('.नमस्ते{content:"🚀"}'), '.नमस्ते{content:"🚀"}');
  for (const bad of ['', 'a{', 'a}', 'a{b:"x}', '/* open', 'a{w:calc(1px}']) assert.throws(() => D.cssMinify(bad), Error, bad);
  assert.ok(D.cssMinify('a{b:c}'.repeat(20000)).length === 120000);
});
test('sql formatter: clauses, strings untouched, subqueries, errors', () => {
  const out = D.sqlFormat("select a, count(*) from t left join u on u.id=t.id where x between 1 and 2 and y='select  from' order by a desc");
  assert.equal(out, "SELECT\n  a,\n  COUNT(*)\nFROM\n  t\nLEFT JOIN u ON u.id = t.id\nWHERE\n  x BETWEEN 1 AND 2\n  AND y = 'select  from'\nORDER BY\n  a DESC");
  assert.ok(D.sqlFormat('select * from (select id from t) s').includes('FROM\n  (\n    SELECT\n      id\n    FROM\n      t\n  ) s'));
  assert.equal(D.sqlFormat('Select 1', { upper: false }), 'Select\n  1');
  assert.ok(D.sqlFormat('select -1, a - 1, x::int from t -- note\nwhere a >= -2').includes('-1,\n  a - 1,\n  x::int'));
  assert.ok(D.sqlFormat('insert into t (a) values (1); delete from t;').includes('INSERT INTO\n  t (a)\nVALUES\n  (1);'));
  assert.ok(D.sqlFormat("select 'नमस्ते 🚀', `col name`, [b c] from t").includes("'नमस्ते 🚀',\n  `col name`,\n  [b c]"));
  for (const bad of ['', "select 'a", 'select (1', 'select 1)', 'select /* x']) assert.throws(() => D.sqlFormat(bad), Error, bad);
  assert.ok(D.sqlFormat('select ' + 'a,'.repeat(20000) + 'b from t').length > 60000);
});
test('xml formatter and validator', () => {
  const x = '<?xml version="1.0"?><!-- c --><a k="v&amp;"><b/><c>te&lt;xt</c><d><![CDATA[<x>]]></d><नाम>आशा 🚀</नाम></a>';
  assert.equal(D.xmlFormat(x), '<?xml version="1.0"?>\n<!-- c -->\n<a k="v&amp;">\n  <b/>\n  <c>te&lt;xt</c>\n  <d><![CDATA[<x>]]></d>\n  <नाम>आशा 🚀</नाम>\n</a>');
  assert.equal(D.xmlFormat('<p>a <b>b</b> c</p>'), '<p>a <b>b</b> c</p>');
  for (const bad of ['', '<a>', '</a>', '<a></b>', '<a/><b/>', 'text', '<a k=v/>', '<a k="1" k="2"/>', '<a>&nbsp;</a>', '<a>x & y</a>', '<a><!-- -- --></a>', ' <?xml version="1.0"?><a/>', '<a k="<"/>', '<1a/>', '<a>\u0001</a>']) assert.throws(() => D.xmlParse(bad), Error, bad);
  assert.throws(() => D.xmlParse('<a>\n <b></c>\n</a>'), /line 2/);
  assert.throws(() => D.xmlParse('<a>'.repeat(500)), /nesting/);
  assert.ok(D.xmlParse('<r>' + '<i/>'.repeat(20000) + '</r>'));
});
