/* Re-creates PNG icons and the social image from icon.svg (needs Playwright). */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
(async () => {
  const svg = fs.readFileSync(path.join(root, 'assets/icons/icon.svg'), 'utf8');
  const uri = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
  const logo = 'data:image/webp;base64,' + fs.readFileSync(path.join(root, 'assets/images/tryone-logo-light.webp')).toString('base64');
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const p = await b.newPage();
  const shot = async (w, h, html, file, transparent) => {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<style>html,body{margin:0;background:transparent}img{display:block}</style>${html}`);
    await p.screenshot({ path: path.join(root, file), omitBackground: transparent });
  };
  for (const s of [180, 192, 512]) await shot(s, s, `<img src="${uri}" width="${s}" height="${s}">`, `assets/icons/icon-${s}.png`, true);
  await shot(512, 512, `<div style="width:512px;height:512px;background:#fff;display:grid;place-items:center"><img src="${uri}" width="512"></div>`, 'assets/icons/icon-maskable-512.png');
  await shot(1200, 630, `<div style="width:1200px;height:630px;box-sizing:border-box;padding:80px;background:#101210;color:#fff;font-family:system-ui,sans-serif"><div style="display:flex;gap:20px;align-items:center;font-size:40px;letter-spacing:2px"><img src="${logo}" width="260"><b style="color:#83D161">DEVBOX</b></div><div style="font-size:92px;font-weight:800;letter-spacing:-4px;line-height:1.05;margin-top:36px">Every Developer’s<br><span style="color:#83D161">Toolbox.</span></div><div style="font-size:30px;color:#A5ADA5;margin-top:36px">25 free tools · No signup · Runs in your browser</div></div>`, 'assets/images/og.png');
  await b.close();
})();
