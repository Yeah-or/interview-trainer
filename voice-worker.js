// Runs the open-source Kokoro TTS model (github.com/hexgrad/kokoro, kokoro-js) off the main thread.
// Text is split into sentences and each one is sent back as soon as it is ready, so playback
// starts after the first sentence instead of after the whole line.
import { KokoroTTS } from "https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js";

const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
let tts = null, loading = null, current = 0, device = "wasm";

// WebGPU with half precision (163 MB) is fast; plain CPU (wasm, 92 MB) is the fallback.
async function pickDevice() {
  try { const a = self.navigator?.gpu && (await navigator.gpu.requestAdapter()); if (a && a.features.has("shader-f16")) return "webgpu"; } catch {}
  return "wasm";
}

function load(want) {
  loading ??= (async () => {
    device = want || (await pickDevice());
    const opts = (d) => ({
      dtype: d === "webgpu" ? (self.__dtype || "fp16") : "q8", device: d,
      progress_callback: (p) => { if (p.status === "progress" && /onnx/.test(p.file || "")) postMessage({ type: "progress", pct: Math.round(p.progress || 0) }); },
    });
    try { tts = await KokoroTTS.from_pretrained(MODEL, opts(device)); }
    catch (e) { if (device !== "webgpu") throw e; device = "wasm"; tts = await KokoroTTS.from_pretrained(MODEL, opts("wasm")); }
    // warm up once so the first real line does not pay for shader/graph compilation
    try { await tts.generate("Hi there.", { voice: "af_heart" }); } catch {}
    postMessage({ type: "ready", device });
  })().catch((e) => { loading = null; postMessage({ type: "error", msg: String(e?.message || e) }); });
  return loading;
}

function sentences(text) {
  const parts = text.replace(/\s+/g, " ").match(/[^.!?…]+[.!?…]+["')\]]*|[^.!?…]+$/g) || [text];
  const out = [];
  for (const p of parts.map((s) => s.trim()).filter(Boolean)) {
    // keep very short bits ("Ugh.", "Okay.") together with the next sentence for natural flow
    if (out.length && out[out.length - 1].length < 14) out[out.length - 1] += " " + p; else out.push(p);
  }
  return out;
}

onmessage = async ({ data }) => {
  if (data.type === "load") { if (data.dtype) self.__dtype = data.dtype; return load(data.device); }
  if (data.type === "stop") { current = 0; return; }
  if (data.type !== "say") return;
  const id = (current = data.id);
  try {
    await load();
    if (!tts) throw new Error("not loaded");
    for (const s of sentences(data.text)) {
      if (current !== id) return;
      const audio = await tts.generate(s, { voice: data.voice, speed: data.speed });
      if (current !== id) return;
      const pcm = audio.audio;
      postMessage({ type: "chunk", id, pcm, sr: audio.sampling_rate }, [pcm.buffer]);
    }
    if (current === id) postMessage({ type: "done", id });
  } catch (e) { postMessage({ type: "fail", id, msg: String(e?.message || e) }); }
};
