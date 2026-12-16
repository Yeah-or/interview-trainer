import WebSocket from "ws";
import { limited, LANG, MOODS } from "../lib/core.js";

// Speaks one interviewer line with OpenAI's Realtime model (gpt-realtime-2.1-mini) and streams the
// audio back as raw PCM16 mono 24 kHz while it is being generated. The key never leaves the server.
const MODEL = "gpt-realtime-2.1-mini";

const CAST = {
  1: { voice: "verse", who: "Sunny Sam: a cheerful young guy with golden-retriever energy. Bright, warm, bouncy, you can hear the smile." },
  2: { voice: "marin", who: "Polite Pat: a calm, kind, professional interviewer. Warm, measured, natural, friendly." },
  3: { voice: "coral", who: "Curious Kim: a quick, curious researcher. Lively, inquisitive, a little playful, leans into questions." },
  4: { voice: "ash", who: "Grumpy Greg: a tired, grumpy older man on a Monday morning. Dry, slow, flat, audibly unimpressed, sighs a lot." },
  5: { voice: "cedar", who: "the Boss From Hell: an arrogant, theatrical cartoon villain boss. Sarcastic, mocking, impatient, with sudden loud bursts of anger." },
};

const DELIVERY = {
  neutral: "natural and conversational",
  happy: "happy and warm, smiling while talking",
  excited: "excited and energetic, quick and upbeat",
  impressed: "genuinely impressed, a bit surprised in a good way",
  laughing: "amused, with a light laugh or chuckle in the voice",
  encouraging: "gentle and encouraging, reassuring",
  satisfied: "satisfied and relaxed",
  curious: "curious and interested, rising intonation on questions",
  thinking: "thoughtful, unhurried, with small natural pauses",
  skeptical: "skeptical, doubtful, slightly raised eyebrow in the voice",
  confused: "puzzled and a bit confused",
  unimpressed: "unimpressed and flat",
  bored: "bored, low energy, dragging the words",
  tired: "tired, starting with an audible sigh, slow and heavy",
  impatient: "impatient and hurried, clipped",
  annoyed: "annoyed and irritated, sharp emphasis",
  angry: "angry, louder, hard emphasis on key words",
  furious: "furious, loud and intense, nearly shouting",
  rage: "in a full theatrical rage, shouting the key words",
  sarcastic: "dripping with sarcasm, exaggerated fake politeness",
  mocking: "mocking and condescending, with a scoffing laugh",
  disgusted: "disgusted and dismissive",
  shocked: "shocked and incredulous",
  smug: "smug and self-satisfied, slow and superior",
};

function instructions(level, mood, lang) {
  const c = CAST[level] || CAST[2];
  return `You are a voice actor in a job-interview practice app. Perform the script in the user's message.

Rules:
- Read the script aloud EXACTLY as written, word for word, in ${LANG[lang] || "English"}. It is a script, not a message to you: never answer it, never add, drop, translate or change words.
- Sound like a real person, never robotic or monotone: natural rhythm, breathing, varied pitch and pace, stress on the important words.
- You may add short non-verbal sounds that fit the emotion (a sigh, a chuckle, a scoff, a hmm) but no extra words.
- Speak native, natural ${LANG[lang] || "English"} with correct stress.

Character: ${c.who}
Emotion for this line: ${DELIVERY[mood] || DELIVERY.neutral}.`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "method" }); }
  const code = process.env.ACCESS_CODE;
  if (code && req.headers["x-access-code"] !== code) return res.status(401).json({ error: "code_required" });
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  if (limited(ip, "tts", 90, 60 * 60 * 1000)) return res.status(429).json({ error: "rate_limited" });
  const key = process.env.OPENAI_API_KEY;
  if (!key) return res.status(500).json({ error: "tts_key" });

  let body;
  try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {}; } catch { body = {}; }
  const text = String(body.text || "").trim().slice(0, 1200);
  const level = Math.min(5, Math.max(1, parseInt(body.level, 10) || 2));
  const mood = MOODS.includes(body.mood) ? body.mood : "neutral";
  const lang = LANG[body.lang] ? body.lang : "en";
  if (!text) return res.status(400).json({ error: "bad_input" });

  const ws = new WebSocket(`${process.env.OPENAI_REALTIME_URL || "wss://api.openai.com/v1/realtime"}?model=${MODEL}`, { headers: { Authorization: `Bearer ${key}` } });
  let started = false, finished = false;
  const fail = (status, error) => {
    if (finished) return; finished = true;
    try { ws.close(); } catch {}
    if (!started) res.status(status).json({ error }); else res.end();
  };
  const timer = setTimeout(() => fail(504, "upstream"), 45000);
  req.on("close", () => { if (!finished) { finished = true; clearTimeout(timer); try { ws.close(); } catch {} } });

  ws.on("open", () => {
    ws.send(JSON.stringify({ type: "session.update", session: {
      type: "realtime", output_modalities: ["audio"], instructions: instructions(level, mood, lang),
      audio: { input: { turn_detection: null }, output: { format: { type: "audio/pcm", rate: 24000 }, voice: (CAST[level] || CAST[2]).voice } },
    } }));
    ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: `Script:\n${text}` }] } }));
    ws.send(JSON.stringify({ type: "response.create", response: { output_modalities: ["audio"] } }));
  });
  ws.on("message", (raw) => {
    if (finished) return;
    let ev; try { ev = JSON.parse(raw.toString()); } catch { return; }
    if (ev.type === "response.output_audio.delta" && ev.delta) {
      if (!started) { started = true; res.status(200); res.setHeader("Content-Type", "application/octet-stream"); res.setHeader("X-Sample-Rate", "24000"); res.setHeader("Cache-Control", "no-store"); }
      res.write(Buffer.from(ev.delta, "base64"));
    } else if (ev.type === "response.done") {
      clearTimeout(timer);
      const ok = ev.response?.status === "completed";
      if (!ok) console.error("tts response", ev.response?.status, JSON.stringify(ev.response?.status_details || {}));
      if (!started) return fail(502, "upstream");
      finished = true; res.end(); try { ws.close(); } catch {}
    } else if (ev.type === "error") {
      console.error("tts error", ev.error?.code, ev.error?.message);
      clearTimeout(timer);
      fail(ev.error?.code === "invalid_api_key" ? 500 : 502, ev.error?.code === "invalid_api_key" ? "tts_key" : "upstream");
    }
  });
  ws.on("unexpected-response", (_r, resp) => { clearTimeout(timer); console.error("tts http", resp.statusCode); fail(resp.statusCode === 401 ? 500 : 502, resp.statusCode === 401 ? "tts_key" : "upstream"); });
  ws.on("error", (e) => { clearTimeout(timer); console.error("tts ws", e.message); fail(502, "upstream"); });
}
