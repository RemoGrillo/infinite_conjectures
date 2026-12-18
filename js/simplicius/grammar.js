// Small grammar helpers: a/an, capitalization, italics, escaping.

import { ITALIC_TYPES, VERBATIM_TYPES } from "./frames.js";

// Letters whose spoken name starts with a vowel sound (eff, aitch, ell, em, ...).
const VOWEL_LETTERS = new Set("AEFHILMNORSX");
// Lower-case words that start with a vowel letter but a consonant sound.
const YOO = /^(uni|use|usu|ura|ure|uro|eu|ewe|one|once|ubiq|ute|uti|uvu)/i;
// Words that start with a silent h.
const SILENT_H = /^(hour|honest|honou?r|heir)/i;

export function article(phrase) {
  const w = String(phrase).trim().replace(/^[("'*]+/, "");
  if (!w) return "a";
  const word = w.split(/[\s,]/)[0];
  // Numbers: 8, 11, 18, 80... are read with a vowel sound.
  const num = word.match(/^\d+/);
  if (num) {
    const n = num[0];
    if (n[0] === "8") return "an";
    if ((n.length === 2 || n.length === 5) && (n.startsWith("11") || n.startsWith("18"))) return "an";
    return "a";
  }
  // Initialisms: an initial run of two or more capitals ("SINE" aside),
  // or a single capital followed by a non-letter ("X element", "U2 snRNA").
  const caps = word.match(/^[A-Z]+/);
  const isInitialism = caps && (
    (caps[0].length >= 2 && !/^[A-Z][a-z]/.test(word) && !PRONOUNCED.has(caps[0])) ||
    (caps[0].length === 1 && !/^[A-Z][a-z]/.test(word))
  );
  if (isInitialism) return VOWEL_LETTERS.has(word[0]) ? "an" : "a";
  // mRNA, snRNA, tRNA, siRNA: the lower-case prefix is spelled out
  if (/^[a-z]{1,3}[A-Z]/.test(word) && !/^lnc/.test(word)) return VOWEL_LETTERS.has(word[0].toUpperCase()) ? "an" : "a";
  if (SILENT_H.test(word)) return "an";
  if (/^[aeiou]/i.test(word)) return YOO.test(word) ? "a" : "an";
  return "a";
}
// Capitalized acronyms read as words, not letter by letter.
const PRONOUNCED = new Set(["SINE", "LINE", "NAD", "FAD", "LUCA", "SNARE", "SOS", "ORF", "ATAC", "RAG", "TALE", "UNESCO"]);

export function capitalize(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

// Should the first word of a label be capitalized at the start of a sentence?
function canCapitalize(label) {
  const first = label.split(/[\s,]/)[0];
  return /^[a-z][a-z'\-]*$/.test(first);
}

export function escapeHTML(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// A term as HTML: scientific names in italics.
export function termHTML(type, label) {
  const e = escapeHTML(label);
  return ITALIC_TYPES.has(type) ? `<i>${e}</i>` : e;
}

// Render a frame with its labels into segments:
//   { text }                              literal text
//   { text, slot, type, italic }          a filler (text may include an article)
// The first letter of the sentence is capitalized when that is safe.
export function renderSegments(frame, labels) {
  const segs = [];
  for (const p of frame.parts) {
    if (!p.slot) { segs.push({ text: p.lit }); continue; }
    const label = labels[p.index];
    if (p.article) segs.push({ text: article(label) + " " });
    segs.push({ text: label, slot: p.index, type: p.type, italic: ITALIC_TYPES.has(p.type) });
  }
  // "the Cook's petrel" -> "Cook's petrel"
  for (let i = 1; i < segs.length; i++) {
    const prev = segs[i - 1];
    if (segs[i].type === "creature" && !prev.type && /(^|\s)[Tt]he $/.test(prev.text) && /^\S+'s?\s/.test(segs[i].text)) {
      prev.text = prev.text.replace(/[Tt]he $/, "");
    }
  }
  // capitalize the first visible character
  const first = segs.find((s) => s.text.length);
  if (first) {
    if (!first.type) first.text = capitalize(first.text);
    else if (!VERBATIM_TYPES.has(first.type) && canCapitalize(first.text)) first.text = capitalize(first.text);
  }
  return segs.filter((s) => s.text.length || s.type);
}

export function segmentsText(segs) {
  return segs.map((s) => s.text).join("");
}

export function segmentsHTML(segs) {
  return segs.map((s) => (s.italic ? `<i>${escapeHTML(s.text)}</i>` : escapeHTML(s.text))).join("");
}

// Lower-case the first letter of a rendered title so that it can be quoted
// inside a sentence ("... that the tawny owl may ..."), unless it is a name.
export function decapitalize(segs) {
  const out = segs.map((s) => ({ ...s }));
  const first = out.find((s) => s.text.length);
  if (first && !first.italic && !VERBATIM_TYPES.has(first.type) && /^[A-Z][a-z]/.test(first.text)) {
    first.text = first.text[0].toLowerCase() + first.text.slice(1);
  }
  return out;
}

// Build a regular expression that matches the plain text of a frame,
// with one capture group per slot (articles are matched but not captured).
export function frameRegex(frame) {
  let src = "^";
  for (const p of frame.parts) {
    if (!p.slot) src += escapeRegex(p.lit).replace(/ /g, "\\s+");
    else src += (p.article ? "(?:an?\\s+)" : "") + "(.+?)";
  }
  return new RegExp(src + "[.\\s]*$", "i");
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
