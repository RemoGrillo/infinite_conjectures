// The body of a conjecture: significance, summary, evidence, follow-ups,
// apocryphal references and data. Everything is derived from the frame,
// the fillers and a generator seeded by the address, so the same address
// always gives the same page.
//
// Apocrypha are unmistakable on purpose: journals and authors are invented,
// years lie in the future, identifiers look like BABEL-0003912 and imitate
// no real scheme (no DOIs, no accession numbers).

import { escapeHTML, termHTML, capitalize, segmentsHTML, decapitalize } from "./grammar.js";
import { ORGANISM_TYPES } from "./frames.js";

// Extra terms drawn for every conjecture, in this order, before the body is
// written. They give the body something to talk about besides the title.
export const EXTRAS = [
  "process", "process", "process", "process", "molecule", "molecule", "molecule", "habitat", "habitat",
  "celltype", "function", "function", "component", "eukaryote", "eukaryote",
  "microbe", "microbe", "creature", "feature", "family", "duf", "anatomy",
  "technique", "technique", "technique", "technique",
];

const TOPIC_OF_SECTION = {
  1: "the genetic code", 2: "the fidelity of inherited sequence", 3: "splicing",
  4: "the flow of genetic information", 5: "the architecture of genomes",
  6: "the boundaries of the genome", 7: "the origins of cellular complexity",
  8: "the division of labour between tissues",
};

const JOURNALS = [
  "Annals of the Crimson Hexagon", "Bulletin of the Lagado Academy of Projectors",
  "Tlön Review of Idealist Biology", "Proceedings of the Orbis Tertius Society",
  "Uqbar Journal of Speculative Zoology", "Letters from the Infinite Shelf",
  "Journal of the Ninth Gallery", "Simplician Commentaries in Biology", "Acta Babelica",
  "Notes from the Universal Library", "Quarterly of the Unvisited Hexagons",
  "Transactions of the Society for Unwritten Results", "Memoirs of the Forking Paths",
  "Review of Exhaustive Memory", "The Babylonian Lottery Gazette", "Archives of the Total Library",
  "Journal of Plausible Mechanisms", "Combinatorial Letters of the Hexagon",
  "Proceedings of the Garden of Branching Genomes", "Bulletin of Inverse Searches",
];

const SURNAME_START = ["Qu", "Xy", "Zor", "Yv", "Ulv", "Thr", "Vash", "Orm", "Kesv", "Bryx", "Ix",
  "Ostr", "Mav", "Zel", "Hev", "Drav", "Ysk", "Arnq", "Pelz", "Quel", "Vyr", "Obr", "Tz", "Esq"];
const SURNAME_MID = ["a", "e", "o", "i", "au", "ae", "y", "ou", "ei"];
const SURNAME_END = ["xel", "quist", "vane", "dra", "zek", "morrow", "lith", "venn", "drek", "sarr",
  "thil", "quorn", "bex", "yndt", "olm", "azar", "essk", "urne", "vakt", "ombre"];
const INITIALS = "ABCDEFGHIJKLMNOPQRSTVWYZ";

const ADVERBS = ["quietly", "persistently", "faintly", "unmistakably, to the authors,", "reproducibly, twice,", "intermittently"];

// ------------------------------------------------------------------ helpers

function orgRef(type, label) {
  if (type === "creature") return "the " + escapeHTML(label);
  return termHTML(type, label);
}

function fmtInt(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function pValue(rng) {
  const digits = rng.pick([2, 2, 3, 3, 4]);
  const v = rng.range(1, 49);
  return "0." + "0".repeat(digits - 2) + String(v).padStart(2, "0");
}

function surname(rng) {
  return rng.pick(SURNAME_START) + rng.pick(SURNAME_MID) + rng.pick(SURNAME_END);
}

function author(rng) {
  const k = rng.pick([1, 1, 2]);
  let ini = "";
  for (let i = 0; i < k; i++) ini += INITIALS[rng.int(INITIALS.length)] + ".";
  return `${surname(rng)}, ${ini}`;
}

// Capitalize the first letter only when that cannot damage a name or symbol.
function cap(html) {
  return /^[a-z][a-z'\-]*(\s|,|$)/.test(html) ? capitalize(html) : html;
}

// A term as a noun phrase that can be detected, removed or measured.
function thing(x) {
  const e = escapeHTML(x.label);
  switch (x.type) {
    case "family": return `proteins with the ${e} domain`;
    case "duf": return `${e} proteins`;
    case "feature": case "component": return `the ${e}`;
    default: return termHTML(x.type, x.label);
  }
}

function cite(n) { return `<sup class="cite">[${n}]</sup>`; }

// ------------------------------------------------------------------ the body

// ctx: { frame, section, slots: [{type,label,id,extra}], extras: [{type,label,id,extra}],
//        segments, address, ordinal }
export function writeBody(ctx, rng) {
  const { slots, extras, section } = ctx;
  const ex = {};
  for (const e of extras) (ex[e.type] ||= []).push(e);
  const take = (type) => ex[type].shift();

  const named = slots.filter((s) => s.type !== "hedge");
  const orgSlot = named.find((s) => ORGANISM_TYPES.includes(s.type));
  const org = orgSlot || take("creature");
  const O = orgRef(org.type, org.label);
  // A: a molecular "thing" the evidence can detect or remove; B: a process.
  const THING_TYPES = ["molecule", "function", "family", "duf", "feature", "aminoacid", "component"];
  const A = named.find((s) => THING_TYPES.includes(s.type)) || take("molecule");
  const B = named.find((s) => s.type === "process") || take("process");
  const AH = thing(A);
  const BH = termHTML(B.type, B.label);
  // the two title terms the summary mentions, whatever their types
  // (two distinct terms, or only one when the title has no second)
  const pair = named.filter((s) => s !== orgSlot);
  const T1 = pair[0] || A;
  const T2 = [...pair.slice(1), B, A].find((x) => x && x.label !== T1.label) || null;
  const unit = org.type === "microbe" ? "strains" : "populations";

  const org2 = take("eukaryote"), org3 = take("microbe"), org4 = take("microbe"), org5 = take("eukaryote");
  const O2 = termHTML(org2.type, org2.label), O3 = termHTML(org3.type, org3.label);
  const O4 = termHTML(org4.type, org4.label), O5 = termHTML(org5.type, org5.label);
  const P1 = take("process"), P2 = take("process"), P3 = take("process");
  const M1 = take("molecule"), M2 = take("molecule");
  const Hab1 = take("habitat"), Hab2 = take("habitat");
  const Cell = take("celltype"), F1 = take("function"), F2 = take("function");
  const Comp = take("component"), Feat = take("feature"), Fam = take("family"), Duf = take("duf");
  const Anat = take("anatomy");
  const T = ex.technique.map((t) => escapeHTML(t.label));
  const h = (x) => termHTML(x.type, x.label);

  const topic = TOPIC_OF_SECTION[section.id];
  const gallery = Number(ctx.ordinal % 9973n) + 1;
  const shelf = Number((ctx.ordinal / 9973n) % 97n) + 1;
  const titleInline = segmentsHTML(decapitalize(ctx.segments));

  // ---------------------------------------------------------------- references
  const nref = rng.range(6, 9);
  const refTitles = [
    () => T2 ? `${cap(termHTML(T1.type, T1.label))} and ${termHTML(T2.type, T2.label)} in ${O2}`
      : `${cap(termHTML(T1.type, T1.label))} in ${O2}, and nowhere else`,
    () => `A survey of ${h(P1)} across ${rng.range(12, 4096)} hexagons`,
    () => `On the ${h(Feat)} of ${O3}`,
    () => `Evidence against ${AH}: a reply`,
    () => `${cap(T[0])} of the ${h(Comp)} in ${O5}`,
    () => `${cap(h(M1))} as a signal in ${h(Hab1)}`,
    () => `Proteins with the ${escapeHTML(Fam.label)} domain do not do what we expected`,
    () => `${escapeHTML(Duf.label)}: a family of unknown function, and why it should stay that way`,
    () => `${cap(h(P2))} without ${h(F1)}`,
    () => `What ${O4} does in ${h(Hab2)}`,
    () => `The ${h(Cell)} reconsidered`,
    () => `A complete catalogue of the ${h(Anat)}, with omissions`,
    () => `${cap(T[1])} at scale: ${rng.range(3, 900)} genomes and no conclusions`,
    () => `Is ${h(B)} older than we think?`,
  ];
  const glosses = [
    "Reports the signal discussed under the first line of evidence.",
    "Disagrees, for reasons it does not state.",
    "Cited for completeness; no one has read it to the end.",
    "Describes the method, and its many caveats, in a footnote.",
    "The only study with a control group; the control group was the hypothesis.",
    "Contains the dataset listed below, and a second one that was lost.",
    "A review that cites itself.",
    "Proposes the opposite conclusion from the same figure.",
    "Retracted and reinstated in the same issue.",
    "Written in a hexagon that no one has visited since.",
    "Agrees in principle and in nothing else.",
  ];
  const titleOrder = rng.sample(refTitles.map((_, i) => i), nref);
  const glossOrder = rng.sample(glosses.map((_, i) => i), nref);
  const references = titleOrder.map((ti, k) => {
    const na = rng.range(1, 4);
    const authors = Array.from({ length: na }, () => author(rng));
    if (rng.chance(0.4)) authors.push("et al.");
    const year = rng.range(2031, 2199);
    const journal = rng.pick(JOURNALS);
    const vol = rng.range(1, 99);
    const page = rng.range(1, 1900);
    return {
      n: k + 1,
      authors: authors.join(", "),
      year,
      journal,
      where: `${vol}: ${page}–${page + rng.range(3, 40)}`,
      title: refTitles[ti](),
      gloss: glosses[glossOrder[k]],
      id: `BABEL-${String(rng.range(1, 9999999)).padStart(7, "0")}`,
    };
  });
  const R = () => rng.range(1, nref);

  // ---------------------------------------------------------------- data
  const ndata = rng.range(2, 3);
  const dataNames = [
    () => `${cap(T[0])} of ${O2}, gallery ${gallery}`,
    () => `Shelf ${shelf} survey of ${h(Hab1)}`,
    () => `${cap(T[2])} of ${O3} under ${rng.range(2, 12)} conditions`,
    () => `Uncurated ${h(Feat)} annotations, all hexagons`,
    () => `${cap(h(M1))} measurements in ${h(Hab2)}`,
  ];
  const data = rng.sample(dataNames.map((_, i) => i), ndata).map((i) => ({
    name: dataNames[i](),
    id: rng.chance(0.5)
      ? `BABEL-${String(rng.range(1, 9999999)).padStart(7, "0")}`
      : `HEXAGON-${rng.range(1000, 9999)}.${String(rng.range(1, 99)).padStart(2, "0")}`,
    size: `${fmtInt(rng.range(3, 980))} ${rng.pick(["volumes", "shelves", "records", "samples", "pages"])}`,
  }));

  // ---------------------------------------------------------------- significance
  const sigPool = [
    () => `If true, ${O} would join the short list of organisms in which ${topic} departs from the textbook account.`,
    () => `It would suggest that ${AH} and ${BH} are less separate than their places in the ontologies imply.`,
    () => `The interest is less in ${O} itself than in what the case would say about how often ${h(P1)} is reinvented.`,
    () => `A confirmation would oblige textbooks to add a footnote; a refutation would cost nothing.`,
    () => `If it holds, the search for similar cases should start in ${h(Hab1)}, where ${O3} and its relatives live.`,
    () => `It would also give ${h(F1)} a second career, which few molecular functions are known to have.`,
    () => `Nothing supports it. It is offered because it can be stated, which is not the same as being worth stating.`,
    () => `Such a finding would turn ${AH} from a curiosity into a mechanism, and ${BH} from a mechanism into a question.`,
    () => `Were it confirmed, ${topic} would need one more exception, and exceptions have a way of becoming rules.`,
  ];
  const sigIdx = rng.sample([0, 1, 2, 4, 5, 7, 8], 2);
  const sigLast = rng.chance(0.35) ? [6] : [3];
  const significance = sigIdx.concat(sigLast).map((i) => sigPool[i]()).join(" ");

  // ---------------------------------------------------------------- summary
  const summary = [
    T2
      ? `Simplicius found this conjecture on shelf ${shelf} of gallery ${gallery}, where ${termHTML(T1.type, T1.label)} and ${termHTML(T2.type, T2.label)} happen to be filed side by side.${cite(R())}`
      : `Simplicius found this conjecture on shelf ${shelf} of gallery ${gallery}, filed under ${termHTML(T1.type, T1.label)} for no better reason than its spelling.${cite(R())}`,
    rng.pick([
      `Earlier apocryphal surveys of ${O2} reported ${T[0]} signals compatible with ${h(P1)}${cite(R())}, and a reanalysis of ${O3} found an excess of ${h(Feat)} annotations near genes for ${h(P2)}${cite(R())}.`,
      `${cap(T[1])} of ${O2} is said to have shown traces of ${h(M1)} in the ${h(Comp)}${cite(R())}, although the same study also reported traces of everything else.`,
      `A related claim about ${O4} in ${h(Hab2)}${cite(R())} was never tested, which is the usual fate of related claims.`,
    ]),
    rng.pick([
      `No measurement links the two directly. The pieces below were generated together, and they agree with each other because they were made to.`,
      `The evidence below is invented, as is its agreement. The question underneath it may not be.`,
      `What follows is the evidence one would want, written in advance of anyone looking for it.`,
    ]),
  ].join(" ");

  // ---------------------------------------------------------------- evidence
  const evidencePool = [
    () => {
      const n = rng.range(12, 480), k = rng.range(Math.ceil(n / 3), n - 1);
      return {
        heading: `${cap(T[2])} detects ${AH} in ${k} of ${n} sampled ${unit} of ${O}`,
        body: `Across ${n} ${unit}, ${k} carried a signal that the authors attribute to ${AH}${cite(R())}. The remaining ${n - k} were set aside as uninformative (p = ${pValue(rng)}, by a test chosen after the fact). A second team, working in ${h(Hab1)}, saw the same pattern ${rng.pick(ADVERBS)}${cite(R())}.`,
        chart: { kind: "bars", unit: "strains", labels: ["with signal", "without"], values: [k, n - k] },
      };
    },
    () => {
      const fold = (rng.range(15, 140) / 10).toFixed(1);
      const steps = rng.range(5, 7);
      let v = rng.range(5, 20);
      const values = [];
      for (let i = 0; i < steps; i++) { values.push(v); v += rng.range(0, 25); }
      return {
        heading: `Levels of ${h(M1)} rise ${fold}-fold during ${h(P1)}`,
        body: `Time courses in ${O2} show ${h(M1)} accumulating as ${h(P1)} proceeds${cite(R())}. The rise is steepest in the ${h(Cell)}, and it vanishes when ${AH} is absent, or at least was not seen when it was absent${cite(R())}.`,
        chart: { kind: "line", unit: "relative level", labels: values.map((_, i) => `t${i}`), values },
      };
    },
    () => {
      const groups = [org2, org3, org4, org5].map((o) => o.label);
      const values = groups.map(() => rng.range(0, 100));
      return {
        heading: `Genes for ${BH} sit next to the ${h(Feat)} in distantly related genomes`,
        body: `In ${O2}, ${O3}, ${O4} and ${O5}, genes for ${BH} lie within a few kilobases of the ${h(Feat)} more often than chance would allow${cite(R())}. Conserved neighbourhoods are a classic hint of shared function; they are also a classic artefact of how genomes are assembled${cite(R())}.`,
        chart: { kind: "bars", unit: "% of genomes", labels: groups, values, italic: true },
      };
    },
    () => {
      const pct = rng.range(61, 97);
      return {
        heading: `Removing ${AH} abolishes the effect in ${pct}% of replicates`,
        body: `When ${AH} was removed, the effect disappeared in ${pct}% of replicates, as judged by ${T[3]}${cite(R())}. The other ${100 - pct}% were attributed to ${h(Hab2)} contamination, a diagnosis that is easy to make and hard to refute.`,
        chart: { kind: "bars", unit: "% of replicates", labels: ["effect lost", "effect kept"], values: [pct, 100 - pct] },
      };
    },
    () => {
      const n = rng.range(4, 6);
      const labels = [], values = [];
      for (let i = 0; i < n; i++) { labels.push(`clade ${String.fromCharCode(65 + i)}`); values.push(rng.chance(0.6) ? 1 : 0); }
      values[0] = 1;
      return {
        heading: `Proteins with the ${escapeHTML(Fam.label)} domain appear wherever the trait appears`,
        body: `A presence–absence survey finds proteins with the ${escapeHTML(Fam.label)} domain in every clade where the trait has been described, and in ${rng.range(2, 9)} where it has not been looked for${cite(R())}. ${escapeHTML(Duf.label)} proteins follow the same pattern, though no one knows what they do${cite(R())}.`,
        chart: { kind: "dots", unit: "present", labels, values },
      };
    },
    () => {
      const a = rng.range(20, 60), b = a + rng.range(10, 40);
      return {
        heading: `The ${h(Comp)} of ${O2} contains more ${h(M2)} than expected`,
        body: `Fractionation of ${O2} recovered ${h(M2)} from the ${h(Comp)} at ${b} units against ${a} in controls${cite(R())}. The excess is modest, the controls were few, and the hypothesis would explain it if it were true.`,
        chart: { kind: "bars", unit: "units", labels: ["controls", h(Comp)], values: [a, b] },
      };
    },
    () => {
      const r = (rng.range(31, 89) / 100).toFixed(2);
      return {
        heading: `${cap(h(F2))} tracks ${h(P3)} across ${rng.range(6, 40)} conditions`,
        body: `Under the conditions tested, ${h(F2)} rose and fell with ${h(P3)} (r = ${r})${cite(R())}. Correlation is not causation, and in this library it is not even correlation: both columns were generated from the same seed.`,
        chart: { kind: "line", unit: "activity", labels: ["c1", "c2", "c3", "c4", "c5", "c6"], values: Array.from({ length: 6 }, () => rng.range(5, 95)) },
      };
    },
  ];
  const evidence = rng.sample(evidencePool.map((_, i) => i), 3).map((i) => evidencePool[i]());

  // ---------------------------------------------------------------- follow-ups
  const qPool = [
    () => ({ q: `Does ${T[0]} find the same signal in ${O2}?`,
      a: `A close relative is the cheapest control. If the signal is there too, the conjecture is about a lineage, not an organism.` }),
    () => ({ q: `Is ${AH} required, or merely present?`,
      a: `Removing it and watching what is lost would separate a mechanism from a coincidence.` }),
    () => ({ q: `How old is the arrangement?`,
      a: `Ancestral sequence reconstruction across the relatives of ${O} would say whether it was invented once or many times.` }),
    () => ({ q: `Does it depend on ${h(Hab1)}?`,
      a: `Organisms often do unusual things only where they live. Laboratory culture may be exactly the wrong place to look.` }),
    () => ({ q: `Has someone already looked?`,
      a: `The literature links at the foot of this page are real. The answer may well be yes, and it may well be no.` }),
    () => ({ q: `What would refute it?`,
      a: `A clean absence of ${AH} under ${T[1]} would be enough. Refutations are cheaper than confirmations, which is the point of stating conjectures at all.` }),
    () => ({ q: `Could ${escapeHTML(Duf.label)} proteins be involved?`,
      a: `Families of unknown function are where surprises live. This one is as good a candidate as any, which is to say no better.` }),
  ];
  const nq = rng.range(3, 4);
  const questions = {
    lead: `Suppose, for the sake of argument, that ${titleInline}. Several things should then follow.`,
    items: rng.sample(qPool.map((_, i) => i), nq).map((i) => qPool[i]()),
  };

  // ---------------------------------------------------------------- card
  const card = {
    label: section.title,
    text: rng.pick([
      `A conjecture about ${topic}, involving ${AH} and ${BH}.`,
      `${cap(topic)}, revisited by brute force: ${AH} meets ${BH}.`,
      `One of ${ctx.libraryWords} ways to be wrong about ${topic}.`,
    ]),
  };

  return { significance, summary, evidence, questions, references, data, card };
}

// Real literature searches built from the conjecture's terms.
export function literatureLinks(slots) {
  const named = slots.filter((s) => !["hedge", "codon", "substitution", "aminoacid"].includes(s.type));
  const org = named.find((s) => ORGANISM_TYPES.includes(s.type));
  const rest = named.filter((s) => s !== org);
  // Search organisms by their scientific name; common names are kept in extra.
  const orgTerm = org ? (org.type === "creature" && org.extra ? org.extra : org.label) : null;
  const terms = [orgTerm, ...rest.slice(0, 2).map((s) => s.type === "family" && s.extra ? s.extra : s.label)]
    .filter(Boolean).slice(0, 3);
  const query = terms.map((t) => `"${t.replace(/"/g, "")}"`).join(" AND ");
  return {
    terms,
    query,
    pubmed: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`,
    europepmc: `https://europepmc.org/search?query=${encodeURIComponent(query)}`,
  };
}
