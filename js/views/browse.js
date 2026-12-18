// Browse: the library by section (with its frames) and by shelf (address
// ranges of 32 volumes, as in the Library of Babel), and a jump to an address.

import { esc, fmtBig, card, plateCanvas, activatePlates, listItem, loading, todayISO } from "./common.js";
import { typeName } from "./strips.js";
import { shelfOf, VOLUMES, SHELVES, WALLS } from "./conjecture.js";
import { Rng, freshSeed } from "../simplicius/prng.js";

export async function render(app, { match, token }) {
  const S = await app.S();
  if (!app.current(token)) return;
  const [, kind, arg] = match;
  if (kind === "section") return section(app, S, Number(arg), token);
  if (kind === "shelf") return shelf(app, S, arg, token);
  return overview(app, S, token);
}

function tabs(active) {
  const t = (href, label, key) => `<a href="${href}"${active === key ? ' aria-current="page"' : ""}>${label}</a>`;
  return `<nav class="tabs">${t("/browse", "By section", "sections")}${t("/browse/shelf/0", "By shelf", "shelf")}</nav>`;
}

function jumpForm() {
  return `<form class="form-row" id="jump">
    <label class="visually-hidden" for="addr">Address</label>
    <input id="addr" class="mono-input" placeholder="Jump to an address, e.g. 1.7G4K-2M9X-…" autocomplete="off" spellcheck="false">
    <button class="btn">Go</button>
  </form><p class="muted" id="jump-msg" style="margin-top:-10px"></p>`;
}

function wireJump(app, S) {
  const f = app.main.querySelector("#jump");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = f.addr.value.trim();
    const A = S.library.parse(v);
    if (A === null) {
      app.main.querySelector("#jump-msg").textContent =
        "That is not an address of this edition: addresses look like 1. followed by base-32 digits, below the size of the library.";
      return;
    }
    app.navigate(`/c/${S.library.format(A)}`);
  });
}

function sectionSize(S, id) {
  return S.frames.reduce((a, f, i) => (f.section === id ? a + S.library.sizes[i] : a), 0n);
}

async function overview(app, S, token) {
  app.setTitle("Browse");
  app.main.innerHTML = `
  <div class="column">
    <header class="page-head"><h1>Browse the library</h1>
      <p>The library has ${S.sections.length} sections, ${S.frames.length} sentence frames and ${fmtBig(S.N)} conjectures.
      Walk it by section, or shelf by shelf in the order of the addresses.</p></header>
    ${tabs("sections")}
    ${jumpForm()}
    <div class="cards">${S.sections.map((s) => {
      const n = sectionSize(S, s.id);
      return `<a class="card" href="/browse/section/${s.id}">
        ${plateCanvas(`section:${s.slug}`)}
        <div><div class="eyebrow">Section ${s.id}</div>
        <div class="card-title">${esc(s.title)}</div>
        <div class="muted" style="font-size:13px;margin-top:4px">${esc(s.blurb)}</div>
        <div class="card-addr">${fmtBig(n)} conjectures</div></div></a>`;
    }).join("")}</div>
  </div>`;
  activatePlates(app.main);
  wireJump(app, S);
}

function frameHTML(f) {
  return f.parts.map((p) => (p.slot
    ? `${p.article ? "a(n) " : ""}<span class="slot-chip">${esc(typeName(p.type))}</span>`
    : esc(p.lit))).join("");
}

async function section(app, S, id, token) {
  const s = S.sections[id - 1];
  if (!s) return (await import("./notfound.js")).render(app, { token });
  app.setTitle(s.title);
  const frames = S.frames.map((f, i) => ({ f, i })).filter(({ f }) => f.section === id);
  app.main.innerHTML = `
  <div class="column">
    <header class="page-head"><div class="eyebrow">Section ${id}</div><h1>${esc(s.title)}</h1>
      <p>${esc(s.blurb)} ${fmtBig(sectionSize(S, id))} conjectures from ${frames.length} frames.</p></header>
    ${tabs("sections")}
    <h2 class="chapter-head">A handful from this section</h2>
    <div id="sample">${loading()}</div>
    <div class="btn-row" style="margin:18px 0 40px"><button class="btn" id="again">Another handful</button></div>
    <h2 class="chapter-head">The frames</h2>
    <table class="plain"><thead><tr><th>Frame</th><th style="text-align:right">Conjectures</th></tr></thead><tbody>
    ${frames.map(({ f, i }) => `<tr><td class="frame-text">${frameHTML(f)}</td><td class="num">${fmtBig(S.library.sizes[i])}</td></tr>`).join("")}
    </tbody></table>
  </div>`;
  let seed = `section:${id}:${todayISO()}`;
  const draw = async () => {
    const rng = new Rng(seed);
    const picks = Array.from({ length: 6 }, () => S.randomFrom(rng, id));
    const sums = await Promise.all(picks.map((p) => S.summary(p.frame, p.fillers)));
    if (!app.current(token)) return;
    const box = app.main.querySelector("#sample");
    box.innerHTML = `<div class="cards">${sums.map(card).join("")}</div>`;
    activatePlates(box);
  };
  app.main.querySelector("#again").addEventListener("click", () => { seed = freshSeed(); draw(); });
  await draw();
}

async function shelf(app, S, arg, token) {
  const shelves = (S.N + VOLUMES - 1n) / VOLUMES;
  let k;
  try { k = BigInt(arg); } catch { k = -1n; }
  if (k < 0n || k >= shelves) return (await import("./notfound.js")).render(app, { token });
  const loc = shelfOf(k * VOLUMES);
  app.setTitle(`Shelf ${k}`);
  const first = k * VOLUMES;
  const last = first + VOLUMES - 1n < S.N ? first + VOLUMES - 1n : S.N - 1n;
  const randomShelf = () => new Rng(freshSeed()).big(shelves);
  app.main.innerHTML = `
  <div class="column">
    <header class="page-head"><div class="eyebrow">Shelf ${fmtBig(k)} of ${fmtBig(shelves)}</div>
      <h1>Hexagon ${fmtBig(loc.hexagon)}, wall ${loc.wall}, shelf ${loc.shelfNo}</h1>
      <p>Each shelf holds ${VOLUMES} volumes, as in Borges's library; here five shelves make a wall and ${WALLS} walls a hexagon.
      This one holds the addresses from <span class="mono">${S.library.format(first)}</span> to <span class="mono">${S.library.format(last)}</span>.
      Neighbouring addresses are unrelated on purpose.</p></header>
    ${tabs("shelf")}
    ${jumpForm()}
    <div class="btn-row" style="justify-content:space-between;margin-bottom:12px">
      <a class="btn" href="/browse/shelf/${k > 0n ? k - 1n : shelves - 1n}">← Previous shelf</a>
      <a class="btn" href="/browse/shelf/${randomShelf()}">Random shelf</a>
      <a class="btn" href="/browse/shelf/${k + 1n < shelves ? k + 1n : 0n}">Next shelf →</a>
    </div>
    <ol class="list" id="vols" start="1"></ol>
  </div>`;
  wireJump(app, S);
  const ol = app.main.querySelector("#vols");
  for (let A = first; A <= last; A++) {
    ol.insertAdjacentHTML("beforeend", `<li data-a="${A}">${loading("…")}</li>`);
  }
  // load in order, a few at a time
  const items = [...ol.children];
  for (let i = 0; i < items.length; i += 8) {
    const batch = items.slice(i, i + 8);
    const sums = await Promise.all(batch.map((li) => S.summaryAt(S.library.format(BigInt(li.dataset.a)))));
    if (!app.current(token)) return;
    batch.forEach((li, j) => { li.outerHTML = listItem(sums[j]); });
  }
}
