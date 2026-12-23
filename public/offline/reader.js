/* global self, caches, fetch, URL */
const cacheName = "meanwhile-reader-v1";
const reader = new URL("/offline/", self.location.href).href;

async function isReader(response) {
  return (
    response.ok &&
    !response.redirected &&
    /^text\/html(?:;|$)/i.test(response.headers.get("content-type") || "") &&
    (await response.clone().text()).includes("<title>Saved offline · meanwhile.</title>")
  );
}

async function save(response) {
  const cache = await caches.open(cacheName);
  await cache.put(reader, response.clone());
}

async function install() {
  const response = await fetch(reader, { cache: "reload" });
  if (!(await isReader(response))) throw Error("Offline reader unavailable");
  await save(response);
}

async function fallback() {
  try {
    const cache = await caches.open(cacheName);
    const page = await cache.match(reader);
    if (page && (await isReader(page))) return page;
  } catch {
    // Cache storage may be disabled even when the network works.
  }
  return undefined;
}

async function navigate(request, offlinePage) {
  let response;
  try {
    response = await fetch(request);
  } catch (error) {
    const page = await fallback();
    if (page) return page;
    throw error;
  }
  if (offlinePage && (await isReader(response))) {
    await save(response).catch(() => {});
    return response;
  }
  if (offlinePage || response.status >= 500) return (await fallback()) ?? response;
  return response;
}

self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.mode !== "navigate" || request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.search) return;
  if (url.pathname === "/" || url.pathname === "/offline/")
    event.respondWith(navigate(request, url.pathname === "/offline/"));
});
