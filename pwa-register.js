if (typeof location !== 'undefined' && (location.protocol === 'http:' || location.protocol === 'https:') && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js', { scope: './' }).catch(() => {});
  });
}
