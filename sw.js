/* Cursus Offline Service Worker (iPad Safari, macOS Safari, Brave iPadOS & Desktop):
   - Works in normal browser tabs (no "Add to Home Screen" required) as well as Home Screen apps.
   - Pre-caches the dashboard shell, all pages, assets, and every data/** file referenced by
     assets/manifest.json and pages/*.html so even a single online visit makes the full Cursus
     available offline.
   - Uses Network-First with Cache Fallback for same-origin requests so updates pushed to GitHub
     Pages appear immediately when online, while offline loads stay fast and complete.
   - Never intercepts api.github.com (preserves assets/sync.js online/offline detection).
   - Wraps optional third-party font/CDN caching in try/catch so Brave Shields never blocks install. */
"use strict";

var CACHE_NAME = "cursus-offline-v16";
var CDN_CACHE = "cursus-cdn-v1";

var CORE_URLS = [
  "./",
  "./index.html",
  "./assets/loader.js",
  "./assets/manifest.json",
  "./assets/sync.js",
  "./assets/transitions.js",
  "./assets/perf-3d.js",
  "./assets/cursus-progress-ui.js",
  "./assets/fab-nav.js",
  "./assets/hairline-cursus.js",
  "./assets/cursus-appearance.js",
  "./assets/cursus-system.js",
  "./assets/cursus-scholarly.js",
  "./assets/cursus-motion-fx.js",
  "./assets/cursus-constellation.js",
  "./assets/mensura-model.js",
  "./assets/coring-rig.js",
  "./pages/logic.html",
  "./pages/natural.html",
  "./pages/cosmos.html",
  "./pages/ships.html",
  "./pages/folio.html",
  "./pages/mensura.html",
  "./pages/repetitio.html",
  "./pages/logic/field-life.html",
  "./pages/logic/triplex.html"
];

var ALLOWED_CDN_HOSTS = {
  "fonts.googleapis.com": 1,
  "fonts.gstatic.com": 1,
  "cdn.jsdelivr.net": 1,
  "cdnjs.cloudflare.com": 1,
  "unpkg.com": 1
};

/* Only the file itself is worth keeping: an error, or a filter's block page sent as "200 OK" in place of a
   data file, must never replace a good offline copy. */
function good(url, resp) {
  if (!resp || !resp.ok) return false;
  var type = (resp.headers.get("content-type") || "").toLowerCase(), path = String(url).split(/[?#]/)[0];
  if (!type) return true;
  if (/\.json$/.test(path)) return type.indexOf("json") >= 0;
  if (/\.js$/.test(path)) return type.indexOf("javascript") >= 0;
  return true;
}

function cacheOne(cache, url) {
  return fetch(new Request(url, { cache: "reload" }))
    .then(function (resp) {
      if (good(url, resp)) {
        return cache.put(url, resp.clone()).then(function () { return resp; });
      }
      return resp;
    })
    .catch(function () { return null; });
}

function discoverDataUrls(texts) {
  var found = {};
  var re = /(?:data|pages|assets)\/[A-Za-z0-9_.\-\/]+\.(?:json|html|js)/g;
  for (var i = 0; i < texts.length; i++) {
    var t = texts[i];
    if (!t) continue;
    var m;
    while ((m = re.exec(t)) !== null) {
      var p = m[0];
      if (p.indexOf("..") === -1) found["./" + p] = 1;
    }
  }
  return Object.keys(found);
}

function cacheInBatches(cache, urls, batchSize) {
  var idx = 0;
  function nextBatch() {
    if (idx >= urls.length) return Promise.resolve();
    var slice = urls.slice(idx, idx + batchSize);
    idx += batchSize;
    return Promise.all(slice.map(function (u) { return cacheOne(cache, u); }))
      .then(nextBatch);
  }
  return nextBatch();
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(CORE_URLS.map(function (u) { return cacheOne(cache, u); }))
        .then(function (responses) {
          return Promise.all(responses.map(function (r) {
            return r && r.ok ? r.text().catch(function () { return ""; }) : "";
          }));
        })
        .then(function (texts) {
          var discovered = discoverDataUrls(texts);
          var coreSet = {};
          for (var i = 0; i < CORE_URLS.length; i++) coreSet[CORE_URLS[i]] = 1;
          var extra = discovered.filter(function (u) { return !coreSet[u]; });
          return cacheInBatches(cache, extra, 10);
        });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE_NAME && k !== CDN_CACHE) return caches.delete(k);
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (!req || req.method !== "GET") return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* Never intercept GitHub API or non-HTTP(S) schemes */
  if (url.protocol !== "https:" && url.protocol !== "http:") return;
  if (url.hostname === "api.github.com") return;

  /* Same-origin Cursus files: Network-First with Cache Fallback (ETag revalidation) */
  if (url.origin === self.location.origin) {
    event.respondWith(
      (req.mode === "navigate"
        ? fetch(req.url, { cache: "no-cache" })
        : fetch(new Request(req, { cache: "no-cache" }))
      ).then(function (resp) {
        if (good(req.url, resp)) {
          var copy = resp.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); }).catch(function () {});
          return resp;
        }
        /* the server answered, but not with the file: use the copy kept here if there is one */
        return caches.open(CACHE_NAME).then(function (c) { return c.match(req, { ignoreSearch: true }); }).then(function (hit) { return hit || resp; });
      }).catch(function () {
        return caches.open(CACHE_NAME).then(function (cache) {
          return cache.match(req, { ignoreSearch: true }).then(function (hit) {
            if (hit) return hit;
            if (req.mode === "navigate") {
              return cache.match("./index.html").then(function (idxHit) {
                return idxHit || cache.match("./");
              });
            }
            return new Response("Offline", { status: 503, statusText: "Offline" });
          });
        });
      })
    );
    return;
  }

  /* Optional third-party fonts / 3D CDN libs: Cache-First with background refresh */
  if (ALLOWED_CDN_HOSTS[url.hostname]) {
    event.respondWith(
      caches.open(CDN_CACHE).then(function (cache) {
        return cache.match(req).then(function (cached) {
          var net = fetch(req).then(function (resp) {
            if (resp && (resp.ok || resp.type === "opaque")) {
              cache.put(req, resp.clone()).catch(function () {});
            }
            return resp;
          }).catch(function () { return cached; });
          return cached || net;
        });
      })
    );
  }
});
