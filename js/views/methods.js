// Methods: how Simplicius works, the numbers, the sources and licences.

import { esc, fmtBig } from "./common.js";
import { proseLayout } from "./prose.js";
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
  app.crumbs([{ label: "Methods" }]);
  const m = S.lex.manifest;
  const types = Object.entries(m.types);
  const sizes = S.library.sizes.map((s, i) => ({ s, i })).sort((a, b) => (b.s > a.s ? 1 : b.s < a.s ? -1 : 0));
  const big = sizes[0], small = sizes.at(-1);
  const pct = (x) => (Number((x * 10000n) / S.N) / 100).toFixed(2);

  const html = `
    <p>Everything on this site is computed in your browser by a deterministic program. No model is consulted when you visit.</p>

    <h2>The lexicon</h2>
    <p>Misanthropic Simplicius (Simplicius for short) draws its terms from ${fmtBig(m.total)} labels in ${types.length} slot types, taken from open biological ontologies
      and a few short lists written by hand. A build script downloads each source once, keeps terms that are current (not obsolete),
      readable and of bounded length, removes medical, pharmacological and pathogen-related vocabulary, shuffles each list with a fixed key
      and stores it in blocks of ${m.blockSize} terms. A conjecture page downloads only the blocks it needs.</p>
    <table class="table"><thead><tr><th>Slot type</th><th>Source</th><th style="text-align:right">Terms</th></tr></thead><tbody>
      ${types.map(([t, v]) => `<tr><td>${esc(typeName(t))}</td><td>${esc(SOURCE_NAMES[v.source][0])}</td><td class="num">${fmtBig(v.count)}</td></tr>`).join("")}
    </tbody></table>

    <h2>Frames</h2>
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
      Each conjecture also has a kaleidoscope: a three-mirror kaleidoscope (a tiling of equilateral triangles, each the mirror
      image of its neighbours) laid over a texture painted from the address, in the manner of a natural-history plate: warped noise,
      wing veins and bands, eyespots, petals, a printing grain. It moves as a real one does: the mirrors stay where they are, and
      the texture under them turns, slows and comes to rest. No image is downloaded.</p>
    <p>On the home page, and when you ask for a random conjecture, the movable parts of the title spin like the reels of a slot
      machine and stop one after the other, and so do the groups of characters of the address. The animation is staging only: the conjecture, and its address, were drawn before the
      first reel moved.</p>

    <h2>Random choices</h2>
    <p>Drawing a uniform address would almost always land in the few largest frames. <em>Random</em> therefore draws a frame first,
      uniformly, then its terms. The handfuls on the chapter pages are drawn the same way, from a generator seeded with the date.</p>

    <h2>Reverse search</h2>
    <p>Because every term of a type appears equally often, the number of conjectures containing a term is arithmetic: for each frame
      with <i>m</i> slots of that type and lexicon size <i>n</i>, it holds <i>S</i>·(1 − ((<i>n</i>−1)/<i>n</i>)<sup><i>m</i></sup>)
      of them. A pasted title is matched against every frame, trying every way of splitting it into terms of the lexicon.</p>

    <h2>Ancestors</h2>
    <p>Machines for producing statements are old. Ramon Llull's Art, refined over decades into the <em>Ars generalis ultima</em>
      (1305–1308) and the <em>Ars brevis</em> (1308), combined principles with rotating concentric circles. Leibniz took up the idea in his
      <em>Dissertatio de arte combinatoria</em> (1666). Swift mocked it in <em>Gulliver's Travels</em> (1726): at the Academy of Lagado a
      frame of wooden blocks, carrying every word of the language, is turned by forty handles, so that books may be written
      “without the least assistance from genius or study.”</p>
    <p>Kurd Lasswitz's story “Die Universalbibliothek” (1904) computed the size of a library holding every possible book. In 1913
      Émile Borel imagined a million monkeys typing ten hours a day. Jorge Luis Borges gave the idea its most famous form in
      “La biblioteca de Babel” (1941): hexagonal galleries, five shelves to a wall, thirty-two books to a shelf, 410 pages to a book.
      The shelves of this site borrow his thirty-two volumes.</p>
    <p>Raymond Queneau's <em>Cent mille milliards de poèmes</em> (Gallimard, 1961) printed ten sonnets on strips that can be turned line by
      line, for 10<sup>14</sup> poems; the strips on every title here are his. The same year Nanni Balestrini composed <em>Tape Mark I</em>
      on an IBM 7070, recombining lines from three source texts. In 1967 Italo Calvino lectured on literature as a combinatorial process
      in “Cibernetica e fantasmi”. Noam Chomsky's “colorless green ideas sleep furiously” (<em>Syntactic Structures</em>, 1957)
      had already shown that a sentence can be grammatical and meaningless at once.</p>
    <p>Then came the parodists: Racter, credited with <em>The Policeman's Beard Is Half Constructed</em> (1984, by William Chamberlain
      and Thomas Etter); Andrew C. Bulhak's Postmodernism Generator (1996); SCIgen, written at MIT by Jeremy Stribling, Max Krohn and
      Dan Aguayo, whose random paper was accepted as a non-reviewed paper at a 2005 conference; David Simmons-Duffin's snarXiv (2010),
      which generates titles and abstracts in theoretical physics; and Jonathan Basile's
      <a href="https://libraryofbabel.info" rel="noopener">libraryofbabel.info</a> (2015), which built Borges's library as a website
      with an address for every page, and whose Image Archives suggested the generated images on these pages.</p>

    <h2>Combining as a method</h2>
    <p>Combining is also a method. In 1986 Don R. Swanson argued that the literature holds “undiscovered public knowledge”: two bodies
      of work that never cite each other may together imply a hypothesis neither states, and one such hypothesis of his was later
      supported by a trial. His approach became the field of literature-based discovery. Douglas Lenat's AM (1976) and Eurisko generated
      concepts and conjectures by heuristic search; Siemion Fajtlowicz's Graffiti, written in the mid-1980s, produced conjectures in graph
      theory that mathematicians then proved or refuted; Ross King's Robot Scientist (2004) and its successor Adam (2009) generated
      hypotheses in yeast genetics and tested them; the Ramanujan Machine (2021) generates conjectures about fundamental constants.
      Behind all of them stands Karl Popper's <em>Conjectures and Refutations</em> (1963): knowledge grows by bold guesses and
      severe tests, and a guess is worth what its test is worth.</p>
    <p>A conjecture also raises a logical question: what may one do with a statement that is put forward without being asserted?
      Fabio Vitali and Valentina Pasqual address it in <a href="https://arxiv.org/abs/2606.15246" rel="noopener"><em>Provenance-Enhanced
      Statements in Knowledge Graphs</em></a> (arXiv:2606.15246, 2026). Their framework, DEC (Doxastic, Epistemic, Conjectural),
      groups statements that share a provenance into “cognitive worlds”, drawn from doxastic, epistemic and conjectural modal logics
      and kept distinct from a factual core called reality, so that one can reason over attributed claims without treating disagreement
      as inconsistency. Simplicius produces conjectures by the quintillion; DEC is about what one may logically do with a conjecture
      once it has been stated. A <a href="https://w3id.org/conjectures/dec" rel="noopener">live demonstrator</a> is online.</p>

    <h2>The name</h2>
    <p>In Galileo's <em>Dialogo sopra i due massimi sistemi del mondo</em> (1632), Simplicio defends the received, Aristotelian view of
      the world against the new one. His name is said to recall Simplicius of Cilicia (c. 480–560), the Neoplatonist philosopher who
      wrote the most important ancient commentaries on Aristotle, and it was suspected of hiding <em>semplice</em>, simpleton. Our
      Simplicius is a little of both: a diligent commentator on the received vocabulary of biology, and a simple machine.
      Its full name, Misanthropic Simplicius, is a pun on the name of the company whose catalog this site parodies, and nothing more.</p>

    <h2>Sources and licences</h2>
    <table class="table"><thead><tr><th>Source</th><th>Version</th><th>Licence</th></tr></thead><tbody>
      ${Object.entries(m.sources).map(([k, v]) => `<tr><td>${SOURCE_NAMES[k][1] ? `<a href="${SOURCE_NAMES[k][1]}" rel="noopener">${esc(SOURCE_NAMES[k][0])}</a>` : esc(SOURCE_NAMES[k][0])}</td>
        <td class="mono" style="font-size:12px">${esc(v.version)}</td><td>${v.license.startsWith("http") ? `<a href="${esc(v.license)}" rel="noopener">${esc(LICENCES[v.license] || v.license)}</a>` : esc(v.license)}</td></tr>`).join("")}
    </tbody></table>
    <p class="small">Downloaded on 18 December 2026. The Sequence Ontology file declares no licence;
      CC BY 4.0 is the licence of its repository. None of these projects endorses this site.
      Fonts: Newsreader (The Newsreader Project Authors) and DM Mono (The DM Mono Project Authors), both under the SIL Open Font License 1.1, self-hosted.
      Full notices are in the <a href="https://github.com/RemoGrillo/infinite_conjectures/blob/main/NOTICE" rel="noopener">NOTICE</a> file.</p>

    <h2>Limits</h2>
    <p>Simplicius describes molecular, cellular and evolutionary biology only. Its lexicon leaves out disease and drug vocabularies,
      and no frame proposes a therapy or makes an organism more dangerous. Nothing here is advice of any kind.</p>
  `;
  proseLayout(app, { eyebrow: "Methods", title: "How Simplicius works", html });
}
