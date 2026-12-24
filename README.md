<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/images/tryone-logo-light.webp">
  <img src="assets/images/tryone-logo.webp" alt="Tryone Digital Labs" width="220">
</picture>

**Use it now: [https://tryonedigitallabsind.github.io/tryone-devbox/](https://tryonedigitallabsind.github.io/tryone-devbox/)**

# TRYONE DEVBOX

**Every Developer's Toolbox.** 25 free developer tools that run in your browser. No signup, no API keys, nothing uploaded.

Built by [Tryone Digital Labs](https://tryonedigitallabsind.com) · Tryone Open Source Initiative · MIT

![Home page](screenshots/home.png)

| SQL Formatter | QR Code Generator |
| --- | --- |
| ![SQL Formatter](screenshots/sql-formatter.png) | ![QR Code Generator](screenshots/qr-generator.png) |

| Light theme | Mobile |
| --- | --- |
| ![Markdown editor in light theme](screenshots/markdown-light.png) | <img src="screenshots/mobile-home.png" alt="Mobile home page" width="260"> |

## Features

- 25 tools with input, output, copy, clear, reset, example and error messages; download where it makes sense
- Search (`/` or `Ctrl+K`), category filters, favourites, recently used
- Keyboard shortcuts (press `?`), dark and light themes
- Installable PWA with offline support
- No frameworks and no third-party runtime code
- Strict Content Security Policy that blocks outgoing data connections

## Tool directory

### JSON & Data

| Tool | What it does | Limitations |
| --- | --- | --- |
| [JSON Formatter](tools/json/json-formatter.html) | Pretty-print JSON with your choice of indentation. | Input up to 5 MB. Comments and trailing commas are not valid JSON. Number text is kept exactly as written. |
| [JSON Validator](tools/json/json-validator.html) | Check JSON and find the exact line and column of an error. | Checks syntax only (RFC 8259). It does not validate against a JSON Schema. |
| [JSON Minifier](tools/json/json-minifier.html) | Strip whitespace from JSON to shrink it. | Input up to 5 MB. |
| [JSON to CSV](tools/json/json-to-csv.html) | Turn an array of JSON objects into a spreadsheet-ready CSV. | Nested objects become dotted columns. Arrays stay as JSON text in one cell. With formula protection on, text cells starting with = + - @ get a leading apostrophe. Numbers above 2^53 lose precision. |
| [JSON Tree Viewer](tools/json/json-tree.html) | Explore nested JSON as a collapsible tree. | Each branch shows up to 500 children. Numbers above 2^53 lose precision in the tree. |

### Encoding & Decoding

| Tool | What it does | Limitations |
| --- | --- | --- |
| [Base64 Encoder / Decoder](tools/encoding/base64.html) | Encode and decode UTF-8 text as Base64 or Base64URL. | Text input only. If decoded bytes are not valid UTF-8 you can download them as a binary file. |
| [URL Encoder / Decoder](tools/encoding/url-encoder.html) | Percent-encode and decode URLs and query values. | Full URL mode keeps characters such as : / ? & # unchanged. |
| [HTML Entity Encoder / Decoder](tools/encoding/html-entities.html) | Escape HTML characters or decode entities back to text. | Decoded output is shown as plain text and is never rendered. |
| [JWT Decoder](tools/encoding/jwt-decoder.html) | Read a token header and payload locally. | Decoding is NOT verification. The signature is never checked. Encrypted tokens (JWE) are not supported. Tokens are never stored. |
| [Unicode Converter](tools/encoding/unicode-converter.html) | Convert between text, code points, escapes and UTF-8 bytes. | Works with code points; combined emoji appear as several values. |

### Generators

| Tool | What it does | Limitations |
| --- | --- | --- |
| [UUID Generator](tools/generators/uuid-generator.html) | Create random (v4) or time-ordered (v7) UUIDs in bulk. | Up to 1,000 at a time. v7 values include the current time. |
| [Secure Password Generator](tools/generators/password-generator.html) | Strong passwords from your browser’s secure random source. | Passwords are never saved. Your clipboard can be read by other apps. |
| [QR Code Generator](tools/generators/qr-generator.html) | Make QR codes for links and text, export PNG or SVG. | Byte mode only; capacity is about 2,900 bytes at level L. Always test-scan before printing. |
| [Hash Generator](tools/generators/hash-generator.html) | SHA-256, SHA-384 and SHA-512 using Web Crypto. | Text only, hashed as UTF-8. Plain SHA hashes are not suitable for storing passwords. |
| [Random Number Generator](tools/generators/random-number.html) | Unbiased random integers, with or without repeats. | Integers within ±9,007,199,254,740,991. Up to 10,000 values. |

### Text Tools

| Tool | What it does | Limitations |
| --- | --- | --- |
| [Word Counter](tools/text/word-counter.html) | Words, characters, sentences, paragraphs and reading time. | Sentence counting is approximate. Reading time assumes 225 words per minute. |
| [Text Case Converter](tools/text/case-converter.html) | UPPER, lower, Title, camelCase, snake_case and more. | Title and sentence case follow simple rules, not a style guide. |
| [Text Diff Checker](tools/text/text-diff.html) | Compare two texts line by line. | Line-based. Very different texts over about 2,000 changed lines are refused. |
| [Lorem Ipsum Generator](tools/text/lorem-ipsum.html) | Placeholder paragraphs, sentences or words for layouts. | Up to 200 paragraphs or sentences, or 5,000 words. |
| [Markdown Editor](tools/text/markdown-editor.html) | Write Markdown with a safe live preview. | Supports headings, emphasis, lists, quotes, code, links, rules and tables. Raw HTML is shown as text. Images appear as links. Not a full CommonMark engine. |

### Developer Utilities

| Tool | What it does | Limitations |
| --- | --- | --- |
| [Regex Tester](tools/developer/regex-tester.html) | Test JavaScript regular expressions and see groups. | JavaScript syntax only. Runs in a background worker and stops after 2 seconds; Safari may instead give up early and report no match. Up to 1,000 matches. |
| [Timestamp Converter](tools/developer/timestamp-converter.html) | Unix time to readable dates and back. | Unit is auto-detected from size (s, ms, µs, ns). Dates without a zone are read as your local time. |
| [CSS Formatter / Minifier](tools/developer/css-formatter.html) | Tidy or compress stylesheets. | Plain CSS. SCSS or Less line comments are not supported. |
| [SQL Formatter](tools/developer/sql-formatter.html) | Make long queries readable. | A layout tool, not a validator. Stored procedures and vendor-specific syntax may format imperfectly. |
| [XML Formatter / Validator](tools/developer/xml-formatter.html) | Check XML is well-formed and indent it. | Checks well-formedness only, not DTD or XSD. External entities are never loaded. Elements with mixed text are kept on one line. |

## Installation

Download or clone this repository. There is nothing to install to use it:

```bash
git clone https://github.com/tryonedigitallabsind/tryone-devbox.git
```

Then double-click `index.html`. All tools work from disk. Installing as an app and the offline cache need a web address (localhost or https).

## Local development

Needs [Node.js](https://nodejs.org) 20 or newer.

| Command | What it does |
| --- | --- |
| `npm start` | Serves the app at http://localhost:8080 |
| `npm run build` | Regenerates pages, service worker, sitemap and `dist/` |
| `npm test` | Unit and repository tests (no packages needed) |
| `npm run test:e2e` | Browser tests (run `npm install` and `npx playwright install` first) |

HTML pages, `sw.js`, `manifest.json`, `robots.txt`, `sitemap.xml`, `_headers` and `.htaccess` are generated. Edit `scripts/build.js`, then run `npm run build`. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Deployment

Upload the contents of `dist/` to any static host. Set your address first so canonical links, social cards and the sitemap are right. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Privacy

Input is processed on your device and is never saved or sent. Only theme, favourites and recent tool names are kept in localStorage. Details: [privacy.html](privacy.html) and [SECURITY.md](SECURITY.md).

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## Roadmap

Ideas, not yet built:

- YAML and TOML converters
- JSON Schema validation
- HMAC generator
- QR code colours and logo
- Hindi and Bengali interface

## Licence

[MIT](LICENSE) © 2026 Tryone Digital Labs

## Brand assets

The Tryone Digital Labs name and logo (including `assets/images/tryone-logo*.webp` and the icons in `assets/icons/`) belong to Tryone Digital Labs and are not covered by the MIT licence. Forks should replace them with their own.
