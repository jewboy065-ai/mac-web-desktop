// Melon Sandbox mirror: serves the official Unity WebGL build from this site's own address.
// Files are fetched from the publisher's asset host the first time they are requested and cached on disk,
// so players load everything from this server and no game files live in the git repo.
// Only the publisher's asset host (artefacts.melonsandbox.com) is ever contacted.
import https from "node:https";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const HOST_RE = /^https:\/\/artefacts\.melonsandbox\.com\/[A-Za-z0-9_\-./]+$/;
const DEFAULT_BASE = "https://artefacts.melonsandbox.com/MelonPlayground_Webgl/MelonPlayground_Webgl_SiteProdU63/62136";
const UA = "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const PASS = ["content-type", "content-encoding", "content-length", "etag", "last-modified"];

/* The game talks to the publisher's own web services (maps, accounts...). Inside our page those calls come from a foreign
   origin and get blocked, so the game sat on "LOADING... PLEASE WAIT". This shim, injected into the game page, sends
   every request to *.melonsandbox.com through this server's /melon-api/ relay instead. */
const SHIM = `<script>(function(){var RE=/^https?:\\/\\/([a-z0-9.-]*melonsandbox\\.com)(\\/.*)?$/i;
function rw(u){try{var s=String(u);var m=RE.exec(s);if(m)return "/melon-api/"+m[1].toLowerCase()+(m[2]||"/");}catch(e){}return u;}
var xo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){arguments[1]=rw(u);return xo.apply(this,arguments);};
if(window.fetch){var f=window.fetch;window.fetch=function(i,o){if(typeof i==="string")i=rw(i);else if(i&&i.url&&RE.test(i.url))i=new Request(rw(i.url),i);return f.call(this,i,o);};}
})();</script>`;
const inject = (html) => { const t = html.toString("utf8"), i = t.search(/<head[^>]*>/i); if (i < 0) return SHIM + t; const m = /<head[^>]*>/i.exec(t); return t.slice(0, m.index + m[0].length) + SHIM + t.slice(m.index + m[0].length); };

/* Relay for the game's own web services. Only *.melonsandbox.com is ever contacted. */
export function melonApi({ allow = /(^|\.)melonsandbox\.com$/i, scheme = "https:", log = console } = {}) {
  const HOP = new Set(["connection", "keep-alive", "transfer-encoding", "upgrade", "content-length", "host", "set-cookie", "content-encoding"]);
  return function (req, res, next) {
    const m = /^\/([A-Za-z0-9.-]+)(\/.*)?$/.exec((req.url || "").split("#")[0]);
    if (!m || !allow.test(m[1])) { res.statusCode = 403; return res.end("host not allowed"); }
    const chunks = []; let n = 0;
    req.on("data", (d) => { n += d.length; if (n > 8e6) { req.destroy(); } else chunks.push(d); });
    req.on("end", () => {
      const body = Buffer.concat(chunks);
      const headers = { "user-agent": UA, accept: req.headers.accept || "*/*", "accept-encoding": "identity", origin: "https://melonsandbox.com", referer: "https://melonsandbox.com/" };
      for (const k of ["content-type", "authorization", "x-requested-with"]) if (req.headers[k]) headers[k] = req.headers[k];
      if (body.length) headers["content-length"] = body.length;
      const lib = scheme === "http:" ? http : https;
      const up = lib.request({ host: m[1], port: scheme === "http:" ? (process.env.MELON_API_PORT || 80) : 443, path: m[2] || "/", method: req.method, headers, timeout: 30000 }, (r) => {
        res.statusCode = r.statusCode;
        for (const [k, v] of Object.entries(r.headers)) if (!HOP.has(k)) res.setHeader(k, v);
        res.setHeader("cache-control", "no-store");
        r.pipe(res);
      });
      up.on("timeout", () => up.destroy(new Error("timeout")));
      up.on("error", (e) => { log.warn && log.warn("[melon-api]", m[1], e.message); if (!res.headersSent) { res.statusCode = 502; res.end("relay error: " + e.message); } else res.end(); });
      up.end(body);
    });
  };
}

export function melonMirror({ cacheDir = path.join(os.tmpdir(), "melon-mirror"), base: forced = process.env.MELON_BASE, allowAny = false, log = console } = {}) {
  let found = null, foundAt = 0;
  const okBase = (b) => allowAny || HOST_RE.test(b);

  const get = (url, headers, hops = 0) => new Promise((resolve, reject) => {
    const lib = url.startsWith("http:") ? http : https;
    const rq = lib.get(url, { headers: { "user-agent": UA, referer: "https://melonsandbox.com/", accept: "*/*", ...headers }, timeout: 30000 }, (up) => {
      if (up.statusCode >= 300 && up.statusCode < 400 && up.headers.location && hops < 3) {
        up.resume(); const next = new URL(up.headers.location, url).href;
        return okBase(next) ? get(next, headers, hops + 1).then(resolve, reject) : reject(new Error("redirect not allowed"));
      }
      resolve(up);
    });
    rq.on("timeout", () => rq.destroy(new Error("upstream timeout")));
    rq.on("error", reject);
  });

  const slurp = (s) => new Promise((r, j) => { const c = []; s.on("data", (d) => c.push(d)); s.on("end", () => r(Buffer.concat(c))); s.on("error", j); });

  // Newest build folder: read it off the publisher's home page, fall back to a pinned one.
  async function getBase() {
    if (forced) return forced.replace(/\/+$/, "");
    if (found && Date.now() - foundAt < 6 * 3600e3) return found;
    try {
      const up = await get("https://melonsandbox.com/", { "accept-encoding": "identity" });
      const html = (await slurp(up)).toString("utf8");
      const m = /https:\/\/artefacts\.melonsandbox\.com\/[A-Za-z0-9_\-./]+?\/index\.html/.exec(html.replace(/\\\//g, "/"));
      if (m) { found = m[0].replace(/\/index\.html$/, ""); foundAt = Date.now(); return found; }
    } catch (e) { log.warn && log.warn("[melon] could not read the home page:", e.message); }
    return found || DEFAULT_BASE;
  }

  const send = (res, code, msg) => { if (!res.headersSent) res.statusCode = code, res.setHeader("content-type", "text/plain; charset=utf-8"); res.end(msg); };

  return async function handler(req, res, next) {
    if (req.method !== "GET" && req.method !== "HEAD") return next ? next() : send(res, 405, "method not allowed");
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { return send(res, 400, "bad path"); }
    if (rel === "/" || rel === "") rel = "/index.html";
    if (rel.includes("\0") || rel.split("/").some((s) => s === ".." || s === ".")) return send(res, 400, "bad path");
    try {
      const base = await getBase();
      if (!okBase(base)) return send(res, 500, "bad base");
      const dir = path.join(cacheDir, crypto.createHash("sha1").update(base).digest("hex").slice(0, 12));
      const file = path.join(dir, rel), metaFile = file + ".meta.json";
      const isHtml = /\.html?$/i.test(rel);

      if (isHtml) {
        // the page is small: read it whole (from cache if fresh), add the shim, send it
        let buf = null;
        try { const st = await fs.promises.stat(file); if (Date.now() - st.mtimeMs < 3600e3) buf = await fs.promises.readFile(file); } catch {}
        if (!buf) {
          const up = await get(base + rel.split("/").map(encodeURIComponent).join("/"), { "accept-encoding": "identity" });
          if (up.statusCode !== 200) { res.statusCode = up.statusCode; res.setHeader("cache-control", "no-store"); return up.pipe(res); }
          buf = await slurp(up);
          await fs.promises.mkdir(path.dirname(file), { recursive: true }); await fs.promises.writeFile(file, buf).catch(() => {});
        }
        const out = Buffer.from(inject(buf), "utf8");
        res.statusCode = 200; res.setHeader("content-type", "text/html; charset=utf-8"); res.setHeader("cache-control", "no-cache"); res.setHeader("content-length", out.length);
        return req.method === "HEAD" ? res.end() : res.end(out);
      }

      // cached copy (the page itself is refreshed hourly, build files never change for a given build folder)
      try {
        const st = await fs.promises.stat(file);
        if (!isHtml || Date.now() - st.mtimeMs < 3600e3) {
          const meta = JSON.parse(await fs.promises.readFile(metaFile, "utf8"));
          res.statusCode = 200;
          if (meta["content-type"]) res.setHeader("content-type", meta["content-type"]);
          if (meta["content-encoding"]) res.setHeader("content-encoding", meta["content-encoding"]);
          res.setHeader("content-length", st.size); res.setHeader("cache-control", isHtml ? "no-cache" : "public, max-age=86400");
          if (req.method === "HEAD") return res.end();
          return fs.createReadStream(file).on("error", () => res.destroy()).pipe(res);
        }
      } catch {}

      const up = await get(base + rel.split("/").map(encodeURIComponent).join("/"), { "accept-encoding": "identity" });
      res.statusCode = up.statusCode;
      for (const h of PASS) if (up.headers[h]) res.setHeader(h, up.headers[h]);
      res.setHeader("cache-control", up.statusCode === 200 ? (isHtml ? "no-cache" : "public, max-age=86400") : "no-store");
      if (req.method === "HEAD") { up.resume(); return res.end(); }
      if (up.statusCode !== 200) return up.pipe(res);

      await fs.promises.mkdir(path.dirname(file), { recursive: true });
      const tmp = file + "." + process.pid + "." + crypto.randomBytes(4).toString("hex") + ".part";
      const out = fs.createWriteStream(tmp);
      let size = 0, failed = false;
      up.on("data", (d) => { size += d.length; });
      const abort = () => { if (failed) return; failed = true; out.destroy(); fs.promises.unlink(tmp).catch(() => {}); };
      up.on("error", abort); up.on("aborted", abort); res.on("close", () => { if (!res.writableFinished) abort(); });
      out.on("error", abort);
      up.on("end", () => {
        if (failed) return;
        const want = Number(up.headers["content-length"]);
        out.end(async () => {
          if (failed || (want && want !== size)) return abort();
          try {
            await fs.promises.writeFile(metaFile, JSON.stringify({ "content-type": up.headers["content-type"], "content-encoding": up.headers["content-encoding"] }));
            await fs.promises.rename(tmp, file);
          } catch { abort(); }
        });
      });
      up.pipe(out); up.pipe(res);
    } catch (e) { log.warn && log.warn("[melon]", rel, e.message); send(res, 502, "Could not reach the game server: " + e.message); }
  };
}
