// Bundles the game into dist/. Usage: node tools/build.mjs [--dev]
import { build } from 'esbuild';
import fs from 'node:fs';

const dev = process.argv.includes('--dev');
fs.mkdirSync('dist', { recursive: true });
await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  outfile: 'dist/game.js',
  minify: !dev,
  sourcemap: dev,
  logLevel: 'warning',
});
// The album the benchmark's menu page plays.
await build({ entryPoints: ['src/soundtrack.ts'], bundle: true, format: 'iife', target: 'es2020', outfile: 'dist/soundtrack.js', minify: !dev, logLevel: 'warning' });
fs.copyFileSync('web/index.html', 'dist/index.html');
if (fs.existsSync('tools/harness.js')) fs.copyFileSync('tools/harness.js', 'dist/harness.js');
console.log('built dist/game.js, ' + Math.round(fs.statSync('dist/game.js').size / 1024) + ' KB');
