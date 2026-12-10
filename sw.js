// Service worker (open item #9): makes the site installable and usable offline.
//
// - Files of this site: network first, so changes show up right away when online.
//   The cache is only the fallback when offline (or when the network is very slow).
//   That's why the cache name never needs to change after editing the site.
// - Files from CDNs (Bootstrap, Font Awesome, Google Fonts, Leaflet): cache first, they never
//   change for a given URL.
// - The Google Sheet is not handled here: scripts.js keeps the last data in
//   localStorage and shows it when the sheet can't be loaded.
//
// discgolfstats420 (in 420/) uses this file too (its sw.js sets self.DISCGOLFSTATS_SW and imports it):
// its own cache, the shared files from ../ and its own extra files.

const SW_CONFIG = self.DISCGOLFSTATS_SW ?? {};

const CACHE = SW_CONFIG.cache ?? "discgolfstats";
const SHARED = SW_CONFIG.sharedBase ?? ""; // the folder of the shared files

// how long to wait for the network before showing the cached version
const NETWORK_TIMEOUT = 4000;

const SITE_FILES = [
  "./",
  "manifest.webmanifest",
  ...[
    "css/styles.css",
    "js/scripts.js",
    "course_data/hole_lengths.csv",
    "course_data/isomorph_holes.csv",
    "course_data/course_coordinates.csv",
    "course_data/standard_layouts.csv",
    "assets/favicon.ico",
    "assets/icons/icon-192.png",
  ].map((file) => SHARED + file),
  ...(SW_CONFIG.siteFiles ?? []),
];

// the same requests the page makes (Font Awesome with crossorigin, Bootstrap without)
const CDN_FILES = [
  ["https://use.fontawesome.com/releases/v6.3.0/js/all.js", "cors"],
  ["https://cdn.jsdelivr.net/npm/bootstrap@5.2.3/dist/js/bootstrap.bundle.min.js", "no-cors"],
  ["https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js", "no-cors"],
  ["https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css", "no-cors"],
  ["https://fonts.googleapis.com/css?family=Montserrat:400,700", "no-cors"],
  ["https://fonts.googleapis.com/css?family=Lato:400,700,400italic,700italic", "no-cors"],
  ...(SW_CONFIG.cdnFiles ?? []),
];

const CDN_HOSTS = [
  "use.fontawesome.com",
  "cdn.jsdelivr.net",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "cdn.startbootstrap.com",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await cache.addAll(SITE_FILES);
      // a CDN file that fails here is cached on its first use instead
      await Promise.allSettled(
        CDN_FILES.map(async ([url, mode]) => cache.put(url, await fetch(url, { mode }))),
      );
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(event));
  } else if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(cacheFirst(request));
  }
  // everything else (the Google Sheet) goes to the network as usual
});

async function networkFirst(event) {
  const request = event.request;
  const cache = await caches.open(CACHE);
  // ?partie=..., ?spieler=... etc. all show the same page, stored as "./". Only the start page of this
  // service worker: 420/ is inside the scope of the main site's one until its own is installed, and
  // must not replace the main page in the cache.
  const startPage = new URL("./", self.registration.scope).pathname;
  const path = new URL(request.url).pathname;
  const isStart = path === startPage || path === `${startPage}index.html`;
  const cacheKey = request.mode === "navigate" && isStart ? "./" : request;

  const fromNetwork = fetch(request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(cache.put(cacheKey, copy));
    }
    return response;
  });

  const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT));
  const response = await Promise.race([fromNetwork.catch(() => undefined), timeout]);
  if (response) return response;

  // offline or slow: use the cache, or keep waiting for the network if nothing is cached
  return (await cache.match(cacheKey, { ignoreSearch: true })) ?? fromNetwork;
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok || response.type === "opaque") cache.put(request, response.clone());
  return response;
}
