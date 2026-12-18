// About: the text lives in content/about.html.

export async function render(app, { token }) {
  const r = await fetch("/content/about.html");
  const html = r.ok ? await r.text() : "<p>The About page could not be loaded.</p>";
  if (!app.current(token)) return;
  app.setTitle("About");
  app.main.innerHTML = `<article class="column prose about">${html}</article>`;
}
