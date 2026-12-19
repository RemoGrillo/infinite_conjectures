// The slot machine: every movable part of a title is a reel. Inside a small
// window one line high, other terms of the same type run past; the reels stop
// one after the other, left to right, and land on the terms of the address,
// which were decided before the first one moved. The final text is in the
// page from the start (transparent while the reels run), so nothing reflows;
// a term that wraps gets one window per line.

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
const D = 400;                            // deceleration, ms
const B = 220;                            // the small bounce after it, ms

// The block that holds the title: reel windows are placed inside it.
const hostOf = (el) => el.closest("p, h1, h2, h3, li, div") || el.parentElement;

// The line fragments of an inline term, each with the words that fall on it.
function fragments(el, host) {
  const hr = host.getBoundingClientRect();
  const ox = hr.left + host.clientLeft - host.scrollLeft;
  const oy = hr.top + host.clientTop - host.scrollTop;
  const rects = [...el.getClientRects()].filter((r) => r.width > 0.5);
  const frags = rects.map((r) => ({ r, words: [] }));
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const m of node.data.matchAll(/\S+/g)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const wr = range.getBoundingClientRect();
      const cy = wr.top + wr.height / 2;
      let best = frags[0], bd = Infinity;
      for (const f of frags) {
        const d = Math.abs(f.r.top + f.r.height / 2 - cy);
        if (d < bd) { bd = d; best = f; }
      }
      best?.words.push(m[0]);
    }
  }
  return frags.filter((f) => f.words.length).map((f) => ({
    left: f.r.left - ox, top: f.r.top - oy, width: f.r.width, height: f.r.height, text: f.words.join(" "),
  }));
}

// Spin the reels inside `root` (elements .strip-text with data-type).
//   stops     times (ms from `start`) at which each reel is still, bounce included
//   start     performance.now() of the click that asked for the spin
//   selector  the elements that are reels (default: the strips of a title)
//   terms     (el, n, seed) => n strings to run past (default: lexicon terms)
//   returns { done, skip }: done resolves when every reel has stopped
export function spin(root, S, { stops, start, onStop, selector = ".strip-text[data-type]", terms: termsOf } = {}) {
  const reels = [...root.querySelectorAll(selector)];
  let skipNow = null;
  const done = new Promise((resolve) => {
    if (!reels.length || reducedMotion()) { resolve(); return; }
    const n = reels.length;
    stops = stops || defaultStops(n);
    const now0 = performance.now();
    const late = start && start <= now0 && now0 - start < 3000 ? now0 - start : 0;
    const states = reels.map((el, k) => {
      const type = el.dataset.type;
      const host = hostOf(el);
      if (getComputedStyle(host).position === "static") host.style.position = "relative";
      const lh = parseFloat(getComputedStyle(host).lineHeight) || el.getBoundingClientRect().height || 30;
      // the time the reel starts to bounce, measured from now
      const T = Math.max(D + 100 + k * 60, stops[Math.min(k, stops.length - 1)] - B - late);
      const rate = 16 / 1000;               // items per ms at full speed
      const M = Math.max(4, Math.round(rate * (T - (2 * D) / 3)));
      const v = M / (T - (2 * D) / 3);
      const italic = !!el.querySelector("i") || ITALIC_TYPES.has(type);
      const capital = /^[A-Z]/.test(el.textContent);
      const cs = getComputedStyle(el);
      const color = cs.color;                      // the tint of this part
      const look = `font-family:${cs.fontFamily};font-size:${cs.fontSize};font-weight:${cs.fontWeight};` +
        `font-style:${cs.fontStyle};font-variant-numeric:${cs.fontVariantNumeric};letter-spacing:${cs.letterSpacing};text-transform:${cs.textTransform}`;
      const item = (t, cap) => {
        let s = t;
        if (cap && /^[a-z]/.test(s)) s = s[0].toUpperCase() + s.slice(1);
        return italic ? `<i>${esc(s)}</i>` : esc(s);
      };
      const wins = fragments(el, host).map((f, j) => {
        const seed = (k + 1) * 2654435761 ^ (j + 1) * 40503 ^ (Date.now() & 0xffff);
        const terms = termsOf ? termsOf(el, M + 2, seed) : pool(S, type, M + 2, seed);
        const items = terms.slice(0, M).map((t) => item(t, capital && j === 0));
        items.push(italic ? `<i>${esc(f.text)}</i>` : esc(f.text), item(terms[M] || "", false));
        const win = document.createElement("span");
        win.className = "reel";
        win.style.cssText = look;
        win.style.color = color;
        win.setAttribute("aria-hidden", "true");
        win.style.cssText += `;left:${f.left}px;top:${f.top + f.height / 2 - lh / 2}px;width:${f.width}px;--h:${lh}px`;
        win.innerHTML = `<span class="reel-track">${items.map((h) => `<span class="reel-item">${h}</span>`).join("")}</span>`;
        host.append(win);
        return win;
      });
      el.classList.add("spinning");
      return { el, wins, h: lh, tracks: wins.map((w) => w.firstChild), T, M, v, stopped: false };
    });

    const t0 = performance.now();
    let raf = 0;
    const finish = (s) => {
      if (s.stopped) return;
      s.stopped = true;
      s.wins.forEach((w) => w.remove());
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
        let p;
        if (t < s.T - D) p = s.v * t;
        else if (t < s.T) p = s.v * (s.T - D) + (s.v * D / 3) * ease((t - (s.T - D)) / D);
        else if (t < s.T + B) {
          const u = (t - s.T) / B;       // small bounce past the term, and back
          p = s.M + 0.16 * Math.sin(Math.PI * u) * (1 - u * 0.3);
        } else { finish(s); continue; }
        running++;
        for (const tr of s.tracks) tr.style.transform = `translateY(${-p * s.h}px)`;
        const fast = t < s.T - D;
        for (const w of s.wins) w.classList.toggle("fast", fast);
      }
      if (running) raf = requestAnimationFrame(tick);
      else { window.removeEventListener("resize", skipNow); resolve(); }
    };
    raf = requestAnimationFrame(tick);
    skipNow = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", skipNow);
      for (const s of states) finish(s);
      resolve();
    };
    // the windows are placed over the laid-out text: a new layout ends the spin
    window.addEventListener("resize", skipNow);
  });
  return { done, skip: () => skipNow?.() };
}

// Times at which the reels are still (bounce included): the first at 1 s,
// then one every 0.4 s in reading order; with many reels the step shrinks
// so that the last is still by 3 s.
export function defaultStops(n, first = 1000, step = 400, last = 3000) {
  if (n <= 1) return [first];
  const d = Math.min(step, (last - first) / (n - 1));
  return Array.from({ length: n }, (_, k) => Math.round(first + k * d));
}

// The address spins too: "1." stays, each group of characters is a reel
// that runs through random characters of the same length (the font is
// monospaced, so nothing moves sideways). The groups stop left to right,
// the last one together with the last reel of the title.
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export function addressHTML(address) {
  const m = String(address).match(/^(\d+\.)(.*)$/);
  if (!m) return esc(address);
  return esc(m[1]) + m[2].split("-").map((g) => `<span class="addr-group">${esc(g)}</span>`).join("-");
}
export function spinAddress(el, { stops, start } = {}) {
  const groups = el.querySelectorAll(".addr-group").length;
  const first = stops?.[0] ?? 1000, last = stops?.at(-1) ?? 2600;
  const times = Array.from({ length: groups }, (_, k) => Math.round(groups > 1 ? first + (last - first) * k / (groups - 1) : last));
  return spin(el, null, {
    selector: ".addr-group", stops: times, start,
    terms: (g, n, seed) => {
      const len = g.textContent.length;
      let x = seed >>> 0 || 1;
      return Array.from({ length: n }, () => Array.from({ length: len }, () => {
        x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
        return CROCKFORD[x % 32];
      }).join(""));
    },
  });
}

// Spin a title and its address together; one skip stops both.
export function spinAll(title, S, addrEl, { start } = {}) {
  const n = title.querySelectorAll(".strip-text[data-type]").length;
  const stops = defaultStops(n);
  const a = spin(title, S, { stops, start });
  const b = addrEl ? spinAddress(addrEl, { stops, start }) : null;
  return {
    done: Promise.all([a.done, b?.done]),
    skip: () => { a.skip(); b?.skip(); },
  };
}

// A short spin of one reel, after a strip is turned by hand.
export function nudge(root, S, slot) {
  const el = root.querySelector(`.strip[data-slot="${slot}"] .strip-text`);
  if (!el) return null;
  return spin({ querySelectorAll: () => [el] }, S, { stops: [700] });
}
