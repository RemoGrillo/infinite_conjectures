// "Plates", after the Babel Image Archives: an image generated from a
// number, presented as a micrograph from the universal library of images.
// Four textures (cells, branches, bands, rings), chosen by the seed, drawn
// on a canvas in sepia tones with a touch of the accent colour.

import { Rng } from "./prng.js";

const STYLES = ["cells", "branches", "bands", "rings"];

// Smooth value noise on a lattice, seeded.
function makeNoise(rng, size = 64) {
  const g = new Float32Array(size * size);
  for (let i = 0; i < g.length; i++) g[i] = rng.float();
  const at = (x, y) => g[((y % size + size) % size) * size + ((x % size + size) % size)];
  const smooth = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = smooth(x - xi), yf = smooth(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}

function fbm(noise, x, y, oct = 4) {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { v += amp * noise(x * f, y * f); amp *= 0.5; f *= 2.03; }
  return v;
}

function palette(dark) {
  // paper, ink, accent (r, g, b)
  return dark
    ? { paper: [32, 30, 28], ink: [226, 214, 196], accent: [217, 119, 87] }
    : { paper: [240, 236, 224], ink: [70, 52, 40], accent: [186, 91, 60] };
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function plateStyle(seed) {
  return STYLES[new Rng(`plate-style:${seed}`).int(STYLES.length)];
}

// Draw a plate on a canvas. seed: any string (an address, a section name...).
export function drawPlate(canvas, seed, { dark = false } = {}) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  const rng = new Rng(`plate:${seed}`);
  const style = plateStyle(seed);
  const pal = palette(dark);
  const noise = makeNoise(rng);
  const img = ctx.createImageData(w, h);
  const scale = 6 / Math.max(w, h);

  let field;
  if (style === "cells") {
    const n = rng.range(14, 40);
    const pts = Array.from({ length: n }, () => [rng.float() * w, rng.float() * h, rng.float()]);
    field = (x, y) => {
      let d1 = 1e9, d2 = 1e9, k = 0;
      for (let i = 0; i < n; i++) {
        const dx = x - pts[i][0], dy = y - pts[i][1], d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; k = i; } else if (d < d2) d2 = d;
      }
      const edge = Math.sqrt(d2) - Math.sqrt(d1);
      const wall = Math.max(0, 1 - edge / (3 + 4 * pts[k][2]));
      const nucleus = Math.max(0, 1 - Math.sqrt(d1) / (6 + 10 * pts[k][2]));
      return { v: 0.25 + 0.5 * wall + 0.35 * nucleus * nucleus, a: nucleus > 0.6 && pts[k][2] > 0.8 ? 0.6 : 0 };
    };
  } else if (style === "bands") {
    const freq = rng.range(5, 14), tilt = rng.float() * 0.6 - 0.3;
    field = (x, y) => {
      const u = (y + tilt * x) / h * freq + 1.8 * fbm(noise, x * scale, y * scale);
      const band = 0.5 + 0.5 * Math.sin(u * Math.PI * 2);
      return { v: 0.2 + 0.7 * band * band, a: band > 0.97 ? 0.4 : 0 };
    };
  } else if (style === "rings") {
    const cx = w * (0.3 + 0.4 * rng.float()), cy = h * (0.3 + 0.4 * rng.float());
    const freq = rng.range(14, 34);
    field = (x, y) => {
      const r = Math.hypot(x - cx, y - cy) / Math.max(w, h);
      const u = r * freq + 1.2 * fbm(noise, x * scale, y * scale);
      const ring = 0.5 + 0.5 * Math.cos(u * Math.PI * 2);
      return { v: 0.15 + 0.6 * Math.pow(ring, 3), a: r < 0.04 ? 0.5 : 0 };
    };
  } else {
    field = (x, y) => ({ v: 0.12 * fbm(noise, x * scale * 2, y * scale * 2), a: 0 });
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const { v, a } = field(x, y);
      const grain = (fbm(noise, x * scale * 6, y * scale * 6, 2) - 0.5) * 0.25;
      const t = Math.min(1, Math.max(0, v + grain));
      let c = mix(pal.paper, pal.ink, t);
      if (a) c = mix(c, pal.accent, a);
      const i = (y * w + x) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  if (style === "branches") {
    ctx.lineCap = "round";
    const ink = `rgb(${pal.ink.join(",")})`;
    const grow = (x, y, ang, len, width, depth) => {
      if (depth <= 0 || len < 2) return;
      const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
      ctx.strokeStyle = depth === 1 && rng.chance(0.15) ? `rgb(${pal.accent.join(",")})` : ink;
      ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
      const k = rng.chance(0.7) ? 2 : 3;
      for (let i = 0; i < k; i++) {
        grow(nx, ny, ang + (rng.float() - 0.5) * 1.3, len * (0.62 + rng.float() * 0.2), width * 0.7, depth - 1);
      }
    };
    const roots = rng.range(2, 4);
    for (let i = 0; i < roots; i++) {
      grow(w * rng.float(), h + 4, -Math.PI / 2 + (rng.float() - 0.5) * 0.8, h * 0.22, Math.max(1.5, w / 90), 8);
    }
  }

  // vignette, as through an eyepiece
  const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, dark ? "rgba(0,0,0,0.45)" : "rgba(60,40,20,0.25)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  return style;
}

export function plateCaption(seed, number) {
  const rng = new Rng(`plate-caption:${seed}`);
  const style = plateStyle(seed);
  const what = { cells: "cellular field", branches: "branching structure", bands: "banded section", rings: "concentric growth rings" }[style];
  const mag = rng.pick(["×40", "×100", "×400", "×630", "×1000", "×2500"]);
  return `Plate ${number}. ${what[0].toUpperCase() + what.slice(1)}, ${mag}. From the universal library of images; ` +
    `not a photograph of anything.`;
}
