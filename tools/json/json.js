(function () {
  'use strict';
  const { h } = window.DevBox, J = window.DevBoxCore.json;
  const example = '{"name":"Tryone DevBox","tools":25,"free":true,"tags":["json","dev"],"author":{"name":"Tryone Digital Labs","city":"Siliguri"}}';
  const input = { label: 'JSON input', placeholder: '{"hello": "world"}', example };
  const indent = { id: 'indent', label: 'Indent', type: 'select', value: '2', choices: [['2', '2 spaces'], ['4', '4 spaces'], ['tab', 'Tab']] };
  const json = { name: 'data.json', mime: 'application/json' };

  function tree(value, key, open) {
    const type = J.typeOf(value);
    const label = key === null ? null : h('span', { class: 'k' }, key + ': ');
    if (type !== 'object' && type !== 'array') return h('li', {}, label, h('span', { class: 'v-' + type }, JSON.stringify(value)));
    const entries = Object.entries(value);
    const summary = h('summary', {}, label, h('span', { class: 'muted' }, type === 'array' ? `[ ${entries.length} ]` : `{ ${entries.length} }`));
    const ul = h('ul', {});
    const details = h('details', {}, summary, ul);
    let filled = false;
    const fill = () => {
      if (filled) return; filled = true;
      ul.append(...entries.slice(0, 500).map(([k, v]) => tree(v, k, false)));
      if (entries.length > 500) ul.append(h('li', { class: 'muted' }, `… ${entries.length - 500} more items not shown`));
    };
    details.addEventListener('toggle', () => { if (details.open) fill(); });
    if (open) { details.open = true; fill(); }
    return h('li', {}, details);
  }

  const SPECS = {
    'json-formatter': { input, options: [indent], download: json, outputLabel: 'Formatted JSON', actions: [{ id: 'format', label: 'Format', run: ({ input: s, opts }) => ({ text: J.format(s, opts.indent), message: 'Formatted. The JSON is valid.' }) }] },
    'json-validator': { input, download: { name: 'validation.txt' }, outputLabel: 'Result', actions: [{ id: 'validate', label: 'Validate', run: ({ input: s }) => { const d = J.describe(s); return { text: `Valid JSON\nTop-level type: ${d.type}\nSize: ${d.size}`, message: 'Valid JSON.' }; } }] },
    'json-minifier': { input, download: { name: 'data.min.json', mime: 'application/json' }, outputLabel: 'Minified JSON', actions: [{ id: 'minify', label: 'Minify', run: ({ input: s }) => { const out = J.minify(s); return { text: out, message: `Minified: ${s.length.toLocaleString()} → ${out.length.toLocaleString()} characters.` }; } }] },
    'json-to-csv': {
      input: { label: 'JSON array', placeholder: '[{"a":1}]', example: '[{"id":1,"name":"Asha","address":{"city":"Siliguri"},"active":true},{"id":2,"name":"Bikram, Jr.","address":{"city":"Gangtok"},"active":false}]' },
      options: [{ id: 'delimiter', label: 'Delimiter', type: 'select', value: ',', choices: [[',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']] }, { id: 'protect', label: 'Protect against spreadsheet formulas', type: 'checkbox', value: true }],
      outputLabel: 'CSV',
      actions: [{ id: 'convert', label: 'Convert', run: ({ input: s, opts }) => {
        const r = J.toCsv(s, opts);
        return { text: r.csv, message: `Converted ${r.rows} row(s) and ${r.columns} column(s).`, downloads: [{ label: 'Download', name: 'data.csv', mime: 'text/csv;charset=utf-8', data: '\ufeff' + r.csv }] };
      } }]
    },
    'json-tree': { input, stack: false, outputKind: 'node', outputLabel: 'Tree', actions: [{ id: 'view', label: 'View tree', run: ({ input: s }) => {
      const pretty = J.format(s, 2), v = J.parse(s);
      return { node: h('ul', { class: 'tree' }, tree(v, null, true)), text: pretty, message: 'Tree built. Copy gives formatted JSON.', downloads: [{ label: 'Download', name: 'data.json', mime: 'application/json', data: pretty }] };
    } }] }
  };
  window.DevBox.mount(SPECS[document.body.dataset.tool]);
})();
