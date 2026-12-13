import { cp, mkdir } from 'node:fs/promises';
import { build as bundle } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const dist = path.join(root, 'dist-react19');
export async function build() {
  await mkdir(dist, { recursive: true });
  for (const [source, target] of [
    ['assets/first-light', 'first-light'],
    ['index.html', 'index.html'], ['../design/uiux/assets/harbor.svg', 'harbor.svg'], ['../design/uiux/app.js', 'shared-screens.js'],
    ['src/shell.css', 'shell.css'], ['../design/uiux/assets/icons/light.svg', 'light.svg'], ['../design/uiux/style.css', 'design.css']
  ]) {
    await cp(path.join(root, source), path.join(dist, target), { recursive: true });
  }
  await bundle({
    entryPoints: [path.join(root, 'src/main.ts')],
    outfile: path.join(dist, 'main.js'), bundle: true, format: 'esm',
    target: 'es2022', minify: true, legalComments: 'eof',
    define: { 'process.env.NODE_ENV': '"production"' }
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await build();
