/* FluentMind server (Cloudflare Worker, free plan).
   /api/tts   natural voice: Workers AI MeloTTS (free daily allocation), MP3 back. Cached at the edge so a sentence is made once.
   /api/ai    the AI coach: Google Gemini (free key kept as the secret GEMINI_KEY, never sent to the page).
   /api/data  his progress, saved in KV under his private sync code (secret APP_CODE). */
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });

async function tts(req, env, ctx) {
  const u = new URL(req.url); const text = (u.searchParams.get("t") || "").slice(0, 600).trim();
  if (!text) return json({ error: "no text" }, 400);
  const cache = caches.default, key = new Request(u.origin + "/api/tts?v=1&t=" + encodeURIComponent(text));
  const hit = await cache.match(key); if (hit) return hit;
  const r = await env.AI.run("@cf/myshell-ai/melotts", { prompt: text, lang: "en" });
  const b64 = r && r.audio; if (!b64) return json({ error: "no audio" }, 502);
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const res = new Response(bytes, { headers: { "content-type": "audio/mpeg", "cache-control": "public, max-age=31536000, immutable" } });
  ctx.waitUntil(cache.put(key, res.clone())); return res;
}

const textOf = c => typeof c === "string" ? c : Array.isArray(c) ? c.map(b => (b && b.text) || "").join("\n") : String(c ?? "");
async function ai(req, env) {
  if (!env.GEMINI_KEY) return json({ error: "The Gemini key isn't set yet." }, 503);
  const { system, messages, json: wantJson, tier } = await req.json();
  const contents = [];
  for (const m of messages || []) { const role = m.role === "assistant" ? "model" : "user", text = textOf(m.content);
    const last = contents[contents.length - 1]; if (last && last.role === role) last.parts[0].text += "\n\n" + text; else contents.push({ role, parts: [{ text }] }); }
  const body = { contents, generationConfig: Object.assign({ temperature: 0.7, thinkingConfig: { thinkingBudget: 0 } }, wantJson ? { responseMimeType: "application/json" } : {}) };
  if (system) body.systemInstruction = { parts: [{ text: String(system) }] };
  const model = tier === "quick" ? "gemini-2.5-flash-lite" : "gemini-2.5-flash";
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_KEY }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) return json({ error: (j.error && j.error.message) || "AI error" }, 502);
  const text = (((j.candidates || [])[0] || {}).content || {}).parts?.map(p => p.text || "").join("") || "";
  return json({ text });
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
    return env.ASSETS.fetch(req);
  },
};
