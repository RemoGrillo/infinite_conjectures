// Procedural SVG figures, 800 x 640, derived from the conjecture.
//
// Five families, chosen by frame: mechanism (boxes and arrows), track
// (genome track with arrow-shaped genes), tree (small phylogeny with
// presence/absence dots), bars (bar chart) and cell (cell schematic).
// Every figure keeps the legend of the original catalog, "seen" (solid)
// against "proposed" (dashed), with "seen" left empty: everything is dashed.
//
// Colours come from CSS classes (fig-*), so the figure follows the theme.

import { Rng } from "./prng.js";
import { escapeHTML } from "./grammar.js";

const W = 800, H = 640;
const CHAR = 7.4;  // average advance of the 13 px sans, in px
const BASE = { "fig-text": 13, "fig-label": 14, "fig-small": 12, "fig-tiny": 10.5 };
const advance = (size, cls) => CHAR * size / 13 * (cls.includes("fig-label") ? 1.08 : 1);

// Break `text` into at most `maxLines` lines of `max` characters. A label is
// never reduced to dots: when it must be cut, it keeps its beginning, at a
// word boundary when there is one, or inside the first word otherwise.
function wrap(text, max, maxLines = 3) {
  max = Math.max(6, max);
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= max) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  const fits = lines.length <= maxLines && lines.every((l) => l.length <= max);
  if (fits) return { lines, fits };
  const out = lines.slice(0, maxLines);
  const last = maxLines - 1;
  if (lines.length > maxLines) out[last] = lines.slice(last).join(" ");
  const cut = (l) => {
    if (l.length <= max) return l;
    const room = l.slice(0, max - 1);
    const sp = room.lastIndexOf(" ");
    return (sp >= 4 ? room.slice(0, sp) : room).replace(/[\s,;:–-]+$/, "") + "…";
  };
  return { lines: out.map(cut), fits: false };
}

// A label: wrapped into `lines` lines of `width` px; when it does not fit,
// the type is reduced (down to 80 %) before anything is cut. With `top`, the
// first line sits at y; otherwise the block is centred on it.
function text(x, y, str, { anchor = "middle", cls = "fig-text", width = 180, lines = 3, italic = false, size, top = false } = {}) {
  const base = size || BASE[cls.split(" ")[0]] || 13;
  let sz = base, ls;
  for (const k of [1, 0.9, 0.8]) {
    sz = base * k;
    const r = wrap(str, Math.floor(width / advance(sz, cls)), lines);
    ls = r.lines;
    if (r.fits) break;
  }
  const lh = sz * 1.25;
  const y0 = top ? y : y - ((ls.length - 1) * lh) / 2;
  const style = (italic ? "font-style:italic;" : "") + (sz !== BASE[cls.split(" ")[0]] ? `font-size:${r1(sz)}px;` : "");
  return `<text x="${x}" y="${r1(y0)}" text-anchor="${anchor}" class="${cls}"${style ? ` style="${style}"` : ""}>` +
    ls.map((l, i) => `<tspan x="${x}" dy="${i ? r1(lh) : 0}">${escapeHTML(l)}</tspan>`).join("") + "</text>";
}

const r1 = (v) => Math.round(v * 10) / 10;

function arrow(x1, y1, x2, y2, cls = "fig-proposed") {
  const a = Math.atan2(y2 - y1, x2 - x1), s = 9;
  const p1 = `${r1(x2 - s * Math.cos(a - 0.45))},${r1(y2 - s * Math.sin(a - 0.45))}`;
  const p2 = `${r1(x2 - s * Math.cos(a + 0.45))},${r1(y2 - s * Math.sin(a + 0.45))}`;
  return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" class="${cls}"/>` +
    `<polyline points="${p1} ${r1(x2)},${r1(y2)} ${p2}" class="${cls} fig-head"/>`;
}

function legend() {
  const y = H - 34;
  return `<g class="fig-legend">` +
    `<line x1="40" y1="${y}" x2="76" y2="${y}" class="fig-seen"/>` +
    `<text x="84" y="${y + 4}" class="fig-small">seen (none)</text>` +
    `<line x1="200" y1="${y}" x2="236" y2="${y}" class="fig-proposed"/>` +
    `<text x="244" y="${y + 4}" class="fig-small">proposed</text>` +
    `<text x="${W - 40}" y="${y + 4}" text-anchor="end" class="fig-small fig-faint">Simplicius, figure generated from the address</text>` +
    `</g>`;
}

function terms(c) {
  const all = [...c.slots, ...c.extras].filter((s) => s.type !== "hedge" && s.type !== "technique");
  const by = (types) => all.filter((s) => types.includes(s.type));
  return { all, by, org: by(["microbe", "eukaryote", "creature"]) };
}

const isItalic = (s) => s && (s.type === "microbe" || s.type === "eukaryote");

// ------------------------------------------------------------------ families

function mechanism(c, rng) {
  const { all, org } = terms(c);
  const host = org[0];
  const nodes = all.filter((s) => !["microbe", "eukaryote", "creature", "habitat"].includes(s.type)).slice(0, 4 + rng.int(2));
  let out = "";
  // container: the organism
  out += `<rect x="30" y="40" width="${W - 60}" height="${H - 120}" rx="18" class="fig-container"/>`;
  out += text(52, 66, host ? host.label : "unknown organism", { anchor: "start", cls: "fig-label", width: 500, lines: 1, italic: isItalic(host) });
  const n = nodes.length;
  const cols = n <= 3 ? n : Math.ceil(n / 2);
  const rows = n <= 3 ? 1 : 2;
  const bw = Math.min(200, (W - 140) / cols - 30), bh = 78;
  const pos = nodes.map((_, i) => {
    const row = rows === 1 ? 0 : Math.floor(i / cols);
    const col = row === 0 ? i : cols - 1 - (i - cols);   // snake back on the second row
    const x = 80 + col * ((W - 160) / cols) + ((W - 160) / cols - bw) / 2;
    const y = rows === 1 ? 250 : 150 + row * 230;
    return { x, y };
  });
  nodes.forEach((s, i) => {
    const { x, y } = pos[i];
    const round = s.type === "molecule" || s.type === "aminoacid";
    out += round
      ? `<ellipse cx="${x + bw / 2}" cy="${y + bh / 2}" rx="${bw / 2}" ry="${bh / 2}" class="fig-node"/>`
      : `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="8" class="fig-node${i === 0 ? " fig-accent" : ""}"/>`;
    out += text(x + bw / 2, y + bh / 2 + 4, s.label, { width: bw - 16, lines: 3, italic: isItalic(s) });
  });
  const verbs = ["binds?", "modifies?", "recruits?", "requires?", "templates?", "inhibits?", "feeds?", "marks?"];
  for (let i = 0; i + 1 < n; i++) {
    const a = pos[i], b = pos[i + 1];
    let x1, y1, x2, y2;
    if (Math.abs(a.y - b.y) < 1) {
      const dir = b.x > a.x ? 1 : -1;
      x1 = dir > 0 ? a.x + bw + 4 : a.x - 4; x2 = dir > 0 ? b.x - 6 : b.x + bw + 6;
      y1 = y2 = a.y + bh / 2;
    } else {
      x1 = x2 = a.x + bw / 2; y1 = a.y + bh + 4; y2 = b.y - 6;
    }
    out += arrow(x1, y1, x2, y2);
    out += text((x1 + x2) / 2 + (x1 === x2 ? 40 : 0), (y1 + y2) / 2 - (x1 === x2 ? 0 : 12), rng.pick(verbs), { cls: "fig-small", width: 90, lines: 1 });
  }
  return out;
}

function track(c, rng) {
  const { by, org } = terms(c);
  const feature = by(["feature"])[0];
  const fams = by(["family", "duf"]).map((s) => s.label);
  let out = "";
  const tracks = [org[0], org[1] || org[0]].filter(Boolean);
  const kb = rng.range(8, 60);
  tracks.forEach((o, t) => {
    const y = 150 + t * 220;
    out += text(40, y - 62, o ? o.label : "genome", { anchor: "start", cls: "fig-label", width: 600, lines: 1, italic: isItalic(o) });
    out += `<line x1="40" y1="${y}" x2="${W - 40}" y2="${y}" class="fig-axis"/>`;
    // ruler
    for (let k = 0; k <= 4; k++) {
      const x = 40 + k * (W - 80) / 4;
      out += `<line x1="${x}" y1="${y + 46}" x2="${x}" y2="${y + 52}" class="fig-axis"/>`;
      out += `<text x="${x}" y="${y + 68}" text-anchor="middle" class="fig-small fig-faint">${Math.round(k * kb / 4)} kb</text>`;
    }
    // genes
    let x = 50 + rng.int(30);
    let g = 0;
    const used = new Set();
    while (x < W - 120) {
      const len = rng.range(60, 140);
      const dir = rng.chance(0.6) ? 1 : -1;
      const up = dir > 0 ? y - 34 : y + 6;
      const tip = 14;
      const pts = dir > 0
        ? `${x},${up} ${x + len - tip},${up} ${x + len},${up + 14} ${x + len - tip},${up + 28} ${x},${up + 28}`
        : `${x + len},${up} ${x + tip},${up} ${x},${up + 14} ${x + tip},${up + 28} ${x + len},${up + 28}`;
      const special = g === 1 + t;
      out += `<polygon points="${pts}" class="fig-gene${special ? " fig-accent" : ""}"/>`;
      const name = special ? fams[0] : fams[(g + t) % Math.max(1, fams.length)];
      if (fams.length && (special || rng.chance(0.35)) && !used.has(name)) {
        used.add(name);
        out += `<text x="${x + len / 2}" y="${dir > 0 ? up - 8 : up + 46}" text-anchor="middle" class="fig-small">${escapeHTML(name)}</text>`;
      }
      x += len + rng.range(12, 40);
      g++;
    }
  });
  // the feature, highlighted on both tracks, joined by dashed synteny lines
  const fx = rng.range(260, 520);
  out += `<rect x="${fx}" y="104" width="70" height="92" class="fig-region"/>`;
  out += `<rect x="${fx + rng.range(-60, 60)}" y="324" width="70" height="92" class="fig-region"/>`;
  out += `<line x1="${fx + 35}" y1="196" x2="${fx + 35}" y2="324" class="fig-proposed"/>`;
  out += text(W / 2, 500, feature ? feature.label : "unannotated region", { cls: "fig-label", width: 560, lines: 2 });
  out += text(W / 2, 530, "proposed position of the element (dashed box)", { cls: "fig-small fig-faint", width: 560, lines: 1 });
  return out;
}

function tree(c, rng) {
  const { by, org } = terms(c);
  const leaves = org.slice(0, 5);
  while (leaves.length < 5) leaves.push({ type: "creature", label: `unnamed relative ${leaves.length}` });
  const traits = by(["molecule", "function", "family", "duf", "feature", "process", "aminoacid", "component"]).slice(0, 3);
  let out = "";
  const top = 170, step = 74, x0 = 60, xLeaf = 340;
  const ys = leaves.map((_, i) => top + i * step);
  // a ladder-like cladogram: ((((0,1),2),3),4) with jittered depths
  let cx = xLeaf - rng.range(40, 70), cy = (ys[0] + ys[1]) / 2;
  out += `<path d="M${cx},${ys[0]} H${xLeaf} M${cx},${ys[1]} H${xLeaf} M${cx},${ys[0]} V${ys[1]}" class="fig-branch"/>`;
  for (let i = 2; i < leaves.length; i++) {
    const nx = cx - rng.range(45, 70);
    out += `<path d="M${nx},${cy} H${cx} M${nx},${ys[i]} H${xLeaf} M${nx},${cy} V${ys[i]}" class="fig-branch"/>`;
    cy = (cy + ys[i]) / 2;
    cx = nx;
  }
  out += `<line x1="${x0}" y1="${cy}" x2="${cx}" y2="${cy}" class="fig-branch"/>`;
  leaves.forEach((l, i) => {
    out += text(xLeaf + 12, ys[i] + 5, l.label, { anchor: "start", width: 180, lines: 2, italic: isItalic(l) });
  });
  // presence / absence matrix
  const colX = (j) => 572 + j * 62;
  traits.forEach((t, j) => {
    out += `<g transform="translate(${colX(j) - 4},${top - 26}) rotate(-50)">` +
      text(0, 0, t.label, { anchor: "start", cls: "fig-small", width: 150, lines: 1 }) + "</g>";
    leaves.forEach((_, i) => {
      const on = i === 0 || rng.chance(0.45);
      out += `<circle cx="${colX(j)}" cy="${ys[i]}" r="11" class="${on ? "fig-dot-on" : "fig-dot-off"}"/>`;
    });
  });
  out += text(W / 2, top + 5 * step + 30, "filled: trait proposed; empty: trait not proposed", { cls: "fig-small fig-faint", width: 600, lines: 1 });
  return out;
}

function bars(c, rng) {
  const { by } = terms(c);
  const y = by(["molecule", "function", "process", "feature"])[0];
  const cats = by(["habitat", "celltype", "anatomy", "component", "microbe", "eukaryote", "creature"]).slice(0, 5);
  while (cats.length < 3) cats.push({ type: "x", label: `condition ${cats.length + 1}` });
  const n = cats.length;
  const left = 110, right = W - 50, top = 90, bottom = 440;
  let out = "";
  out += `<line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" class="fig-axis"/>`;
  out += `<line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" class="fig-axis"/>`;
  for (let k = 0; k <= 4; k++) {
    const yy = bottom - k * (bottom - top) / 4;
    out += `<line x1="${left - 5}" y1="${yy}" x2="${left}" y2="${yy}" class="fig-axis"/>`;
    out += `<text x="${left - 10}" y="${yy + 4}" text-anchor="end" class="fig-small fig-faint">${k * 25}</text>`;
  }
  out += `<g transform="translate(40,${(top + bottom) / 2}) rotate(-90)">` +
    text(0, 0, y ? y.label : "signal", { cls: "fig-small", width: 330, lines: 1 }) + "</g>";
  const slot = (right - left) / n, bw = Math.min(90, slot * 0.6);
  cats.forEach((cat, i) => {
    const v = rng.range(8, 100);
    const x = left + i * slot + (slot - bw) / 2;
    const h = (bottom - top) * v / 100;
    out += `<rect x="${x}" y="${bottom - h}" width="${bw}" height="${h}" class="fig-bar${i === 0 ? " fig-accent" : ""}"/>`;
    const err = rng.range(4, 18) * (bottom - top) / 100;
    out += `<line x1="${x + bw / 2}" y1="${bottom - h - err}" x2="${x + bw / 2}" y2="${bottom - h + Math.min(err, h)}" class="fig-proposed"/>`;
    out += text(x + bw / 2, bottom + 22, cat.label, { cls: "fig-small", width: slot - 8, lines: 3, italic: isItalic(cat), top: true });
  });
  return out;
}

function cell(c, rng) {
  const { by, org } = terms(c);
  const comps = by(["component", "celltype", "anatomy"]).slice(0, 3);
  const mol = by(["molecule", "aminoacid", "function", "family", "duf"])[0];
  const host = org[0];
  let out = "";
  const cx = 400, cy = 300, rx = 300, ry = 210;
  out += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" class="fig-membrane"/>`;
  out += `<ellipse cx="${cx}" cy="${cy}" rx="${rx - 10}" ry="${ry - 10}" class="fig-membrane fig-thin"/>`;
  out += text(cx, cy - ry - 18, host ? host.label : "a cell", { cls: "fig-label", width: 600, lines: 1, italic: isItalic(host) });
  // nucleus
  const nx = cx - rng.range(60, 120), ny = cy + rng.range(-30, 30);
  out += `<circle cx="${nx}" cy="${ny}" r="72" class="fig-node"/>`;
  out += `<circle cx="${nx + 18}" cy="${ny - 14}" r="16" class="fig-node fig-thin"/>`;
  out += `<text x="${nx}" y="${ny + 50}" text-anchor="middle" class="fig-small fig-faint">nucleus</text>`;
  // compartments
  const spots = [[cx + 150, cy - 90], [cx + 170, cy + 80], [cx - 40, cy + 150]];
  comps.forEach((s, i) => {
    const [x, y] = spots[i];
    const w = 150, h = 62;
    out += `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="30" class="fig-node${i === 0 ? " fig-accent" : ""}"/>`;
    out += text(x, y + 4, s.label, { cls: "fig-small", width: w - 20, lines: 2 });
  });
  // a molecule entering and travelling to the first compartment
  const ex = cx + rx + 40, ey = cy - 150;
  out += `<circle cx="${ex}" cy="${ey}" r="14" class="fig-node fig-accent"/>`;
  out += text(ex - 10, ey - 34, mol ? mol.label : "unknown cargo", { cls: "fig-small", width: 190, lines: 2, anchor: "end" });
  out += arrow(ex - 12, ey + 10, spots[0][0] + 40, spots[0][1] - 34);
  out += arrow(spots[0][0] - 70, spots[0][1] + 10, nx + 70, ny - 20);
  return out;
}

const FAMILIES = { mechanism, track, tree, bars, cell };

export function renderFigure(c) {
  const rng = new Rng(`simplicius:${c.edition}:figure:${c.number}`);
  const body = FAMILIES[c.figure](c, rng);
  return `<svg class="figure-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" ` +
    `aria-label="${escapeHTML(figureCaption(c))}">` +
    `<rect x="0" y="0" width="${W}" height="${H}" class="fig-bg"/>` + body + legend() + `</svg>`;
}

export function figureCaption(c) {
  const kinds = {
    mechanism: "Proposed mechanism",
    track: "Proposed arrangement of the genome region",
    tree: "Proposed distribution of the trait across relatives",
    bars: "Proposed measurements",
    cell: "Proposed cellular route",
  };
  return `${kinds[c.figure]}. Every line is dashed because nothing here has been seen.`;
}

// Small inline charts for the evidence blocks (360 x 150).
export function renderChart(chart) {
  const w = 360, h = 150, left = 34, bottom = 118, top = 14, right = w - 10;
  const max = Math.max(1, ...chart.values);
  let out = `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHTML(chart.unit)}">`;
  out += `<line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" class="fig-axis"/>`;
  out += `<text x="4" y="${top + 4}" class="fig-tiny fig-faint">${escapeHTML(chart.unit)}</text>`;
  const n = chart.values.length;
  if (chart.kind === "line") {
    const px = (i) => left + 8 + i * (right - left - 16) / Math.max(1, n - 1);
    const py = (v) => bottom - (bottom - top - 12) * v / max;
    out += `<polyline points="${chart.values.map((v, i) => `${r1(px(i))},${r1(py(v))}`).join(" ")}" class="fig-proposed fig-accent-line"/>`;
    chart.values.forEach((v, i) => { out += `<circle cx="${r1(px(i))}" cy="${r1(py(v))}" r="3" class="fig-dot-on"/>`; });
  } else if (chart.kind === "dots") {
    chart.labels.forEach((l, i) => {
      const x = left + 20 + i * (right - left - 40) / Math.max(1, n - 1);
      out += `<circle cx="${r1(x)}" cy="64" r="12" class="${chart.values[i] ? "fig-dot-on" : "fig-dot-off"}"/>`;
      out += `<text x="${r1(x)}" y="${bottom + 18}" text-anchor="middle" class="fig-tiny">${escapeHTML(l)}</text>`;
    });
  } else {
    const slot = (right - left) / n, bw = Math.min(56, slot * 0.6);
    chart.values.forEach((v, i) => {
      const x = left + i * slot + (slot - bw) / 2;
      const hh = (bottom - top - 12) * v / max;
      out += `<rect x="${r1(x)}" y="${r1(bottom - hh)}" width="${r1(bw)}" height="${r1(hh)}" class="fig-bar${i === 0 ? " fig-accent" : ""}"/>`;
      out += `<text x="${r1(x + bw / 2)}" y="${r1(bottom - hh - 4)}" text-anchor="middle" class="fig-tiny">${v}</text>`;
      const lab = wrap(chart.labels[i], 16, 1).lines[0] || "";
      out += `<text x="${r1(x + bw / 2)}" y="${bottom + 16}" text-anchor="middle" class="fig-tiny"${chart.italic ? ' style="font-style:italic"' : ""}>${escapeHTML(lab)}</text>`;
    });
  }
  return out + "</svg>";
}
