/* Hand of Goodness — service worker
   Makes repeat visits faster and keeps the site readable on a weak or dropped connection.
   - Pages: network first (always fresh), saved copy only when offline.
   - CSS/JS (versioned with ?v=), fonts and images: served from the saved copy, fetched once.
   - Anything on another site (Google forms, YouTube) is never touched. */
var VERSION = "hg-v2";
var PAGES = VERSION + "-pages", ASSETS = VERSION + "-assets";
var MAX_ASSETS = 220;

self.addEventListener("install", function (e) {
  // the main pages are saved right away, so they open even if the connection drops later
  e.waitUntil(caches.open(PAGES).then(function (c) {
    return Promise.all(["/", "/offline", "/donate", "/campaigns/", "/contact", "/volunteer"].map(function (u) { return c.add(u).catch(function () {}); }));
  }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf(VERSION) !== 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function trim(name, max) {
  caches.open(name).then(function (c) {
    c.keys().then(function (keys) { if (keys.length > max) c.delete(keys[0]).then(function () { trim(name, max); }); });
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  // Pages: try the network, keep a copy, fall back to the copy (or the home page) when offline
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(PAGES).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || caches.match("/offline"); });
    }));
    return;
  }

  // Static files: saved copy first, otherwise fetch and save
  if (url.pathname.indexOf("/assets/") === 0) {
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res.ok) { var copy = res.clone(); caches.open(ASSETS).then(function (c) { c.put(req, copy); trim(ASSETS, MAX_ASSETS); }); }
        return res;
      });
    }));
  }
});
