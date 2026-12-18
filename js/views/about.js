// About: the text lives in content/about.html.

import { proseLayout } from "./prose.js";

export async function render(app, { token }) {
  const r = await fetch("/content/about.html");
  const html = r.ok ? await r.text() : "<p>The About page could not be loaded.</p>";
  if (!app.current(token)) return;
  app.setTitle("About");
  app.crumbs([{ label: "About" }]);
  proseLayout(app, { eyebrow: "About", title: "Every conjecture, none of the evidence", html });
}
