// Build: bundle the studio with esbuild (three.js included, so docs/ needs no
// CDN) and copy the page, stylesheet and self-hosted fonts into docs/.
import { build } from 'esbuild';
import { cpSync, mkdirSync, copyFileSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const fonts = {
  'inter-tight-latin.woff2': '@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2',
  'inter-tight-latin-ext.woff2': '@fontsource-variable/inter-tight/files/inter-tight-latin-ext-wght-normal.woff2',
  'fraunces-latin.woff2': '@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2',
  'fraunces-latin-ext.woff2': '@fontsource-variable/fraunces/files/fraunces-latin-ext-wght-normal.woff2',
  'manrope-wght.woff2': '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
};
rmSync('docs/assets', { recursive: true, force: true });
mkdirSync('docs/assets/fonts', { recursive: true });
for (const [out, src] of Object.entries(fonts)) copyFileSync(`node_modules/${src}`, `docs/assets/fonts/${out}`);

await build({
  entryPoints: ['src/studio/main.js'],
  bundle: true,
  format: 'esm',
  target: 'es2020',
  minify: true,
  outfile: 'docs/assets/studio.js',
  legalComments: 'linked',
});
cpSync('src/studio/studio.css', 'docs/assets/studio.css');
for (const f of ['favicon.png', 'apple-touch-icon.png']) cpSync(`src/studio/${f}`, `docs/assets/${f}`);

// Version-stamp the asset URLs so browsers fetch new files after every
// update (GitHub Pages lets browsers reuse cached files for a while).
const hash = createHash('sha256').update(readFileSync('docs/assets/studio.js')).update(readFileSync('docs/assets/studio.css')).digest('hex').slice(0, 10);
const page = readFileSync('src/studio/index.html', 'utf8')
  .replace('assets/studio.css', `assets/studio.css?v=${hash}`)
  .replace('assets/studio.js', `assets/studio.js?v=${hash}`);
writeFileSync('docs/index.html', page);
// The same page at the repository root (pointing into docs/), so the site
// opens at /payment-motion-studio/ directly whether Pages serves the branch
// root or the /docs folder.
writeFileSync('index.html', page.replaceAll('href="assets/', 'href="docs/assets/').replaceAll('src="assets/', 'src="docs/assets/'));
console.log('built');
