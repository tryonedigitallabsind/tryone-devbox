# Testing

`npm test` covers the logic of all 25 tools (valid, invalid, empty, large, Unicode and edge cases) and checks the repository: every page exists, links resolve, no network APIs or HTML injection in shipped code.

`npm run test:e2e` drives a real browser. For each tool: example input, copy (Chromium), downloads, bad input, clear, reset and a 360 px wide screen. Also: file encoding, runaway regex, favourites and theme, keyboard shortcuts, 404, no outside requests, opening from disk and offline use.

Choose the engine with `BROWSER=chromium|firefox|webkit`.

## Results for 1.0.0 (Linux, 25 December 2026)

| Suite | Result |
| --- | --- |
| Unit and repository | 30 of 30 passed |
| Chromium | 86 of 86 passed |
| Firefox | 86 of 86 passed |
| WebKit | 85 of 85 passed (the file-from-disk test is not run) |

QR output was decoded with the ZXing library: 94 of 94 codes matched, covering versions 1 to 40.

## Not covered

Real Safari, Edge, Windows, macOS and physical phones; the "install app" prompt; screen reader testing. Please check these before a public launch.
