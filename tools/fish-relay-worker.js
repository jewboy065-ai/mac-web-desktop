/* Fish Audio relay for the STATIC version of the desktop. Deploy as a Cloudflare Worker (paste this file, no build step).
   Browsers can't call api.fish.audio directly (CORS blocks the "model" header), so Siri posts here and this forwards it.
   The user's own Fish key arrives in the x-fish-key header (set in System Settings > Siri); nothing is stored here.
   Optional: set a FISH_AUDIO_API_KEY secret AND an ALLOWED_ORIGIN variable (e.g. https://yoursite.b-cdn.net) to use a server-side key from that site only. */
const cors = (origin) => ({ "access-control-allow-origin": origin || "*", "access-control-allow-headers": "content-type,x-fish-key", "access-control-allow-methods": "POST,OPTIONS", "access-control-max-age": "86400", "vary": "origin" });
const json = (o, status, h) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...h } });
export default {
  async fetch(req, env) {
    const origin = req.headers.get("origin") || "";
    const h = cors(env.ALLOWED_ORIGIN && origin === env.ALLOWED_ORIGIN ? origin : "*");
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    if (req.method !== "POST") return json({ ok: true, name: "fish-relay" }, 200, h);
    let key = (req.headers.get("x-fish-key") || "").trim();
    if (!key && env.FISH_AUDIO_API_KEY && env.ALLOWED_ORIGIN && origin === env.ALLOWED_ORIGIN) key = env.FISH_AUDIO_API_KEY;
    if (!key) return json({ error: { message: "No Fish Audio API key. Add one in System Settings > Siri." } }, 503, h);
    let b; try { b = await req.json(); } catch { return json({ error: { message: "bad json" } }, 400, h); }
    const t = String(b.text || "").trim().slice(0, 1500);
    if (!t) return json({ error: { message: "no text" } }, 400, h);
    const v = String(b.voice || "").trim();
    if (v && !/^[a-zA-Z0-9]{8,64}$/.test(v)) return json({ error: { message: "bad voice id" } }, 400, h);
    const m = String(b.model || "s2-pro").trim();
    if (!/^[a-z0-9][a-z0-9.\-]{1,40}$/.test(m)) return json({ error: { message: "bad model" } }, 400, h);
    const body = { text: t, format: "mp3", latency: "balanced" }; if (v) body.reference_id = v;
    const call = (mdl) => fetch("https://api.fish.audio/v1/tts", { method: "POST", headers: { authorization: "Bearer " + key, "content-type": "application/json", model: mdl }, body: JSON.stringify(body) });
    let up = await call(m);
    if (up.status === 402 && !/-free$/.test(m)) { const r2 = await call(m + "-free"); if (r2.ok || r2.status !== 402) up = r2; }
    if (!up.ok) {
      let msg = ""; try { msg = (await up.text()).slice(0, 300); } catch {}
      const why = up.status === 402 ? " (out of credits)" : up.status === 401 ? " (the API key was rejected)" : up.status === 429 ? " (rate limited)" : "";
      return json({ error: { message: "Fish Audio " + up.status + why + (msg ? ": " + msg : "") } }, up.status, h);
    }
    return new Response(up.body, { status: 200, headers: { "content-type": "audio/mpeg", "cache-control": "no-store", ...h } });
  },
};
