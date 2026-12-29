/* ============ simple home (2026-12-29): one guided practice, Talk with Nada, and everything else in More ============
   tools/port.py puts this file into public/index.html just before the app starts. */
const DAILY = [
  { k: "convo", t: "Chat with Nada", s: "Chat", ic: "chat", run: fresh => startConvo({ scenario: "friend", fresh }) },
  { k: "word", t: "One new word", s: "Word", ic: "word", run: () => openWord(wordOfDay().toLowerCase(), {}) },
  { k: "talk", t: "Speak for one minute", s: "Speak", ic: "mic", run: () => TopicTalk(Object.assign(topicForToday(dayKey()), { target: 60 })) },
  { k: "situation", t: "A real school situation", s: "School", ic: "users", run: () => { const c = School.current(), g = School.stage(c.id); ThinkSpeak((c.sits.find(x => !g.sits[x.id]) || c.sits[0]).id); } },
  { k: "review", t: "Quick review", s: "Review", ic: "check", run: () => dueErrors().length ? ReviewMistakes() : dueWords().length ? ReviewWords() : ChooseExpr(School.current().id, { count: 3, title: "Quick review" }) },
];
/* no account page on the first open: his private code already protects the app. An email and password stay optional, in Settings */
needGate = () => Auth.rec ? !Auth.unlocked() : S.profile.authSkipped === false && !!$("#gate");
/* conversations: keep the newest message in view, above the microphone */
{ let t = 0, seen = null;
  const show = () => { const dock = $$(".composer.dock").find(d => d.offsetParent), list = $$(".convo").find(l => l.offsetParent), m = list?.lastElementChild; if (!dock || !m || current !== "session") return;
    const wide = innerWidth > 899, bar = $(wide ? ".topbar" : ".dbar"), top = (bar?.isConnected ? bar.offsetHeight : 0) + 8, bottom = innerHeight - dock.offsetHeight, r = m.getBoundingClientRect();
    const by = r.height <= bottom - top ? r.bottom - bottom : r.top - top; if (by > 4 || r.top < top - 4) window.scrollBy({ top: by, behavior: "smooth" }); };
  const soon = () => { clearTimeout(t); t = setTimeout(show, 60); };
  const ro = new ResizeObserver(soon);
  new MutationObserver(ms => { if (!ms.some(m => m.target.classList?.contains("convo") || [...m.addedNodes].some(n => n.querySelector?.(".convo") || n.classList?.contains("dock")))) return;
    const d = $$(".composer.dock").find(x => x.offsetParent); if (d && d !== seen) { ro.disconnect(); ro.observe(seen = d); } soon(); }).observe($("#main"), { childList: true, subtree: true }); }
/* the day's word card is fetched quietly while he does the first step, so step 2 opens at once */
{ const get = fetchWordCard, busy = new Map(); fetchWordCard = function (word, context) { const k = slug(word) + "|" + (context || ""); if (!busy.has(k)) { const p = get(word, context); busy.set(k, p); p.catch(() => busy.delete(k)); } return busy.get(k); }; }
const Daily = {
  on: false, i: 0, barEl: null,
  get st() { const k = dayKey(); if (S.profile.daily?.k !== k) S.profile.daily = { k, done: {}, seen: {} }; const d = S.profile.daily; d.tried = d.tried || {}; d.skip = d.skip || {}; return d; },
  count() { return DAILY.filter(x => this.st.done[x.k]).length; },
  /* the next step to do; steps he skipped come back after the others */
  next() { const st = this.st, i = DAILY.findIndex(x => !st.done[x.k] && !st.skip[x.k]); return i >= 0 ? i : DAILY.findIndex(x => !st.done[x.k]); },
  start() { const i = this.next(); if (i < 0) { S.profile.daily = null; return this.open(0); } this.open(i); },
  open(i) { const x = DAILY[i], fresh = !this.st.seen[x.k]; this.on = true; this.i = i; this.st.seen[x.k] = 1; delete this.st.skip[x.k]; Store.save("profile"); x.run(fresh); if (i === 0 && AI.ok) { const w = wordOfDay().toLowerCase(); if (!S.words[slug(w)]?.simple) fetchWordCard(w, undefined).catch(() => {}); } },
  /* he answered something in this step: only then does it count as done */
  tried() { if (!this.on || current !== "session") return; const k = DAILY[this.i].k; if (this.st.tried[k]) return; this.st.tried[k] = 1; Store.save("profile"); const old = this.barEl; if (old?.isConnected) old.replaceWith(this.bar()); },
  finish() { const st = this.st, k = DAILY[this.i].k; if (st.tried[k]) st.done[k] = Date.now(); else st.skip[k] = 1; Store.save("profile");
    const i = DAILY.findIndex(x => !st.done[x.k] && !st.skip[x.k]); if (i >= 0) return this.open(i);
    this.on = false; const n = this.count(), left = DAILY.filter(x => !st.done[x.k]), all = !left.length;
    launchFocus("Today's practice", all ? "Finished" : `${n} of ${DAILY.length} steps done`, view => view.append(h("div", { class: "empty" }, icon(all ? "check" : "play", "lg"),
      h("b", null, all ? "Well done. All five steps are finished." : n ? `You finished ${n} of ${DAILY.length} steps.` : "You haven't practised yet today."),
      h("span", null, all ? "Come back tomorrow for a new practice." : "Skipped: " + left.map(x => x.t).join(", ") + "."),
      h("div", { class: "row", style: { justifyContent: "center", marginTop: "10px" } }, all ? "" : h("button", { class: "btn primary", type: "button", onclick: () => this.start() }, icon("play"), n ? "Do the skipped steps" : "Start now"),
        h("button", { class: "btn" + (all ? " primary" : ""), type: "button", onclick: () => _go("today") }, "Back to Home"), all ? h("button", { class: "btn", type: "button", onclick: () => talkNada() }, icon("mic"), "Talk with Nada") : "")))); },
  bar() { const x = DAILY[this.i], st = this.st, ok = !!st.tried[x.k], last = DAILY.every((y, j) => j === this.i || st.done[y.k] || st.skip[y.k]);
    return this.barEl = h("div", { class: "dbar" }, h("span", { style: { minWidth: 0 } }, h("span", { class: "eyebrow" }, `Step ${this.i + 1} of ${DAILY.length}`), h("b", null, x.t)),
      h("button", { class: "btn sm" + (ok ? " primary" : ""), type: "button", onclick: () => this.finish() }, ok ? (last ? "Finish" : "Next step") : "Skip this step", icon("arrow"))); },
};
{ const c = Composer; Composer = function (opt) { const done = opt.onDone; return c(Object.assign({}, opt, { onDone(...a) { Daily.tried(); return done?.apply(this, a); } })); }; }
document.addEventListener("click", e => { const b = Daily.on && DAILY[Daily.i].k === "review" && e.target.closest?.(".review-card button"); if (b && b.getAttribute("aria-label") !== "Listen") Daily.tried(); }, true);
/* while the practice is on, every activity shows the step bar, and leaving an activity goes to the next step */
const _go = go;
go = function (id) { if (Daily.on && current === "session" && /^(today|practice|school|reviewhub|words|notebook|study|talk$)/.test(id)) return Daily.finish(); return _go(id); };
{ const lf = launchFocus; launchFocus = function (title, sub, build) { lf(title, sub, (view, ui) => { if (Daily.on) view.append(Daily.bar()); build(view, ui); }); }; }
{ const rt = route; route = function () { if (location.hash !== "#session") Daily.on = false; return rt(); }; window.addEventListener("hashchange", () => { if (location.hash !== "#session") Daily.on = false; }); }

ROUTES.today = view => {
  const p = S.profile, hr = new Date().getHours(), name = (p.name || "").trim(), n = Daily.count(), all = n === DAILY.length, st = Daily.st;
  p.seenVersion = APP_VERSION;
  view.classList.add("shome");
  view.append(h("h1", null, `${hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening"}${name ? ", " + name : ""}`));
  if (!AI.ok && AI.checked) view.append(aiMissing());
  view.append(h("section", { class: "dcard", "aria-label": "Today's practice" },
    h("h2", null, all ? "Today's practice is done" : "Today's practice"),
    h("ol", { class: "dsteps" }, DAILY.map((x, i) => h("li", { class: st.done[x.k] ? "ok" : i === Daily.next() ? "now" : "" }, h("span", { class: "di" }, icon(st.done[x.k] ? "check" : x.ic)), x.s))),
    h("button", { class: "btn dgo", type: "button", onclick: () => Daily.start() }, icon(all ? "replay" : "play"), all ? "Practise again" : n || Object.keys(st.seen).length ? `Continue: step ${Daily.next() + 1} of ${DAILY.length}` : "Start today's practice"),
    h("p", { lang: "ar", dir: "rtl" }, all ? "خلّصت تمرين النهارده. برافو عليك!" : "خمس خطوات قصيرة، والتطبيق هيمشّيك فيهم واحدة واحدة.")));
  view.append(h("button", { class: "btn dnada", type: "button", onclick: () => talkNada() }, icon("mic"), "Talk with Nada"),
    h("p", { class: "dnote", lang: "ar", dir: "rtl" }, "كلام حر مع ندى في أي موضوع."));
};
ROUTES.more = view => {
  const due = dueErrors().length + dueWords().length;
  const row = ([to, ic, t, d]) => h("a", { class: "prow", href: "#" + to }, pIcon(ic), h("span", { style: { minWidth: 0 } }, h("b", null, t), h("span", { class: "pd" }, d)), h("span", { class: "pm" }, icon("arrow")));
  view.classList.add("shome");
  view.append(h("h1", null, "More"));
  [["Speaking", [["practice", "mic", "Practice activities", "Choose any speaking activity"], ["talk", "chat", "Role-plays", "Talk to a parent, a colleague or a student"], ["reallife", "compass", "Real-Life English", "Everyday and UAE situations"], ["interview", "target", "Job interviews", "Questions, answers and mock interviews"]]],
    ["Words", [["reviewhub", "check", "Review", due ? `${due} due today` : "Nothing due today"], ["words", "word", "Vocabulary bank", "Words you saved"], ["notebook", "notebook", "Mistake notebook", "Your mistakes and how to fix them"], ["visual", "eye", "Everyday English", "Picture vocabulary"]]],
    ["Courses", [["path", "path", "My path", "Step by step to your target level"], ["school", "board", "School English", "Eight stages of school talk"], ["academies", "users", "Teaching academies", "Explain and manage a class in English"], ["math", "calc", "Math Academy", "Maths language for Grades 7 to 12"], ["toolkit", "bulb", "Teaching toolkit", "Phrases and strategies for lessons"], ["map", "layers", "All courses and lessons", "The full list"]]],
    ["You", [["journey", "trophy", "Progress", "Your practice and results"], ["level", "target", "English level", "Test and level by skill"], ["prefs", "gear", "Settings", "Voice, sign-in and your data"], ["report", "help", "Report a problem", "Tell us what went wrong"]]],
  ].forEach(([g, rows]) => view.append(h("div", { class: "section-h" }, h("h2", null, g)), h("div", { class: "prow-list" }, rows.filter(r => ROUTES[r[0]]).map(row))));
};
window.FM_TABS = [["today", "Home", "home"], ["more", "More", "layers"]];
window.FM_TABOWN = (own, id) => !own && !id ? null : id === "today" || own === "today" && id !== "study" && id !== "start" ? "today" : "more";
RAIL_MAIN.splice(0, RAIL_MAIN.length, "today", "talk");
RAIL_MORE.unshift(["Practice and review", ["practice", "map", "reviewhub", "journey"]]);
document.head.append(h("style", null, `
#tabbar{grid-template-columns:repeat(2,minmax(0,1fr))}
#xpchip,#nbbtn{display:none}
.shome{--blue:var(--chalk);--blue-text:var(--chalk-text);--blue-soft:var(--chalk-soft)}
.shome>h1{padding-top:8px}
.dcard{border-radius:var(--r-lg);background:#b41f33;color:#fff;padding:24px 18px 20px;display:grid;gap:18px;text-align:center}
.dcard h2{color:#fff;font-size:1.45rem}
.dcard p{margin:0;font-size:1rem;color:#fff}
.dsteps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;font-size:.8rem;color:#ffe3e6}
.dsteps li{display:grid;gap:6px;justify-items:center}
.dsteps .di{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;border:1.5px solid rgba(255,255,255,.45)}
.dsteps .now{color:#fff;font-weight:700}.dsteps .now .di{border-color:#fff;background:rgba(255,255,255,.2)}
.dsteps .ok .di{background:#fff;color:#b41f33;border-color:#fff}
.btn.dgo{width:100%;min-height:62px;font-size:1.12rem;font-weight:700;background:#fff;color:#a01b2d;border-color:#fff;border-radius:18px}
.btn.dnada{width:100%;min-height:62px;font-size:1.12rem;font-weight:700;border-radius:18px;border:1.5px solid var(--chalk);color:var(--chalk-text)}
.dnote{margin:-6px 0 0;text-align:center;color:var(--fg2)}
.composer.dock .livebox.empty-live{display:none}
.review-card .btn{white-space:normal;height:auto}
@media (max-width:899px){.dbar{position:sticky;top:env(safe-area-inset-top,0px);z-index:6}}
.dbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:16px;background:var(--chalk-soft)}
.dbar b{display:block}.dbar .btn{flex:none}
`));

