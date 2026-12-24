(function () {
  'use strict';
  const { h } = window.DevBox, D = window.DevBoxCore.developer;

  /* Regex runs in a throwaway worker so a runaway pattern can be terminated. */
  function runRegex(pattern, flags, text, replacement) {
    D.regexCheck(pattern, flags, text);
    return new Promise((resolve, reject) => {
      const code = `${D.regexRun.toString()}\nonmessage=function(e){var d=e.data;try{postMessage({ok:regexRun(d[0],d[1],d[2],d[3])})}catch(x){postMessage({error:x.message})}}`;
      const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      let worker;
      try { worker = new Worker(url); } catch (e) { URL.revokeObjectURL(url); reject(new Error('This browser blocked the background worker needed to test safely. Run DevBox from a local server.')); return; }
      const done = () => { clearTimeout(timer); worker.terminate(); URL.revokeObjectURL(url); };
      const timer = setTimeout(() => { done(); reject(new Error('Stopped after 2 seconds: this pattern is too slow on this text (catastrophic backtracking).')); }, 2000);
      worker.onmessage = (e) => { done(); e.data.error ? reject(new Error(e.data.error)) : resolve(e.data.ok); };
      worker.onerror = () => { done(); reject(new Error('The regex worker failed to run.')); };
      worker.postMessage([pattern, flags, text, replacement]);
    });
  }
  function highlight(text, matches) {
    const box = h('pre', { class: 'hl' });
    let at = 0;
    for (const m of matches) {
      if (m.index < at || !m.match) continue;
      box.append(text.slice(at, m.index), h('mark', {}, m.match));
      at = m.index + m.match.length;
      if (box.childNodes.length > 2000) break;
    }
    box.append(text.slice(at, at + 20000));
    return box;
  }
  const indent = { id: 'indent', label: 'Indent', type: 'select', value: '2', choices: [['2', '2 spaces'], ['4', '4 spaces']] };

  const SPECS = {
    'regex-tester': {
      input: { label: 'Test text', placeholder: 'Text to search', example: 'Contact: hello@example.com, support@example.org', rows: 8 }, stack: true,
      options: [{ id: 'pattern', label: 'Pattern', type: 'text', value: '', placeholder: '(\\w+)@(\\w+)', size: 36 }, { id: 'flags', label: 'Flags', type: 'text', value: 'g', size: 8 }, { id: 'replacement', label: 'Replacement (for Replace)', type: 'text', value: '' }],
      exampleOptions: { pattern: '(\\w+)@(\\w+\\.\\w+)', flags: 'g', replacement: '$1 at $2' }, clearOptions: ['pattern', 'replacement'], outputKind: 'node', outputLabel: 'Matches', live: false,
      actions: [
        { id: 'test', label: 'Test', run: async ({ input, opts }) => {
          const { matches } = await runRegex(opts.pattern, opts.flags, input, null);
          const report = JSON.stringify(matches, null, 2);
          if (!matches.length) return { node: h('p', { class: 'muted' }, 'No matches.'), text: '', kind: 'info', message: 'The pattern is valid but matched nothing.' };
          const node = h('div', {}, highlight(input, matches), h('ol', { class: 'matches' }, matches.slice(0, 200).map((m) => h('li', {}, h('code', {}, m.match || '(empty)'), ` at ${m.index}`, m.groups.length ? h('span', { class: 'muted' }, ' · groups: ' + m.groups.map((g, i) => `$${i + 1}=${g === undefined ? '—' : g}`).join('  ')) : null))));
          return { node, text: report, message: `${matches.length} match(es)${matches.length >= 1000 ? ' (stopped at 1,000)' : ''}.`, downloads: [{ label: 'Download', name: 'matches.json', mime: 'application/json', data: report }] };
        } },
        { id: 'replace', label: 'Replace', run: async ({ input, opts }) => {
          const { replaced } = await runRegex(opts.pattern, opts.flags, input, opts.replacement);
          return { node: h('pre', { class: 'hl' }, replaced), text: replaced, message: replaced === input ? 'Nothing changed.' : 'Replaced.', downloads: [{ label: 'Download', name: 'replaced.txt', data: replaced }] };
        } }
      ]
    },
    'timestamp-converter': {
      input: { label: 'Timestamp or date', placeholder: '1767225600 or 2026-01-01T00:00:00Z', example: '1767225600', rows: 3 }, download: { name: 'timestamp.txt' },
      actions: [
        { id: 'convert', label: 'Convert', run: ({ input }) => {
          const r = D.timestamp(input), d = new Date(r.ms);
          return { text: [`Read as:        ${r.unit}`, `Unix seconds:   ${r.seconds}`, `Unix millis:    ${r.ms}`, `ISO 8601 (UTC): ${r.iso}`, `UTC:            ${r.utc}`, `Local:          ${d.toString()}`].join('\n'), message: `Converted (read as ${r.unit}).` };
        } },
        { id: 'now', label: 'Use current time', run: () => { const r = D.timestamp(String(Date.now())); return { text: [`Unix seconds:   ${r.seconds}`, `Unix millis:    ${r.ms}`, `ISO 8601 (UTC): ${r.iso}`, `Local:          ${new Date(r.ms).toString()}`].join('\n'), message: 'Current time.' }; } }
      ]
    },
    'css-formatter': {
      input: { label: 'CSS input', placeholder: '.a{color:red}', example: '/* card */\n.card{display:flex;gap:8px;width:calc(100% - 2rem)}@media (max-width:600px){.card:hover{color:#83D161;content:"a;b"}}' }, options: [indent], download: { name: 'styles.css', mime: 'text/css' },
      actions: [
        { id: 'format', label: 'Format', run: ({ input, opts }) => ({ text: D.cssFormat(input, opts.indent), message: 'Formatted.' }) },
        { id: 'minify', label: 'Minify', run: ({ input }) => { const out = D.cssMinify(input); return { text: out, message: `Minified: ${input.length.toLocaleString()} → ${out.length.toLocaleString()} characters.` }; } }
      ]
    },
    'sql-formatter': {
      input: { label: 'SQL input', placeholder: 'select * from t', example: "select u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.active = true and u.city in ('Siliguri','Gangtok') group by u.id, u.name order by orders desc limit 10;" },
      options: [{ id: 'upper', label: 'Uppercase keywords', type: 'checkbox', value: true }, indent], download: { name: 'query.sql' },
      actions: [{ id: 'format', label: 'Format', run: ({ input, opts }) => ({ text: D.sqlFormat(input, opts), message: 'Formatted (layout only, not validated).' }) }]
    },
    'xml-formatter': {
      input: { label: 'XML input', placeholder: '<root/>', example: '<?xml version="1.0"?><catalog><tool id="1"><name>Formatter &amp; Validator</name><free>true</free></tool></catalog>' }, options: [indent], download: { name: 'document.xml', mime: 'application/xml' },
      actions: [
        { id: 'format', label: 'Format', run: ({ input, opts }) => ({ text: D.xmlFormat(input, opts.indent), message: 'Formatted. The XML is well-formed.' }) },
        { id: 'validate', label: 'Validate', run: ({ input }) => { D.xmlParse(input); return { text: 'Well-formed XML.', message: 'Well-formed XML.' }; } }
      ]
    }
  };
  window.DevBox.mount(SPECS[document.body.dataset.tool]);
})();
