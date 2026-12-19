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

- Light for everyone, as in the original, whatever the system prefers (revised 19 December 2026). A dark theme mirrors the neutral scale and is chosen by hand with a small *Light / Dark* switch in the footer (never in the top bar); the choice is kept in `localStorage` (no cookie) and applied before the first paint by a classic script in `<head>` (`js/theme.js`; no inline script, for the CSP).
- **Revised on 18 December 2026 (owner's request 2), after measuring the original at 1440×900:**
  - The whole interface is set in monospaced capitals, 12/19 px, weight 400: bar, buttons, text links, footer items, labels. A sans appears only in the dark strip at the bottom.
  - Text is set in a serif, 18/27 px, weight 400.
  - Structural headings are serif capitals, light and widely letter-spaced, centred, followed by a short 200 px rule. Scale: site title 40/48 px weight 300 spacing 8 px; chapter title 28/34 px spacing 5.6 px; cover title 20/26 px spacing 4 px; eyebrows 14/21 px spacing 2.8 px; conjecture title about 40/48 px weight 300, not capitalised; section headings in a conjecture about 26 px; list titles 16/22 px weight 500; descriptions and captions 14/21 px.
  - 2 px corners everywhere. No pills, no rounded cards, no shadows.
  - No accent colour in the interface: ink on paper, with paper tints (`#f5f4ed`, `#f0eee6`) for hover and active states. The clay accent appears only inside figures.
  - Solid 1 px rules (`#d1cfc5`) for structure; dashed 1 px rules between items inside the content.
  - Fonts chosen after comparing candidates: **Newsreader** (serif) and **DM Mono** (mono), both OFL.

### 3.2 Layout

Revised on 18 December 2026. Pages use the full width and are divided into columns by vertical rules, not set in one central column.

- **Top bar:** 60 px, full width, 32 px side margins, bottom rule. On the left the site name and, after a dashed divider, the path (catalog ▸ chapter ▸ conjecture). On the right a search link with a small lens and a small button. No logo.
- **Buttons:** mono capitals, 36 px high, padding 4 px 16 px, 2 px corners. Primary is ink on paper reversed; secondary is the tint `#f5f4ed` with a 1 px `#dedcd1` border. Small buttons are 32 px high. Text links are underlined mono capitals with an arrow.
- **Home:** fills the screen, split by a vertical rule. Left 57.5 %: content centred vertically (title on two lines, rule, text, buttons). Right 42.5 %: a nearly square kaleidoscope, then a centred caption (eyebrow with a dashed divider, spaced title, an italic line, *Open catalog →*).
- **Catalog:** left column 612 px on a slightly darker tint (large kaleidoscope, eyebrow, very large spaced title, subtitle); right column, rows of about 102 px separated by dashed rules, each with *Chapter I* and a serif title, centred, with an arrow on the right.
- **Chapter:** a row under the bar with *Next chapter →*. Left 564 px: eyebrow, a 264 px circular kaleidoscope, spaced title, rule. Right: list entries in a grid (large light roman numeral in a 128 px column, then title and description), dashed rule under each.
- **Conjecture:** three columns. Left rail 248 px: numbered index of the page (the active entry on the tint `#f0eee6`), then *Topics* with chips. Centre: *Next conjecture →*, large centred title with rule, *Significance if true* between two dashed rules with a × to close it, summary with indented first line and superscript citations, figure in a light frame with an italic caption led by a bold *Fig. 1*, *Supporting evidence* as an accordion with *Open all*, *Potential follow-ups* in a tinted box with an italic lead, *Data* and *References* as folding boxes. Right rail 248 px: *Take part*, *Cite*, *Share*, *Versions*. Below: a row of related conjectures.
- **Footer:** a rule, the site name on the left and three columns of links (serif spaced eyebrow with rule, mono capital items), then a dark strip 50 px high (`#141413`) with light sans text.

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

- The original's fonts are proprietary. Use open fonts under the SIL Open Font License, self-hosted: **Newsreader** (serif) and **DM Mono** (mono); the system sans for the dark strip in the footer. (Until 18 December 2026: Source Serif 4, Inter, JetBrains Mono.)
- Do not copy the original's images, stylesheet, scripts, logo or text.
- Simplicius has its own mark: a hexagon, after the galleries of the Library of Babel.
- Every page says it is a parody and is not affiliated with Anthropic.

## 4. Architecture

A **static site with no build step and no backend**: HTML, CSS and native ES modules. Address arithmetic uses `BigInt`. No cookies, no analytics, no third-party requests.

```
index.html                    single shell (History API router)
assets/css/site.css           colour and type tokens, layout
assets/fonts/*.woff2          Newsreader, DM Mono
js/app.js                     router and views
js/simplicius/address.js      address ⇄ (frame, fillers): mixed radix + invertible permutation
js/simplicius/prng.js         deterministic generator seeded by the address
js/simplicius/lexicon.js      block-wise lexicon loading
js/simplicius/frames.js       conjecture frames, sections, slot types
js/simplicius/grammar.js      a/an, italics for taxa, capitalization
js/simplicius/body.js         significance, summary, evidence, follow-ups, apocryphal references and data
js/simplicius/figure.js       procedural SVG figures
js/simplicius/plate.js        natural-history textures, the source images of the kaleidoscopes
js/kaleido.js                 the kaleidoscope (WebGL, canvas 2D fallback)
js/views/reels.js             the slot-machine reels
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
- The notice *Procedurally generated by Simplicius. No evidence exists.* sits at the **end** of every conjecture page, in small type, before the footer (revised 18 December 2026; it used to be a box at the top).
- In the right rail: real search links to PubMed and Europe PMC built from the conjecture's terms, and the parody grant (*Apply for a grant* reveals *funding available: $0.00*; there is no form).

### 5.6 Figures and kaleidoscopes

Everything is derived from the address.

1. **SVG diagram** in the manner of the original (800×640, labels from the lexicon), chosen by frame: boxes-and-arrows mechanism, genome track with arrow-shaped genes, small phylogeny with presence/absence dots, bar chart, cell schematic. Keep the "seen / proposed" legend, with "seen" left empty: everything is dashed.
2. **Kaleidoscope** (revised 18 December 2026, replacing the plates): a three-mirror kaleidoscope (a tiling of equilateral triangles with 60° symmetry) laid over a source image painted from the address in the manner of a natural-history plate: warped noise, wing veins and bands, eyespots, petals, marbling, a printing grain, in high-contrast natural-history palettes. WebGL, with a canvas 2D fallback. Since 19 December 2026 it **moves as a real kaleidoscope does** (this replaces both the earlier rotation of the whole picture and a short-lived fully still version). The mirrors never move: the lattice of triangles keeps its place on the screen, and the picture never rotates in one piece. They are the same for every address (one mirror axis is vertical, so every picture is symmetric left to right), which keeps the slices in place when the conjecture changes. What turns is the object chamber, the plate under the mirrors: after the fold into the base triangle, the sampling coordinates rotate around the triangle's centre and slide a little, so every slice turns on itself and neighbouring slices turn in opposite directions. A turn starts fast, slows steadily and ends at rest on the picture that belongs to the address; no animation loop runs while it rests. It happens when a kaleidoscope first comes into view and whenever the conjecture changes (the new plate cross-fades in during the turn). On the home page a turn lasts as long as the reels and rests with the last one; elsewhere about 2.6 s; turning one Queneau strip gives a short turn. No pause button, no dragging, and no movement at all with `prefers-reduced-motion`. Pixel density is capped at 2. Shapes: nearly square on the home page and the catalog, circular (264 px) at the head of chapters, small and still in lists of related conjectures.

### 5.7 The slot machine

- The movable parts of a title, and addresses, carry quiet tints of their own (six muted tones by slot, readable in both themes), so that what varies can be told at a glance.
- The movable parts of a title are reels. They spin on the home page at load and on every *Another*, and on a conjecture page reached through *Random*. A direct link shows the conjecture already still.
- Inside a small window, other terms of the same type run past, taken from lexicon blocks already loaded. Fixed parts of the sentence do not move.
- Reels stop one after the other, in reading order: the first is still 1 s after the click, then one every 0.4 s (with five reels everything is still by 2.6 s; with many the step shrinks so that the last is still by 3 s). Each decelerates and settles with a small bounce; times are counted from the click (revised 18 December 2026).
- Each reel window is one line high, with a fade at the top and the bottom; a term that wraps gets one window per line. Once still, terms wrap like ordinary text and the lines of the title are balanced.
- No reflow: the final text is laid out from the start (transparent while the reels run).
- The result is the address's: the animation is staging.
- The address spins too, wherever the title does (revised 19 December 2026): the edition prefix *1.* stays, each group of characters is a reel of random Crockford characters of the same length, and the groups stop left to right, the first with the first reel of the title and the last with its last reel. The address is monospaced and laid out from the start, so the line does not move; once still it can be selected and copied. When a strip is turned by hand, the address spins briefly with it.
- A click or a key stops everything at once. With `prefers-reduced-motion` there is no animation; screen readers are given only the final sentence.
- Queneau strips remain: once the reels are still, each movable part can be turned by hand, and turning it spins only that reel, briefly.

## 6. Pages

Revised on 18 December 2026.

- **Home.** Left: *INFINITE / CONJECTURES* and a rule, then one conjecture drawn at random on every visit, large (light serif, about 33 px, centred, not capitalised), with its reels; one line in the style of an eyebrow (*Conjecture 1.… · one of N*); buttons *Another* (primary, in the dark lavender of addresses, since it makes a new one), *Read it*, *Learn more*; under the buttons, small and in the interface's mono capitals, the reverse of the original's grants: *To test whether this conjecture is true, ask your country for money.* Under the site title, a colophon in small spaced mono capitals between hairlines, with the hexagon: *Model — Misanthropic Simplicius*. Right: the kaleidoscope of the conjecture shown, captioned *Catalog ∞ ┊ Life sciences*, its chapter, an italic line, *Open catalog →*. Nothing else above the footer. On narrow screens the conjecture comes first, then the kaleidoscope.
- **Catalog** (`/browse`). The eight sections as chapters; an appendix to the shelves; jump to an address.
- **Chapter** (`/browse/section/<n>`). A handful of conjectures from the section, and its frames.
- **Shelf** (`/browse/shelf/<k>`). The 32 volumes of a shelf, in address order.
- **Conjecture** (`/c/<address>`). All the blocks above. **Queneau strips** on the title: each slot flips forward and backward, and the address, text and figure follow.
- **Search (reverse search).** Type an organism, a process or a molecule: the page gives the exact number of conjectures that contain it and lists the first ones by address. Pasting a title that belongs to the library returns its address.
- **About** and **Methods.** Title and table of contents on the left, text on the right. See section 7.
- **Top bar:** *INFINITE CONJECTURES*, then *CATALOG ∞* and the path; on the right *SEARCH ALL CONJECTURES*, *ABOUT* and a small *RANDOM* button.
- **Footer on every page:** under the site name, the *Light / Dark* switch; the dark strip reads *© 2026 Simplicius · A parody. Not affiliated with or endorsed by Anthropic.*
- **Limits that matter more now that the site resembles the original:** no *Log in* button and no form that collects credentials or data; no Anthropic marks (no logo, no "© Anthropic", no "Claude" in the site's name).
- The issue of the day (270 conjectures chosen by the date) is still computed by `Simplicius.issue` and tested, but no page shows it any more.

## 7. The About page

Revised 19 December 2026: about 350–400 words, with three small SVG figures in the site's style and the tints of the variables, legible in both themes and on a phone. It explains the parody (Claude Conjectures: 270 chosen and documented conjectures produced by Claude models, with grants to test them; here a "model" called Misanthropic Simplicius that is a combinatorial algorithm, with no selection, no evidence and no grants, quantity in place of judgement; a parody, not affiliated with or endorsed by Anthropic) and the idea of Babel (every conjecture already exists at a fixed address; generating one opens an address). Since the second revision of 19 December 2026 it also states the brute-force bet outright, set off from the paragraph: the site almost certainly contains hundreds of thousands of true conjectures that nobody has demonstrated yet. This is an estimate and never a count, so it always travels with its arithmetic and its premise (N = 10,638,702,493,190,449,120; if only one in twenty trillion is true, that makes more than 500,000, since N / 2×10^13 = 531,935); the library cannot say which ones they are, finding out costs experiments, and no particular conjecture is ever presented as true. Figures: (1) one frame with Queneau strips of alternatives under its slots, 2,484 × 20 × 64 × 48 = 152,616,960; (2) sizes on a log scale: 270; 10^14; N = 10,638,702,493,190,449,120; 25^1,312,000 ≈ 10^1,834,097 on a broken bar; (3) a field of identical dots. References stay as a dry list.

Naming: *Misanthropic Simplicius* where the model is presented (home colophon, About, Methods, citation, page description), *Simplicius* as the short name in running text. It is a pun and must read as one: nothing imitates Anthropic's logo, marks or graphics.

Earlier revision, 18 December 2026: the page reads in a minute, about 250–300 words. It keeps what the site is (two or three sentences), the brute-force bet (two sentences), the ancestors as a dry list (one line each: Queneau, Borges, libraryofbabel.info, SCIgen and the other parodists, DEC), Simplicius in one line, and the caveats in two lines. The longer history below (ancestors, combining as a method, the name) lives on the Methods page.

Original outline:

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
