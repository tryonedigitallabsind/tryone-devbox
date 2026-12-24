/* Tiny local static server (no dependencies): node scripts/serve.js [folder] [port] */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webp': 'image/webp', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };

function serve(dir, port) {
  const root = path.resolve(dir);
  const server = http.createServer((req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch (e) { res.writeHead(400).end(); return; }
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(root, rel);
    const inside = file.startsWith(root + path.sep) && !rel.split('/').some((p) => p.startsWith('.'));
    fs.readFile(inside ? file : path.join(root, '404.html'), (err, data) => {
      if (err || !inside) {
        fs.readFile(path.join(root, '404.html'), (e2, nf) => { res.writeHead(404, { 'Content-Type': TYPES['.html'] }); res.end(nf || 'Not found'); });
        return;
      }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}
module.exports = serve;
if (require.main === module) {
  const dir = process.argv[2] || path.join(__dirname, '..');
  serve(dir, Number(process.argv[3]) || 8080).then((s) => console.log(`DevBox: http://localhost:${s.address().port}  (Ctrl+C to stop)`));
}
