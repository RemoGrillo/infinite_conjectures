// Queneau strips: every slot of a title can be flipped forward or backward,
// like the strips of Cent mille milliards de poèmes. The address follows.

import { esc } from "./common.js";

const TYPE_NAMES = {
  hedge: "hedge", microbe: "microbe", eukaryote: "organism", creature: "organism", codon: "codon",
  aminoacid: "amino acid", molecule: "molecule", process: "process", function: "function",
  component: "cellular component", family: "protein family", duf: "family of unknown function",
  celltype: "cell type", anatomy: "anatomical part", feature: "sequence feature", habitat: "habitat",
  substitution: "substitution",
};
export const typeName = (t) => TYPE_NAMES[t] || t;

// Each movable part gets a quiet tint of its own (v0 to v5, by slot), so that
// what varies can be told at a glance. The buttons are tied to the first and
// last words (they are inline text with role="button", not <button>
// elements, so that a line cannot break next to them); the term itself wraps
// like ordinary text.
export function stripsHTML(segments) {
  return segments.map((s) => {
    const inner = s.italic ? `<i>${esc(s.text)}</i>` : esc(s.text);
    if (s.slot === undefined) return inner;
    const name = typeName(s.type);
    return `<span class="strip v${s.slot % 6}" data-slot="${s.slot}">` +
      `<span class="flip" role="button" tabindex="0" data-d="-1" aria-label="Previous ${name}" title="Previous ${name}">‹</span>\u2060` +
      `<span class="strip-text" data-type="${s.type}">${inner}</span>` +
      `\u2060<span class="flip" role="button" tabindex="0" data-d="1" aria-label="Next ${name}" title="Next ${name}">›</span></span>`;
  }).join("");
}

// onFlip(newAddress, slot, direction) is called after each flip.
export function wireStrips(root, getAddress, S, onFlip) {
  root.addEventListener("keydown", (e) => {
    const b = e.target.closest?.(".flip");
    if (!b || !root.contains(b) || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    b.click();
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest(".flip");
    if (!b || !root.contains(b)) return;
    e.preventDefault();
    const slot = Number(b.closest(".strip").dataset.slot);
    const d = Number(b.dataset.d);
    onFlip(S.flip(getAddress(), slot, d), slot, d);
  });
}

// After re-rendering, put the focus back on the same button.
export function refocus(root, slot, d) {
  const b = root.querySelector(`.strip[data-slot="${slot}"] .flip[data-d="${d}"]`);
  if (b) b.focus({ preventScroll: true });
  const t = root.querySelector(`.strip[data-slot="${slot}"] .strip-text`);
  if (t) { t.classList.remove("flash"); void t.offsetWidth; t.classList.add("flash"); }
}
