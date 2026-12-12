import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { registerPwa } from '../src/pwa.ts';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const build = spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: root, encoding: 'utf8' });
assert.equal(build.status, 0, build.stderr || build.stdout);
const html = await read('dist/index.html');
const worker = await read('dist/service-worker.js');
const shellJson = worker.match(/\.\.\.(\[[^\]]*\])/s)?.[1];
assert.ok(shellJson, 'the built worker must include its emitted app files');
const shellPaths = JSON.parse(shellJson);

test('the built entry point keeps its installable resources relative', async () => {
  assert.match(html, /<link rel="icon" type="image\/png" sizes="192x192" href="\.\//);
  assert.match(html, /<link rel="manifest" href="\.\//);
  assert.match(html, /<link rel="apple-touch-icon" href="\.\//);
  assert.match(html, /<meta name="theme-color" content="#191512">/);
  const manifestPath = html.match(/<link rel="manifest" href="\.\/([^\"]+)/)?.[1];
  assert.ok(manifestPath);
  const projectRoot = new URL('https://example.test/workout/');
  const manifestUrl = new URL(manifestPath, projectRoot);
  assert.equal(manifestUrl.pathname, '/workout/manifest.webmanifest');
  const manifest = JSON.parse(await read('dist/manifest.webmanifest'));
  assert.equal(manifest.theme_color, '#191512');
  assert.equal(manifest.background_color, '#191512');
  assert.equal(manifest.id, './');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  for (const icon of manifest.icons) {
    assert.equal(new URL(icon.src, manifestUrl).pathname.startsWith('/workout/icons/'), true);
    const data = await readFile(new URL(`dist/${icon.src.slice(2)}`, root));
    assert.deepEqual([...data.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  }
  for (const asset of shellPaths) {
    const data = await read(`dist/${asset.slice(2)}`);
    assert.ok(data.length > 0, `${asset} must exist in the app shell`);
  }
});

test('the built worker precaches all emitted files and keeps cache operations scoped', async () => {
  assert.match(worker, /cache\.addAll\(shellRequests\)/);
  assert.match(worker, /url\.origin !== shellUrl\.origin/);
  assert.match(worker, /url\.search \|\| url\.hash/);
  assert.match(worker, /new Request\(new URL\(path, self\.registration\.scope\), \{ cache: 'reload' \}\)/);
  assert.ok(worker.indexOf('if (cached) return cached;') < worker.indexOf('return fetch(request);'));
  assert.match(worker, /encodeURIComponent\(new URL\(self\.registration\.scope\)\.pathname\)/);
  assert.match(worker, /\.filter\(name => name\.startsWith\(CACHE_PREFIX\) && name !== CACHE_NAME\)/);
  assert.doesNotMatch(worker, /skipWaiting\(/);
  assert.equal(new Set(shellPaths).size, shellPaths.length);
});

test('service worker registration skips file URLs and resolves the worker from the deployed subpath', async () => {
  let loadHandler;
  const registrations = [];
  function environment(protocol, supportsServiceWorker = true) {
    return {
      protocol,
      supportsServiceWorker,
      onLoad(callback) { loadHandler = callback; },
      register(...args) { registrations.push(args); return Promise.resolve(); },
    };
  }
  registerPwa(environment('file:'));
  assert.equal(loadHandler, undefined);
  registerPwa(environment('https:'));
  loadHandler();
  assert.equal(registrations.length, 1);
  assert.equal(registrations[0][0], './service-worker.js');
  assert.equal(registrations[0][1].scope, './');
  registerPwa(environment('https:', false));
  assert.equal(registrations.length, 1);
});

test('the worker caches a complete shell offline without intercepting unrelated URLs', async () => {
  const listeners = new Map();
  const records = new Map();
  const deleted = [];
  let failInstall = false;
  let fetchCount = 0;
  const cacheStorage = {
    async open(name) {
      if (!records.has(name)) records.set(name, new Map());
      const entries = records.get(name);
      return {
        async addAll(requests) {
          for (const request of requests) {
            assert.equal(request.cache, 'reload');
            entries.set(request.url, new Response(request.url));
            if (failInstall && entries.size === 2) throw new Error('one shell request failed');
          }
        },
        async match(request) { return entries.get(typeof request === 'string' ? request : request.url); },
      };
    },
    async keys() { return [...records.keys()]; },
    async delete(name) { deleted.push(name); return records.delete(name); },
  };
  records.set('workout-coach-%2Fworkout%2F-old', new Map());
  records.set('workout-coach-%2Fother%2F-old', new Map());
  const makeWorkerContext = () => ({
    URL,
    Request,
    Response,
    caches: cacheStorage,
    fetch: async request => { fetchCount++; return new Response(request.url); },
    self: {
      location: { origin: 'https://example.test' },
      registration: { scope: 'https://example.test/workout/' },
      clients: { claim: async () => {} },
      addEventListener(type, callback) { listeners.set(type, callback); },
    },
  });
  failInstall = true;
  runInNewContext(worker, makeWorkerContext());
  let failedInstall;
  listeners.get('install')({ waitUntil(promise) { failedInstall = promise; } });
  await assert.rejects(failedInstall, /one shell request failed/);
  assert.ok(records.has('workout-coach-%2Fworkout%2F-old'));
  assert.equal(records.get('workout-coach-%2Fworkout%2F-' + worker.match(/const CACHE_VERSION = '([^']+)'/)?.[1]).size, 2);
  assert.deepEqual(deleted, []);
  records.delete('workout-coach-%2Fworkout%2F-' + worker.match(/const CACHE_VERSION = '([^']+)'/)?.[1]);

  failInstall = false;
  let installPromise;
  listeners.get('install')({ waitUntil(promise) { installPromise = promise; } });
  await installPromise;
  const version = worker.match(/const CACHE_VERSION = '([^']+)'/)?.[1];
  assert.equal(records.get('workout-coach-%2Fworkout%2F-' + version).size, shellPaths.length + 1);
  let activationPromise;
  listeners.get('activate')({ waitUntil(promise) { activationPromise = promise; } });
  await activationPromise;
  assert.deepEqual(deleted, ['workout-coach-%2Fworkout%2F-old']);
  assert.ok(records.has('workout-coach-%2Fother%2F-old'));

  for (const cachedUrl of ['https://example.test/workout/', 'https://example.test/workout/index.html']) {
    let offlineResponse;
    listeners.get('fetch')({
      request: new Request(cachedUrl),
      respondWith(promise) { offlineResponse = promise; },
    });
    assert.equal(await (await offlineResponse).text(), cachedUrl);
  }
  assert.equal(fetchCount, 0);
  let intercepted = false;
  for (const url of ['https://example.test/workout/unlisted.json', 'https://other.test/workout/index.html']) {
    listeners.get('fetch')({ request: new Request(url), respondWith() { intercepted = true; } });
  }
  assert.equal(intercepted, false);
});
