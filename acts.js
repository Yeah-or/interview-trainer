// Signature acts: 10 per interviewer, each with its own props, movement and facial expression.
// An act = { m: moods it fits, ms: length, eye/brow/mouth: the face while it plays, back/head/front: SVG layers }.
// back sits behind the body, head moves with the head, front covers everything. Movement comes from the small
// "a-*" animation classes in acts.css plus a rule per act ([data-act="..."]) when the body itself moves.
// The ids are listed for the AI in lib/core.js (ACTS), so it can pick one for a line.

const INK = "#0b1a4a";
const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const s2 = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const g = (cls, inner, style = "") => `<g class="${cls}"${style ? ` style="${style}"` : ""}>${inner}</g>`;
const txt = (x, y, size, fill, s, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" text-anchor="middle" fill="${fill}" font-family="sans-serif" ${extra}>${s}</text>`;

const SLEEVE = { 1: "#ffc93c", 2: "#2f5bff", 3: "#9b8cff", 4: "#8a6a4f", 5: "#151826" };
const SKIN = { 1: "#ffd3ad", 2: "#f1c7a0", 3: "#e8b98f", 4: "#e9c3a6", 5: "#f2907f" };
// an arm along path d, ending in a fist at x, y
const arm = (n, d, x, y, r = 13) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="28" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${SLEEVE[n]}" stroke-width="22" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${r}" fill="${SKIN[n]}" ${S}/>`;
// an open palm with four fingers and a thumb
const palm = (n, x, y, k = 1) => `<g fill="${SKIN[n]}" ${S}>${range(4, (i) => `<rect x="${x - 14 * k + i * 7.4 * k}" y="${y - (27 + (i === 1 || i === 2 ? 4 : 0)) * k}" width="${6.6 * k}" height="${24 * k}" rx="${3.3 * k}"/>`)}<rect x="${x + 11 * k}" y="${y - 10 * k}" width="${14 * k}" height="${8 * k}" rx="${4 * k}"/><rect x="${x - 15 * k}" y="${y - 10 * k}" width="${30 * k}" height="${26 * k}" rx="${9 * k}"/></g>`;
const star = (x, y, r, fill, extra = "") => `<path d="${range(10, (i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return `${i ? "L" : "M"}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)} `; })}Z" fill="${fill}" ${extra}/>`;
const heart = (x, y, k, fill) => `<path d="M${x} ${y + 12 * k} C${x - 26 * k} ${y - 4 * k} ${x - 12 * k} ${y - 22 * k} ${x} ${y - 8 * k} C${x + 12 * k} ${y - 22 * k} ${x + 26 * k} ${y - 4 * k} ${x} ${y + 12 * k}Z" fill="${fill}" ${s2}/>`;
const flame = (x, y, w, h, fill) => `<path d="M${x - w} ${y} Q${x - w * 1.1} ${y - h * 0.5} ${x - w * 0.2} ${y - h} Q${x} ${y - h * 0.6} ${x + w * 0.45} ${y - h * 0.8} Q${x + w * 1.2} ${y - h * 0.4} ${x + w} ${y}Z" fill="${fill}"/>`;
const gear = (x, y, r, fill) => `${range(8, (i) => { const a = (i * Math.PI) / 4; return `<circle cx="${(x + Math.cos(a) * r).toFixed(1)}" cy="${(y + Math.sin(a) * r).toFixed(1)}" r="${r * 0.27}" fill="${fill}" ${s2}/>`; })}<circle cx="${x}" cy="${y}" r="${r * 0.92}" fill="${fill}" ${s2}/><circle cx="${x}" cy="${y}" r="${r * 0.35}" fill="#fff" ${s2}/>`;
const CONF = ["#ff7a6b", "#2f5bff", "#3ddc97", "#9b8cff", "#ffc93c", "#ff6b9d"];

export const ACTS = {
  /* ---------- Sunny Sam ---------- */
  1: {
    wave: { m: ["happy", "neutral"], ms: 2600, eye: "happy", brow: "raised", mouth: "grin",
      front: g("a-up", g("a-wave o-b", arm(1, "M200 232 Q226 190 206 138", 206, 132, 11) + palm(1, 206, 128))) },
    confetti: { m: ["excited", "impressed"], ms: 2800, eye: "wide", brow: "raised", mouth: "grin",
      front: g("a-up", arm(1, "M36 236 Q22 206 44 184", 46, 180) + `<path d="M38 176 L64 150 L70 180Z" fill="#9b8cff" ${S}/><path d="M46 172 l14 8 M54 162 l14 10" stroke="#ffc93c" stroke-width="4"/>`)
        + range(22, (i) => `<rect class="a-burst" style="--bx:${20 + (i * 47) % 150}px;--by:${-30 - (i * 31) % 130}px;--d:${0.35 + (i % 5) * 0.05}s" x="66" y="156" width="8" height="5" rx="1" fill="${CONF[i % 6]}"/>`) },
    high_five: { m: ["impressed", "satisfied", "encouraging"], ms: 2200, eye: "happy", brow: "raised", mouth: "grin",
      front: g("a-slap", palm(1, 120, 150, 2.6)) + g("a-pop", star(54, 70, 18, "#ffc93c", s2) + star(188, 60, 14, "#ff7a6b", s2), "--d:.75s") },
    heart_hands: { m: ["encouraging", "happy"], ms: 2800, eye: "happy", brow: "sad", mouth: "smile",
      front: g("a-up", arm(1, "M40 240 Q52 214 92 208", 98, 204, 12) + arm(1, "M200 240 Q188 214 148 208", 142, 204, 12)) + g("a-beat", heart(120, 198, 1.5, "#ff5d7a"), "--d:.35s") + g("a-rise", heart(86, 150, 0.6, "#ff9bb0"), "--d:.8s") + g("a-rise", heart(160, 146, 0.7, "#ff9bb0"), "--d:1.2s") },
    sunglasses: { m: ["satisfied", "excited"], ms: 3000, eye: "open", brow: "raised", mouth: "smirk",
      head: g("a-drop", `<path d="M76 96 H164 V104 Q164 124 144 124 Q128 124 124 106 H116 Q112 124 96 124 Q76 124 76 104Z" fill="#14141f" ${S}/><path d="M84 102 l14 0 M130 102 l14 0" stroke="#7cc8ff" stroke-width="4" stroke-linecap="round"/>`) + g("a-twk", star(164, 92, 11, "#fff", s2), "--d:.9s") },
    star_eyes: { m: ["excited", "impressed"], ms: 2600, eye: "wide", brow: "raised", mouth: "o",
      head: g("a-spinpop", star(98, 108, 17, "#ffd23f", s2)) + g("a-spinpop", star(142, 108, 17, "#ffd23f", s2)) },
    dance: { m: ["laughing", "excited", "happy"], ms: 3200, eye: "happy", brow: "raised", mouth: "grin",
      front: g("a-shake", `<path d="M40 190 l0 -26" ${S}/><ellipse cx="40" cy="154" rx="13" ry="16" fill="#ff7a6b" ${S}/><path d="M28 152 q12 6 24 0" stroke="#fff" stroke-width="3" fill="none"/>` + arm(1, "M44 238 Q28 214 40 194", 40, 192)) + g("a-shake", `<path d="M200 190 l0 -26" ${S}/><ellipse cx="200" cy="154" rx="13" ry="16" fill="#3ddc97" ${S}/><path d="M188 152 q12 6 24 0" stroke="#fff" stroke-width="3" fill="none"/>` + arm(1, "M196 238 Q212 214 200 194", 200, 192), "--d:-.14s") + g("a-rise", txt(70, 60, 26, "#2f5bff", "♪"), "--d:.2s") + g("a-rise", txt(176, 50, 30, "#ff7a6b", "♫"), "--d:.9s") },
    thumbs_up: { m: ["satisfied", "encouraging", "impressed"], ms: 2400, eye: "open", brow: "raised", mouth: "grin",
      front: [60, 180].map((x, i) => g("a-up", arm(1, `M${x} 246 V206`, x, 196, 16) + `<rect x="${x - 6}" y="160" width="13" height="30" rx="6.5" fill="${SKIN[1]}" ${S}/><path d="M${x - 8} 194 h12 M${x - 8} 201 h12" ${s2}/>`, `--d:${i * 0.15}s`)).join("") },
    puppy: { m: ["laughing", "happy", "curious"], ms: 3400, eye: "side", brow: "raised", mouth: "smile",
      front: g("a-peek", `<path d="M150 246 Q150 196 184 196 Q218 196 218 246Z" fill="#e0a35c" ${S}/><circle cx="184" cy="184" r="26" fill="#f0bd7c" ${S}/><path class="a-flap" d="M162 170 q-18 4 -14 32 q14 2 18 -18Z" fill="#b87433" ${S}/><path class="a-flap" d="M206 170 q18 4 14 32 q-14 2 -18 -18Z" fill="#b87433" ${S}/><circle cx="175" cy="180" r="3.5" fill="${INK}"/><circle cx="193" cy="180" r="3.5" fill="${INK}"/><ellipse cx="184" cy="190" rx="6" ry="4" fill="${INK}"/><path d="M184 194 v4" ${s2}/><path class="a-pant" d="M178 198 h12 v8 q0 7 -6 7 q-6 0 -6 -7Z" fill="#ff7a8a" ${s2}/>`) },
    flower_hair: { m: ["curious", "neutral", "happy"], ms: 3400, eye: "up", brow: "raised", mouth: "o",
      head: g("a-grow o-b", `<path d="M96 46 Q90 22 98 2" fill="none" stroke="#2d9d5c" stroke-width="6" stroke-linecap="round"/><path d="M94 26 q-16 -2 -18 -14 q16 -2 18 14" fill="#3fbf6f" ${s2}/>${range(8, (i) => { const a = (i * Math.PI) / 4; return `<circle cx="${(98 + Math.cos(a) * 15).toFixed(1)}" cy="${(-8 + Math.sin(a) * 15).toFixed(1)}" r="8" fill="#ffd23f" ${s2}/>`; })}<circle cx="98" cy="-8" r="11" fill="#9a5a2c" ${s2}/><path d="M94 -8 q4 4 8 0" stroke="#fff" stroke-width="2" fill="none"/>`) },
  },

  /* ---------- Polite Pat ---------- */
  2: {
    take_notes: { m: ["neutral", "curious", "thinking"], ms: 3200, eye: "down", brow: "neutral", mouth: "flat",
      front: g("a-up", `<rect x="66" y="188" width="76" height="56" rx="4" fill="#fff" ${S}/><path d="M74 188 v-5 M86 188 v-5 M98 188 v-5 M110 188 v-5 M122 188 v-5 M134 188 v-5" ${s2}/><path class="a-draw" d="M76 202 h54 M76 213 h46 M76 224 h54" stroke="#2f5bff" stroke-width="3" fill="none" stroke-linecap="round"/>` + g("a-write", arm(2, "M206 244 Q186 224 150 220", 146, 216, 12) + `<path d="M146 214 L124 194" stroke="#ff7a6b" stroke-width="6" stroke-linecap="round"/>`)) },
    push_glasses: { m: ["thinking", "skeptical", "curious"], ms: 2000, eye: "narrow", brow: "skeptic", mouth: "flat",
      front: g("a-up", arm(2, "M196 240 Q190 170 140 124", 134, 122, 12) + `<rect x="115" y="104" width="10" height="26" rx="5" fill="${SKIN[2]}" ${S}/>`) + g("a-twk", star(88, 98, 12, "#fff", s2), "--d:.7s") },
    tea: { m: ["satisfied", "neutral"], ms: 3000, eye: "closed", brow: "raised", mouth: "smile",
      front: g("a-sip", arm(2, "M198 246 Q190 206 158 188", 152, 182, 12) + `<path d="M112 158 h44 q0 30 -22 30 q-22 0 -22 -30Z" fill="#fff" ${S}/><path d="M156 164 q12 0 10 10 q-2 8 -14 6" fill="none" ${S}/><path d="M118 168 q16 8 32 0" stroke="#ff7a6b" stroke-width="3" fill="none"/><path d="M164 180 l12 -10" stroke="${SKIN[2]}" stroke-width="6" stroke-linecap="round"/>`) + g("a-rise", `<path d="M124 150 q-5 -8 0 -14 q5 -6 0 -14 M142 150 q-5 -8 0 -14 q5 -6 0 -14" fill="none" stroke="#9aa0a6" stroke-width="3" stroke-linecap="round"/>`, "--d:.6s") },
    checklist: { m: ["satisfied", "impressed"], ms: 3000, eye: "down", brow: "raised", mouth: "smile",
      front: g("a-up", `<rect x="70" y="170" width="100" height="76" rx="6" fill="#b4895f" ${S}/><rect x="78" y="180" width="84" height="66" fill="#fff" ${s2}/><rect x="104" y="162" width="32" height="14" rx="4" fill="#9aa0a6" ${s2}/>${range(3, (i) => `<rect x="86" y="${188 + i * 18}" width="12" height="12" rx="2" fill="none" ${s2}/><path d="M106 ${194 + i * 18} h46" stroke="#c3cff0" stroke-width="5" stroke-linecap="round"/>`)}`) + range(3, (i) => g("a-pop", `<path d="M86 ${193 + i * 18} l5 6 l11 -14" fill="none" stroke="#12a150" stroke-width="5" stroke-linecap="round"/>`, `--d:${0.7 + i * 0.5}s`)) },
    golf_clap: { m: ["impressed", "encouraging"], ms: 2600, eye: "happy", brow: "raised", mouth: "smile",
      front: g("a-up", g("a-clapl", arm(2, "M44 244 Q56 220 92 210", 96, 206, 15)) + g("a-clapr", arm(2, "M196 244 Q184 220 148 210", 144, 206, 15))) + g("a-twk", `<path d="M120 182 v-14 M102 188 l-8 -10 M138 188 l8 -10" stroke="#ffc93c" stroke-width="4" stroke-linecap="round"/>`, "--d:.4s") },
    fix_collar: { m: ["neutral", "skeptical"], ms: 2400, eye: "down", brow: "neutral", mouth: "flat",
      front: g("a-up", g("a-jig", arm(2, "M196 244 Q180 214 134 196", 130, 194, 12) + arm(2, "M48 244 Q62 226 108 212", 112, 210, 12))) },
    sticky_note: { m: ["curious", "encouraging", "satisfied"], ms: 2800, eye: "open", brow: "raised", mouth: "smile",
      front: g("a-stick", `<path d="M150 26 L226 20 L230 92 L212 104 L156 102Z" fill="#ffe27a" ${S}/><path d="M212 104 L210 88 L230 92Z" fill="#e0b93c" ${s2}/>${star(190, 60, 20, "#ff7a6b", s2)}<rect x="174" y="14" width="30" height="12" fill="#fff" opacity=".75"/>`) },
    tidy_papers: { m: ["neutral", "thinking"], ms: 2600, eye: "down", brow: "neutral", mouth: "flat",
      front: g("a-tapdown", `<rect x="76" y="168" width="88" height="66" rx="2" fill="#dbe3f7" ${s2}/><rect x="72" y="172" width="90" height="66" rx="2" fill="#fff" ${S}/><path d="M84 188 h64 M84 200 h52 M84 212 h64" stroke="#9fb1e6" stroke-width="4" stroke-linecap="round"/>` + arm(2, "M36 246 Q40 224 64 214", 68, 210, 12) + arm(2, "M204 246 Q200 224 174 214", 168, 210, 12)) },
    phone_oops: { m: ["shocked", "confused"], ms: 3000, eye: "side-r", brow: "sad", mouth: "wobble",
      front: g("a-up", g("a-buzz", `<rect x="176" y="168" width="34" height="58" rx="7" fill="#14141f" ${S}/><rect x="181" y="175" width="24" height="42" rx="3" fill="#3ddc97"/><path d="M186 198 q8 -12 14 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`) + arm(2, "M208 250 V236", 198, 228, 12)) + g("a-twk", `<path d="M168 180 q-8 14 0 28 M218 180 q8 14 0 28" fill="none" stroke="#ff7a6b" stroke-width="4" stroke-linecap="round"/>`) },
    stamp_ok: { m: ["satisfied", "impressed"], ms: 2600, eye: "open", brow: "neutral", mouth: "smirk",
      front: g("a-up", `<path d="M66 208 L174 208 L186 246 L54 246Z" fill="#fff" ${S}/>`) + g("a-stampmark", `<circle cx="120" cy="228" r="15" fill="none" stroke="#12a150" stroke-width="4"/>${txt(120, 234, 15, "#12a150", "OK")}`) + g("a-stamp", arm(2, "M206 238 Q196 190 136 176", 126, 174, 13) + `<rect x="112" y="178" width="16" height="22" fill="#b4895f" ${S}/><rect x="102" y="198" width="36" height="12" rx="3" fill="#7a5a3e" ${S}/>`) },
  },

  /* ---------- Curious Kim ---------- */
  3: {
    magnifier: { m: ["curious", "skeptical"], ms: 3000, eye: "narrow", brow: "skeptic", mouth: "o",
      front: g("a-up", g("a-scan", `<path d="M166 136 L196 176" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M166 136 L196 176" stroke="#ff7a6b" stroke-width="8" stroke-linecap="round"/><circle cx="142" cy="108" r="36" fill="#dff1ff" ${S} stroke-width="6"/><ellipse cx="142" cy="108" rx="26" ry="28" fill="#fff" ${s2}/><circle class="a-look" cx="142" cy="110" r="14" fill="${INK}"/><circle cx="147" cy="103" r="5" fill="#fff"/><path d="M118 92 q8 -14 22 -16" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>` + arm(3, "M214 246 Q224 212 200 186", 198, 182, 12))) },
    lightbulb: { m: ["impressed", "curious", "satisfied"], ms: 2800, eye: "up", brow: "raised", mouth: "grin",
      front: g("a-drop", `<circle class="a-glow" cx="120" cy="-6" r="34" fill="#ffe86b" opacity=".6"/><path d="M104 -6 a16 16 0 1 1 32 0 q0 9 -8 16 h-16 q-8 -7 -8 -16Z" fill="#ffe86b" ${S}/><rect x="111" y="10" width="18" height="10" rx="3" fill="#9aa0a6" ${s2}/><path d="M114 -4 l4 6 l4 -6 l4 6" fill="none" stroke="#e08a00" stroke-width="2.5"/>`) + g("a-twk", `<path d="M78 -10 h-12 M162 -10 h12 M90 -36 l-8 -8 M150 -36 l8 -8" stroke="#ffb02e" stroke-width="5" stroke-linecap="round"/>`, "--d:.6s") },
    formulas: { m: ["thinking", "confused"], ms: 3600, eye: "up", brow: "furrow", mouth: "flat",
      front: ["x²", "π", "∑", "√", "∞"].map((f, i) => g("a-orbit", txt(120, 40, 26, ["#6c5ce7", "#ff7a6b", "#2f5bff", "#12a150", "#e08a00"][i], f, `stroke="#fff" stroke-width="5" paint-order="stroke"`), `--d:${-i * 0.72}s`)).join("") },
    detective: { m: ["skeptical", "curious"], ms: 3400, eye: "side", brow: "skeptic", mouth: "smirk",
      head: g("a-drop", `<path d="M58 78 Q60 26 120 26 Q180 26 182 78 Q150 62 120 62 Q90 62 58 78Z" fill="#b98a54" ${S}/><path d="M58 78 Q36 84 34 94 Q62 92 78 72Z M182 78 Q204 84 206 94 Q178 92 162 72Z" fill="#9c7040" ${S}/><path d="M120 26 V62 M84 38 Q90 52 88 66 M156 38 Q150 52 152 66" stroke="#7a5530" stroke-width="3" fill="none"/>`) + g("a-pop", `<path d="M136 150 q18 8 26 0" fill="none" stroke="#5c3a1c" stroke-width="6" stroke-linecap="round"/><path d="M154 144 h20 v12 q0 8 -10 8 q-10 0 -10 -8Z" fill="#7a4a24" ${S}/>`, "--d:.4s") + range(3, (i) => g("a-rise", `<circle cx="${166 + i * 4}" cy="136" r="${5 + i * 2}" fill="#dff1ff" ${s2}/>`, `--d:${0.8 + i * 0.5}s`)) },
    pencil_spin: { m: ["thinking", "unimpressed"], ms: 2800, eye: "side-r", brow: "neutral", mouth: "smirk",
      front: g("a-up", arm(3, "M206 246 Q214 214 190 192", 188, 188, 12) + `<rect x="185" y="152" width="7" height="32" rx="3.5" fill="${SKIN[3]}" ${s2}/>` + g("a-spin", `<rect x="154" y="146" width="62" height="9" rx="2" fill="#ffc93c" ${s2}/><path d="M216 146 l12 4.5 l-12 4.5Z" fill="#ffe7c0" ${s2}/><rect x="146" y="146" width="10" height="9" rx="2" fill="#ff7a8a" ${s2}/>`)) },
    calculator: { m: ["thinking", "skeptical", "impressed"], ms: 3000, eye: "down", brow: "furrow", mouth: "flat",
      front: g("a-up", `<rect x="86" y="176" width="66" height="72" rx="7" fill="#3a4255" ${S}/><rect x="94" y="184" width="50" height="16" rx="2" fill="#c9f2d6"/>${range(9, (i) => `<rect class="a-key" style="--d:${((i * 5) % 9) * 0.07}s" x="${95 + (i % 3) * 17}" y="${206 + Math.floor(i / 3) * 13}" width="13" height="9" rx="2" fill="${i % 4 ? "#fff" : "#ff7a6b"}"/>`)}` + g("a-jig", arm(3, "M206 246 Q190 230 158 218", 152, 214, 11))) + ["7", "42", "+", "%", "9"].map((c, i) => g("a-rise", txt(88 + i * 16, 172, 20, "#6c5ce7", c, `stroke="#fff" stroke-width="4" paint-order="stroke"`), `--d:${0.3 + i * 0.3}s`)).join("") },
    red_string: { m: ["confused", "curious", "shocked"], ms: 3600, eye: "twitch", brow: "raised", mouth: "grin",
      back: g("a-pop", [[14, 30], [196, 22], [6, 120], [204, 116]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="34" height="40" fill="${["#ffe27a", "#a8d8ff", "#ffd0dc", "#c9f2d6"][i]}" ${s2}/>${txt(x + 17, y + 29, 24, INK, ["?", "!", "?", "∴"][i])}`).join("")),
      front: `<path class="a-draw" d="M31 32 L213 24 L23 122 L221 118 L31 32" fill="none" stroke="#e0233a" stroke-width="3"/>` + g("a-pop", [[31, 32], [213, 24], [23, 122], [221, 118]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#e0233a" ${s2}/>`).join(""), "--d:.2s") },
    zoom_in: { m: ["curious", "skeptical", "shocked"], ms: 2600, eye: "wide", brow: "skeptic", mouth: "o",
      front: g("a-twk", txt(34, 60, 34, "#6c5ce7", "?") + txt(208, 48, 42, "#ff7a6b", "?"), "--d:.5s") },
    gears: { m: ["thinking"], ms: 3400, eye: "roll", brow: "furrow", mouth: "wobble",
      back: g("a-up", g("a-spin slow", gear(78, 14, 24, "#9b8cff")) + g("a-spinr slow", gear(128, -6, 20, "#ffc93c")) + g("a-spin slow", gear(168, 18, 22, "#ff7a6b"))) },
    mind_blown: { m: ["impressed", "shocked"], ms: 2800, eye: "wide", brow: "raised", mouth: "o",
      back: g("a-boom", `<path d="M120 44 L60 -20 L92 0 L86 -46 L116 -10 L132 -54 L142 -10 L178 -40 L162 4 L194 -10Z" fill="#ff9a3c" ${S}/><path d="M120 40 L86 -4 L108 8 L112 -24 L126 4 L148 -22 L142 10 L164 2Z" fill="#ffe86b"/>`, "--d:.25s"),
      front: range(8, (i) => `<g class="a-burst" style="--bx:${-90 + i * 26}px;--by:${-50 - (i % 3) * 20}px;--d:.35s">${star(120, 40, 8, CONF[i % 6], s2)}</g>`) },
  },

  /* ---------- Grumpy Greg ---------- */
  4: {
    coffee_refill: { m: ["tired", "bored"], ms: 3400, eye: "down", brow: "furrow", mouth: "flat",
      front: g("a-pour", `<path d="M150 116 h42 l8 46 h-58Z" fill="#3a4255" ${S}/><path d="M146 162 l3 -24 h44 l4 24Z" fill="#5c3a1c"/><path d="M192 122 l14 8 l-8 8" fill="#3a4255" ${S}/><path d="M150 124 q-18 2 -14 20 q2 12 12 12" fill="none" ${S} stroke-width="5"/>`) + g("a-stream o-t", `<rect x="194" y="150" width="6" height="46" rx="3" fill="#5c3a1c"/>`, "--d:.7s") },
    newspaper: { m: ["bored", "unimpressed"], ms: 3800, eye: "narrow", brow: "furrow", mouth: "flat",
      front: g("a-paper", `<path d="M40 134 L120 142 L200 134 V238 L120 246 L40 238Z" fill="#f4f4ef" ${S}/><path d="M120 142 V246" ${s2}/>${txt(80, 160, 15, INK, "MONDAY")}<path d="M52 170 h56 M52 180 h56 M52 190 h40 M132 158 h56 M132 168 h56 M132 178 h44 M132 220 h56" stroke="#9aa0a6" stroke-width="3"/><rect x="132" y="186" width="56" height="26" fill="#c4cbd8" ${s2}/><rect x="52" y="200" width="56" height="26" fill="#c4cbd8" ${s2}/><circle cx="42" cy="190" r="12" fill="${SKIN[4]}" ${S}/><circle cx="198" cy="190" r="12" fill="${SKIN[4]}" ${S}/>`) },
    rain_cloud: { m: ["tired", "unimpressed", "annoyed"], ms: 3800, eye: "up", brow: "sad", mouth: "frown",
      front: g("a-drop", `<g fill="#6f7a8d" ${S}><circle cx="86" cy="6" r="22"/><circle cx="156" cy="6" r="20"/><circle cx="120" cy="-8" r="28"/></g><path d="M70 8 h104 v14 q0 6 -8 6 h-88 q-8 0 -8 -6Z" fill="#6f7a8d"/><path d="M70 14 q0 14 12 14 h80 q14 0 14 -14" fill="none" ${S}/>`) + range(9, (i) => `<path class="a-rain" style="--d:${((i * 4) % 9) * 0.09}s" d="M${72 + i * 12} 32 v12" stroke="#59a8ff" stroke-width="4" stroke-linecap="round"/>`) },
    check_watch: { m: ["impatient", "annoyed"], ms: 2800, eye: "down", brow: "angry", mouth: "frown",
      front: g("a-up", arm(4, "M30 244 Q70 226 132 190", 142, 184, 14) + `<circle cx="112" cy="202" r="17" fill="#fff" ${S} stroke-width="5"/><path class="a-spin" d="M112 202 v-11" stroke="#e0233a" stroke-width="3" stroke-linecap="round"/><path d="M112 202 h7" ${s2}/>` + g("a-tapf", arm(4, "M214 246 Q204 190 142 164", 136, 166, 11) + `<rect x="118" y="166" width="9" height="24" rx="4.5" fill="${SKIN[4]}" ${s2}/>`)) },
    nap: { m: ["bored", "tired"], ms: 4200, eye: "closed", brow: "neutral", mouth: "o",
      head: g("a-bubble", `<circle cx="134" cy="136" r="15" fill="#dff1ff" opacity=".9" ${s2}/><path d="M127 130 q3 -5 8 -5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`),
      front: ["Z", "z", "Z"].map((c, i) => g("a-rise", txt(172 + i * 12, 62 - i * 6, 18 + i * 6, "#4c5668", c), `--d:${0.5 + i * 0.6}s`)).join("") },
    stress_ball: { m: ["annoyed", "angry", "impatient"], ms: 2800, eye: "narrow", brow: "angry", mouth: "grit",
      front: g("a-up", g("a-squish", `<circle cx="120" cy="204" r="23" fill="#ffd23f" ${S}/><circle cx="112" cy="200" r="3.5" fill="${INK}"/><circle cx="128" cy="200" r="3.5" fill="${INK}"/><ellipse cx="120" cy="212" rx="5" ry="6" fill="#5a1530"/>`) + arm(4, "M30 246 Q50 222 84 210", 92, 208, 14) + arm(4, "M210 246 Q190 222 156 210", 148, 208, 14)) },
    paper_ball: { m: ["disgusted", "angry", "sarcastic"], ms: 2600, eye: "narrow", brow: "furrow", mouth: "frown",
      front: g("a-throw", `<path d="M100 186 L116 174 L134 178 L146 192 L140 210 L122 218 L104 210Z" fill="#fff" ${S}/><path d="M104 190 L122 198 L132 182 M122 198 L118 214 M122 198 L142 200" ${s2} fill="none"/>`) },
    stache_twitch: { m: ["skeptical", "sarcastic", "disgusted"], ms: 2400, eye: "side", brow: "skeptic", mouth: "smirk",
      front: g("a-twk", `<path d="M78 128 l-14 -4 M78 138 l-14 4 M162 128 l14 -4 M162 138 l14 4" stroke="#7b7f86" stroke-width="4" stroke-linecap="round"/>`) },
    red_pen: { m: ["unimpressed", "sarcastic", "annoyed"], ms: 3000, eye: "down", brow: "angry", mouth: "smirk",
      front: g("a-up", `<rect x="66" y="172" width="84" height="76" rx="3" fill="#fff" ${S}/><path d="M76 186 h62 M76 198 h50 M76 210 h62 M76 222 h44" stroke="#b8bec8" stroke-width="4" stroke-linecap="round"/><path class="a-draw" d="M72 178 L144 240 M144 178 L72 240" stroke="#e0233a" stroke-width="7" stroke-linecap="round" fill="none"/>` + g("a-write", arm(4, "M212 246 Q200 226 168 216", 162, 212, 12) + `<path d="M160 210 L140 188" stroke="#e0233a" stroke-width="7" stroke-linecap="round"/>`)) },
    cobweb: { m: ["bored", "impatient", "tired"], ms: 4200, eye: "narrow", brow: "neutral", mouth: "flat",
      back: g("a-pop", `<path d="M0 0 L74 60 M0 0 L30 90 M0 0 L92 24 M18 70 Q28 48 24 72 M22 66 Q46 62 56 46 Q66 34 70 18 M14 42 Q28 40 36 28 Q42 18 42 10" fill="none" stroke="#eef1f6" stroke-width="3"/>`),
      front: g("a-spider", `<path d="M196 -40 V70" stroke="#eef1f6" stroke-width="2"/><path d="M184 72 l-10 -8 M184 80 l-12 2 M208 72 l10 -8 M208 80 l12 2 M186 88 l-8 8 M206 88 l8 8" ${s2} fill="none"/><circle cx="196" cy="80" r="13" fill="#3a4255" ${S}/><circle cx="191" cy="78" r="3.5" fill="#fff"/><circle cx="201" cy="78" r="3.5" fill="#fff"/><circle cx="191" cy="79" r="1.6" fill="${INK}"/><circle cx="201" cy="79" r="1.6" fill="${INK}"/>`) },
  },

  /* ---------- Boss From Hell ---------- */
  5: {
    fire_breath: { m: ["furious", "rage", "angry"], ms: 2800, eye: "wide", brow: "angry", mouth: "yell",
      head: g("a-fire o-t", `${flame(120, 146, 36, -112, "#ff4d1f")}${flame(120, 146, 24, -84, "#ffb02e")}${flame(120, 146, 12, -54, "#ffe86b")}`) },
    horns_grow: { m: ["smug", "mocking", "angry"], ms: 3200, eye: "narrow", brow: "angry", mouth: "grin",
      head: g("a-grow o-b", `<path d="M76 62 Q36 40 34 -16 Q62 6 96 46Z" fill="#c2142c" ${S}/><path d="M164 62 Q204 40 206 -16 Q178 6 144 46Z" fill="#c2142c" ${S}/><path d="M50 14 q10 4 18 -2 M60 34 q10 2 18 -6 M190 14 q-10 4 -18 -2 M180 34 q-10 2 -18 -6" fill="none" stroke="#7a0f1f" stroke-width="4"/>`),
      back: g("a-tail", `<path d="M196 226 Q236 200 214 168 Q200 146 222 130" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M196 226 Q236 200 214 168 Q200 146 222 130" fill="none" stroke="#c2142c" stroke-width="6" stroke-linecap="round"/><path d="M222 132 l-14 -8 l20 -18 l10 24Z" fill="#c2142c" ${S}/>`) },
    kettle: { m: ["rage", "furious", "annoyed"], ms: 3000, eye: "twitch", brow: "angry", mouth: "grit",
      front: [0, 1, 2].map((i) => g("a-steaml", `<circle cx="44" cy="108" r="${9 + i * 3}" fill="#fff" ${s2}/>`, `--d:${0.4 + i * 0.28}s`) + g("a-steamr", `<circle cx="196" cy="108" r="${9 + i * 3}" fill="#fff" ${s2}/>`, `--d:${0.4 + i * 0.28}s`)).join("") },
    punch_screen: { m: ["rage", "angry", "impatient"], ms: 2800, eye: "wide", brow: "angry", mouth: "yell",
      front: g("a-punch", `<rect x="72" y="104" width="96" height="84" rx="26" fill="${SKIN[5]}" ${S} stroke-width="5"/><path d="M96 108 v36 M120 106 v38 M144 108 v36" ${S}/><path d="M78 158 q30 20 66 4" fill="${SKIN[5]}" ${S}/>`) + g("a-crack", `<path d="M120 130 L60 60 L70 20 M120 130 L190 50 L184 10 M120 130 L230 140 M120 130 L200 220 M120 130 L90 236 M120 130 L10 170 M120 130 L14 96 M82 86 L120 74 L160 84 L186 136 L166 180 L108 190 L62 154Z" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M120 130 L60 60 L70 20 M120 130 L190 50 L184 10 M120 130 L230 140 M120 130 L200 220 M120 130 L90 236 M120 130 L10 170 M120 130 L14 96" fill="none" stroke="${INK}" stroke-width="1.5"/>`) },
    money_fan: { m: ["smug", "bored", "mocking"], ms: 3200, eye: "closed", brow: "raised", mouth: "smirk",
      front: g("a-up", g("a-fan o-b", range(5, (i) => { const a = -0.9 + i * 0.45, c = Math.cos(a), s = Math.sin(a), p = (u, v) => `${(184 + u * c - v * s).toFixed(1)} ${(200 + u * s + v * c).toFixed(1)}`; return `<path d="M${p(-13, 0)} L${p(13, 0)} L${p(13, -62)} L${p(-13, -62)}Z" fill="${i % 2 ? "#4cbf78" : "#6fdc97"}" ${s2}/><circle cx="${p(0, -36).split(" ")[0]}" cy="${p(0, -36).split(" ")[1]}" r="7" fill="#e8fff4" ${s2}/>`; })) + arm(5, "M214 250 Q212 226 190 208", 184, 204, 14)) + g("a-rise", txt(60, 80, 28, "#4cbf78", "$", `stroke="#fff" stroke-width="5" paint-order="stroke"`), "--d:.6s") + g("a-rise", txt(86, 56, 22, "#4cbf78", "$", `stroke="#fff" stroke-width="5" paint-order="stroke"`), "--d:1.2s") },
    evil_laugh: { m: ["mocking", "smug", "laughing"], ms: 3000, eye: "closed", brow: "angry", mouth: "yell", scene: "bolt",
      front: ["HA", "HA", "HA!"].map((c, i) => g("a-rise", txt([40, 200, 60][i], [70, 54, 34][i], 22 + i * 4, "#ffcf4d", c, `stroke="#14141f" stroke-width="6" paint-order="stroke"`), `--d:${0.2 + i * 0.5}s`)).join("") },
    laser_eyes: { m: ["angry", "furious", "disgusted"], ms: 2600, eye: "narrow", brow: "angry", mouth: "grit",
      head: g("a-laser", `<path d="M98 108 L-30 300 L30 320Z M142 108 L270 300 L210 320Z" fill="#ff2d3d" opacity=".55"/><path d="M98 108 L-6 306 L8 312Z M142 108 L246 306 L232 312Z" fill="#fff"/>`, "--d:.35s") + g("a-glow", `<circle cx="98" cy="108" r="13" fill="#ff2d3d"/><circle cx="142" cy="108" r="13" fill="#ff2d3d"/><circle cx="98" cy="108" r="6" fill="#fff"/><circle cx="142" cy="108" r="6" fill="#fff"/>`) },
    crown: { m: ["smug", "sarcastic"], ms: 3200, eye: "narrow", brow: "skeptic", mouth: "smirk",
      head: g("a-drop", `<path d="M76 52 L66 4 L96 28 L120 -8 L144 28 L174 4 L164 52 Q120 40 76 52Z" fill="#ffcf4d" ${S}/><circle cx="66" cy="4" r="6" fill="#e0233a" ${s2}/><circle cx="120" cy="-8" r="7" fill="#2f5bff" ${s2}/><circle cx="174" cy="4" r="6" fill="#e0233a" ${s2}/><path d="M82 42 Q120 32 158 42" fill="none" stroke="#c9940c" stroke-width="4"/>`) + g("a-twk", star(152, 20, 11, "#fff", s2), "--d:.8s") },
    shred_cv: { m: ["disgusted", "mocking", "sarcastic", "bored"], ms: 3600, eye: "down", brow: "raised", mouth: "grin",
      front: g("a-up", g("a-feed", `<rect x="86" y="126" width="68" height="76" rx="2" fill="#fff" ${S}/>${txt(120, 150, 18, INK, "CV")}<path d="M96 162 h48 M96 172 h38 M96 182 h48" stroke="#9fb1e6" stroke-width="4"/>`) + `<path d="M62 196 h116 v24 h-116Z" fill="#3a4255" ${S}/><path d="M80 202 h80" stroke="#000" stroke-width="5"/><circle cx="168" cy="212" r="3.5" fill="#ff2d3d"/>` + range(8, (i) => `<rect class="a-strip" style="--d:${i * 0.06}s" x="${84 + i * 9}" y="220" width="5" height="30" fill="#fff" ${s2}/>`)) },
    trident: { m: ["rage", "furious", "impatient"], ms: 3000, eye: "wide", brow: "angry", mouth: "grin", scene: "surge",
      front: g("a-up", g("a-thrust", `<path d="M204 250 V56" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M204 250 V56" stroke="#ffcf4d" stroke-width="5"/><path d="M180 26 V50 Q180 66 204 66 Q228 66 228 50 V26 L222 40 V48 Q222 58 208 58 V30 L204 10 L200 30 V58 Q186 58 186 48 V40Z" fill="#e0233a" ${S}/>` + arm(5, "M216 252 Q222 226 206 196", 204, 190, 14)) + g("a-flick", flame(180, 28, 8, 24, "#ffb02e") + flame(204, 12, 9, 28, "#ff7a2e") + flame(228, 28, 8, 24, "#ffb02e"))) },
  },
};
