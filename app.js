const $ = (id) => document.getElementById(id);

/* ---------- levels & constants ---------- */
const LEVELS = [
  { n: 1, name: "Friendly", d: "Warm and encouraging. A gentle warm-up.", c: "var(--l1)", who: "Emma" },
  { n: 2, name: "Professional", d: "A standard interview with follow-ups.", c: "var(--l2)", who: "Alex" },
  { n: 3, name: "Demanding", d: "Deep questions, cases and curveballs.", c: "var(--l3)", who: "Morgan" },
  { n: 4, name: "Tough", d: "Skeptical, applies pressure, cuts you off.", c: "var(--l4)", who: "Victor" },
  { n: 5, name: "Brutal", d: "18+. Rude, swears, interrupts. Stay calm.", c: "var(--l5)", who: "Rex" },
];
const LOCALE = { en: "en-US", uk: "uk-UA", pl: "pl-PL", de: "de-DE", es: "es-ES", fr: "fr-FR" };
const FILLERS = /(^|\s)(um+|uh+|er+|erm|like|you know|basically|actually|kind of|sort of|ну|е+|ем+|типу|короче|ніби|no wiesz|jakby|ähm|halt|eh+|este|bueno|euh|genre|du coup)(?=\s|[,.!?]|$)/gi;

/* ---------- server API ---------- */
const store = {
  get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
async function api(path) {
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: { "content-type": "application/json", "x-access-code": store.get("it-code", "") },
    body: JSON.stringify({ cfg, hist }),
  });
  let data = null; try { data = await res.json(); } catch {}
  if (!res.ok) throw Object.assign(new Error("api"), { code: data?.error || "http_" + res.status });
  return data;
}
function errText(e) {
  switch (e?.code) {
    case "code_required": $("codebox").classList.remove("hidden"); return "An access code is required. Enter it on the setup page.";
    case "rate_limited": return "Too many requests right now. Wait a moment and try again.";
    case "server_key": return "The server isn't set up yet. Please contact the owner of this trainer.";
    case "refusal": return "The AI declined to answer that turn.";
    case "upstream": return "The AI is temporarily unavailable. Try again in a minute.";
  }
  return e instanceof TypeError ? "Can't reach the server. Check your connection." : "Something went wrong.";
}

/* ---------- speech (browser) ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;

const dict = SR && {
  rec: null, want: false, cb: {},
  onPartial(f) { this.cb.partial = f; }, onFinal(f) { this.cb.final = f; }, onState(f) { this.cb.state = f; },
  start(lang) {
    this.want = true;
    const r = new SR();
    r.lang = lang; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) this.cb.final?.({ text: t.trim() }); else interim += t;
      }
      this.cb.partial?.({ text: interim.trim() });
    };
    r.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { this.want = false; this.cb.state?.({ state: "idle", reason: "not_granted" }); } };
    r.onend = () => {
      if (this.want) { try { r.start(); return; } catch {} }
      this.rec = null; this._done?.(); this.cb.state?.({ state: "idle", reason: "stopped" });
    };
    this.rec = r; r.start();
  },
  stop() {
    this.want = false;
    if (!this.rec) return Promise.resolve();
    return new Promise((res) => { this._done = res; try { this.rec.stop(); } catch { res(); } setTimeout(res, 1500); });
  },
};

function pickVoice(lang) {
  const vs = synth ? synth.getVoices() : [];
  const loc = LOCALE[lang];
  return vs.find((v) => v.lang === loc && /google|natural|premium|enhanced|neural/i.test(v.name)) || vs.find((v) => v.lang === loc) || vs.find((v) => v.lang.startsWith(lang));
}
function speakText(text, lang, level) {
  if (!synth) return Promise.resolve();
  return new Promise((res) => {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LOCALE[lang]; const v = pickVoice(lang); if (v) u.voice = v;
    u.rate = level >= 4 ? 1.08 : 1; u.pitch = level >= 4 ? 0.9 : 1;
    u.onend = u.onerror = () => res();
    synth.speak(u);
  });
}
synth && synth.getVoices();

/* ---------- state ---------- */
let level = 2;
let cfg, hist = [], askedAt = 0, startAt = 0, firstAt = 0, buf = "", listening = false, busy = false, ended = false;
let itimer = null, tick = null, interrupted = false, clockT = null, callStart = 0;

/* ---------- setup ---------- */
$("code").value = store.get("it-code", "");
if (store.get("it-code", "")) $("codebox").classList.remove("hidden");
$("code").onchange = () => store.set("it-code", $("code").value.trim());

$("levels").innerHTML = LEVELS.map((l) => `<button type="button" class="lv" role="radio" data-n="${l.n}" style="--c:${l.c}" aria-checked="${l.n === level}">
  <span class="meter">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= l.n ? "on" : ""}"></i>`).join("")}</span>
  <b>${l.name}</b><span>${l.d}</span></button>`).join("");
function pickLevel(n) {
  level = n;
  document.querySelectorAll(".lv").forEach((x) => x.setAttribute("aria-checked", +x.dataset.n === n));
  $("l5warn").classList.toggle("hidden", n !== 5);
}
$("levels").onclick = (e) => { const b = e.target.closest(".lv"); if (b) pickLevel(+b.dataset.n); };
$("levels").onkeydown = (e) => {
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
  e.preventDefault(); const n = Math.min(5, Math.max(1, level + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1)));
  pickLevel(n); document.querySelector(`.lv[data-n="${n}"]`).focus();
};
try {
  const s = JSON.parse(store.get("it-cfg2", "{}"));
  if (s.role) $("role").value = s.role; if (s.about) $("about").value = s.about;
  if (s.lang) $("lang").value = s.lang; if (s.count) $("count").value = s.count; if (s.voice) $("voice").value = s.voice;
  if (s.level && s.level < 5) pickLevel(s.level);
} catch {}
if (!SR) { $("capnote").textContent = "Voice input needs Chrome or Edge. In this browser you can type your answers."; $("mic").classList.add("hidden"); }

function loadHist() { try { return JSON.parse(store.get("it-hist", "[]")); } catch { return []; } }
function drawHist() {
  const h = loadHist(); if (!h.length) return;
  $("histbox").classList.remove("hidden");
  $("hist").innerHTML = h.slice(-20).map((r) => `<i style="height:${Math.max(4, r.s)}%;--c:${LEVELS[r.l - 1].c}" title="${r.s}/100 · ${LEVELS[r.l - 1].name}"></i>`).join("");
  const best = Math.max(...h.map((r) => r.s)), last = h[h.length - 1];
  $("histtxt").textContent = `${h.length} interview${h.length > 1 ? "s" : ""} · best ${best}/100 · last ${last.s}/100 (${LEVELS[last.l - 1].name})`;
}
drawHist();

/* ---------- interview ---------- */
const L = () => LEVELS[cfg.level - 1];
const aiTurns = () => hist.filter((h) => h.who === "ai").length;
function addMsg(who, text, meta) {
  const d = document.createElement("div"); d.className = "msg " + who; d.textContent = text;
  if (meta) { const s = document.createElement("small"); s.textContent = meta; d.appendChild(s); }
  $("log").appendChild(d); $("log").scrollTop = 1e9;
}
function setStage(state, txt) { $("who").className = "stage " + (state || ""); $("st").textContent = txt || ""; }
function drawDots() {
  const k = aiTurns();
  $("qdots").innerHTML = Array.from({ length: cfg.count }, (_, i) => `<i class="${i < k - 1 ? "done" : i === k - 1 ? "now" : ""}"></i>`).join("");
  $("qn").textContent = `Question ${Math.min(Math.max(k, 1), cfg.count)} of ${cfg.count}`;
}
function showErr(msg) { $("errtxt").textContent = msg; $("err").classList.remove("hidden"); }
$("retry").onclick = () => { $("err").classList.add("hidden"); aiTurn(); };

async function aiTurn() {
  busy = true; setStage("thinking", "Thinking…"); $("mic").disabled = true; $("err").classList.add("hidden");
  let r;
  try { r = await api("turn"); }
  catch (e) { setStage("", ""); showErr(errText(e)); busy = false; $("mic").disabled = false; return; }
  const say = String(r?.say || "…");
  hist.push({ who: "ai", text: say });
  $("said").textContent = say; addMsg("ai", say); drawDots();
  if (cfg.voice === "1" && synth) { setStage("speaking", "Speaking…"); await speakText(say, cfg.lang, cfg.level); }
  busy = false; $("mic").disabled = false;
  if (r.end || aiTurns() > cfg.count) { ended = true; setStage("", "Interview finished"); setTimeout(evaluate, 900); return; }
  setStage("", "Your turn"); askedAt = Date.now();
}

function metrics(text) {
  const now = Date.now();
  return {
    latency: Math.max(0, Math.round(((firstAt || startAt || now) - askedAt) / 1000)),
    dur: startAt ? Math.round((now - startAt) / 1000) : 0,
    words: (text.match(/\S+/g) || []).length,
    fillers: (text.match(FILLERS) || []).length,
    interrupted,
  };
}
async function submit(text) {
  text = text.trim(); if (!text || busy || ended) return;
  const m = metrics(text); hist.push({ who: "me", text, m });
  addMsg("me", text, `${m.latency}s to start${m.dur ? ` · ${m.dur}s` : ""} · ${m.words} words${m.interrupted ? " · cut off" : ""}`);
  buf = ""; firstAt = 0; startAt = 0; interrupted = false; $("live").textContent = "";
  await aiTurn();
}

/* ---------- mic ---------- */
const limitSec = () => (cfg.level === 5 ? 35 : cfg.level === 4 ? 70 : 0);
function clearTimers() { clearTimeout(itimer); clearInterval(tick); $("tbar").classList.add("hidden"); }
function startMic() {
  if (!dict || busy || ended) return;
  synth && synth.cancel();
  try { dict.start(LOCALE[cfg.lang]); } catch { $("tip").textContent = "Couldn't start the microphone. Try again."; return; }
  buf = ""; startAt = Date.now(); firstAt = 0; interrupted = false; listening = true; uiMic();
  $("live").textContent = "Listening…";
  const lim = limitSec();
  if (lim) {
    $("tbar").classList.remove("hidden"); $("tfill").style.width = "0";
    tick = setInterval(() => { $("tfill").style.width = Math.min(100, (Date.now() - startAt) / lim / 10) + "%"; }, 250);
    itimer = setTimeout(() => { interrupted = true; stopMic(); }, lim * 1000);
  }
}
async function stopMic() {
  clearTimers();
  if (!listening) return; listening = false; uiMic();
  const partial = $("live").textContent === "Listening…" ? "" : $("live").textContent;
  await dict.stop();
  const t = (buf.trim() || partial).trim();
  if (!t) { $("live").textContent = "I didn't catch that. Try again."; return; }
  submit(t);
}
function uiMic() {
  $("mic").classList.toggle("on", listening);
  $("mic").setAttribute("aria-label", listening ? "Finish answer" : "Answer with your voice");
  $("tip").textContent = listening ? "Listening. Tap again when you're done." : (cfg && cfg.level >= 4 ? `You'll be cut off after ${limitSec()} seconds. Lead with the point.` : "Tap the mic, answer, then tap again. Space works too.");
}
$("mic").onclick = () => (listening ? stopMic() : startMic());
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && !$("iv").classList.contains("hidden") && !["INPUT", "TEXTAREA", "BUTTON", "SELECT"].includes(document.activeElement.tagName) && dict) { e.preventDefault(); $("mic").click(); }
});
if (dict) {
  dict.onPartial(({ text }) => { if (!firstAt && text) firstAt = Date.now(); if (text || buf) $("live").textContent = (buf + " " + text).trim(); });
  dict.onFinal(({ text }) => { if (!firstAt && text) firstAt = Date.now(); buf = (buf + " " + text).trim(); $("live").textContent = buf; });
  dict.onState(({ reason }) => {
    if (reason === "not_granted") { listening = false; uiMic(); clearTimers(); $("live").textContent = ""; $("tip").textContent = "Microphone access is blocked. You can type your answers instead."; }
  });
}
$("tf").onsubmit = (e) => {
  e.preventDefault(); const v = $("ti").value; if (!v.trim()) return;
  if (!askedAt) askedAt = Date.now(); startAt = startAt || Date.now(); $("ti").value = ""; submit(v);
};

/* ---------- views ---------- */
function show(id) {
  ["home", "iv", "res"].forEach((x) => $(x).classList.toggle("hidden", x !== id));
  scrollTo(0, 0);
  if (id !== "iv") clearInterval(clockT);
}
function startClock() {
  callStart = Date.now(); clearInterval(clockT);
  const f = () => { const s = Math.floor((Date.now() - callStart) / 1000); $("clock").textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  f(); clockT = setInterval(f, 1000);
}
function start() {
  if (level === 5 && !$("l5ok").checked) { $("l5warn").scrollIntoView({ block: "center", behavior: "smooth" }); $("l5ok").focus(); return; }
  cfg = { role: $("role").value.trim(), about: $("about").value.trim(), lang: $("lang").value, level, count: +$("count").value, voice: $("voice").value };
  store.set("it-cfg2", JSON.stringify(cfg));
  hist = []; ended = false; busy = false; buf = ""; askedAt = 0;
  $("log").replaceChildren(); $("said").textContent = ""; $("live").textContent = ""; $("err").classList.add("hidden");
  const l = L();
  $("iv").style.setProperty("--c", l.c); $("lvchip").textContent = `${l.name} · Level ${l.n}`;
  $("avtxt").textContent = l.who[0]; $("whoname").textContent = `${l.who} · Interviewer`;
  uiMic(); drawDots(); show("iv"); startClock(); aiTurn();
}
$("setupform").onsubmit = (e) => { e.preventDefault(); start(); };
$("stop").onclick = () => {
  if (listening) { clearTimers(); listening = false; uiMic(); dict.stop(); }
  synth && synth.cancel(); ended = true;
  if (!hist.some((h) => h.who === "me")) { show("home"); return; }
  evaluate();
};

/* ---------- evaluation ---------- */
async function evaluate() {
  show("res");
  $("resload").classList.remove("hidden"); $("restop").classList.add("hidden"); $("resbody").classList.add("hidden");
  $("resload").innerHTML = '<span class="spin"></span>Reviewing your interview…';
  let r;
  try { r = await api("evaluate"); }
  catch (e) {
    $("resload").textContent = errText(e) + " ";
    const b = document.createElement("button"); b.className = "btn btn-sky btn-sm"; b.textContent = "Try again"; b.onclick = evaluate; $("resload").appendChild(b);
    return;
  }
  renderRes(r, hist.filter((h) => h.who === "me").length);
}
const col = (s) => (s >= 80 ? "var(--l1)" : s >= 65 ? "var(--l2)" : s >= 50 ? "var(--l3)" : s >= 35 ? "var(--l4)" : "var(--l5)");
const clamp = (v) => Math.max(0, Math.min(100, Math.round(+v || 0)));
function el(tag, txt, cls) { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; }
function countUp(node, to) {
  const t0 = performance.now(), dur = 1100;
  const f = (t) => { const p = Math.min(1, (t - t0) / dur); node.textContent = Math.round(to * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function renderRes(r, n) {
  const s = clamp(r.overall);
  $("resload").classList.add("hidden"); $("restop").classList.remove("hidden"); $("resbody").classList.remove("hidden");
  $("restop").style.setProperty("--sc", col(s));
  $("ringval").style.strokeDashoffset = 326.7;
  requestAnimationFrame(() => requestAnimationFrame(() => { $("ringval").style.strokeDashoffset = 326.7 * (1 - s / 100); }));
  countUp($("big"), s);
  $("verdict").textContent = r.verdict || "";
  $("resmeta").textContent = `${cfg.role || "General interview"} · ${L().name} · ${n} answer${n === 1 ? "" : "s"}`;

  $("cats").replaceChildren();
  const bars = [];
  (r.categories || []).forEach((c) => {
    const v = clamp(c.score);
    const d = el("div", null, "cat"), t = el("div", null, "top"); t.append(el("span", c.name), el("span", v + "/100"));
    const b = el("div", null, "bar"), i = el("i"); i.style.background = col(v); b.append(i); bars.push([i, v]);
    d.append(t, b, el("p", c.comment || "")); $("cats").append(d);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => bars.forEach(([i, v]) => (i.style.width = v + "%"))));

  $("boxes").replaceChildren();
  const card = (title, k, items) => {
    const b = el("div", null, "rc"); b.style.setProperty("--k", k);
    b.append(el("h3", title)); const u = el("ul"); (items || []).forEach((x) => u.append(el("li", x))); b.append(u); $("boxes").append(b);
  };
  card("What went well", "var(--l1)", r.strengths);
  card("What to work on", "var(--l4)", r.improve);
  if (r.rewrite) {
    const b = el("div", null, "rc"); b.style.setProperty("--k", "var(--l2)");
    b.append(el("h3", "A stronger answer"), el("p", r.rewrite.question, "q"));
    const o = el("div", null, "ans"); o.append(el("b", "You said"), el("p", r.rewrite.original || ""));
    const g = el("div", null, "ans better"); g.append(el("b", "Try instead"), el("p", r.rewrite.better || ""));
    b.append(o, g); $("boxes").append(b);
  }
  card("Phrases to keep handy", "var(--pink)", r.phrases);

  const h = loadHist(); h.push({ s, l: cfg.level, d: Date.now() }); store.set("it-hist", JSON.stringify(h.slice(-100)));
  drawHist();
  $("harder").classList.toggle("hidden", cfg.level >= 5);
}
$("again").onclick = () => { pickLevel(cfg.level); if (level === 5) $("l5ok").checked = true; start(); };
$("harder").onclick = () => {
  pickLevel(Math.min(5, cfg.level + 1));
  if (level === 5) { show("home"); $("l5warn").scrollIntoView({ block: "center" }); return; }
  start();
};
$("home-btn").onclick = () => { show("home"); $("setup").scrollIntoView(); };
$("brandhome").onclick = (e) => { e.preventDefault(); show("home"); };
