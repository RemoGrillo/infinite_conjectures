#!/usr/bin/env node
// Automatic checks for Simplicius. Run before every commit:
//
//   node tools/check.mjs              all checks, prints N
//   node tools/check.mjs --sample 200 also print 200 random titles to read
//
// Exits with status 1 if any check fails.

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Simplicius } from "../js/simplicius/simplicius.js";
import { Rng } from "../js/simplicius/prng.js";
import { article } from "../js/simplicius/grammar.js";
import { renderFigure } from "../js/simplicius/figure.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fetcher = (dir) => async (p) => JSON.parse(await readFile(path.join(ROOT, "lexicon", dir, p), "utf8"));

const args = process.argv.slice(2);
const sampleN = args.includes("--sample") ? Number(args[args.indexOf("--sample") + 1] || 200) : 0;
const quick = args.includes("--quick");

let failures = 0;
const fail = (msg) => { failures++; if (failures <= 40) console.log("  FAIL " + msg); };
const t0 = Date.now();
const section = (name) => console.log(`\n${name}`);

const S = await Simplicius.open(fetcher);
const L = S.library;
// The checks read every block anyway: load the whole lexicon once.
for (const type of Object.keys(S.lex.types)) await S.lex.loadType(type);

// ------------------------------------------------------------------ N
section("Library size");
const fmt = (n) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
console.log(`  frames: ${S.frames.length}`);
console.log(`  N = ${fmt(L.N)}  (about 10^${(L.N.toString().length - 1)})`);
console.log(`  address width: ${L.digits} base-32 digits, e.g. ${L.format(L.N - 1n)}`);
const sizes = L.sizes.map((s, i) => [i, s]).sort((a, b) => (b[1] > a[1] ? 1 : -1));
console.log(`  largest frame: #${sizes[0][0]} (${(Number(sizes[0][1] * 1000n / L.N) / 10)}% of N); smallest: #${sizes.at(-1)[0]} (${fmt(sizes.at(-1)[1])})`);
if (S.frames.length < 70) fail(`only ${S.frames.length} frames`);

// ------------------------------------------------------------------ bijection
section("Round trip address -> conjecture -> address");
{
  const rng = new Rng("check:roundtrip");
  const n = quick ? 10000 : 100000;
  let neighboursSameFrame = 0;
  for (let i = 0; i < n; i++) {
    const x = rng.big(L.N);
    const { frame, fillers } = L.fromOrdinal(x);
    if (L.ordinal(frame, fillers) !== x) { fail(`ordinal round trip at ${x}`); continue; }
    const A = L.permute(x);
    if (A < 0n || A >= L.N) fail(`permute out of range at ${x}`);
    if (L.unpermute(A) !== x) fail(`permutation round trip at ${x}`);
    const s = L.format(A);
    if (L.parse(s) !== A) fail(`string round trip ${s}`);
    if (L.parse(s.toLowerCase()) !== A) fail(`lower-case parse ${s}`);
    const loc = L.locate(s);
    if (loc.frame !== frame || loc.fillers.join() !== fillers.join()) fail(`locate ${s}`);
    if (i < 2000) {
      const nb = L.fromOrdinal(L.unpermute((A + 1n) % L.N));
      if (nb.frame === frame && nb.fillers.filter((v, j) => v === fillers[j]).length > 0) neighboursSameFrame++;
    }
  }
  // edges
  for (const A of [0n, 1n, L.N - 1n]) {
    if (L.permute(L.unpermute(A)) !== A) fail(`edge ${A}`);
    if (L.parse(L.format(A)) !== A) fail(`edge string ${A}`);
  }
  if (L.parse(L.format(L.N - 1n).replace(/.$/, "Z")) !== null && L.parse(L.format(L.N - 1n).replace(/.$/, "Z")) >= L.N) fail("parse accepted a number >= N");
  if (L.parse("2." + L.format(5n).slice(2)) !== null) fail("parse accepted another edition");
  console.log(`  ${n} samples; neighbours sharing a filler in the same frame: ${neighboursSameFrame}/2000`);
  if (neighboursSameFrame > 40) fail("neighbouring addresses look related");
}

// ------------------------------------------------------------------ determinism
section("Determinism");
{
  const S2 = await Simplicius.open(fetcher);
  const rng = new Rng("check:determinism");
  const n = quick ? 50 : 200;
  for (let i = 0; i < n; i++) {
    const a = L.format(rng.big(L.N));
    const c1 = await S.conjecture(a);
    const c2 = await S2.conjecture(a);
    const j1 = JSON.stringify(c1), j2 = JSON.stringify(c2);
    if (j1 !== j2) fail(`conjecture ${a} differs between two runs`);
    const f1 = renderFigure(c1), f2 = renderFigure(c2);
    if (f1 !== f2) fail(`figure ${a} differs between two runs`);
    if (c1.address !== a) fail(`canonical address ${c1.address} != ${a}`);
  }
  if (S.issue("2026-12-18").flatMap((s) => s.entries).length !== 270) fail("issue size is not 270");
  if (JSON.stringify(S.issue("2026-12-18")) !== JSON.stringify(S2.issue("2026-12-18"))) fail("issue differs");
  console.log(`  ${n} addresses rendered twice by two instances`);
}

// ------------------------------------------------------------------ form
section("Form of titles (1000 fills per frame)");
const MEDICAL = /\b(disease|disorder|syndrome|cancer|tumou?r|drug|therap|patient|clinic|pathogen|virulen|infect|toxin|vaccin|antibiotic|resistan|transmissib|lethal|weapon|an(a)?esthe|analges)/i;
function formErrors(text, html, segs) {
  const errs = [];
  if (/ {2}/.test(text)) errs.push("double space");
  if (/\s[,.]/.test(text)) errs.push("space before punctuation");
  if (/\bundefined\b|\bnull\b|\bNaN\b|\{|\}|\[object/.test(text)) errs.push("template leak");
  if ((html.match(/<i>/g) || []).length !== (html.match(/<\/i>/g) || []).length) errs.push("unclosed italics");
  if (text.length < 30 || text.length > 260) errs.push(`length ${text.length}`);
  if (!/^[A-Z0-9<]/.test(html)) errs.push("does not start with a capital");
  // articles inserted by the grammar, and the word that follows them
  segs.forEach((s, i) => {
    const m = !s.type && s.text.match(/(?:^|\s)(a|an|A|An) $/);
    if (!m || !segs[i + 1]) return;
    const art = m[1].toLowerCase(), word = segs[i + 1].text.split(" ")[0];
    if (article(word) !== art) errs.push(`"${art} ${word}"`);
    if (art === "an" && /^[bcdfgjkpqtvwz][a-z]/.test(word)) errs.push(`"an ${word}"`);
    if (art === "a" && /^[aio][a-z]/.test(word)) errs.push(`"a ${word}"`);
  });
  if (MEDICAL.test(text)) errs.push("medical vocabulary");
  return errs;
}
{
  const rng = new Rng("check:form");
  const per = quick ? 100 : 1000;
  let n = 0;
  const perFrameErr = new Map();
  for (const f of S.frames) {
    for (let k = 0; k < per; k++) {
      const fillers = f.slots.map((t) => rng.int(S.lex.count(t)));
      const sum = await S.summary(f.id, fillers);
      n++;
      const errs = formErrors(sum.title, sum.titleHTML, sum.segments);
      if (errs.length) {
        perFrameErr.set(f.id, (perFrameErr.get(f.id) || 0) + 1);
        fail(`frame ${f.id}: ${errs.join(", ")}: ${sum.title}`);
      }
    }
  }
  console.log(`  ${n} titles checked`);
}

section("Form of bodies");
{
  const rng = new Rng("check:bodies");
  const n = quick ? 50 : 1000;
  for (let i = 0; i < n; i++) {
    // the first is a conjecture that once showed both faults
    const c = await S.conjecture(i ? L.format(rng.big(L.N)) : "1.0JW0-9YKT-6C54-5");
    const parts = [c.significance, c.summary, c.card.text, c.questions.lead,
      ...c.evidence.flatMap((e) => [e.heading, e.body]),
      ...c.questions.items.flatMap((q) => [q.q, q.a]),
      ...c.references.flatMap((r) => [r.title, r.authors, r.journal, r.gloss]),
      ...c.data.map((d) => d.name)];
    for (const p of parts) {
      const plain = p.replace(/<[^>]+>/g, "");
      // a sentence that names two terms must name two different ones
      const twice = plain.match(/(?:^|[\s(])([A-Za-z][^.,;:()]{5,}?) and \1(?![\w-])/);
      if (twice) fail(`the same term twice in ${c.address}: "${twice[1]}"`);
      if (/undefined|NaN|\[object|\{|\}/.test(p)) fail(`template leak in ${c.address}: ${p}`);
      if (/ {2}|\s[,.](?!\d)/.test(p.replace(/<[^>]+>/g, ""))) fail(`spacing in ${c.address}: ${p}`);
      if ((p.match(/<i>/g) || []).length !== (p.match(/<\/i>/g) || []).length) fail(`italics in ${c.address}: ${p}`);
    }
    for (const r of c.references) {
      if (/\b10\.\d{4,}\//.test(r.id) || !/^BABEL-\d{7}$/.test(r.id)) fail(`reference id ${r.id}`);
      if (r.year <= 2026) fail(`reference year ${r.year} is not in the future`);
    }
    for (const d of c.data) if (!/^(BABEL-\d{7}|HEXAGON-\d{4}\.\d{2})$/.test(d.id)) fail(`data id ${d.id}`);
    if (!c.links.pubmed.startsWith("https://pubmed.ncbi.nlm.nih.gov/?term=")) fail("pubmed link");
    // figure labels: never reduced to dots, never starting with them
    const svg = renderFigure(c);
    for (const m of svg.matchAll(/<tspan[^>]*>([^<]*)<\/tspan>/g)) {
      const l = m[1].trim();
      if (!l || /^…/.test(l) || !l.replace(/[…\s.]/g, "")) fail(`figure label "${l}" in ${c.address} (${c.figure})`);
    }
  }
  console.log(`  ${n} bodies and their figures checked`);
}

// ------------------------------------------------------------------ search
section("Reverse search");
{
  const rng = new Rng("check:search");
  // counts: brute-force check on a tiny library is not possible, so check the
  // formula against the per-frame definition and summing frames.
  for (const type of ["eukaryote", "molecule", "process", "codon"]) {
    const { total, per } = L.countContaining(type);
    const n = BigInt(S.lex.count(type));
    let manual = 0n;
    for (const { frame } of per) {
      const m = S.frames[frame].slots.filter((t) => t === type).length;
      manual += L.sizes[frame] - (L.sizes[frame] / n ** BigInt(m)) * (n - 1n) ** BigInt(m);
    }
    if (manual !== total) fail(`count for ${type}`);
  }
  // titles are recognized
  const index = new Map();
  const labelIndex = async (type) => {
    if (!index.has(type)) {
      const m = new Map();
      S.lex.labels(type).forEach((l, i) => { const k = l.toLowerCase(); if (!m.has(k)) m.set(k, i); });
      index.set(type, m);
    }
    return index.get(type);
  };
  const n = quick ? 50 : 300;
  let ok = 0;
  for (let i = 0; i < n; i++) {
    const { frame, fillers } = S.randomFrom(rng);
    const sum = await S.summary(frame, fillers);
    const back = await S.recognize(sum.title, labelIndex);
    if (back && back.title === sum.title) ok++;
  }
  console.log(`  ${ok}/${n} pasted titles recognized`);
  if (ok < n * 0.97) fail(`only ${ok}/${n} titles recognized`);
}

// ------------------------------------------------------------------ samples
if (sampleN) {
  section(`${sampleN} sample titles`);
  const rng = new Rng("check:sample:" + Date.now());
  for (let i = 0; i < sampleN; i++) {
    const { frame, fillers } = S.randomFrom(rng);
    const sum = await S.summary(frame, fillers);
    console.log(`  [${String(frame).padStart(2)}] ${sum.title}`);
  }
}

console.log(`\n${failures ? `${failures} FAILURE(S)` : "all checks passed"} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(failures ? 1 : 0);
