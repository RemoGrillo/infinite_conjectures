// Home: the title, one conjecture drawn at random on every visit (its
// movable parts spin like the reels of a slot machine), and its
// kaleidoscope. Everything else lives in About and Methods.

import { esc, fmtBig, roman, ARROW, mountKaleidoscopes } from "./common.js";
import { stripsHTML, wireStrips } from "./strips.js";
import { spin, nudge } from "./reels.js";

export async function render(app, { token }) {
  const S = await app.S();
  if (!app.current(token)) return;
  app.setTitle("");

  let address = S.randomAddress();
  let sum = await S.summaryAt(address);
  if (!app.current(token)) return;

  app.main.innerHTML = `
  <div class="home">
    <section class="home-left">
      <h1 class="display">Infinite<br>Conjectures</h1>
      <hr class="short-rule">
      <p class="home-conj" id="conj"></p>
      <p class="home-meta" id="meta"></p>
      <p class="home-dare">No grants are offered. Test this conjecture yourself, with your own country's money.</p>
      <p class="visually-hidden" aria-live="polite" id="said"></p>
      <div class="btn-row">
        <button class="btn primary" id="another" type="button">Another</button>
        <a class="btn" id="read" href="/c/${address}">Read it</a>
        <a class="btn" href="/about">Learn more</a>
      </div>
    </section>
    <section class="home-right" aria-label="Kaleidoscope of this conjecture">
      <div data-kaleido="${address}" data-k="live" id="kal"></div>
      <div class="cover-caption">
        <div class="eyebrow">Catalog ∞<span class="sep"></span>Life sciences</div>
        <div class="cover-title" id="sec-title"></div>
        <p class="italic-line" id="sec-line"></p>
        <a class="tlink" href="/browse">Open catalog ${ARROW}</a>
      </div>
    </section>
  </div>`;

  const conj = app.main.querySelector("#conj");
  const meta = app.main.querySelector("#meta");
  const said = app.main.querySelector("#said");
  const read = app.main.querySelector("#read");
  const [kal] = mountKaleidoscopes(app.main);

  const showMeta = () => {
    meta.innerHTML = `Conjecture <span class="mono var-addr">${sum.address}</span> · one of ${fmtBig(S.N)}`;
    read.href = `/c/${sum.address}`;
    app.main.querySelector("#sec-title").textContent = sum.section.title;
    app.main.querySelector("#sec-line").textContent = `Chapter ${roman(sum.section.id)} of the catalog`;
    said.textContent = sum.title;
  };
  const pendingMeta = () => {
    meta.innerHTML = `Conjecture <span class="mono var-addr">1.····-····-····-·</span> · one of ${fmtBig(S.N)}`;
  };

  // the next conjecture is drawn in advance, so that Another answers at once
  let ahead = null;
  const prefetch = () => {
    const a = S.randomAddress();
    ahead = S.summaryAt(a).then((s) => s, () => null);
  };

  let running = null;
  const play = async (start) => {
    conj.innerHTML = stripsHTML(sum.segments);
    await document.fonts?.ready;
    if (!app.current(token)) return;
    pendingMeta();
    kal?.boost(true);
    running = spin(conj, S, { start });
    await running.done;
    running = null;
    kal?.boost(false);
    if (app.current(token)) { showMeta(); prefetch(); }
  };

  // a click or a key stops the reels at once
  const skip = (e) => {
    if (!running || !app.current(token)) return;
    if (e.type === "keydown" && ["Shift", "Control", "Alt", "Meta", "Tab"].includes(e.key)) return;
    running.skip();
  };
  document.addEventListener("pointerdown", skip, true);
  document.addEventListener("keydown", skip, true);
  const unhook = () => {
    document.removeEventListener("pointerdown", skip, true);
    document.removeEventListener("keydown", skip, true);
    window.removeEventListener("popstate", unhook);
  };
  window.addEventListener("popstate", unhook);
  document.addEventListener("click", function once(e) {
    if (e.target.closest("a")) { unhook(); document.removeEventListener("click", once); }
  });

  app.main.querySelector("#another").addEventListener("click", async () => {
    const start = performance.now();
    let s = ahead && await ahead;
    ahead = null;
    if (!s) s = await S.summaryAt(S.randomAddress());
    if (!app.current(token)) return;
    sum = s; address = s.address;
    kal?.setSeed(address);
    play(start);
  });

  // Queneau strips: turning one spins only that reel, briefly
  wireStrips(conj, () => sum.address, S, async (next, slot, d) => {
    if (running) return;
    const s = await S.summaryAt(next);
    if (!app.current(token)) return;
    sum = s; address = next;
    conj.innerHTML = stripsHTML(sum.segments);
    conj.querySelector(`.strip[data-slot="${slot}"] .flip[data-d="${d}"]`)?.focus({ preventScroll: true });
    kal?.setSeed(address);
    const r = nudge(conj, S, slot);
    await r?.done;
    showMeta();
  });

  play(performance.now());
}
