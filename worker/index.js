/* FluentMind server (Cloudflare Worker, free plan).
   /api/tts   natural voice: Workers AI Deepgram Aura (free daily allowance), MP3 back. Every sentence is kept in KV, so it is paid for once.
   /api/ai    the AI coach: Google Gemini (free key kept as the secret GEMINI_KEY, never sent to the page).
   /api/data  his progress, saved in KV under his private sync code (secret APP_CODE).
   Pages come from the ASSETS binding, or, when deployed without it, from this public repository at the commit in APP_SHA. */
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });

const VOICE = "asteria"; /* "voice 1" in the iPhone voice test, chosen 2026-12-29 */
const mp3 = b => new Response(b, { headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=31536000, immutable" } });
async function tts(req, env, ctx) {
  const text = (new URL(req.url).searchParams.get("t") || "").replace(/\s+/g, " ").trim().slice(0, 600);
  if (!text) return json({ error: "no text" }, 400);
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  const key = "clip/" + VOICE + "/" + [...h].map(x => x.toString(16).padStart(2, "0")).join("");
  const hit = await env.DATA.get(key, "arrayBuffer").catch(() => null); if (hit) return mp3(hit);
  let bytes;
  try {
    const r = await env.AI.run("@cf/deepgram/aura-1", { text, speaker: VOICE, encoding: "mp3" }, { returnRawResponse: true });
    if (!r.ok) throw new Error((await r.text()).slice(0, 300));
    bytes = await r.arrayBuffer();
  } catch (e) {
    const m = String(e && e.message || e);
    /* 4006 / "daily free allocation": today's free voice is used up (resets 00:00 UTC). The page then reads with the phone's voice. */
    return json({ error: /\b4006\b|free allocation/i.test(m) ? "voice_limit" : m.slice(0, 200) }, 503);
  }
  if (bytes.byteLength < 200) return json({ error: "no audio" }, 502);
  ctx.waitUntil(env.DATA.put(key, bytes).catch(() => {}));
  return mp3(bytes);
}

const textOf = c => typeof c === "string" ? c : Array.isArray(c) ? c.map(b => (b && b.text) || "").join("\n") : String(c ?? "");
async function ai(req, env) {
  if (!env.GEMINI_KEY) return json({ error: "The Gemini key isn't set yet." }, 503);
  const { system, messages, json: wantJson, tier } = await req.json();
  const contents = [];
  for (const m of messages || []) { const role = m.role === "assistant" ? "model" : "user", text = textOf(m.content);
    const last = contents[contents.length - 1]; if (last && last.role === role) last.parts[0].text += "\n\n" + text; else contents.push({ role, parts: [{ text }] }); }
  const body = { contents, generationConfig: Object.assign({ temperature: 0.7 }, wantJson ? { responseMimeType: "application/json" } : {}) };
  if (system) body.systemInstruction = { parts: [{ text: String(system) }] };
  /* [model, thinking level]; the lighter model stands in when the first is busy, over its free limit or gone */
  const lite = ["gemini-3.5-flash-lite", "minimal"], tries = tier === "quick" ? [lite] : [["gemini-3.6-flash", "low"], lite];
  let status = 502, error = "AI error";
  for (const [model, thinkingLevel] of tries) {
    body.generationConfig.thinkingConfig = { thinkingLevel };
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_KEY }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) return json({ text: (((j.candidates || [])[0] || {}).content || {}).parts?.map(p => p.thought ? "" : p.text || "").join("") || "" });
    status = r.status === 429 ? 429 : 502; error = (j.error && j.error.message) || error;
    if (![404, 429, 500, 503].includes(r.status)) break;
  }
  return json({ error }, status);
}

/* progress: one JSON value per document path (like "users/me/profile"), private behind his sync code */
async function data(req, env) {
  const u = new URL(req.url), clean = x => String(x || "").replace(/[^A-Za-z0-9_\-.~:@+\/]/g, "").slice(0, 400);
  const list = u.searchParams.get("list");
  if (list != null) { const prefix = clean(list).replace(/\/?$/, "/"); const out = []; let cursor;
    do { const r = await env.DATA.list({ prefix, cursor }); for (const k of r.keys) { const rest = k.name.slice(prefix.length); if (!rest.includes("/")) out.push({ id: rest, data: JSON.parse((await env.DATA.get(k.name)) || "null") }); } cursor = r.list_complete ? null : r.cursor; } while (cursor);
    return json({ docs: out }); }
  const doc = clean(u.searchParams.get("doc")); if (!doc) return json({ error: "no doc" }, 400);
  if (req.method === "GET") { const v = await env.DATA.get(doc); return json({ exists: v != null, data: v == null ? null : JSON.parse(v) }); }
  if (req.method === "PUT") { const v = await req.text(); if (v.length > 2e6) return json({ error: "too big" }, 413); JSON.parse(v); await env.DATA.put(doc, v); return json({ ok: true }); }
  if (req.method === "DELETE") { await env.DATA.delete(doc); return json({ ok: true }); }
  return json({ error: "method" }, 405);
}

/* deployed without ASSETS: serve public/ from this repository at one fixed commit, kept in KV after the first read */
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", png: "image/png", webmanifest: "application/manifest+json" };
async function page(req, env, ctx) {
  const u = new URL(req.url), name = u.pathname === "/" ? "index.html" : u.pathname.slice(1);
  if (!["index.html", "shim.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"].includes(name)) return new Response("not found", { status: 404 });
  const headers = { "content-type": TYPES[name.split(".").pop()], "cache-control": name === "index.html" ? "no-cache" : "public, max-age=3600", etag: '"' + env.APP_SHA + '"', "referrer-policy": "no-referrer", "x-robots-tag": "noindex" };
  if ((req.headers.get("if-none-match") || "").includes(env.APP_SHA)) return new Response(null, { status: 304, headers });
  const key = "asset/" + env.APP_SHA + "/" + name;
  let body = await env.DATA.get(key, "arrayBuffer").catch(() => null);
  for (const base of body ? [] : ["https://raw.githubusercontent.com/khaled3dlly-cmd/fluentmind/" + env.APP_SHA + "/public/", "https://cdn.jsdelivr.net/gh/khaled3dlly-cmd/fluentmind@" + env.APP_SHA + "/public/"]) {
    const r = await fetch(base + name).catch(() => null);
    if (r && r.ok) { body = await r.arrayBuffer(); ctx.waitUntil(env.DATA.put(key, body).catch(() => {})); break; }
  }
  return body ? new Response(body, { headers }) : new Response("FluentMind can't load right now. Try again in a minute.", { status: 503 });
}

const codeOk = (req, env) => !!env.APP_CODE && req.headers.get("x-code") === env.APP_CODE;

export default {
  async fetch(req, env, ctx) {
    const p = new URL(req.url).pathname;
    try {
      if (p === "/api/check") return json({ ai: !!env.GEMINI_KEY, code: !!env.APP_CODE, voice: !!env.AI, codeOk: codeOk(req, env) });
      if (p.startsWith("/api/") && !codeOk(req, env)) return json({ error: "wrong code" }, 401); /* only he can use his free voice, AI and progress */
      if (p === "/api/tts") return await tts(req, env, ctx);
      if (p === "/api/ai" && req.method === "POST") return await ai(req, env);
      if (p === "/api/data") return await data(req, env);
    } catch (e) { return json({ error: String(e && e.message || e) }, 500); }
    return env.ASSETS ? env.ASSETS.fetch(req) : page(req, env, ctx);
  },
};
