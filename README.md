# Sweaty Palms 💦

An AI interview trainer.

A friendly, judgement-free place to practice job interviews out loud with an AI interviewer. It listens, follows up on what you actually say and, at the end, scores you out of 100 with kind, specific tips.

**Live:** https://interview-trainer-sigma-wheat.vercel.app/

## Features

- **Voice conversation.** The interviewer speaks its questions; you answer into the microphone or type.
- **Real follow-ups.** The AI reacts to your answers: it probes vague points, picks up on details and throws in unexpected questions.
- **Five interviewers:**
  1. **Sunny Sam:** golden-retriever energy, warm and encouraging.
  2. **Polite Pat:** a standard interview.
  3. **Curious Kim:** deep questions, case studies, lots of "but why?".
  4. **Grumpy Greg:** skeptical, applies pressure, cuts you off after 70 seconds.
  5. **Boss From Hell (18+):** rude, swears, cuts you off after 35 seconds. A composure test. It only attacks the substance of your answers, never your speech or accent.
- **Score out of 100** across seven skills: confidence, speech clarity, structure, competence, overall ability, courtesy and composure under pressure.
- **Animated interviewers:** each one is a cartoon character with their own live scene (sunny garden, glass office, lab, gloomy Monday office, hell HQ). The AI picks one of 24 emotions for every line, and each emotion mixes random brows, eyes, mouth, body moves and effects, so reactions rarely repeat. Greg and the Boss add meltdowns: steam, veins, table slams, lightning and flames.
- **Natural voices:** in English interviews each character speaks with their own voice from the open-source [Kokoro](https://github.com/hexgrad/kokoro) model ([kokoro-js](https://www.npmjs.com/package/kokoro-js)), run in the browser (WebGPU when available, otherwise CPU). The mood the AI picks changes pace, pitch, loudness and adds short spoken reactions. The model downloads once (about 90–165 MB) and is cached. Other languages use the browser voice.
- **Feedback:** strengths, things to work on, a stronger version of your weakest answer and ready-made phrases.
- **Site language:** English or Ukrainian (switch in the top bar). The feedback report follows the site language.
- **Interview language,** chosen separately: English, Ukrainian, Polish, German, Spanish or French.
- **Calm-down tools:** a breathing break during the call, encouraging toasts after each answer and confetti at the end.
- **Progress:** your past scores are kept in your browser.

## Requirements

- **Chrome or Edge** for voice input (Web Speech API). Other browsers can type answers instead.
- Nothing else for users: the API key lives on the server.

## How it works

- `index.html`, `style.css`, `app.js`, `i18n.js` (interface strings), `avatars.js` + `avatars.css` (characters, emotions), `scenes.js` (backgrounds), `voice.js` + `voice-worker.js` (character voices): the front end. Speech recognition (`SpeechRecognition`) and the interviewer's voice (`speechSynthesis`) run in the browser at no cost.
- `api/turn.js`: the interviewer's next line. `api/evaluate.js`: the final score.
- `lib/core.js`: prompts, input validation and rate limits. The model is **Claude Haiku 5.5**, called through the [Anthropic TypeScript SDK](https://github.com/anthropics/anthropic-sdk-typescript) with JSON-schema structured output. Prompts are built on the server, so the key can only be used to run interviews.
- Hosting: Vercel (free Hobby plan). Every push to `main` redeploys the site.

## Configuration (Vercel environment variables)

| Variable | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Claude API key from platform.claude.com |
| `ACCESS_CODE` | no | When set, the trainer only works with this code (for a private beta) |

Per-IP limits: 80 interviewer turns and 8 evaluations per hour. Also set a monthly spend limit in the Anthropic Console (Settings → Limits) as a hard cap.

Approximate cost on Haiku 5.5: under $0.01 per interview.

## Run locally

Requires Node 20+ and the [Vercel CLI](https://vercel.com/docs/cli).

```bash
npm install
```

```bash
vercel dev
```
