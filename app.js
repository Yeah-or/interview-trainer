const $ = (id) => document.getElementById(id);

/* ---------- levels & constants ---------- */
const LEVELS = [
  { n: 1, name: "Дружній", d: "Теплий, підбадьорює, прості запитання. Для розминки.", c: "var(--l1)" },
  { n: 2, name: "Діловий", d: "Звичайна співбесіда: ввічливо, по суті, з уточненнями.", c: "var(--l2)" },
  { n: 3, name: "Вимогливий", d: "Глибокі запитання, кейси, несподівані повороти.", c: "var(--l3)" },
  { n: 4, name: "Жорсткий", d: "Скептичний, тисне, перебиває довгі відповіді.", c: "var(--l4)" },
  { n: 5, name: "Пекельний", d: "18+. Грубий, матюкається, перебиває. Тест на спокій.", c: "var(--l5)" },
];
const LOCALE = { uk: "uk-UA", en: "en-US", pl: "pl-PL", de: "de-DE" };
const FILLERS = /(^|\s)(ну|е+|ее+|ем+|типу|короче|як би|ніби|значить|um+|uh+|er+|like|you know|basically|actually|kind of|sort of|no wiesz|jakby)(?=\s|[,.!?]|$)/gi;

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
    case "code_required": showCode(); return "Потрібен код доступу. Введіть його на головній сторінці.";
    case "rate_limited": return "Забагато запитів. Зачекайте трохи й спробуйте ще раз.";
    case "server_key": return "Сервер ще не налаштовано (немає ключа API). Напишіть власнику тренажера.";
    case "refusal": return "Модель відмовилась відповідати на цю репліку.";
    case "upstream": return "AI тимчасово недоступний. Спробуйте за хвилину.";
  }
  return e instanceof TypeError ? "Немає зв'язку з сервером. Перевірте інтернет." : "Щось пішло не так.";
}
function showCode() { $("codebox").classList.remove("hidden"); }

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
  return vs.find((v) => v.lang === loc && /google|natural|premium|enhanced/i.test(v.name)) || vs.find((v) => v.lang === loc) || vs.find((v) => v.lang.startsWith(lang));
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
let cfg, hist, askedAt = 0, startAt = 0, firstAt = 0, buf = "", listening = false, busy = false, ended = false, itimer = null, tick = null, interrupted = false;

/* ---------- setup UI ---------- */
$("code").value = store.get("it-code", "");
if (store.get("it-code", "")) showCode();
$("code").onchange = () => store.set("it-code", $("code").value.trim());

$("levels").innerHTML = LEVELS.map((l) => `<button type="button" class="lv" data-n="${l.n}" style="--c:${l.c}" aria-pressed="${l.n === level}"><i></i><b>${l.n}. ${l.name}</b><span>${l.d}</span></button>`).join("");
$("levels").onclick = (e) => {
  const b = e.target.closest(".lv"); if (!b) return;
  level = +b.dataset.n;
  document.querySelectorAll(".lv").forEach((x) => x.setAttribute("aria-pressed", x === b));
  $("l5warn").classList.toggle("hidden", level !== 5);
};
try {
  const s = JSON.parse(store.get("it-cfg", "{}"));
  if (s.role) $("role").value = s.role; if (s.about) $("about").value = s.about;
  if (s.lang) $("lang").value = s.lang; if (s.count) $("count").value = s.count; if (s.voice) $("voice").value = s.voice;
  if (s.level && s.level < 5) document.querySelector(`.lv[data-n="${s.level}"]`).click();
} catch {}

function updNote() {
  const miss = [];
  if (!SR) miss.push("мікрофон працює лише в Chrome або Edge, тут можна відповідати текстом");
  $("capnote").textContent = miss.join("; ");
  $("mic").classList.toggle("hidden", !SR);
}
updNote();

function loadHist() { try { return JSON.parse(store.get("it-hist", "[]")); } catch { return []; } }
function drawHist() {
  const h = loadHist(); if (!h.length) return;
  $("histbox").classList.remove("hidden");
  $("hist").innerHTML = h.slice(-20).map((r) => `<i style="height:${Math.max(4, r.s)}%;--c:${LEVELS[r.l - 1].c}" title="${r.s}"></i>`).join("");
  const best = Math.max(...h.map((r) => r.s)), last = h[h.length - 1];
  $("histtxt").textContent = `Співбесід пройдено: ${h.length}. Найкращий результат: ${best}/100. Останній: ${last.s}/100 (рівень ${last.l}).`;
}
drawHist();

/* ---------- interview ---------- */
const L = () => LEVELS[cfg.level - 1];
function addMsg(who, text, meta) {
  const d = document.createElement("div"); d.className = "msg " + who; d.textContent = text;
  if (meta) { const s = document.createElement("small"); s.textContent = meta; d.appendChild(s); }
  $("log").appendChild(d); $("log").scrollTop = 1e9;
}
function setWho(state, txt) { $("who").className = "who " + (state || ""); $("st").textContent = txt || ""; }
const aiTurns = () => hist.filter((h) => h.who === "ai").length;

async function speak(text) {
  if (cfg.voice !== "1" || !synth) return;
  setWho("speaking", "Говорить…");
  await speakText(text, cfg.lang, cfg.level);
}

async function aiTurn() {
  busy = true; setWho("thinking", "Думає…"); $("mic").disabled = true;
  let r;
  try { r = await api("turn"); }
  catch (e) {
    setWho("", errText(e) + " Натисніть «Повторити».");
    busy = false; $("mic").disabled = false;
    const b = document.createElement("button"); b.className = "ghost"; b.textContent = "Повторити";
    b.onclick = () => { b.remove(); aiTurn(); }; $("st").appendChild(document.createElement("br")); $("st").appendChild(b);
    return;
  }
  const say = String(r?.say || "…");
  hist.push({ who: "ai", text: say });
  $("said").textContent = say; addMsg("ai", say);
  $("qn").textContent = `Запитання ${Math.min(aiTurns(), cfg.count)} з ${cfg.count}`;
  await speak(say);
  busy = false; $("mic").disabled = false;
  if (r.end || aiTurns() > cfg.count) { ended = true; setWho("", "Співбесіду завершено"); setTimeout(evaluate, 600); return; }
  setWho("", "Ваша черга"); askedAt = Date.now();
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
  addMsg("me", text, `${m.latency}с до початку · ${m.dur ? m.dur + "с · " : ""}${m.words} слів${m.interrupted ? " · перебито" : ""}`);
  buf = ""; firstAt = 0; startAt = 0; interrupted = false; $("live").textContent = "";
  await aiTurn();
}

/* ---------- mic ---------- */
const limitSec = () => (cfg.level === 5 ? 35 : cfg.level === 4 ? 70 : 0);
function clearTimers() { clearTimeout(itimer); clearInterval(tick); $("tbar").classList.add("hidden"); }
function startMic() {
  if (!dict || busy || ended) return;
  synth && synth.cancel();
  try { dict.start(LOCALE[cfg.lang]); } catch { $("tip").textContent = "Не вдалося увімкнути мікрофон, спробуйте ще раз."; return; }
  buf = ""; startAt = Date.now(); firstAt = 0; interrupted = false; listening = true; uiMic();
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
  const partial = $("live").textContent;
  await dict.stop();
  const t = (buf.trim() ? buf : partial).trim() || partial.trim();
  if (!t) { $("live").textContent = "Нічого не почув, спробуйте ще раз."; return; }
  submit(t);
}
function uiMic() { $("mic").classList.toggle("on", listening); $("mic").textContent = listening ? "⏹ Готово" : "🎙 Відповісти голосом"; }
$("mic").onclick = () => (listening ? stopMic() : startMic());
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && !$("iv").classList.contains("hidden") && !["INPUT", "TEXTAREA", "BUTTON"].includes(document.activeElement.tagName) && dict) { e.preventDefault(); $("mic").click(); }
});
if (dict) {
  dict.onPartial(({ text }) => { if (!firstAt && text) firstAt = Date.now(); $("live").textContent = (buf + " " + text).trim(); });
  dict.onFinal(({ text }) => { if (!firstAt && text) firstAt = Date.now(); buf = (buf + " " + text).trim(); $("live").textContent = buf; });
  dict.onState(({ reason }) => {
    if (reason === "not_granted") { listening = false; uiMic(); clearTimers(); $("tip").textContent = "Мікрофон заборонено в браузері, тож відповідайте текстом."; }
  });
}
$("tf").onsubmit = (e) => {
  e.preventDefault(); const v = $("ti").value; if (!v.trim()) return;
  if (!askedAt) askedAt = Date.now(); startAt = startAt || Date.now(); $("ti").value = ""; submit(v);
};

/* ---------- start / stop ---------- */
function show(id) { ["setup", "iv", "res"].forEach((x) => $(x).classList.toggle("hidden", x !== id)); scrollTo(0, 0); }
function start() {
  if (level === 5 && !$("l5ok").checked) { $("l5ok").focus(); $("l5warn").scrollIntoView({ block: "center" }); return; }
  cfg = { role: $("role").value.trim(), about: $("about").value.trim(), lang: $("lang").value, level, count: +$("count").value, voice: $("voice").value };
  store.set("it-cfg", JSON.stringify(cfg));
  hist = []; ended = false; busy = false; buf = ""; $("log").innerHTML = ""; $("said").textContent = "";
  $("who").style.setProperty("--c", L().c); $("av").style.background = L().c; $("lvchip").style.setProperty("--c", L().c);
  $("lvchip").textContent = `Рівень ${cfg.level}: ${L().name}`; $("av").textContent = cfg.level >= 4 ? "😐" : "AI";
  $("tip").textContent = cfg.level >= 4 ? `На цьому рівні вас перебивають через ${limitSec()} секунд. Кажіть головне одразу.` : "Натисніть, говоріть, потім «Готово». Пробіл теж працює.";
  show("iv"); aiTurn();
}
$("go").onclick = start;
$("stop").onclick = () => {
  if (listening) { clearTimers(); listening = false; uiMic(); dict.stop(); }
  synth && synth.cancel(); ended = true;
  if (!hist || !hist.some((h) => h.who === "me")) { show("setup"); return; }
  evaluate();
};

/* ---------- evaluation ---------- */
async function evaluate() {
  show("res"); $("resload").classList.remove("hidden"); $("resbody").classList.add("hidden");
  $("resload").innerHTML = '<span class="spin"></span>Аналізую вашу співбесіду…';
  const ans = hist.filter((h) => h.who === "me");
  let r;
  try { r = await api("evaluate"); }
  catch (e) {
    $("resload").textContent = errText(e) + " ";
    const b = document.createElement("button"); b.className = "primary"; b.textContent = "Повторити"; b.onclick = evaluate; $("resload").appendChild(b);
    return;
  }
  renderRes(r, ans.length);
}
const col = (s) => (s >= 80 ? "var(--l1)" : s >= 65 ? "var(--l2)" : s >= 50 ? "var(--l3)" : s >= 35 ? "var(--l4)" : "var(--l5)");
const clamp = (v) => Math.max(0, Math.min(100, Math.round(+v || 0)));
function el(tag, txt, cls) { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; }
function renderRes(r, n) {
  const s = clamp(r.overall);
  $("big").style.setProperty("--sc", col(s)); $("big").replaceChildren(String(s), el("small", "/100"));
  $("verdict").textContent = r.verdict || "";
  $("resmeta").textContent = `Рівень ${cfg.level}: ${L().name} · ${n} відповідей · ${cfg.role || "загальна співбесіда"}`;
  $("cats").replaceChildren();
  (r.categories || []).forEach((c) => {
    const v = clamp(c.score);
    const d = el("div", null, "cat"), t = el("div", null, "top"); t.append(el("span", c.name), el("span", v + "/100"));
    const b = el("div", null, "bar"), i = el("i"); i.style.width = v + "%"; i.style.background = col(v); b.append(i);
    d.append(t, b, el("p", c.comment || "")); $("cats").append(d);
  });
  $("boxes").replaceChildren();
  const box = (title, items) => { const b = el("div", null, "box"); b.append(el("h3", title)); const u = el("ul"); (items || []).forEach((x) => u.append(el("li", x))); b.append(u); $("boxes").append(b); };
  box("Що вийшло добре", r.strengths); box("Що покращити", r.improve);
  if (r.rewrite) {
    const b = el("div", null, "box"); b.append(el("h3", "Як можна було відповісти краще"), el("p", r.rewrite.question, "note"));
    const o = el("p"); o.append(el("b", "Ви: "), r.rewrite.original || "");
    const g = el("p"); g.append(el("b", "Краще: "), r.rewrite.better || "");
    b.append(o, g); $("boxes").append(b);
  }
  box("Готові фрази", r.phrases);
  $("resload").classList.add("hidden"); $("resbody").classList.remove("hidden");
  const h = loadHist(); h.push({ s, l: cfg.level, d: Date.now() }); store.set("it-hist", JSON.stringify(h.slice(-100)));
  drawHist();
  $("harder").classList.toggle("hidden", cfg.level >= 5);
}
$("again").onclick = () => { level = cfg.level; if (level === 5) $("l5ok").checked = true; start(); };
$("harder").onclick = () => {
  document.querySelector(`.lv[data-n="${Math.min(5, cfg.level + 1)}"]`).click();
  if (level === 5) { show("setup"); $("l5warn").scrollIntoView({ block: "center" }); return; }
  start();
};
$("home").onclick = () => show("setup");
