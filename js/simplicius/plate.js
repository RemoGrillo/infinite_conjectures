// Plates: generated "specimens" in the manner of natural-history plates
// (butterfly wings, petals, marbled endpapers). They are the source images
// of the kaleidoscopes. Everything is derived from a seed; no image is
// downloaded.

import { Rng } from "./prng.js";

// Natural-history palettes: [background, mid, accent, dark, light, extra]
const PALETTES = [
  ["#8db3e2", "#e8892b", "#c42a6d", "#5a2f17", "#f3e4c4", "#1d140f"],   // blue morpho and tortoiseshell
  ["#a7c7e7", "#d9531e", "#f2b134", "#3b2314", "#f6efe0", "#b8336a"],   // pale sky, rust, saffron
  ["#c9a6d8", "#7c5ba6", "#e7c873", "#3e2a4f", "#f3eaf5", "#7fae9b"],   // lilac marbling
  ["#5c9ead", "#e07a5f", "#f2cc8f", "#2b2d42", "#f4f1de", "#81b29a"],   // teal and coral
  ["#d64f8a", "#f29e4c", "#3f88c5", "#40201a", "#fbe7d8", "#9bc53d"],   // magenta petals
  ["#b5c99a", "#718355", "#e9c46a", "#264027", "#f1f2e6", "#c8553d"],   // leaf and lichen
  ["#e6b8a2", "#9c4f3a", "#2a6f97", "#2b1810", "#fdf0e4", "#e9a03b"],   // moth browns, one blue
];
const STYLES = ["wing", "wing", "petal", "marble", "scales"];

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Periodic value noise (period P lattice cells), so the texture tiles.
function makeNoise(rng, P) {
  const g = new Float32Array(P * P);
  for (let i = 0; i < g.length; i++) g[i] = rng.float();
  const at = (x, y) => g[(((y % P) + P) % P) * P + (((x % P) + P) % P)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let xf = x - xi, yf = y - yi;
    xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}

export function plateStyle(seed) {
  return new Rng(`plate-style:${seed}`).pick(STYLES);
}

// Paint a specimen on a canvas (square, ideally a power of two).
export function drawPlate(canvas, seed, { style } = {}) {
  const ctx = canvas.getContext("2d");
  const N = canvas.width;
  const rng = new Rng(`plate:${seed}`);
  style = style || plateStyle(seed);
  const pal = rng.pick(PALETTES).map(hex);
  const P = 8;                                // noise period in lattice cells across the texture
  const n1 = makeNoise(rng, P), n2 = makeNoise(rng, P * 2), n3 = makeNoise(rng, P * 8);
  const fbm = (x, y) => 0.5 * n1(x, y) + 0.3 * n2(2 * x, 2 * y) + 0.2 * n2(4 * x + 3.1, 4 * y + 7.7);

  // feature points, placed on a torus so the plate tiles
  const spots = Array.from({ length: rng.range(5, 11) }, () => ({
    x: rng.float(), y: rng.float(), r: 0.04 + rng.float() * 0.07, k: rng.int(3),
  }));
  const petals = Array.from({ length: rng.range(3, 6) }, () => ({
    x: rng.float(), y: rng.float(), r: 0.09 + rng.float() * 0.1, n: rng.range(5, 9), ph: rng.float() * 6.28,
  }));
  const veinFreq = rng.range(5, 9), veinAngle = rng.float() * Math.PI;
  const ca = Math.cos(veinAngle), sa = Math.sin(veinAngle);
  const torus = (dx) => dx - Math.round(dx);

  const img = ctx.createImageData(N, N);
  const d = img.data;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = i / N, v = j / N;
      const x = u * P, y = v * P;
      // domain warp
      const wx = x + 1.6 * fbm(x + 5.2, y + 1.3), wy = y + 1.6 * fbm(x + 9.7, y + 3.1);
      const f = fbm(wx, wy);
      let c;
      if (style === "marble") {
        const m = 0.5 + 0.5 * Math.sin((wx + wy * 0.6) * 2.2 + 5 * f);
        const m2 = 0.5 + 0.5 * Math.sin((wy - wx * 0.4) * 3.1 + 7 * fbm(wy, wx));
        c = mix(pal[0], pal[1], smooth(0.2, 0.8, m));
        c = mix(c, pal[4], smooth(0.75, 0.95, m2) * 0.8);
        c = mix(c, pal[5], smooth(0.85, 1, m) * 0.6);
        c = mix(c, pal[3], smooth(0.47, 0.5, m2) * (1 - smooth(0.5, 0.53, m2)) * 0.7);
      } else {
        // wing ground: two colours separated by a warped boundary
        c = mix(pal[0], pal[1], smooth(0.42, 0.58, f));
        // veins: thin dark lines along a direction, with cells between them
        const along = (u * ca + v * sa) * veinFreq + 0.35 * f;
        const vein = Math.abs(along - Math.round(along));
        c = mix(c, pal[3], (1 - smooth(0.0, 0.05, vein)) * (style === "petal" ? 0.25 : 0.75));
        // dark bands with orange margins, as on tortoiseshell wings
        const band = 0.5 + 0.5 * Math.sin(along * 1.7 + 4 * f);
        if (style !== "petal") {
          c = mix(c, pal[3], smooth(0.78, 0.86, band) * 0.85);
          c = mix(c, pal[2], smooth(0.62, 0.7, band) * (1 - smooth(0.78, 0.86, band)) * 0.8);
        }
        // eyespots
        for (const s of spots) {
          const dx = torus(u - s.x), dy = torus(v - s.y);
          const r = Math.sqrt(dx * dx + dy * dy) / s.r;
          if (r > 1.3) continue;
          if (s.k === 0) {        // eye: dark ring, light ring, dark pupil
            c = mix(c, pal[5], 1 - smooth(0.95, 1.05, r));
            c = mix(c, pal[1], (1 - smooth(0.68, 0.76, r)));
            c = mix(c, pal[3], 1 - smooth(0.38, 0.46, r));
            c = mix(c, pal[4], 1 - smooth(0.08, 0.14, r));
          } else if (s.k === 1) { // soft spot
            c = mix(c, pal[2], (1 - smooth(0.5, 1.0, r)) * 0.9);
          } else {                // star-like scale cluster
            const a = Math.atan2(dy, dx);
            const st = 0.6 + 0.4 * Math.cos(a * 6);
            c = mix(c, pal[3], (1 - smooth(st * 0.7, st * 0.9, r)) * 0.8);
          }
        }
        // petals
        if (style === "petal" || style === "scales") {
          for (const p of petals) {
            const dx = torus(u - p.x), dy = torus(v - p.y);
            const r = Math.sqrt(dx * dx + dy * dy) / p.r;
            if (r > 1.2) continue;
            const a = Math.atan2(dy, dx) + p.ph;
            const edge = 0.55 + 0.45 * Math.abs(Math.cos(a * p.n / 2));
            const inPetal = 1 - smooth(edge * 0.92, edge, r);
            c = mix(c, pal[2], inPetal * 0.95);
            c = mix(c, mix(pal[2], pal[3], 0.5), inPetal * smooth(0.5, 0.9, r) * Math.abs(Math.sin(a * p.n)) * 0.5);
            c = mix(c, pal[1], 1 - smooth(0.12, 0.22, r));
          }
        }
        if (style === "scales") {
          const sx = u * 48, sy = v * 48 + 0.5 * Math.floor(u * 48);
          const sc = Math.abs((sy % 1) - 0.5) + Math.abs((sx % 1) - 0.5);
          c = mix(c, mix(c, pal[4], 0.4), smooth(0.7, 0.95, sc) * 0.5);
        }
      }
      // fine texture: scales or fibres, then printing grain
      const fine = n3(x * 6, y * 6) - 0.5;
      const grain = (rng.float() - 0.5) * 0.06;
      const k = 1 + fine * 0.18 + grain;
      const o = (j * N + i) * 4;
      d[o] = clamp(c[0] * k / 255) * 255;
      d[o + 1] = clamp(c[1] * k / 255) * 255;
      d[o + 2] = clamp(c[2] * k / 255) * 255;
      d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return style;
}
