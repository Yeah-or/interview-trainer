// Cartoon interviewers drawn in SVG, each with a live background scene and an emotion engine.
// An emotion = brows + eyes + mouth + body move + effects, picked at random from the mood's options,
// so the same mood rarely looks the same twice. Levels 4–5 add extra "meltdown" effects.

import { SCENES } from "./scenes.js";
import { ACTS } from "./acts.js";

const INK = "#0b1a4a";
let uid = 0;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const chance = (p) => Math.random() < p;

/* ---------- mouths ---------- */
const MOUTHS = {
  smile: { line: "M100 140 Q120 158 140 140" },
  grin: { fill: "M98 138 Q120 141 142 138 Q139 166 120 166 Q101 166 98 138Z" },
  flat: { line: "M104 146 L136 146" },
  frown: { line: "M102 152 Q120 138 138 152" },
  o: { fill: "M120 136 C130 136 131 157 120 157 C109 157 110 136 120 136Z" },
  smirk: { line: "M104 146 Q124 150 140 135" },
  yell: { fill: "M95 133 Q120 127 145 133 Q147 170 120 174 Q93 170 95 133Z" },
  grit: { fill: "M100 136 H140 Q144 136 144 140 V148 Q144 152 140 152 H100 Q96 152 96 148 V140 Q96 136 100 136Z", white: true, line: "M106 136 V152 M114 136 V152 M122 136 V152 M130 136 V152 M138 136 V152 M96 144 H144", thin: true },
  wobble: { line: "M100 148 q5 -5 10 0 t10 0 t10 0 t10 0" },
  talk: { fill: "M106 139 Q120 137 134 139 Q132 156 120 156 Q108 156 106 139Z" },
};

/* ---------- moods: every field is a list of options ---------- */
const MOODS = {
  neutral: { brow: ["neutral"], eye: ["open"], mouth: ["flat", "smile"], body: ["none", "nod"], fx: [[], []] },
  happy: { brow: ["raised", "neutral"], eye: ["happy", "open"], mouth: ["smile", "grin"], body: ["bounce", "nod", "none"], fx: [["✨"], ["😊"], ["🎵"], []] },
  excited: { brow: ["raised"], eye: ["wide", "happy"], mouth: ["grin", "o"], body: ["jump", "bounce"], fx: [["✨", "✨"], ["🎉"], ["🤩"], ["@WOW!"]] },
  impressed: { brow: ["raised"], eye: ["wide", "open"], mouth: ["o", "smile"], body: ["lean", "nod"], fx: [["💯"], ["👏"], ["@ooh"], ["✨"]] },
  laughing: { brow: ["raised", "sad"], eye: ["happy", "closed"], mouth: ["grin"], body: ["bounce", "tremble"], fx: [["😂"], ["@HA HA"], ["🤣"]] },
  encouraging: { brow: ["raised", "sad"], eye: ["happy", "open"], mouth: ["smile"], body: ["nod", "lean"], fx: [["💪"], ["❤️"], ["👍"], []] },
  curious: { brow: ["skeptic", "raised"], eye: ["open", "side"], mouth: ["o", "smirk", "flat"], body: ["tilt", "lean"], fx: [["❓"], ["🤔"], ["@hmm?"], []] },
  thinking: { brow: ["skeptic", "furrow"], eye: ["up", "side"], mouth: ["flat", "smirk"], body: ["tilt"], fx: [["💭"], []] },
  skeptical: { brow: ["skeptic"], eye: ["narrow", "side"], mouth: ["smirk", "flat"], body: ["lean_back", "tilt"], fx: [["🤨"], ["@hmm."], ["❓"], []] },
  confused: { brow: ["sad", "skeptic"], eye: ["wide", "side"], mouth: ["wobble", "o"], body: ["tilt", "shake"], fx: [["❓", "❓"], ["@?!"], ["😵‍💫"]] },
  unimpressed: { brow: ["neutral", "furrow"], eye: ["narrow"], mouth: ["flat"], body: ["lean_back", "slump"], fx: [["😐"], ["@meh"], []] },
  bored: { brow: ["neutral"], eye: ["narrow", "roll", "closed"], mouth: ["flat", "wobble"], body: ["slump"], fx: [["💤"], ["🥱"], ["@zzz"], ["💨"]] },
  impatient: { brow: ["furrow"], eye: ["narrow", "side"], mouth: ["flat", "frown"], body: ["tap", "shake"], fx: [["⌚"], ["⏳"], ["@tick tock"], ["💨"]] },
  annoyed: { brow: ["angry", "furrow"], eye: ["narrow", "roll"], mouth: ["frown", "flat", "grit"], body: ["shake", "lean_back"], fx: [["🙄"], ["@ugh"], ["vein"], ["😒"]] },
  angry: { brow: ["angry"], eye: ["narrow", "wide"], mouth: ["grit", "frown", "yell"], body: ["tremble", "recoil"], fx: [["vein"], ["😤"], ["@!!"], ["steam"]] },
  furious: { brow: ["angry"], eye: ["wide", "twitch"], mouth: ["yell", "grit"], body: ["tremble", "slam"], fx: [["steam", "vein"], ["vein", "@!!!"], ["flush", "🔥"], ["papers", "flush"]] },
  rage: { brow: ["angry"], eye: ["twitch", "wide"], mouth: ["yell"], body: ["slam", "tremble"], fx: [["steam", "vein", "flush"], ["papers", "💥", "flush"], ["grawlix", "flush"], ["🔥", "steam", "@!!!"]], scene: ["shake", "flash"] },
  sarcastic: { brow: ["skeptic"], eye: ["roll", "narrow"], mouth: ["smirk"], body: ["tilt", "lean_back"], fx: [["🙄"], ["@wow."], ["👏"], ["@sure…"]] },
  mocking: { brow: ["skeptic", "raised"], eye: ["narrow", "happy"], mouth: ["smirk", "grin"], body: ["lean", "bounce"], fx: [["🤡"], ["@LOL"], ["😏"], ["@pfff"]] },
  disgusted: { brow: ["furrow"], eye: ["narrow", "closed"], mouth: ["wobble", "frown"], body: ["recoil", "lean_back"], fx: [["🤢"], ["@ew"], ["😖"]] },
  shocked: { brow: ["raised"], eye: ["wide"], mouth: ["o", "yell"], body: ["recoil", "jump"], fx: [["❗"], ["😱"], ["@WHAT?!"], ["sweat"]] },
  smug: { brow: ["skeptic", "neutral"], eye: ["narrow"], mouth: ["smirk"], body: ["lean_back", "none"], fx: [["😏"], ["💅"], []] },
  tired: { brow: ["sad"], eye: ["narrow", "closed"], mouth: ["flat", "wobble"], body: ["slump"], fx: [["☕"], ["💤"], ["@sigh…"], ["💨"]] },
  satisfied: { brow: ["neutral", "raised"], eye: ["happy", "open"], mouth: ["smile", "smirk"], body: ["nod"], fx: [["👌"], ["✅"], []] },
};
export const MOOD_NAMES = Object.keys(MOODS);
const HEAVY = new Set(["steam", "vein", "flush", "papers", "grawlix", "slam"]);

/* ---------- characters ---------- */
const CH = {
  1: {
    skin: "#ffd3ad", browC: "#8f3a0c", base: { brow: "neutral", eye: "open", mouth: "smile", blush: 1 },
    pool: ["happy", "excited", "encouraging", "impressed", "laughing", "satisfied", "curious"],
    back: `<g fill="#d9661a" stroke="${INK}" stroke-width="3"><circle cx="60" cy="74" r="20"/><circle cx="74" cy="50" r="22"/><circle cx="98" cy="34" r="23"/><circle cx="124" cy="28" r="23"/><circle cx="150" cy="36" r="23"/><circle cx="170" cy="54" r="22"/><circle cx="182" cy="78" r="19"/><circle cx="54" cy="98" r="15"/><circle cx="186" cy="100" r="15"/></g><path d="M76 57 a7.7 7.7 0 1 1 7.7 -8.8 a4.4 4.4 0 1 1 -5.5 2.2 M100 41 a8.0 8.0 0 1 1 8.0 -9.2 a4.6 4.6 0 1 1 -5.8 2.3 M126 35 a8.0 8.0 0 1 1 8.0 -9.2 a4.6 4.6 0 1 1 -5.8 2.3 M152 43 a8.0 8.0 0 1 1 8.0 -9.2 a4.6 4.6 0 1 1 -5.8 2.3 M172 61 a7.7 7.7 0 1 1 7.7 -8.8 a4.4 4.4 0 1 1 -5.5 2.2 " fill="none" stroke="#b44f10" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`,
    hair: `<path d="M62 104 Q62 62 120 58 Q178 62 178 104 Q164 78 120 78 Q76 78 62 104Z" fill="#f08a24"/><g fill="#f08a24" stroke="${INK}" stroke-width="3"><circle cx="69" cy="96" r="11"/><circle cx="75" cy="78" r="15"/><circle cx="91" cy="61" r="13"/><circle cx="107" cy="55" r="17"/><circle cx="128" cy="50" r="14"/><circle cx="146" cy="57" r="16"/><circle cx="163" cy="65" r="12"/><circle cx="169" cy="81" r="15"/><circle cx="173" cy="99" r="10"/></g><path d="M70 102 Q76 82 96 74 M144 74 Q164 82 170 102" fill="none" stroke="#f08a24" stroke-width="8" stroke-linecap="round"/><path d="M80 82 Q120 70 160 82" fill="none" stroke="#000" stroke-width="5" opacity=".07"/><path d="M63 92 q5 -7 11 -3 M68 74 q6 -8 13 -4 M82 60 q6 -9 14 -4 M100 52 q6 -9 14 -4 M119 50 q6 -9 14 -4 M138 54 q6 -9 14 -4 M154 64 q6 -8 13 -4 M163 80 q5 -8 12 -3 M166 96 q4 -7 10 -3 " fill="none" stroke="#ffc27a" stroke-width="2.6" stroke-linecap="round"/><g class="cowlick"><path d="M120 40 q-6 -14 4 -20 q10 -4 10 6 q0 7 -7 6 q-5 -1 -3 -6" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M120 40 q-6 -14 4 -20 q10 -4 10 6 q0 7 -7 6 q-5 -1 -3 -6" fill="none" stroke="#f08a24" stroke-width="3.5" stroke-linecap="round"/></g>`,
    extra: `<g fill="#d98552"><circle cx="80" cy="124" r="2"/><circle cx="88" cy="128" r="2"/><circle cx="84" cy="120" r="1.6"/><circle cx="152" cy="124" r="2"/><circle cx="160" cy="128" r="2"/><circle cx="156" cy="120" r="1.6"/></g>`,
    body: `<path d="M26 240 Q32 186 92 176 L148 176 Q208 186 214 240Z" fill="#ffc93c" stroke="${INK}" stroke-width="3"/><path d="M96 176 L120 196 L144 176" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M60 210 h120" stroke="#f0a92a" stroke-width="5" stroke-dasharray="6 8"/><path d="M40 232 h160" stroke="#f0a92a" stroke-width="3" stroke-dasharray="2 5"/><g><circle cx="166" cy="196" r="9" fill="#fff6c4" stroke="${INK}" stroke-width="2"/><circle cx="166" cy="196" r="4" fill="#ff9a3c"/></g><path d="M58 196 q-6 18 -2 40 M182 196 q6 18 2 40" fill="none" stroke="#e0a520" stroke-width="3"/>`,
    quirks: ["look", "✨", "🎵", "bounce", "nod", "🌼"],
  },
  2: {
    skin: "#f1c7a0", browC: "#4a2c1c", base: { brow: "neutral", eye: "open", mouth: "smile", blush: 1 },
    pool: ["neutral", "curious", "satisfied", "impressed", "thinking", "encouraging", "skeptical"],
    back: `<path d="M46 110 Q40 36 120 34 Q200 36 194 110 Q196 146 206 166 Q186 180 168 168 L72 168 Q54 180 34 166 Q44 146 46 110Z" fill="#5a3522" stroke="${INK}" stroke-width="3"/><path d="M52 120 q0 24 -8 40 M188 120 q0 24 8 40" fill="none" stroke="#7d5038" stroke-width="3.5" stroke-linecap="round"/>`,
    hair: `<path d="M56 112 Q50 42 120 40 Q190 42 184 112 Q180 84 158 70 Q138 80 104 66 Q72 80 56 112Z" fill="#5a3522" stroke="${INK}" stroke-width="3"/><path d="M104 66 Q108 52 120 42" fill="none" stroke="${INK}" stroke-width="2" opacity=".5"/><path d="M70 72 Q82 54 100 52 M132 50 Q154 52 168 70" fill="none" stroke="#8a5a40" stroke-width="4" stroke-linecap="round"/><rect x="150" y="60" width="26" height="8" rx="4" fill="#ff7a6b" stroke="${INK}" stroke-width="2"/>`,
    extra: `<path d="M86 98 l-7 -5 M84 104 l-8 -2 M154 98 l7 -5 M156 104 l8 -2" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="134" r="4.5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="180" cy="134" r="4.5" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
    glasses: `<g class="glasses"><rect x="82" y="94" width="32" height="27" rx="11" fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="3"/><rect x="126" y="94" width="32" height="27" rx="11" fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="3"/><path d="M114 104 H126" stroke="${INK}" stroke-width="3"/><path class="glare" d="M88 116 L102 98 M132 116 L146 98" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`,
    body: `<path d="M30 240 Q36 188 94 176 L146 176 Q204 188 210 240Z" fill="#2f5bff" stroke="${INK}" stroke-width="3"/><path d="M94 176 L120 226 L146 176Z" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M104 182 Q120 206 136 182" fill="none" stroke="#ffcf4d" stroke-width="2.5"/><circle cx="120" cy="197" r="4.5" fill="#ff7a6b" stroke="${INK}" stroke-width="2"/><path d="M94 176 L78 200 L96 206 L120 238 M146 176 L162 200 L144 206 L120 238" fill="#2450e6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="46" y="208" width="34" height="16" rx="3" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="63" y="220" font-size="9" font-weight="800" text-anchor="middle" fill="${INK}" font-family="sans-serif">PAT</text>`,
    quirks: ["glare", "look", "nod", "📝", "glare"],
  },
  3: {
    skin: "#e8b98f", browC: "#20203a", base: { brow: "skeptic", eye: "open", mouth: "flat", blush: 0 },
    pool: ["curious", "thinking", "skeptical", "impressed", "confused", "satisfied", "unimpressed"],
    extra: `<circle cx="60" cy="132" r="3.5" fill="#ffc93c" stroke="${INK}" stroke-width="1.5"/><circle cx="180" cy="132" r="3.5" fill="#ffc93c" stroke="${INK}" stroke-width="1.5"/>`,
    hair: `<line x1="146" y1="20" x2="100" y2="64" stroke="#ffc93c" stroke-width="6" stroke-linecap="round"/><path d="M146 20 l6 -6" stroke="#ff7a6b" stroke-width="6" stroke-linecap="round"/><circle cx="120" cy="40" r="22" fill="#20203a" stroke="${INK}" stroke-width="3"/><path d="M108 30 q10 -8 22 -2" fill="none" stroke="#4a4a70" stroke-width="3" stroke-linecap="round"/><path d="M58 106 Q56 52 120 52 Q184 52 182 106 Q164 74 120 74 Q76 74 58 106Z" fill="#20203a" stroke="${INK}" stroke-width="3"/>`,
    glasses: `<g class="glasses"><circle cx="98" cy="108" r="17" fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="3"/><circle cx="142" cy="108" r="17" fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="3"/><path d="M115 106 Q120 101 125 106" fill="none" stroke="${INK}" stroke-width="3"/><path class="glare" d="M88 118 L104 96 M132 118 L148 96" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`,
    body: `<path d="M26 240 Q32 186 92 176 L148 176 Q208 186 214 240Z" fill="#9b8cff" stroke="${INK}" stroke-width="3"/><rect x="98" y="168" width="44" height="22" rx="8" fill="#8577f0" stroke="${INK}" stroke-width="3"/><path d="M104 172 v14 M112 172 v14 M120 172 v14 M128 172 v14 M136 172 v14" stroke="${INK}" stroke-width="1.5" opacity=".5"/><path d="M96 190 L110 222 M144 190 L130 222" stroke="#2f5bff" stroke-width="3"/><rect x="106" y="218" width="28" height="22" rx="3" fill="#fff" stroke="${INK}" stroke-width="2"/><rect x="110" y="222" width="8" height="9" fill="#9b8cff"/><path d="M121 224 h9 M121 229 h7" stroke="${INK}" stroke-width="1.5"/><path d="M60 214 q14 -6 22 4 M180 214 q-14 -6 -22 4" fill="none" stroke="#7d6ee0" stroke-width="3"/>`,
    quirks: ["tilt", "❓", "✏️", "look", "glare", "💡"],
  },
  4: {
    skin: "#e9c3a6", browC: "#6f747c", base: { brow: "furrow", eye: "open", mouth: "flat", blush: 0 }, lid: 0.38,
    pool: ["unimpressed", "skeptical", "impatient", "annoyed", "tired", "sarcastic", "bored", "angry"],
    hair: `<ellipse cx="64" cy="98" rx="12" ry="20" fill="#9aa0a6" stroke="${INK}" stroke-width="3"/><ellipse cx="176" cy="98" rx="12" ry="20" fill="#9aa0a6" stroke="${INK}" stroke-width="3"/><ellipse cx="98" cy="66" rx="14" ry="6" fill="#fff" opacity=".55"/>`,
    extra: `<path d="M88 123 Q98 128 108 123 M132 123 Q142 128 152 123" fill="none" stroke="#b98d70" stroke-width="2.5"/><path d="M96 66 q12 -4 24 0 q12 4 24 0 M100 74 q10 -3 20 0 q10 3 20 0" fill="none" stroke="#c99a7c" stroke-width="2" stroke-linecap="round"/><g fill="#8b7b70" opacity=".55">${[[100,150],[108,156],[116,158],[124,158],[132,156],[140,150],[104,162],[136,162],[112,166],[128,166]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.2"/>`).join("")}</g><path class="stache" d="M94 132 Q107 121 120 128 Q133 121 146 132 Q133 139 120 133 Q107 139 94 132Z" fill="#7b7f86" stroke="${INK}" stroke-width="2.5"/>`,
    nose: `<path d="M114 106 Q104 128 120 130 Q134 128 126 106" fill="#e0ad8e" stroke="${INK}" stroke-width="2.5"/>`,
    body: `<path d="M26 240 Q32 186 92 176 L148 176 Q208 186 214 240Z" fill="#8a6a4f" stroke="${INK}" stroke-width="3"/><path d="M100 176 L120 210 L140 176Z" fill="#dfe6f3" stroke="${INK}" stroke-width="3"/><circle cx="120" cy="222" r="3.5" fill="${INK}"/><circle cx="120" cy="236" r="3.5" fill="${INK}"/><rect x="54" y="204" width="28" height="24" rx="3" fill="#7a5c43" stroke="${INK}" stroke-width="2"/><path d="M60 204 v-10 M68 204 v-12 M75 204 v-8" stroke-width="3.5" stroke-linecap="round" stroke="#e0233a"/><path d="M68 204 v-12" stroke="#2f5bff" stroke-width="3.5" stroke-linecap="round"/><path d="M40 222 q8 -4 12 4 M200 222 q-8 -4 -12 4" fill="none" stroke="#6e533c" stroke-width="3"/>`,
    prop: `<g class="mug"><rect x="176" y="194" width="34" height="40" rx="6" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M210 202 q15 0 15 13 q0 13 -15 13" fill="none" stroke="${INK}" stroke-width="3"/><text x="193" y="219" font-size="9" text-anchor="middle" font-weight="800" fill="${INK}" font-family="sans-serif">MON</text><path class="mugsteam" d="M186 186 q-5 -8 0 -14 q5 -6 0 -14 M200 186 q-5 -8 0 -14 q5 -6 0 -14" fill="none" stroke="#9aa0a6" stroke-width="2.5" stroke-linecap="round"/></g>`,
    quirks: ["sip", "💨", "⌚", "roll", "🥱", "sip", "@*sigh*"],
  },
  5: {
    skin: "#f2907f", browC: "#111", base: { brow: "angry", eye: "narrow", mouth: "smirk", blush: 0 },
    pool: ["smug", "mocking", "sarcastic", "annoyed", "angry", "furious", "rage", "bored", "disgusted", "impatient"],
    hair: `<path d="M74 66 Q58 38 70 20 Q80 46 94 56Z" fill="#7a0f1f" stroke="${INK}" stroke-width="3"/><path d="M166 66 Q182 38 170 20 Q160 46 146 56Z" fill="#7a0f1f" stroke="${INK}" stroke-width="3"/><path d="M58 102 Q60 44 120 42 Q180 44 182 102 Q172 66 142 64 L120 82 L98 64 Q68 66 58 102Z" fill="#14141f" stroke="${INK}" stroke-width="3"/><path d="M80 58 Q100 48 116 52 M126 52 Q146 48 164 60" fill="none" stroke="#4a4a66" stroke-width="3.5" stroke-linecap="round"/>`,
    extra: `<path d="M112 168 Q120 184 128 168Z" fill="#14141f"/><path d="M76 140 q6 14 18 20 M164 140 q-6 14 -18 20" fill="none" stroke="#c9645a" stroke-width="2.5" stroke-linecap="round"/><path d="M106 120 l-4 -6 M134 120 l4 -6" stroke="${INK}" stroke-width="2" opacity=".4"/>`,
    body: `<path d="M26 240 Q32 186 92 176 L148 176 Q208 186 214 240Z" fill="#151826" stroke="${INK}" stroke-width="3"/><path d="M100 176 L120 208 L140 176Z" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M115 184 L125 184 L129 230 L120 240 L111 230Z" fill="#e0233a" stroke="${INK}" stroke-width="2.5"/><path d="M92 176 L112 226 M148 176 L128 226" stroke="#2c3150" stroke-width="5"/><rect x="110" y="210" width="20" height="4" rx="2" fill="#ffcf4d" stroke="${INK}" stroke-width="1"/><path d="M60 204 h22 v6 h-22Z" fill="#e0233a" stroke="${INK}" stroke-width="1.5"/><path d="M64 204 l3 -7 l4 7 l4 -6 l3 6" fill="#e0233a" stroke="${INK}" stroke-width="1.5"/>`,
    prop: `<g class="phone"><rect x="150" y="196" width="34" height="52" rx="7" fill="#14141f" stroke="${INK}" stroke-width="3"/><rect x="155" y="202" width="24" height="36" rx="3" fill="#59b8ff"/></g>`,
    quirks: ["phone", "roll", "grawlix", "tap", "surge", "vein", "@*scoffs*", "phone"],
  },
};

function charSVG(n) {
  const c = CH[n], u = ++uid, skin = c.skin;
  const eye = (side, x) => `
    <clipPath id="e${side}${u}"><ellipse cx="${x}" cy="108" rx="11" ry="13"/></clipPath>
    <g class="eye ${side}"><ellipse cx="${x}" cy="108" rx="11" ry="13" fill="#fff"/>
      <g clip-path="url(#e${side}${u})"><g class="pupil"><circle cx="${x}" cy="110" r="6" fill="${INK}"/><circle cx="${x + 2}" cy="107" r="2" fill="#fff"/></g>
      <rect class="lid" x="${x - 12}" y="94" width="24" height="28" fill="${skin}"/></g>
      <ellipse cx="${x}" cy="108" rx="11" ry="13" fill="none" stroke="${INK}" stroke-width="2.5"/></g>
    <path class="heye ${side}" d="M${x - 10} 110 Q${x} 99 ${x + 10} 110" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  return `<svg class="char c${n}" viewBox="0 0 240 240" aria-hidden="true" style="--lidbase:${c.lid || 0}">
  <g class="bob"><g class="rig">
    <g class="act act-back"></g>
    <g class="torso">${c.body}<rect x="104" y="156" width="32" height="26" fill="${skin}" stroke="${INK}" stroke-width="3"/><path d="M105.5 158 Q120 172 134.5 158 V157.5 H105.5Z" fill="#000" opacity=".14"/></g>
    <g class="headg">
      ${c.back || ""}
      <ellipse cx="60" cy="116" rx="10" ry="13" fill="${skin}" stroke="${INK}" stroke-width="3"/><ellipse cx="180" cy="116" rx="10" ry="13" fill="${skin}" stroke="${INK}" stroke-width="3"/>
      <path d="M58 115 q5 -5 5 2 q0 7 -4 7 M182 115 q-5 -5 -5 2 q0 7 4 7" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".55"/>
      <ellipse cx="120" cy="112" rx="60" ry="64" fill="${skin}" stroke="${INK}" stroke-width="3"/><path d="M68 140 Q90 176 120 176 Q150 176 172 140 Q150 168 120 168 Q90 168 68 140Z" fill="#000" opacity=".06"/>
      <ellipse class="flush" cx="120" cy="116" rx="56" ry="58" fill="#ff2d2d"/>
      ${c.hair}${eye("l", 98)}${eye("r", 142)}
      <path class="brow l" d="M85 88 Q98 81 111 87" fill="none" stroke="${c.browC}" stroke-width="5.5" stroke-linecap="round"/>
      <path class="brow r" d="M129 87 Q142 81 155 88" fill="none" stroke="${c.browC}" stroke-width="5.5" stroke-linecap="round"/>
      ${c.nose || `<path d="M118 114 Q111 127 121 129" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`}
      <ellipse class="blush" cx="82" cy="134" rx="10" ry="6" fill="#ff7a8a"/><ellipse class="blush" cx="158" cy="134" rx="10" ry="6" fill="#ff7a8a"/>
      ${c.extra || ""}
      <g class="mouth"><path class="mfill" stroke="${INK}" stroke-width="2.5"/><path class="mline" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>
      ${c.glasses || ""}
      <g class="act act-head"></g>
    </g>
    ${c.prop || ""}
    <g class="hand"><ellipse cx="120" cy="106" rx="34" ry="24" fill="${skin}" stroke="${INK}" stroke-width="3"/><path d="M100 90 v18 M113 86 v22 M127 86 v22 M140 90 v18" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/></g>
    <g class="act act-front"></g>
  </g></g></svg>`;
}

export function avatarSVG(n) { return charSVG(n); }

// Gradient and clip ids must be unique per copy: the home page holds the same scenes, and a reference to an id
// inside a hidden section paints nothing (that is what turned the Boss's dark red wall white).
const sceneSVG = (n) => { const u = ++uid; return SCENES[n].replace(/(id="|url\(#)([\w-]+)/g, `$1$2-${u}`); };
export const ACT_COUNT = Object.values(ACTS).reduce((a, x) => a + Object.keys(x).length, 0);

export function mountAvatar(host, n, opts = {}) {
  const c = CH[n], heavy = n >= 4;
  host.innerHTML = `${opts.scene === false ? "" : `<div class="scene s${n}"><svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice">${sceneSVG(n)}</svg><div class="flash"></div></div>`}
    <div class="avbox">${charSVG(n)}<div class="fxl"></div></div>`;
  const root = host.querySelector(".char"), fxl = host.querySelector(".fxl"), scene = host.querySelector(".scene");
  const mfill = root.querySelector(".mfill"), mline = root.querySelector(".mline");
  const timers = new Set();
  const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return t; };
  let state = "idle", current = null, last = "", listenStage = 0, alive = true;
  const layers = ["back", "head", "front"].map((k) => [k, root.querySelector(".act-" + k)]);
  let acting = null, actT = null, bag = [];

  function endAct() {
    if (!acting) return;
    clearTimeout(actT); acting = null; root.dataset.act = "";
    layers.forEach(([, el]) => { el.innerHTML = ""; el.classList.remove("out"); });
  }
  /** Play a signature act by id, or a random one that fits the mood. Returns the id, or null if nothing fits. */
  function act(id, moodName) {
    const all = ACTS[n];
    if (!all[id]) {
      const fit = Object.keys(all).filter((k) => !moodName || all[k].m.includes(moodName));
      if (!fit.length) return null;
      bag = bag.length ? bag : Object.keys(all);                 // every act gets its turn before one repeats
      id = pick(fit.filter((k) => bag.includes(k)).length ? fit.filter((k) => bag.includes(k)) : fit);
    }
    bag = bag.filter((k) => k !== id);
    endAct();
    const a = all[id], before = current;
    acting = id;
    layers.forEach(([k, el]) => { el.innerHTML = a[k] || ""; });
    root.dataset.body = ""; root.dataset.act = id;
    face({ eye: a.eye, brow: a.brow, mouth: a.mouth });
    if (a.scene) later(() => sceneFx(a.scene), 300);
    later(() => { if (acting === id) layers.forEach(([, el]) => el.classList.add("out")); }, a.ms - 250);
    actT = later(() => { if (acting === id) { endAct(); face(before); } }, a.ms);
    return id;
  }

  function setMouth(m) {
    const d = MOUTHS[m] || MOUTHS.flat;
    mfill.setAttribute("d", d.fill || ""); mfill.setAttribute("fill", d.white ? "#fff" : "#5a1530");
    mline.setAttribute("d", d.line || ""); mline.setAttribute("stroke-width", d.thin ? 2 : 3.5);
  }
  function face(f) {
    current = { ...c.base, ...f };
    root.dataset.brow = current.brow; root.dataset.eye = current.eye; root.dataset.blush = current.blush ? 1 : 0;
    if (state !== "talk") setMouth(current.mouth);
  }
  function body(b) {
    if (!b || b === "none") return;
    root.dataset.body = ""; void root.getBoundingClientRect(); root.dataset.body = b;
    if (b === "slam") { sceneFx("shake"); fx("papers"); }
    const sticky = ["tilt", "lean", "lean_back", "slump", "tremble"].includes(b);
    later(() => { if (root.dataset.body === b) root.dataset.body = ""; }, sticky ? 3200 : 1400);
  }
  function sceneFx(k) {
    if (!scene) return;
    const cls = { shake: "shake", flash: "flashing", bolt: "bolting", surge: "surging" }[k];
    scene.parentElement.classList.remove(cls); void scene.offsetWidth; scene.parentElement.classList.add(cls);
    later(() => scene.parentElement.classList.remove(cls), 1200);
  }
  function float(text, x, y, cls = "") {
    const s = document.createElement("span");
    s.className = "fx " + cls + (text.length > 2 && !/\p{Extended_Pictographic}/u.test(text) ? " txt" : "");
    s.textContent = text; s.style.left = x + "%"; s.style.top = y + "%";
    s.style.setProperty("--dx", (Math.random() * 40 - 20).toFixed(0) + "px");
    fxl.appendChild(s); later(() => s.remove(), 2200);
  }
  function toggle(cls, ms) { root.classList.add(cls); later(() => root.classList.remove(cls), ms); }
  function fx(k) {
    if (!k) return;
    if (k.startsWith("@")) return float(k.slice(1), 50 + (Math.random() * 30 - 15), 2);
    switch (k) {
      case "steam": float("💨", 8, 36, "stick l"); float("💨", 86, 36, "stick r"); return;
      case "vein": return float("💢", 66, 12, "stick");
      case "sweat": return float("💧", 22, 26, "drip");
      case "flush": return toggle("flushed", 2600);
      case "papers": for (let i = 0; i < 5; i++) later(() => float("📄", 20 + Math.random() * 60, 70, "fly"), i * 90); return;
      case "grawlix": return float(pick(["#@$%!", "%&*#!", "@#!!", "$#%@&!"]), 50, 0, "curse");
      case "glare": return toggle("glaring", 700);
      case "sip": root.dataset.eye = "closed"; toggle("sipping", 1600); later(() => face(current), 1600); return;
      case "phone": root.dataset.eye = "down"; toggle("phoning", 2600); later(() => face(current), 2600); return;
      case "facepalm": return toggle("facepalm", 1500);
      case "surge": sceneFx("surge"); return;
      case "bolt": sceneFx("bolt"); return;
      case "look": root.dataset.eye = pick(["side", "side-r", "up"]); later(() => face(current), 1300); return;
      case "roll": root.dataset.eye = "roll"; later(() => face(current), 1200); return;
      case "tilt": case "nod": case "bounce": case "tap": return body(k);
      default: return float(k, 50 + (Math.random() * 40 - 20), 4);
    }
  }

  /** Show an emotion by name. Picks a random combination so repeats look different. */
  function mood(name, strong, actId) {
    endAct();
    let m = MOODS[name] ? name : pick(c.pool);
    if (!heavy && ["rage", "furious"].includes(m)) m = "annoyed";
    if (n <= 2 && ["mocking", "disgusted", "angry", "sarcastic"].includes(m)) m = "skeptical";
    const M = MOODS[m];
    face({ brow: pick(M.brow), eye: pick(M.eye), mouth: pick(M.mouth) });
    body(pick(M.body));
    let effects = pick(M.fx).filter((e) => heavy || !HEAVY.has(e));
    effects.forEach((e, i) => later(() => fx(e), i * 220));
    if (M.scene && heavy) M.scene.forEach((s) => sceneFx(s));
    // levels 4–5: extra meltdown moments
    if (heavy && (strong || chance(n === 5 ? 0.55 : 0.35))) {
      const extra = n === 5 ? ["grawlix", "slam", "surge", "bolt", "facepalm", "steam", "vein", "flush", "sweat", "@UNBELIEVABLE", "@NEXT!", "@ARE YOU KIDDING?", "🔥", "💥"]
        : ["sip", "facepalm", "vein", "steam", "@*sigh*", "⌚", "sweat", "@seriously?", "roll", "💨"];
      later(() => { const e = pick(extra); e === "slam" ? body("slam") : fx(e); }, 500);
    }
    if (n === 5 && ["angry", "furious", "rage"].includes(m)) later(() => sceneFx(pick(["surge", "bolt"])), 300);
    if (ACTS[n][actId]) later(() => act(actId), 350);
    else if (actId !== "none" && chance(0.45)) later(() => act(null, m), 700);
    last = m;
    return m;
  }

  // blinking and idle quirks
  (function blink() {
    if (!alive) return;
    later(() => { root.classList.add("blink"); later(() => root.classList.remove("blink"), 140); blink(); }, 2200 + Math.random() * 3200);
  })();
  (function quirk() {
    if (!alive) return;
    later(() => { if (state === "idle" && !acting) { if (chance(0.5)) act(); else fx(pick(c.quirks)); } quirk(); }, 5000 + Math.random() * 5000);
  })();

  let talkT = null;
  face(c.base);
  return {
    mood, act, actIds: Object.keys(ACTS[n]),
    get last() { return last; },
    talk(on) {
      state = on ? "talk" : "idle";
      root.classList.toggle("talking", on);
      clearInterval(talkT);
      if (on) { setMouth("talk"); talkT = setInterval(() => root.style.setProperty("--td", (0.1 + Math.random() * 0.14).toFixed(2) + "s"), 350); }
      else setMouth(current.mouth);
    },
    think(on) {
      state = on ? "think" : "idle";
      if (on) { face({ brow: pick(["skeptic", "furrow", "raised"]), eye: pick(["up", "side", "side-r"]), mouth: pick(["flat", "smirk", "wobble"]) }); body("tilt"); if (heavy && chance(0.4)) fx(pick(c.quirks)); }
    },
    /** While the candidate talks. p = 0..1 share of the time limit used (levels 4–5), or null. */
    listen(p) {
      if (p == null) { listenStage = 0; state = "idle"; face(c.base); return; }
      state = "listen";
      const stage = p > 0.85 ? 3 : p > 0.6 ? 2 : p > 0.3 ? 1 : 0;
      if (stage !== listenStage && heavy) { listenStage = stage; if (stage) mood(["", "impatient", "annoyed", n === 5 ? "furious" : "angry"][stage], stage === 3); }
      else if (!heavy && p === 0) { face({ eye: "open", brow: "raised", mouth: n === 1 ? "smile" : "flat" }); body("nod"); }
    },
    /** The optional camera noticed something while the candidate talks: answer with a look, not with words. */
    notice(k) {
      const r = {
        smile: { 1: ["happy", "heart_hands"], 2: ["happy"], 3: ["satisfied"], 4: ["skeptical", "stache_twitch"], 5: ["mocking"] },
        nod: { 1: ["encouraging", "thumbs_up"], 2: ["satisfied"], 3: ["satisfied"], 4: ["neutral"], 5: ["smug"] },
        gone: { 1: ["confused"], 2: ["confused"], 3: ["curious", "magnifier"], 4: ["annoyed", "check_watch"], 5: ["angry"] },
        back: { 1: ["happy", "wave"], 2: ["happy"], 3: ["happy"], 4: ["unimpressed"], 5: ["sarcastic"] },
        away: { 1: ["curious"], 2: ["curious"], 3: ["curious", "zoom_in"], 4: ["skeptical"], 5: ["impatient"] },
        slouch: { 1: ["encouraging"], 2: ["thinking"], 3: ["skeptical"], 4: ["unimpressed"], 5: ["mocking"] },
        gesture: { 1: ["excited"], 2: ["impressed"], 3: ["impressed"], 4: ["unimpressed"], 5: ["bored"] },
      }[k]?.[n];
      if (r) mood(r[0], false, r[1] || "none");
    },
    /** React to the answer just given, before the AI replies. */
    react(m) {
      if (m.interrupted) return mood(n === 5 ? "rage" : n === 4 ? "angry" : "impatient", true);
      if (heavy && m.latency > 6) return mood("impatient");
      if (heavy && m.fillers > 3) return mood(n === 5 ? "mocking" : "annoyed");
      if (!heavy && m.words > 25) return mood(n === 1 ? "happy" : "satisfied");
      return mood(pick(c.pool));
    },
    destroy() { alive = false; acting = null; timers.forEach(clearTimeout); clearInterval(talkT); host.innerHTML = ""; },
  };
}
