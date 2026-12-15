// Cartoon interviewers drawn in SVG, each with a live background scene and an emotion engine.
// An emotion = brows + eyes + mouth + body move + effects, picked at random from the mood's options,
// so the same mood rarely looks the same twice. Levels 4–5 add extra "meltdown" effects.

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
    skin: "#ffd3ad", browC: "#b4581c", base: { brow: "neutral", eye: "open", mouth: "smile", blush: 1 },
    pool: ["happy", "excited", "encouraging", "impressed", "laughing", "satisfied", "curious"],
    hair: `<g fill="#f08a24" stroke="${INK}" stroke-width="3"><circle cx="70" cy="84" r="17"/><circle cx="84" cy="62" r="19"/><circle cx="106" cy="50" r="21"/><circle cx="134" cy="50" r="21"/><circle cx="156" cy="62" r="19"/><circle cx="170" cy="84" r="17"/></g><path d="M64 92 Q120 54 176 92 Q150 70 120 72 Q90 70 64 92Z" fill="#f08a24"/>`,
    extra: `<g fill="#d98552"><circle cx="80" cy="124" r="2"/><circle cx="88" cy="128" r="2"/><circle cx="84" cy="120" r="1.6"/><circle cx="152" cy="124" r="2"/><circle cx="160" cy="128" r="2"/><circle cx="156" cy="120" r="1.6"/></g>`,
    body: `<path d="M26 240 Q32 186 92 176 L148 176 Q208 186 214 240Z" fill="#ffc93c" stroke="${INK}" stroke-width="3"/><path d="M96 176 L120 196 L144 176" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M60 210 h120" stroke="#f0a92a" stroke-width="5" stroke-dasharray="6 8"/>`,
    quirks: ["look", "✨", "🎵", "bounce", "nod", "🌼"],
  },
  2: {
    skin: "#f1c7a0", browC: "#3b2a20", base: { brow: "neutral", eye: "open", mouth: "smile", blush: 0 },
    pool: ["neutral", "curious", "satisfied", "impressed", "thinking", "encouraging", "skeptical"],
    hair: `<path d="M58 102 Q54 44 120 42 Q186 44 182 100 Q178 72 150 68 Q118 62 94 72 Q72 80 58 102Z" fill="#3b2a20" stroke="${INK}" stroke-width="3"/>`,
    glasses: `<g class="glasses"><rect x="82" y="94" width="32" height="27" rx="9" fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="3"/><rect x="126" y="94" width="32" height="27" rx="9" fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="3"/><path d="M114 104 H126 M82 102 L64 98 M158 102 L176 98" stroke="${INK}" stroke-width="3"/><path class="glare" d="M88 116 L102 98 M132 116 L146 98" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`,
    body: `<path d="M26 240 Q32 186 92 176 L148 176 Q208 186 214 240Z" fill="#2f5bff" stroke="${INK}" stroke-width="3"/><path d="M98 176 L120 214 L142 176Z" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M114 184 L126 184 L130 230 L120 240 L110 230Z" fill="#ff7a6b" stroke="${INK}" stroke-width="2.5"/><path d="M92 176 L110 220 M148 176 L130 220" stroke="${INK}" stroke-width="3"/>`,
    quirks: ["glare", "look", "nod", "📝", "glare"],
  },
  3: {
    skin: "#e8b98f", browC: "#20203a", base: { brow: "skeptic", eye: "open", mouth: "flat", blush: 0 },
    pool: ["curious", "thinking", "skeptical", "impressed", "confused", "satisfied", "unimpressed"],
    hair: `<line x1="146" y1="20" x2="100" y2="64" stroke="#ffc93c" stroke-width="6" stroke-linecap="round"/><path d="M146 20 l6 -6" stroke="#ff7a6b" stroke-width="6" stroke-linecap="round"/><circle cx="120" cy="40" r="22" fill="#20203a" stroke="${INK}" stroke-width="3"/><path d="M58 106 Q56 52 120 52 Q184 52 182 106 Q164 74 120 74 Q76 74 58 106Z" fill="#20203a" stroke="${INK}" stroke-width="3"/>`,
    glasses: `<g class="glasses"><circle cx="98" cy="108" r="17" fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="3"/><circle cx="142" cy="108" r="17" fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="3"/><path d="M115 106 Q120 101 125 106" fill="none" stroke="${INK}" stroke-width="3"/><path class="glare" d="M88 118 L104 96 M132 118 L148 96" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`,
    body: `<path d="M26 240 Q32 186 92 176 L148 176 Q208 186 214 240Z" fill="#9b8cff" stroke="${INK}" stroke-width="3"/><rect x="98" y="168" width="44" height="22" rx="8" fill="#8577f0" stroke="${INK}" stroke-width="3"/><path d="M104 172 v14 M112 172 v14 M120 172 v14 M128 172 v14 M136 172 v14" stroke="${INK}" stroke-width="1.5" opacity=".5"/>`,
    quirks: ["tilt", "❓", "✏️", "look", "glare", "💡"],
  },
  4: {
    skin: "#e9c3a6", browC: "#6f747c", base: { brow: "furrow", eye: "open", mouth: "flat", blush: 0 }, lid: 0.38,
    pool: ["unimpressed", "skeptical", "impatient", "annoyed", "tired", "sarcastic", "bored", "angry"],
    hair: `<ellipse cx="64" cy="98" rx="12" ry="20" fill="#9aa0a6" stroke="${INK}" stroke-width="3"/><ellipse cx="176" cy="98" rx="12" ry="20" fill="#9aa0a6" stroke="${INK}" stroke-width="3"/><ellipse cx="98" cy="66" rx="14" ry="6" fill="#fff" opacity=".55"/>`,
    extra: `<path d="M88 123 Q98 128 108 123 M132 123 Q142 128 152 123" fill="none" stroke="#b98d70" stroke-width="2.5"/><path d="M94 132 Q107 121 120 128 Q133 121 146 132 Q133 139 120 133 Q107 139 94 132Z" fill="#7b7f86" stroke="${INK}" stroke-width="2.5"/>`,
    nose: `<path d="M114 106 Q104 128 120 130 Q134 128 126 106" fill="#e0ad8e" stroke="${INK}" stroke-width="2.5"/>`,
    body: `<path d="M26 240 Q32 186 92 176 L148 176 Q208 186 214 240Z" fill="#8a6a4f" stroke="${INK}" stroke-width="3"/><path d="M100 176 L120 210 L140 176Z" fill="#dfe6f3" stroke="${INK}" stroke-width="3"/><circle cx="120" cy="222" r="3.5" fill="${INK}"/><circle cx="120" cy="236" r="3.5" fill="${INK}"/>`,
    prop: `<g class="mug"><rect x="176" y="194" width="34" height="40" rx="6" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M210 202 q15 0 15 13 q0 13 -15 13" fill="none" stroke="${INK}" stroke-width="3"/><text x="193" y="219" font-size="9" text-anchor="middle" font-weight="800" fill="${INK}" font-family="sans-serif">MON</text><path class="mugsteam" d="M186 186 q-5 -8 0 -14 q5 -6 0 -14 M200 186 q-5 -8 0 -14 q5 -6 0 -14" fill="none" stroke="#9aa0a6" stroke-width="2.5" stroke-linecap="round"/></g>`,
    quirks: ["sip", "💨", "⌚", "roll", "🥱", "sip", "@*sigh*"],
  },
  5: {
    skin: "#f2907f", browC: "#111", base: { brow: "angry", eye: "narrow", mouth: "smirk", blush: 0 },
    pool: ["smug", "mocking", "sarcastic", "annoyed", "angry", "furious", "rage", "bored", "disgusted", "impatient"],
    hair: `<path d="M74 66 Q58 38 70 20 Q80 46 94 56Z" fill="#7a0f1f" stroke="${INK}" stroke-width="3"/><path d="M166 66 Q182 38 170 20 Q160 46 146 56Z" fill="#7a0f1f" stroke="${INK}" stroke-width="3"/><path d="M58 102 Q60 44 120 42 Q180 44 182 102 Q172 66 142 64 L120 82 L98 64 Q68 66 58 102Z" fill="#14141f" stroke="${INK}" stroke-width="3"/>`,
    extra: `<path d="M112 168 Q120 184 128 168Z" fill="#14141f"/>`,
    body: `<path d="M26 240 Q32 186 92 176 L148 176 Q208 186 214 240Z" fill="#151826" stroke="${INK}" stroke-width="3"/><path d="M100 176 L120 208 L140 176Z" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M115 184 L125 184 L129 230 L120 240 L111 230Z" fill="#e0233a" stroke="${INK}" stroke-width="2.5"/><path d="M92 176 L112 226 M148 176 L128 226" stroke="#2c3150" stroke-width="5"/>`,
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
    <g class="torso">${c.body}<rect x="104" y="156" width="32" height="26" fill="${skin}" stroke="${INK}" stroke-width="3"/></g>
    <g class="headg">
      <ellipse cx="60" cy="116" rx="10" ry="13" fill="${skin}" stroke="${INK}" stroke-width="3"/><ellipse cx="180" cy="116" rx="10" ry="13" fill="${skin}" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="120" cy="112" rx="60" ry="64" fill="${skin}" stroke="${INK}" stroke-width="3"/>
      <ellipse class="flush" cx="120" cy="116" rx="56" ry="58" fill="#ff2d2d"/>
      ${c.hair}${eye("l", 98)}${eye("r", 142)}
      <path class="brow l" d="M85 88 Q98 81 111 87" fill="none" stroke="${c.browC}" stroke-width="5.5" stroke-linecap="round"/>
      <path class="brow r" d="M129 87 Q142 81 155 88" fill="none" stroke="${c.browC}" stroke-width="5.5" stroke-linecap="round"/>
      ${c.nose || `<path d="M118 114 Q111 127 121 129" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`}
      <ellipse class="blush" cx="82" cy="134" rx="10" ry="6" fill="#ff7a8a"/><ellipse class="blush" cx="158" cy="134" rx="10" ry="6" fill="#ff7a8a"/>
      ${c.extra || ""}
      <g class="mouth"><path class="mfill" stroke="${INK}" stroke-width="2.5"/><path class="mline" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>
      ${c.glasses || ""}
    </g>
    ${c.prop || ""}
    <g class="hand"><ellipse cx="120" cy="106" rx="34" ry="24" fill="${skin}" stroke="${INK}" stroke-width="3"/><path d="M100 90 v18 M113 86 v22 M127 86 v22 M140 90 v18" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/></g>
  </g></g></svg>`;
}

/* ---------- background scenes (800x500) ---------- */
const SCENES = {
  1: `<defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4ff"/><stop offset="1" stop-color="#e8f5ff"/></linearGradient></defs>
    <rect width="800" height="500" fill="url(#g1)"/>
    <g class="sunrays">${Array.from({ length: 12 }, (_, i) => `<rect x="646" y="20" width="8" height="34" rx="4" fill="#ffd23f" transform="rotate(${i * 30} 650 110)"/>`).join("")}</g>
    <circle cx="650" cy="110" r="44" fill="#ffd23f"/><circle cx="636" cy="104" r="4" fill="#0b1a4a"/><circle cx="662" cy="104" r="4" fill="#0b1a4a"/><path d="M636 120 Q650 132 664 120" fill="none" stroke="#0b1a4a" stroke-width="4" stroke-linecap="round"/>
    <g class="cloud k1" fill="#fff"><ellipse cx="160" cy="90" rx="50" ry="22"/><ellipse cx="200" cy="80" rx="36" ry="26"/><ellipse cx="128" cy="96" rx="30" ry="16"/></g>
    <g class="cloud k2" fill="#fff" opacity=".85"><ellipse cx="420" cy="60" rx="40" ry="16"/><ellipse cx="450" cy="52" rx="28" ry="20"/></g>
    <g class="birds" fill="none" stroke="#0b1a4a" stroke-width="3" stroke-linecap="round"><path d="M300 150 q8 -8 16 0 q8 -8 16 0"/><path d="M340 130 q6 -6 12 0 q6 -6 12 0"/></g>
    <path d="M0 360 Q200 290 400 350 T800 330 V500 H0Z" fill="#8fe0a8"/><path d="M0 410 Q250 350 520 410 T800 400 V500H0Z" fill="#4cc27a"/>
    <g class="bunting"><path d="M0 40 Q200 100 400 40" fill="none" stroke="#0b1a4a" stroke-width="2"/>${[40, 100, 160, 220, 280, 340].map((x, i) => `<path d="M${x} ${40 + Math.sin((x / 400) * Math.PI) * 56} l14 26 l14 -26Z" fill="${["#ff7a6b", "#ffc93c", "#2f5bff", "#3ddc97", "#9b8cff", "#ff7a6b"][i]}"/>`).join("")}</g>
    ${[60, 140, 690, 750].map((x, i) => `<g class="flower" style="animation-delay:${-i * 0.7}s"><path d="M${x} 470 V430" stroke="#2d9d5c" stroke-width="4"/><g fill="${["#ff7a6b", "#ffc93c", "#9b8cff", "#fff"][i]}"><circle cx="${x - 8}" cy="424" r="8"/><circle cx="${x + 8}" cy="424" r="8"/><circle cx="${x}" cy="416" r="8"/><circle cx="${x}" cy="432" r="8"/></g><circle cx="${x}" cy="424" r="6" fill="#ffd23f"/></g>`).join("")}`,
  2: `<defs><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ec5ff"/><stop offset="1" stop-color="#e3eeff"/></linearGradient><clipPath id="w2"><rect x="470" y="60" width="280" height="240" rx="8"/></clipPath></defs>
    <rect width="800" height="500" fill="#e9eefb"/><rect y="0" width="800" height="18" fill="#d7e0f7"/>
    <g clip-path="url(#w2)"><rect x="470" y="60" width="280" height="240" fill="url(#g2)"/>
      <g fill="#5d7bd6">${[[480, 180, 40, 120], [525, 140, 34, 160], [565, 200, 48, 100], [618, 120, 30, 180], [654, 170, 44, 130], [704, 150, 40, 150]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join("")}</g>
      <g fill="#fff" opacity=".7">${Array.from({ length: 24 }, (_, i) => `<rect x="${486 + (i % 6) * 40}" y="${196 + Math.floor(i / 6) * 22}" width="6" height="8"/>`).join("")}</g>
      <g class="plane"><path d="M470 100 l30 -4 l8 -8 l4 0 l-4 10 l14 -2 l4 -4 l3 0 l-2 6 z" fill="#fff"/></g></g>
    <rect x="470" y="60" width="280" height="240" rx="8" fill="none" stroke="#b7c6ea" stroke-width="10"/><path d="M610 60 V300 M470 180 H750" stroke="#b7c6ea" stroke-width="6"/>
    <rect x="40" y="70" width="190" height="260" rx="8" fill="#c9d6f3"/>${[0, 1, 2].map((r) => `<rect x="40" y="${150 + r * 86}" width="190" height="8" fill="#9fb2e3"/>`).join("")}
    ${Array.from({ length: 18 }, (_, i) => { const r = Math.floor(i / 6), k = i % 6; return `<rect x="${52 + k * 28}" y="${92 + r * 86}" width="20" height="${52 + (k % 3) * 6}" rx="3" fill="${["#2f5bff", "#ff7a6b", "#ffc93c", "#3ddc97", "#9b8cff", "#0b1a4a"][(i * 5) % 6]}" transform="rotate(${k === 5 ? 12 : 0} ${62 + k * 28} 150)"/>`; }).join("")}
    <circle cx="330" cy="110" r="44" fill="#fff" stroke="#0b1a4a" stroke-width="5"/><g class="minute"><rect x="327" y="76" width="6" height="36" rx="3" fill="#0b1a4a"/></g><rect x="327" y="92" width="6" height="22" rx="3" fill="#ff7a6b" transform="rotate(60 330 110)"/><circle cx="330" cy="110" r="5" fill="#0b1a4a"/>
    <g class="plant"><path d="M720 440 q-30 -60 -10 -110 M720 440 q10 -70 40 -100 M720 440 q-50 -30 -70 -70 M720 440 q50 -30 70 -60" fill="none" stroke="#2d9d5c" stroke-width="10" stroke-linecap="round"/></g><path d="M690 430 h60 l-8 60 h-44z" fill="#ff7a6b"/>
    <rect y="440" width="800" height="60" fill="#c3cff0"/>`,
  3: `<rect width="800" height="500" fill="#efeaff"/>
    <rect x="70" y="50" width="660" height="290" rx="14" fill="#fff" stroke="#c8bff5" stroke-width="8"/>
    <path class="chart" d="M110 300 L180 250 L240 270 L310 190 L370 210 L440 130 L500 160 L560 90" fill="none" stroke="#2f5bff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M110 310 H580 M110 80 V310" stroke="#0b1a4a" stroke-width="3"/>
    <g font-family="Georgia,serif" font-style="italic" fill="#6c5ce7" font-size="28"><text x="600" y="110">E = mc²</text><text x="610" y="170">√x + π</text><text x="600" y="230">∑ n²</text><text x="620" y="290" fill="#ff7a6b">why?</text></g>
    ${[[96, 360, "#ffe27a", -6], [180, 372, "#ffb3c1", 5], [262, 362, "#a8d8ff", -3]].map(([x, y, c, r]) => `<rect x="${x}" y="${y}" width="66" height="60" fill="${c}" transform="rotate(${r} ${x + 33} ${y + 30})"/>`).join("")}
    <g class="qs" font-family="sans-serif" font-weight="800" fill="#9b8cff">${[[640, 420], [700, 380], [740, 450], [40, 250]].map(([x, y], i) => `<text x="${x}" y="${y}" font-size="${30 + i * 6}" style="animation-delay:${-i * 1.3}s">?</text>`).join("")}</g>
    <g class="lamp"><path d="M560 0 V40" stroke="#0b1a4a" stroke-width="4"/><path d="M530 70 L590 70 L575 40 L545 40Z" fill="#0b1a4a"/><path class="cone" d="M530 70 L590 70 L680 340 L440 340Z" fill="#fff6c2" opacity=".35"/></g>
    <rect y="440" width="800" height="60" fill="#d9d1fb"/>`,
  4: `<defs><linearGradient id="g4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c2c9d6"/><stop offset="1" stop-color="#9da7b8"/></linearGradient><clipPath id="w4"><rect x="480" y="70" width="250" height="230"/></clipPath></defs>
    <rect width="800" height="500" fill="url(#g4)"/>
    <g class="flicker"><rect x="250" y="10" width="300" height="16" rx="8" fill="#f5f7e6"/><path d="M250 26 L170 200 L630 200 L550 26Z" fill="#f5f7e6" opacity=".18"/></g>
    <g clip-path="url(#w4)"><rect x="480" y="70" width="250" height="230" fill="#5a6577"/><g class="rain" stroke="#c7d2e6" stroke-width="2" stroke-dasharray="14 22">${Array.from({ length: 14 }, (_, i) => `<path d="M${490 + i * 18} 40 L${480 + i * 18} 320"/>`).join("")}</g>
      <g fill="#8b95a8">${Array.from({ length: 10 }, (_, i) => `<rect x="480" y="${74 + i * 23}" width="250" height="9"/>`).join("")}</g></g>
    <rect x="480" y="70" width="250" height="230" fill="none" stroke="#6f7a8d" stroke-width="8"/>
    <circle cx="140" cy="100" r="40" fill="#eef1f6" stroke="#3a4255" stroke-width="5"/><g class="tick"><rect x="137" y="68" width="6" height="34" rx="3" fill="#3a4255"/></g><circle cx="140" cy="100" r="4" fill="#3a4255"/>
    <rect x="250" y="250" width="90" height="100" fill="#fff" stroke="#3a4255" stroke-width="3"/><rect x="250" y="250" width="90" height="24" fill="#e0233a"/><text x="295" y="268" font-size="16" font-weight="800" text-anchor="middle" fill="#fff" font-family="sans-serif">MON</text><path d="M266 290 L324 340 M324 290 L266 340" stroke="#e0233a" stroke-width="6" stroke-linecap="round"/>
    <g class="papers">${Array.from({ length: 8 }, (_, i) => `<rect x="${30 + (i % 2) * 4}" y="${420 - i * 12}" width="110" height="12" fill="#f4f4ef" stroke="#9aa0a6" transform="rotate(${(i % 3) - 1} 85 ${420 - i * 12})"/>`).join("")}</g>
    <path d="M700 440 q-4 -60 -30 -70 M700 440 q10 -50 40 -40" fill="none" stroke="#7d8b5e" stroke-width="7" stroke-linecap="round"/><path d="M675 430 h50 l-6 50 h-38z" fill="#8a6a4f"/>
    <rect y="440" width="800" height="60" fill="#7f889a"/><circle cx="420" cy="470" r="16" fill="none" stroke="#6a5240" stroke-width="3" opacity=".6"/>`,
  5: `<defs><linearGradient id="g5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c0409"/><stop offset="1" stop-color="#5c0b19"/></linearGradient><clipPath id="w5"><rect x="490" y="50" width="250" height="220"/></clipPath></defs>
    <rect width="800" height="500" fill="url(#g5)"/>
    <g clip-path="url(#w5)"><rect x="490" y="50" width="250" height="220" fill="#12051f"/>
      <g fill="#2b0f3a">${[[500, 160, 40, 110], [545, 120, 30, 150], [580, 180, 50, 90], [636, 110, 34, 160], [676, 150, 54, 120]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join("")}</g>
      <path class="bolt" d="M640 50 L610 130 L636 130 L600 220 L670 110 L642 110 L668 50Z" fill="#ffe86b"/></g>
    <rect x="490" y="50" width="250" height="220" fill="none" stroke="#3a0a14" stroke-width="10"/>
    <g transform="rotate(-6 140 120)"><rect x="70" y="60" width="150" height="120" fill="#2a0a12" stroke="#d4a72c" stroke-width="8"/><text x="145" y="118" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="34" fill="#ffcf4d">#1</text><text x="145" y="152" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="22" fill="#ffcf4d">BOSS</text></g>
    <text class="neon" x="400" y="40" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="26" fill="#ff3b6b" letter-spacing="4">NO EXCUSES</text>
    <g class="lava"><rect x="700" y="300" width="40" height="110" rx="18" fill="#3a0a14" stroke="#d4a72c" stroke-width="4"/><circle class="blob b1" cx="720" cy="390" r="10" fill="#ff7a2e"/><circle class="blob b2" cx="716" cy="360" r="7" fill="#ffb02e"/></g>
    <g class="embers" fill="#ffb02e">${Array.from({ length: 10 }, (_, i) => `<circle cx="${40 + i * 78}" cy="470" r="${2 + (i % 3)}" style="animation-delay:${-i * 0.6}s"/>`).join("")}</g>
    <g class="flames"><path class="fl f1" d="M0 500 V430 Q40 380 60 430 Q80 360 120 420 Q150 370 170 430 Q200 350 240 420 Q270 380 290 430 Q330 360 360 425 Q390 380 410 430 Q450 350 480 420 Q510 380 530 430 Q570 360 600 425 Q630 380 650 430 Q690 350 720 420 Q750 380 770 430 Q790 400 800 420 V500Z" fill="#ff4d1f"/>
    <path class="fl f2" d="M0 500 V455 Q30 420 50 455 Q80 410 110 450 Q140 415 170 455 Q200 410 230 450 Q260 420 290 455 Q320 410 350 450 Q380 420 410 455 Q440 410 470 450 Q500 420 530 455 Q560 410 590 450 Q620 420 650 455 Q680 410 710 450 Q740 420 770 455 Q790 430 800 450 V500Z" fill="#ffb02e"/></g>`,
};

/* ---------- controller ---------- */
export function avatarSVG(n) { return charSVG(n); }

export function mountAvatar(host, n, opts = {}) {
  const c = CH[n], heavy = n >= 4;
  host.innerHTML = `${opts.scene === false ? "" : `<div class="scene s${n}"><svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice">${SCENES[n]}</svg><div class="flash"></div></div>`}
    <div class="avbox">${charSVG(n)}<div class="fxl"></div></div>`;
  const root = host.querySelector(".char"), fxl = host.querySelector(".fxl"), scene = host.querySelector(".scene");
  const mfill = root.querySelector(".mfill"), mline = root.querySelector(".mline");
  const timers = new Set();
  const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return t; };
  let state = "idle", current = null, last = "", listenStage = 0, alive = true;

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
  function mood(name, strong) {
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
    later(() => { if (state === "idle") fx(pick(c.quirks)); quirk(); }, 5000 + Math.random() * 5000);
  })();

  let talkT = null;
  face(c.base);
  return {
    mood,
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
    /** React to the answer just given, before the AI replies. */
    react(m) {
      if (m.interrupted) return mood(n === 5 ? "rage" : n === 4 ? "angry" : "impatient", true);
      if (heavy && m.latency > 6) return mood("impatient");
      if (heavy && m.fillers > 3) return mood(n === 5 ? "mocking" : "annoyed");
      if (!heavy && m.words > 25) return mood(n === 1 ? "happy" : "satisfied");
      return mood(pick(c.pool));
    },
    destroy() { alive = false; timers.forEach(clearTimeout); clearInterval(talkT); host.innerHTML = ""; },
  };
}
