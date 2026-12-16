// Background scenes behind each interviewer. viewBox 800x500, shown with "slice",
// so key objects sit inside x 160–640 (the part visible even in narrow cards).
// No SVG transform attributes are used, so CSS animations cannot distort anything.

const r1 = (n) => Math.round(n * 10) / 10;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

/* ---------- 1. Sunny Sam: garden ---------- */
const sun = { x: 590, y: 98 };
const rays = range(12, (i) => {
  const a = (i * Math.PI) / 6, c = Math.cos(a), s = Math.sin(a);
  return `<line x1="${r1(sun.x + c * 52)}" y1="${r1(sun.y + s * 52)}" x2="${r1(sun.x + c * (i % 2 ? 66 : 74))}" y2="${r1(sun.y + s * (i % 2 ? 66 : 74))}"/>`;
});
const q = (t, a, b, c) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t ** 2 * c;
const FLAG = ["#ff7a6b", "#ffc93c", "#2f5bff", "#3ddc97", "#9b8cff"];
const flags = range(9, (i) => {
  const t = 0.1 + i * 0.1, x = q(t, 150, 400, 650), y = q(t, 24, 92, 24);
  return `<path d="M${r1(x - 13)} ${r1(y)} L${r1(x + 13)} ${r1(y)} L${r1(x)} ${r1(y + 28)}Z" fill="${FLAG[i % 5]}"/>`;
});
const posts = range(21, (i) => `<path d="M${i * 40 + 6} 398 V358 l8 -10 l8 10 V398Z"/>`);
const flower = (x, c, d) => `<g class="flower" style="animation-delay:${d}s"><path d="M${x} 492 V452" stroke="#2d9d5c" stroke-width="4"/><path d="M${x} 474 q-14 -4 -16 -14 q12 0 16 10" fill="#3fbf6f"/>
  <g fill="${c}" stroke="#0b1a4a" stroke-width="1.5">${range(5, (k) => { const a = (k * 2 * Math.PI) / 5 - Math.PI / 2; return `<circle cx="${r1(x + Math.cos(a) * 9)}" cy="${r1(446 + Math.sin(a) * 9)}" r="7"/>`; })}</g><circle cx="${x}" cy="446" r="6" fill="#ffd23f" stroke="#0b1a4a" stroke-width="1.5"/></g>`;
const garden = `<defs><linearGradient id="sk1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fbaff"/><stop offset=".7" stop-color="#d9efff"/><stop offset="1" stop-color="#f3fbff"/></linearGradient></defs>
<rect width="800" height="500" fill="url(#sk1)"/>
<circle cx="${sun.x}" cy="${sun.y}" r="88" fill="#fff3b0" opacity=".45"/>
<g class="sunrays" stroke="#ffcf2e" stroke-width="7" stroke-linecap="round">${rays}</g>
<circle cx="${sun.x}" cy="${sun.y}" r="40" fill="#ffd23f" stroke="#f0b400" stroke-width="3"/>
<circle cx="${sun.x - 13}" cy="${sun.y - 4}" r="4" fill="#0b1a4a"/><circle cx="${sun.x + 13}" cy="${sun.y - 4}" r="4" fill="#0b1a4a"/>
<circle cx="${sun.x - 22}" cy="${sun.y + 8}" r="5" fill="#ff9b6b" opacity=".6"/><circle cx="${sun.x + 22}" cy="${sun.y + 8}" r="5" fill="#ff9b6b" opacity=".6"/>
<path d="M${sun.x - 12} ${sun.y + 10} Q${sun.x} ${sun.y + 21} ${sun.x + 12} ${sun.y + 10}" fill="none" stroke="#0b1a4a" stroke-width="3.5" stroke-linecap="round"/>
<g class="cloud k1" fill="#fff"><ellipse cx="200" cy="96" rx="46" ry="18"/><ellipse cx="228" cy="84" rx="30" ry="22"/><ellipse cx="176" cy="88" rx="24" ry="16"/></g>
<g class="cloud k2" fill="#fff" opacity=".9"><ellipse cx="420" cy="150" rx="36" ry="13"/><ellipse cx="440" cy="142" rx="22" ry="15"/></g>
<g class="birds" fill="none" stroke="#0b1a4a" stroke-width="2.5" stroke-linecap="round"><path d="M300 170 q7 -7 14 0 q7 -7 14 0"/><path d="M332 150 q5 -5 10 0 q5 -5 10 0"/></g>
<path d="M150 24 Q400 92 650 24" fill="none" stroke="#0b1a4a" stroke-width="2"/><g class="bunting">${flags}</g>
<path d="M0 340 Q200 286 420 330 T800 316 V500 H0Z" fill="#9be6b2"/>
<g class="tree"><rect x="186" y="236" width="18" height="130" rx="6" fill="#9a6a44" stroke="#6b4628" stroke-width="3"/>
 <g stroke="#2d8a55" stroke-width="3"><circle cx="195" cy="214" r="44" fill="#4cc27a"/><circle cx="160" cy="236" r="30" fill="#45b472"/><circle cx="230" cy="232" r="32" fill="#45b472"/><circle cx="196" cy="176" r="32" fill="#58cf86"/></g>
 <g fill="#ff6b6b" stroke="#0b1a4a" stroke-width="1.5"><circle cx="176" cy="206" r="6"/><circle cx="214" cy="190" r="6"/><circle cx="226" cy="236" r="6"/><circle cx="166" cy="244" r="6"/></g></g>
<g fill="#fff" stroke="#b9c6d8" stroke-width="2">${posts}<rect x="0" y="366" width="800" height="7"/><rect x="0" y="384" width="800" height="7"/></g>
<path d="M0 410 Q240 380 520 408 T800 400 V500 H0Z" fill="#5fcc87"/><path d="M0 446 Q300 424 800 444 V500 H0Z" fill="#4cbf78"/>
${flower(40, "#ff7a6b", 0)}${flower(110, "#fff", -0.6)}${flower(180, "#9b8cff", -1.2)}${flower(620, "#ff7a6b", -0.3)}${flower(690, "#fff", -0.9)}${flower(760, "#9b8cff", -1.5)}
<g class="butterfly"><g class="wings" fill="#ff9bd2" stroke="#0b1a4a" stroke-width="1.5"><ellipse cx="-7" cy="0" rx="7" ry="10"/><ellipse cx="7" cy="0" rx="7" ry="10"/></g><rect x="-1.5" y="-8" width="3" height="16" rx="1.5" fill="#0b1a4a"/></g>`;

/* ---------- 2. Polite Pat: office ---------- */
const BOOK = ["#2f5bff", "#ff7a6b", "#ffc93c", "#3ddc97", "#9b8cff", "#0b1a4a", "#6b8cff"];
function books(x0, x1, base, seed) {
  let x = x0, i = seed, out = "";
  while (x < x1 - 14) {
    const w = 11 + ((i * 7) % 7), h = 44 + ((i * 13) % 22);
    out += `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" rx="2" fill="${BOOK[i % BOOK.length]}" stroke="#0b1a4a" stroke-width="1.5"/><rect x="${x + 2}" y="${base - h + 8}" width="${w - 4}" height="3" fill="#fff" opacity=".5"/>`;
    x += w + 2; i++;
  }
  return out;
}
const bld = [[504, 176, 24], [530, 146, 22], [554, 196, 28], [584, 126, 20], [606, 166, 24]];
const office = `<defs><linearGradient id="sk2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fbaff"/><stop offset="1" stop-color="#e5efff"/></linearGradient><clipPath id="win2"><rect x="500" y="84" width="134" height="214"/></clipPath></defs>
<rect width="800" height="500" fill="#e8eefc"/>${range(11, (i) => `<rect x="${i * 80}" y="0" width="2" height="330" fill="#dbe3f7"/>`)}
<rect x="0" y="330" width="800" height="110" fill="#dde5fa"/><rect x="0" y="328" width="800" height="6" fill="#c9d4f2"/>
<rect x="166" y="78" width="138" height="254" rx="6" fill="#b4895f" stroke="#7a5a3e" stroke-width="4"/><rect x="176" y="88" width="118" height="236" fill="#d8b68e"/>
<rect x="176" y="158" width="118" height="8" fill="#9c7650"/><rect x="176" y="242" width="118" height="8" fill="#9c7650"/>
${books(180, 262, 158, 1)}<path d="M268 158 L262 112 L276 110 L282 158Z" fill="#ff7a6b" stroke="#0b1a4a" stroke-width="1.5"/>
${books(180, 244, 242, 4)}<path d="M262 242 h22 v-6 h-22Z M258 236 h28 v-6 h-28Z M264 230 h18 v-6 h-18Z" fill="#6b8cff" stroke="#0b1a4a" stroke-width="1.2"/>
<path d="M252 324 l-6 -34 h28 l-6 34Z" fill="#ffc93c" stroke="#0b1a4a" stroke-width="1.5"/><circle cx="260" cy="282" r="10" fill="#ffc93c" stroke="#0b1a4a" stroke-width="1.5"/>
${books(182, 244, 324, 9)}
<g clip-path="url(#win2)"><rect x="500" y="84" width="134" height="214" fill="url(#sk2)"/><circle cx="610" cy="120" r="14" fill="#fff6c4"/>
 ${bld.map(([x, y, w], b) => `<rect x="${x}" y="${y}" width="${w}" height="${300 - y}" fill="${b % 2 ? "#4f6fd0" : "#3f5cb8"}"/>` + range(Math.floor((290 - y) / 14), (r) => range(Math.floor((w - 4) / 7), (c) => ((r * 3 + c * 5 + b) % 4 ? `<rect x="${x + 3 + c * 7}" y="${y + 6 + r * 14}" width="4" height="6" fill="#ffe9a8"/>` : "")))).join("")}
 <g class="plane"><path d="M0 0 l26 -3 l7 -7 h4 l-4 9 l12 -2 l4 -4 h3 l-2 6 l-48 6Z" fill="#fff"/></g></g>
<rect x="500" y="84" width="134" height="214" fill="none" stroke="#fff" stroke-width="10"/><path d="M567 84 V298 M500 190 H634" stroke="#fff" stroke-width="6"/><rect x="490" y="298" width="154" height="10" rx="3" fill="#cfd9f3"/>
<circle cx="400" cy="54" r="30" fill="#fff" stroke="#0b1a4a" stroke-width="4"/>${range(12, (i) => { const a = (i * Math.PI) / 6; return `<line x1="${r1(400 + Math.cos(a) * 22)}" y1="${r1(54 + Math.sin(a) * 22)}" x2="${r1(400 + Math.cos(a) * 26)}" y2="${r1(54 + Math.sin(a) * 26)}" stroke="#0b1a4a" stroke-width="${i % 3 ? 1.5 : 3}"/>`; })}
<line x1="400" y1="54" x2="412" y2="47" stroke="#ff7a6b" stroke-width="4" stroke-linecap="round"/><g class="minute"><line x1="400" y1="54" x2="400" y2="34" stroke="#0b1a4a" stroke-width="3" stroke-linecap="round"/></g><circle cx="400" cy="54" r="3.5" fill="#0b1a4a"/>
<g class="plant"><path d="M690 380 Q676 330 650 312 M690 380 Q700 320 730 300 M690 380 Q660 352 632 350 M690 380 Q720 350 748 346" fill="none" stroke="#2d9d5c" stroke-width="9" stroke-linecap="round"/></g><path d="M664 376 h52 l-7 62 h-38Z" fill="#ff7a6b" stroke="#0b1a4a" stroke-width="2"/>
<rect x="0" y="440" width="800" height="60" fill="#c3cff0"/><rect x="0" y="440" width="800" height="5" fill="#aebde6"/>
<path d="M590 410 h34 v28 h-34Z" fill="#fff" stroke="#0b1a4a" stroke-width="2"/><path d="M624 418 q12 0 12 9 q0 9 -12 9" fill="none" stroke="#0b1a4a" stroke-width="2"/>`;

/* ---------- 3. Curious Kim: lab ---------- */
const lab = `<rect width="800" height="500" fill="#efeaff"/>${range(10, (i) => `<rect x="0" y="${i * 50}" width="800" height="1" fill="#e2dbff"/>`)}
<rect x="150" y="34" width="500" height="270" rx="14" fill="#fff" stroke="#c8bff5" stroke-width="8"/><rect x="300" y="304" width="200" height="10" rx="4" fill="#c8bff5"/>
<rect x="320" y="298" width="30" height="6" rx="3" fill="#2f5bff"/><rect x="356" y="298" width="30" height="6" rx="3" fill="#ff7a6b"/><rect x="392" y="298" width="30" height="6" rx="3" fill="#3ddc97"/>
<path d="M186 64 V270 H340" fill="none" stroke="#0b1a4a" stroke-width="3" stroke-linecap="round"/>${range(4, (i) => `<line x1="182" y1="${100 + i * 42}" x2="190" y2="${100 + i * 42}" stroke="#0b1a4a" stroke-width="2"/>`)}
${[[200, 40], [224, 70], [248, 55], [272, 100], [296, 130]].map(([x, h]) => `<rect x="${x}" y="${270 - h}" width="16" height="${h}" rx="3" fill="#c9bfff"/>`).join("")}
<path class="chart" d="M196 248 L222 214 L246 226 L270 170 L294 186 L322 108" fill="none" stroke="#2f5bff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="322" cy="108" r="7" fill="#ff7a6b"/>
<g font-family="Georgia,serif" font-style="italic" fill="#6c5ce7" font-size="25"><text x="470" y="86">E = mc²</text><text x="470" y="134">∫ f(x) dx</text><text x="470" y="182">√(a² + b²)</text></g>
<text x="476" y="240" font-family="sans-serif" font-weight="800" font-size="30" fill="#ff7a6b">why??</text><path d="M472 250 q40 10 86 -2" fill="none" stroke="#ff7a6b" stroke-width="3" stroke-linecap="round"/>
<path d="M168 52 L222 48 L226 100 L172 104Z" fill="#ffe27a"/><path d="M180 66 h34 M180 76 h28 M180 86 h20" stroke="#c9a400" stroke-width="2"/>
<path d="M580 236 L632 240 L628 290 L576 286Z" fill="#a8d8ff"/><path d="M588 254 h30 M588 264 h24" stroke="#4a8fd0" stroke-width="2"/>
<g class="qs" font-family="sans-serif" font-weight="800" fill="#b2a6ff"><text x="110" y="200" font-size="34">?</text><text x="680" y="120" font-size="28">?</text><text x="700" y="250" font-size="40">?</text><text x="70" y="90" font-size="26">?</text></g>
<rect x="0" y="420" width="800" height="80" fill="#d9d1fb"/><rect x="0" y="420" width="800" height="5" fill="#c6bbf7"/>
<path d="M186 420 l-24 -2 l16 -40 v-26 h16 v26 l16 40Z" fill="#e8fff4" stroke="#0b1a4a" stroke-width="2.5"/><path d="M168 410 l10 -24 h16 l10 24Z" fill="#3ddc97" opacity=".8"/>
<g class="bubbles" fill="#3ddc97">${range(4, (i) => `<circle cx="${180 + i * 6}" cy="350" r="${3 + (i % 2)}" style="animation-delay:${-i * 0.5}s"/>`)}</g>
<rect x="590" y="380" width="70" height="12" rx="2" fill="#2f5bff" stroke="#0b1a4a" stroke-width="2"/><rect x="584" y="392" width="80" height="12" rx="2" fill="#ffc93c" stroke="#0b1a4a" stroke-width="2"/><rect x="594" y="404" width="64" height="16" rx="2" fill="#ff7a6b" stroke="#0b1a4a" stroke-width="2"/>`;

/* ---------- 4. Grumpy Greg: gloomy Monday office ---------- */
const slats = range(10, (i) => i === 6
  ? `<path d="M492 ${200 + 0} L632 ${206} L632 ${214} L492 ${210}Z" fill="#a3acbd" stroke="#7a8496" stroke-width="1"/>`
  : `<rect x="492" y="${78 + i * 21}" width="140" height="11" fill="#a3acbd" stroke="#7a8496" stroke-width="1"/>`);
const gloomy = `<defs><linearGradient id="w4g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4cbd8"/><stop offset="1" stop-color="#a2abbb"/></linearGradient></defs>
<rect width="800" height="500" fill="url(#w4g)"/><rect width="800" height="34" fill="#d5d9e0"/>${range(11, (i) => `<rect x="${i * 80}" y="0" width="2" height="34" fill="#b8bec8"/>`)}<circle cx="520" cy="20" r="9" fill="#c4a882" opacity=".5"/>
<g class="flicker"><rect x="320" y="12" width="160" height="12" rx="6" fill="#f6f8e8" stroke="#9aa0a6" stroke-width="2"/><path d="M320 24 L250 220 L550 220 L480 24Z" fill="#f6f8e8" opacity=".14"/></g>
<rect x="490" y="74" width="144" height="216" fill="#4c5668"/><g class="rain" stroke="#cdd6e6" stroke-width="2" stroke-dasharray="12 20">${range(9, (i) => `<line x1="${500 + i * 16}" y1="74" x2="${494 + i * 16}" y2="290"/>`)}</g>
${slats}<line x1="622" y1="74" x2="622" y2="262" stroke="#6f7a8d" stroke-width="1.5"/><circle cx="622" cy="266" r="4" fill="#6f7a8d"/>
<rect x="490" y="74" width="144" height="216" fill="none" stroke="#6f7a8d" stroke-width="8"/><rect x="482" y="290" width="160" height="10" rx="3" fill="#8b95a8"/>
<circle cx="214" cy="96" r="34" fill="#eef1f6" stroke="#3a4255" stroke-width="5"/>${range(12, (i) => { const a = (i * Math.PI) / 6; return `<line x1="${r1(214 + Math.cos(a) * 25)}" y1="${r1(96 + Math.sin(a) * 25)}" x2="${r1(214 + Math.cos(a) * 29)}" y2="${r1(96 + Math.sin(a) * 29)}" stroke="#3a4255" stroke-width="2"/>`; })}
<line x1="214" y1="96" x2="200" y2="88" stroke="#3a4255" stroke-width="4" stroke-linecap="round"/><g class="tick"><line x1="214" y1="96" x2="214" y2="72" stroke="#e0233a" stroke-width="2.5" stroke-linecap="round"/></g><circle cx="214" cy="96" r="3.5" fill="#3a4255"/>
<rect x="170" y="150" width="96" height="116" rx="4" fill="#fff" stroke="#3a4255" stroke-width="3"/><rect x="170" y="150" width="96" height="26" rx="4" fill="#e0233a"/><text x="218" y="169" font-size="14" font-weight="900" text-anchor="middle" fill="#fff" font-family="sans-serif">MONDAY</text>
${range(16, (i) => { const x = 180 + (i % 4) * 20, y = 186 + Math.floor(i / 4) * 19; return `<rect x="${x}" y="${y}" width="14" height="13" fill="#eef1f6"/>` + (i < 5 ? `<path d="M${x + 2} ${y + 2} l10 9 M${x + 12} ${y + 2} l-10 9" stroke="#e0233a" stroke-width="2"/>` : ""); })}
<rect x="160" y="320" width="96" height="122" rx="4" fill="#8a94a8" stroke="#3a4255" stroke-width="3"/>${range(3, (i) => `<rect x="168" y="${328 + i * 38}" width="80" height="32" rx="3" fill="#9aa3b5" stroke="#3a4255" stroke-width="2"/><rect x="196" y="${340 + i * 38}" width="24" height="6" rx="3" fill="#3a4255"/>`)}
<g class="papers">${range(6, (i) => `<path d="M${166 + (i % 2) * 6} ${316 - i * 7} h84 l${i % 2 ? 4 : -4} -6 h-84Z" fill="#f4f4ef" stroke="#9aa0a6" stroke-width="1.5"/>`)}</g>
<rect x="0" y="440" width="800" height="60" fill="#7f889a"/><rect x="0" y="440" width="800" height="5" fill="#6c7487"/><ellipse cx="420" cy="472" rx="18" ry="7" fill="none" stroke="#6a5240" stroke-width="3" opacity=".5"/>
<path d="M590 382 Q582 330 560 318 Q552 316 548 326 M590 382 Q604 340 628 336 Q636 338 634 348" fill="none" stroke="#7d8b5e" stroke-width="6" stroke-linecap="round"/><path d="M548 326 q-10 6 -6 16 q8 -2 6 -16Z M634 348 q8 6 2 16 q-8 -4 -2 -16Z" fill="#a89060"/>
<path d="M566 380 h48 l-6 60 h-36Z" fill="#8a6a4f" stroke="#3a4255" stroke-width="2.5"/>`;

/* ---------- 5. Boss From Hell: hell HQ ---------- */
const bricks = range(16, (r) => `<line x1="0" y1="${r * 30}" x2="800" y2="${r * 30}"/>` + range(14, (c) => `<line x1="${c * 60 + (r % 2) * 30}" y1="${r * 30}" x2="${c * 60 + (r % 2) * 30}" y2="${r * 30 + 30}"/>`));
const flamePath = (base, amp, step, off) => { let d = `M0 500 V${base}`; for (let x = 0; x <= 800; x += step) d += ` Q${x + step / 4} ${base - amp - ((x / step + off) % 3) * 10} ${x + step / 2} ${base} T${x + step} ${base}`; return d + " V500Z"; };
const hell = `<defs><linearGradient id="h5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14030a"/><stop offset=".45" stop-color="#6d0a1c"/><stop offset="1" stop-color="#b3142c"/></linearGradient><filter id="glow5" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs>
<rect width="800" height="500" fill="url(#h5)"/><g stroke="#000" stroke-width="2" opacity=".38">${bricks}</g>
<g class="neon"><rect x="292" y="20" width="216" height="46" rx="12" fill="#1a0309" stroke="#ff3b6b" stroke-width="3"/><text x="400" y="51" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="22" letter-spacing="3" fill="#ff3b6b" filter="url(#glow5)">NO EXCUSES</text><text x="400" y="51" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="22" letter-spacing="3" fill="#ffd0dc">NO EXCUSES</text></g>
<circle cx="210" cy="84" r="4" fill="#d4a72c"/><path d="M210 84 L170 108 M210 84 L250 108" stroke="#d4a72c" stroke-width="2"/>
<rect x="164" y="106" width="92" height="104" fill="#2a0a12" stroke="#d4a72c" stroke-width="7"/><text x="210" y="152" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="34" fill="#ffcf4d">#1</text><text x="210" y="184" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="20" fill="#ffcf4d">BOSS</text>
<rect x="500" y="96" width="132" height="196" fill="#12051f"/><circle cx="604" cy="126" r="14" fill="#ffe7b0"/><circle cx="598" cy="122" r="14" fill="#12051f"/>
${[[504, 200, 26], [532, 168, 22], [556, 220, 30], [588, 186, 20], [610, 210, 22]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${292 - y}" fill="#2b0f3a"/>` + range(3, (k) => `<rect x="${x + 5}" y="${y + 10 + k * 22}" width="5" height="7" fill="#ff7a2e" opacity=".7"/>`)).join("")}
<path class="bolt" d="M560 96 L540 160 L558 160 L532 236 L586 146 L566 146 L584 96Z" fill="#ffe86b"/>
<rect x="500" y="96" width="132" height="196" fill="none" stroke="#3a0a14" stroke-width="10"/><path d="M566 96 V292" stroke="#3a0a14" stroke-width="5"/>
<rect x="160" y="320" width="104" height="10" rx="3" fill="#3a0a14"/><path d="M196 318 h32 l-4 -8 h-24Z" fill="#d4a72c"/><rect x="208" y="290" width="8" height="20" fill="#d4a72c"/><path d="M190 260 h44 q0 32 -22 32 q-22 0 -22 -32Z" fill="#ffcf4d" stroke="#a37b12" stroke-width="2"/><path d="M190 266 q-14 0 -12 12 q2 8 14 8 M234 266 q14 0 12 12 q-2 8 -14 8" fill="none" stroke="#ffcf4d" stroke-width="4"/>
<g class="lava"><path d="M604 428 h40 l-8 -16 h-24Z" fill="#d4a72c"/><path d="M612 412 l-6 -70 q18 -12 36 0 l-6 70Z" fill="#ff4d1f" opacity=".85"/><circle class="blob b1" cx="624" cy="396" r="8" fill="#ffd23f"/><circle class="blob b2" cx="620" cy="370" r="6" fill="#ffb02e"/><path d="M606 342 q18 -16 36 0" fill="#d4a72c"/></g>
<g class="embers" fill="#ffb02e">${range(12, (i) => `<circle cx="${30 + i * 66}" cy="470" r="${2 + (i % 3)}" style="animation-delay:${-i * 0.55}s"/>`)}</g>
<g class="flames"><path class="fl f1" d="${flamePath(436, 44, 80, 0)}" fill="#ff4d1f"/><path class="fl f2" d="${flamePath(458, 30, 60, 1)}" fill="#ffb02e"/><path class="fl f3" d="${flamePath(478, 16, 40, 2)}" fill="#ffe27a"/></g>`;

export const SCENES = { 1: garden, 2: office, 3: lab, 4: gloomy, 5: hell };
