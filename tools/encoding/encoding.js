(function () {
  'use strict';
  const E = window.DevBoxCore.encoding;
  const txt = { name: 'output.txt' };
  const b64 = (s) => E.bytesToBase64(new TextEncoder().encode(s), true);
  const sampleJwt = [b64('{"alg":"HS256","typ":"JWT"}'), b64('{"sub":"1234567890","name":"Demo User","iat":1767225600,"exp":2082758400}'), 'c2FtcGxlLXNpZ25hdHVyZS1ub3QtcmVhbA'].join('.');
  const entity = (name) => {
    if (!/^[a-zA-Z][a-zA-Z0-9]{1,31}$/.test(name)) return null;
    const v = new DOMParser().parseFromString(`&${name};`, 'text/html').documentElement.textContent;
    return v.endsWith(';') && v.length > 1 ? null : v;
  };
  const modeOpts = [
    { id: 'mode', label: 'Mode', type: 'select', value: 'component', choices: [['component', 'Component (query value)'], ['full', 'Full URL']] },
    { id: 'plus', label: 'Spaces as +', type: 'checkbox', value: false }
  ];
  const format = { id: 'format', label: 'Format', type: 'select', value: 'uplus', choices: [['uplus', 'U+XXXX'], ['js', 'JavaScript \\uXXXX'], ['html', 'HTML &#x…;'], ['decimal', 'Decimal'], ['utf8', 'UTF-8 bytes (hex)']] };

  const SPECS = {
    base64: {
      input: { label: 'Input', placeholder: 'Text to encode, or Base64 to decode', example: 'Hello, DevBox! नमस्ते 👋' },
      options: [{ id: 'urlSafe', label: 'URL-safe (encode)', type: 'checkbox', value: false }],
      download: txt,
      fileInput: { label: 'Encode a file…', read: async (file) => {
        if (file.size > 2 * 1024 * 1024) throw new Error('File is larger than the 2 MB limit.');
        const u = new Uint8Array(await file.arrayBuffer());
        if (!u.length) throw new Error('The file is empty.');
        return { text: E.bytesToBase64(u, false), message: `Encoded ${file.name} (${u.length.toLocaleString()} bytes) locally.` };
      } },
      actions: [
        { id: 'encode', label: 'Encode', run: ({ input, opts }) => ({ text: E.base64Encode(input, opts.urlSafe), message: 'Encoded.' }) },
        { id: 'decode', label: 'Decode', run: ({ input }) => {
          const r = E.base64Decode(input);
          if (r.text !== null) return { text: r.text, message: 'Decoded.' };
          return { text: '', kind: 'info', message: `Decoded ${r.bytes.length} bytes of binary data (not UTF-8 text). Use Download.`, downloads: [{ label: 'Download .bin', name: 'decoded.bin', mime: 'application/octet-stream', data: new Blob([r.bytes]) }] };
        } }
      ]
    },
    'url-encoder': {
      input: { label: 'Input', placeholder: 'https://example.com/?q=hello world', example: 'name=Tryone Digital Labs&city=सिलीगुड़ी' }, options: modeOpts, download: txt,
      actions: [
        { id: 'encode', label: 'Encode', run: ({ input, opts }) => ({ text: E.urlEncode(input, opts), message: 'Encoded.' }) },
        { id: 'decode', label: 'Decode', run: ({ input, opts }) => ({ text: E.urlDecode(input, opts), message: 'Decoded.' }) }
      ]
    },
    'html-entities': {
      input: { label: 'Input', placeholder: '<p>Fish & chips</p>', example: '<a href="#">Fish & chips © 2026</a>' },
      options: [{ id: 'all', label: 'Also encode non-ASCII', type: 'checkbox', value: false }], download: txt,
      actions: [
        { id: 'encode', label: 'Encode', run: ({ input, opts }) => ({ text: E.htmlEncode(input, opts.all), message: 'Encoded.' }) },
        { id: 'decode', label: 'Decode', run: ({ input }) => ({ text: E.htmlDecode(input, entity), message: 'Decoded (shown as plain text).' }) }
      ]
    },
    'jwt-decoder': {
      input: { label: 'Token', placeholder: 'eyJhbGciOi…', example: sampleJwt, rows: 8 }, outputLabel: 'Decoded (signature NOT verified)', download: { name: 'jwt-decoded.json', mime: 'application/json' },
      actions: [{ id: 'decode', label: 'Decode', run: ({ input }) => {
        const r = E.jwtDecode(input);
        return { text: JSON.stringify({ header: r.header, payload: r.payload }, null, 2), kind: 'info', message: ['Decoded only — the signature was NOT verified.', ...r.notes].join(' · ') };
      } }]
    },
    'unicode-converter': {
      input: { label: 'Input', placeholder: 'Text, or code values', example: 'DevBox ✓ नमस्ते 🚀' }, options: [format], download: txt,
      actions: [
        { id: 'to', label: 'To code', run: ({ input, opts }) => ({ text: E.toUnicode(input, opts.format), message: 'Converted to code values.' }) },
        { id: 'from', label: 'To text', run: ({ input, opts }) => ({ text: E.fromUnicode(input, opts.format), message: 'Converted to text.' }) }
      ]
    }
  };
  window.DevBox.mount(SPECS[document.body.dataset.tool]);
})();
