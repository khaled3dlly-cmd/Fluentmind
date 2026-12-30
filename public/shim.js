/* FluentMind standalone: gives the app the same building blocks it had inside Claude, from our own free server.
   claude.use("sample")    -> the AI coach (/api/ai)
   claude.use("tts")       -> natural voice (/api/tts, Cloudflare Workers AI, Deepgram Aura)
   claude.use("dictation") -> iPhone/iPad: records the answer and turns it into words on our server (/api/stt); Chrome, Edge: the browser's own speech recognition
   claude.use("db"/"user") -> progress saved on the server under his private sync code (/api/data) */
(() => {
  const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  const code = () => ls.get("fm.syncCode") || "";
  /* a private link (…/#code=xxxx) signs this device in; the code never reaches the server log and is removed from the address */
  const linkCode = (location.hash.match(/^#code=([\w-]+)$/) || [])[1];
  if (linkCode) { ls.set("fm.syncCode", linkCode); history.replaceState(null, "", location.pathname); }
  const api = async (path, opt = {}) => {
    const req = Object.assign({}, opt, { headers: Object.assign({ "x-code": code(), "content-type": "application/json" }, opt.headers || {}) });
    let r; /* the phone's connection sometimes drops for a moment ("Load failed"): send it again, up to twice, before giving up */
    for (let i = 0; !r; i++) try { r = await fetch(path, req); } catch (e) { if (i > 1 || (opt.signal && opt.signal.aborted)) throw e; await new Promise(f => setTimeout(f, 700 * (i + 1))); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || "HTTP " + r.status), { code: r.status === 401 ? "not_granted" : r.status === 429 ? "rate_limited" : "upstream_error" });
    return j;
  };

  /* ---------- keeps itself up to date: a page left open loads the new version when he comes back to it, never in the middle of an activity ---------- */
  let ver = null, stale = false;
  const refresh = () => { if (stale && document.visibilityState === "visible" && location.hash !== "#session" && !document.body.classList.contains("focus")) location.reload(); };
  const checkVer = async () => { try { const j = await (await fetch("/api/check", { cache: "no-store" })).json(); if (!j.v) return; if (!ver) ver = j.v; else if (j.v !== ver) { stale = true; refresh(); } } catch {} };
  checkVer(); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkVer(); }); addEventListener("pageshow", e => { if (e.persisted) checkVer(); }); addEventListener("hashchange", () => setTimeout(refresh, 50));

  /* ---------- AI coach ---------- */
  const toMessages = input => typeof input === "string" ? [{ role: "user", content: input }] : input;
  /* no answer after 75 seconds: stop waiting, so the screen shows a message with "Try again" */
  const limit = signal => { const c = new AbortController(); setTimeout(() => c.abort(), 75000); if (signal) { if (signal.aborted) c.abort(); signal.addEventListener("abort", () => c.abort()); } return c.signal; };
  const sample = async (input, opts = {}) => {
    const j = await api("/api/ai", { method: "POST", body: JSON.stringify({ messages: toMessages(input), tier: opts.modelTier || "quick" }), signal: limit(opts.signal) });
    const text = j.text || ""; try { opts.onText && opts.onText({ text, delta: text }); } catch {}
    return { text, truncated: false };
  };
  sample.json = async (input, opts = {}) => {
    const j = await api("/api/ai", { method: "POST", body: JSON.stringify({ messages: toMessages(input), json: true, tier: opts.modelTier || "quick" }), signal: limit(opts.signal) });
    const t = String(j.text || "").replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
    try { return JSON.parse(t); } catch { throw { code: "invalid_json", message: "bad JSON" }; }
  };
  sample.limits = async () => ({ images: false });

  /* ---------- technical log: what the voice and the microphone did on this device (never his words), so a fault can be traced ---------- */
  const logs = []; let logT = 0;
  const log = m => { logs.push(new Date().toISOString().slice(11, 23) + " " + m); if (logs.length > 60) logs.shift(); clearTimeout(logT);
    logT = setTimeout(() => { if (code()) api("/api/data?doc=diag/voice", { method: "PUT", body: JSON.stringify({ at: new Date().toISOString(), v: 6, ua: navigator.userAgent, homeScreen: !!navigator.standalone, logs }) }).catch(() => {}); }, 2500); };

  /* ---------- natural voice: one <audio> element, the way the voice test page played on his iPhone.
     (Web Audio stays silent there with the ring switch off, or when iOS has interrupted it.) ---------- */
  const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch {} };
  const el = new Audio(); el.preload = "auto"; el.setAttribute("playsinline", ""); session("playback");
  const quiet = (() => { const n = 800, d = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, x) => [...x].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
    w(0, "RIFF"); d.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 16000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, "data"); d.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([d.buffer], { type: "audio/wav" })); })();
  let recording = false; /* while the iPhone microphone is open, nothing may start sound */
  let primed = false, speaking = false;
  /* iPhone lets the element play later on its own once it has played inside a tap */
  const prime = () => { if (recording || speaking) return; el.onended = el.onerror = el.onplaying = null; el.src = quiet; const p = el.play(); p && p.then(() => { if (!primed) log("voice unlocked"); primed = true; }, () => {}); };
  ["touchend", "click", "keydown"].forEach(ev => document.addEventListener(ev, () => { if (!primed) prime(); }, { capture: true }));
  const notice = text => {
    document.getElementById("fm-notice")?.remove();
    const d = document.createElement("div"); d.id = "fm-notice"; d.setAttribute("role", "status"); d.style.cssText = "position:fixed;left:16px;right:16px;bottom:96px;z-index:99998;max-width:460px;margin:auto;padding:12px 16px;border-radius:12px;background:#2a1215;color:#fff;font:15px/1.45 -apple-system,system-ui,sans-serif";
    d.textContent = text; document.body.appendChild(d); setTimeout(() => d.remove(), 9000);
  };
  /* the free natural voice is used up for today: say so once, and let the app read with the phone's voice until it resets (00:00 UTC) */
  let outUntil = 0;
  const voiceOut = () => {
    if (Date.now() < outUntil) return; outUntil = new Date().setUTCHours(24, 0, 0, 0);
    notice("Today's free natural voice is used up. New sentences use your phone's voice until " + new Date(outUntil).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + ".");
  };
  const clip = new Map(); /* sentence -> Promise<blob address>, so a replay is instant */
  const fetchClip = text => {
    if (!clip.has(text)) {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
      const p = fetch("/api/tts?t=" + encodeURIComponent(text), { headers: { "x-code": code() }, signal: ctl.signal })
        .then(async r => { if (!r.ok) { const j = await r.json().catch(() => ({})); log("voice server " + r.status + " " + (j.error || "")); if (j.error === "voice_limit") voiceOut(); throw { code: "upstream_error" }; } return URL.createObjectURL(await r.blob()); })
        .finally(() => clearTimeout(t));
      p.catch(() => clip.delete(text)); clip.set(text, p);
      if (clip.size > 120) { const k = clip.keys().next().value; clip.get(k).then(u => URL.revokeObjectURL(u), () => {}); clip.delete(k); } }
    return clip.get(text);
  };
  const split = t => (String(t).replace(/\s+/g, " ").trim().match(/[^.!?…]+(?:[.!?…]+["')\]]*|$)/g) || []).map(s => s.trim()).filter(Boolean)
    .reduce((a, s) => { if (a.length && (a[a.length - 1].length < 30 || s.length < 12)) a[a.length - 1] += " " + s; else a.push(s); return a; }, []);
  const stateL = new Set(), lineL = new Set(); let rate = 1, gen = 0, rejectCur = null, state = "idle";
  const emit = (st, reason) => { state = st; stateL.forEach(f => { try { f({ state: st, reason }); } catch {} }); };
  /* plays one clip to its end; fails instead of waiting forever if the phone never starts it */
  const playClip = (url, r, my, onStart) => new Promise((ok, no) => {
    let started = false; const dog = setTimeout(() => { if (!started) end(no, { code: "upstream_error", message: "no start" }); }, 6000);
    const end = (f, v) => { clearTimeout(dog); el.onended = el.onerror = el.onplaying = null; f(v); };
    el.onplaying = () => { if (my !== gen) return; if (!started) { started = true; clearTimeout(dog); onStart(); } };
    el.onended = () => end(ok); el.onerror = () => end(no, { code: "upstream_error", message: "media error " + (el.error && el.error.code) });
    el.src = url; el.defaultPlaybackRate = el.playbackRate = Math.min(1.4, Math.max(0.75, r || 1));
    const p = el.play(); p && p.catch(e => { if (my === gen) end(no, { code: e && e.name === "NotAllowedError" ? "no_gesture" : "upstream_error", message: String(e && e.name) }); });
  });
  const tts = {
    async speak(textOrLines, opts = {}) {
      tts.stop("replaced"); const my = ++gen, t0 = Date.now();
      const lines = Array.isArray(textOrLines) ? textOrLines : [{ text: textOrLines, rate: opts.rate }];
      const parts = lines.flatMap(l => split(l.text).map(s => ({ s, rate: l.rate || opts.rate || rate })));
      if (!parts.length) return;
      if (!navigator.userActivation || navigator.userActivation.isActive) prime();
      speaking = true; parts.slice(0, 2).forEach(p => fetchClip(p.s).catch(() => {}));
      return new Promise(async (resolve, reject) => {
        rejectCur = reject;
        try {
          for (let i = 0; i < parts.length; i++) {
            if (parts[i + 1]) fetchClip(parts[i + 1].s).catch(() => {});
            const url = await fetchClip(parts[i].s); if (my !== gen) return;
            await playClip(url, parts[i].rate, my, () => { if (i === 0) { log("voice started after " + (Date.now() - t0) + " ms"); emit("speaking"); } }); if (my !== gen) return;
          }
          speaking = false; rejectCur = null; emit("idle", "completed"); resolve();
        } catch (e) {
          if (my !== gen) return; speaking = false; rejectCur = null; const c = (e && e.code) || "upstream_error"; log("voice failed: " + c + " " + ((e && (e.message || e.name)) || ""));
          if (c === "no_gesture") { primed = false; notice("Your phone held the sound back. Tap the speaker next to the words to hear them."); }
          emit("idle", "upstream_error"); reject({ code: typeof c === "string" ? c : "upstream_error", message: e && e.message });
        }
      });
    },
    add(lines) { return tts.speak(lines); },
    async stop(reason = "viewer_stopped") { gen++; if (speaking) { speaking = false; el.onended = el.onerror = el.onplaying = null; try { el.pause(); } catch {} } if (rejectCur) { const r = rejectCur; rejectCur = null; r({ code: "stopped" }); } if (state !== "idle") emit("idle", reason); },
    pause() { try { el.pause(); } catch {} }, resume() { try { el.play().catch(() => {}); } catch {} },
    setRate(r) { rate = r || 1; },
    onState(f) { stateL.add(f); return () => stateL.delete(f); }, onLine(f) { lineL.add(f); return () => lineL.delete(f); }, onPosition() { return () => {}; },
  };

  /* ---------- microphone ---------- */
  const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  /* a page opened inside another iPhone app (not Safari, not the home-screen icon): leave its microphone alone */
  const inApp = iOS && !navigator.standalone && !/Safari\//.test(navigator.userAgent);
  const within = (p, ms, code) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no({ code }), ms); })]).finally(() => clearTimeout(t)); };

  /* iPhone/iPad: Safari's speech recognition can lock up after the page has played sound (a WebKit bug), so it is never used there.
     The answer is recorded, and the server writes the words. Every wait has a time limit, so the screen always comes back. */
  const recorderDictation = () => {
    const L = { p: new Set(), f: new Set(), s: new Set() }, on = k => f => (L[k].add(f), () => L[k].delete(f));
    const say = (k, v) => L[k].forEach(f => { try { f(v); } catch {} });
    const MAX = 6 * 60e3; let cur = null;
    const release = r => { clearTimeout(r.max); try { r.stream.getTracks().forEach(t => t.stop()); } catch {} recording = false; session("playback"); };
    const b64 = blob => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(",")[1] || ""); f.onerror = no; f.readAsDataURL(blob); });
    async function start() {
      if (cur) return; const r = cur = { chunks: [] }; let late = false;
      try { tts.stop(); } catch {}
      recording = true; say("s", { state: "starting" });
      try { el.pause(); } catch {} session("play-and-record");
      try {
        const ask = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        ask.then(st => { if (late) st.getTracks().forEach(t => t.stop()); }, () => {});
        r.stream = await within(ask, 20000, "unavailable");
        const type = ["audio/mp4", "audio/webm"].find(t => MediaRecorder.isTypeSupported(t));
        r.rec = new MediaRecorder(r.stream, Object.assign({ audioBitsPerSecond: 32000 }, type ? { mimeType: type } : {}));
        r.done = new Promise(ok => { r.rec.onstop = ok; r.rec.onerror = ok; });
        r.rec.ondataavailable = e => { if (e.data && e.data.size) r.chunks.push(e.data); };
        r.rec.start(); r.at = Date.now();
      } catch (e) {
        late = true; release(r); cur = null; const no = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
        log("mic failed: " + ((e && (e.name || e.code)) || e)); say("s", { state: "idle" }); throw { code: no ? "not_granted" : "unavailable", message: String((e && (e.name || e.code)) || e) };
      }
      r.stream.getTracks().forEach(t => { t.onended = () => stop(); }); r.max = setTimeout(() => stop(), MAX);
      log("mic recording " + r.rec.mimeType); say("s", { state: "listening" }); say("p", { text: "I'm listening. Tap the button when you finish." });
    }
    function stop() {
      const r = cur; if (!r || !r.rec) return Promise.resolve(); if (r.ending) return r.ending;
      return r.ending = (async () => {
        say("s", { state: "finishing" }); let reason = "stopped";
        try {
          try { r.rec.state !== "inactive" && r.rec.stop(); } catch {}
          await within(r.done, 4000, "stuck").catch(() => {}); release(r);
          const blob = new Blob(r.chunks, { type: r.rec.mimeType });
          if (blob.size < 500 || Date.now() - r.at < 500) notice("That was too short to hear. Tap the microphone, speak, then tap it again.");
          else {
            const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
            const j = await api("/api/stt", { method: "POST", body: await b64(blob), signal: ctl.signal, headers: { "content-type": "text/plain" } }).finally(() => clearTimeout(t));
            const text = String(j.text || "").trim();
            log("mic answer: " + blob.size + " bytes, " + text.split(/\s+/).filter(Boolean).length + " words");
            if (text) say("f", { text: " " + text }); else notice("I couldn't hear any words. Move a little closer to the phone and try again.");
          }
        } catch (e) {
          log("mic answer failed: " + ((e && (e.message || e.name)) || e));
          if (e && e.message === "voice_limit") { reason = "unavailable"; notice("Today's free microphone time is used up. Use the microphone on your iPhone keyboard for now."); }
          else notice(e && e.code === "not_granted" ? "Your app code wasn't accepted. Close FluentMind and open it again." : "Your answer didn't reach the server. Check your internet and try again.");
        } finally { release(r); cur = null; say("s", { state: "idle", reason }); }
      })();
    }
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
    return { onPartial: on("p"), onFinal: on("f"), onState: on("s"), start, stop };
  };
  const canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  const SR = !iOS && (window.SpeechRecognition || window.webkitSpeechRecognition);
  window.FM_NO_LIVE_WORDS = iOS;
  if (inApp) { log("opened inside another app: no microphone"); const tell = () => notice("To use the microphone, open this page in Safari."); if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tell); else tell(); }
  const dictation = inApp ? null : iOS ? (canRecord ? recorderDictation() : null) : SR ? (() => {
    const L = { p: new Set(), f: new Set(), s: new Set() }; let rec = null, stopRes = null, stopping = false;
    const emitD = (k, v) => L[k].forEach(f => { try { f(v); } catch {} });
    return {
      onPartial: f => (L.p.add(f), () => L.p.delete(f)), onFinal: f => (L.f.add(f), () => L.f.delete(f)), onState: f => (L.s.add(f), () => L.s.delete(f)),
      start() {
        return new Promise((resolve, reject) => {
          try { tts.stop(); } catch {}
          rec = new SR(); rec.lang = "en-US"; rec.continuous = true; rec.interimResults = true; stopping = false; let started = false;
          rec.onstart = () => { started = true; emitD("s", { state: "listening" }); resolve(); };
          rec.onresult = e => { let interim = ""; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) emitD("f", { text: r[0].transcript.trim() }); else interim += r[0].transcript; } if (interim) emitD("p", { text: interim.trim() }); };
          rec.onerror = e => { const c = e.error; if (!started) reject({ code: c === "not-allowed" || c === "service-not-allowed" ? "not_granted" : "unavailable", message: c }); else if (c !== "no-speech" && c !== "aborted") emitD("s", { state: "idle", reason: c === "not-allowed" ? "not_granted" : "upstream_error" }); };
          rec.onend = () => { const r = stopRes; stopRes = null; rec = null; emitD("s", { state: "idle", reason: stopping ? "stopped" : "hidden" }); if (r) r(); };
          try { rec.start(); } catch (e) { reject({ code: "unavailable", message: String(e && e.message || e) }); }
        });
      },
      stop() { if (!rec) return Promise.resolve(); stopping = true; return new Promise(r => { stopRes = r; try { rec.stop(); } catch { r(); } setTimeout(() => { if (stopRes) { stopRes = null; r(); } }, 2500); }); },
    };
  })() : null;

  /* ---------- progress on the server ---------- */
  const P = p => String(p).replace(/^data\/users\/[^/]+/, "users/me");
  const snap = (id, data) => ({ id, exists: data != null, data: () => data == null ? undefined : JSON.parse(JSON.stringify(data)) });
  const docRef = path => ({
    id: path.split("/").pop(),
    async get() { const j = await api("/api/data?doc=" + encodeURIComponent(P(path))); return snap(path.split("/").pop(), j.exists ? j.data : null); },
    async set(v) { await api("/api/data?doc=" + encodeURIComponent(P(path)), { method: "PUT", body: JSON.stringify(v) }); },
    async update(v) { const cur = (await this.get()).data() || {}; await this.set(Object.assign(cur, v)); },
    async delete() { await api("/api/data?doc=" + encodeURIComponent(P(path)), { method: "DELETE" }); },
  });
  const db = {
    collection(path) { return { doc: id => docRef(path + "/" + id), async get() { const j = await api("/api/data?list=" + encodeURIComponent(P(path))); return { docs: j.docs.map(d => snap(d.id, d.data)), empty: !j.docs.length, size: j.docs.length }; } }; },
    doc(path) { return docRef(path); },
  };
  const user = { async id() { return code() ? "me" : null; }, async me() { return { id: "me", name: "" }; }, async isOwner() { return true; }, async canEdit() { return true; }, async can() { return true; }, async profiles() { return {}; } };
  const permissions = { async state() { return {}; }, async request() { return {}; }, async manage() {} };

  /* the server voice is the default voice on every device of the standalone app (it is free and natural) */
  if (!ls.get("fm.standaloneInit")) { ls.set("fm.voiceEngine", JSON.stringify("claude")); ls.set("fm.standaloneInit", "1"); }

  /* ---------- first open: his private code, and moving his progress from the old Claude version ---------- */
  const gate = () => {
    const el = document.createElement("div");
    el.id = "fm-gate";
    el.innerHTML = `<style>#fm-gate{position:fixed;inset:0;z-index:99999;background:#fff;display:flex;align-items:center;justify-content:center;padding:24px;font:16px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#1a1a1a}
#fm-gate .c{max-width:420px;width:100%}#fm-gate h1{font-size:24px;margin:0 0 4px;color:#D0263A}#fm-gate p{color:#555;line-height:1.5;margin:8px 0 16px}
#fm-gate input,#fm-gate textarea{width:100%;box-sizing:border-box;font:inherit;padding:12px 14px;border:1.5px solid #ddd;border-radius:12px;margin:6px 0}
#fm-gate textarea{height:90px;font-size:13px}#fm-gate button{width:100%;font:inherit;font-weight:600;padding:13px;border:0;border-radius:12px;background:#D0263A;color:#fff;margin-top:10px}
#fm-gate button.sec{background:#fff;color:#D0263A;border:1.5px solid #D0263A}#fm-gate .err{color:#9B1C2C;font-size:14px;min-height:20px}#fm-gate details{margin-top:18px}#fm-gate summary{cursor:pointer;color:#D0263A;font-weight:600}</style>
<div class="c"><h1>FluentMind</h1><p>Think naturally. Speak confidently.<br>Enter your private app code.</p>
<input id="fm-code" type="password" autocomplete="current-password" placeholder="Your app code"><div class="err" id="fm-err"></div>
<details><summary>Bring my progress from the old version</summary><p>In the old FluentMind inside Claude, open Settings and tap <b>Copy my progress</b>. Then paste it here.</p><textarea id="fm-imp" placeholder="Paste here"></textarea></details>
<button id="fm-go">Start</button></div>`;
    document.documentElement.appendChild(el);
    const err = el.querySelector("#fm-err");
    el.querySelector("#fm-go").onclick = async () => {
      const c = el.querySelector("#fm-code").value.trim(); if (!c) { err.textContent = "Enter your code."; return; }
      err.textContent = "Checking…";
      try { const r = await fetch("/api/check", { headers: { "x-code": c } }); if (r.status === 429) { err.textContent = "Too many tries. Wait a minute, then try again."; return; } const j = await r.json();
        if (!j.code) { err.textContent = "The server has no APP_CODE yet. Add it in Cloudflare first."; return; }
        if (!j.codeOk) { err.textContent = "That code isn't right."; return; } }
      catch { err.textContent = "Can't reach the server. Check your internet."; return; }
      const imp = el.querySelector("#fm-imp").value.trim();
      if (imp) { const n = importProgress(imp); if (n < 0) { err.textContent = "That progress text isn't complete. Copy it again."; return; } }
      ls.set("fm.syncCode", c); location.reload();
    };
  };
  const importProgress = txt => {
    try { const raw = txt.replace(/^\s*FMBACKUP1:/, ""); const b = JSON.parse(raw); if (!b || !b.profile) return -1;
      let n = 0; for (const k of ["profile", "sessions", "errors", "recent", "academy", "words", "lessons"]) if (b[k] != null) { ls.set("fm." + k, JSON.stringify(b[k])); n++; }
      try { localStorage.removeItem("fm.syncUid"); } catch {}
      return n; } catch { return -1; }
  };
  window.FM_importProgress = importProgress;
  if (!code()) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", gate); else gate(); }

  const caps = { sample, tts, dictation, db: code() ? db : null, user: code() ? user : null, permissions };
  window.FM_STANDALONE = true;
  window.claude = { use: name => Promise.resolve(caps[name] || null) };
})();
