// Long pages (About, Methods): the title and a table of contents on the
// left, the text on the right.

import { esc } from "./common.js";

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function proseLayout(app, { eyebrow, title, html }) {
  app.main.innerHTML = `
  <div class="twocol">
    <section class="twocol-left"><div class="sticky">
      <div class="eyebrow">${esc(eyebrow)}</div>
      <h1 class="chapter-title">${esc(title)}</h1>
      <hr class="short-rule">
      <ol class="toc" id="toc"></ol>
    </div></section>
    <article class="twocol-right prose">${html}</article>
  </div>`;
  const toc = app.main.querySelector("#toc");
  const heads = [...app.main.querySelectorAll(".prose h2")];
  toc.innerHTML = heads.map((h, i) => {
    h.id ||= slug(h.textContent);
    return `<li><a href="#${h.id}"><span class="n">${String(i + 1).padStart(2, "0")}</span>${esc(h.textContent)}</a></li>`;
  }).join("");
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
