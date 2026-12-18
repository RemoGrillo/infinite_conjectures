// Deterministic pseudo-random numbers, seeded by a string (the address).
// Integer arithmetic only (Math.imul, shifts), so every engine gives the
// same sequence.

// cyrb128: hashes a string into four 32-bit seeds.
function cyrb128(str) {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4; h2 ^= h1; h3 ^= h1; h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

export class Rng {
  constructor(seed) {
    [this.a, this.b, this.c, this.d] = cyrb128(String(seed));
    for (let i = 0; i < 12; i++) this.u32();
  }

  // sfc32
  u32() {
    let { a, b, c, d } = this;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    this.a = a; this.b = b; this.c = c; this.d = d;
    return t >>> 0;
  }

  // Uniform integer in [0, n), n < 2^32, without modulo bias.
  int(n) {
    if (n <= 1) return 0;
    const limit = 4294967296 - (4294967296 % n);
    let x;
    do { x = this.u32(); } while (x >= limit);
    return x % n;
  }

  range(lo, hi) { return lo + this.int(hi - lo + 1); }       // inclusive
  float() { return this.u32() / 4294967296; }                  // [0, 1)
  chance(p) { return this.float() < p; }
  pick(list) { return list[this.int(list.length)]; }

  // k distinct items, in drawn order
  sample(list, k) {
    const a = list.slice();
    const out = [];
    for (let i = 0; i < k && a.length; i++) out.push(a.splice(this.int(a.length), 1)[0]);
    return out;
  }

  // Uniform BigInt in [0, n).
  big(n) {
    n = BigInt(n);
    if (n <= 1n) return 0n;
    const bits = n.toString(2).length;
    const words = Math.ceil(bits / 32);
    const mask = (1n << BigInt(bits)) - 1n;
    for (;;) {
      let x = 0n;
      for (let i = 0; i < words; i++) x = (x << 32n) | BigInt(this.u32());
      x &= mask;
      if (x < n) return x;
    }
  }
}

// A seed from the platform's random source, for "Random" and similar.
export function freshSeed() {
  const c = globalThis.crypto;
  if (c && c.getRandomValues) {
    const a = new Uint32Array(4);
    c.getRandomValues(a);
    return Array.from(a, (x) => x.toString(16)).join("");
  }
  return String(Math.random()) + String(Date.now());
}
