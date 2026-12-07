/** Registers the service worker (offline reading + install as an app).
 *  Skipped on the dev server, where the module graph is not stable. */
export function registerOffline() {
  if (!('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) return;
  window.addEventListener('load', () => {
    const url = `${import.meta.env.BASE_URL}sw.js`;
    navigator.serviceWorker.register(url, { scope: import.meta.env.BASE_URL })
      .catch(() => { /* no offline mode, the site still works */ });
  });
}
