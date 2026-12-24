(function () {
  'use strict';
  const { h } = window.DevBox, G = window.DevBoxCore.generators;
  const check = (id, label, value = true) => ({ id, label, type: 'checkbox', value });

  const SPECS = {
    'uuid-generator': {
      auto: true, outputLabel: 'UUIDs', download: { name: 'uuids.txt' },
      options: [{ id: 'version', label: 'Version', type: 'select', value: '4', choices: [['4', 'v4 (random)'], ['7', 'v7 (time-ordered)']] }, { id: 'count', label: 'Quantity', type: 'number', value: '5' }],
      actions: [{ id: 'generate', label: 'Generate', run: ({ opts }) => { const u = G.uuids(opts.count, Number(opts.version)); return { text: u.join('\n'), message: `Generated ${u.length} UUID(s).` }; } }]
    },
    'password-generator': {
      auto: true, outputLabel: 'Password',
      options: [{ id: 'length', label: 'Length (8–256)', type: 'number', value: '20' }, check('upper', 'A–Z'), check('lower', 'a–z'), check('digits', '0–9'), check('symbols', 'Symbols'), check('noAmbiguous', 'Skip look-alikes (I l 1 O 0 o)', false)],
      actions: [{ id: 'generate', label: 'Generate', run: ({ opts }) => {
        const r = G.password(opts);
        const strength = r.entropy >= 100 ? 'very strong' : r.entropy >= 70 ? 'strong' : r.entropy >= 50 ? 'fair' : 'weak';
        return { text: r.password, message: `About ${r.entropy} bits of entropy (${strength}). Not saved anywhere.`, kind: r.entropy < 50 ? 'info' : 'ok' };
      } }]
    },
    'qr-generator': {
      input: { label: 'Text or link', placeholder: 'https://…', example: 'https://tryonedigitallabsind.com', rows: 6 }, live: false,
      options: [{ id: 'level', label: 'Error correction', type: 'select', value: 'M', choices: [['L', 'L · 7%'], ['M', 'M · 15%'], ['Q', 'Q · 25%'], ['H', 'H · 30%']] }],
      outputKind: 'node', outputLabel: 'QR code',
      actions: [{ id: 'generate', label: 'Generate', run: ({ input, opts }) => {
        const Q = window.DevBoxCore.qr, qr = Q.encode(input, opts.level), border = 4;
        const scale = Math.max(4, Math.floor(1024 / (qr.size + border * 2))), dim = (qr.size + border * 2) * scale;
        const canvas = h('canvas', { width: dim, height: dim, role: 'img', 'aria-label': 'Generated QR code', class: 'qr' });
        const c = canvas.getContext('2d');
        c.fillStyle = '#fff'; c.fillRect(0, 0, dim, dim); c.fillStyle = '#000';
        qr.modules.forEach((row, y) => row.forEach((on, x) => { if (on) c.fillRect((x + border) * scale, (y + border) * scale, scale, scale); }));
        const bin = atob(canvas.toDataURL('image/png').split(',')[1]);
        const png = new Blob([Uint8Array.from(bin, (ch) => ch.charCodeAt(0))], { type: 'image/png' });
        return { node: canvas, message: `QR version ${qr.version}, ${qr.bytes} bytes.`, downloads: [{ label: 'PNG', name: 'qr-code.png', data: png }, { label: 'SVG', name: 'qr-code.svg', mime: 'image/svg+xml', data: Q.toSvg(qr) }] };
      } }]
    },
    'hash-generator': {
      input: { label: 'Text to hash', placeholder: 'Any text', example: 'Every Developer’s Toolbox.' }, download: { name: 'hashes.txt' },
      options: [{ id: 'algorithm', label: 'Algorithm', type: 'select', value: 'all', choices: [['all', 'All three'], ['SHA-256', 'SHA-256'], ['SHA-384', 'SHA-384'], ['SHA-512', 'SHA-512']] }],
      actions: [{ id: 'hash', label: 'Hash', run: async ({ input, opts }) => {
        if (!input) throw new Error('Input is empty.');
        const algs = opts.algorithm === 'all' ? ['SHA-256', 'SHA-384', 'SHA-512'] : [opts.algorithm];
        const out = await Promise.all(algs.map((a) => G.hash(input, a)));
        return { text: algs.length === 1 ? out[0] : algs.map((a, i) => `${a}\n${out[i]}`).join('\n\n'), message: 'Hashed with Web Crypto.' };
      } }]
    },
    'random-number': {
      auto: true, outputLabel: 'Numbers', download: { name: 'random-numbers.txt' },
      options: [{ id: 'min', label: 'Minimum', type: 'number', value: '1' }, { id: 'max', label: 'Maximum', type: 'number', value: '100' }, { id: 'count', label: 'How many', type: 'number', value: '5' }, check('unique', 'No repeats', false)],
      actions: [{ id: 'generate', label: 'Generate', run: ({ opts }) => { const n = G.randomNumbers(opts); return { text: n.join('\n'), message: `Generated ${n.length} number(s).` }; } }]
    }
  };
  window.DevBox.mount(SPECS[document.body.dataset.tool]);
})();
