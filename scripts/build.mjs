import { spawnSync } from 'node:child_process';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const rootPath = fileURLToPath(root);
const vite = join(rootPath, 'node_modules/vite/bin/vite.js');
const result = spawnSync(process.execPath, [vite, 'build'], { cwd: rootPath, stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const distPath = join(rootPath, 'dist');
const readTree = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? readTree(path) : [path];
  }));
  return nested.flat();
};
const builtFiles = (await readTree(distPath))
  .filter((file) => !file.endsWith(`${sep}service-worker.js`))
  .sort();
if (!builtFiles.some((file) => file === join(distPath, 'index.html'))) throw new Error('Vite did not emit index.html');
const shellFiles = ['./', ...builtFiles.map((file) => `./${relative(distPath, file).split(sep).join('/')}`)];
const hash = createHash('sha256').update(await readFile(new URL('service-worker.js', root)));
for (const path of shellFiles) {
  const file = path === './' ? join(distPath, 'index.html') : join(distPath, path.slice(2));
  hash.update(path).update(await readFile(file));
}
const version = hash.digest('hex').slice(0, 16);
const worker = await readFile(new URL('service-worker.js', root), 'utf8');
const builtWorker = worker
  .replace('__WORKOUT_CACHE_VERSION__', version)
  .replace('__WORKOUT_APP_ASSETS__', JSON.stringify(shellFiles.slice(1)));
await writeFile(new URL('dist/service-worker.js', root), builtWorker);
