// The theme: light for everyone, as in a printed catalog, whatever the
// system prefers. Dark is a choice made by hand in the footer and kept in
// localStorage (no cookie). This file is a classic script loaded in <head>,
// so the theme is set before the first paint.
(function () {
  var KEY = "ic-theme";
  var root = document.documentElement;
  function saved() {
    try { return localStorage.getItem(KEY) === "dark" ? "dark" : "light"; } catch (e) { return "light"; }
  }
  function apply(mode) {
    root.setAttribute("data-mode", mode);
    var bs = document.querySelectorAll("[data-theme]");
    for (var i = 0; i < bs.length; i++) bs[i].setAttribute("aria-pressed", String(bs[i].getAttribute("data-theme") === mode));
  }
  apply(saved());
  document.addEventListener("DOMContentLoaded", function () {
    apply(saved());
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-theme]");
      if (!b) return;
      var mode = b.getAttribute("data-theme") === "dark" ? "dark" : "light";
      try { if (mode === "dark") localStorage.setItem(KEY, "dark"); else localStorage.removeItem(KEY); } catch (err) { /* private mode */ }
      apply(mode);
    });
  });
})();
