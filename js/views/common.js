// Helpers shared by the views.

import { escapeHTML } from "../simplicius/grammar.js";
import { kaleidoscope } from "../kaleido.js";

export const esc = escapeHTML;

export function fmtBig(n) {
  return BigInt(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export const ARROW = `<svg class="arrow-svg" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.1"><path d="M1 6h9.5M6.5 2l4 4-4 4"/></svg>`;
export const PLUS = `<svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M6 0.5v11M0.5 6h11"/></svg>`;
export const CROSS = `<svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2"><path d="m1 1 10 10M11 1 1 11"/></svg>`;

export function roman(n) {
  const r = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [v, s] of r) while (n >= v) { out += s; n -= v; }
  return out;
}

// Kaleidoscopes: <div data-kaleido="seed" data-k="still|live|round"> placeholders, mounted after render.
// Each turns once under its fixed mirrors when it comes into view, then rests; "live" ones
// turn again, onto a new picture, when the conjecture changes. opts.turnMs: length of the first turn.
export function mountKaleidoscopes(root, opts = {}) {
  const out = [];
  for (const el of root.querySelectorAll("[data-kaleido]")) {
    const mode = el.dataset.k || "still";
    out.push(kaleidoscope(el, el.dataset.kaleido, {
      webgl: mode !== "still",
      tiles: mode === "round" ? 2.2 : mode === "still" ? 2.2 : 2.6,
      ...opts,
    }));
  }
  return out;
}

// One entry in a numbered list (chapters, shelves, search results).
export function entry(sum, num) {
  return `<li class="entry">
    <div class="num">${esc(num)}</div>
    <div><a href="/c/${sum.address}"><span class="t">${sum.titleHTML}</span></a>
      <p class="d">${esc(sum.section.title)}. <span class="mono">${sum.address}</span></p></div>
  </li>`;
}

export function loading(text = "Consulting the shelves…") {
  return `<p class="progress">${esc(text)}</p>`;
}

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function longDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${d} ${months[m - 1]} ${y}`;
}

// Copy text, and say so on the button for a moment.
export async function copyWithFeedback(button, text, label) {
  const span = button.querySelector(".lbl") || button;
  const before = span.textContent;
  try { await navigator.clipboard.writeText(text); span.textContent = label || "Copied"; }
  catch { span.textContent = "Copy failed"; }
  setTimeout(() => { span.textContent = before; }, 1800);
}
