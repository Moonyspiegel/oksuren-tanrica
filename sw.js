/* Öksüren Tanrıça: the installable app version was withdrawn.
   This worker only removes itself: it clears the saved offline copies and unregisters,
   so phones that installed the app load the normal page again. Saves (localStorage) are not touched. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const ad of await caches.keys()) await caches.delete(ad);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
  })());
});
