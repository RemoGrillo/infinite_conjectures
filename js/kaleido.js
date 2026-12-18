// Kaleidoscope: a three-mirror kaleidoscope (a tiling of equilateral
// triangles, each the mirror image of its neighbours) applied to a
// generated plate. WebGL when available, canvas 2D otherwise. The source
// image comes from the seed, so each conjecture has its own kaleidoscope.

import { drawPlate } from "./simplicius/plate.js";

const TEX = 512;                       // plate size in pixels (power of two)
const SQRT3 = Math.sqrt(3);
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Plates are expensive to paint (a few tens of ms each): keep the last few.
const plateCache = new Map();
function plate(seed, size = TEX) {
  const key = `${size}:${seed}`;
  let c = plateCache.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = size;
    drawPlate(c, seed);
    plateCache.set(key, c);
    if (plateCache.size > 12) plateCache.delete(plateCache.keys().next().value);
  }
  return c;
}

// ---------------------------------------------------------------- WebGL

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D tex;
uniform vec2 aspect;      // half-size of the view in tile units
uniform float rot;        // rotation of the mirrors
uniform vec2 off;         // where the fundamental triangle sits on the plate
uniform float tang;       // rotation of the plate under the mirrors
uniform float zoom;       // plate units per tile unit
const float S3 = 1.7320508;
void main(){
  vec2 q = v * aspect;
  float c = cos(rot), s = sin(rot);
  q = vec2(c*q.x - s*q.y, s*q.x + c*q.y);
  // fold into the fundamental triangle (0,0) (1,0) (0.5, s3/2) by reflections
  vec2 n1 = vec2(0.0, 1.0);            // y >= 0
  vec2 n2 = vec2(-S3*0.5, -0.5);       // below the right edge
  vec2 n3 = vec2(S3*0.5, -0.5);        // below the left edge
  float edge = 1.0;
  for (int i = 0; i < 40; i++) {
    float d1 = dot(q, n1);
    float d2 = dot(q, n2) + S3*0.5;
    float d3 = dot(q, n3);
    if (d1 < 0.0) q -= 2.0*d1*n1;
    else if (d2 < 0.0) q -= 2.0*d2*n2;
    else if (d3 < 0.0) q -= 2.0*d3*n3;
    else break;
  }
  float d = min(min(dot(q, n1), dot(q, n2) + S3*0.5), dot(q, n3));
  vec2 t = q - vec2(0.5, S3/6.0);
  float ct = cos(tang), st = sin(tang);
  t = vec2(ct*t.x - st*t.y, st*t.x + ct*t.y) * zoom + off;
  vec3 col = texture2D(tex, t).rgb;
  // the seams of the mirrors catch a little light
  col = mix(col, vec3(1.0), 0.10 * (1.0 - smoothstep(0.0, 0.012, d)));
  gl_FragColor = vec4(col, 1.0);
}`;

function makeGL(canvas) {
  let gl;
  try { gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: false }); }
  catch { gl = null; }
  if (!gl) return null;
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  try {
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const u = (n) => gl.getUniformLocation(prog, n);
    const U = { aspect: u("aspect"), rot: u("rot"), off: u("off"), tang: u("tang"), zoom: u("zoom") };
    return {
      setImage(img) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      },
      draw(st, w, h) {
        gl.viewport(0, 0, w, h);
        const half = st.tiles / 2;
        gl.uniform2f(U.aspect, w >= h ? half * w / h : half, w >= h ? half : half * h / w);
        gl.uniform1f(U.rot, st.rot);
        gl.uniform2f(U.off, st.offX, st.offY);
        gl.uniform1f(U.tang, st.tang);
        gl.uniform1f(U.zoom, st.zoom);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
    };
  } catch (err) {
    console.warn("kaleidoscope: WebGL unavailable, drawing in 2D", err);
    return null;
  }
}

// ---------------------------------------------------------------- canvas 2D

// Paint the tiling with clipped, affinely mapped copies of one triangle of
// the plate. Lattice vertices are 3-coloured, so every triangle has one
// vertex of each colour: mapping colours to the corners of the source
// triangle gives exactly the mirror images.
function draw2D(ctx, img, st, w, h) {
  const unit = Math.max(w, h) / st.tiles;           // tile side in pixels
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#888";
  ctx.fillRect(0, 0, w, h);
  // source triangle on the plate (pixels), rotated by tang around its centre
  const S = img.width, side = st.zoom * S;
  const cx = st.offX * S, cy = st.offY * S;
  const src = [[0, 0], [1, 0], [0.5, SQRT3 / 2]].map(([x, y]) => {
    const tx = x - 0.5, ty = y - SQRT3 / 6;
    const c = Math.cos(st.tang), s = Math.sin(st.tang);
    return [cx + (c * tx - s * ty) * side, cy + (s * tx + c * ty) * side];
  });
  const cr = Math.cos(-st.rot), sr = Math.sin(-st.rot);
  const toScreen = (x, y) => [w / 2 + (cr * x - sr * y) * unit, h / 2 + (sr * x + cr * y) * unit];
  const R = Math.ceil(st.tiles * 0.9) + 2;
  for (let j = -R; j <= R; j++) {
    for (let i = -R - 1; i <= R; i++) {
      for (const up of [0, 1]) {
        // lattice points a = i,j ; b = i+1,j ; c = i,j+1 (up) or i+1,j-1 / i+1,j... (down)
        const pts = up ? [[i, j], [i + 1, j], [i, j + 1]] : [[i + 1, j], [i + 1, j + 1], [i, j + 1]];
        const scr = pts.map(([a, b]) => toScreen(a + b / 2, b * SQRT3 / 2));
        if (scr.every((p) => p[0] < -unit) || scr.every((p) => p[0] > w + unit) ||
            scr.every((p) => p[1] < -unit) || scr.every((p) => p[1] > h + unit)) continue;
        const col = pts.map(([a, b]) => (((a - b) % 3) + 3) % 3);
        const s = [src[col[0]], src[col[1]], src[col[2]]];
        // affine map s -> scr
        const [x0, y0] = s[0], [x1, y1] = s[1], [x2, y2] = s[2];
        const [u0, v0] = scr[0], [u1, v1] = scr[1], [u2, v2] = scr[2];
        const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
        if (!det) continue;
        const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / det;
        const c = ((u2 - u0) * (x1 - x0) - (u1 - u0) * (x2 - x0)) / det;
        const b = ((v1 - v0) * (y2 - y0) - (v2 - v0) * (y1 - y0)) / det;
        const d = ((v2 - v0) * (x1 - x0) - (v1 - v0) * (x2 - x0)) / det;
        const e = u0 - a * x0 - c * y0, f = v0 - b * x0 - d * y0;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.beginPath();
        // grow the clip by half a pixel to hide hairline gaps
        const gx = (scr[0][0] + scr[1][0] + scr[2][0]) / 3, gy = (scr[0][1] + scr[1][1] + scr[2][1]) / 3;
        scr.forEach(([x, y], k) => {
          const dx = x - gx, dy = y - gy, l = Math.hypot(dx, dy) || 1;
          ctx[k ? "lineTo" : "moveTo"](x + dx / l * 0.6, y + dy / l * 0.6);
        });
        ctx.closePath();
        ctx.clip();
        ctx.setTransform(a, b, c, d, e, f);
        // draw a 3x3 tiling of the plate so a source triangle near an edge still has pixels
        for (let ty = -1; ty <= 1; ty++) for (let tx = -1; tx <= 1; tx++) {
          const ox = Math.floor(cx / S) * S + tx * S, oy = Math.floor(cy / S) * S + ty * S;
          ctx.drawImage(img, ox, oy);
        }
        ctx.restore();
      }
    }
  }
}

// ---------------------------------------------------------------- state from a seed

function hash32(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

function initialState(seed, opts) {
  const r = (k) => hash32(`${k}:${seed}`);
  return {
    tiles: opts.tiles ?? 2.6,           // tiles across the longer side
    rot: r("rot") * Math.PI * 2,
    tang: r("tang") * Math.PI * 2,
    offX: r("x"), offY: r("y"),
    zoom: 0.34 + r("z") * 0.16,
    drift: 0.004 + r("d") * 0.004,       // plate units per second
    dir: r("dir") * Math.PI * 2,
  };
}

// ---------------------------------------------------------------- the component

const live = new Set();

// Mount a kaleidoscope inside `host` (an element sized by CSS).
//   opts.animate   false for a still image (thumbnails)
//   opts.controls  pause button and rotation by drag and keyboard
export function kaleidoscope(host, seed, opts = {}) {
  const animate = opts.animate !== false && !reducedMotion();
  const canvas = document.createElement("canvas");
  canvas.className = "kaleido-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);
  host.classList.add("kaleido");
  let gl = opts.webgl === false ? null : makeGL(canvas);
  const ctx = gl ? null : canvas.getContext("2d");
  let img = plate(seed, opts.texture || (gl ? TEX : 256));
  if (gl) gl.setImage(img);
  let st = initialState(seed, opts);
  let speed = 1, targetSpeed = 1;
  let paused = !animate, visible = true, raf = 0, last = 0, spin = 0;
  let w = 0, h = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = host.getBoundingClientRect();
    const nw = Math.max(1, Math.round(r.width * dpr)), nh = Math.max(1, Math.round(r.height * dpr));
    if (nw !== w || nh !== h) { w = canvas.width = nw; h = canvas.height = nh; return true; }
    return false;
  };
  const render = () => {
    if (!w) resize();
    const s = { ...st, rot: st.rot + spin + (opts.scroll === false ? 0 : window.scrollY * 0.0004) };
    if (gl) gl.draw(s, w, h); else draw2D(ctx, img, s, w, h);
  };
  const frame = (t) => {
    raf = 0;
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
    last = t;
    speed += (targetSpeed - speed) * Math.min(1, dt * 2.5);
    st.offX += Math.cos(st.dir) * st.drift * dt * speed;
    st.offY += Math.sin(st.dir) * st.drift * dt * speed;
    st.tang += 0.02 * dt * speed;
    st.dir += 0.05 * dt;
    spin += (speed - 1) * 0.35 * dt;
    render();
    schedule();
  };
  const schedule = () => {
    if (!raf && !paused && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; };

  // keep the drawing sharp, and stop when nobody can see it
  const ro = new ResizeObserver(() => { if (resize()) render(); });
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? schedule() : stop(); });
  io.observe(host);
  const onVis = () => (document.hidden ? stop() : schedule());
  document.addEventListener("visibilitychange", onVis);
  const onScroll = () => { if (paused || !raf) render(); };
  if (opts.scroll !== false) window.addEventListener("scroll", onScroll, { passive: true });

  // controls
  let button = null;
  if (opts.controls) {
    button = document.createElement("button");
    button.className = "kaleido-pause";
    button.type = "button";
    const label = () => {
      button.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
      button.title = paused ? "Play animation" : "Pause animation";
      button.innerHTML = paused
        ? `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor"/></svg>`
        : `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9M11 3.5v9" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>`;
    };
    label();
    button.addEventListener("click", (e) => {
      e.stopPropagation();
      paused = !paused;
      label();
      paused ? stop() : schedule();
    });
    (opts.buttonHost || host).append(button);

    // rotate by dragging, or with the arrow keys
    host.tabIndex = 0;
    host.setAttribute("role", "img");
    host.setAttribute("aria-label", opts.label || "Kaleidoscope generated from this conjecture. Drag or use the arrow keys to turn it.");
    let drag = null;
    host.addEventListener("pointerdown", (e) => {
      if (e.target === button || button.contains(e.target)) return;
      const r = host.getBoundingClientRect();
      drag = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, a: Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2), rot: st.rot };
      host.setPointerCapture(e.pointerId);
      host.classList.add("dragging");
    });
    host.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx);
      st.rot = drag.rot - (a - drag.a);
      render();
    });
    const end = () => { drag = null; host.classList.remove("dragging"); };
    host.addEventListener("pointerup", end);
    host.addEventListener("pointercancel", end);
    host.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        st.rot += (e.key === "ArrowLeft" ? 1 : -1) * 0.08;
        render();
        e.preventDefault();
      } else if (e.key === " " && e.target === host) { button.click(); e.preventDefault(); }
    });
  }

  const api = {
    // a new source image, as when the home page draws another conjecture
    setSeed(newSeed) {
      seed = newSeed;
      img = plate(seed, opts.texture || (gl ? TEX : 256));
      if (gl) gl.setImage(img);
      const keep = { rot: st.rot };
      st = { ...initialState(seed, opts), ...keep };
      render();
    },
    // turn faster while the slot machine runs
    boost(on) { targetSpeed = on ? 14 : 1; if (on) schedule(); },
    destroy() {
      stop(); ro.disconnect(); io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("scroll", onScroll);
      live.delete(api);
    },
  };
  live.add(api);
  render();
  schedule();
  return api;
}

// The router calls this before drawing a new page.
export function destroyAll() {
  for (const k of [...live]) {
    k.destroy();
  }
}
