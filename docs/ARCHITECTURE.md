# How it fits together

| Path | Purpose |
| --- | --- |
| `assets/js/registry.js` | The list of tools. Pages, menus, search and docs come from it. |
| `assets/js/core/` | Pure logic for each category. Runs in the browser and in Node tests. |
| `assets/js/shell.js` | Header, sidebar, search, favourites, theme, shortcuts. |
| `assets/js/workbench.js` | The shared input / options / output screen. |
| `tools/<category>/` | UI definitions and one generated HTML page per tool. |
| `scripts/build.js` | Writes pages, service worker, sitemap and `dist/`. |

Decisions, in plain words:

- **No framework.** Less to download and nothing extra to trust.
- **Plain scripts instead of ES modules**, so `index.html` works when opened from disk.
- **One page per tool**, so each has its own address and description for search engines, and loads only its category's code.
- **Own QR, XML, CSS, SQL and Markdown code**, to avoid libraries. Each tool page lists its limits.
