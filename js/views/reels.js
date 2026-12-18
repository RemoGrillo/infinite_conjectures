// The slot machine: every movable part of a title is a reel. Inside a small
// window, other terms of the same type run past; the reels stop one after
// the other, left to right, and land on the terms of the address, which
// were decided before the first one moved. The final text is in the page
// from the start (transparent while the reels run), so nothing reflows.

import { esc } from "./common.js";
import { ITALIC_TYPES } from "../simplicius/frames.js";

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Terms of one type from the blocks that are already loaded.
function pool(S, type, n, seed) {
  const rows = [];
  for (const [key, block] of S.lex.blocks) {
    if (key.startsWith(`${type}/`)) rows.push(...block);
  }
  if (!rows.length) return [];
  let x = seed >>> 0 || 1;
  const out = [];
  for (let i = 0; i < n; i++) {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    out.push(rows[x % rows.length][0]);
  }
  return out;
}

const ease = (s) => 1 - Math.pow(1 - s, 3);

// Spin the reels inside `root` (elements .strip-text with data-type).
//   stops   times (ms from the start) at which each reel stops, in order
//   returns a promise resolved when every reel has stopped; .skip() ends it now
export function spin(root, S, { stops, onStop } = {}) {
  const reels = [...root.querySelectorAll(".strip-text[data-type]")];
  let skipNow = null;
  const done = new Promise((resolve) => {
    if (!reels.length || reducedMotion()) { resolve(); return; }
    const n = reels.length;
    stops = stops || defaultStops(n);
    const D = 520;                          // deceleration, ms
    const states = reels.map((el, k) => {
      const type = el.dataset.type;
      const T = stops[Math.min(k, stops.length - 1)];
      const rate = 16 / 1000;               // items per ms at full speed
      const M = Math.max(4, Math.round(rate * (T - (2 * D) / 3)));
      const v = M / (T - (2 * D) / 3);
      const terms = pool(S, type, M + 2, (k + 1) * 2654435761 ^ (Date.now() & 0xffff));
      const finalHTML = el.innerHTML;
      const capital = /^[A-Z]/.test(el.textContent);
      const item = (t) => {
        let s = t;
        if (capital && /^[a-z]/.test(s)) s = s[0].toUpperCase() + s.slice(1);
        return ITALIC_TYPES.has(type) ? `<i>${esc(s)}</i>` : esc(s);
      };
      const win = document.createElement("span");
      win.className = "reel";
      win.setAttribute("aria-hidden", "true");
      const items = terms.slice(0, M).map(item);
      items.push(finalHTML, item(terms[M] || ""));
      win.innerHTML = `<span class="reel-track">${items.map((h) => `<span class="reel-item">${h}</span>`).join("")}</span>`;
      el.classList.add("spinning");
      el.append(win);
      const h = el.getBoundingClientRect().height || 30;
      win.style.setProperty("--h", `${h}px`);
      return { el, win, h, track: win.firstChild, T, M, v, stopped: false };
    });

    const t0 = performance.now();
    let raf = 0;
    const finish = (s) => {
      if (s.stopped) return;
      s.stopped = true;
      s.win.remove();
      s.el.classList.remove("spinning");
      s.el.classList.add("landed");
      setTimeout(() => s.el.classList.remove("landed"), 400);
      onStop?.(states.indexOf(s), n);
    };
    const tick = (now) => {
      const t = now - t0;
      let running = 0;
      for (const s of states) {
        if (s.stopped) continue;
        const h = s.h;
        let p;
        if (t < s.T - D) p = s.v * t;
        else if (t < s.T) p = s.v * (s.T - D) + (s.v * D / 3) * ease((t - (s.T - D)) / D);
        else if (t < s.T + 260) {
          const u = (t - s.T) / 260;     // small bounce past the term, and back
          p = s.M + 0.16 * Math.sin(Math.PI * u) * (1 - u * 0.3);
        } else { finish(s); continue; }
        running++;
        s.track.style.transform = `translateY(${-p * h}px)`;
        s.win.classList.toggle("fast", t < s.T - D);
      }
      if (running) raf = requestAnimationFrame(tick);
      else resolve();
    };
    raf = requestAnimationFrame(tick);
    skipNow = () => {
      cancelAnimationFrame(raf);
      for (const s of states) finish(s);
      resolve();
    };
  });
  return { done, skip: () => skipNow?.() };
}

// The last reel stops at about 4 s; the first at 1.6 s.
export function defaultStops(n, last = 4000, first = 1600) {
  if (n <= 1) return [last];
  const step = Math.min(600, (last - first) / (n - 1));
  return Array.from({ length: n }, (_, k) => last - (n - 1 - k) * step);
}

// A short spin of one reel, after a strip is turned by hand.
export function nudge(root, S, slot) {
  const el = root.querySelector(`.strip[data-slot="${slot}"] .strip-text`);
  if (!el) return null;
  return spin({ querySelectorAll: () => [el] }, S, { stops: [650] });
}
