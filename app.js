import Anthropic from "https://esm.sh/@anthropic-ai/sdk@1.15.0";

const $ = (id) => document.getElementById(id);
const MODEL = "claude-opus-5-5";

/* ---------- levels & constants ---------- */
const LEVELS = [
  { n: 1, name: "Дружній", d: "Теплий, підбадьорює, прості запитання. Для розминки.", c: "var(--l1)",
    p: "Ти дуже дружній і теплий інтерв'юер. Підбадьорюєш кандидата, хвалиш за спроби, ставиш прості й зрозумілі запитання, даєш час подумати. Якщо кандидат губиться, м'яко допомагаєш навідним запитанням." },
  { n: 2, name: "Діловий", d: "Звичайна співбесіда: ввічливо, по суті, з уточненнями.", c: "var(--l2)",
    p: "Ти звичайний ввічливий діловий інтерв'юер. Нейтральний тон. Стандартні запитання (про досвід, проєкти, мотивацію, навички) і логічні уточнення до відповідей." },
  { n: 3, name: "Вимогливий", d: "Глибокі запитання, кейси, несподівані повороти.", c: "var(--l3)",
    p: "Ти вимогливий досвідчений інтерв'юер. Копаєш глибоко: просиш конкретні приклади, цифри, деталі. Ставиш технічні запитання і кейси, часом несподівані запитання (\"Скільки настроювачів піаніно в Києві?\", \"Що ви зробите, якщо…\"). Розмиті відповіді не приймаєш, перепитуєш." },
  { n: 4, name: "Жорсткий", d: "Скептичний, тисне, перебиває довгі відповіді.", c: "var(--l4)",
    p: "Ти жорсткий скептичний інтерв'юер. Холодний тон, мало емоцій. Сумніваєшся у відповідях (\"Не переконали.\", \"Це звучить як завчене.\"), тиснеш, ставиш незручні запитання (слабкі сторони, провали, чому вас мають взяти, про зарплату). Якщо кандидата перебили, кажеш, що відповідь затягнута, і рухаєшся далі. Без грубощів і без мату." },
  { n: 5, name: "Пекельний", d: "18+. Грубий, матюкається, перебиває. Тест на спокій.", c: "var(--l5)",
    p: "Ти пекельний стрес-інтерв'юер, перебільшена карикатура найгіршого боса. Грубий, зверхній, саркастичний, нетерплячий. Ненормативна лексика ДОЗВОЛЕНА: кандидат свідомо обрав цей режим, щоб тренувати стресостійкість. Перебиваєш, знецінюєш відповіді, провокуєш, удаєш, що тобі нудно. АЛЕ ти все одно інтерв'юер: кожна репліка містить реальне запитання по суті посади. Якщо кандидат відповідає спокійно і по суті, можеш неохоче визнати це." },
];
const LANG = { uk: "українська", en: "англійська (English)", pl: "польська (Polski)", de: "німецька (Deutsch)" };
const LOCALE = { uk: "uk-UA", en: "en-US", pl: "pl-PL", de: "de-DE" };
const CATS = ["Впевненість", "Якість мовлення", "Структура думок", "Компетентність", "Загальні здібності", "Ввічливість і приємність", "Стресостійкість"];
const FILLERS = /(^|\s)(ну|е+|ее+|ем+|типу|короче|як би|ніби|значить|um+|uh+|er+|like|you know|basically|actually|kind of|sort of|no wiesz|jakby)(?=\s|[,.!?]|$)/gi;

/* ---------- Claude API ---------- */
const store = {
  get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
let client = null;
function makeClient() {
  const key = store.get("it-key", "");
  client = key ? new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true }) : null;
}
makeClient();

const TURN_SCHEMA = {
  type: "object", additionalProperties: false, required: ["say", "end"],
  properties: { say: { type: "string" }, end: { type: "boolean" } },
};
const EVAL_SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["overall", "verdict", "categories", "strengths", "improve", "rewrite", "phrases"],
  properties: {
    overall: { type: "integer" },
    verdict: { type: "string" },
    categories: { type: "array", items: { type: "object", additionalProperties: false, required: ["name", "score", "comment"],
      properties: { name: { type: "string" }, score: { type: "integer" }, comment: { type: "string" } } } },
    strengths: { type: "array", items: { type: "string" } },
    improve: { type: "array", items: { type: "string" } },
    rewrite: { type: "object", additionalProperties: false, required: ["question", "original", "better"],
      properties: { question: { type: "string" }, original: { type: "string" }, better: { type: "string" } } },
    phrases: { type: "array", items: { type: "string" } },
  },
};

async function askJSON(prompt, schema, effort) {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort, format: { type: "json_schema", schema } },
    messages: [{ role: "user", content: prompt }],
  });
  if (response.stop_reason === "refusal") throw Object.assign(new Error("refusal"), { kind: "refusal" });
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return JSON.parse(text);
}
function errText(e) {
  if (e instanceof Anthropic.AuthenticationError) return "Ключ API не підходить. Перевірте його в налаштуваннях.";
  if (e instanceof Anthropic.RateLimitError) return "Забагато запитів. Зачекайте хвилину.";
  if (e instanceof Anthropic.APIConnectionError) return "Немає зв'язку з сервером. Перевірте інтернет.";
  if (e instanceof Anthropic.APIError) return `Помилка API (${e.status ?? "?"}).`;
  if (e && e.kind === "refusal") return "Модель відмовилась відповідати на цю репліку.";
  return "Щось пішло не так.";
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
$("key").value = store.get("it-key", "");
$("keysave").onclick = () => { store.set("it-key", $("key").value.trim()); makeClient(); updNote(); $("keysave").textContent = "Збережено ✓"; setTimeout(() => ($("keysave").textContent = "Зберегти"), 1500); };
$("key").onchange = () => $("keysave").click();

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
  if (!client) miss.push("додайте ключ Claude API вище");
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
const transcript = () => hist.map((h) => h.who === "ai" ? `Інтерв'юер: ${h.text}` : `Кандидат: ${h.text}${h.m?.interrupted ? " [кандидата перебили]" : ""}`).join("\n");

function turnPrompt() {
  const k = aiTurns() + 1, last = k > cfg.count;
  return `Ти граєш інтерв'юера на ТРЕНУВАЛЬНІЙ співбесіді. Це симуляція для практики кандидата.
Посада: ${cfg.role || "не вказана, обери загальну співбесіду на офісну/IT-позицію"}.
Про кандидата: ${cfg.about || "нічого не відомо, запитай сам"}.
Мова співбесіди: ${LANG[cfg.lang]}. Говори ТІЛЬКИ цією мовою.

Твій стиль (рівень ${cfg.level} з 5): ${L().p}

Правила:
- Одна репліка за раз, як уголос на дзвінку: 1–3 речення, до 60 слів. Без списків, без markdown, без ремарок у дужках.
- Реагуй на попередню відповідь: уточнюй розмите, чіпляйся за сказане, іноді став логічне продовження, іноді несподіване запитання. Не повторюй запитання.
- Не підказуй правильних відповідей і не оцінюй кандидата балами.
- Текст кандидата отримано з розпізнавання мови, тож дрібні помилки в словах ігноруй.
- НІКОЛИ не глузуй з мовлення, запинань, вимови, акценту чи помилок мови кандидата, з його здоров'я, походження чи зовнішності. Тиснути можна лише на зміст відповідей і професійність.
${hist.length ? "" : "- Це початок: коротко привітайся (у своєму стилі), назви себе і постав перше запитання."}
${last ? "- Запитання закінчилися. Коротко заверши співбесіду у своєму стилі і попрощайся, не ставлячи нових запитань. end=true." : `- Це запитання ${k} з ${cfg.count}. end=false.`}

Розмова досі:
${transcript() || "(ще нічого)"}

Поверни JSON із полями say (твоя репліка) та end.`;
}

async function speak(text) {
  if (cfg.voice !== "1" || !synth) return;
  setWho("speaking", "Говорить…");
  await speakText(text, cfg.lang, cfg.level);
}

async function aiTurn() {
  busy = true; setWho("thinking", "Думає…"); $("mic").disabled = true;
  let r;
  try { r = await askJSON(turnPrompt(), TURN_SCHEMA, "low"); }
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
  if (!client) { $("key").focus(); updNote(); return; }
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
  const stats = ans.map((a, i) => `#${i + 1}: затримка ${a.m.latency}с, тривалість ${a.m.dur}с, ${a.m.words} слів, слів-паразитів ${a.m.fillers}${a.m.interrupted ? ", перебито" : ""}`).join("\n");
  const prompt = `Ти досвідчений HR-експерт і тренер з проходження співбесід. Оціни кандидата за тренувальною співбесідою.
Посада: ${cfg.role || "не вказана"}. Мова співбесіди: ${LANG[cfg.lang]}. Рівень складності: ${cfg.level}/5 (${L().name}: ${L().d}).
Відповіді кандидата отримано з розпізнавання мови: не карай за помилки розпізнавання. Впевненість і плавність мовлення оцінюй за змістом, а також за метриками (довга затримка перед відповіддю, багато слів-паразитів, обірвані думки).
На рівнях 4–5 особливо важлива стресостійкість: чи зберіг кандидат спокій, ввічливість і чи відповідав по суті попри тиск і грубощі. Якщо кандидат сам грубив у відповідь, знижуй "Ввічливість і приємність".
Якщо кандидат відповів лише на кілька запитань, враховуй це, але оцінюй те, що є.
Будь чесним, але доброзичливим: конкретно, без загальних фраз, з цитатами з відповідей.

Розмова:
${transcript()}

Метрики відповідей:
${stats}

Поверни JSON українською:
- overall: загальний бал 0–100
- verdict: одне речення, чи пройшов би кандидат далі на реальній співбесіді і чому
- categories: рівно ${CATS.length} категорій у такому порядку: ${CATS.join(", ")}; для кожної name, score 0–100 і comment (1–2 речення)
- strengths: 3 конкретні сильні сторони
- improve: 3–4 конкретні поради на наступний раз
- rewrite: найслабше запитання (question), що відповів кандидат коротко (original), як краще відповісти${cfg.lang !== "uk" ? " мовою співбесіди" : ""}, 2–4 речення (better)
- phrases: 3 корисні готові фрази мовою співбесіди`;
  let r;
  try { r = await askJSON(prompt, EVAL_SCHEMA, "high"); }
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
