// Build: bundle the studio with esbuild (three.js included, so docs/ needs no
// CDN) and copy the page, stylesheet and self-hosted fonts into docs/.
import { build } from 'esbuild';
import { cpSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';

const fonts = {
  'inter-tight-latin.woff2': '@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2',
  'inter-tight-latin-ext.woff2': '@fontsource-variable/inter-tight/files/inter-tight-latin-ext-wght-normal.woff2',
  'fraunces-latin.woff2': '@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2',
  'fraunces-latin-ext.woff2': '@fontsource-variable/fraunces/files/fraunces-latin-ext-wght-normal.woff2',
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
cpSync('src/studio/index.html', 'docs/index.html');
console.log('built');
