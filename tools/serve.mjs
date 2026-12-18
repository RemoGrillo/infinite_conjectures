#!/usr/bin/env node
// Local test server: static files, single-page fallback to /index.html,
// gzip for text types, long cache for the frozen lexicon and the fonts.
//
//   node tools/serve.mjs [port]        (default 8080, or $PORT)
//   HOST=0.0.0.0 node tools/serve.mjs  to listen beyond localhost

import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.argv[2] || process.env.PORT || 8080);
const HOST = process.env.HOST || "127.0.0.1";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".png": "image/png", ".ico": "image/x-icon",
};
const COMPRESS = /^(text\/|application\/json|image\/svg)/;
// Only these top-level paths are served as files; anything else gets the app shell.
const PUBLIC = /^\/(index\.html|assets\/|js\/|lexicon\/|content\/|robots\.txt$)/;

const cache = new Map();

async function load(file) {
  const s = await stat(file);
  const hit = cache.get(file);
  if (hit && hit.mtime === s.mtimeMs) return hit;
  const body = await readFile(file);
  const entry = { body, mtime: s.mtimeMs, gz: null };
  cache.set(file, entry);
  return entry;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    let rel = decodeURIComponent(url.pathname);
    if (rel.includes("..") || rel.includes("\0")) { res.writeHead(400).end(); return; }
    let file = path.join(ROOT, rel);
    let isShell = false;
    if (rel === "/" || !PUBLIC.test(rel)) { file = path.join(ROOT, "index.html"); isShell = true; }
    let entry;
    try { entry = await load(file); }
    catch {
      if (/\.[a-z0-9]+$/i.test(rel)) { res.writeHead(404, { "content-type": "text/plain" }).end("not found"); return; }
      file = path.join(ROOT, "index.html"); isShell = true; entry = await load(file);
    }
    const type = TYPES[path.extname(file)] || "application/octet-stream";
    const headers = {
      "content-type": type,
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "vary": "Accept-Encoding",
    };
    if (/^\/lexicon\/ed\d+\/.+\.json$/.test(rel) && !rel.endsWith("manifest.json") || rel.startsWith("/assets/fonts/")) {
      headers["cache-control"] = "public, max-age=31536000, immutable";
    } else {
      headers["cache-control"] = isShell ? "no-cache" : "public, max-age=300";
    }
    let body = entry.body;
    if (COMPRESS.test(type) && /\bgzip\b/.test(req.headers["accept-encoding"] || "")) {
      entry.gz ||= gzipSync(entry.body);
      body = entry.gz;
      headers["content-encoding"] = "gzip";
    }
    headers["content-length"] = body.length;
    res.writeHead(200, headers);
    res.end(req.method === "HEAD" ? undefined : body);
  } catch (err) {
    res.writeHead(500, { "content-type": "text/plain" }).end(String(err));
  }
});

server.listen(PORT, HOST, () => console.log(`Infinite Conjectures on http://${HOST}:${PORT}`));
