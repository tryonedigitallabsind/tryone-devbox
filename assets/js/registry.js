/* Tool metadata: single source of truth for pages, navigation, search and docs. */
(function (root) {
  'use strict';
  const categories = [
    { id: 'json', name: 'JSON & Data', short: 'JSON', blurb: 'Format, check and convert JSON.' },
    { id: 'encoding', name: 'Encoding & Decoding', short: 'Encoding', blurb: 'Base64, URLs, entities, tokens and code points.' },
    { id: 'generators', name: 'Generators', short: 'Generators', blurb: 'IDs, passwords, QR codes, hashes and numbers.' },
    { id: 'text', name: 'Text Tools', short: 'Text', blurb: 'Count, convert, compare and preview text.' },
    { id: 'developer', name: 'Developer Utilities', short: 'Developer', blurb: 'Regex, time, CSS, SQL and XML.' }
  ];
  // id, category, name, glyph, summary, keywords, steps, limits, popular
  const T = (id, category, name, glyph, summary, keywords, steps, limits, popular) =>
    ({ id, category, name, glyph, summary, keywords, steps, limits, popular: !!popular });
  const tools = [
    T('json-formatter', 'json', 'JSON Formatter', '{ }', 'Pretty-print JSON with your choice of indentation.', 'beautify pretty indent', ['Paste JSON into the input.', 'Choose the indent size.', 'Press Format.'], 'Input up to 5 MB. Comments and trailing commas are not valid JSON. Number text is kept exactly as written.', true),
    T('json-validator', 'json', 'JSON Validator', '{✓}', 'Check JSON and find the exact line and column of an error.', 'lint check verify', ['Paste JSON into the input.', 'Press Validate.', 'Fix the reported line if it fails.'], 'Checks syntax only (RFC 8259). It does not validate against a JSON Schema.'),
    T('json-minifier', 'json', 'JSON Minifier', '{-}', 'Strip whitespace from JSON to shrink it.', 'compress compact', ['Paste JSON into the input.', 'Press Minify.'], 'Input up to 5 MB.'),
    T('json-to-csv', 'json', 'JSON to CSV', 'CSV', 'Turn an array of JSON objects into a spreadsheet-ready CSV.', 'convert excel spreadsheet export', ['Paste a JSON array of objects.', 'Pick a delimiter.', 'Press Convert, then download.'], 'Nested objects become dotted columns. Arrays stay as JSON text in one cell. With formula protection on, text cells starting with = + - @ get a leading apostrophe. Numbers above 2^53 lose precision.', true),
    T('json-tree', 'json', 'JSON Tree Viewer', '├─', 'Explore nested JSON as a collapsible tree.', 'explore browse viewer', ['Paste JSON into the input.', 'Press View tree.', 'Open and close branches with click or Enter.'], 'Each branch shows up to 500 children. Numbers above 2^53 lose precision in the tree.'),
    T('base64', 'encoding', 'Base64 Encoder / Decoder', 'b64', 'Encode and decode UTF-8 text as Base64 or Base64URL.', 'encode decode', ['Type or paste text.', 'Press Encode or Decode.', 'Turn on URL-safe for tokens and links.'], 'Text input only. If decoded bytes are not valid UTF-8 you can download them as a binary file.', true),
    T('url-encoder', 'encoding', 'URL Encoder / Decoder', '%20', 'Percent-encode and decode URLs and query values.', 'uri percent query string', ['Paste the text or URL.', 'Choose component or full URL mode.', 'Press Encode or Decode.'], 'Full URL mode keeps characters such as : / ? & # unchanged.'),
    T('html-entities', 'encoding', 'HTML Entity Encoder / Decoder', '&;', 'Escape HTML characters or decode entities back to text.', 'escape unescape', ['Paste text or HTML.', 'Press Encode or Decode.'], 'Decoded output is shown as plain text and is never rendered.'),
    T('jwt-decoder', 'encoding', 'JWT Decoder', 'JWT', 'Read a token header and payload locally.', 'json web token auth bearer claims', ['Paste a token (header.payload.signature).', 'Press Decode.'], 'Decoding is NOT verification. The signature is never checked. Encrypted tokens (JWE) are not supported. Tokens are never stored.', true),
    T('unicode-converter', 'encoding', 'Unicode Converter', 'U+', 'Convert between text, code points, escapes and UTF-8 bytes.', 'codepoint utf8 escape hex', ['Pick an output format.', 'Press To code to convert text, or To text to reverse it.'], 'Works with code points; combined emoji appear as several values.'),
    T('uuid-generator', 'generators', 'UUID Generator', 'id', 'Create random (v4) or time-ordered (v7) UUIDs in bulk.', 'guid unique identifier', ['Choose version and quantity.', 'Press Generate.'], 'Up to 1,000 at a time. v7 values include the current time.', true),
    T('password-generator', 'generators', 'Secure Password Generator', '**', 'Strong passwords from your browser’s secure random source.', 'random passphrase security', ['Set length and character types.', 'Press Generate.', 'Store it in a password manager.'], 'Passwords are never saved. Your clipboard can be read by other apps.', true),
    T('qr-generator', 'generators', 'QR Code Generator', 'QR', 'Make QR codes for links and text, export PNG or SVG.', 'barcode scan link', ['Enter a link or text.', 'Pick error correction.', 'Press Generate and download.'], 'Byte mode only; capacity is about 2,900 bytes at level L. Always test-scan before printing.', true),
    T('hash-generator', 'generators', 'Hash Generator', '#', 'SHA-256, SHA-384 and SHA-512 using Web Crypto.', 'sha checksum digest', ['Enter text.', 'Press Hash.'], 'Text only, hashed as UTF-8. Plain SHA hashes are not suitable for storing passwords.'),
    T('random-number', 'generators', 'Random Number Generator', '42', 'Unbiased random integers, with or without repeats.', 'dice lottery pick', ['Set minimum, maximum and count.', 'Press Generate.'], 'Integers within ±9,007,199,254,740,991. Up to 10,000 values.'),
    T('word-counter', 'text', 'Word Counter', 'Aa', 'Words, characters, sentences, paragraphs and reading time.', 'count characters length', ['Type or paste text. Counts update as you type.'], 'Sentence counting is approximate. Reading time assumes 225 words per minute.', true),
    T('case-converter', 'text', 'Text Case Converter', 'aB', 'UPPER, lower, Title, camelCase, snake_case and more.', 'uppercase lowercase camel kebab', ['Paste text.', 'Press the case you want.'], 'Title and sentence case follow simple rules, not a style guide.'),
    T('text-diff', 'text', 'Text Diff Checker', '±', 'Compare two texts line by line.', 'compare difference', ['Paste the original and changed text.', 'Press Compare.'], 'Line-based. Very different texts over about 2,000 changed lines are refused.'),
    T('lorem-ipsum', 'text', 'Lorem Ipsum Generator', '¶', 'Placeholder paragraphs, sentences or words for layouts.', 'dummy filler', ['Choose a unit and quantity.', 'Press Generate.'], 'Up to 200 paragraphs or sentences, or 5,000 words.'),
    T('markdown-editor', 'text', 'Markdown Editor', 'M↓', 'Write Markdown with a safe live preview.', 'md preview readme', ['Type Markdown on the left.', 'Read the preview on the right.', 'Download .md or .html.'], 'Supports headings, emphasis, lists, quotes, code, links, rules and tables. Raw HTML is shown as text. Images appear as links. Not a full CommonMark engine.'),
    T('regex-tester', 'developer', 'Regex Tester', '.*', 'Test JavaScript regular expressions and see groups.', 'regular expression match replace', ['Enter a pattern and flags.', 'Paste test text.', 'Press Test or Replace.'], 'JavaScript syntax only. Runs in a background worker and stops after 2 seconds; Safari may instead give up early and report no match. Up to 1,000 matches.', true),
    T('timestamp-converter', 'developer', 'Timestamp Converter', '⏱', 'Unix time to readable dates and back.', 'epoch unix date iso', ['Enter a Unix timestamp or a date.', 'Press Convert.'], 'Unit is auto-detected from size (s, ms, µs, ns). Dates without a zone are read as your local time.', true),
    T('css-formatter', 'developer', 'CSS Formatter / Minifier', 'css', 'Tidy or compress stylesheets.', 'style beautify minify', ['Paste CSS.', 'Press Format or Minify.'], 'Plain CSS. SCSS or Less line comments are not supported.'),
    T('sql-formatter', 'developer', 'SQL Formatter', 'sql', 'Make long queries readable.', 'query database beautify', ['Paste SQL.', 'Press Format.'], 'A layout tool, not a validator. Stored procedures and vendor-specific syntax may format imperfectly.'),
    T('xml-formatter', 'developer', 'XML Formatter / Validator', '</>', 'Check XML is well-formed and indent it.', 'validate lint markup', ['Paste XML.', 'Press Format or Validate.'], 'Checks well-formedness only, not DTD or XSD. External entities are never loaded. Elements with mixed text are kept on one line.')
  ];
  const api = { categories, tools, byId: (id) => tools.find((t) => t.id === id), pathOf: (t) => `tools/${t.category}/${t.id}.html` };
  root.DevBoxRegistry = api;
  if (typeof module === 'object') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
