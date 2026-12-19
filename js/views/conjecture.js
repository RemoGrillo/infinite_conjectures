// A conjecture page, in three columns: an index of the page and its topics;
// the title (with Queneau strips), significance, summary, figure, evidence,
// follow-ups, apocryphal data and references; and a rail with the grant
// that does not exist, the citation, the link and the shelf. Below:
// related conjectures, then the notice.

import { esc, fmtBig, roman, ARROW, PLUS, CROSS, mountKaleidoscopes, copyWithFeedback } from "./common.js";
import { stripsHTML, wireStrips, refocus, typeName } from "./strips.js";
import { spinAll, spinAddress, addressHTML, nudge } from "./reels.js";
import { renderFigure, figureCaption, renderChart } from "../simplicius/figure.js";
import { NOTICE } from "../simplicius/simplicius.js";
import { Rng } from "../simplicius/prng.js";

export const VOLUMES = 32n, SHELVES = 5n, WALLS = 4n;

export function shelfOf(A) {
  A = BigInt(A);
  const shelf = A / VOLUMES;
  return {
    shelf,
    volume: Number(A % VOLUMES) + 1,
    shelfNo: Number(shelf % SHELVES) + 1,
    wall: Number((shelf / SHELVES) % WALLS) + 1,
    hexagon: shelf / (SHELVES * WALLS),
  };
}

const COPY_ICON = `<svg viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.1"><rect x="4.5" y="4.5" width="8" height="8" rx="1"/><path d="M9.5 4.5v-3h-8v8h3"/></svg>`;
const LINK_ICON = `<svg viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M6 8a2.6 2.6 0 0 0 3.7 0l2.2-2.2a2.6 2.6 0 0 0-3.7-3.7l-.9.9M8 6a2.6 2.6 0 0 0-3.7 0L2.1 8.2a2.6 2.6 0 0 0 3.7 3.7l.9-.9"/></svg>`;
const OUT = `<svg class="arrow-svg" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.1"><path d="M3 9 9.5 2.5M4 2.5h5.5V8"/></svg>`;

const INDEX = [["summary", "Summary"], ["evidence", "Supporting evidence"], ["followups", "Potential follow-ups"],
  ["data", "Data"], ["references", "References"], ["related", "Related"]];

function acc(n, head, body) {
  return `<div class="acc-row">
    <button class="acc-btn" type="button" aria-expanded="false"><span class="n">${n}</span><span>${head}</span><span class="plus">${PLUS}</span></button>
    <div class="acc-body" hidden>${body}</div>
  </div>`;
}

function fold(id, title, count, body) {
  return `<section class="box fold anchor" id="${id}">
    <button class="box-btn" type="button" aria-expanded="false"><h2>${title}</h2><span class="count">${count}</span><span class="plus">${PLUS}</span></button>
    <div class="box-body" hidden>${body}</div>
  </section>`;
}

export async function render(app, { match, token }) {
  const S = await app.S();
  const requested = match[1];
  const c = await S.conjecture(requested);
  if (!app.current(token)) return;
  if (!c) {
    const nf = await import("./notfound.js");
    return nf.render(app, { token, address: requested });
  }
  const state = history.state || {};
  if (c.address !== requested) history.replaceState(state, "", `/c/${c.address}`);
  app.setTitle(c.title.length > 90 ? c.title.slice(0, 88) + "…" : c.title);
  app.crumbs([{ href: `/browse/section/${c.section.id}`, label: `Chapter ${roman(c.section.id)}` }, { label: `Conjecture ${c.address}` }]);

  const loc = shelfOf(c.number);
  const prevAddr = S.neighbour(c.address, -1), nextAddr = S.neighbour(c.address, 1);
  const rr = new Rng(`related:${c.address}`);
  const sib = S.randomFrom(rr, c.section.id);
  const [prev, next, same] = await Promise.all([S.summaryAt(prevAddr), S.summaryAt(nextAddr), S.summary(sib.frame, sib.fillers)]);
  if (!app.current(token)) return;

  const chips = [`<a class="chip" href="/browse/section/${c.section.id}">${esc(c.section.title)}</a>`,
    ...c.topics.map((t) => `<a class="chip" href="/search?q=${encodeURIComponent(t.label)}" title="${esc(typeName(t.type))}">${
      t.type === "microbe" || t.type === "eukaryote" ? `<i>${esc(t.label)}</i>` : esc(t.label)}</a>`)];
  const relCard = (sum, label) => `<a class="rel-card" href="/c/${sum.address}">
      <div data-kaleido="${sum.address}" data-k="still"></div>
      <div class="eyebrow">${label}</div>
      <div class="t">${sum.titleHTML}</div>
      <span class="a">${sum.address}</span></a>`;

  app.main.innerHTML = `
  <div class="conj">
    <nav class="rail" aria-label="On this page"><div class="rail-inner">
      <ol class="rail-index">${INDEX.map(([id, label], i) => `<li><a href="#${id}" data-target="${id}"><span class="n">${String(i + 1).padStart(2, "0")}</span>${label}</a></li>`).join("")}</ol>
      <div class="rail-group"><h2 class="rail-head">Topics</h2><div class="chips">${chips.join("")}</div></div>
    </div></nav>

    <article class="conj-main">
      <div class="conj-top"><a class="tlink" href="/c/${nextAddr}">Next conjecture ${ARROW}</a></div>
      <h1 class="conj-title" id="title">${stripsHTML(c.segments)}</h1>
      <hr class="short-rule">
      <p class="conj-addr">Conjecture <span class="var-addr" id="addr">${addressHTML(c.address)}</span></p>

      <div class="column">
        <section class="sig" id="sig" aria-labelledby="sig-h">
          <div class="sig-head"><h2 id="sig-h">Significance if true</h2>
            <button class="sig-close" type="button" aria-label="Hide the significance">${CROSS}</button></div>
          <p>${c.significance}</p>
        </section>

        <section class="summary anchor" id="summary" aria-label="Summary"><p>${c.summary}</p></section>

        <figure>
          <div class="figure">${renderFigure(c)}</div>
          <figcaption class="figcap"><b>Fig. 1</b><span>${esc(figureCaption(c))}</span></figcaption>
        </figure>

        <section class="anchor" id="evidence">
          <div class="sec-head"><h2>Supporting evidence</h2><button class="tlink" type="button" id="open-all">Open all</button></div>
          ${c.evidence.map((e, i) => acc(i + 1, e.heading,
            `<p class="invented">Invented evidence</p><p>${e.body}</p><div class="chart">${renderChart(e.chart)}</div>`)).join("")}
        </section>

        <section class="box anchor" id="followups">
          <h2>Potential follow-ups</h2>
          <p class="lead">${c.questions.lead}</p>
          ${c.questions.items.map((q, i) => acc(i + 1, q.q, `<p>${q.a}</p>`)).join("")}
        </section>

        ${fold("data", "Data", `${c.data.length} sources`, `
          <ul class="data">${c.data.map((d) => `<li><span>${d.name}</span><span><span class="id">${d.id}</span> · ${esc(d.size)}</span></li>`).join("")}</ul>
          <p class="apocrypha-note">These datasets do not exist. Their identifiers imitate no real repository.</p>`)}
        ${fold("references", "References", `${c.references.length} works`, `
          <ol class="refs">${c.references.map((r) => `
            <li>${esc(r.authors)} (${r.year}). “${r.title}.” <i>${esc(r.journal)}</i> ${esc(r.where)}. <span class="id">${r.id}</span>
              <span class="gloss">${esc(r.gloss)}</span></li>`).join("")}</ol>
          <p class="apocrypha-note">Every author, journal, year and identifier above is invented. None of these papers exists.</p>`)}
      </div>
    </article>

    <aside class="rail rail-right" aria-label="Take part"><div class="rail-inner">
      <div class="rail-group">
        <h2 class="rail-head">Take part</h2>
        <button class="rail-btn strong" type="button" id="grant" aria-expanded="false"><span>Apply for a grant</span>${ARROW}</button>
        <p class="rail-note" id="grant-note" hidden>Funding available: <b>${c.funding}</b>. There is nothing to apply to, and no form.</p>
        <a class="rail-btn" href="${esc(c.links.pubmed)}" rel="noopener noreferrer" target="_blank"><span>Search PubMed</span>${OUT}</a>
        <a class="rail-btn" href="${esc(c.links.europepmc)}" rel="noopener noreferrer" target="_blank"><span>Search Europe PMC</span>${OUT}</a>
        <p class="rail-note">Real searches of the literature for this conjecture's terms.</p>
      </div>
      <div class="rail-group">
        <h2 class="rail-head">Cite</h2>
        <button class="rail-btn plain" type="button" id="cite"><span class="lbl">Copy</span>${COPY_ICON}</button>
      </div>
      <div class="rail-group">
        <h2 class="rail-head">Share</h2>
        <div class="share-row"><button class="square" type="button" id="share" title="Copy link" aria-label="Copy link">${LINK_ICON}</button></div>
      </div>
      <div class="rail-group">
        <h2 class="rail-head">Versions</h2>
        <ul class="versions"><li>Edition ${c.edition}, Dec 18, 2026</li></ul>
      </div>
      <div class="rail-group">
        <h2 class="rail-head">Shelf</h2>
        <p class="where"><a href="/browse/shelf/${loc.shelf}">Hexagon ${fmtBig(loc.hexagon)}, wall ${loc.wall}, shelf ${loc.shelfNo}, volume ${loc.volume}</a></p>
      </div>
    </div></aside>
  </div>

  <section class="related anchor" id="related" aria-label="Related conjectures">
    <div class="rel-head"><h2>Related<br>conjectures</h2></div>
    ${relCard(prev, "Previous address")}
    ${relCard(next, "Next address")}
    ${relCard(same, `Chapter ${roman(c.section.id)}`)}
    <div class="rel-tail"><a href="/browse" style="text-decoration:none"><h2>All<br>conjectures</h2></a></div>
  </section>
  <p class="notice">${esc(NOTICE)}</p>`;

  mountKaleidoscopes(app.main);
  const main = app.main;

  // significance can be closed
  main.querySelector(".sig-close").addEventListener("click", () => main.querySelector("#sig").remove());

  // accordions
  const setOpen = (btn, open) => {
    btn.setAttribute("aria-expanded", String(open));
    btn.nextElementSibling.hidden = !open;
  };
  main.addEventListener("click", (e) => {
    const b = e.target.closest(".acc-btn, .box-btn");
    if (b) setOpen(b, b.getAttribute("aria-expanded") !== "true");
  });
  const openAll = main.querySelector("#open-all");
  openAll.addEventListener("click", () => {
    const btns = [...main.querySelectorAll("#evidence .acc-btn")];
    const open = btns.some((b) => b.getAttribute("aria-expanded") !== "true");
    btns.forEach((b) => setOpen(b, open));
    openAll.textContent = open ? "Close all" : "Open all";
  });
  // following an index link opens the folded box
  main.querySelector(".rail-index").addEventListener("click", (e) => {
    const a = e.target.closest("a[data-target]");
    if (!a) return;
    const box = main.querySelector(`#${a.dataset.target} > .box-btn`);
    if (box) setOpen(box, true);
  });

  // the grant
  const grant = main.querySelector("#grant");
  grant.addEventListener("click", () => {
    const note = main.querySelector("#grant-note");
    note.hidden = !note.hidden;
    grant.setAttribute("aria-expanded", String(!note.hidden));
  });

  // cite and share
  const url = `${location.origin}/c/${c.address}`;
  main.querySelector("#cite").addEventListener("click", (e) => copyWithFeedback(e.currentTarget,
    `Misanthropic Simplicius (edition ${c.edition}). “${c.title}.” Infinite Conjectures, ${c.address}. ${url}. Procedurally generated; no evidence exists.`));
  main.querySelector("#share").addEventListener("click", (e) => copyWithFeedback(e.currentTarget, url));

  // the index follows the reader
  const links = [...main.querySelectorAll(".rail-index a")];
  const onScroll = () => {
    if (!app.current(token)) { window.removeEventListener("scroll", onScroll); return; }
    let active = links[0];
    for (const a of links) {
      const t = document.getElementById(a.dataset.target);
      if (t && t.getBoundingClientRect().top < 160) active = a;
    }
    links.forEach((a) => a.classList.toggle("active", a === active));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Queneau strips
  const title = main.querySelector("#title");
  wireStrips(title, () => c.address, S, (nextA, slot, d) => {
    app.navigate(`/c/${nextA}`, { replace: true, keepScroll: true, state: { nudge: slot, d } });
  });
  if (state.nudge !== undefined) {
    refocus(title, state.nudge, state.d);
    nudge(title, S, state.nudge);
    const ad = main.querySelector("#addr");
    if (ad) spinAddress(ad, { stops: [300, 700] });
    history.replaceState(null, "", location.href);
  }

  // arriving from Random: the reels spin, then the address appears
  if (state.spin) {
    history.replaceState(null, "", location.href);
    await document.fonts?.ready;
    if (!app.current(token)) return;
    const run = spinAll(title, S, main.querySelector("#addr"), { start: state.t0 });
    const skip = (e) => {
      if (e.type === "keydown" && ["Shift", "Control", "Alt", "Meta", "Tab"].includes(e.key)) return;
      run.skip();
    };
    document.addEventListener("pointerdown", skip, true);
    document.addEventListener("keydown", skip, true);
    await run.done;
    document.removeEventListener("pointerdown", skip, true);
    document.removeEventListener("keydown", skip, true);
  }
}
