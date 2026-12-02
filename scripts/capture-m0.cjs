// Serve docs/ on a local port and capture the three direction stills.
// Usage: node scripts/capture-m0.cjs <outDir>
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', 'docs');
const out = path.resolve(process.argv[2] || '_build/passes/m0');
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p;
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(4173, r));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const scale = Number(process.env.DSF || 2);
  for (const dir of (process.env.DIRS || 'a,b,c').split(',')) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale });
    const logs = [];
    const external = [];
    page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`));
    page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
    page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4173')) external.push(r.url()); });
    const t0 = Date.now();
    await page.goto(`http://localhost:4173/m0/index.html?dir=${dir}`);
    await page.waitForFunction(() => window.__pm && window.__pm.ready, null, { timeout: 180000 });
    const info = await page.evaluate(() => window.__pm);
    await page.screenshot({ path: path.join(out, `direction-${dir}.png`) });
    console.log(dir, JSON.stringify(info), `${Date.now() - t0}ms`, 'logs:', logs.length ? logs.join(' | ') : 'none', 'external:', external.length);
    await page.close();
  }
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
