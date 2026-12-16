// Interviewer voices, all free and running in the visitor's browser (no keys, no server):
//  - Ukrainian: liltts (Apache-2.0 code, MIT weights): 2 base voices made into 5 characters with pitch and
//    pace, plus 12 emotion styles driven by the mood the AI picks for each line.
//  - English and the other interview languages: Supertonic 3 (OpenRAIL-M): 10 preset voices.
//  - Fallback: the best voice built into the browser / OS.

const MOODS_TO_STYLE = { // liltts style tag and strength for each mood
  happy: ["happy", 0.8], satisfied: ["happy", 0.6], encouraging: ["happy", 0.6], excited: ["excited", 1], impressed: ["excited", 0.8],
  laughing: ["laughing", 1], curious: ["curious", 1], thinking: ["thoughtful", 0.9], skeptical: ["thoughtful", 0.7], confused: ["curious", 0.8],
  unimpressed: ["sad", 0.4], bored: ["sad", 0.6], tired: ["sad", 0.8], impatient: ["annoyed", 0.8], annoyed: ["annoyed", 1],
  angry: ["angry", 1], disgusted: ["angry", 0.8], furious: ["shouting", 0.9], rage: ["shouting", 1.2],
  sarcastic: ["sarcastic", 1], mocking: ["sarcastic", 1.1], smug: ["sarcastic", 0.8], shocked: ["surprised", 1],
};
// voice 0 = Siren (female), 1 = Boyd (male); pitch in natural-log units, about 0.058 per semitone
// a light default colour per character, used when the mood itself is neutral
const LIL_DEFAULT = { 1: ["happy", 0.6], 2: null, 3: ["curious", 0.5], 4: ["sad", 0.5], 5: ["sarcastic", 0.7] };
const LIL_CAST = {
  1: { voice: 1, pitch: 0.12, range: 1.25, speed: 1.08 },  // Sunny Sam: younger, brighter, bouncy
  2: { voice: 0, pitch: 0, range: 1, speed: 1 },            // Polite Pat
  3: { voice: 0, pitch: 0.07, range: 1.2, speed: 1.06 },    // Curious Kim: a bit higher and livelier
  4: { voice: 1, pitch: -0.12, range: 0.75, speed: 0.9 },   // Grumpy Greg: lower, flatter, slower
  5: { voice: 1, pitch: -0.05, range: 1.35, speed: 1.05 },  // Boss From Hell: big swings
};
const ST_CAST = { 1: { voice: "M2", speed: 1.12 }, 2: { voice: "F1", speed: 1.05 }, 3: { voice: "F3", speed: 1.1 }, 4: { voice: "M4", speed: 0.92 }, 5: { voice: "M5", speed: 1.08 } };
const MOOD_SPEED = { excited: 1.12, happy: 1.05, laughing: 1.06, impressed: 1.04, impatient: 1.15, annoyed: 1.08, angry: 1.08, furious: 1.14, rage: 1.18, shocked: 1.08, bored: 0.86, tired: 0.84, thinking: 0.92, smug: 0.9, sarcastic: 0.95 };
const ST_TAG = { laughing: "<laugh>", mocking: "<laugh>", smug: "<laugh>", tired: "<sigh>", bored: "<sigh>", unimpressed: "<sigh>", annoyed: "<sigh>", thinking: "<breath>", shocked: "<breath>", impatient: "<sigh>" };

// Safety net for Ukrainian: common English words the AI may leave in Latin letters, written as they are said.
const UK_SAY = { qa: "к'ю-ей", jira: "джира", python: "пайтон", javascript: "джаваскрипт", typescript: "тайпскрипт", java: "джава", react: "ріакт",
  sql: "ес-к'ю-ел", api: "ей-пі-ай", git: "гіт", github: "гітхаб", figma: "фігма", excel: "ексель", google: "гугл", linkedin: "лінкедін",
  agile: "еджайл", scrum: "скрам", kanban: "канбан", devops: "девопс", frontend: "фронтенд", backend: "бекенд", fullstack: "фулстек",
  ux: "ю-ікс", ui: "ю-ай", hr: "ейч-ар", cv: "сі-ві", it: "ай-ті", ai: "ей-ай", ml: "ем-ел", ci: "сі-ай", cd: "сі-ді", aws: "ей-дабл-ю-ес",
  docker: "докер", kubernetes: "кубернетіс", node: "ноуд", postman: "постмен", selenium: "селеніум", cypress: "сайпрес", testrail: "тестрейл",
  slack: "слек", zoom: "зум", notion: "ноушн", trello: "трелло", deadline: "дедлайн", feedback: "фідбек", startup: "стартап",
  junior: "джуніор", middle: "мідл", senior: "сеньйор", lead: "лід", manager: "менеджер", product: "продакт", project: "проджект",
  team: "тім", soft: "софт", hard: "хард", skills: "скілз", ok: "окей", okay: "окей", email: "імейл", online: "онлайн", offline: "офлайн" };
function ukSpeakable(text) {
  return text.replace(/[A-Za-z][A-Za-z+#.]*[A-Za-z+#]|[A-Za-z]/g, (w) => UK_SAY[w.toLowerCase()] ?? (/^[A-Z]{2,5}$/.test(w) ? w.split("").join("-") : w));
}

let actx = null;
function audio() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === "suspended") actx.resume();
  return actx;
}

function makeEngine(kind) {
  const e = { kind, worker: null, status: "idle", pct: 0, ready: null, listeners: new Set(), styles: [] };
  e.start = () => {
    if (e.worker) return e.ready;
    e.status = "loading";
    e.worker = kind === "lil" ? new Worker(new URL("./tts/liltts/worker.js", import.meta.url))
      : new Worker(new URL("./tts/supertonic-worker.js", import.meta.url), { type: "module" });
    e.ready = new Promise((ok) => {
      e.worker.onmessage = ({ data }) => {
        if (data.type === "stage" && data.key === "model" && data.total) { e.pct = Math.min(99, Math.round(((data.received || 0) / data.total) * 100)); e.listeners.forEach((f) => f(e.pct)); return; }
        if (data.type === "progress") { e.pct = data.pct; e.listeners.forEach((f) => f(e.pct)); return; }
        if (data.type === "ready") { e.status = "ready"; e.styles = data.styles || []; ok(true); return; }
        if (data.type === "error" && data.id === undefined) { e.status = "error"; ok(false); return; }
        job?.onMessage(e, data);
      };
      e.worker.onerror = () => { e.status = "error"; ok(false); job?.fail(); };
      e.worker.postMessage({ type: "load" });
    });
    return e.ready;
  };
  return e;
}
const engines = { lil: makeEngine("lil"), st: makeEngine("st") };
const engineFor = (lang) => (lang === "uk" ? engines.lil : engines.st);

let job = null, seq = 0;

export const neuralVoice = {
  supported: () => typeof Worker !== "undefined" && typeof WebAssembly !== "undefined" && !!(window.AudioContext || window.webkitAudioContext),
  status: (lang) => engineFor(lang).status,
  unlock() { try { audio(); } catch {} },
  preload(lang, progress) {
    const e = engineFor(lang);
    if (progress) e.listeners.add(progress);
    return e.start();
  },
  async whenReady(lang, ms) {
    const e = engineFor(lang);
    e.start();
    return Promise.race([e.ready, new Promise((r) => setTimeout(() => r(false), ms))]);
  },
  // resolves true once the line has been played, false if the neural voice could not speak it
  speak(text, level, mood, lang, onStart) {
    this.stop();
    const e = engineFor(lang);
    if (e.status !== "ready") return Promise.resolve(false);
    const id = ++seq, c = audio();
    return new Promise((resolve) => {
      let until = 0, pending = 0, received = false, started = false, finished = false;
      const srcs = [];
      const end = (ok) => { if (finished) return; finished = true; if (job?.id === id) job = null; resolve(ok); };
      const play = (pcm, sr) => {
        const buf = c.createBuffer(1, pcm.length, sr); buf.copyToChannel(pcm, 0);
        const s = c.createBufferSource(); s.buffer = buf; s.connect(c.destination);
        const at = Math.max(c.currentTime + 0.04, until); s.start(at); until = at + buf.duration + (e.kind === "st" ? 0.04 : 0.1); // small breath between sentences
        srcs.push(s); pending++;
        if (!started) { started = true; onStart?.(); }
        s.onended = () => { pending--; if (received && pending <= 0) end(true); };
      };
      job = {
        id, srcs,
        onMessage(from, d) {
          if (from !== e || d.id !== id) return;
          if (d.type === "sentence" || d.type === "chunk") play(d.audio || d.pcm, d.sampleRate || d.sr);
          else if (d.type === "done") {
            received = true;
            if (pending <= 0) end(started);
            else setTimeout(() => end(true), (until - c.currentTime) * 1000 + 1500); // audio suspended or onended lost
          }
          else if (d.type === "error" || d.type === "fail") end(started);
        },
        fail() { end(started); },
        stop() { srcs.forEach((s) => { try { s.stop(); } catch {} }); end(true); },
      };
      if (e.kind === "lil") {
        const cast = LIL_CAST[level] || LIL_CAST[2];
        const [tag, base] = MOODS_TO_STYLE[mood] || LIL_DEFAULT[level] || [null, 1];
        const strength = Math.min(1.4, base * 1.2); // a bit stronger than the recordings: livelier
        text = ukSpeakable(text);
        const style = tag ? e.styles.indexOf(tag) + 1 : 0;
        e.worker.postMessage({ type: "speak", id, text, voice: cast.voice, pitch: cast.pitch, range: cast.range,
          speed: cast.speed * (MOOD_SPEED[mood] || 1), style: Math.max(0, style), strength });
      } else {
        const cast = ST_CAST[level] || ST_CAST[2];
        e.worker.postMessage({ type: "say", id, lang, voice: cast.voice, steps: 3, speed: cast.speed * (MOOD_SPEED[mood] || 1),
          text: (ST_TAG[mood] ? ST_TAG[mood] + " " : "") + text });
      }
    });
  },
  stop() {
    engines.st.worker?.postMessage({ type: "stop" });
    job?.stop();
    job = null;
  },
};

// ---------- Free voices built into the browser / OS (no key needed) ----------
// The quality depends on the browser: Microsoft Edge ships "Online (Natural)" neural voices (incl. Ukrainian
// Polina and Ostap), macOS has downloadable "Premium/Enhanced" voices, Chrome has Google voices.
// We rank what is installed, give each character their own voice and speak sentence by sentence.
const synth = window.speechSynthesis;
const NOVELTY = /істеричн|альберт|бахх|бульбашк|вібрато|віолончел|джуніор|дзвони|зарвокс|кеті|орган|погані новини|пружина|ральф|суперзір|триноїд|фред|хороші новини|шепіт|бабуся|дідусь|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|rocko|sandy|shelley|eddy|flo\b|reed/i;
const FEMALE = /саманта|карен|мойра|тесса|леся|поліна|мілена|female|aria|jenny|michelle|ana\b|emma|ava|sonia|libby|maisie|samantha|karen|moira|tessa|victoria|allison|susan|zoe|polina|lesya|milena|serena|fiona|nicky|natasha|clara|emily|joanna|salli|kendra|kimberly|ivy|amy|olivia|hazel|zira|heera|jane|nancy|sara|elizabeth|ashley|cora|monica|amber/i;
const MALE = /даніель|ріші|остап|павло|\bmale|guy|davis|andrew|brian|christopher|eric|roger|steffan|ryan|thomas|daniel|alex\b|\btom\b|aaron|arthur|oliver|rishi|ostap|evan|nathan|gordon|\blee\b|david|mark|george|james|matthew|justin|joey|liam|william|jacob|tony|jason|ralf|pavel|dmitry/i;
const WANT = { 1: "m", 2: "f", 3: "f", 4: "m", 5: "m" };
// small, safe tweaks: big pitch shifts are what makes these voices sound robotic
const TUNE = { 1: { r: 1.06, p: 1.06 }, 2: { r: 1, p: 1 }, 3: { r: 1.04, p: 1.04 }, 4: { r: 0.9, p: 0.92 }, 5: { r: 1.05, p: 0.9 } };
const MOOD_RATE = { excited: 1.08, happy: 1.03, laughing: 1.05, impatient: 1.1, annoyed: 1.05, angry: 1.08, furious: 1.1, rage: 1.12, shocked: 1.06, bored: 0.9, tired: 0.88, thinking: 0.94, smug: 0.93, sarcastic: 0.95, unimpressed: 0.94 };
const MOOD_PITCH = { excited: 1.06, happy: 1.04, laughing: 1.05, shocked: 1.07, angry: 0.96, furious: 0.95, rage: 0.94, bored: 0.96, tired: 0.95, smug: 0.97 };

function score(v, locale) {
  const n = v.name;
  if (NOVELTY.test(n)) return -1;
  let s = 0;
  if (/natural|neural/i.test(n)) s += 100;
  else if (/premium|преміум|премиум/i.test(n)) s += 85;
  else if (/enhanced|siri|покращ|улучш/i.test(n)) s += 70;
  else if (/samantha|саманта|daniel|даніель/i.test(n)) s += 4; // the better standard Apple voices
  else if (/google/i.test(n)) s += 50;
  if (!v.localService) s += 10;
  if (v.lang.replace("_", "-") === locale) s += 8;
  if (/multilingual/i.test(n)) s -= 3;
  return s;
}
const gender = (v) => (FEMALE.test(v.name) ? "f" : MALE.test(v.name) ? "m" : "?");

function ranked(locale) {
  if (!synth) return [];
  const lang = locale.slice(0, 2);
  return synth.getVoices()
    .filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang))
    .map((v) => ({ v, s: score(v, locale) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => b.s - a.s);
}

// Cast: each level gets the best voice of the wanted gender, avoiding voices already taken when possible.
function cast(locale) {
  const list = ranked(locale);
  const taken = new Set(), out = {};
  for (const n of [2, 4, 1, 3, 5]) {
    const g = WANT[n];
    const pick = list.find((x) => gender(x.v) === g && !taken.has(x.v.name))
      || list.find((x) => gender(x.v) === g)
      || list.find((x) => !taken.has(x.v.name) && gender(x.v) === "?")
      || list[0];
    if (pick) { out[n] = pick; taken.add(pick.v.name); }
  }
  return out;
}

function sentences(text) {
  const parts = String(text).replace(/\s+/g, " ").trim().match(/[^.!?…]+[.!?…]+["'»”)]*\s*|[^.!?…]+$/g) || [text];
  const out = [];
  for (const p of parts.map((x) => x.trim()).filter(Boolean)) {
    if (out.length && out[out.length - 1].length < 14) out[out.length - 1] += " " + p; else out.push(p);
  }
  return out;
}

let bjob = 0;
export const browserVoice = {
  supported: () => !!synth,
  // 0..100: how human the best installed voice for this language is likely to sound
  quality(locale) { const b = ranked(locale)[0]; return b ? Math.min(100, b.s) : 0; },
  voiceName(locale, level) { return cast(locale)[level]?.v.name || ""; },
  speak(text, level, mood, locale, onStart) {
    if (!synth) return Promise.resolve();
    this.stop();
    const id = ++bjob, c = cast(locale)[level], t = TUNE[level] || TUNE[2];
    const rate = Math.min(1.3, t.r * (MOOD_RATE[mood] || 1)), pitch = Math.min(1.25, t.p * (MOOD_PITCH[mood] || 1));
    const parts = sentences(text);
    return new Promise((res) => {
      let left = parts.length, started = false;
      const guard = setTimeout(res, 4000 + text.length * 120); // some browsers never fire onend
      const done = () => { if (--left <= 0 || id !== bjob) { clearTimeout(guard); res(); } };
      for (const p of parts) {
        const u = new SpeechSynthesisUtterance(p);
        u.lang = locale; if (c) u.voice = c.v;
        u.rate = rate; u.pitch = pitch;
        u.onstart = () => { if (!started) { started = true; onStart?.(); } };
        u.onend = u.onerror = done;
        synth.speak(u);
      }
    });
  },
  stop() { bjob++; synth && synth.cancel(); },
};
if (synth) { synth.getVoices(); synth.addEventListener?.("voiceschanged", () => synth.getVoices()); }
