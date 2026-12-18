// Block-wise access to a lexicon edition (lexicon/<edition>/).
//
// The lexicon is a manifest plus, for every slot type, JSON blocks of
// `blockSize` rows. A row is [label, identifier, ...extra]. Rows are only
// read after their block has been loaded: call ensure() first, then the
// synchronous accessors.

export class Lexicon {
  // fetchJSON(path) -> Promise<any>, path relative to the edition directory
  constructor(edition, fetchJSON) {
    this.edition = edition;
    this.fetchJSON = fetchJSON;
    this.manifest = null;
    this.blocks = new Map();   // "type/n" -> rows
    this.pending = new Map();  // "type/n" -> Promise
  }

  async init() {
    if (!this.manifest) this.manifest = await this.fetchJSON("manifest.json");
    return this;
  }

  get types() { return this.manifest.types; }
  get blockSize() { return this.manifest.blockSize; }

  count(type) {
    const t = this.manifest.types[type];
    if (!t) throw new Error(`unknown slot type: ${type}`);
    return t.count;
  }

  key(type, index) { return `${type}/${Math.floor(index / this.blockSize)}`; }

  loadBlock(key) {
    if (this.blocks.has(key)) return Promise.resolve();
    if (!this.pending.has(key)) {
      const p = this.fetchJSON(`${key}.json`).then((rows) => {
        this.blocks.set(key, rows);
        this.pending.delete(key);
      }, (err) => {
        this.pending.delete(key);
        throw err;
      });
      this.pending.set(key, p);
    }
    return this.pending.get(key);
  }

  // pairs: iterable of [type, index]
  async ensure(pairs) {
    const keys = new Set();
    for (const [type, index] of pairs) keys.add(this.key(type, index));
    await Promise.all([...keys].map((k) => this.loadBlock(k)));
  }

  // Load every block of a type (used by search).
  async loadType(type, onProgress) {
    const n = this.manifest.types[type].blocks;
    let done = 0;
    await Promise.all(Array.from({ length: n }, (_, b) => this.loadBlock(`${type}/${b}`).then(() => {
      done++;
      if (onProgress) onProgress(type, done, n);
    })));
  }

  has(type, index) { return this.blocks.has(this.key(type, index)); }

  row(type, index) {
    const rows = this.blocks.get(this.key(type, index));
    if (!rows) throw new Error(`block not loaded: ${type} ${index}`);
    return rows[index % this.blockSize];
  }

  label(type, index) { return this.row(type, index)[0]; }

  // All labels of a fully loaded type, in index order.
  labels(type) {
    const t = this.manifest.types[type];
    const out = [];
    for (let b = 0; b < t.blocks; b++) {
      const rows = this.blocks.get(`${type}/${b}`);
      if (!rows) throw new Error(`type not fully loaded: ${type}`);
      for (const r of rows) out.push(r[0]);
    }
    return out;
  }
}

// Browser loader: blocks are immutable, so let the HTTP cache keep them.
export function browserFetcher(base) {
  return async (path) => {
    const r = await fetch(`${base}/${path}`);
    if (!r.ok) throw new Error(`${r.status} ${base}/${path}`);
    return r.json();
  };
}
