# Contributing

Thank you for helping.

## Ground rules

- Tools run entirely in the browser. No network requests, API keys, analytics or accounts.
- No third-party runtime libraries without prior discussion in an issue.
- Never use `innerHTML` or `eval` with user content. Build DOM nodes and set text.
- Never save what a user types.
- Never show success when an operation failed.

## Add a tool

1. Add its metadata to `assets/js/registry.js`.
2. Put pure logic in `assets/js/core/<category>.js` (no DOM, so it can be tested).
3. Add its UI spec to `tools/<category>/<category>.js`.
4. Add unit tests in `tests/unit/` and a bad-input case in `tests/e2e/run.js`.
5. Run `npm run build && npm test && npm run test:e2e`.
6. Commit the generated files too.

## Pull requests

Keep them small, describe what changed and how you tested it.
