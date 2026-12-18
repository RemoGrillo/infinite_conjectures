// Unknown paths, and addresses that are not in the library.

import { esc } from "./common.js";

export async function render(app, { address } = {}) {
  app.setTitle("Not found");
  app.main.innerHTML = `
  <div class="twocol">
    <section class="twocol-left"><div class="sticky">
      <div class="eyebrow">Not in the library</div>
      <h1 class="chapter-title">${address ? "No conjecture at this address" : "This page does not exist"}</h1>
      <hr class="short-rule">
      <p>${address
        ? `<span class="mono">${esc(address)}</span> is not an address of this edition. Addresses look like
           <span class="mono">1.</span> followed by base-32 digits, grouped by four, and stay below the size of the library.`
        : "Even an infinite library has a few gaps. The catalog is elsewhere."}</p>
      <div class="btn-row"><a class="btn primary" href="/random">Random conjecture</a><a class="btn" href="/browse">Open catalog</a></div>
    </div></section>
  </div>`;
}
