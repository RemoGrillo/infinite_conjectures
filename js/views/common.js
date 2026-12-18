// Helpers shared by the views.

import { escapeHTML } from "../simplicius/grammar.js";
import { drawPlate } from "../simplicius/plate.js";

export const esc = escapeHTML;

export function fmtBig(n) {
  return BigInt(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export const darkMode = () => window.matchMedia?.("(prefers-color-scheme: dark)").matches;

// Plates are drawn lazily, when they scroll into view.
let observer = null;
function plateObserver() {
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        observer.unobserve(e.target);
        drawPlate(e.target, e.target.dataset.seed, { dark: darkMode() });
      }
    }, { rootMargin: "200px" });
  }
  return observer;
}

export function plateCanvas(seed, w = 160, h = 120, cls = "") {
  return `<canvas class="${cls}" width="${w}" height="${h}" data-seed="${esc(seed)}" aria-hidden="true"></canvas>`;
}

export function activatePlates(root) {
  for (const c of root.querySelectorAll("canvas[data-seed]")) plateObserver().observe(c);
}

// Redraw plates when the colour scheme changes.
window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
  for (const c of document.querySelectorAll("canvas[data-seed]")) drawPlate(c, c.dataset.seed, { dark: darkMode() });
});

export function card(sum) {
  return `<a class="card" href="/c/${sum.address}">
    ${plateCanvas(sum.address)}
    <div>
      <div class="eyebrow"><span class="status">Conjecture</span> · ${esc(sum.section.title)}</div>
      <div class="card-title">${sum.titleHTML}</div>
      <div class="card-addr">${sum.address}</div>
    </div>
  </a>`;
}

export function listItem(sum) {
  return `<li><a class="t" href="/c/${sum.address}">${sum.titleHTML}</a><span class="a">${sum.address} · ${esc(sum.section.title)}</span></li>`;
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
