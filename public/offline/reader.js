/* global self, caches, fetch, URL */
const cacheName = "meanwhile-reader-v1";
const reader = new URL("./", self.location.href).href;
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.add(reader)));
});
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.url !== reader) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(event.request);
        if (response.ok) {
          await cache.put(reader, response.clone()).catch(() => {});
          return response;
        }
        return (await cache.match(reader)) ?? response;
      } catch (error) {
        const page = await cache.match(reader);
        if (page) return page;
        throw error;
      }
    })(),
  );
});
