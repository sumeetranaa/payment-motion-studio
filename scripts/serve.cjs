// Tiny static server for docs/ plus a launcher for headless Chromium with
// software WebGL. Used by the capture and gate scripts (same process, so
// nothing is left running between commands).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', 'docs');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json', '.txt': 'text/plain' };

function serve(port = 4180) {
  const bytes = { total: 0 };
  const server = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p;
    if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    const buf = fs.readFileSync(f);
    bytes.total += buf.length;
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
    res.end(buf);
  });
  return new Promise((r) => server.listen(port, () => r({ server, url: `http://localhost:${port}`, bytes })));
}

const launch = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

// SwiftShader prints this on every WebGL page in headless mode, even one that
// only clears a canvas (verified in M0). It is not produced by this app.
const ENV_NOISE = /GPU stall due to ReadPixels/;

async function openStudio(browser, base, { width = 1440, height = 900, dsf = 1, query = 'still', reducedMotion = 'no-preference' } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dsf, reducedMotion });
  const logs = [];
  const external = [];
  page.on('console', (m) => { if (!ENV_NOISE.test(m.text())) logs.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
  page.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) external.push(r.url()); });
  await page.goto(`${base}/index.html?${query}`);
  await page.waitForFunction(() => window.__pm && window.__pm.ready, null, { timeout: 180000 });
  return { page, logs, external };
}

module.exports = { serve, launch, openStudio, ENV_NOISE };
