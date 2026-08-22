/**
 * Empacota o jogo em UM arquivo HTML, sem rede e sem dependencia externa.
 *
 *   node scripts/build-game.mjs
 *
 * O motor e o conteudo sao os mesmos de src/; nada aqui e uma copia paralela.
 */

import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outFile = resolve(root, 'jogo/anomalia.html');

const result = await build({
  entryPoints: [resolve(root, 'src/ui/app.ts')],
  bundle: true,
  format: 'iife',
  target: ['es2022'],
  minify: true,
  legalComments: 'none',
  write: false,
});

const bundle = result.outputFiles[0].text;
if (bundle.includes('</script')) throw new Error('bundle contem </script> e quebraria o HTML');

const shell = await readFile(resolve(root, 'src/ui/shell.html'), 'utf8');
const html = shell.replace('/*BUNDLE*/', () => bundle);

await mkdir(dirname(outFile), { recursive: true });
await writeFile(outFile, html, 'utf8');

console.log(`jogo/anomalia.html — ${(html.length / 1024).toFixed(0)} KB`);
