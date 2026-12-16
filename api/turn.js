import { makeHandler, turnPrompt, TURN_SCHEMA, askJSON, MOODS } from "../lib/core.js";

// One interviewer line. About 13 calls per interview; 80/hour per IP is roughly 6 interviews.
export default makeHandler({
  bucket: "turn",
  max: 80,
  build: async (input) => {
    if (input.hist.length && input.hist[input.hist.length - 1].who !== "me") throw Object.assign(new Error("order"), { kind: "order" });
    const r = await askJSON(turnPrompt(input), TURN_SCHEMA, "low", 2000);
    return { say: String(r.say || "…").slice(0, 1200), spoken: String(r.spoken || "").slice(0, 1600), mood: MOODS.includes(r.mood) ? r.mood : "neutral", end: !!r.end };
  },
});
