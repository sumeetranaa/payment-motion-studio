const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  for (const f of fs.readdirSync(__dirname).filter((f) => /^\d-.*\.html$/.test(f))) {
    const p = await b.newPage({ viewport: { width: 1440, height: 952 }, deviceScaleFactor: 2 });
    await p.goto('file://' + path.join(__dirname, f)); await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(__dirname, f.replace('.html', '.png')) }); await p.close();
  }
  await b.close();
})();
