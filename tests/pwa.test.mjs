import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

test('the entry point declares a relative installable app shell', async () => {
  const html = await read('index.html');
  assert.match(html, /<link rel="manifest" href="\.\/manifest\.webmanifest">/);
  assert.match(html, /<link rel="apple-touch-icon" href="\.\/icons\/icon-192\.png">/);
  assert.match(html, /<script defer src="\.\/pwa-register\.js"><\/script>/);
  assert.match(html, /<meta name="theme-color" content="#151a17">/);
});

test('the manifest uses a project-subpath-safe standalone start URL and app icons', async () => {
  const manifest = JSON.parse(await read('manifest.webmanifest'));
  assert.equal(manifest.id, './');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.deepEqual(manifest.icons.map(icon => [icon.src, icon.sizes, icon.type]), [
    ['./icons/icon-192.png', '192x192', 'image/png'],
    ['./icons/icon-512.png', '512x512', 'image/png'],
  ]);
  for (const icon of manifest.icons) {
    const data = await readFile(new URL(icon.src, root));
    assert.ok(data.length > 100, `${icon.src} must contain a PNG image`);
    assert.deepEqual([...data.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  }
});

test('the service worker precaches all first-party app files before activation', async () => {
  const worker = await read('service-worker.js');
  for (const file of [
    './',
    './index.html',
    './pwa-register.js',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './src/styles.css',
    './src/exercises.js',
    './src/tracks.js',
    './src/workout.js',
    './src/poses.js',
    './src/illustration.js',
    './src/demo.js',
    './src/app.js',
  ]) assert.ok(worker.includes(`'${file}'`), `${file} must be in the app shell`);
  assert.match(worker, /cache\.addAll\(shellRequests\)/);
  assert.match(worker, /url\.origin !== shellUrl\.origin/);
  assert.match(worker, /url\.search \|\| url\.hash/);
  assert.match(worker, /new Request\(new URL\(path, self\.registration\.scope\), \{ cache: 'reload' \}\)/);
  assert.ok(worker.indexOf('if (cached) return cached;') < worker.indexOf('return fetch(request);'));
  assert.match(worker, /encodeURIComponent\(new URL\(self\.registration\.scope\)\.pathname\)/);
  assert.match(worker, /\.filter\(name => name\.startsWith\(CACHE_PREFIX\) && name !== CACHE_NAME\)/);
  assert.doesNotMatch(worker, /skipWaiting\(/);
});

test('registration skips file URLs and registers the worker relative to the project path', async () => {
  const registration = await read('pwa-register.js');
  assert.match(registration, /location\.protocol === 'http:' \|\| location\.protocol === 'https:'/);
  assert.match(registration, /navigator\.serviceWorker\.register\('\.\/service-worker\.js', \{ scope: '\.\/' \}\)/);
  let loadHandler;
  const registrations = [];
  const makeContext = protocol => ({
    location: { protocol },
    navigator: { serviceWorker: { register(...args) { registrations.push(args); return Promise.resolve(); } } },
    window: { addEventListener(event, callback) { if (event === 'load') loadHandler = callback; } },
  });
  runInNewContext(registration, makeContext('file:'));
  assert.equal(loadHandler, undefined);
  runInNewContext(registration, makeContext('https:'));
  loadHandler();
  assert.equal(registrations.length, 1);
  assert.equal(registrations[0][0], './service-worker.js');
  assert.equal(registrations[0][1].scope, './');
});

test('the service worker caches a complete shell and serves it offline without caching unrelated URLs', async () => {
  const source = await read('service-worker.js');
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
        put(request, response) { entries.set(request.url, response); return Promise.resolve(); },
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
  runInNewContext(source.replace('__WORKOUT_CACHE_VERSION__', 'failed'), makeWorkerContext());
  let failedInstall;
  listeners.get('install')({ waitUntil(promise) { failedInstall = promise; } });
  await assert.rejects(failedInstall, /one shell request failed/);
  assert.ok(records.has('workout-coach-%2Fworkout%2F-old'));
  assert.equal(records.get('workout-coach-%2Fworkout%2F-failed').size, 2);
  assert.deepEqual(deleted, []);
  records.delete('workout-coach-%2Fworkout%2F-failed');

  failInstall = false;
  runInNewContext(source.replace('__WORKOUT_CACHE_VERSION__', 'test'), makeWorkerContext());
  let installPromise;
  listeners.get('install')({ waitUntil(promise) { installPromise = promise; } });
  await installPromise;
  assert.equal(records.get('workout-coach-%2Fworkout%2F-test').size, 14);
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
  listeners.get('fetch')({
    request: new Request('https://example.test/workout/unlisted.json'),
    respondWith() { intercepted = true; },
  });
  assert.equal(intercepted, false);
  listeners.get('fetch')({
    request: new Request('https://other.test/workout/index.html'),
    respondWith() { intercepted = true; },
  });
  assert.equal(intercepted, false);
});
