// Build: bundle JS with esbuild (three.js included, so docs/ needs no CDN),
// copy CSS and self-hosted fonts into docs/.
import { build } from 'esbuild';
import { cpSync, mkdirSync, copyFileSync } from 'node:fs';

const fonts = {
  'instrument-serif-400.woff2': '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2',
  'inter-tight-wght.woff2': '@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2',
  'archivo-standard.woff2': '@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2',
  'jetbrains-mono-400.woff2': '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2',
  'jetbrains-mono-500.woff2': '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2',
  'fraunces-full.woff2': '@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2',
  'manrope-wght.woff2': '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
  'ibm-plex-mono-400.woff2': '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2',
};
mkdirSync('docs/assets/fonts', { recursive: true });
for (const [out, src] of Object.entries(fonts)) copyFileSync(`node_modules/${src}`, `docs/assets/fonts/${out}`);

mkdirSync('docs/m0', { recursive: true });
await build({
  entryPoints: ['src/m0/main.js'],
  bundle: true,
  format: 'esm',
  target: 'es2020',
  minify: true,
  outfile: 'docs/m0/app.js',
  legalComments: 'linked',
});
cpSync('src/m0/style.css', 'docs/m0/style.css');
cpSync('src/m0/index.html', 'docs/m0/index.html');
console.log('built');
