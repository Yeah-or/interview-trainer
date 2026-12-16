// Human-sounding interviewer voices. The server (/api/tts) asks OpenAI's Realtime model to perform
// each line as the character, in the right emotion, and streams raw PCM16 24 kHz back; this file
// plays it as it arrives so speech starts quickly.

let ctx = null, job = null, broken = false;

function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function playPCM(j, bytes) {
  // bytes: Uint8Array of little-endian int16 samples (even length)
  const c = audio(), n = bytes.length >> 1, f = new Float32Array(n), dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  for (let i = 0; i < n; i++) f[i] = dv.getInt16(i * 2, true) / 32768;
  const buf = c.createBuffer(1, n, j.sr); buf.copyToChannel(f, 0);
  const src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination);
  const at = Math.max(c.currentTime + 0.05, j.until);
  src.start(at); j.until = at + buf.duration; j.srcs.push(src); j.pending++;
  src.onended = () => { j.pending--; if (j.received && j.pending <= 0) j.finish(); };
}

export const cloudVoice = {
  get available() { return !broken; },
  unlock() { try { audio(); } catch {} },
  // resolves true when the line was spoken, false if the server voice is unavailable
  async speak(text, level, mood, lang, onStart) {
    this.stop();
    if (broken) return false;
    const ac = new AbortController();
    const j = (job = { ac, srcs: [], pending: 0, until: 0, sr: 24000, received: false, done: null });
    const finished = new Promise((ok) => (j.finish = () => { if (job === j) job = null; ok(); }));
    let res;
    try {
      res = await fetch("/api/tts", {
        method: "POST", signal: ac.signal,
        headers: { "content-type": "application/json", "x-access-code": localStorage.getItem("it-code") || "" },
        body: JSON.stringify({ text, level, mood, lang }),
      });
    } catch { if (job === j) job = null; return ac.signal.aborted; }
    if (!res.ok || !res.body) {
      let e = null; try { e = (await res.json()).error; } catch {}
      if (e === "tts_key" || res.status === 404) broken = true; // no voice key on the server: use the browser voice from now on
      if (job === j) job = null; return false;
    }
    j.sr = +res.headers.get("x-sample-rate") || 24000;
    const reader = res.body.getReader();
    let carry = null, started = false;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done || job !== j) break;
        let bytes = value;
        if (carry) { const m = new Uint8Array(carry.length + value.length); m.set(carry); m.set(value, carry.length); bytes = m; carry = null; }
        if (bytes.length & 1) { carry = bytes.slice(-1); bytes = bytes.subarray(0, bytes.length - 1); }
        if (bytes.length) { playPCM(j, bytes); if (!started) { started = true; onStart?.(); } }
      }
    } catch { /* aborted */ }
    j.received = true;
    if (!started) { if (job === j) job = null; return ac.signal.aborted; }
    if (j.pending <= 0) j.finish();
    await finished;
    return true;
  },
  stop() {
    const j = job; if (!j) return;
    job = null; j.ac.abort();
    j.srcs.forEach((s) => { try { s.stop(); } catch {} });
    j.finish?.();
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
