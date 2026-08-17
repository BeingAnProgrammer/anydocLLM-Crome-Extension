import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = `${root}dist`;
const production = process.argv.includes('--production');

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

await build({
  entryPoints: [`${root}src/popup/popup.ts`],
  outdir: dist,
  bundle: true,
  splitting: true,
  format: 'esm',
  target: 'chrome110',
  minify: production,
  sourcemap: !production,
  logLevel: 'info',
});

// Static files the bundler doesn't touch: manifest, popup shell, icons, and
// the two WASM binaries — copied verbatim, same strategy as the web app's
// angular.json asset globs (see anydoc-wasm.service.ts / pdf-inspector-wasm.service.ts).
cpSync(`${root}manifest.json`, `${dist}/manifest.json`);
cpSync(`${root}src/popup/popup.html`, `${dist}/popup.html`);
cpSync(`${root}src/popup/popup.css`, `${dist}/popup.css`);
cpSync(`${root}public/icons`, `${dist}/icons`, { recursive: true });
cpSync(
  `${root}node_modules/@firecrawl/anydoc-wasm/anydoc_wasm_bg.wasm`,
  `${dist}/anydoc_wasm_bg.wasm`,
);
cpSync(
  `${root}node_modules/@firecrawl/pdf-inspector-wasm/pdf_inspector_wasm_bg.wasm`,
  `${dist}/pdf_inspector_wasm_bg.wasm`,
);

console.log('Built extension into dist/');
