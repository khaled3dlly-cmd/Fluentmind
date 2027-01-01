/* ============ simple home and shell (27.0) ============
   Four places: Today, Practise, Courses, You, and one search for everything. Every page knows its name and its parent (PAGES),
   so the back link, the page heading, the browser title and the menu always agree.
   tools/home.py puts this file into public/index.html just before the app starts. */

/* ---------- pages: one name each, one parent each ---------- */
const PAGES = {
  today: { t: "Today", ic: "home" }, practice: { t: "Practise", ic: "mic" }, map: { t: "Courses", ic: "compass" }, you: { t: "You", ic: "trophy" },
  search: { t: "Search", ic: "search", up: "today" },
  talk: { t: "Talk and role-play", up: "practice", ic: "chat", d: "Free talk with Nada, a parent, a colleague or an interviewer" },
  "practice-speak": { t: "Speaking skills", up: "practice", ic: "mic", d: "Explain, describe, argue and tell stories, with or without a timer" },
  "practice-school": { t: "School situations", up: "practice", ic: "users", d: "Students, parents, colleagues and leaders; teach a practice class" },
  reallife: { t: "Real-Life English", up: "practice", ic: "compass", d: "Shops, doctors, home, travel and life in the UAE" },
  interview: { t: "Job interviews", up: "practice", ic: "target", d: "Question bank, model answers and mock interviews" },
  "practice-math": { t: "Maths in English", up: "practice", ic: "calc", d: "Say maths clearly: words, steps, instructions and reasons" },
  reviewhub: { t: "Words and review", up: "practice", ic: "word", d: "What is due today, your saved words and your mistakes" },
  challenges: { t: "Timed challenge", up: "practice-speak", ic: "clock" },
  "practice-interview": { t: "Interview practice by interviewer", up: "interview", ic: "target" },
  simulator: { t: "School scenarios", up: "practice-school", ic: "users" }, strategies: { t: "Teaching strategies", up: "practice-school", ic: "layers" },
  words: { t: "Vocabulary bank", up: "reviewhub", ic: "word" }, notebook: { t: "Mistake notebook", up: "reviewhub", ic: "notebook" },
  ivbank: { t: "Question bank", up: "interview" }, ivgen: { t: "Generate new questions", up: "interview" }, ivimport: { t: "Import questions", up: "interview" }, ivsources: { t: "Sources and UAE requirements", up: "interview" },
  study: { t: "Guided lesson", up: "map", ic: "sun", lead: 1, d: "One lesson a day, chosen from your path and your School English stage" },
  path: { t: "My path", up: "map", ic: "path", lead: 1, d: "Step by step from your level to your target" }, start: { t: "Goal and level", up: "map", ic: "target", d: "Choose your target and find your level" },
  school: { t: "School English", up: "map", ic: "board", d: "Eight stages, from daily staffroom talk to leading a discussion" },
  maths: { t: "Maths", up: "map", ic: "calc", d: "Learn and check the maths, or learn to teach it in English" }, math: { t: "Maths Academy, Grades 7–12", up: "maths" },
  academies: { t: "Teaching academies", up: "map", ic: "users", d: "Teach science, physics, English, finance or computing in English" },
  visual: { t: "Everyday English in pictures", up: "map", ic: "eye", d: "Picture words and actions for daily life" },
  journey: { t: "Progress", up: "you", ic: "trophy", d: "Your practice, results and badges" }, level: { t: "English level", up: "you", ic: "target", d: "Level test and your level in each skill" },
  prefs: { t: "Settings", up: "you", ic: "gear", d: "Your plan, voice, sign-in and data" }, "prefs-voice": { t: "Voice and mic", up: "prefs" }, "prefs-data": { t: "Data and sign-in", up: "prefs" }, "prefs-diag": { t: "Diagnostics", up: "prefs" },
  report: { t: "Report a problem", up: "you", ic: "help", d: "Tell us what went wrong, in a few words" }, whatsnew: { t: "What's new", up: "you", ic: "spark", d: "What changed in each version" }, allfeatures: { t: "All features", up: "you", ic: "layers", d: "The full list, and what is not built yet" }, checklist: { t: "First-week checklist", up: "prefs-diag" },
};
const ROOTS = ["today", "practice", "map", "you"];
function pageOf(id) {
  if (PAGES[id]) return PAGES[id];
  const h1 = $("#main h1")?.textContent || "FluentMind";
  if (id.startsWith("ivbank-")) return { up: "interview" }; if (id.startsWith("iv-")) return { up: "interview" };
  if (id.startsWith("rl-S")) return { up: "school" }; if (id.startsWith("rl-")) return { up: "reallife" }; if (id.startsWith("school-")) return { up: "school" };
  if (id.startsWith("mb-")) return { up: "math" }; if (id === "a-math") return { up: "maths" }; if (id.startsWith("a-")) return { up: "academies" };
  return { t: h1, up: "today" };
}
const rootOf = id => { let n = 0; while (id && !ROOTS.includes(id) && n++ < 9) id = pageOf(id).up; return id || "today"; };
const kidsOf = id => Object.keys(PAGES).filter(k => PAGES[k].up === id && PAGES[k].ic && k !== "search" && k !== "start");
const prow = ({ href, ic, t, d, m, onclick, cls }) => h(href ? "a" : "button", { class: "prow" + (cls ? " " + cls : ""), href, type: href ? null : "button", onclick }, pIcon(ic || "arrow"), h("span", { style: { minWidth: 0 } }, h("b", null, t), d ? h("span", { class: "pd" }, d) : ""), h("span", { class: "pm" }, m || "", icon("arrow")));
const pageRow = (id, m) => prow({ href: "#" + id, ic: PAGES[id].ic, t: PAGES[id].t, d: PAGES[id].d, m });
const rowList = (...rows) => h("div", { class: "prow-list" }, rows.flat().filter(Boolean));
const sec = (t, extra) => h("div", { class: "section-h" }, h("h2", null, t), extra || "");

/* ---------- today's practice: the steps, used by Today and by Settings ---------- */
const openTurns = () => S.recent.convo?.turns?.filter(t => t.role === "user").length || 0;
const DAILY_ALL = [
  { k: "convo", t: "Talk with Nada", d: "A short, free conversation. She never stops you to correct you.", min: 8, ic: "chat", on: 1, run: fresh => startConvo({ scenario: "friend", fresh }) },
  { k: "word", t: "One new word", d: "Understand it, hear it, and use it in your own sentence.", min: 5, ic: "word", on: 1, run: () => openWord(wordOfDay().toLowerCase(), {}) },
  { k: "talk", t: "Speak for one minute", d: "One question, one minute, then clear feedback.", min: 4, ic: "mic", on: 1, run: () => TopicTalk(Object.assign(topicForToday(dayKey()), { target: 60 })) },
  { k: "situation", t: "A real school situation", d: "Plan what you would say to a colleague, parent or student, then say it.", min: 6, ic: "users", on: 1, run: () => { const c = School.current(), g = School.stage(c.id); ThinkSpeak((c.sits.find(x => !g.sits[x.id]) || c.sits[0]).id); } },
  { k: "review", t: "Quick review", d: "Your own mistakes and saved words that are due today.", min: 4, ic: "check", on: 1, run: () => dueErrors().length ? ReviewMistakes() : dueWords().length ? ReviewWords() : ChooseExpr(School.current().id, { count: 3, title: "Quick review" }) },
  { k: "explain", t: "Explain a word", d: "Explain an idea without reading.", min: 4, ic: "bulb", run: () => ExplainIt({}) },
  { k: "challenge", t: "Timed challenge", d: "Speak before the time runs out.", min: 3, ic: "clock", run: () => SpeakChallenge(dailyChallenge()) },
  { k: "drill", t: "Think fast", d: "Five questions, start within five seconds.", min: 3, ic: "bolt", run: () => Drill({}) },
  { k: "story", t: "Tell a story", d: "Tell a true story, then tell it better.", min: 6, ic: "feather", run: () => Story({}) },
  { k: "classroom", t: "Teach a practice class", d: "Students ask, misunderstand and joke.", min: 8, ic: "board", run: () => Classroom({}) },
  { k: "visual", t: "Everyday English in pictures", d: "A few everyday words and actions.", min: 5, ic: "eye", run: () => VDaily() },
];
const DAILY = [];
/* his own choice of steps (Settings); the five main steps when he has not chosen */
function dailyKeys() { const p = S.profile.settings.daily; const ks = Array.isArray(p) ? p.filter(k => DAILY_ALL.some(x => x.k === k)) : []; return ks.length ? ks : DAILY_ALL.filter(x => x.on).map(x => x.k); }
function loadDaily() { const ks = dailyKeys(); DAILY.splice(0, DAILY.length, ...DAILY_ALL.filter(x => ks.includes(x.k))); return DAILY; }
loadDaily();
const dailyMin = (xs = DAILY) => xs.reduce((a, x) => a + x.min, 0);
function planEditor() {
  sheet((box, close) => {
    let ks = dailyKeys().slice(); const total = h("b"), list = h("div", { class: "stack", style: { gap: 0 } });
    const draw = () => { total.textContent = `${ks.length} steps, about ${dailyMin(DAILY_ALL.filter(x => ks.includes(x.k)))} minutes`;
      list.replaceChildren(...DAILY_ALL.map(x => { const on = ks.includes(x.k); return h("div", { class: "set-row" }, h("div", { class: "l" }, h("b", null, x.t), h("span", null, `${x.d} About ${x.min} min.`)), h("button", { class: "switch", type: "button", role: "switch", "aria-label": x.t, "aria-checked": String(on), onclick: e => { ks = on ? ks.filter(k => k !== x.k) : [...ks, x.k]; draw(); [...list.querySelectorAll(".switch")].find(b => b.getAttribute("aria-label") === x.t)?.focus(); } })); })); };
    box.append(h("h2", null, "Today's practice"), h("p", { class: "small muted" }, "Choose the steps you want each day. These are the same steps you see on Today."), list, h("p", { "aria-live": "polite" }, total),
      h("div", { class: "row" }, h("button", { class: "btn primary", type: "button", onclick: () => { if (!ks.length) return toast("Keep at least one step.", "help"); S.profile.settings.daily = DAILY_ALL.filter(x => ks.includes(x.k)).map(x => x.k); Store.save("profile"); loadDaily(); close(); toast("Saved", "check"); route(); } }, "Save"),
        h("button", { class: "btn ghost", type: "button", onclick: () => { ks = DAILY_ALL.filter(x => x.on).map(x => x.k); draw(); } }, "The five main steps")));
    draw();
  });
}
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
  start() { loadDaily(); const i = this.next(); if (i < 0) { S.profile.daily = null; return this.open(0); } this.open(i); },
  open(i) { const x = DAILY[i], fresh = !this.st.seen[x.k]; this.on = true; this.i = i; this.st.seen[x.k] = 1; delete this.st.skip[x.k]; Store.save("profile"); x.run(fresh); if (i === 0 && AI.ok && DAILY.some(y => y.k === "word")) { const w = wordOfDay().toLowerCase(); if (!S.words[slug(w)]?.simple) fetchWordCard(w, undefined).catch(() => {}); } },
  /* he answered something in this step: only then does it count as done */
  tried() { if (!this.on || current !== "session") return; const k = DAILY[this.i].k; if (this.st.tried[k]) return; this.st.tried[k] = 1; Store.save("profile"); const old = this.barEl; if (old?.isConnected) old.replaceWith(this.bar()); },
  finish() { const st = this.st, k = DAILY[this.i].k; if (st.tried[k]) st.done[k] = Date.now(); else st.skip[k] = 1; Store.save("profile");
    const i = DAILY.findIndex(x => !st.done[x.k] && !st.skip[x.k]); if (i >= 0) return this.open(i);
    this.on = false; const n = this.count(), left = DAILY.filter(x => !st.done[x.k]), all = !left.length;
    launchFocus("Today's practice", all ? "Finished" : `${n} of ${DAILY.length} steps done`, view => view.append(h("div", { class: "empty" }, icon(all ? "check" : "play", "lg"),
      h("b", null, all ? `Well done. All ${DAILY.length} steps are finished.` : n ? `You finished ${n} of ${DAILY.length} steps.` : "You haven't practised yet today."),
      h("span", null, all ? "Come back tomorrow for a new practice." : "Skipped: " + left.map(x => x.t).join(", ") + "."),
      h("div", { class: "row", style: { justifyContent: "center", marginTop: "10px" } }, all ? "" : h("button", { class: "btn primary", type: "button", onclick: () => this.start() }, icon("play"), n ? "Do the skipped steps" : "Start now"),
        h("button", { class: "btn" + (all ? " primary" : ""), type: "button", onclick: () => _go("today") }, "Back to Today"), all ? h("button", { class: "btn", type: "button", onclick: () => talkNada() }, icon("mic"), "Talk with Nada") : "")))); },
  bar() { const x = DAILY[this.i], st = this.st, ok = !!st.tried[x.k], last = DAILY.every((y, j) => j === this.i || st.done[y.k] || st.skip[y.k]);
    return this.barEl = h("div", { class: "dbar" }, h("span", { style: { minWidth: 0 } }, h("span", { class: "small muted", style: { display: "block" } }, `Step ${this.i + 1} of ${DAILY.length}`), h("b", null, x.t)),
      h("button", { class: "btn sm" + (ok ? " primary" : ""), type: "button", onclick: () => this.finish() }, ok ? (last ? "Finish" : "Next step") : "Skip this step", icon("arrow"))); },
};
{ const c = Composer; Composer = function (opt) { const done = opt.onDone; return c(Object.assign({}, opt, { onDone(...a) { Daily.tried(); return done?.apply(this, a); } })); }; }
document.addEventListener("click", e => { const b = Daily.on && DAILY[Daily.i].k === "review" && e.target.closest?.(".review-card button"); if (b && !/^(Listen|Play)/.test(b.getAttribute("aria-label") || "")) Daily.tried(); }, true);
/* while the practice is on, every activity shows the step bar, and leaving an activity goes to the next step */
const _go = go;
/* the end of an activity: back to the page where he opened it */
function leave() { return Daily.on && current === "session" ? Daily.finish() : _go(lastPage && lastPage !== "session" ? lastPage : "today"); }
go = function (id) { if (Daily.on && current === "session" && /^(today|practice|school|reviewhub|words|notebook|study|visual|talk$)/.test(id)) return Daily.finish(); return _go(id); };
{ const lf = launchFocus; launchFocus = function (title, sub, build) { lf(title, sub, (view, ui) => { if (Daily.on) view.append(Daily.bar()); build(view, ui); }); }; }

/* ---------- drawing a page: heading, back link, title, focus ---------- */
let lastPage = null;
function dressPage(id) {
  const view = $("#main .view"); if (!view) return; const P = pageOf(id);
  let h1 = view.querySelector("h1"); if (!h1) view.prepend(h1 = h("h1"));
  for (const e of view.querySelectorAll(".eyebrow")) { if (e.parentNode.contains(h1) && (e.compareDocumentPosition(h1) & 4)) e.remove(); else break; } /* the back link and the heading already say where he is */
  if (P.t) { const old = h1.textContent; h1.textContent = P.t; if (P.lead && old && old !== P.t) h1.after(h("p", { class: "lead" }, old)); }
  const t = h1.textContent; h1.tabIndex = -1;
  document.title = (id === "today" ? "Today" : t) + " · FluentMind";
  const bar = $(".topbar"); bar.querySelector(".back")?.remove(); bar.querySelector(".ptitle")?.remove();
  const deep = !ROOTS.includes(id); bar.classList.toggle("deep", deep);
  if (deep) { const up = P.up || "today", name = id === "search" && lastPage && lastPage !== "search" ? null : PAGES[up]?.t || "Back";
    bar.prepend(h("a", { class: "back", href: "#" + up, "aria-label": "Back to " + (PAGES[up]?.t || "the previous page") }, icon("arrow"), h("span", null, PAGES[up]?.t || name))); }
  const pt = h("span", { class: "ptitle", "aria-hidden": "true" }, id === "today" ? "" : t); bar.querySelector(".spacer").after(pt);
  dressPage.io?.disconnect(); dressPage.io = new IntersectionObserver(([e]) => { pt.classList.toggle("on", !e.isIntersecting); bar.classList.toggle("scrolled", !e.isIntersecting); }, { rootMargin: "-56px 0px 0px 0px" }); dressPage.io.observe(h1);
  if (lastPage && lastPage !== id && !view.contains(document.activeElement)) h1.focus({ preventScroll: true });
  lastPage = id;
}
{ const rt = route; route = function () { if (location.hash !== "#session") Daily.on = false; loadDaily(); const r = rt(); if (current && current !== "session") try { dressPage(current); } catch (e) { errlog("page heading: " + e.message); } return r; };
  window.addEventListener("hashchange", () => { if (location.hash !== "#session") Daily.on = false; });
  window.removeEventListener("hashchange", rt); window.addEventListener("hashchange", () => route()); }

/* ---------- menu: the same four places on the phone and the laptop ---------- */
refreshChrome = function () {
  const id = current === "session" ? null : current, root = id ? rootOf(id) : null, due = dueErrors().length + dueWords().length;
  const tab = $("#tabbar"); tab.replaceChildren(...ROOTS.map(k => h("a", { class: "tab", href: "#" + k, "aria-current": root === k && id !== "search" ? "page" : null }, icon(PAGES[k].ic), PAGES[k].t)));
  const link = (k, sub) => h("a", { class: "navlink" + (sub ? " sub" : ""), href: "#" + k, "aria-current": id === k || (!sub && k !== root ? false : sub && inside(id, k)) ? "page" : null }, sub ? "" : icon(PAGES[k].ic), PAGES[k].t, k === "reviewhub" && due ? h("span", { class: "count", "aria-label": due + " due" }, due) : "");
  const inside = (x, k) => { let n = 0; while (x && n++ < 9) { if (x === k) return true; x = ROOTS.includes(x) ? null : pageOf(x).up; } return false; };
  $("#railnav").replaceChildren(...ROOTS.flatMap(k => { const ks = root === k ? kidsOf(k) : []; return [link(k), ks.length ? h("div", { class: "subnav" }, ks.map(x => link(x, true))) : null]; }).filter(Boolean), link("search"));
  $("#prefbtn").replaceChildren(icon("gear")); $("#prefbtn").setAttribute("aria-label", "Settings"); $("#prefbtn").href = "#prefs";
  const sb = $("#nbbtn"); sb.replaceChildren(icon("search")); sb.href = "#search"; sb.setAttribute("aria-label", "Search");
  $("#railweek").replaceChildren(h("b", { class: "small" }, "This week"), weekDots(), h("span", { class: "small muted" }, streakText()));
};

/* ---------- Today ---------- */
/* what he started and did not finish: his open conversation, then the last activity */
function unfinished() {
  const out = [], c = S.recent.convo, n = openTurns();
  if (n) { const sc = c.custom || SCENARIOS.find(x => x.id === c.scenario) || SCENARIOS[0]; out.push({ ic: "chat", t: sc.name, d: `Unfinished conversation · ${n} answer${n === 1 ? "" : "s"} so far`, onclick: () => startConvo({ scenario: c.scenario }) }); }
  const a = S.profile.lastActivity; if (a && a.label && a.kind !== "convo" && !S.sessions.items.some(s => s.at >= a.at) && Date.now() - a.at < 14 * 864e5) out.push({ ic: "play", t: a.label, d: "You opened this and did not finish it", onclick: resumeLast });
  return out;
}
/* the setup he still has to do: goal and level */
function setupLeft() {
  const pl = Level.st.placement || {}, n = PLACEMENT.filter(s => pl.sections?.[s.id]).length, goal = !!PathP.st.goalSet || Level.known();
  if (pl.done) return null;
  return { n, goal, guess: Level.known() ? lvLabel(Level.overall()) : null };
}
ROUTES.today = view => {
  const p = S.profile, hr = new Date().getHours(), name = (p.name || "").trim(), st = Daily.st, n = Daily.count(), total = DAILY.length, all = n === total, nx = Daily.next(), due = dueErrors().length + dueWords().length, doneMin = dailyMin(DAILY.filter(x => st.done[x.k]));
  p.seenVersion = APP_VERSION;
  view.classList.add("shome");
  view.append(h("div", null, h("h1", null, "Today"), h("p", { class: "muted", style: { margin: "2px 0 0" } }, `${hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening"}${name ? ", " + name : ""}. ` + new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }))));
  if (!AI.ok && AI.checked) view.append(aiMissing());
  const su = setupLeft();
  if (su) view.append(h("section", { class: "setup", "aria-label": "Set up" }, h("span", { style: { minWidth: 0 } }, h("b", null, su.n ? `Finish your level test: ${su.n} of ${PLACEMENT.length} parts done` : su.guess ? `Your level is not measured yet` : "Find your level first"),
    h("span", { class: "small muted" }, su.n ? "Continue where you stopped." : su.guess ? `You chose ${su.guess}. A 20-minute test replaces it with a real result.` : "Choose your goal and take a 20-minute test. You can stop and continue later.")),
    h("button", { class: "btn sm", type: "button", onclick: () => su.n || su.goal ? Placement() : go("start") }, su.n ? "Continue" : "Start")));
  view.append(h("section", { class: "dcard", "aria-label": "Today's practice" },
    h("div", { class: "dhead" }, h("h2", null, all ? "Today's practice is done" : "Today's practice"), h("span", null, `${n} of ${total} done · ${all ? dailyMin() + " min" : n ? `about ${dailyMin() - doneMin} min left` : `about ${dailyMin()} min`}`)),
    h("div", { class: "dprog", role: "img", "aria-label": `${n} of ${total} steps done` }, DAILY.map(x => h("i", { class: st.done[x.k] ? "ok" : "" }))),
    h("button", { class: "btn dgo", type: "button", onclick: () => Daily.start() }, icon(all ? "replay" : "play"), h("span", null, all ? "Practise again" : n || Object.keys(st.seen).length ? "Continue: " + DAILY[nx].t : "Start today's practice")),
    h("ol", { class: "dlist" }, DAILY.map((x, i) => { const ok = !!st.done[x.k]; return h("li", null, h("button", { type: "button", class: ok ? "ok" : i === nx ? "now" : "", onclick: () => Daily.open(i) }, h("span", { class: "di" }, icon(ok ? "check" : x.ic)), h("span", { class: "dt" }, h("b", null, x.t), h("span", null, x.k === "review" ? due ? `${due} item${due === 1 ? "" : "s"} due today` : "Nothing due, so a short School English check" : x.d)), h("span", { class: "dm" }, ok ? "Done" : st.skip[x.k] ? "Skipped" : x.min + " min"))); })),
    p.settings.arabic ? h("p", { lang: "ar", dir: "rtl" }, all ? "خلّصت تمرين النهارده. برافو عليك!" : "ابدأ من الزرار الأبيض، أو دوس على أي خطوة لوحدها.") : ""));
  const un = unfinished(); if (un.length) view.append(sec("Continue where you stopped"), rowList(un.map(prow)));
  const streak = Journey.streak();
  view.append(h("div", { class: "dtiles" }, h("a", { class: "dtile", href: "#journey" }, h("b", null, streak ? `${streak}-day streak` : "No streak yet"), weekDots(), h("span", { class: "small muted" }, streak ? "One rest day never breaks it" : "Practise once today to start one")),
    h("a", { class: "dtile", href: "#reviewhub" }, h("b", null, due ? `${due} to review` : "Nothing to review"), h("span", { class: "small muted" }, due ? [dueErrors().length ? dueErrors().length + " mistake" + (dueErrors().length === 1 ? "" : "s") : "", dueWords().length ? dueWords().length + " word" + (dueWords().length === 1 ? "" : "s") : ""].filter(Boolean).join(" and ") + " due today" : "Your mistakes and saved words come back here when they are due"))));
  view.append(h("button", { class: "btn dnada", type: "button", onclick: () => openTurns() ? startConvo({ scenario: S.recent.convo.scenario }) : startConvo({ scenario: "friend" }) }, icon("mic"), openTurns() ? "Continue talking" : "Talk with Nada"));
  if (isPhone() && !isStandalone() && !p.installHidden) view.append(h("div", { class: "setup" }, h("span", { class: "small", style: { minWidth: 0 } }, h("b", null, "Open FluentMind like an app. "), "In Safari, tap Share, then Add to Home Screen."), h("button", { class: "iconbtn", type: "button", "aria-label": "Hide this tip", onclick: e => { p.installHidden = true; Store.save("profile"); e.currentTarget.closest(".setup").remove(); } }, icon("x"))));
};

/* ---------- Practise: one way in to each kind of practice ---------- */
ROUTES.practice = view => {
  const due = dueErrors().length + dueWords().length;
  view.append(h("div", null, h("h1", null, "Practise"), h("p", { class: "muted" }, "Everything is open. Choose what you need today.")));
  view.append(sec("Speak"), rowList(["talk", "practice-speak", "practice-school", "reallife", "interview", "practice-math"].map(k => pageRow(k))));
  view.append(sec("Remember"), rowList(pageRow("reviewhub", due ? due + " due" : "")));
  view.append(h("div", { class: "row", style: { justifyContent: "center" } }, h("button", { class: "btn ghost", type: "button", onclick: surpriseMe }, icon("shuffle"), "Surprise me")));
};
const PMORE = {
  speak: [["clock", "Timed challenge", "From 5 seconds to 5 minutes, you choose", () => go("challenges")], ["target", "Topic talks", "Speak on a topic for 30 seconds to 5 minutes", () => TopicTalk({})], ["bolt", "Think fast", "Five quick questions, start within five seconds", () => Drill({})], ["feather", "Storytelling", "Tell a real story, then retell it better", () => Story({})], ["bulb", "Explain a word", "Five levels, pick any", () => ExplainIt({})]],
  school: [["board", "Teach a practice class", "AI students ask, misunderstand and joke", () => Classroom({})], ["users", "School scenarios", "Choose who you face: student, parent, colleague or leader", () => go("simulator")], ["trophy", "Defend a teaching decision", "Someone questions your choice. Explain it calmly", () => Defend({})], ["layers", "Teaching strategies", `${STRATEGIES.length} strategies to search, save and explain`, () => go("strategies")]],
  interview: [["search", "Question bank", "Every question, by category and interviewer", () => go("ivbank")]], math: [["calc", "Maths Academy, Grades 7–12", "Lessons, checked practice and graphs", () => go("math")]],
};
const PINTRO = { speak: "Short tasks with feedback. Choose the difficulty and the time inside each one.", school: "One place for every school conversation. The eight-stage School English course teaches the same language step by step.", interview: "Choose who interviews you. The interviewer asks follow-up questions.", math: "Say maths clearly in class. For the maths itself, open the Maths Academy." };
function practicePage(view, cat) {
  view.append(h("div", null, h("h1", null, PAGES["practice-" + cat].t), h("p", { class: "muted" }, PINTRO[cat])));
  const act = PALL.filter(x => x.cat === cat).map(x => pRow(x)), more = PMORE[cat].map(([ic, t, d, onclick]) => prow({ ic, t, d, onclick }));
  if (cat === "school") view.append(sec("Practise with the AI"), rowList(more), sec("Practise one conversation at a time"), rowList(act), sec("Learn it step by step"), rowList(pageRow("school")));
  else view.append(rowList(act), sec("More"), rowList(more));
}
PCATS.forEach(c => { ROUTES["practice-" + c.id] = view => practicePage(view, c.id); });
PALL.forEach(x => { ROUTES["p-" + x.id] = view => { const k = "practice-" + x.cat; history.replaceState(null, "", "#" + k); current = k; practicePage(view, x.cat); PracticeTask(x.id); }; });
/* old addresses keep working */
ROUTES.toolkit = () => { history.replaceState(null, "", "#practice-school"); route(); };
ROUTES.more = () => { history.replaceState(null, "", "#practice"); route(); };

/* ---------- Courses ---------- */
ROUTES.map = view => {
  const pr = PathP.ready(), plan = PathP.plan(), pi = pr ? PathP.current() : -1, done = SCHOOL_STAGES.filter(s => School.passed(s.id)).length, cur = School.current();
  view.append(h("div", null, h("h1", null, "Courses"), h("p", { class: "muted" }, "Learn step by step. Every stage, part and lesson is open; the order is only a suggestion.")));
  view.append(sec("Your English"), rowList(pageRow("study"),
    prow({ href: pr ? "#path" : "#start", ic: "path", t: "My path", d: !pr ? "Find your level first, then get a path to " + (Level.st.target || "C1") : pi < 0 ? "Every part is done" : `Part ${pi + 1} of ${plan.length}: ${plan[pi].focus}` }),
    prow({ href: "#school", ic: "board", t: "School English", d: `8 stages, all open · ${done} mastered · ${Object.keys(School.stage(cur.id).sits || {}).length || done ? "you are at" : "start with"} stage ${cur.id}` }), pageRow("visual")));
  view.append(sec("Your subject, in English"), rowList(pageRow("maths"), pageRow("academies")));
};
ROUTES.maths = view => {
  const tot = MATH_TOPICS.length, sq = MATH_TOPICS.filter(t => ["secure", "mastered"].includes(mStatus(t.id))).length, a = ACAD.math, p = academyProgress(a);
  view.append(h("div", null, h("h1", null, "Maths"), h("p", { class: "muted" }, "Two courses that work together. Choose by what you need now.")));
  const card = (href, ic, t, d, pts, st) => h("a", { class: "panel stack mcard", href }, h("div", { class: "row", style: { flexWrap: "nowrap" } }, pIcon(ic), h("span", null, h("h2", null, t), h("span", { class: "small muted" }, st))), h("p", null, d), h("ul", null, pts.map(x => h("li", null, x))));
  view.append(card("#math", "calc", "Maths Academy, Grades 7–12", "For the maths itself: refresh a topic before you teach it.", [`${tot} topics in ${MATH_BRANCHES.length} branches, by grade`, "Worked examples, graphs and practice the app checks", "A diagnostic for each branch"], `${sq} of ${tot} topics secure`),
    card("#a-math", "board", "Maths Teacher Academy", "For your English: explain, question and run the lesson in English.", ["Lessons you explain out loud", "Classroom conversations and applied challenges", "Maths teaching vocabulary"], `${p.done} of ${p.total} topics practised`));
  view.append(sec("Short speaking practice"), rowList(pageRow("practice-math")));
};

/* ---------- You ---------- */
ROUTES.you = view => {
  const t = Journey.totals(), sk = Journey.streak(), lv = Level.overall(), m = Level.assessed();
  view.append(h("div", null, h("h1", null, "You"), h("p", { class: "muted" }, (S.profile.name || "").trim())));
  view.append(h("div", { class: "ystats" }, [[sk || 0, sk === 1 ? "day streak" : "days streak"], [t.sessions, t.sessions === 1 ? "session" : "sessions"], [Math.round(t.sec / 60), "minutes spoken"], [lv == null ? "–" : lvLabel(lv), lv == null ? "level not measured" : m ? "measured level" : "level you chose"]].map(([v, l]) => h("div", null, h("b", null, v), h("span", null, l)))));
  view.append(rowList(pageRow("journey"), pageRow("level"), pageRow("prefs")), sec("Help"), rowList(pageRow("report"), pageRow("whatsnew"), pageRow("allfeatures")));
};

/* ---------- Words and review ---------- */
ROUTES.reviewhub = view => {
  const de = dueErrors().length, dw = dueWords().length, dv = visualDue().length, nErr = S.errors.items.filter(e => (e.box || 0) < 5).length, nW = Object.keys(S.words).length;
  view.append(h("div", null, h("h1", null, "Words and review"), h("p", { class: "muted" }, "Your mistakes and saved words come back at the right time, so they stay with you.")));
  const due = [de && prow({ ic: "notebook", t: `Review ${Math.min(de, 5)} of your mistakes`, d: "Say each one correctly", m: de + " due", onclick: () => launch("review") }), dw && prow({ ic: "word", t: `Review ${dw} word${dw === 1 ? "" : "s"}`, d: "Meaning, use and a sentence of your own", m: dw + " due", onclick: () => launch("wordreview") }), dv && prow({ ic: "eye", t: `Review ${dv} picture word${dv === 1 ? "" : "s"}`, d: "Look, listen and say it", m: dv + " due", onclick: () => VReview() })].filter(Boolean);
  view.append(sec("Due today"), due.length ? rowList(due) : h("div", { class: "empty" }, h("b", null, "Nothing is due today"), h("span", null, nErr + nW ? "Your saved items come back on their own day." : "Practise once, and your mistakes and words will appear here.")));
  view.append(sec("Your collections"), rowList(prow({ href: "#words", ic: "word", t: "Vocabulary bank", d: nW ? `${nW} saved` : "No saved words yet" }), prow({ href: "#notebook", ic: "notebook", t: "Mistake notebook", d: nErr ? `${nErr} to master` : "No mistakes saved yet" }), pageRow("visual")));
};

/* ---------- Search: everything in one box ---------- */
let searchIndex = null;
function buildSearch() {
  const out = [], add = (g, ic, t, d, go2, k) => out.push({ g, ic, t, d, go: go2, s: norm(t + " " + (d || "") + " " + (k || "")) });
  const page = { interview: "job hiring hr", prefs: "theme dark mode voice name grades", "prefs-voice": "microphone mic sound speaker speed accent", "prefs-data": "password email account reset progress sync backup", level: "placement test cefr b1 b2 c1", journey: "badges streak history results", words: "vocabulary", notebook: "mistakes errors", visual: "photos actions objects", path: "plan", study: "daily lesson", start: "placement goal", "practice-school": "toolkit parents hod classroom", maths: "math academy", math: "math algebra geometry", reallife: "uae emirates id landlord bank doctor", report: "bug help", ivsources: "khda spea licence" };
  Object.entries(PAGES).forEach(([id, p]) => { if (id !== "search" && id !== "prefs-diag" && id !== "checklist") add("Pages", p.ic || "arrow", p.t, p.up && PAGES[p.up] ? "In " + PAGES[p.up].t : "", () => go(id), (p.d || "") + " " + (page[id] || "")); });
  PALL.forEach(x => add("Practice", x.ic, x.t, x.d, () => PracticeTask(x.id)));
  Object.values(PMORE).flat().forEach(([ic, t, d, f]) => { if (!/^(Maths Academy|Question bank|School scenarios|Timed|Teaching strat)/.test(t)) add("Practice", ic, t, d, f); });
  SCENARIOS.forEach(x => add("Conversations", "chat", x.name, x.d, () => startConvo({ scenario: x.id })));
  RL_SITS.forEach(s => add("Situations", "compass", s.t, "With " + s.who + " · " + RLC[s.c].name, () => openSituation(s.id)));
  SCHOOL_STAGES.forEach(st => { add("School English", "board", st.name, "Stage " + st.id, () => go("school-" + st.id), st.d); st.sits.forEach(s => add("School English", "users", s.t, "Stage " + st.id + " · with " + s.who, () => ThinkSpeak(s.id))); st.vocab.forEach(([w, m]) => add("Words", "word", w, m, () => openWord(w, {}))); });
  MATH_TOPICS.forEach(t => add("Maths", "calc", t.t, MBR[t.b].name, () => openMath(t.id)));
  ACADEMIES.forEach(a => academyTopics(a).forEach(t => add("Lessons", a.icon, t.topic, a.name, () => openLesson(a.id, t.topic))));
  allStrategies().forEach(s => add("Teaching strategies", "layers", s.name, s.def, () => openStrategy(s.id)));
  IVbank().forEach(x => add("Interview questions", "target", x.q, IV_CATS[x.cat]?.n || "", () => IVQuestion(x.id, "search"), x.comp));
  V_ITEMS().forEach(x => add("Words", "eye", x.w, "Picture word", () => openItem(x.id), (x.ar || "") + " " + (x.ex || "")));
  Object.values(S.words).forEach(w => add("Words", "word", w.word, w.simple || "In your vocabulary bank", () => openWord(w.word), w.arabic || ""));
  return out;
}
ROUTES.search = view => {
  searchIndex = null; let t = 0; const all = {};
  const q = h("input", { class: "field", type: "search", id: "q", placeholder: "Try: parent, percentages, landlord, KHDA", "aria-label": "Search everything in FluentMind", autocomplete: "off", enterkeyhint: "search", value: S.searchText || "" });
  const count = h("p", { class: "small muted", role: "status" }), host = h("div", { class: "stack", style: { gap: "18px" } });
  view.append(h("h1", null, "Search"), h("div", { class: "search" }, q), count, host);
  const draw = () => {
    S.searchText = q.value; const ws = norm(q.value).split(" ").filter(Boolean);
    if (!ws.length) { count.textContent = ""; host.replaceChildren(h("div", { class: "stack" }, sec("People often look for"), h("div", { class: "row" }, ["parents", "salary", "percentages", "Emirates ID", "apologise", "safeguarding", "story"].map(x => h("button", { class: "chip", type: "button", onclick: () => { q.value = x; draw(); } }, x))))); return; }
    searchIndex = searchIndex || buildSearch();
    const alt = w => w.replace(/^math$/, "maths").replace(/^apologize$/, "apologise").replace(/behavior/, "behaviour");
    const hit = searchIndex.map(x => { if (!ws.every(w => x.s.includes(w) || x.s.includes(alt(w)))) return null; const n = norm(x.t), w = alt(ws.join(" ")); return [x, n === w ? 0 : n.startsWith(w) ? 1 : n.includes(w) ? 2 : 3]; }).filter(Boolean).sort((a, b) => a[1] - b[1]);
    const gs = new Map(); hit.forEach(([x, r]) => { if (!gs.has(x.g)) gs.set(x.g, { r, xs: [] }); gs.get(x.g).xs.push(x); });
    count.textContent = hit.length ? `${hit.length} result${hit.length === 1 ? "" : "s"}` : "";
    host.replaceChildren(...(hit.length ? [...gs].sort((a, b) => (a[0] === "Pages" ? -1 : a[1].r) - (b[0] === "Pages" ? -1 : b[1].r)).map(([g, { xs }]) => { const n = all[g] || 4; return h("section", { class: "stack", style: { gap: "8px" } }, h("h2", { class: "sg" }, g), rowList(xs.slice(0, n).map(x => prow({ ic: x.ic, t: x.t, d: x.d, onclick: x.go }))), xs.length > n ? h("button", { class: "btn sm", type: "button", style: { justifySelf: "start", alignSelf: "flex-start" }, onclick: () => { all[g] = n + 20; draw(); } }, `Show ${Math.min(20, xs.length - n)} more of ${xs.length - n}`) : ""); })
      : [h("div", { class: "empty" }, h("b", null, "Nothing found for “" + q.value.trim() + "”"), h("span", null, "Try one simpler word, or open the word in the vocabulary bank."), h("button", { class: "btn sm", type: "button", onclick: () => openWord(q.value.trim().slice(0, 40), {}) }, "Look it up as a word"))]));
  };
  q.addEventListener("input", () => { clearTimeout(t); t = setTimeout(draw, 120); }); draw();
  if (!isTouchDevice()) setTimeout(() => q.focus(), 0);
};
document.addEventListener("keydown", e => { if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && current !== "session") { e.preventDefault(); go("search"); } });

/* ---------- Settings: three pages for everyday use, and Diagnostics apart ---------- */
const setRow = (b, s, ctl) => h("div", { class: "set-row" }, h("div", { class: "l" }, h("b", null, b), s ? h("span", null, s) : ""), ctl);
const setSwitch = (key, label) => h("button", { class: "switch", type: "button", role: "switch", "aria-label": label, "aria-checked": String(!!S.profile.settings[key]), onclick: e => { const st = S.profile.settings; st[key] = !st[key]; e.currentTarget.setAttribute("aria-checked", String(st[key])); Store.save("profile"); } });
const setSeg = (opts, val, on, label) => { const s = h("div", { class: "seg", role: "group", "aria-label": label }, opts.map(([v, l]) => h("button", { type: "button", "aria-pressed": String(v === val), onclick: e => { $$("button", s).forEach(b => b.setAttribute("aria-pressed", "false")); e.currentTarget.setAttribute("aria-pressed", "true"); on(v); } }, l))); return s; };
const setTabs = id => h("nav", { class: "settabs", "aria-label": "Settings pages" }, [["prefs", "Preferences"], ["prefs-voice", "Voice and mic"], ["prefs-data", "Data and sign-in"]].map(([k, l]) => h("a", { href: "#" + k, "aria-current": k === id ? "page" : null }, l)));
ROUTES.prefs = view => {
  const st = S.profile.settings, save = () => Store.save("profile");
  const nameIn = h("input", { class: "field", id: "pref-name", value: S.profile.name || "", "aria-label": "Your name", autocomplete: "given-name", style: { maxWidth: "240px" } });
  nameIn.addEventListener("change", () => { S.profile.name = nameIn.value.trim().slice(0, 40); save(); });
  view.append(h("h1", null, "Settings"), setTabs("prefs"));
  view.append(h("div", { class: "panel" }, setRow("Your name", "Used in greetings and by Nada.", nameIn),
    setRow("Today's practice", `${DAILY.map(x => x.t).join(", ")}. About ${dailyMin()} minutes.`, h("button", { class: "btn sm", type: "button", onclick: planEditor }, "Change steps")),
    setRow("Level and difficulty", `Target ${Level.st.target || "C1"}. ${!Level.known() ? "Your level is not measured yet." : `Practise at ${({ review: "an earlier level", current: "my level", stretch: "a stretch" })[st.practice || "current"]}.`}`, h("a", { class: "btn sm", href: "#level" }, "Change")),
    setRow("Theme", null, setSeg([["system", "Auto"], ["light", "Light"], ["dark", "Dark"]], st.theme, v => { st.theme = v; applyTheme(); save(); }, "Theme")),
    setRow("Arabic support", "Short Arabic meanings and hints when they help.", setSwitch("arabic", "Arabic support"))));
  view.append(h("div", { class: "panel" }, setRow("Grades you teach", "Lessons, classes and scenarios use these grades.", h("div", { class: "row" }, GRADES.map(g => h("button", { class: "chip", type: "button", "aria-pressed": String((st.grades || []).includes(g.n)), title: g.stage, onclick: e => { st.grades = st.grades || []; const on = st.grades.includes(g.n); st.grades = on ? st.grades.filter(x => x !== g.n) : [...st.grades, g.n].sort((a, b) => a - b); e.currentTarget.setAttribute("aria-pressed", String(!on)); save(); } }, "Grade " + g.n)))),
    setRow("Grade focus", "Use one grade for lessons and activities, or keep all.", gradePicker())));
  view.append(h("div", { class: "panel stack" }, h("h2", { class: "sg" }, "Topics you enjoy"), h("p", { class: "small muted" }, "Nada's questions lean towards these."), h("div", { class: "row" }, Object.keys(TOPICS).map(tp => h("button", { class: "chip", type: "button", "aria-pressed": String(S.profile.interests.includes(tp)), onclick: e => { const on = S.profile.interests.includes(tp); S.profile.interests = on ? S.profile.interests.filter(x => x !== tp) : [...S.profile.interests, tp]; e.currentTarget.setAttribute("aria-pressed", String(!on)); delete S.profile.missions[dayKey()]; save(); } }, tp)))));
  view.append(installPanel());
};
ROUTES["prefs-voice"] = view => {
  const st = S.profile.settings, out = h("p", { class: "small", role: "status" });
  const mic = Voice.canListen && !Voice.micDenied;
  const testMic = () => { let got = ""; out.textContent = "Say a short sentence…";
    const c = { onPartial: t => { if (t) out.textContent = "Hearing: " + got + " " + t; }, onFinal: t => { got += t; }, onState: s => { if (s === "idle") out.textContent = got.trim() ? "It works. I heard: “" + got.trim() + "”" : "No words came back. Check that the microphone is allowed for this site, then try again."; } };
    Voice.start(c).then(() => setTimeout(() => { if (Voice.consumer === c) Voice.stop(); }, 6000)).catch(() => { out.textContent = "The microphone did not start. Check that it is allowed for this site, then try again."; }); };
  view.append(h("h1", null, "Voice and mic"), setTabs("prefs-voice"));
  view.append(h("div", { class: "panel" }, setRow("Read replies aloud", "Nada speaks her replies.", setSwitch("autoSpeak", "Read replies aloud")),
    setRow("Nada's voice", voiceSummary(), h("button", { class: "btn sm", type: "button", onclick: () => VoiceChooser() }, icon("speaker"), "Change voice")),
    setRow("Speaking speed", null, setSeg([[0.8, "Slow"], [0.9, "Relaxed"], [1, "Normal"], [1.15, "Fast"]], st.rate, v => Voice.setRate(v), "Speaking speed")),
    setRow("Send when I stop talking", "In conversations, stopping the mic also sends your answer. Turn it off to check the text first.", setSwitch("autoSend", "Send when I stop talking"))));
  view.append(h("div", { class: "panel stack" }, h("h2", { class: "sg" }, "Check your device"), h("p", null, mic ? "The microphone button works on this device." : "The microphone button is not available here. Tap the answer box and use the microphone on your keyboard, or type."),
    h("div", { class: "row" }, Voice.canSpeak ? h("button", { class: "btn", type: "button", onclick: () => { out.textContent = "Playing…"; Voice.speak("Hello. If you can hear me, the sound works.").then(ok => { out.textContent = ok === false ? "No sound played. Check the volume and silent mode." : "Played. If you heard nothing, check the volume."; }).catch(() => { out.textContent = "No sound played. Tap again."; }); } }, icon("speaker"), "Test the sound") : "", mic ? h("button", { class: "btn", type: "button", onclick: testMic }, icon("mic"), "Test the microphone") : ""), out));
  view.append(diagLink());
};
const diagLink = () => h("p", { class: "small muted", style: { textAlign: "center" } }, "Still not working? ", h("a", { href: "#prefs-diag" }, "Open Diagnostics"));
ROUTES["prefs-data"] = view => {
  const synced = Store.status === "synced", box = h("div", { class: "row" });
  const ask = () => { box.replaceChildren(h("p", { class: "small", style: { flexBasis: "100%", margin: 0 } }, "This deletes all your sessions, words, mistakes and levels on every device. It can't be undone."), h("button", { class: "btn sm primary", type: "button", onclick: () => { box.replaceChildren(btn); btn.focus(); } }, "Keep my progress"), h("button", { class: "btn sm", style: { borderColor: "var(--bad)", color: "var(--bad)" }, type: "button", onclick: async () => { await Store.resetAll(); toast("Everything was deleted", "trash"); go("today"); } }, "Delete everything")); };
  const btn = h("button", { class: "btn ghost sm", type: "button", onclick: ask }, icon("trash"), "Delete all progress"); box.append(btn);
  view.append(h("h1", null, "Data and sign-in"), setTabs("prefs-data"));
  view.append(authPanel());
  view.append(h("div", { class: "panel stack" }, h("h2", { class: "sg" }, "Your private link"), h("p", null, "The personal link you used to open FluentMind is a key, not a normal web address. Anyone who has it can read, change or delete your progress."), h("ul", { class: "small", style: { margin: 0, paddingLeft: "20px" } }, ["Use it only to set up your own phone or laptop.", "Don't post it, forward it or show it on a shared screen.", "After the first time, open FluentMind from your home screen or its normal address."].map(x => h("li", null, x)))));
  view.append(h("div", { class: "panel stack" }, h("h2", { class: "sg" }, "Your progress"), h("p", null, synced ? "Saved online and shared between your phone and laptop." : "Saved on this device only for now. It will sync when the connection is back."), h("p", { class: "small muted" }, `${S.sessions.items.length} sessions, ${Object.keys(S.words).length} words and ${S.errors.items.length} notebook entries.`), box));
  view.append(lazyDetails("Bring progress from the old version", () => movePanel()));
};
ROUTES["prefs-diag"] = view => {
  view.append(h("div", null, h("h1", null, "Diagnostics"), h("p", { class: "muted" }, "Only for finding a fault. You don't need this page for daily practice.")));
  view.append(h("div", { class: "panel stack" }, h("h2", { class: "sg" }, "Status"), systemChecks(), h("p", { class: "small muted" }, "FluentMind " + APP_VERSION + " on " + browserName() + "."), h("div", { class: "row" }, h("a", { class: "btn sm", href: "#report" }, icon("help"), "Report a problem"), h("a", { class: "btn sm", href: "#checklist" }, icon("check"), "First-week checklist"))));
  view.append(lazyDetails("Voice check and voice log", voiceCheckPanel), lazyDetails("Pronunciation test and list of device voices", pronTestPanel));
};

document.head.append(h("style", null, `
#xpchip{display:none}
.lead{font-weight:600;color:var(--fg2);margin:4px 0 0}
h1[tabindex="-1"]:focus{outline:none}
.topbar.deep .brand{display:none}
.back{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px 0 4px;color:var(--chalk-text);font-weight:600;text-decoration:none;border-radius:12px;white-space:nowrap}
.back svg{width:20px;height:20px;transform:rotate(180deg)}
.ptitle{font-weight:650;font-size:.95rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:0;transition:opacity .15s}
.ptitle.on{opacity:1}@media (max-width:480px){.topbar.scrolled .back span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.topbar.scrolled .back{padding-right:10px}}
.topbar .spacer{flex:0 0 0}.topbar .ptitle{flex:1;text-align:center}
.iconbtn{min-width:44px;min-height:44px}
.view>div:first-child>h1,.view>h1{padding-top:4px}
.view>div:first-child{padding-top:0!important}
.setup{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-radius:var(--r-lg);background:var(--chalk-soft)}
.setup b,.setup span.small{display:block}.setup .btn{flex:none;background:var(--surface);border-color:var(--chalk);color:var(--chalk-text)}
.dcard{border-radius:var(--r-lg);background:#a71c30;color:#fff;padding:18px 14px 12px;display:grid;gap:14px}
.dhead{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 12px;padding:0 4px}
.dcard h2{color:#fff;font-size:1.35rem}.dhead span{font-size:.92rem;color:#ffe3e6}
.dcard p{margin:0 4px 6px;font-size:.95rem;color:#ffe3e6}
.dprog{display:flex;gap:5px;padding:0 4px}.dprog i{flex:1;height:6px;border-radius:9px;background:rgba(255,255,255,.28)}.dprog i.ok{background:#fff}
.dlist{list-style:none;margin:0;padding:0;display:grid}
.dlist button{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;min-height:56px;padding:9px 6px;border:0;border-top:1px solid rgba(255,255,255,.2);background:none;color:#fff;text-align:left;font:inherit}
.dlist li:first-child button{border-top:0}
.dlist button:hover{background:rgba(255,255,255,.08)}.dcard :focus-visible{outline-color:#fff}
.dlist .di{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;border:1.5px solid rgba(255,255,255,.5)}.dlist .di svg{width:18px;height:18px}
.dlist .now .di{border-color:#fff;background:rgba(255,255,255,.2)}.dlist .ok .di{background:#fff;color:#a71c30;border-color:#fff}
.dt b{display:block;font-weight:650;line-height:1.3}.dt span{display:block;font-size:.86rem;line-height:1.35;color:#ffe3e6}.dm{font-size:.84rem;color:#ffe3e6;white-space:nowrap}
.btn.dgo{width:100%;min-height:58px;font-size:1.1rem;font-weight:700;background:#fff;color:#a01b2d;border-color:#fff;border-radius:16px}
.btn.dnada{width:100%;min-height:58px;font-size:1.08rem;font-weight:700;border-radius:16px;border:1.5px solid var(--chalk);color:var(--chalk-text)}
.dtiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.dtile{display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:var(--r-lg);border:1px solid var(--line);background:var(--surface);color:inherit;text-decoration:none}
.dtile:hover,.mcard:hover{border-color:var(--chalk)}
.dtile .week{gap:2px}.dtile .week i{width:auto;flex:1;background:var(--bg2);font-size:.7rem}.dtile .week i.on{background:var(--chalk)}
.ystats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:var(--r-lg);overflow:hidden}
.ystats>div{background:var(--surface);padding:12px 8px;text-align:center}.ystats b{display:block;font-size:1.3rem}.ystats span{font-size:.8rem;color:var(--fg3);line-height:1.25;display:block}
.mcard{color:inherit;text-decoration:none}.mcard p,.mcard ul{margin:0}.mcard ul{padding-left:20px;color:var(--fg2)}.mcard h2{font-size:1.15rem}
.sg{font-size:1rem}
.lvnow{display:flex;align-items:center;gap:16px}.lvbig{font-size:1.9rem;color:var(--chalk-text);min-width:64px;text-align:center}.lvbig.none{color:var(--fg3)}
.lvtrack.none{background:none;border:1.5px dashed var(--line)}.lvtrack.chosen .fill{opacity:.45}
.settabs{display:flex;gap:6px;flex-wrap:wrap}
.settabs a{display:flex;align-items:center;padding:8px 13px;min-height:44px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--fg2);font-weight:600;font-size:.92rem;text-decoration:none}
.settabs a[aria-current="page"]{background:var(--chalk);border-color:var(--chalk);color:#fff}
.composer.dock .livebox.empty-live{display:none}
.review-card .btn{white-space:normal;height:auto}
@media (max-width:480px){.settabs{gap:4px}.settabs a{padding:8px 10px;font-size:.84rem;letter-spacing:-.01em}}
@media (max-width:899px){.dbar{position:sticky;top:env(safe-area-inset-top,0px);z-index:6}}
.dbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:16px;background:var(--chalk-soft)}
.dbar b{display:block}.dbar .btn{flex:none}
@media (min-width:900px){.dgo,.dnada{max-width:420px}.dlist button{padding:9px 8px}.navlink.sub{padding:7px 12px 7px 44px;font-size:.92rem}.subnav{display:flex;flex-direction:column}#prefbtn,#nbbtn{display:none}.topbar{min-height:56px}}
`));

