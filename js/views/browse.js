// The catalog (eight chapters, one per section), each chapter (a handful
// of its conjectures and its frames), and the shelves: address ranges of
// 32 volumes, as in the Library of Babel.

import { esc, fmtBig, roman, ARROW, entry, loading, todayISO, mountKaleidoscopes } from "./common.js";
import { typeName } from "./strips.js";
import { shelfOf, VOLUMES, WALLS } from "./conjecture.js";
import { Rng, freshSeed } from "../simplicius/prng.js";

export async function render(app, { match, token }) {
  const S = await app.S();
  if (!app.current(token)) return;
  const [, kind, arg] = match;
  if (kind === "section") return chapter(app, S, Number(arg), token);
  if (kind === "shelf") return shelf(app, S, arg, token);
  return catalog(app, S);
}

function sectionSize(S, id) {
  return S.frames.reduce((a, f, i) => (f.section === id ? a + S.library.sizes[i] : a), 0n);
}

function jumpForm() {
  return `<form class="jump" id="jump">
      <label class="visually-hidden" for="addr">Address</label>
      <input id="addr" class="field" placeholder="Go to an address, e.g. 1.7NTV-F7RD-GAD7-B" autocomplete="off" spellcheck="false">
      <button class="btn">Go</button>
    </form><p class="jump-msg" id="jump-msg"></p>`;
}

function wireJump(app, S) {
  const f = app.main.querySelector("#jump");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const A = S.library.parse(f.addr.value.trim());
    if (A === null) {
      app.main.querySelector("#jump-msg").textContent =
        "Not an address of this edition: 1. followed by base-32 digits, below the size of the library.";
      return;
    }
    app.navigate(`/c/${S.library.format(A)}`);
  });
}

function catalog(app, S) {
  app.setTitle("Catalog");
  app.main.innerHTML = `
  <div class="catalog">
    <section class="catalog-left">
      <div data-kaleido="catalog:brute-force" data-k="live"></div>
      <div class="caption">
        <div class="eyebrow">Catalog ∞</div>
        <h1 class="display">Brute force</h1>
        <div class="eyebrow">Life sciences</div>
      </div>
    </section>
    <section class="catalog-right" aria-label="Chapters">
      ${S.sections.map((s) => `
      <a class="chapter-row" href="/browse/section/${s.id}">
        <span class="c"><span class="eyebrow">Chapter ${roman(s.id)}</span><span class="t">${esc(s.title)}</span>
          <span class="n">${fmtBig(sectionSize(S, s.id))} conjectures</span></span>
        ${ARROW}
      </a>`).join("")}
      <a class="chapter-row" href="/browse/shelf/0">
        <span class="c"><span class="eyebrow">Appendix</span><span class="t">The shelves, in the order of the addresses</span>
          <span class="n">${fmtBig((S.N + VOLUMES - 1n) / VOLUMES)} shelves of ${VOLUMES} volumes</span></span>
        ${ARROW}
      </a>
      ${jumpForm()}
    </section>
  </div>`;
  mountKaleidoscopes(app.main);
  wireJump(app, S);
}

function frameHTML(f) {
  return f.parts.map((p) => (p.slot
    ? `${p.article ? "a(n) " : ""}<span class="slot-chip">${esc(typeName(p.type))}</span>`
    : esc(p.lit))).join("");
}

async function chapter(app, S, id, token) {
  const s = S.sections[id - 1];
  if (!s) return (await import("./notfound.js")).render(app, { token });
  app.setTitle(s.title);
  app.crumbs([{ label: `Chapter ${roman(id)}` }]);
  const frames = S.frames.map((f, i) => ({ f, i })).filter(({ f }) => f.section === id);
  const nextId = (id % S.sections.length) + 1;
  app.main.innerHTML = `
  <div class="page-top">
    ${id > 1 ? `<a class="tlink" href="/browse/section/${id - 1}">← Previous chapter</a>` : "<span></span>"}
    <a class="tlink" href="/browse/section/${nextId}">Next chapter ${ARROW}</a>
  </div>
  <div class="twocol">
    <section class="twocol-left"><div class="sticky">
      <div class="eyebrow">Chapter ${roman(id)}</div>
      <div class="round-wrap"><div class="round" data-kaleido="section:${s.slug}" data-k="round"></div></div>
      <h1 class="chapter-title">${esc(s.title)}</h1>
      <hr class="short-rule">
      <p>${esc(s.blurb)}</p>
      <p>${fmtBig(sectionSize(S, id))} conjectures from ${frames.length} frames. Here are twelve of them; another handful is one click away.</p>
      <button class="btn" id="again" type="button">Another handful</button>
    </div></section>
    <section class="twocol-right">
      <ol class="entries" id="sample">${loading()}</ol>
      <h2 class="section-head">The frames of this chapter</h2>
      <table class="frames-table"><tbody>
      ${frames.map(({ f, i }) => `<tr><td>${frameHTML(f)}</td><td class="num">${fmtBig(S.library.sizes[i])}</td></tr>`).join("")}
      </tbody></table>
    </section>
  </div>`;
  mountKaleidoscopes(app.main);
  let seed = `section:${id}:${todayISO()}`;
  const draw = async () => {
    const rng = new Rng(seed);
    const picks = Array.from({ length: 12 }, () => S.randomFrom(rng, id));
    const sums = await Promise.all(picks.map((p) => S.summary(p.frame, p.fillers)));
    if (!app.current(token)) return;
    app.main.querySelector("#sample").innerHTML = sums.map((x, k) => entry(x, roman(k + 1))).join("");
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
  app.crumbs([{ href: "/browse/shelf/0", label: "Shelves" }, { label: `Shelf ${fmtBig(k)}` }]);
  const first = k * VOLUMES;
  const last = first + VOLUMES - 1n < S.N ? first + VOLUMES - 1n : S.N - 1n;
  const randomShelf = new Rng(freshSeed()).big(shelves);
  app.main.innerHTML = `
  <div class="page-top">
    <a class="tlink" href="/browse/shelf/${k > 0n ? k - 1n : shelves - 1n}">← Previous shelf</a>
    <a class="tlink" href="/browse/shelf/${k + 1n < shelves ? k + 1n : 0n}">Next shelf ${ARROW}</a>
  </div>
  <div class="twocol">
    <section class="twocol-left"><div class="sticky">
      <div class="eyebrow">Shelf ${fmtBig(k)} of ${fmtBig(shelves)}</div>
      <div class="round-wrap"><div class="round" data-kaleido="shelf:${k}" data-k="round"></div></div>
      <h1 class="chapter-title">Hexagon ${fmtBig(loc.hexagon)}</h1>
      <div class="cover-title" style="font-size:15px;letter-spacing:3px">Wall ${loc.wall} · shelf ${loc.shelfNo}</div>
      <hr class="short-rule">
      <p>Each shelf holds ${VOLUMES} volumes, as in Borges's library; here five shelves make a wall and ${WALLS} walls a hexagon.
        This one holds the addresses from <span class="mono">${S.library.format(first)}</span> to <span class="mono">${S.library.format(last)}</span>.
        Neighbouring addresses are unrelated on purpose.</p>
      <a class="btn" href="/browse/shelf/${randomShelf}">Random shelf</a>
      ${jumpForm()}
    </div></section>
    <section class="twocol-right">
      <ol class="entries" id="vols"></ol>
    </section>
  </div>`;
  mountKaleidoscopes(app.main);
  wireJump(app, S);
  const ol = app.main.querySelector("#vols");
  const As = [];
  for (let A = first; A <= last; A++) As.push(A);
  ol.innerHTML = loading();
  const html = [];
  for (let i = 0; i < As.length; i += 8) {
    const sums = await Promise.all(As.slice(i, i + 8).map((A) => S.summaryAt(S.library.format(A))));
    if (!app.current(token)) return;
    sums.forEach((x, j) => html.push(entry(x, roman(i + j + 1))));
    ol.innerHTML = html.join("") + (html.length < As.length ? loading() : "");
  }
}
