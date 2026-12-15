// Natural interviewer voices with Kokoro (open source, runs in the browser, English).
// Each character has its own voice; each mood changes pace, pitch, loudness and adds a little
// spoken reaction ("Hmm,", "Ugh.", "Oh wow,") so lines don't come out flat.

const CAST = {
  1: { voice: "am_puck", speed: 1.06, pitch: 1.04 },   // Sunny Sam: bright, bouncy
  2: { voice: "af_heart", speed: 1.0, pitch: 1.0 },    // Polite Pat: warm, calm
  3: { voice: "af_bella", speed: 1.02, pitch: 1.02 },  // Curious Kim: lively, inquisitive
  4: { voice: "bm_george", speed: 0.9, pitch: 0.97 },  // Grumpy Greg: older, slow, British
  5: { voice: "am_fenrir", speed: 1.04, pitch: 0.93 }, // the Boss: deep and fast
};

// speed = how fast the words come, pitch = playback rate (higher = brighter), gain = loudness,
// say = reactions that may be spoken before the line, bang = turn full stops into exclamations
const MOOD = {
  neutral: {},
  happy: { speed: 1.05, pitch: 1.03, say: ["Oh, nice!", "Great,"] },
  excited: { speed: 1.1, pitch: 1.05, gain: 1.1, say: ["Oh wow!", "Ooh!", "Love it!"], bang: true },
  impressed: { speed: 1.02, pitch: 1.03, say: ["Ooh.", "Oh, nice.", "Huh, good."] },
  laughing: { speed: 1.08, pitch: 1.05, say: ["Haha!", "Ha, okay!"] },
  encouraging: { speed: 1.0, pitch: 1.02, say: ["Hey, that's okay.", "You've got this."] },
  satisfied: { pitch: 1.01, say: ["Good.", "Mm, good."] },
  curious: { speed: 0.98, pitch: 1.02, say: ["Hmm,", "Ooh, wait,", "Interesting,"] },
  thinking: { speed: 0.92, say: ["Hmm...", "Okay, so...", "Let me see..."] },
  skeptical: { speed: 0.95, pitch: 0.98, say: ["Hm.", "Really?", "Okay..."] },
  confused: { speed: 0.95, pitch: 1.02, say: ["Wait,", "Sorry, what?", "Hmm, hold on,"] },
  unimpressed: { speed: 0.9, pitch: 0.97, say: ["Mm.", "Right.", "Okay."] },
  bored: { speed: 0.85, pitch: 0.96, say: ["Mhm.", "Sure.", "Yeah."] },
  tired: { speed: 0.84, pitch: 0.96, say: ["Ugh.", "Sigh.", "Right..."] },
  impatient: { speed: 1.14, gain: 1.05, say: ["Okay, okay,", "Come on,", "Yes, and?"] },
  annoyed: { speed: 1.08, pitch: 0.98, gain: 1.12, say: ["Ugh.", "Look,", "Seriously,"] },
  angry: { speed: 1.12, pitch: 0.97, gain: 1.22, say: ["No.", "Seriously?", "Stop."], bang: true },
  furious: { speed: 1.17, pitch: 0.96, gain: 1.3, say: ["Are you kidding me?!", "Unbelievable!"], bang: true },
  rage: { speed: 1.2, pitch: 0.95, gain: 1.35, say: ["What?! No!", "Oh, come ON!", "Are you serious?!"], bang: true },
  sarcastic: { speed: 0.95, pitch: 1.0, say: ["Oh, wow.", "Right, sure.", "Fascinating."] },
  mocking: { speed: 0.97, pitch: 1.02, say: ["Ha!", "Oh, please.", "Cute."] },
  disgusted: { speed: 0.95, pitch: 0.97, say: ["Ew.", "Ugh.", "Yikes."] },
  shocked: { speed: 1.05, pitch: 1.05, say: ["What?!", "Whoa,", "Wait, what?"], bang: true },
  smug: { speed: 0.94, pitch: 0.99, say: ["Heh.", "Of course.", "Naturally."] },
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

let worker = null, ctx = null, comp = null, status = "idle", onProgress = null, lastPrefix = "";
let job = null, seq = 0;

function ensure() {
  if (worker) return;
  worker = new Worker(new URL("./voice-worker.js", import.meta.url), { type: "module" });
  status = "loading";
  worker.onmessage = ({ data }) => {
    if (data.type === "progress") onProgress?.(data.pct);
    else if (data.type === "ready") { status = "ready"; onProgress?.(100); readyWaiters.splice(0).forEach((f) => f(true)); }
    else if (data.type === "error") { status = "failed"; readyWaiters.splice(0).forEach((f) => f(false)); }
    else if (job && data.id === job.id) {
      if (data.type === "chunk") play(data.pcm, data.sr);
      else if (data.type === "done") { job.generated = true; maybeFinish(); }
      else if (data.type === "fail") finish();
    }
  };
  worker.onerror = () => { status = "failed"; readyWaiters.splice(0).forEach((f) => f(false)); };
}
const readyWaiters = [];

function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function play(pcm, sr) {
  const c = audio(), buf = c.createBuffer(1, pcm.length, sr);
  buf.copyToChannel(pcm, 0);
  const src = c.createBufferSource(); src.buffer = buf; src.playbackRate.value = job.pitch;
  const g = c.createGain(); g.gain.value = job.gain;
  src.connect(g).connect(comp);
  const at = Math.max(c.currentTime + 0.03, job.until);
  src.start(at); job.until = at + buf.duration / job.pitch + 0.08;
  job.srcs.push(src); job.pending++;
  if (!job.started) { job.started = true; job.onStart?.(); }
  const j = job; src.onended = () => { if (job === j) { j.pending--; maybeFinish(); } };
}
function maybeFinish() { if (job && job.generated && job.pending <= 0) finish(); }
function finish() { const j = job; job = null; j?.resolve(); }

export const naturalVoice = {
  supported: () => typeof Worker !== "undefined" && !!(window.AudioContext || window.webkitAudioContext),
  get status() { return status; },
  // start downloading the model (about 90 MB once, then cached by the browser)
  preload(progress) { if (progress) onProgress = progress; if (this.supported()) { ensure(); worker.postMessage({ type: "load" }); } },
  // call from a click so the browser allows sound
  unlock() { if (this.supported()) audio(); },
  whenReady(ms = 60000) {
    if (status === "ready") return Promise.resolve(true);
    if (status === "failed" || !this.supported()) return Promise.resolve(false);
    this.preload();
    return new Promise((res) => { readyWaiters.push(res); setTimeout(() => res(status === "ready"), ms); });
  },
  // speak a line as character n with a mood; resolves when the audio has finished
  speak(text, n, mood = "neutral", onStart) {
    this.stop();
    const who = CAST[n] || CAST[2], m = MOOD[mood] || {};
    let line = String(text).trim();
    if (m.bang) line = line.replace(/\.(\s|$)/g, "!$1");
    if (m.say && Math.random() < 0.5) {
      let pre = pick(m.say); if (pre === lastPrefix) pre = pick(m.say);
      if (pre !== lastPrefix && !line.toLowerCase().startsWith(pre.toLowerCase().replace(/[^a-z]/g, "").slice(0, 3))) { line = pre + " " + line; lastPrefix = pre; }
    }
    return new Promise((resolve) => {
      job = { id: ++seq, resolve, onStart, until: 0, pending: 0, srcs: [], started: false, generated: false,
        pitch: who.pitch * (m.pitch || 1) * (0.99 + Math.random() * 0.02), gain: m.gain || 1 };
      worker.postMessage({ type: "say", id: job.id, text: line, voice: who.voice, speed: Math.min(1.35, who.speed * (m.speed || 1)) });
    });
  },
  stop() {
    worker?.postMessage({ type: "stop" });
    if (job) { job.srcs.forEach((s) => { try { s.stop(); } catch {} }); finish(); }
  },
};
