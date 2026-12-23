/* global self, caches, fetch, URL */
const cacheName = "meanwhile-reader-v1";
const reader = new URL("/offline/", self.location.href).href;
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.add(reader)));
});
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.search) return;
  if (url.pathname === "/") {
    event.respondWith(fetch(event.request).catch(async (error) => {
      const page = await caches.match(reader, {cacheName});
      if (!page) throw error;
      return page;
    }));
    return;
  }
  if (url.pathname !== "/offline/") return;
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
