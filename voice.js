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
