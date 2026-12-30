"use strict";
// Increment when any cached application file changes.
const CACHE = "changan-pwa-v9";
const ASSETS = ["/", "/index.html", "/style.css", "/app.js", "/pwa.css", "/pwa.js",
  "/family.css", "/family-config.js", "/family.js", "/mobile-app.css", "/mobile-app.js", "/weather.js", "/weather.css", "/ui-refresh.css", "/manifest.webmanifest", "/xi-an.png", "/icon-180.png", "/icon-192.png",
  "/icon-512.png", "/icon-maskable.png"];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(path => new Request(path, {cache: "reload"})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(name => name.startsWith("changan-pwa-") && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    // Network preferred; cached app shell works after the first successful install.
    // Never replace the working snapshot with an error or unrelated navigation.
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) return response;
        throw new Error("Navigation unavailable");
      } catch {
        const cache = await caches.open(CACHE);
        return (await cache.match("/index.html")) || (await cache.match("/")) ||
          new Response("请联网打开西安家庭之旅后，再离线访问。", {status: 503, headers: {"Content-Type": "text/plain; charset=utf-8"}});
      }
    })());
  } else if (ASSETS.includes(url.pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) return response;
        throw new Error("Asset unavailable");
      } catch {
        const cache = await caches.open(CACHE);
        return (await cache.match(url.pathname)) || Response.error();
      }
    })());
  }
});
self.addEventListener("message", event => {
  if (event.data?.type !== "OFFLINE_STATUS" || !event.ports[0]) return;
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      const matches = await Promise.all(ASSETS.map(path => cache.match(path)));
      event.ports[0].postMessage({ready: matches.every(Boolean), version: CACHE});
    } catch {
      event.ports[0].postMessage({ready: false, version: CACHE});
    }
  })());
});