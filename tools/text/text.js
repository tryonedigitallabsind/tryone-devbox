(function () {
  'use strict';
  const { h } = window.DevBox, T = window.DevBoxCore.text;
  const build = (n) => {
    if (typeof n === 'string') return document.createTextNode(n);
    const e = h(n.tag, n.attrs);
    n.children.forEach((c) => e.append(build(c)));
    return e;
  };
  const sample = 'Tryone DevBox runs in your browser. It is free!\nNo signup is needed.\n\nयह दूसरा अनुच्छेद है।';
  const md = '# DevBox notes\n\nWrite **bold**, *italic* and `code`.\n\n- Private by design\n- Works offline\n\n| Tool | Free |\n| --- | --- |\n| Markdown | yes |\n\n> Raw <b>HTML</b> stays as text.\n\n[Tryone Digital Labs](https://tryonedigitallabsind.com)\n';
  const caseAction = (id, label) => ({ id, label, run: ({ input }) => ({ text: T.convertCase(input, id), message: `Converted to ${label}.` }) });

  const SPECS = {
    'word-counter': {
      input: { label: 'Your text', placeholder: 'Start typing…', example: sample }, live: true, outputKind: 'node', outputLabel: 'Counts', download: null,
      actions: [{ id: 'count', label: 'Count', run: ({ input }) => {
        if (!input) throw new Error('Input is empty.');
        const c = T.count(input), report = Object.entries(c).map(([k, v]) => `${k}: ${v}`).join('\n');
        return { node: h('dl', { class: 'stats' }, Object.entries(c).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', { 'data-stat': k }, v.toLocaleString())))), text: report, message: 'Counted.', downloads: [{ label: 'Download', name: 'word-count.txt', data: report }] };
      } }]
    },
    'case-converter': {
      input: { label: 'Input', placeholder: 'Text to convert', example: 'every developer’s toolbox: parseJSON_data' }, download: { name: 'converted.txt' },
      actions: [caseAction('title', 'Title Case'), caseAction('upper', 'UPPER'), caseAction('lower', 'lower'), caseAction('sentence', 'Sentence case'), caseAction('camel', 'camelCase'), caseAction('pascal', 'PascalCase'), caseAction('snake', 'snake_case'), caseAction('kebab', 'kebab-case'), caseAction('constant', 'CONSTANT_CASE')]
    },
    'text-diff': {
      input: { label: 'Original', example: 'const name = "devbox";\nconst tools = 24;\nprint(name);' },
      second: { label: 'Changed', example: 'const name = "devbox";\nconst tools = 25;\nprint(name);\n// ready' },
      options: [{ id: 'ignoreSpace', label: 'Ignore whitespace changes', type: 'checkbox', value: false }], outputKind: 'node', outputLabel: 'Differences',
      actions: [{ id: 'compare', label: 'Compare', run: ({ input, second, opts }) => {
        const d = T.diff(input, second, opts), text = T.unified(d), shown = d.ops.slice(0, 3000);
        const node = h('pre', { class: 'diff' }, shown.map((o) => h('span', { class: 'd-' + o.type }, ({ same: '  ', add: '+ ', del: '- ' })[o.type] + o.text + '\n')), d.ops.length > 3000 ? h('span', {}, '… preview limited to 3,000 lines. Download for the full diff.') : null);
        return { node, text, message: d.added || d.removed ? `${d.added} line(s) added, ${d.removed} removed.` : 'The texts are identical.', downloads: [{ label: 'Download', name: 'changes.diff', data: text }] };
      } }]
    },
    'lorem-ipsum': {
      auto: true, download: { name: 'lorem.txt' }, outputLabel: 'Placeholder text',
      options: [{ id: 'unit', label: 'Unit', type: 'select', value: 'paragraphs', choices: [['paragraphs', 'Paragraphs'], ['sentences', 'Sentences'], ['words', 'Words']] }, { id: 'count', label: 'Quantity', type: 'number', value: '3' }, { id: 'classic', label: 'Start with “Lorem ipsum”', type: 'checkbox', value: true }],
      actions: [{ id: 'generate', label: 'Generate', run: ({ opts }) => ({ text: T.lorem(opts), message: 'Generated.' }) }]
    },
    'markdown-editor': {
      input: { label: 'Markdown', placeholder: '# Title', example: md, rows: 18 }, live: true, outputKind: 'node', outputLabel: 'Preview',
      actions: [{ id: 'preview', label: 'Preview', run: ({ input }) => {
        if (!input.trim()) throw new Error('Input is empty.');
        const nodes = T.markdown(input), body = T.toHtml(nodes);
        const doc = `<!doctype html>\n<html lang="en">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Document</title>\n<body>\n${body}\n</body>\n</html>\n`;
        const node = h('div', { class: 'markdown' });
        nodes.forEach((n) => node.append(build(n)));
        return { node, text: body, message: 'Preview updated. Copy gives the HTML.', downloads: [{ label: '.md', name: 'document.md', data: input }, { label: '.html', name: 'document.html', mime: 'text/html;charset=utf-8', data: doc }] };
      } }]
    }
  };
  window.DevBox.mount(SPECS[document.body.dataset.tool]);
})();
