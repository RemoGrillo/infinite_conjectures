// Router and application shell. Real paths through the History API:
//   /                 home and issue of the day
//   /c/<address>      a conjecture
//   /random           a random conjecture (redirects)
//   /browse[/section/<n> | /shelf/<k>]
//   /search?q=...
//   /about, /methods

import { Simplicius } from "./simplicius/simplicius.js";
import { browserFetcher } from "./simplicius/lexicon.js";
import { destroyAll } from "./kaleido.js";

const main = document.getElementById("main");

const app = {
  main,
  simplicius: null,
  ready: null,
  token: 0,

  async S() {
    if (!this.ready) this.ready = Simplicius.open((dir) => browserFetcher(`/lexicon/${dir}`));
    this.simplicius = await this.ready;
    return this.simplicius;
  },

  navigate(url, { replace = false, keepScroll = false, state = null } = {}) {
    if (replace) history.replaceState(state, "", url);
    else history.pushState(state, "", url);
    return route({ keepScroll });
  },

  // The path in the top bar: [{ href, label }], after "Catalog ∞".
  crumbs(items = []) {
    const nav = document.getElementById("crumbs");
    const tri = `<span class="tri" aria-hidden="true">▶</span>`;
    nav.innerHTML = [`<a href="/browse">Catalog ∞</a>`,
      ...items.map((c) => (c.href ? `<a href="${c.href}">${c.label}</a>` : `<span>${c.label}</span>`))].join(tri);
  },

  setTitle(title) {
    document.title = title ? `${title} · Infinite Conjectures` : "Infinite Conjectures";
  },

  // True while the view that asked is still the current one.
  current(token) { return token === this.token; },
};

const ROUTES = [
  [/^\/$/, () => import("./views/home.js")],
  [/^\/c\/([^/]+)\/?$/, () => import("./views/conjecture.js")],
  [/^\/random\/?$/, null],
  [/^\/browse(?:\/(section|shelf)\/([^/]+))?\/?$/, () => import("./views/browse.js")],
  [/^\/search\/?$/, () => import("./views/search.js")],
  [/^\/about\/?$/, () => import("./views/about.js")],
  [/^\/methods\/?$/, () => import("./views/methods.js")],
];

async function route({ keepScroll = false } = {}) {
  const token = ++app.token;
  const path = decodeURIComponent(location.pathname);
  const params = new URLSearchParams(location.search);
  try {
    for (const [re, load] of ROUTES) {
      const m = path.match(re);
      if (!m) continue;
      if (!load) {   // /random
        const S = await app.S();
        return app.navigate(`/c/${S.randomAddress()}`, { replace: true, state: { spin: true, t0: performance.now() } });
      }
      const view = await load();
      if (!app.current(token)) return;
      destroyAll();
      app.crumbs();
      await view.render(app, { match: m, params, token });
      if (!keepScroll && app.current(token)) window.scrollTo(0, 0);
      return;
    }
    const view = await import("./views/notfound.js");
    destroyAll();
    app.crumbs();
    await view.render(app, { token });
  } catch (err) {
    console.error(err);
    if (!app.current(token)) return;
    main.innerHTML = `<div class="twocol"><div class="twocol-left"><div class="sticky"><div class="eyebrow">Error</div>
      <h1 class="chapter-title">Something went wrong</h1><hr class="short-rule">
      <p>The library could not be opened (${String(err.message || err).replace(/</g, "&lt;")}). Try reloading the page.</p></div></div></div>`;
  }
}

// Intercept same-origin links.
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest("a");
  if (!a || a.target || a.hasAttribute("download")) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return;
  if (/^\/(lexicon|assets|content)\//.test(url.pathname)) return;
  e.preventDefault();
  if (url.pathname === "/random") { app.navigate("/random"); return; }
  if (url.pathname === location.pathname && url.search === location.search && url.hash) {
    document.getElementById(url.hash.slice(1))?.scrollIntoView();
    return;
  }
  app.navigate(url.pathname + url.search + url.hash);
});

window.addEventListener("popstate", () => route());
route();
