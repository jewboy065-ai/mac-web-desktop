/* Service worker for downloaded games (scope: games/ and melon-sandbox/ only; the rest of the site never goes through it).
   js/games.js saves each game in its own cache, "mw-game-<id>". This answers the game's requests from there, so a downloaded
   game starts without fetching anything. A file that is not saved falls through to the network. */
const PRE = "mw-game-";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

/* Some builds bring their own service worker for caching. It would take over from this one, so registering it is a no-op here. */
const SHIM = "<script>try{navigator.serviceWorker.register=function(){return navigator.serviceWorker.ready}}catch(e){}</script>";

async function saved(url) {
  for (const k of await caches.keys()) {
    if (!k.startsWith(PRE)) continue;
    const r = await (await caches.open(k)).match(url, { ignoreSearch: true });
    if (r) return r;
  }
  return null;
}
async function answer(req) {
  const r = await saved(req.url).catch(() => null);
  if (!r) return fetch(req);
  const headers = new Headers(r.headers);
  if (req.method === "HEAD") return new Response(null, { status: 200, headers });
  if (req.mode === "navigate") {
    const page = await r.blob();
    if (page.size > 4e6) return new Response(page, { status: 200, headers }); // the single-file builds: no worker of their own, and too big to rewrite
    const t = await page.text(), m = /<head[^>]*>/i.exec(t), i = m ? m.index + m[0].length : 0;
    headers.delete("content-length");
    return new Response(t.slice(0, i) + SHIM + t.slice(i), { status: 200, headers });
  }
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  if (range && (range[1] || range[2])) { // audio and video elements ask for byte ranges
    const b = await r.blob(), n = b.size;
    const from = range[1] ? +range[1] : Math.max(0, n - +range[2]), to = range[1] && range[2] ? Math.min(+range[2], n - 1) : n - 1;
    if (from >= n || from > to) return new Response(null, { status: 416, headers: { "content-range": "bytes */" + n } });
    headers.set("content-range", "bytes " + from + "-" + to + "/" + n); headers.set("content-length", String(to - from + 1)); headers.set("accept-ranges", "bytes");
    return new Response(b.slice(from, to + 1), { status: 206, headers });
  }
  return r;
}
self.addEventListener("fetch", (e) => {
  const q = e.request;
  if ((q.method !== "GET" && q.method !== "HEAD") || new URL(q.url).origin !== self.location.origin) return;
  e.respondWith(answer(q));
});
