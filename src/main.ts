import { mountWorkoutApp } from './app.ts';
import { registerPwa } from './pwa.ts';

if (import.meta.env.PROD) {
  registerPwa({
    protocol: location.protocol,
    supportsServiceWorker: 'serviceWorker' in navigator,
    onLoad: (callback) => window.addEventListener('load', callback),
    register: (script, options) => navigator.serviceWorker.register(script, options),
  });
}

mountWorkoutApp();
