import { makeHandler, evalPrompt, EVAL_SCHEMA, askJSON } from "../lib/core.js";

// Final score. 8/hour per IP.
export default makeHandler({
  bucket: "eval",
  max: 8,
  build: async (input) => {
    if (!input.hist.some((h) => h.who === "me")) throw Object.assign(new Error("empty"), { kind: "empty" });
    return askJSON(evalPrompt(input), EVAL_SCHEMA, "medium", 8000);
  },
});
