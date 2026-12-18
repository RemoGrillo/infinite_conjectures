# Infinite Conjectures — project brief

**Status:** bootstrap. Nothing is built yet. This file is the specification; build the site from it.

## 1. What this is

On 17 December 2026 Anthropic published **Claude Conjectures** (<https://conjectures.claude.com>): an open catalog of candidate discoveries in molecular biology, selected from tens of thousands produced by teams of Claude agents searching public data, with up to $100M in grants to test them.

**Infinite Conjectures** is the playful counterpart. It looks like the original, but its conjectures come from **Simplicius**, which is not a model. Simplicius is an old-fashioned combinatorial generator: sentence frames with interchangeable parts, filled from a very large controlled vocabulary of biology. It works in the spirit of Borges's Library of Babel and Queneau's *Cent mille milliards de poèmes*.

The joke, and the point: generate absurd, "documented" conjectures on demand, in industrial quantity, by brute force, so that sooner or later one of them will be true. Generation costs nothing, because everything runs in the visitor's browser.

- Target address: `https://infiniteconjectures.remogrillo.me`
- Repository: `github.com/RemoGrillo/infinite_conjectures` (public)

## 2. Decisions already made by the owner

| Topic | Decision |
|---|---|
| Language | English everywhere: conjectures, interface, About. |
| "Documentation" of a conjecture | A declared apocryphal apparatus (invented evidence, references and datasets, in an openly fictional Borgesian register), plus real links to PubMed and Europe PMC searches so a reader can check whether the idea is already studied. |
| Extras in v1 | Queneau strips; Babel-style reverse search. |
| Not in v1 | RDF export as a DEC conjectural world; live literature counts; per-conjecture social previews; Italian version. |
| Commits | No AI attribution lines of any kind. |

## 3. The original, as observed on 18 December 2026

These notes describe what to evoke. Recreate the look from scratch; copy nothing (see 3.5).

### 3.1 Colour and type

Reference values read from the original's stylesheet:

| Role | Light theme |
|---|---|
| Page background | `#faf9f5` |
| Secondary / tertiary surface | `#f5f4ed` / `#f0eee6` |
| Primary text | `#1f1e1d` |
| Secondary / tertiary text | `#3d3d3a` / `#73726c` |
| Rules (light / medium) | `#dedcd1` / `#d1cfc5` |
| Disabled, hover border | `#b0aea5` |
| Darkest | `#141413` |
| Accent ("clay") | `#d97757`, emphasized `#ba5b3c` |

- A dark theme mirrors the neutral scale. Support `prefers-color-scheme`.
- Three type roles: a serif for prose and headings, a sans for interface text, a mono for metadata.
- Body size about 15 px for prose and 14 px for interface text; line height 1.5; heading line heights around 1.2–1.25.
- Weights used: 400, 500, 580, 600.

### 3.2 Layout

- Reading column 680–720 px, centred.
- Thin top bar: site name on the left, a few links and search on the right, a 1 px bottom rule.
- Home: a centred intro (heading, one paragraph, buttons, max width about 560 px), then "issue" blocks separated by 1 px rules, each centred with cover art.
- Chapter heads: centred, uppercase, letter-spaced.
- Cards: a two-column grid, thumbnail in the first third and text in the rest, with a dashed bottom border; a small uppercase status label.
- Conjecture page: status eyebrow, title, figure, then blocks; references and data sit in collapsible disclosures.
- Footer: a top rule, columns of links, small tertiary-coloured legal text.

### 3.3 Shape of the data

The original catalog has 270 entries (266 with status `conjecture`, 4 with status `finding`), in one issue ("Genome Gazing", number 1) with eight sections:

1. New nucleotides and genetic codes
2. Nature's gene editors
3. Novelties and oddities in splicing
4. Extensions of the central dogma
5. Genome rearrangement and chromosome biology
6. Mobile DNA and gene transfer
7. Origins of cellular complexity
8. Animal and human biology

Each entry has: id, status, section, title, a list of topics, a card (a short label and a one-sentence text), a figure, and versions.

Each conjecture page is a list of blocks, in this order:

| Block | Content |
|---|---|
| significance | One paragraph: why it would matter if true. |
| summary | One paragraph with numbered citations. |
| figure | One diagram with a caption. |
| evidence (3–4) | A heading that is itself a full-sentence claim, then a paragraph, usually with a small chart. |
| questions | "Potential follow-ups": an italic lead ("If … ") and a numbered list of bold questions, each with a short elaboration. |
| references | Numbered list: authors, year, journal, quoted title, a one-line gloss. |
| data | Named datasets with accession identifiers. |

### 3.4 Title and figure style

Titles are hedged, specific, single-sentence claims. Examples of the register (for style only):

- "Some soil bacteria may read the glutamate codon GAA as a 23rd amino acid"
- "The swamp guppy may make heritable A-to-G edits in the DNA of its SINE retrotransposons"
- "Some large phages may read the quadruplet CGGN as a single codon for leucine or glutamate"
- "A naturally split jelly-roll domain may enable one protein to bind dozens of exported bacterial proteins"

Figures are SVG diagrams on an 800×640 canvas in a sans face: rectangles, circles, lines and short labels, with a legend that separates what was **seen** (solid lines) from what is **proposed** (dashed lines).

### 3.5 What must not be copied

- The original's fonts are proprietary. Use open fonts under the SIL Open Font License, self-hosted: **Source Serif 4** (serif), **Inter** (sans), **JetBrains Mono** (mono).
- Do not copy the original's images, stylesheet, scripts, logo or text.
- Simplicius has its own mark: a hexagon, after the galleries of the Library of Babel.
- Every page says it is a parody and is not affiliated with Anthropic.

## 4. Architecture

A **static site with no build step and no backend**: HTML, CSS and native ES modules. Address arithmetic uses `BigInt`. No cookies, no analytics, no third-party requests.

```
index.html                    single shell (History API router)
assets/css/site.css           colour and type tokens, layout
assets/fonts/*.woff2          Source Serif 4, Inter, JetBrains Mono
js/app.js                     router and views
js/simplicius/address.js      address ⇄ (frame, fillers): mixed radix + invertible permutation
js/simplicius/prng.js         deterministic generator seeded by the address
js/simplicius/lexicon.js      block-wise lexicon loading
js/simplicius/frames.js       conjecture frames, sections, slot types
js/simplicius/grammar.js      a/an, italics for taxa, capitalization
js/simplicius/body.js         significance, summary, evidence, follow-ups, apocryphal references and data
js/simplicius/figure.js       procedural SVG figures
js/simplicius/plate.js        "plates" after the Babel Image Archives (canvas)
js/views/                     home, conjecture, browse, search, about, methods
content/about.html            text of the About page
lexicon/ed1/                  generated, frozen lexicon (manifest + JSON blocks)
tools/build_lexicon.py        downloads and filters the ontologies → lexicon/ed1
tools/check.mjs               automatic checks (bijection, grammar, determinism)
tools/serve.mjs               local test server with single-page fallback
deploy/                       example nginx vhost
NOTICE                        attributions for the lexicon and the fonts
```

The router uses real paths (`/c/<address>`, `/browse`, `/search`, `/about`, `/methods`), so the web server must fall back to `index.html` for unknown paths.

No `LICENSE` file yet: the owner will choose the licence.

## 5. Simplicius, the generator

### 5.1 Lexicon (the controlled vocabulary)

`tools/build_lexicon.py` downloads open ontologies once, keeps clean terms (not obsolete, readable, bounded length, no odd characters), shuffles each list with a fixed seed, and writes `lexicon/ed1/`. Every term keeps its ontology identifier.

| Slot types | Source | Download |
|---|---|---|
| biological processes, molecular functions, cellular components | Gene Ontology | `https://purl.obolibrary.org/obo/go/go-basic.obo` |
| molecules | ChEBI (short names only) | `https://ftp.ebi.ac.uk/pub/databases/chebi/ontology/chebi_lite.obo` |
| protein families and domains, including the DUFs | Pfam | `https://ftp.ebi.ac.uk/pub/databases/Pfam/current_release/Pfam-A.clans.tsv.gz` |
| organisms (scientific and common names) | UniProt species list | `https://ftp.uniprot.org/pub/databases/uniprot/current_release/knowledgebase/complete/docs/speclist.txt` |
| cell types | Cell Ontology | `https://purl.obolibrary.org/obo/cl/cl-basic.obo` |
| anatomy | Uberon | `https://purl.obolibrary.org/obo/uberon/uberon-basic.obo` |
| sequence features | Sequence Ontology | `https://purl.obolibrary.org/obo/so.obo` |
| habitats | ENVO | `https://purl.obolibrary.org/obo/envo.obo` |
| codons, amino acids, verbs, hedges, techniques | hand-written lists | — |

All eight downloads answered on 18 December 2026. Expected total: 100–120 thousand terms.

- **Licences:** read each source's licence from the source itself and record it, with the version or date downloaded, in `NOTICE` and on the Methods page. Most are CC BY 4.0 and Pfam is CC0, but confirm each one; do not rely on this sentence.
- **Blocks:** store each slot type in blocks of 512 terms, so a conjecture page downloads only the few blocks it needs. The search page may lazily load a full label index.
- **Raw dumps stay out of git** (`vendor/` is ignored). Only the built lexicon is committed.

### 5.2 Frames

About 80 hand-written frames in 8 sections that echo the original's sections without reusing their names. A frame is a sentence with typed slots:

- `Some {taxon} may read the {codon} codon as {molecule}`
- `{protein family} may enable {taxon} to bypass {process}`
- `The {cell type} of {common-name organism} may be the ancestral site of {process}`

Write frames so that any filler of the right type gives a grammatical sentence. Ontology terms are noun phrases: design around that. Prefer the generic singular ("The swamp guppy may …") to pluralizing common names. Scientific names are set in italics.

### 5.3 Deliberate limits

- Descriptive biology only: molecular, cellular, evolutionary.
- No disease or drug vocabularies and no therapeutic frames. No conjecture may read as medical advice.
- No frames about making a pathogen more dangerous (more virulent, more transmissible, harder to treat).

### 5.4 Babel-style addresses

Every conjecture is a number.

1. Frame *i* has slots with lexicon sizes *n*₁…*n*ₖ, so it holds *S*ᵢ = Π *n*ⱼ conjectures. The library holds *N* = Σ *S*ᵢ.
2. A conjecture (frame, fillers) maps to an ordinal *x* in [0, *N*): the frame's offset plus the fillers read as a mixed-radix number.
3. The public address is *A* = *P*(*x*), where *P* is an invertible permutation of [0, *N*), for example one or more rounds of (*a*·*x* + *b*) mod *N* with gcd(*a*, *N*) = 1. Neighbouring addresses must give unrelated conjectures, as on libraryofbabel.info.
4. The address string is an edition prefix plus *A* in Crockford base 32, zero-padded and grouped: `/c/1.7G4K-2M9X-…`.

Consequences to preserve:

- **Permanence.** The same address shows the same page to everyone, forever. Edition 1 (`lexicon/ed1`, the frame list, the permutation constants) is frozen once deployed. Any change to lexicon or frames is a new edition (`ed2`) with its own prefix; old addresses keep resolving.
- **An exact count.** *N* is computed, not estimated, and shown on the home page. Expect 10²⁰–10²³. Queneau stopped at 10¹⁴.
- **Reverse search is arithmetic,** not an index of pages.

### 5.5 Body of a conjecture

Derived from the same seed, mirroring the blocks in 3.3: card, significance, summary, three evidence blocks with invented statistics, potential follow-ups, apocryphal references, apocryphal data.

- Apocrypha must be unmistakable: journals and authors that do not exist, identifiers such as `BABEL-0003912` that do not imitate DOIs or real accession numbers. Never use a real author's name or a real journal's name.
- A fixed notice at the top of every conjecture: *Procedurally generated by Simplicius. No evidence exists.*
- At the bottom: real search links to PubMed and Europe PMC built from the conjecture's terms, and the parody grant line (*funding available: $0.00*).

### 5.6 Figures

Everything is derived from the address. Two families:

1. **SVG diagram** in the manner of the original (800×640, labels from the lexicon), chosen by frame: boxes-and-arrows mechanism, genome track with arrow-shaped genes, small phylogeny with presence/absence dots, bar chart, cell schematic. Keep the "seen / proposed" legend, with "seen" left empty: everything is dashed.
2. **Plate**, after the Babel Image Archives: an image generated from the conjecture's number (organic noise: Voronoi cells, branching, bands, rings), captioned as a "micrograph" from the universal library of images. Also used as cover art for sections and cards.

## 6. Pages

- **Home.** A masthead like the original's; the exact *N*; a demonstration conjecture with strips; the issue of the day (270 conjectures, determined by the date); buttons *Random*, *Browse*, *About*.
- **Conjecture** (`/c/<address>`). All the blocks above. **Queneau strips** on the title: each slot flips forward and backward, and the address, text and figure follow. Previous / next. Permalink.
- **Browse.** The library by section and by shelf (address ranges); jump to an address.
- **Search (reverse search).** Type an organism, a process or a molecule: the page gives the exact number of conjectures that contain it and lists the first ones by address. Pasting a title that belongs to the library returns its address.
- **About.** See section 7.
- **Methods.** How Simplicius works, the numbers, the sources and licences of the lexicon.
- **Footer on every page:** *A parody. Not affiliated with or endorsed by Anthropic.*

## 7. The About page

Outline:

1. **What it is and why.** Claude Conjectures keeps the evidence and selects. Simplicius drops the evidence and keeps the quantity. What remains shows where the value of a conjecture lies: not in being statable.
2. **The brute-force bet and its flaw.** The library contains everything, so nothing in it can be found (Borges).
3. **Ancestors.** Ramon Llull's *Ars*; Leibniz, *Dissertatio de arte combinatoria*; the engine of Lagado in *Gulliver's Travels*; Kurd Lasswitz, *Die Universalbibliothek*; Borel's typing monkeys; **Borges, *La biblioteca de Babel***; **Queneau, *Cent mille milliards de poèmes***; Nanni Balestrini, *Tape Mark I*; Italo Calvino, *Cibernetica e fantasmi*; Chomsky's "colorless green ideas"; Racter; the Postmodernism Generator; **SCIgen**; snarXiv; Jonathan Basile's libraryofbabel.info and its Image Archives.
4. **The serious side.** Don Swanson's "undiscovered public knowledge" (combinatorial hypotheses later confirmed); Lenat's AM and Eurisko; Fajtlowicz's Graffiti; the Robot Scientist; the Ramanujan Machine; Popper's *Conjectures and Refutations*. And **DEC**: Fabio Vitali and Valentina Pasqual, *Provenance-Enhanced Statements in Knowledge Graphs*, arXiv:2606.15246 (2026). DEC stands for Doxastic, Epistemic, Conjectural. It is a logical treatment of what it means to state something without asserting it: statements live in "cognitive worlds", and a conjectural world holds a hypothesis that is evaluated against reality without becoming factual. Simplicius produces conjectures by the quintillion; DEC is about what one may logically do with a conjecture once it is stated. Live demonstrator: <https://w3id.org/conjectures/dec>.
5. **Who Simplicius is.** Simplicio, the defender of received opinion in Galileo's *Dialogo*; Simplicius of Cilicia, the commentator.
6. **Caveats and credits.**

Requirements for this page:

- **Check every date, title and attribution against a reliable source before publishing.** The list above is from memory and is a list of leads, not of verified facts.
- The owner will proofread the DEC paragraph. Keep it short and accurate; flag it for review.
- **Be exact about what is algorithmic.** The conjectures are generated by a deterministic algorithm at each visit, with no model involved. The frames and the site were written by hand with the help of an AI assistant. Do not claim that no language model was involved anywhere.

## 8. Verification

- `node tools/check.mjs`:
  - address → conjecture → address round trip on 10⁵ samples;
  - the same address gives byte-identical output twice;
  - 1 000 fills per frame with no form errors (a/an, double spaces, unclosed italics, length bounds);
  - prints *N*.
- Read about 200 sampled titles and drop frames that sound wrong or drift toward medicine.
- `node tools/serve.mjs`, then check in a browser: home, strips, reverse search, a deep link, dark theme, a narrow screen.
- After deployment: `/`, one `/c/<address>` and one lexicon block all answer 200, compressed, over a valid certificate.

## 9. Deployment

Static files behind a web server that:

- falls back to `/index.html` for unknown paths;
- compresses JSON, JS, CSS and SVG;
- sets a long cache lifetime on `lexicon/ed1/` and on fonts (both immutable);
- serves the site publicly, with no login.

Server-specific details are not kept in this public repository.
