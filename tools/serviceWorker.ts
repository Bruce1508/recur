/** An absolute path on this origin: no scheme, no `//`, and no whitespace or control character (a tab or newline is dropped by the URL parser, so `/\t/host` would leave the origin). */
const SAME_ORIGIN_PATH = /^\/(?![/\\])[^\s\p{Cc}\\:]*$/u;

/**
 * The service worker's source (ADR-037). It precaches the app's own files under a cache named for
 * the build, answers only same-origin GET requests for them, and sees no statement data: files are
 * read from the file input and never go through `fetch`.
 */
export function buildServiceWorker(
  urls: readonly string[],
  version: string,
): string {
  const bad = urls.filter((u) => !SAME_ORIGIN_PATH.test(u));
  if (bad.length > 0)
    throw new Error(
      `The service worker caches same-origin paths only: ${bad.join(", ")}`,
    );
  if (!/^[a-f0-9]{8,}$/.test(version))
    throw new Error("The cache version must be a hex build hash");
  return `const CACHE = "rewind-${version}";
const URLS = ${JSON.stringify(urls)};
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(URLS)).then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match("/")));
    return;
  }
  if (URLS.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname).then((hit) => hit || fetch(request)));
  }
});
`;
}
