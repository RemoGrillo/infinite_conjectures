// Conjecture frames of edition 1.
//
// A frame is a sentence with typed slots:
//   {type}     the label of a lexicon term of that type
//   {a:type}   the same, preceded by "a" or "an"
//   {H}        a hedge ("may", "might", ...), itself a slot of type "hedge"
//
// Scientific names (types microbe and eukaryote) are set in italics.
// Edition 1 is frozen once deployed: never edit, reorder or remove a frame
// here. A change is a new edition with its own list.

export const SECTIONS = [
  { id: 1, slug: "codes", title: "Other alphabets, other codes",
    blurb: "Codons that change meaning, letters that should not be there, and tRNAs with unusual cargo." },
  { id: 2, slug: "editors", title: "Scribes, scissors and erasers",
    blurb: "Enzymes that rewrite genomes and transcripts, on purpose or by habit." },
  { id: 3, slug: "splicing", title: "Cuts, joins and patches",
    blurb: "Introns, exons and the machines that decide which is which." },
  { id: 4, slug: "dogma", title: "Detours from the central dogma",
    blurb: "Information that flows the wrong way, or by a road nobody has mapped." },
  { id: 5, slug: "chromosomes", title: "Chromosomes in disarray",
    blurb: "Genomes that break, fuse, shuffle and keep spares." },
  { id: 6, slug: "mobile", title: "Wanderers and stowaways",
    blurb: "Elements that move within genomes and between them." },
  { id: 7, slug: "complexity", title: "How complicated things began",
    blurb: "Compartments, cell types and the first versions of familiar machines." },
  { id: 8, slug: "bodies", title: "Bodies and their parts",
    blurb: "Organs, tissues and cells, and what they might be doing when nobody looks." },
];

// figure: mechanism | track | tree | bars | cell
export const FRAMES = [
  // 1. Other alphabets, other codes
  { s: 1, fig: "tree", t: "Some strains of {microbe} {H} read the {codon} codon as {aminoacid}" },
  { s: 1, fig: "cell", t: "{eukaryote} {H} decode the {codon} codon as {aminoacid} in its {component}" },
  { s: 1, fig: "mechanism", t: "Some strains of {microbe} {H} charge a dedicated tRNA with {molecule} at the {codon} codon" },
  { s: 1, fig: "track", t: "The {creature} {H} replace thymine with {molecule} in a single {feature}" },
  { s: 1, fig: "mechanism", t: "{duf} proteins {H} let {microbe} read the {codon} codon as a stop and a sense codon at once" },
  { s: 1, fig: "bars", t: "In {eukaryote}, the {codon} codon {H} be read as {aminoacid} only during {process}" },
  { s: 1, fig: "track", t: "Some strains of {microbe} {H} build their DNA with {molecule} in place of a canonical nucleotide" },
  { s: 1, fig: "bars", t: "Proteins of the {family} family {H} let {microbe} change the meaning of the {codon} codon when it grows in {habitat}" },
  { s: 1, fig: "tree", t: "A reassignment of the {codon} codon to {aminoacid} {H} have arisen independently in {eukaryote} and {microbe}" },
  { s: 1, fig: "cell", t: "The mitochondria of the {creature} {H} read the {codon} codon as {aminoacid}" },

  // 2. Scribes, scissors and erasers
  { s: 2, fig: "mechanism", t: "{duf} proteins of {microbe} {H} act as programmable nucleases guided by transcripts of the {feature}" },
  { s: 2, fig: "track", t: "The {creature} {H} make heritable {substitution} edits in the DNA of its {feature}" },
  { s: 2, fig: "mechanism", t: "Enzymes with the {family} domain {H} write {molecule} into the genome of {microbe} at the {feature}" },
  { s: 2, fig: "track", t: "{eukaryote} {H} use {function} to rewrite its own {feature} during {process}" },
  { s: 2, fig: "mechanism", t: "Some strains of {microbe} {H} carry a retron-like system that copies {a:feature} into their own genome" },
  { s: 2, fig: "cell", t: "In the {celltype} of the {creature}, {family} proteins {H} edit transcripts of genes for {process}" },
  { s: 2, fig: "mechanism", t: "{duf} proteins {H} guide {function} to a specific {feature} in {eukaryote}" },
  { s: 2, fig: "bars", t: "An enzyme that makes {substitution} edits {H} control {process} in {eukaryote}" },
  { s: 2, fig: "track", t: "{eukaryote} {H} use {molecule} to mark its {feature} for repair" },
  { s: 2, fig: "cell", t: "The {creature} {H} silence its {feature} in the {celltype} through {function}" },

  // 3. Cuts, joins and patches
  { s: 3, fig: "mechanism", t: "Transcripts in the {celltype} of the {creature} {H} be spliced by {duf} proteins instead of the spliceosome" },
  { s: 3, fig: "track", t: "{eukaryote} {H} splice its {feature} in two directions during {process}" },
  { s: 3, fig: "mechanism", t: "A self-splicing {feature} in {microbe} {H} release {molecule} as a by-product" },
  { s: 3, fig: "bars", t: "In {eukaryote}, the choice between two splice sites in the {feature} {H} depend on {molecule}" },
  { s: 3, fig: "track", t: "The {creature} {H} join RNA from two different chromosomes into a single transcript in its {anatomy}" },
  { s: 3, fig: "track", t: "Introns of {eukaryote} {H} encode {function} when read backwards" },
  { s: 3, fig: "bars", t: "Proteins of the {family} family {H} mark exons for skipping in the {celltype} during {process}" },
  { s: 3, fig: "cell", t: "The {anatomy} of the {creature} {H} rely on a minor spliceosome built around {family} proteins" },
  { s: 3, fig: "cell", t: "Splicing in the {component} of {eukaryote} {H} be paced by {process}" },
  { s: 3, fig: "mechanism", t: "{duf} proteins {H} splice proteins rather than RNA in {microbe}, leaving {aminoacid} at the junction" },

  // 4. Detours from the central dogma
  { s: 4, fig: "mechanism", t: "Some strains of {microbe} {H} copy protein sequence back into RNA with {duf} proteins" },
  { s: 4, fig: "mechanism", t: "{eukaryote} {H} pass information from {molecule} back into its {feature}" },
  { s: 4, fig: "cell", t: "Ribosomes in the {component} of {eukaryote} {H} translate the {feature} without a start codon" },
  { s: 4, fig: "bars", t: "The {creature} {H} store heritable information in the {molecule} content of its {anatomy}" },
  { s: 4, fig: "mechanism", t: "Proteins of the {family} family {H} make short peptides without ribosomes in {microbe}, starting from {aminoacid}" },
  { s: 4, fig: "mechanism", t: "In {eukaryote}, RNA {H} be copied back into DNA by {function} during {process}" },
  { s: 4, fig: "track", t: "Some strains of {microbe} {H} translate a single {feature} in two reading frames at once in {habitat}" },
  { s: 4, fig: "cell", t: "In the {creature}, the {celltype} {H} inherit {function} through the cytoplasm rather than through DNA" },
  { s: 4, fig: "cell", t: "{duf} proteins {H} let {eukaryote} make proteins from RNA templates in the {component}" },
  { s: 4, fig: "bars", t: "{eukaryote} {H} keep a record of {process} in the {molecule} bound to its {feature}" },

  // 5. Chromosomes in disarray
  { s: 5, fig: "track", t: "The {creature} {H} remove its {feature} from the genome of the {celltype} during {process}" },
  { s: 5, fig: "cell", t: "{eukaryote} {H} keep a spare copy of its genome in the {component}" },
  { s: 5, fig: "track", t: "Chromosomes of {eukaryote} {H} fuse at the {feature} during {process}" },
  { s: 5, fig: "track", t: "The {creature} {H} reorder its chromosomes in the {anatomy} at each generation" },
  { s: 5, fig: "mechanism", t: "Proteins of the {family} family {H} cut and rejoin the chromosome of {microbe} in response to {molecule}" },
  { s: 5, fig: "track", t: "Some strains of {microbe} {H} carry a linear chromosome capped at both ends by copies of the {feature}" },
  { s: 5, fig: "cell", t: "{eukaryote} {H} sort its chromosomes by length in the {component}" },
  { s: 5, fig: "bars", t: "The {celltype} of the {creature} {H} amplify the {feature} hundreds of times during {process}" },
  { s: 5, fig: "track", t: "The centromeres of {eukaryote} {H} wander along the chromosome, guided by {molecule}" },
  { s: 5, fig: "mechanism", t: "{duf} proteins {H} tie the two ends of the chromosome of {microbe} together in {habitat}" },

  // 6. Wanderers and stowaways
  { s: 6, fig: "tree", t: "{a:feature} {H} have jumped from {microbe} into the genome of {eukaryote}" },
  { s: 6, fig: "tree", t: "Transposases of the {family} family {H} move copies of the {feature} between {eukaryote} and {eukaryote}" },
  { s: 6, fig: "tree", t: "The {creature} {H} have acquired {function} from a bacterium living in its {anatomy}" },
  { s: 6, fig: "mechanism", t: "Some strains of {microbe} {H} pass the {feature} to their neighbours inside vesicles rich in {molecule}" },
  { s: 6, fig: "mechanism", t: "{duf} proteins {H} have tamed a retrotransposon to control {process} in {eukaryote}" },
  { s: 6, fig: "track", t: "Mobile elements in {eukaryote} {H} carry {function} from one chromosome to another during {process}" },
  { s: 6, fig: "tree", t: "Genes for {process} {H} have travelled from {microbe} to {microbe} on {a:feature}" },
  { s: 6, fig: "cell", t: "The {creature} {H} silence incoming transposons with {molecule} in its {celltype}" },
  { s: 6, fig: "cell", t: "Elements of the {family} family {H} shuttle between the {component} and the nucleus in {eukaryote}" },
  { s: 6, fig: "tree", t: "Some strains of {microbe} {H} trade {duf} genes with their neighbours in {habitat}" },

  // 7. How complicated things began
  { s: 7, fig: "tree", t: "The {component} {H} descend from an engulfed relative of {microbe}" },
  { s: 7, fig: "tree", t: "The capacity for {function} {H} have passed from an ancestor of {microbe} to the first eukaryotes" },
  { s: 7, fig: "tree", t: "The first {celltype} {H} have appeared when {process} was co-opted for {process}" },
  { s: 7, fig: "mechanism", t: "{duf} proteins {H} be the missing link between {function} and {function}" },
  { s: 7, fig: "cell", t: "{eukaryote} {H} build its {component} out of {family} proteins instead of the usual parts" },
  { s: 7, fig: "tree", t: "Multicellularity in the ancestors of the {creature} {H} have begun with {process}" },
  { s: 7, fig: "tree", t: "The {family} domain {H} be older than the last universal common ancestor, surviving in {microbe}" },
  { s: 7, fig: "cell", t: "Some strains of {microbe} {H} wrap {process} in a membrane-bound compartment" },
  { s: 7, fig: "mechanism", t: "The {component} of {eukaryote} {H} have been assembled from the machinery of {process}" },
  { s: 7, fig: "tree", t: "A primitive form of {process} {H} survive in {microbe} living in {habitat}" },

  // 8. Bodies and their parts
  { s: 8, fig: "tree", t: "The {celltype} of the {creature} {H} be the ancestral site of {process}" },
  { s: 8, fig: "mechanism", t: "The {anatomy} of the {creature} {H} sense {molecule} through {family} proteins" },
  { s: 8, fig: "bars", t: "The {creature} {H} regrow its {anatomy} by reawakening {process}" },
  { s: 8, fig: "cell", t: "The {anatomy} of the {creature} {H} contain an overlooked cell type devoted to {function}" },
  { s: 8, fig: "mechanism", t: "{duf} proteins {H} help the {creature} fold its {anatomy} during {process}" },
  { s: 8, fig: "cell", t: "The {creature} {H} store {molecule} in the {component} of its {celltype}" },
  { s: 8, fig: "tree", t: "The {anatomy} of the {creature} {H} share a developmental origin with its {anatomy}" },
  { s: 8, fig: "bars", t: "Light-sensitive {family} proteins {H} control {process} in the {anatomy} of the {creature}" },
  { s: 8, fig: "bars", t: "The {creature} {H} time {process} by the {molecule} content of its {anatomy}" },
  { s: 8, fig: "mechanism", t: "{eukaryote} {H} use {molecule} as a signal between its {anatomy} and its {anatomy}" },
];

export const ITALIC_TYPES = new Set(["microbe", "eukaryote"]);
// Labels that must never be re-capitalized at the start of a sentence.
export const VERBATIM_TYPES = new Set(["microbe", "eukaryote", "family", "duf", "codon", "substitution"]);
// Types that name an organism (used by the body and the search page).
export const ORGANISM_TYPES = ["microbe", "eukaryote", "creature"];

const SLOT_RE = /\{(?:(a):)?([A-Za-z]+)\}/g;

// Parse a frame's text into literal pieces and slots.
export function parseFrame(text) {
  const parts = [];
  let last = 0;
  for (const m of text.matchAll(SLOT_RE)) {
    if (m.index > last) parts.push({ lit: text.slice(last, m.index) });
    const type = m[2] === "H" ? "hedge" : m[2];
    parts.push({ slot: true, type, article: m[1] === "a" });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ lit: text.slice(last) });
  let k = 0;
  for (const p of parts) if (p.slot) p.index = k++;
  return parts;
}

// Frames with parsed parts and slot type lists, numbered 0..n-1.
export const ED1 = FRAMES.map((f, i) => {
  const parts = parseFrame(f.t);
  return { id: i, section: f.s, figure: f.fig, text: f.t, parts, slots: parts.filter((p) => p.slot).map((p) => p.type) };
});
