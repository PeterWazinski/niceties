/** The wasp, an own drawing seen from above. About 92 units wide and 90 high around the origin. Pure text, no DOM. */

export const INK = "#2b2a33";
export const YELLOW = "#ffc21f";
const WING = "#ddf1fa";

/** @param {string} transform SVG transform of the group */
export const waspSvg = (transform) => `<g class="wasp" transform="${transform}" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">`
  + `<path d="M-5-14C-20-34-47-34-46-19C-45-7-20-3-5-8ZM5-14C20-34 47-34 46-19C45-7 20-3 5-8ZM-6-7C-22-5-38 4-32 12C-26 18-12 8-5-1ZM6-7C22-5 38 4 32 12C26 18 12 8 5-1Z" fill="${WING}" stroke-width="2.6"/>`
  + `<path d="M-3-33Q-6-43-14-45M3-33Q6-43 14-45" fill="none" stroke-width="3"/>`
  + `<path d="M0-3C15-1 16 20 0 45C-16 20-15-1 0-3Z" fill="${YELLOW}" stroke-width="3"/>`
  + `<path d="M-10 9Q0 13 10 9M-9 20Q0 24 9 20M-5 30Q0 33 5 30" fill="none" stroke-width="5.5"/>`
  + `<ellipse cx="0" cy="-12" rx="8.5" ry="10" fill="${INK}" stroke="none"/>`
  + `<circle cx="0" cy="-27" r="7.5" fill="${YELLOW}" stroke-width="3"/></g>`;
