# Security policy

## Reporting

Please do not open a public issue for a vulnerability. Email businessdevelopmentofficer@tryonedigitallabsind.com with steps to reproduce. We aim to reply within 7 days.

## Supported versions

The latest release.

## Design

- Content Security Policy on every page: scripts and styles only from the app itself, `connect-src 'none'`.
- No third-party runtime code, analytics or cookies.
- User content is written to the page as text, never as HTML.
- Passwords, UUIDs and random numbers use `crypto.getRandomValues`; hashes use Web Crypto.
- Regular expressions run in a terminable worker.

## Known limits

- `frame-ancestors` cannot be set from HTML. `_headers` and `.htaccess` add it on hosts that read them; GitHub Pages does not.
- The JWT tool decodes only. It never verifies signatures.
- Browser extensions and clipboard managers can read what you type or copy.
