// Methods: how Simplicius works, the numbers, the sources and licences.

import { esc, fmtBig } from "./common.js";
import { typeName } from "./strips.js";
import { approxWords } from "../simplicius/simplicius.js";

const SOURCE_NAMES = {
  go: ["Gene Ontology", "https://geneontology.org"],
  chebi: ["ChEBI", "https://www.ebi.ac.uk/chebi/"],
  pfam: ["Pfam (InterPro)", "https://www.ebi.ac.uk/interpro/"],
  uniprot: ["UniProt controlled vocabulary of species", "https://www.uniprot.org/docs/speclist"],
  cl: ["Cell Ontology", "https://obophenotype.github.io/cell-ontology/"],
  uberon: ["Uberon", "https://uberon.github.io"],
  so: ["Sequence Ontology", "http://www.sequenceontology.org"],
  envo: ["Environment Ontology", "https://sites.google.com/site/environmentontology/"],
  hand: ["Hand-written lists", null],
};
const LICENCES = {
  "http://creativecommons.org/licenses/by/4.0/": "CC BY 4.0",
  "https://creativecommons.org/licenses/by/4.0/": "CC BY 4.0",
  "http://creativecommons.org/licenses/by/3.0/": "CC BY 3.0",
  "https://creativecommons.org/publicdomain/zero/1.0/": "CC0 1.0",
};

export async function render(app, { token }) {
  const S = await app.S();
  if (!app.current(token)) return;
  app.setTitle("Methods");
  const m = S.lex.manifest;
  const types = Object.entries(m.types);
  const sizes = S.library.sizes.map((s, i) => ({ s, i })).sort((a, b) => (b.s > a.s ? 1 : b.s < a.s ? -1 : 0));
  const big = sizes[0], small = sizes.at(-1);
  const pct = (x) => (Number((x * 10000n) / S.N) / 100).toFixed(2);

  app.main.innerHTML = `
  <article class="column prose" style="padding-bottom:20px">
    <header class="page-head"><div class="eyebrow">Methods</div><h1>How Simplicius works</h1>
      <p>Everything on this site is computed in your browser by a deterministic program. No model is consulted when you visit.</p></header>

    <h2>The lexicon</h2>
    <p>Simplicius draws its terms from ${fmtBig(m.total)} labels in ${types.length} slot types, taken from open biological ontologies
      and a few short lists written by hand. A build script downloads each source once, keeps terms that are current (not obsolete),
      readable and of bounded length, removes medical, pharmacological and pathogen-related vocabulary, shuffles each list with a fixed key
      and stores it in blocks of ${m.blockSize} terms. A conjecture page downloads only the blocks it needs.</p>
    <table class="plain" style="font-family:var(--sans)"><thead><tr><th>Slot type</th><th>Source</th><th style="text-align:right">Terms</th></tr></thead><tbody>
      ${types.map(([t, v]) => `<tr><td>${esc(typeName(t))}</td><td>${esc(SOURCE_NAMES[v.source][0])}</td><td class="num">${fmtBig(v.count)}</td></tr>`).join("")}
    </tbody></table>

    <h2 style="margin-top:32px">Frames</h2>
    <p>${S.frames.length} sentence frames, written by hand in ${S.sections.length} sections, have typed slots: <em>Some strains of
      [microbe] [hedge] read the [codon] codon as [amino acid]</em>. Any term of the right type fills a slot, so a frame with slots of
      sizes <i>n</i><sub>1</sub>…<i>n</i><sub>k</sub> holds their product. The largest frame holds ${fmtBig(big.s)} conjectures
      (${pct(big.s)}% of the library), the smallest ${fmtBig(small.s)}. The <a href="/browse">browse pages</a> list every frame.</p>

    <h2>Addresses</h2>
    <p>The library holds <span class="mono">N = ${fmtBig(S.N)}</span> conjectures (${esc(approxWords(S.N))}), counted exactly.
      Each conjecture is a number. Its frame and its terms give an ordinal <i>x</i> in [0, N): the frame's offset plus the terms read
      as a mixed-radix number. The public address is <i>A</i> = <i>P</i>(<i>x</i>), where <i>P</i> is a fixed, invertible permutation of
      [0, N): a keyed Feistel network on a power of two, restricted to N by cycle walking. Neighbouring addresses therefore hold unrelated
      conjectures, as on Jonathan Basile's libraryofbabel.info. The address is written as the edition, a dot, and <i>A</i> in Crockford
      base 32: <span class="mono">${S.library.format(12345678901234567n % S.N)}</span>.</p>
    <p>The same address shows the same page to everyone, forever. Edition 1 (its lexicon, frames and permutation keys) is frozen;
      any change becomes edition 2, and edition 1 addresses keep resolving.</p>

    <h2>The rest of the page</h2>
    <p>The significance, summary, evidence, follow-ups, references and data are written from templates by a pseudo-random generator
      seeded with the address. They are invented, and they say so. The references cite journals and authors that do not exist,
      in years that have not happened, with identifiers such as <span class="mono">BABEL-0003912</span> that imitate no real scheme.
      Only the PubMed and Europe PMC links are real: they search the literature for the conjecture's terms.</p>
    <p>Figures are SVG diagrams drawn from the same seed in five families (mechanism, genome track, phylogeny, bar chart, cell).
      Their legend distinguishes what was seen (solid) from what is proposed (dashed); nothing was seen, so everything is dashed.
      Plates are textures generated from the address, after the image archives of libraryofbabel.info.</p>

    <h2>Random choices and the issue of the day</h2>
    <p>Drawing a uniform address would almost always land in the few largest frames. <em>Random</em> therefore draws a frame first,
      uniformly, then its terms. The issue of the day draws 270 conjectures, spread over the eight sections, from a generator seeded with
      the date.</p>

    <h2>Reverse search</h2>
    <p>Because every term of a type appears equally often, the number of conjectures containing a term is arithmetic: for each frame
      with <i>m</i> slots of that type and lexicon size <i>n</i>, it holds <i>S</i>·(1 − ((<i>n</i>−1)/<i>n</i>)<sup><i>m</i></sup>)
      of them. A pasted title is matched against every frame, trying every way of splitting it into terms of the lexicon.</p>

    <h2>Sources and licences</h2>
    <table class="plain" style="font-family:var(--sans)"><thead><tr><th>Source</th><th>Version</th><th>Licence</th></tr></thead><tbody>
      ${Object.entries(m.sources).map(([k, v]) => `<tr><td>${SOURCE_NAMES[k][1] ? `<a href="${SOURCE_NAMES[k][1]}" rel="noopener">${esc(SOURCE_NAMES[k][0])}</a>` : esc(SOURCE_NAMES[k][0])}</td>
        <td class="mono" style="font-size:12px">${esc(v.version)}</td><td>${v.license.startsWith("http") ? `<a href="${esc(v.license)}" rel="noopener">${esc(LICENCES[v.license] || v.license)}</a>` : esc(v.license)}</td></tr>`).join("")}
    </tbody></table>
    <p style="font-size:14px;margin-top:10px">Downloaded on 18 December 2026. The Sequence Ontology file declares no licence;
      CC BY 4.0 is the licence of its repository. None of these projects endorses this site.
      Fonts: Source Serif 4 (Adobe), Inter (The Inter Project Authors) and JetBrains Mono (JetBrains), all under the SIL Open Font License 1.1, self-hosted.
      Full notices are in the <a href="https://github.com/RemoGrillo/infinite_conjectures/blob/main/NOTICE" rel="noopener">NOTICE</a> file.</p>

    <h2>Limits</h2>
    <p>Simplicius describes molecular, cellular and evolutionary biology only. Its lexicon leaves out disease and drug vocabularies,
      and no frame proposes a therapy or makes an organism more dangerous. Nothing here is advice of any kind.</p>
  </article>`;
}
