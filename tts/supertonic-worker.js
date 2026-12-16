// Supertonic 3 (Supertone, OpenRAIL-M model, MIT sample code) running in the browser with ONNX Runtime Web.
// Adapted from the official web example (supertone-inc/supertonic, web/helper.js), rewritten around typed arrays.
// The large vector estimator and vocoder are the int8 builds published for sherpa-onnx (about 105 MB instead of
// 358 MB); the rest is the official release. Files are kept in Cache Storage after the first visit.
//
// Messages in:  {type: "load"}, {type: "say", id, text, lang, voice: "M1".."F5", speed, steps}, {type: "stop"}
// Messages out: progress {pct}, ready {device}, chunk {id, pcm, sr, text, rate, ahead}, done {id}, fail {id, msg}, error {msg}
import * as ort from "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.min.mjs";

const OFFICIAL = "https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323/";
const INT8 = "https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/";
const FILES = {
  dp: [OFFICIAL + "onnx/duration_predictor.onnx", 3700147],
  enc: [OFFICIAL + "onnx/text_encoder.onnx", 36416150],
  ve: [INT8 + "vector_estimator.int8.onnx", 78400833],
  voc: [INT8 + "vocoder.int8.onnx", 25991073],
};
const CACHE = "supertonic3-v1";
ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
// Threads need a cross-origin isolated page (headers in vercel.json); four of them cut the time by about a third.
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

let cfg, indexer, S = null, loading = null;
const device = "wasm";
const styles = new Map();
let autoSteps = 5, rate = 1, extra = 0.1; // rate: seconds of work per second of speech at 5 steps; extra: for each further step
let current = 0; // id of the request being spoken; a stop makes it stale

const post = (m, t) => self.postMessage(m, t || []);

async function cached(url, size, onBytes) {
  let cache = null;
  try { cache = await caches.open(CACHE); const hit = await cache.match(url); if (hit) { const b = new Uint8Array(await hit.arrayBuffer()); onBytes(b.length); return b; } } catch { cache = null; }
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + ": " + res.status);
  const reader = res.body.getReader();
  let buf = new Uint8Array(size || 1 << 20), got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (got + value.length > buf.length) { const b = new Uint8Array(Math.max(buf.length * 2, got + value.length)); b.set(buf.subarray(0, got)); buf = b; }
    buf.set(value, got); got += value.length; onBytes(got);
  }
  const bytes = got === buf.length ? buf : buf.slice(0, got);
  if (cache) cache.put(url, new Response(bytes)).catch(() => {});
  return bytes;
}

async function load() {
  cfg = await (await fetch(OFFICIAL + "onnx/tts.json")).json();
  indexer = await (await fetch(OFFICIAL + "onnx/unicode_indexer.json")).json();
  const total = Object.values(FILES).reduce((a, [, n]) => a + n, 0), got = {};
  let last = -1;
  const tick = (k) => (n) => { got[k] = n; const pct = Math.min(99, Math.floor((Object.values(got).reduce((a, b) => a + b, 0) / total) * 100)); if (pct !== last) { last = pct; post({ type: "progress", pct }); } };
  const bytes = {};
  for (const [k, [url, size]] of Object.entries(FILES)) bytes[k] = await cached(url, size, tick(k));
  const make = async (providers) => {
    const o = { executionProviders: providers, graphOptimizationLevel: "all" };
    const s = {};
    for (const k of Object.keys(FILES)) s[k] = await ort.InferenceSession.create(bytes[k], o);
    return s;
  };
  // WebGPU hung on these int8 graphs in testing, so the CPU (WebAssembly) backend is used; it runs about real time.
  S = await make(["wasm"]);
  await style("M1");
  // Warm-up, and a measurement: how many refinement steps this computer can afford while staying ahead of the
  // playback. Fewer than 5 steps makes every voice audibly hoarse, more than 8 brings nothing.
  const m1 = await style("M1");
  await synth("Hi.", "en", m1, 1.05, 2);
  const line = "Great, let's start with something simple.", t0 = performance.now();
  const a = await synth(line, "en", m1, 1.05, 2), t1 = performance.now();
  await synth(line, "en", m1, 1.05, 5);
  const sec = a.pcm.length / a.sr, two = (t1 - t0) / 1000 / sec, five = (performance.now() - t1) / 1000 / sec, per = Math.max(0.01, (five - two) / 3);
  autoSteps = Math.max(5, Math.min(8, Math.floor(5 + (0.75 - five) / per)));
  rate = five; extra = per;
  post({ type: "ready", device });
}

async function style(name) {
  if (styles.has(name)) return styles.get(name);
  const j = await (await fetch(OFFICIAL + `voice_styles/${name}.json`)).json();
  const t = (o) => new ort.Tensor("float32", Float32Array.from(o.data.flat(Infinity)), o.dims);
  const st = { ttl: t(j.style_ttl), dp: t(j.style_dp) };
  styles.set(name, st);
  return st;
}

const LANGS = new Set(["en", "ko", "ja", "ar", "bg", "cs", "da", "de", "el", "es", "et", "fi", "fr", "hi", "hr", "hu", "id", "it", "lt", "lv", "nl", "pl", "pt", "ro", "ru", "sk", "sl", "sv", "tr", "uk", "vi"]);
function prep(text, lang) {
  text = text.normalize("NFKD").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}]+/gu, "");
  const rep = { "–": "-", "‑": "-", "—": "-", _: " ", "“": '"', "”": '"', "‘": "'", "’": "'", "´": "'", "`": "'", "[": " ", "]": " ", "|": " ", "/": " ", "#": " ", "→": " ", "←": " ", "«": '"', "»": '"' };
  for (const [k, v] of Object.entries(rep)) text = text.replaceAll(k, v);
  text = text.replace(/[♥☆♡©\\]/g, "").replaceAll("@", " at ")
    .replace(/ ([,.!?;:'])/g, "$1").replace(/"{2,}/g, '"').replace(/'{2,}/g, "'").replace(/\s+/g, " ").trim();
  if (!/[.!?;:,'"')\]}…>]$/.test(text)) text += ".";
  const l = LANGS.has(lang) ? lang : "na";
  return `<${l}>${text}</${l}>`;
}

async function synth(text, lang, st, speed, steps) {
  const t = prep(text, lang), n = [...t].length;
  const ids = new BigInt64Array(n);
  let i = 0;
  for (const ch of t) { const cp = ch.codePointAt(0); ids[i++] = BigInt(cp < indexer.length ? indexer[cp] : -1); }
  const idsT = new ort.Tensor("int64", ids, [1, n]);
  const maskT = new ort.Tensor("float32", new Float32Array(n).fill(1), [1, 1, n]);
  const dur = (await S.dp.run({ text_ids: idsT, style_dp: st.dp, text_mask: maskT })).duration.data[0] / speed;
  const emb = (await S.enc.run({ text_ids: idsT, style_ttl: st.ttl, text_mask: maskT })).text_emb;
  const sr = cfg.ae.sample_rate, chunk = cfg.ae.base_chunk_size * cfg.ttl.chunk_compress_factor, dim = cfg.ttl.latent_dim * cfg.ttl.chunk_compress_factor;
  const wavLen = Math.floor(dur * sr), len = Math.max(1, Math.ceil(wavLen / chunk));
  let xt = new Float32Array(dim * len);
  for (let k = 0; k < xt.length; k++) { const u1 = Math.max(1e-4, Math.random()), u2 = Math.random(); xt[k] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); }
  const lmask = new ort.Tensor("float32", new Float32Array(len).fill(1), [1, 1, len]);
  const total = new ort.Tensor("float32", Float32Array.of(steps), [1]);
  for (let s = 0; s < steps; s++) {
    const out = await S.ve.run({ noisy_latent: new ort.Tensor("float32", xt, [1, dim, len]), text_emb: emb, style_ttl: st.ttl, latent_mask: lmask, text_mask: maskT, current_step: new ort.Tensor("float32", Float32Array.of(s), [1]), total_step: total });
    xt = Float32Array.from(out.denoised_latent.data);
  }
  const wav = (await S.voc.run({ latent: new ort.Tensor("float32", xt, [1, dim, len]) })).wav_tts.data;
  return { pcm: Float32Array.from(wav.subarray ? wav.subarray(0, Math.min(wav.length, wavLen)) : wav), sr };
}

// Sentences, with very short ones merged into the next so each chunk has some melody. The first chunk is cut at
// its first comma only when it is very long: cutting costs melody, and the page holds the start back just enough.
function sentences(text) {
  const parts = String(text).replace(/\s+/g, " ").trim().match(/[^.!?…]+(?:[.!?…]+["'»”)]*|$)\s*/g) || [text];
  const out = [];
  for (const p of parts.map((x) => x.trim()).filter(Boolean)) {
    if (out.length && out[out.length - 1].length < 18) out[out.length - 1] += " " + p; else out.push(p);
  }
  const cut = (s, limit) => {
    if (s.length <= limit) return [s];
    const m = s.slice(18).search(/[,;:—–-]\s/);
    return m < 0 || m + 20 > s.length - 12 ? [s] : [s.slice(0, m + 19).trim(), s.slice(m + 19).trim()];
  };
  return out.flatMap((s, i) => (i === 0 ? cut(s, 60) : cut(s, 170)));
}

async function say({ id, text, lang, voice, speed, steps }) {
  try {
    const st = await style(voice || "M1");
    const parts = sentences(text);
    let made = 0, since = 0, perChar = 0.075;
    for (let i = 0; i < parts.length; i++) {
      if (current !== id) return;
      const t0 = performance.now();
      // the first words come as soon as possible; later ones get extra polish only when there is time for it
      const lead = i ? made - (t0 - since) / 1000 : 0, len = parts[i].length * perChar;
      const n = steps || Math.max(5, Math.min(autoSteps, Math.floor(5 + (lead * 0.7 - len * rate) / (len * extra))));
      const { pcm, sr } = await synth(parts[i], lang, st, speed || 1.05, n);
      if (current !== id) return;
      const sec = pcm.length / sr;
      rate = 0.5 * rate + 0.5 * Math.max(0.05, (performance.now() - t0) / 1000 / sec - extra * (n - 5));
      if (!i) since = performance.now();
      made += sec; perChar = sec / parts[i].length;
      // ahead: expected seconds of speech still to come, so the page knows when it can start without running dry
      post({ type: "chunk", id, pcm, sr, text: parts[i], rate, ahead: parts.slice(i + 1).map((x) => (x.length / parts[i].length) * sec) }, [pcm.buffer]);
    }
    post({ type: "done", id });
  } catch (e) { post({ type: "fail", id, msg: String(e?.message || e) }); }
}

let queue = Promise.resolve();
self.onmessage = ({ data }) => {
  if (data.type === "stop") { current = -1; return; }
  if (data.type === "load") { loading ||= load().catch((e) => { loading = null; post({ type: "error", msg: String(e?.message || e) }); }); return; }
  if (data.type === "say") { current = data.id; queue = queue.then(() => (loading || Promise.resolve())).then(() => say(data)); }
};
