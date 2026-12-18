// Home: masthead, the exact size of the library, a demonstration conjecture
// with strips, and the issue of the day.

import { esc, fmtBig, card, plateCanvas, activatePlates, todayISO, longDate, loading } from "./common.js";
import { stripsHTML, wireStrips, refocus } from "./strips.js";
import { Simplicius } from "../simplicius/simplicius.js";

const FIRST = 4;   // cards shown per section before "Show all"

export async function render(app, { token }) {
  const S = await app.S();
  if (!app.current(token)) return;
  app.setTitle("");
  const date = todayISO();
  const issueNo = Simplicius.issueNumber(date);
  const totalTerms = Object.entries(S.lex.types).filter(([t]) => t !== "technique").reduce((a, [, v]) => a + v.count, 0);

  app.main.innerHTML = `
  <section class="intro">
    <svg class="mark" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round">
      <path d="M12 2.2 20.5 7.1v9.8L12 21.8 3.5 16.9V7.1Z"/><path d="M12 6.4 16.9 9.2v5.6L12 17.6 7.1 14.8V9.2Z" stroke-width="0.8"/>
      <path d="M12 2.2v4.2M20.5 16.9l-3.6-2.1M3.5 16.9l3.6-2.1" stroke-width="0.8"/></svg>
    <h1>Infinite Conjectures</h1>
    <p>An open catalog of every candidate discovery in biology that a grammar can state.
      The conjectures come from <em>Simplicius</em>, which is not a model but a combinatorial generator:
      sentence frames filled, by brute force and in your browser, from ${fmtBig(totalTerms)} terms of open biological vocabularies.
      Sooner or later one of them will be true.</p>
    <p class="count" title="Computed, not estimated">${fmtBig(S.N)}</p>
    <p class="count-note">conjectures in the library, exactly. Queneau stopped at 10<sup>14</sup>.</p>
    <div class="btn-row">
      <a class="btn primary" href="/random">Random conjecture</a>
      <a class="btn" href="/browse">Browse</a>
      <a class="btn" href="/about">About</a>
    </div>
  </section>

  <section class="column" style="margin-bottom:56px">
    <div class="demo" id="demo">${loading()}</div>
  </section>

  <section class="issue">
    <div class="issue-head">
      ${plateCanvas(`issue:${date}`, 480, 360, "cover")}
      <div class="eyebrow">Issue No. ${issueNo} · ${esc(longDate(date))}</div>
      <h2>The issue of the day</h2>
      <p>270 conjectures in eight sections, chosen by today's date. Tomorrow there will be 270 others; the library will not have changed.</p>
    </div>
    <div class="wide" id="issue">${loading()}</div>
  </section>`;
  activatePlates(app.main);

  // demonstration conjecture, the same for everyone today
  const demo = app.main.querySelector("#demo");
  let demoAddress = S.randomAddress(`demo:${date}`);
  const drawDemo = async (focus) => {
    const sum = await S.summaryAt(demoAddress);
    if (!app.current(token)) return;
    demo.innerHTML = `
      <div class="eyebrow"><span class="status">Conjecture</span> · ${esc(sum.section.title)}</div>
      <div class="demo-title">${stripsHTML(sum.segments)}</div>
      <p class="demo-help">Each underlined part is a strip: turn it with ‹ and › and the conjecture, and its address, change with it.
        Address <a class="mono" href="/c/${sum.address}">${sum.address}</a>.</p>`;
    if (focus) refocus(demo, ...focus);
  };
  wireStrips(demo, () => demoAddress, S, (next, slot, d) => { demoAddress = next; drawDemo([slot, d]); });
  await drawDemo();

  // the issue
  const issue = S.issue(date);
  const box = app.main.querySelector("#issue");
  const parts = [];
  for (const { section, entries } of issue) {
    const sums = await Promise.all(entries.slice(0, FIRST).map((e) => S.summary(e.frame, e.fillers)));
    if (!app.current(token)) return;
    parts.push(`<div class="section-block" data-section="${section.id}">
      <h3>${section.id}. ${esc(section.title)}</h3>
      <p class="blurb">${esc(section.blurb)}</p>
      <div class="cards">${sums.map(card).join("")}</div>
      <button class="btn more" data-more="${section.id}">Show all ${entries.length} in this section</button>
    </div>`);
  }
  box.innerHTML = parts.join("");
  activatePlates(box);
  box.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-more]");
    if (!b) return;
    b.disabled = true;
    b.textContent = "Opening…";
    const { entries } = issue[Number(b.dataset.more) - 1];
    const sums = await Promise.all(entries.slice(FIRST).map((x) => S.summary(x.frame, x.fillers)));
    const cards = b.parentElement.querySelector(".cards");
    cards.insertAdjacentHTML("beforeend", sums.map(card).join(""));
    activatePlates(cards);
    b.remove();
  });
}

