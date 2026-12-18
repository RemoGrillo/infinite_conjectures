// Reverse search, Babel-style. Type a term: the page gives the exact number
// of conjectures that contain it, computed by arithmetic, and lists the
// first ones in library order. Paste a title that belongs to the library:
// the page returns its address. Paste an address: the page opens it.

import { esc, fmtBig, listItem, loading } from "./common.js";
import { typeName } from "./strips.js";

// Types that appear in titles (techniques only appear in bodies).
const SEARCH_TYPES = ["microbe", "eukaryote", "creature", "molecule", "process", "function", "component",
  "family", "duf", "celltype", "anatomy", "feature", "habitat", "aminoacid", "codon", "substitution", "hedge"];

let indexPromise = null;   // Map type -> Map(lower label -> index), built once

function buildIndex(S, onProgress) {
  if (!indexPromise) {
    indexPromise = (async () => {
      const total = SEARCH_TYPES.reduce((a, t) => a + S.lex.types[t].blocks, 0);
      let done = 0;
      await Promise.all(SEARCH_TYPES.map((t) => S.lex.loadType(t, () => { done++; onProgress?.(done, total); })));
      const idx = new Map();
      for (const t of SEARCH_TYPES) {
        const m = new Map();
        S.lex.labels(t).forEach((l, i) => { const k = l.toLowerCase(); if (!m.has(k)) m.set(k, i); });
        idx.set(t, m);
      }
      return idx;
    })();
  }
  return indexPromise;
}

export async function render(app, { params, token }) {
  const S = await app.S();
  if (!app.current(token)) return;
  const q = (params.get("q") || "").trim();
  const pick = params.get("t");   // "type:index" of a chosen term
  app.setTitle(q ? `Search: ${q}` : "Search");
  app.main.innerHTML = `
  <div class="column">
    <header class="page-head"><h1>Reverse search</h1>
      <p>Type an organism, a process, a molecule or any other term: the library answers with the exact number of conjectures that contain it.
      Paste a title from the library and it returns its address. Nothing is indexed: the answers are arithmetic.</p></header>
    <form class="form-row" id="f" role="search">
      <label class="visually-hidden" for="q">Term, title or address</label>
      <input id="q" name="q" value="${esc(q)}" placeholder="e.g. tawny owl, glycolytic process, GAA" autocomplete="off" spellcheck="false">
      <button class="btn primary">Search</button>
    </form>
    <div id="out"></div>
  </div>`;
  const form = app.main.querySelector("#f");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = form.q.value.trim();
    app.navigate(`/search${v ? `?q=${encodeURIComponent(v)}` : ""}`);
  });
  const out = app.main.querySelector("#out");
  if (!q) {
    out.innerHTML = `<div class="callout"><p style="margin:0">Try <a href="/search?q=tawny%20owl">tawny owl</a>,
      <a href="/search?q=Escherichia%20coli">Escherichia coli</a>, <a href="/search?q=selenocysteine">selenocysteine</a>,
      <a href="/search?q=mitochondrion">mitochondrion</a> or <a href="/search?q=GAA">GAA</a>.</p></div>`;
    return;
  }

  // an address?
  const A = S.library.parse(q);
  if (A !== null) return app.navigate(`/c/${S.library.format(A)}`, { replace: true });

  out.innerHTML = loading("Loading the index of terms…");
  const idx = await buildIndex(S, (d, t) => {
    if (app.current(token)) out.innerHTML = loading(`Loading the index of terms: ${d} of ${t} blocks…`);
  });
  if (!app.current(token)) return;

  // a title?
  if (/\b(may|might|could)\b/i.test(q) && q.split(/\s+/).length > 4) {
    const sum = await S.recognize(q, async (t) => idx.get(t));
    if (!app.current(token)) return;
    if (sum) {
      out.innerHTML = `<div class="callout"><div class="eyebrow">This title is in the library</div>
        <ul class="list">${listItem(sum)}</ul></div>`;
      return;
    }
    out.innerHTML = `<div class="callout"><p style="margin:0">That sentence is not in the library: it does not match any of the
      ${S.frames.length} frames with terms from the lexicon. Searching its words as terms instead.</p></div>`;
  } else out.innerHTML = "";

  // terms
  const needle = q.toLowerCase();
  const hits = [];
  for (const t of SEARCH_TYPES) {
    for (const [label, i] of idx.get(t)) {
      if (!label.includes(needle)) continue;
      const score = (label === needle ? 0 : label.startsWith(needle) ? 1 : 2) * 1000 + label.length;
      hits.push({ t, i, label: S.lex.label(t, i), score });
    }
  }
  hits.sort((a, b) => a.score - b.score);
  if (!hits.length) {
    out.insertAdjacentHTML("beforeend", `<p>No term of the lexicon contains “${esc(q)}”. The library is vast, not complete.</p>`);
    return;
  }
  let chosen = hits[0];
  if (pick) {
    const [pt, pi] = pick.split(":");
    chosen = hits.find((h) => h.t === pt && h.i === Number(pi)) || chosen;
  }
  const others = hits.filter((h) => h !== chosen).slice(0, 24);
  out.insertAdjacentHTML("beforeend", `<div id="term">${loading()}</div>
    ${others.length ? `<h2 class="chapter-head" style="margin-top:30px">Other terms containing “${esc(q)}” (${hits.length - 1})</h2>
    <ul class="suggestions">${others.map((h) => `<li><a class="btn" style="padding:4px 11px;font-size:13px" href="/search?q=${encodeURIComponent(q)}&t=${h.t}:${h.i}">${
      h.t === "microbe" || h.t === "eukaryote" ? `<i>${esc(h.label)}</i>` : esc(h.label)}<span class="type">${esc(typeName(h.t))}</span></a></li>`).join("")}</ul>` : ""}`);

  const res = await S.containing(chosen.t, chosen.i, 12);
  if (!app.current(token)) return;
  const share = Number((res.total * 1000000n) / S.N) / 10000;
  const row = S.lex.row(chosen.t, chosen.i);
  app.main.querySelector("#term").innerHTML = `
    <div class="eyebrow">${esc(typeName(chosen.t))} · <span class="mono">${esc(row[1])}</span></div>
    <h2 style="margin:6px 0 4px">${chosen.t === "microbe" || chosen.t === "eukaryote" ? `<i>${esc(chosen.label)}</i>` : esc(chosen.label)}</h2>
    <p class="result-count">${fmtBig(res.total)}</p>
    <p class="muted" style="margin-top:0">conjectures contain this term, exactly: ${share < 0.0001 ? "less than 0.0001" : share}% of the library,
      in ${res.perFrame.length} of ${S.frames.length} frames. Every ${esc(typeName(chosen.t))} in the lexicon appears equally often.</p>
    ${res.perFrame.length ? `<h2 class="chapter-head" style="margin-top:24px">The first ones, in library order</h2>
    <ul class="list">${res.results.map(listItem).join("")}</ul>` : ""}`;
}
