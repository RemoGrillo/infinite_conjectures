// Babel-style addresses.
//
// Frame i with slot sizes n_1..n_k holds S_i = n_1 * ... * n_k conjectures;
// the library holds N = sum of S_i. A conjecture (frame, fillers) is the
// ordinal x = offset_i + fillers read as a mixed-radix number (first slot
// most significant). The public number is A = P(x), where P is a keyed
// Feistel permutation of [0, 2^(2h)) restricted to [0, N) by cycle walking:
// a bijection of [0, N), so every number below N is a conjecture and every
// conjecture has exactly one number, and neighbouring numbers give
// unrelated conjectures.
//
// The address string is "<edition>." followed by A in Crockford base 32,
// zero-padded to the width of N - 1 and grouped by four: 1.7G4K-2M9X-...

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export class Library {
  // frames: list from frames.js; counts: type -> lexicon size
  // keys: array of 32-bit round keys (frozen per edition)
  constructor({ edition, frames, counts, keys }) {
    this.edition = edition;
    this.frames = frames;
    this.keys = keys;
    this.radices = frames.map((f) => f.slots.map((t) => {
      const n = counts[t];
      if (!n) throw new Error(`no lexicon count for slot type ${t}`);
      return BigInt(n);
    }));
    this.sizes = this.radices.map((rs) => rs.reduce((a, b) => a * b, 1n));
    this.offsets = [];
    let acc = 0n;
    for (const s of this.sizes) { this.offsets.push(acc); acc += s; }
    this.N = acc;

    const bits = (this.N - 1n).toString(2).length;
    this.half = Math.ceil(bits / 2);
    this.halfMask = (1n << BigInt(this.half)) - 1n;
    this.halfWords = Math.ceil(this.half / 32);
    this.digits = Math.ceil(bits / 5);
  }

  // ---------------------------------------------------------- ordinals

  ordinal(frame, fillers) {
    const rs = this.radices[frame];
    if (fillers.length !== rs.length) throw new Error("wrong number of fillers");
    let x = 0n;
    for (let j = 0; j < rs.length; j++) {
      const d = BigInt(fillers[j]);
      if (d < 0n || d >= rs[j]) throw new Error("filler out of range");
      x = x * rs[j] + d;
    }
    return this.offsets[frame] + x;
  }

  fromOrdinal(x) {
    x = BigInt(x);
    if (x < 0n || x >= this.N) throw new Error("ordinal out of range");
    let lo = 0, hi = this.offsets.length - 1;
    while (lo < hi) {   // last frame whose offset <= x
      const mid = (lo + hi + 1) >> 1;
      if (this.offsets[mid] <= x) lo = mid; else hi = mid - 1;
    }
    const rs = this.radices[lo];
    let r = x - this.offsets[lo];
    const fillers = new Array(rs.length);
    for (let j = rs.length - 1; j >= 0; j--) {
      fillers[j] = Number(r % rs[j]);
      r /= rs[j];
    }
    return { frame: lo, fillers };
  }

  // ---------------------------------------------------------- permutation

  round(r, k) {
    // Keyed hash of a half-block, integer-only, returns `half` bits.
    const words = [];
    let v = r;
    for (let i = 0; i < this.halfWords; i++) { words.push(Number(v & 0xffffffffn)); v >>= 32n; }
    let out = 0n;
    for (let j = 0; j < this.halfWords; j++) {
      let h = (this.keys[k] ^ Math.imul(j + 1, 0x9e3779b9)) | 0;
      for (const w of words) {
        h = Math.imul(h ^ w, 0x85ebca6b);
        h ^= h >>> 13;
        h = Math.imul(h, 0xc2b2ae35);
        h ^= h >>> 16;
      }
      h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
      h ^= h >>> 12;
      h = Math.imul(h, 0x297a2d39);
      h ^= h >>> 15;
      out |= BigInt(h >>> 0) << BigInt(32 * j);
    }
    return out & this.halfMask;
  }

  feistel(x) {
    const H = BigInt(this.half);
    let L = x >> H, R = x & this.halfMask;
    for (let k = 0; k < this.keys.length; k++) [L, R] = [R, L ^ this.round(R, k)];
    return (L << H) | R;
  }

  feistelInverse(y) {
    const H = BigInt(this.half);
    let L = y >> H, R = y & this.halfMask;
    for (let k = this.keys.length - 1; k >= 0; k--) [L, R] = [R ^ this.round(L, k), L];
    return (L << H) | R;
  }

  permute(x) {
    x = BigInt(x);
    do { x = this.feistel(x); } while (x >= this.N);
    return x;
  }

  unpermute(a) {
    a = BigInt(a);
    do { a = this.feistelInverse(a); } while (a >= this.N);
    return a;
  }

  // ---------------------------------------------------------- strings

  format(A) {
    A = BigInt(A);
    let s = "";
    for (let i = 0; i < this.digits; i++) { s = CROCKFORD[Number(A & 31n)] + s; A >>= 5n; }
    return `${this.edition}.` + s.match(/.{1,4}/g).join("-");
  }

  // Returns the number A, or null if the string is not an address of this edition.
  parse(str) {
    const m = String(str).trim().match(/^(\d+)\.([0-9A-Za-z\-\s]+)$/);
    if (!m || Number(m[1]) !== this.edition) return null;
    const body = m[2].replace(/[\s-]/g, "").toUpperCase()
      .replace(/O/g, "0").replace(/[IL]/g, "1");
    if (!body || body.length > this.digits) return null;
    let A = 0n;
    for (const c of body) {
      const v = CROCKFORD.indexOf(c);
      if (v < 0) return null;
      A = A * 32n + BigInt(v);
    }
    return A < this.N ? A : null;
  }

  // ---------------------------------------------------------- shortcuts

  address(frame, fillers) { return this.format(this.permute(this.ordinal(frame, fillers))); }

  locate(str) {
    const A = this.parse(str);
    if (A === null) return null;
    return { A, ...this.fromOrdinal(this.unpermute(A)) };
  }

  // Number of conjectures that use term `index` of `type` in at least one slot.
  countContaining(type) {
    let total = 0n;
    const per = [];
    for (let i = 0; i < this.frames.length; i++) {
      const m = this.frames[i].slots.filter((t) => t === type).length;
      if (!m) continue;
      const n = this.radices[i][this.frames[i].slots.indexOf(type)];
      // S_i * (1 - ((n-1)/n)^m), exact because n^m divides S_i
      const c = (this.sizes[i] / n ** BigInt(m)) * (n ** BigInt(m) - (n - 1n) ** BigInt(m));
      per.push({ frame: i, count: c });
      total += c;
    }
    return { total, per };
  }
}

export { CROCKFORD };
