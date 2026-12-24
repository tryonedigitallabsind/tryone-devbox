# Deployment

DevBox is static files. It needs no server code or database.

## 1. Set your address

The default is `https://tryonedigitallabsind.github.io/tryone-devbox`.

macOS / Linux:

    SITE_URL=https://devbox.example.org npm run build

Windows PowerShell:

    $env:SITE_URL="https://devbox.example.org"; npm run build

## 2. Publish

**Hostinger or any Apache / LiteSpeed host:** upload everything inside `dist/` (including the hidden `.htaccess`) to the domain's `public_html`. Use a domain or subdomain root; in a subfolder, change the `ErrorDocument` line in `.htaccess`.

**GitHub Pages:** in the repository choose Settings → Pages → Deploy from a branch → `main` / root.

**Netlify or Cloudflare Pages:** publish directory `dist`, build command `npm run build`.

## 3. Check

Open the site, visit a tool, switch the network off and reload. It should still work. Use https: offline support requires it.
