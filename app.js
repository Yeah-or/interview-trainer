import { UI } from "./i18n.js";
import { mountAvatar, avatarSVG } from "./avatars.js";
import { mountLogos } from "./logo.js";
import { neuralVoice, browserVoice } from "./voice.js";
import { camera } from "./body.js";

const $ = (id) => document.getElementById(id);

/* ---------- site language ---------- */
const store = {
  get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
let ui = UI[store.get("it-ui", "en")] ? store.get("it-ui", "en") : "en";
const t = (k) => UI[ui][k] ?? UI.en[k];

/* ---------- interviewers ---------- */
const FACES = ["🌞", "🙂", "🧐", "😤", "👹"];
const COLORS = ["var(--sun)", "var(--blue2)", "var(--lilac)", "var(--slate)", "var(--red)"];
const P = (n) => ({ n, face: FACES[n - 1], c: COLORS[n - 1], ...t("personas")[n - 1] });
const LOCALE = { en: "en-US", uk: "uk-UA", pl: "pl-PL", de: "de-DE", es: "es-ES", fr: "fr-FR" };
const FILLERS = /(^|\s)(um+|uh+|er+|erm|like|you know|basically|actually|kind of|sort of|ну|е+|ем+|типу|короче|ніби|no wiesz|jakby|ähm|halt|eh+|este|bueno|euh|genre|du coup)(?=\s|[,.!?]|$)/gi;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- server API ---------- */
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
  const m = t("err");
  if (e?.code === "code_required") $("codebox").classList.remove("hidden");
  if (m[e?.code]) return m[e.code];
  return e instanceof TypeError ? m.net : m.other;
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
        const x = e.results[i][0].transcript;
        if (e.results[i].isFinal) this.cb.final?.({ text: x.trim() }); else interim += x;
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

const speakText = (text, lang, level, mood) => browserVoice.speak(text, level, mood, LOCALE[lang] || "en-US");

/* ---------- state ---------- */
let level = 2;
let cfg, hist = [], askedAt = 0, startAt = 0, firstAt = 0, buf = "", listening = false, busy = false, ended = false;
let av = null, bossAvs = [], heroAv = null;
let itimer = null, tick = null, interrupted = false, clockT = null, callStart = 0, loadT = null, lastRes = null;

/* ---------- translation ---------- */
function applyUI() {
  document.documentElement.lang = ui;
  document.title = t("title");
  document.querySelectorAll("[data-t]").forEach((e) => (e.textContent = t(e.dataset.t)));
  document.querySelectorAll("[data-h]").forEach((e) => (e.innerHTML = t(e.dataset.h)));
  document.querySelectorAll("[data-ph]").forEach((e) => (e.placeholder = t(e.dataset.ph)));
  document.querySelectorAll("[data-p]").forEach((e) => (e.textContent = P(+e.dataset.p + 1).name));
  document.querySelectorAll(".uiswitch").forEach((b) => { b.textContent = t("switchTo"); b.setAttribute("aria-label", t("switchLabel")); });
  $("capnote").textContent = SR ? t("capnote") : t("capnote_nosr");
  drawBosses(); drawLevels(); drawHist();
  if (cfg) uiMic();
  if (lastRes && !$("res").classList.contains("hidden")) renderRes(lastRes.r, lastRes.n, true);
}
document.querySelectorAll(".uiswitch").forEach((b) => (b.onclick = () => { ui = ui === "en" ? "uk" : "en"; store.set("it-ui", ui); applyUI(); voiceNote(); }));

/* ---------- home ---------- */
var revealCheck;
function drawBosses() {
  bossAvs.forEach((x) => x.destroy());
  $("bossgrid").innerHTML = [1, 2, 3, 4, 5].map((n) => { const p = P(n); return `<button type="button" class="boss reveal" data-n="${n}" style="--c:${p.c};transition-delay:${(n - 1) * 0.06}s">
    <div class="bossav"></div><div class="bossinfo"><b>${p.name}</b><span class="vibe">${p.vibe}</span><p>${p.d}</p></div></button>`; }).join("");
  bossAvs = [...document.querySelectorAll(".bossav")].map((el, i) => mountAvatar(el, i + 1));
  document.querySelectorAll(".boss").forEach((b, i) => (b.onmouseenter = () => bossAvs[i].mood()));
  revealCheck?.();
}
$("bossgrid").onclick = (e) => { const b = e.target.closest(".boss"); if (!b) return; pickLevel(+b.dataset.n); $("setup").scrollIntoView({ behavior: reduced ? "auto" : "smooth" }); };

function drawLevels() {
  $("levels").innerHTML = [1, 2, 3, 4, 5].map((n) => { const p = P(n); return `<button type="button" class="lv" role="radio" data-n="${n}" style="--c:${p.c}" aria-checked="${n === level}">
    <span class="face" aria-hidden="true">${avatarSVG(n)}</span><b>${p.name}</b><span class="tag">${p.vibe}</span></button>`; }).join("");
}
function pickLevel(n) {
  level = n;
  document.querySelectorAll(".lv").forEach((x) => x.setAttribute("aria-checked", +x.dataset.n === n));
  $("l5warn").classList.toggle("hidden", n !== 5);
  voiceNote();
}
function voiceNote() {
  const on = $("voice").value === "1" && browserVoice.supported(), lang = $("lang").value, loc = LOCALE[lang] || "en-US", el = $("voicenote");
  $("vtry").classList.toggle("hidden", !on);
  if (!on) return el.classList.add("hidden");
  el.classList.remove("hidden");
  if (neuralVoice.supported() && neuralVoice.status(lang) !== "error") {
    const st = neuralVoice.status(lang);
    el.textContent = st === "ready" ? t("voice.neuralok") : t("voice.neural")(lang === "uk" ? 80 : 150);
    return;
  }
  const q = browserVoice.quality(loc), name = browserVoice.voiceName(loc, level);
  el.textContent = q >= 50 ? t("voice.ok")(name.replace(/^Microsoft\s+|\s*\(.*\)$|\s+Online.*$/g, "")) : t("voice.weak");
  el.classList.remove("hidden");
}
$("levels").onclick = (e) => { const b = e.target.closest(".lv"); if (b) pickLevel(+b.dataset.n); };
$("levels").onkeydown = (e) => {
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
  e.preventDefault(); const n = Math.min(5, Math.max(1, level + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1)));
  pickLevel(n); document.querySelector(`.lv[data-n="${n}"]`).focus();
};

function loadHist() { try { return JSON.parse(store.get("it-hist", "[]")); } catch { return []; } }
function drawHist() {
  const h = loadHist(); if (!h.length) return;
  $("histbox").classList.remove("hidden");
  $("hist").innerHTML = h.slice(-20).map((r) => `<i style="height:${Math.max(6, r.s)}%;--c:${COLORS[r.l - 1]}" title="${r.s}/100 · ${P(r.l).name}"></i>`).join("");
  $("histtxt").textContent = t("hist")(h.length, Math.max(...h.map((r) => r.s)), h[h.length - 1].s);
}

$("code").value = store.get("it-code", "");
if (store.get("it-code", "")) $("codebox").classList.remove("hidden");
$("code").onchange = () => store.set("it-code", $("code").value.trim());
if (!SR) $("mic").classList.add("hidden");

applyUI();
mountLogos();
/* ---------- little flourishes ---------- */
const prog = $("progress");
addEventListener("scroll", () => { const h = document.documentElement; prog.style.transform = `scaleX(${h.scrollTop / Math.max(1, h.scrollHeight - innerHeight)})`; }, { passive: true });
const hero = document.querySelector(".hero");
hero?.addEventListener("pointermove", (e) => { const r = hero.getBoundingClientRect(); hero.style.setProperty("--mx", e.clientX - r.left + "px"); hero.style.setProperty("--my", e.clientY - r.top + "px"); });
document.addEventListener("pointermove", (e) => {
  const b = e.target.closest?.(".boss"); document.querySelectorAll(".boss.tilt").forEach((x) => x !== b && (x.classList.remove("tilt"), x.style.transform = ""));
  if (!b || e.pointerType !== "mouse") return;
  const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  b.classList.add("tilt"); b.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-8px)`;
  b.style.setProperty("--gx", (x + 0.5) * 100 + "%"); b.style.setProperty("--gy", (y + 0.5) * 100 + "%");
});
const countIO = new IntersectionObserver((es) => es.forEach((en) => {
  if (!en.isIntersecting) return; countIO.unobserve(en.target);
  const el = en.target, to = +el.dataset.count, t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}), { threshold: 0.6 });
document.querySelectorAll("[data-count]").forEach((el) => countIO.observe(el));
heroAv = mountAvatar($("heroav"), 1);
let heroK = 0;
setInterval(() => {
  heroK = (heroK + 1) % 2;
  const b = $("herobub"); if (!b) return; b.dataset.t = heroK ? "cd.b3" : "cd.b1"; b.textContent = t(b.dataset.t);
  b.style.animation = "none"; void b.offsetWidth; b.style.animation = "";
  heroAv.mood(); heroAv.talk(true); setTimeout(() => heroAv.talk(false), 1800);
}, 4200);
try {
  const s = JSON.parse(store.get("it-cfg3", "{}"));
  if (s.role) $("role").value = s.role; if (s.about) $("about").value = s.about;
  if (s.lang) $("lang").value = s.lang; if (s.count) $("count").value = s.count; if (s.voice) $("voice").value = s.voice; $("cam").checked = !!s.cam && camera.supported();
  if (s.level && s.level < 5) pickLevel(s.level);
} catch {}

// scroll-in animations
// (anything above the bottom edge is revealed, so a fast scroll never skips one)
if (reduced) document.querySelectorAll(".reveal").forEach((e) => e.classList.add("in"));
else {
  let raf = 0;
  const check = (revealCheck = () => { raf = 0; document.querySelectorAll(".reveal:not(.in)").forEach((e) => { if (e.getBoundingClientRect().top < innerHeight * 0.9) e.classList.add("in"); }); });
  addEventListener("scroll", () => { raf ||= requestAnimationFrame(check); }, { passive: true });
  addEventListener("resize", check); check();
}

/* ---------- interview ---------- */
const aiTurns = () => hist.filter((h) => h.who === "ai").length;
function addMsg(who, text, meta) {
  const d = document.createElement("div"); d.className = "msg " + who; d.textContent = text;
  if (meta) { const s = document.createElement("small"); s.textContent = meta; d.appendChild(s); }
  $("log").appendChild(d); $("log").scrollTop = 1e9;
}
function setStage(state, txt) {
  $("who").className = "stage card " + (state || "");
  $("st").textContent = txt || "";
  $("typing").classList.toggle("hidden", state !== "thinking");
  if (state === "thinking") $("said").textContent = "";
}
function drawDots() {
  const k = aiTurns();
  $("qdots").innerHTML = Array.from({ length: cfg.count }, (_, i) => `<i class="${i < k - 1 ? "done" : i === k - 1 ? "now" : ""}"></i>`).join("");
  $("qn").textContent = t("qn")(Math.min(Math.max(k, 1), cfg.count), cfg.count);
}
function toast(msg) {
  const e = $("toast"); e.textContent = msg; e.classList.remove("show"); void e.offsetWidth; e.classList.add("show");
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function showErr(msg) { $("errtxt").textContent = msg; $("err").classList.remove("hidden"); }
$("retry").onclick = () => { $("err").classList.add("hidden"); aiTurn(); };

function showSaid(say) { $("said").textContent = say; $("said").classList.remove("new"); void $("said").offsetWidth; $("said").classList.add("new"); }
async function aiTurn(pre) {
  busy = true; setStage("thinking", t("thinking")); av?.think(true); $("mic").disabled = true; $("err").classList.add("hidden");
  let r;
  try { r = await (pre || api("turn")); }
  catch (e) { setStage("", ""); showErr(errText(e)); busy = false; $("mic").disabled = false; return; }
  const say = String(r?.say || "…");
  const voiceText = String(r?.spoken || "").trim() || say; // foreign words spelled out for the speech engine
  hist.push({ who: "ai", text: say });
  drawDots();
  const neural = cfg.voice === "1" && neuralVoice.supported() && neuralVoice.status(cfg.lang) !== "error";
  if (!neural) { av?.think(false); av?.mood(r.mood, false, r.act); }
  if (neural) {
    if (neuralVoice.status(cfg.lang) !== "ready") {
      setStage("speaking", t("voiceload") + "…");
      neuralVoice.preload(cfg.lang, (p) => neuralVoice.status(cfg.lang) !== "ready" && !ended && setStage("speaking", `${t("voiceload")}… ${p}%`));
    }
    const ready = await neuralVoice.whenReady(cfg.lang, 90000);
    // text, mouth and sound start together, once enough of the line is made to play it without gaps
    const go = () => { if (!ended) { setStage("speaking", t("speaking")); showSaid(say); av?.think(false); av?.talk(true); av?.mood(r.mood, false, r.act); } };
    const ok = ready && !ended && (await neuralVoice.speak(voiceText, cfg.level, r.mood, cfg.lang, go));
    if (!ok && !ended) go();
    if (!ok && synth && !ended) await speakText(voiceText, cfg.lang, cfg.level, r.mood);
    av?.talk(false);
  }
  else if (cfg.voice === "1" && synth) { setStage("speaking", t("speaking")); showSaid(say); av?.talk(true); await speakText(voiceText, cfg.lang, cfg.level, r.mood); av?.talk(false); }
  else { setStage("", ""); showSaid(say); const a0 = av; a0?.talk(true); setTimeout(() => a0?.talk(false), Math.min(6000, 600 + say.split(/\s+/).length * 230)); }
  addMsg("ai", say);
  busy = false; $("mic").disabled = false;
  if (r.end || aiTurns() > cfg.count) { ended = true; setStage("", t("finished")); setTimeout(evaluate, 1200); return; }
  setStage("", t("yourturn")); askedAt = Date.now(); camera.begin();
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
  const m = metrics(text); m.body = camera.end(); hist.push({ who: "me", text, m });
  addMsg("me", text, [t("meta_start")(m.latency), t("meta_words")(m.words), m.interrupted ? t("meta_cut") : ""].filter(Boolean).join(" · "));
  toast(m.interrupted ? t("toast_cut") : pick(t("toasts")));
  av?.react(m);
  busy = true; // the next question is already on its way while the face reacts
  const next = api("turn"); next.catch(() => {});
  await new Promise((ok) => setTimeout(ok, 1300));
  buf = ""; firstAt = 0; startAt = 0; interrupted = false; $("live").textContent = "";
  await aiTurn(next);
}

/* ---------- mic ---------- */
const limitSec = () => (cfg.level === 5 ? 35 : cfg.level === 4 ? 70 : 0);
function clearTimers() { clearTimeout(itimer); clearInterval(tick); $("tbar").classList.add("hidden"); }
function startMic() {
  neuralVoice.stop();
  if (!dict || busy || ended) return;
  browserVoice.stop();
  try { dict.start(LOCALE[cfg.lang]); } catch { $("tip").textContent = t("micfail"); return; }
  buf = ""; startAt = Date.now(); firstAt = 0; interrupted = false; listening = true; uiMic();
  $("live").textContent = t("listening");
  av?.listen(0);
  const lim = limitSec();
  if (lim) {
    $("tbar").classList.remove("hidden"); $("tfill").style.width = "0";
    tick = setInterval(() => { const f = (Date.now() - startAt) / lim / 1000; $("tfill").style.width = Math.min(100, f * 100) + "%"; av?.listen(f); }, 250);
    itimer = setTimeout(() => { interrupted = true; stopMic(); }, lim * 1000);
  }
}
async function stopMic() {
  clearTimers();
  if (!listening) return; listening = false; uiMic();
  const partial = $("live").textContent === t("listening") ? "" : $("live").textContent;
  await dict.stop();
  const x = (buf.trim() || partial).trim();
  if (!x) { av?.listen(null); $("live").textContent = t("notcaught"); return; }
  submit(x);
}
function uiMic() {
  $("mic").classList.toggle("on", listening);
  $("tip").textContent = listening ? t("tip_on") : cfg && cfg.level >= 4 ? t("tip_cut")(limitSec()) : t("tip_idle");
}
$("mic").onclick = () => (listening ? stopMic() : startMic());
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && !$("iv").classList.contains("hidden") && $("breather").classList.contains("hidden") && !["INPUT", "TEXTAREA", "BUTTON", "SELECT"].includes(document.activeElement.tagName) && dict) { e.preventDefault(); $("mic").click(); }
  if (e.key === "Escape" && !$("breather").classList.contains("hidden")) closeBreather();
});
if (dict) {
  dict.onPartial(({ text }) => { if (!firstAt && text) firstAt = Date.now(); if (text || buf) $("live").textContent = (buf + " " + text).trim(); });
  dict.onFinal(({ text }) => { if (!firstAt && text) firstAt = Date.now(); buf = (buf + " " + text).trim(); $("live").textContent = buf; });
  dict.onState(({ reason }) => {
    if (reason === "not_granted") { listening = false; uiMic(); clearTimers(); $("live").textContent = ""; $("tip").textContent = t("micblocked"); }
  });
}
$("tf").onsubmit = (e) => {
  e.preventDefault(); const v = $("ti").value; if (!v.trim()) return;
  if (!askedAt) askedAt = Date.now(); startAt = startAt || Date.now(); $("ti").value = ""; submit(v);
};

/* breathing break: pauses the answer timer */
let brT = null;
$("breathe").onclick = () => {
  $("breather").classList.remove("hidden");
  let inhale = true; $("brtxt").textContent = t("br.in");
  brT = setInterval(() => { inhale = !inhale; $("brtxt").textContent = t(inhale ? "br.in" : "br.out"); }, 4000);
  $("brclose").focus();
};
function closeBreather() { clearInterval(brT); $("breather").classList.add("hidden"); if (!listening) askedAt = Date.now(); }
$("brclose").onclick = closeBreather;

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
  if (level === 5 && !$("l5ok").checked) {
    $("l5warn").scrollIntoView({ block: "center", behavior: "smooth" });
    $("l5warn").animate([{ transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "none" }], { duration: 300, iterations: 2 });
    return;
  }
  cfg = { role: $("role").value.trim(), about: $("about").value.trim(), lang: $("lang").value, ui, level, count: +$("count").value, voice: $("voice").value, cam: $("cam").checked && camera.supported() };
  store.set("it-cfg3", JSON.stringify(cfg));
  hist = []; ended = false; busy = false; buf = ""; askedAt = 0; lastRes = null;
  $("log").replaceChildren(); $("said").textContent = ""; $("live").textContent = ""; $("err").classList.add("hidden");
  const p = P(cfg.level);
  $("iv").style.setProperty("--c", p.c); $("lvchip").textContent = `${p.face} ${p.name}`;
  av?.destroy(); av = mountAvatar($("stagebox"), cfg.level);
  $("whoname").textContent = `${p.name} · ${t("interviewer")}`;
  neuralVoice.unlock();
  $("selfname").textContent = t("conn.you"); camUI();
  uiMic(); drawDots(); show("iv"); connect();
}

/* ---------- the candidate's own camera (optional, read on the device, see body.js) ---------- */
let camBusy = false;
function camUI() {
  const on = camera.on();
  $("selftile").classList.toggle("on", on); $("selftile").classList.toggle("busy", camBusy);
  $("selftile").setAttribute("aria-pressed", on); $("selftile").setAttribute("aria-label", t(on ? "cam.off" : "cam.on")); $("selftile").title = t(on ? "cam.off" : "cam.on");
  $("selftile").classList.toggle("hidden", !camera.supported());
}
async function camOn() {
  if (camBusy || !camera.supported()) return;
  camBusy = true; camUI();
  const shown = () => { $("selftile").classList.add("on"); };
  $("selfvid").addEventListener("playing", shown, { once: true });
  try {
    await camera.start($("selfvid"), (k) => { if (!busy && !ended && askedAt) av?.notice(k); });
    if (askedAt && !busy) camera.begin();
  } catch (e) { camera.stop(); toast(t(e?.name === "NotAllowedError" ? "cam.denied" : "cam.fail")); }
  camBusy = false; camUI();
}
function camOff() { camera.stop(); camUI(); }
$("selftile").onclick = () => (camera.on() ? camOff() : camOn());
if (!camera.supported()) $("camfield").classList.add("hidden");

/* ---------- the "video call" connecting screen: the call starts once the voice is ready and the first line is in ---------- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let connecting = 0;
async function connect() {
  const id = ++connecting, p = P(cfg.level), ov = $("connect");
  $("cnface").textContent = p.face; $("cnname").textContent = t("conn.calling")(p.name);
  ov.classList.remove("hidden", "camon"); $("mic").disabled = true; $("clock").textContent = "00:00"; setStage("", "");
  const camReady = cfg.cam ? camOn() : (camOff(), null);
  const first = api("turn"); first.catch(() => {});                       // the first line is written meanwhile
  const voiceOn = cfg.voice === "1" && neuralVoice.supported() && neuralVoice.status(cfg.lang) !== "error";
  let pct = voiceOn && neuralVoice.status(cfg.lang) !== "ready" ? 0 : 100;
  const voiceReady = voiceOn ? neuralVoice.preload(cfg.lang, (x) => { pct = x; }) : Promise.resolve(true);
  // the first line is voiced in advance too, so the interviewer speaks the moment the camera "turns on"
  const voicedFirst = Promise.all([first.catch(() => null), Promise.race([voiceReady, sleep(90000)])]).then(([r, ok]) => {
    if (!r || !ok || !voiceOn || id !== connecting) return null;
    const say = String(r.say || "…");
    return Promise.race([neuralVoice.prepare(String(r.spoken || "").trim() || say, cfg.level, r.mood, cfg.lang), sleep(20000)]);
  });
  const lines = [...t("conn.lines")].sort(() => Math.random() - 0.5), own = [...t("conn.p")[cfg.level - 1]].sort(() => Math.random() - 0.5);
  const queue = [lines[0], own[0], lines[1], own[1], lines[2], own[2], lines[3], own[3], ...lines.slice(4)];
  let k = 0, done = false;
  const say = (txt) => { const l = $("cnline"); l.textContent = txt; l.classList.remove("swap"); void l.offsetWidth; l.classList.add("swap"); };
  say(queue[k++]);
  const started = Date.now();
  const rot = setInterval(() => { if (id !== connecting) return clearInterval(rot); say(k < queue.length ? queue[k++] : t("conn.wait")); }, 1700);
  const bar = setInterval(() => {
    if (id !== connecting) return clearInterval(bar);
    const timeShare = Math.min(1, (Date.now() - started) / 5000);
    const shown = done ? 100 : Math.min(97, Math.round(voiceOn && pct < 100 ? pct * 0.9 + timeShare * 7 : timeShare * 97));
    $("cnfill").style.width = shown + "%";
    $("cnsub").textContent = voiceOn ? (neuralVoice.status(cfg.lang) === "ready" ? t("conn.voiceok") : pct >= 99 ? t("conn.voicetune") : t("conn.voice")(pct)) : "";
  }, 200);
  await Promise.all([Promise.race([voiceReady, sleep(90000)]), sleep(5200), voicedFirst, Promise.race([camReady, sleep(25000)])]);
  if (id !== connecting || ended) return;
  done = true; clearInterval(rot); say(t("conn.camon")); $("cnfill").style.width = "100%";
  await sleep(900);
  if (id !== connecting || ended) return;
  clearInterval(bar);
  ov.classList.add("camon"); $("who").classList.remove("camfocus"); void $("who").offsetWidth; $("who").classList.add("camfocus");
  setTimeout(() => ov.classList.add("hidden"), 550);
  startClock(); aiTurn(first);
}
$("setupform").onsubmit = (e) => { e.preventDefault(); start(); };
$("stop").onclick = () => {
  if (listening) { clearTimers(); listening = false; uiMic(); dict.stop(); }
  browserVoice.stop(); neuralVoice.stop(); ended = true; connecting++;
  if (!hist.some((h) => h.who === "me")) { camOff(); show("home"); return; }
  evaluate();
};

/* ---------- evaluation ---------- */
async function evaluate() {
  camOff();
  av?.destroy(); av = null;
  show("res");
  $("resload").classList.remove("hidden"); $("restop").classList.add("hidden"); $("resbody").classList.add("hidden");
  $("resload").replaceChildren(el("span", "🤔", "bigemoji spinmoji"), Object.assign(el("span"), { id: "loadline" }));
  let i = 0; const lines = t("load"); $("loadline").textContent = lines[0];
  clearInterval(loadT); loadT = setInterval(() => { i = Math.min(i + 1, lines.length - 1); $("loadline").textContent = lines[i]; }, 2200);
  let r;
  try { r = await api("evaluate"); }
  catch (e) {
    clearInterval(loadT);
    $("loadline").textContent = errText(e);
    const b = el("button", t("retry"), "btn btn-primary btn-sm"); b.onclick = evaluate; $("resload").appendChild(b);
    return;
  }
  clearInterval(loadT);
  const n = hist.filter((h) => h.who === "me").length;
  lastRes = { r, n };
  renderRes(r, n);
}
const col = (s) => (s >= 80 ? "var(--l1)" : s >= 65 ? "var(--l2)" : s >= 50 ? "var(--l3)" : s >= 35 ? "var(--l4)" : "var(--l5)");
const clamp = (v) => Math.max(0, Math.min(100, Math.round(+v || 0)));
function el(tag, txt, cls) { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; }
function countUp(node, to) {
  if (reduced) { node.textContent = to; return; }
  const t0 = performance.now(), dur = 1200;
  const f = (now) => { const p = Math.min(1, (now - t0) / dur); node.textContent = Math.round(to * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function renderRes(r, n, quiet) {
  const s = clamp(r.overall);
  $("resload").classList.add("hidden"); $("restop").classList.remove("hidden"); $("resbody").classList.remove("hidden");
  $("scorebadge").style.setProperty("--sc", col(s));
  if (quiet) $("big").textContent = s; else countUp($("big"), s);
  $("restitle").textContent = t("titles").find(([min]) => s >= min)[1];
  $("verdict").textContent = r.verdict || "";
  $("resmeta").textContent = t("meta")(cfg.role, `${P(cfg.level).face} ${P(cfg.level).name}`, n);

  $("cats").replaceChildren();
  const bars = [];
  (r.categories || []).forEach((c) => {
    const v = clamp(c.score);
    const d = el("div", null, "cat"), top = el("div", null, "top"); top.append(el("span", c.name), el("span", v + "/100"));
    const b = el("div", null, "bar"), i = el("i"); i.style.background = col(v); b.append(i); bars.push([i, v]);
    d.append(top, b, el("p", c.comment || "")); $("cats").append(d);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => bars.forEach(([i, v]) => (i.style.width = v + "%"))));

  $("boxes").replaceChildren();
  const card = (title, k, items) => {
    const b = el("div", null, "rc"); b.style.setProperty("--k", k);
    b.append(el("h3", title)); const u = el("ul"); (items || []).forEach((x) => u.append(el("li", x))); b.append(u); $("boxes").append(b);
  };
  card(t("went"), "var(--mint)", r.strengths);
  card(t("work"), "var(--yellow)", r.improve);
  if (r.rewrite) {
    const b = el("div", null, "rc"); b.style.setProperty("--k", "var(--sky)");
    b.append(el("h3", t("stronger")), el("p", r.rewrite.question, "q"));
    const o = el("div", null, "ans"); o.append(el("b", t("yousaid")), el("p", r.rewrite.original || ""));
    const g = el("div", null, "ans better"); g.append(el("b", t("tryinstead")), el("p", r.rewrite.better || ""));
    b.append(o, g); $("boxes").append(b);
  }
  card(t("phrases"), "var(--grape)", r.phrases);
  const bd = hist.map((h) => h.m?.body).filter(Boolean);
  if (bd.length) {
    const avg = (k) => { const a = bd.map((x) => x[k]).filter((x) => x != null); return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null; };
    card(t("body.h"), "var(--lilac)", [[t("body.look"), avg("look")], [t("body.smile"), avg("smile")], [t("body.posture"), avg("posture")], [t("body.calm"), 100 - avg("restless")], [t("body.hands"), avg("gesture")]].filter(([, v]) => v !== null).map(([n, v]) => `${n}: ${v}%`).concat(t("body.note")));
  }
  $("harder").classList.toggle("hidden", cfg.level >= 5);
  if (quiet) return;

  const h = loadHist(); h.push({ s, l: cfg.level, d: Date.now() }); store.set("it-hist", JSON.stringify(h.slice(-100)));
  drawHist();
  setTimeout(() => confetti(s >= 70 ? 180 : s >= 45 ? 90 : 40), 500);
}

/* ---------- confetti ---------- */
function confetti(count) {
  if (reduced) return;
  const c = $("confetti"), x = c.getContext("2d");
  const W = (c.width = innerWidth), H = (c.height = innerHeight);
  const colors = ["#ff6b9d", "#ffd84d", "#6fe0b0", "#7cc8ff", "#b69cff", "#ff9a5a"];
  const ps = Array.from({ length: count }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.3, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 14 - 6,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, w: 8 + Math.random() * 8, h: 5 + Math.random() * 6, c: colors[(Math.random() * colors.length) | 0],
  }));
  const t0 = performance.now();
  const f = (now) => {
    x.clearRect(0, 0, W, H);
    ps.forEach((p) => {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore();
    });
    if (now - t0 < 4000) requestAnimationFrame(f); else x.clearRect(0, 0, W, H);
  };
  requestAnimationFrame(f);
}

$("again").onclick = () => { pickLevel(cfg.level); if (level === 5) $("l5ok").checked = true; start(); };
$("harder").onclick = () => {
  pickLevel(Math.min(5, cfg.level + 1));
  if (level === 5) { show("home"); $("l5warn").scrollIntoView({ block: "center" }); return; }
  start();
};
$("home-btn").onclick = () => { show("home"); $("setup").scrollIntoView(); };
$("brandhome").onclick = (e) => { e.preventDefault(); show("home"); };
["voice", "lang"].forEach((id) => $(id).addEventListener("change", voiceNote));
speechSynthesis?.addEventListener?.("voiceschanged", voiceNote);
$("vtry").addEventListener("click", async () => {
  const lang = $("lang").value, text = sampleFor(lang), b = $("vtry");
  neuralVoice.unlock(); neuralVoice.stop(); browserVoice.stop();
  if (neuralVoice.supported() && neuralVoice.status(lang) !== "error") {
    b.disabled = true;
    if (neuralVoice.status(lang) !== "ready") { b.textContent = t("voiceload") + "…"; neuralVoice.preload(lang, (p) => { b.textContent = `${t("voiceload")}… ${p}%`; }); }
    const ok = await neuralVoice.whenReady(lang, 120000);
    b.disabled = false; b.textContent = t("voice.try"); voiceNote();
    if (ok && (await neuralVoice.speak(text, level, "happy", lang))) return;
  }
  browserVoice.speak(text, level, "happy", LOCALE[lang] || "en-US");
});
$("setupform").addEventListener("focusin", () => { if ($("voice").value === "1" && neuralVoice.supported()) neuralVoice.preload($("lang").value, () => {}).then(voiceNote); }, { once: true });
const sampleFor = (lang) => ({ en: "Hi! Great to meet you. So, tell me a little about yourself.", uk: "Привіт! Дуже приємно познайомитись. Розкажіть, будь ласка, трохи про себе.", pl: "Cześć! Miło cię poznać. Opowiedz mi trochę o sobie.", de: "Hallo! Schön, Sie kennenzulernen. Erzählen Sie mir ein bisschen über sich.", es: "¡Hola! Encantado de conocerte. Cuéntame un poco sobre ti.", fr: "Bonjour ! Ravi de vous rencontrer. Parlez-moi un peu de vous." }[lang] || "Hi!");
voiceNote();
