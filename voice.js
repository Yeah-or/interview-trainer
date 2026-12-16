// Interviewer voices, all free and running in the visitor's browser (no keys, no server):
//  - Ukrainian: liltts (Apache-2.0 code, MIT weights): 2 base voices made into 5 characters with pitch and
//    pace, plus 12 emotion styles driven by the mood the AI picks for each line.
//  - English and the other interview languages: Supertonic 3 (OpenRAIL-M): 10 preset voices.
//  - Fallback: the best voice built into the browser / OS.

// How it was tuned: every voice, pitch and emotion was rendered offline and measured (speech recognition for
// clarity, pitch and harmonicity for tone). Three things came out of it:
//  - the male Ukrainian voice jumps up by 5 to 12 semitones on "excited", "angry" and "shouting" and stops sounding
//    like a man, so that jump is measured per style (STYLE_JUMP) and mostly taken back;
//  - playing a voice slightly slower or faster ("size") while correcting pitch and tempo changes the apparent body
//    size, which turns two base voices into five different people;
//  - "whispers" and strengths above about 1.2 lose clarity, so they are not used.

const MOODS_TO_STYLE = { // liltts style tag and strength for each mood
  happy: ["happy", 1], satisfied: ["happy", 0.7], encouraging: ["happy", 0.85], excited: ["excited", 0.9], impressed: ["surprised", 0.9],
  laughing: ["laughing", 1], curious: ["curious", 1.2], thinking: ["thoughtful", 1.1], skeptical: ["thoughtful", 0.8], confused: ["curious", 1],
  unimpressed: ["sad", 0.5], bored: ["sad", 0.8], tired: ["sad", 1], impatient: ["annoyed", 0.9], annoyed: ["annoyed", 1.1],
  angry: ["angry", 0.9], disgusted: ["annoyed", 1.2], furious: ["angry", 1.1], rage: ["shouting", 0.9],
  sarcastic: ["sarcastic", 1.2], mocking: ["sarcastic", 1.2], smug: ["sarcastic", 0.9], shocked: ["surprised", 1.15],
};
// when the mood itself is neutral, each character still has a colour of their own
const LIL_DEFAULT = { 1: ["happy", 0.8], 2: ["happy", 0.3], 3: ["curious", 0.9], 4: ["sad", 0.6], 5: ["sarcastic", 0.9] };
// measured rise of the median pitch at strength 1, natural-log units (about 0.058 per semitone): [female, male]
const STYLE_JUMP = { excited: [0.21, 0.47], angry: [0.23, 0.5], happy: [0.06, 0.2], annoyed: [0.08, 0.27], sad: [-0.07, -0.15], surprised: [0.11, 0.26],
  thoughtful: [-0.02, -0.05], curious: [-0.01, 0.04], shouting: [0.33, 0.67], sarcastic: [0.04, 0.14], laughing: [0.12, 0.14] };

// voice 0 = Siren (female), 1 = Boyd (male). size: below 1 a bigger, older body, above 1 a smaller, younger one.
// pause: seconds between sentences. keep: how much of a style's pitch jump stays.
const LIL_CAST = {
  1: { voice: 1, pitch: 0.13, range: 1.2, speed: 1.03, size: 1.06, keep: 0.3, pause: 0.16 },   // Sunny Sam: young and bouncy
  2: { voice: 0, pitch: -0.05, range: 0.95, speed: 0.98, size: 0.98, keep: 0.6, pause: 0.24 }, // Polite Pat: even and calm
  3: { voice: 0, pitch: 0.09, range: 1.25, speed: 1.08, size: 1.05, keep: 0.7, pause: 0.13 },  // Curious Kim: light and quick
  4: { voice: 1, pitch: -0.12, range: 0.8, speed: 0.9, size: 0.94, keep: 0.15, pause: 0.38 },  // Grumpy Greg: old, low, flat
  5: { voice: 1, pitch: -0.08, range: 1.45, speed: 1, size: 0.9, keep: 0.25, pause: 0.2 },     // Boss From Hell: huge, wide swings
};
const ST_CAST = {
  1: { voice: "M1", speed: 1.1, size: 1.04, pause: 0.16 },
  2: { voice: "F3", speed: 1.08, size: 1, pause: 0.24 },
  3: { voice: "F4", speed: 1.06, size: 1.03, pause: 0.13 },
  4: { voice: "M2", speed: 0.98, size: 0.97, pause: 0.38 },
  5: { voice: "M3", speed: 1, size: 0.92, pause: 0.2 },
};
// mood: [tempo, pitch in semitones, loudness in dB]
const MOOD_FEEL = { excited: [1.09, 0.8, 1.5], happy: [1.04, 0.5, 0.5], laughing: [1.04, 0.6, 1], impressed: [1, 0.5, 0.5], encouraging: [0.98, 0.2, 0], satisfied: [0.98, 0, 0],
  curious: [1.03, 0.4, 0], thinking: [0.92, -0.2, -1], skeptical: [0.95, -0.2, -0.5], confused: [0.96, 0.4, 0], shocked: [1.06, 0.8, 1.5],
  unimpressed: [0.93, -0.4, -1], bored: [0.87, -0.6, -2], tired: [0.85, -0.7, -2.5], impatient: [1.12, 0.2, 1], annoyed: [1.05, 0.1, 1],
  angry: [1.06, 0.3, 2.5], furious: [1.1, 0.5, 3], rage: [1.03, 0.7, 3.5], sarcastic: [0.94, 0.2, 0], mocking: [0.96, 0.4, 0.5], disgusted: [0.94, -0.3, 0], smug: [0.9, -0.3, -0.5] };
const ST_TAG = { laughing: "<laugh> ", mocking: "<laugh> ", tired: "<sigh> ", bored: "<sigh> ", unimpressed: "<sigh> ", annoyed: "<sigh> ", thinking: "<breath> ", shocked: "<breath> " };
const LAUGH = { en: "Ha ha ha! ", uk: "Ха-ха-ха! " };
// the sound of each character's microphone and room: low shelf, presence peak, air (dB) and a touch of echo
const ROOM = { 1: [0, 1.5, 2, 0.03], 2: [1, 1, 1, 0.04], 3: [-1, 2, 2.5, 0.03], 4: [2.5, 0, -1.5, 0.05], 5: [4, 2, 0, 0.13] };

/** Everything the engine needs for one line. Pure, so the offline measurements use exactly the same settings. */
export function voicePlan(text, level, mood, lang, styles = []) {
  const [tempo, semis, gain] = MOOD_FEEL[mood] || [1, 0, 0];
  if (mood === "laughing" && LAUGH[lang] && !/(ha|ха)[- ]?(ha|ха)/i.test(text)) text = LAUGH[lang] + text;
  if (lang === "uk") {
    const c = LIL_CAST[level] || LIL_CAST[2], [tag, strength] = MOODS_TO_STYLE[mood] || LIL_DEFAULT[level] || [null, 1];
    const jump = tag ? STYLE_JUMP[tag][c.voice] * strength : 0;
    return { kind: "lil", rate: c.size, gain, pause: c.pause / tempo, msg: { type: "speak", text: ukSpeakable(text), voice: c.voice,
      pitch: c.pitch + semis * 0.058 - (jump > 0 ? jump * (1 - c.keep) : jump * 0.5) - Math.log(c.size), range: c.range,
      speed: (c.speed * tempo) / c.size, style: tag ? Math.max(0, styles.indexOf(tag) + 1) : 0, strength } };
  }
  const c = ST_CAST[level] || ST_CAST[2], rate = c.size * 2 ** (semis / 12);
  return { kind: "st", rate, gain, pause: c.pause / tempo, msg: { type: "say", lang, voice: c.voice, steps: 0, speed: Math.min(1.25, c.speed * tempo) / rate, text: (ST_TAG[mood] || "") + text } };
}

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
        receive(e, data);
      };
      e.worker.onerror = () => { e.status = "error"; ok(false); broke(e); };
      e.worker.postMessage({ type: "load" });
    });
    return e.ready;
  };
  return e;
}
const engines = { lil: makeEngine("lil"), st: makeEngine("st") };
const engineFor = (lang) => (lang === "uk" ? engines.lil : engines.st);

let job = null, prepared = null, seq = 0;

// Cut the silence the models leave around a sentence; the pauses are then ours, one length per character.
function trimmed(pcm, sr) {
  let peak = 0; for (let i = 0; i < pcm.length; i += 4) peak = Math.max(peak, Math.abs(pcm[i]));
  const th = peak * 0.02; let a = 0, b = pcm.length - 1;
  while (a < b && Math.abs(pcm[a]) < th) a++; while (b > a && Math.abs(pcm[b]) < th) b--;
  a = Math.max(0, a - Math.round(sr * 0.03)); b = Math.min(pcm.length, b + Math.round(sr * 0.09));
  const out = pcm.slice(a, b), f = Math.min(Math.round(sr * 0.012), out.length >> 1);
  for (let i = 0; i < f; i++) { out[i] *= i / f; out[out.length - 1 - i] *= i / f; }
  return out;
}

let echo = null;
/** The character's microphone and room: gentle tone shaping, a compressor and a little echo. */
function channel(c, level, gainDb) {
  const [low, mid, air, wet] = ROOM[level] || ROOM[2];
  const eq = (type, frequency, gain) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = frequency; n.gain.value = gain; n.Q.value = 0.8; return n; };
  const input = c.createGain(), ls = eq("lowshelf", 180, low), pk = eq("peaking", 2800, mid), hs = eq("highshelf", 6500, air);
  const comp = c.createDynamicsCompressor(), out = c.createGain(), send = c.createGain();
  comp.threshold.value = -20; comp.ratio.value = 2.5; comp.attack.value = 0.008; comp.release.value = 0.18;
  out.gain.value = 10 ** (gainDb / 20) * 0.85; send.gain.value = wet;
  if (!echo || echo.sampleRate !== c.sampleRate) { // a small room: 0.25 s of fading noise
    const n = Math.round(c.sampleRate * 0.25); echo = c.createBuffer(1, n, c.sampleRate); const d = echo.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / n);
  }
  const rev = c.createConvolver(); rev.buffer = echo;
  input.connect(ls).connect(pk).connect(hs).connect(comp).connect(out).connect(c.destination);
  comp.connect(send).connect(rev).connect(out);
  return input;
}

/** Start making a line; the sentences collect in job.chunks as they come. */
function produce(text, level, mood, lang, steps) {
  const e = engineFor(lang), id = ++seq, p = voicePlan(text, level, mood, lang, e.styles);
  const j = { id, e, p, key: [text, level, mood, lang].join("|"), chunks: [], done: false, failed: false, on: null };
  j.finished = new Promise((ok) => (j.settle = ok));
  jobs.set(id, j);
  if (p.kind === "st" && steps) p.msg.steps = steps;
  e.worker.postMessage({ ...p.msg, id });
  return j;
}
const jobs = new Map();
function receive(e, d) {
  const j = jobs.get(d.id); if (!j || j.e !== e) return;
  if (d.type === "sentence" || d.type === "chunk") j.chunks.push({ pcm: trimmed(d.audio || d.pcm, d.sampleRate || d.sr), sr: d.sampleRate || d.sr, text: d.text || "", rate: d.rate || 0, ahead: d.ahead || [] });
  else if (["done", "error", "fail"].includes(d.type)) { j.done = true; j.failed = d.type !== "done"; jobs.delete(d.id); j.settle(!j.failed); }
  j.on?.();
}
function broke(e) { for (const j of [...jobs.values()]) if (j.e === e) { j.done = j.failed = true; jobs.delete(j.id); j.settle(false); j.on?.(); } }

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
  /** Make a line ahead of time, in the best quality; a later speak() with the same words starts at once. */
  prepare(text, level, mood, lang) {
    if (engineFor(lang).status !== "ready") return Promise.resolve(false);
    this.stop();
    prepared = produce(text, level, mood, lang, 8);
    return prepared.finished;
  },
  // resolves true once the line has been played, false if the neural voice could not speak it
  speak(text, level, mood, lang, onStart) {
    const e = engineFor(lang);
    if (e.status !== "ready") return Promise.resolve(false);
    let j = prepared; prepared = null;
    if (!j || j.failed || j.key !== [text, level, mood, lang].join("|")) { this.stop(); j = produce(text, level, mood, lang); }
    const c = audio(), bus = channel(c, level, j.p.gain);
    return new Promise((resolve) => {
      let until = 0, pending = 0, next = 0, over = false, waiting = null;
      const srcs = [];
      const end = (ok) => { if (over) return; over = true; clearTimeout(waiting); j.on = null; if (job === me) job = null; resolve(ok); };
      const me = (job = { stop() { srcs.forEach((s) => { try { s.stop(); } catch {} }); end(true); } });
      const play = (k) => {
        const buf = c.createBuffer(1, k.pcm.length, k.sr); buf.copyToChannel(k.pcm, 0);
        const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = j.p.rate; s.connect(bus);
        const at = Math.max(c.currentTime + 0.04, until); s.start(at);
        const tail = /[.!?]["'»”)]*$/.test(k.text) ? 1 : /…["'»”)]*$/.test(k.text) ? 1.7 : 0.35; // a comma, a full stop, a hesitation
        until = at + buf.duration / j.p.rate + j.p.pause * tail * (0.85 + Math.random() * 0.3);
        srcs.push(s); pending++;
        if (srcs.length === 1) setTimeout(() => !over && onStart?.(), Math.max(0, (at - c.currentTime) * 1000));
        s.onended = () => { pending--; check(); };
      };
      const check = () => {
        if (over) return;
        if (j.done && next >= j.chunks.length && pending <= 0) end(srcs.length > 0);
        else if (j.done && next >= j.chunks.length) { clearTimeout(waiting); waiting = setTimeout(() => end(true), (until - c.currentTime) * 1000 + 1500); } // audio suspended or onended lost
      };
      const pump = () => { while (!over && next < j.chunks.length) play(j.chunks[next++]); check(); };
      let begun = false;
      const begin = () => { if (!begun && !over) { begun = true; pump(); } };
      j.on = () => {
        if (begun || j.done) { begun = true; return pump(); }
        // hold the start back just long enough that no later sentence arrives after its turn
        const k = j.chunks[0]; if (!k || waiting) return;
        let made = 0, said = k.pcm.length / k.sr / j.p.rate, hold = 0;
        for (const s of k.ahead) { made += s * k.rate; hold = Math.max(hold, made - said); said += s / j.p.rate + j.p.pause; }
        waiting = setTimeout(begin, Math.min(1500, hold * 1000));
      };
      if (j.chunks.length || j.done) j.on();
    });
  },
  stop() {
    engines.st.worker?.postMessage({ type: "stop" });
    for (const j of [...jobs.values()]) { j.done = j.failed = true; jobs.delete(j.id); j.settle(false); }
    prepared = null;
    const was = job; job = null; was?.stop();
  },
};

// ---------- Free voices built into the browser / OS (no key needed) ----------
// The quality depends on the browser: Microsoft Edge ships "Online (Natural)" neural voices (incl. Ukrainian
// Polina and Ostap), macOS has downloadable "Premium/Enhanced" voices, Chrome has Google voices.
// We rank what is installed, give each character their own voice and speak sentence by sentence.
const synth = globalThis.speechSynthesis;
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
