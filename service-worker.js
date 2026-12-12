const CACHE_VERSION = '__WORKOUT_CACHE_VERSION__';
const CACHE_PREFIX = 'workout-coach-' + encodeURIComponent(new URL(self.registration.scope).pathname) + '-';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;
const APP_SHELL = [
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
];

self.addEventListener('install', event => {
  const shellRequests = APP_SHELL.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(shellRequests)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(names
        .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
        .map(name => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  const shellUrl = new URL(self.registration.scope);
  if (request.method !== 'GET' || url.origin !== shellUrl.origin || url.search || url.hash) return;
  const isShellRequest = APP_SHELL.some(path => new URL(path, shellUrl).href === url.href);
  if (!isShellRequest) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(url.href);
      if (cached) return cached;
      return fetch(request);
    }),
  );
});
