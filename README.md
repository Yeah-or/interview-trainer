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
- **Animated interviewers:** each one is a cartoon character with their own live scene (sunny garden, glass office, lab, gloomy Monday office, hell HQ). The AI picks one of 24 emotions for every line, and each emotion mixes random brows, eyes, mouth, body moves and effects, so reactions rarely repeat. Each character also has 10 signature acts of their own (`acts.js`), from Sam's high five to the Boss breathing fire. Greg and the Boss add meltdowns: steam, veins, table slams, lightning and flames.
- **Optional camera:** switch it on and the interviewer reacts to your body language (looking at the screen, smile, posture, gestures, nodding, leaving the frame), and the report gets a body-language card. [MediaPipe](https://ai.google.dev/edge/mediapipe) (Apache-2.0) runs in the browser: the video never leaves the device, only rough percentages are sent. Looks, age, health and the room are never assessed.
- **Neural voices, free, in the browser:** Ukrainian interviews use [liltts](https://github.com/skypro1111/liltts) (Apache-2.0 code in `tts/liltts/`, MIT weights): two base voices turned into five characters with pitch and pace, and 12 emotion styles chosen from the mood the AI gives each line. English and the other languages use [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) (OpenRAIL-M model; int8 vector estimator and vocoder from the sherpa-onnx build) with a different preset voice per character. Models download once (about 80 MB / 150 MB) into the browser cache. If a model can't run, the best voice built into the browser is used.
- **Feedback:** strengths, things to work on, a stronger version of your weakest answer and ready-made phrases.
- **Site language:** English or Ukrainian (switch in the top bar). The feedback report follows the site language.
- **Interview language,** chosen separately: English, Ukrainian, Polish, German, Spanish or French.
- **Calm-down tools:** a breathing break during the call, encouraging toasts after each answer and confetti at the end.
- **Progress:** your past scores are kept in your browser.

## Requirements

- **Chrome or Edge** for voice input (Web Speech API). Other browsers can type answers instead.
- Nothing else for users: the API key lives on the server.

## How it works

- `index.html`, `style.css`, `app.js`, `i18n.js` (interface strings), `avatars.js` + `avatars.css` (characters, emotions), `scenes.js` (backgrounds), `acts.js` + `acts.css` (signature acts), `body.js` (camera), `voice.js` + `tts/` (neural character voices): the front end. Speech recognition (`SpeechRecognition`) runs in the browser at no cost.
- `api/turn.js`: the interviewer's next line. `api/evaluate.js`: the final score.
- `lib/core.js`: prompts, input validation and rate limits. The model is **Claude Haiku 5.5**, called through the [Anthropic TypeScript SDK](https://github.com/anthropics/anthropic-sdk-typescript) with JSON-schema structured output. Prompts are built on the server, so the key can only be used to run interviews.
- `vercel.json`: cross-origin isolation headers, so the voices can use several processor threads.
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
