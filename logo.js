// "Drippy", the Sweaty Palms mascot: a nervous little sweat drop that wobbles and flicks off spray.
const INK = "#0b1a4a";

const drop = (id) => `
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fb0ff"/><stop offset="1" stop-color="#2f5bff"/></linearGradient></defs>
  <path class="spray s1" d="M41 7 c0 0 -3 4 -3 6 a3 3 0 0 0 6 0 c0 -2 -3 -6 -3 -6Z" fill="#8fd0ff" stroke="${INK}" stroke-width="1.5"/>
  <path class="spray s2" d="M7 13 c0 0 -2.4 3 -2.4 4.6 a2.4 2.4 0 0 0 4.8 0 c0 -1.6 -2.4 -4.6 -2.4 -4.6Z" fill="#8fd0ff" stroke="${INK}" stroke-width="1.5"/>
  <g class="drip">
    <path d="M24 5 C24 5 9 21 9 31 a15 15 0 0 0 30 0 C39 21 24 5 24 5Z" fill="url(#${id})" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M15 26 q1 -5 5 -10" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
    <g class="eyes"><ellipse cx="19" cy="31" rx="2.3" ry="2.8" fill="${INK}"/><ellipse cx="29" cy="31" rx="2.3" ry="2.8" fill="${INK}"/><circle cx="19.8" cy="30" r=".8" fill="#fff"/><circle cx="29.8" cy="30" r=".8" fill="#fff"/></g>
    <path d="M18.5 38.5 q1.8 -1.8 3.6 0 q1.8 1.8 3.6 0 q1.8 -1.8 3.6 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    <ellipse cx="14.5" cy="35" rx="2.4" ry="1.4" fill="#ff8fa3" opacity=".7"/><ellipse cx="33.5" cy="35" rx="2.4" ry="1.4" fill="#ff8fa3" opacity=".7"/>
  </g>`;

let n = 0;
export const logoSVG = () => `<svg class="drippy" viewBox="0 0 48 48" aria-hidden="true">${drop("dg" + ++n)}</svg>`;

export function mountLogos() {
  document.querySelectorAll(".logo").forEach((el) => (el.innerHTML = logoSVG()));
  const fav = document.querySelector('link[rel="icon"]');
  if (fav) fav.href = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${drop("f")}</svg>`);
}
