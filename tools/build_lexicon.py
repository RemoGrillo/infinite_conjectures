#!/usr/bin/env python3
"""Build the Simplicius lexicon from open ontologies.

Downloads the raw sources once into vendor/ (ignored by git), keeps clean
terms, shuffles each slot type with a fixed, version-independent key, and
writes lexicon/<edition>/: a manifest plus JSON blocks of 512 terms.

    python3 tools/build_lexicon.py            # build lexicon/ed1
    python3 tools/build_lexicon.py --edition ed2

An edition is frozen once deployed: if lexicon/<edition>/FROZEN exists the
script refuses to write to it. Standard library only.
"""

import argparse
import gzip
import hashlib
import json
import re
import shutil
import sys
import time
import urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR = ROOT / "vendor"
BLOCK = 512

SOURCES = {
    "go": ("https://purl.obolibrary.org/obo/go/go-basic.obo", "go-basic.obo"),
    "chebi": ("https://ftp.ebi.ac.uk/pub/databases/chebi/ontology/chebi_lite.obo", "chebi_lite.obo"),
    "pfam": ("https://ftp.ebi.ac.uk/pub/databases/Pfam/current_release/Pfam-A.clans.tsv.gz", "Pfam-A.clans.tsv.gz"),
    "pfam_notes": ("https://ftp.ebi.ac.uk/pub/databases/Pfam/current_release/relnotes.txt", "Pfam-relnotes.txt"),
    "uniprot": ("https://ftp.uniprot.org/pub/databases/uniprot/current_release/knowledgebase/complete/docs/speclist.txt", "speclist.txt"),
    "cl": ("https://purl.obolibrary.org/obo/cl/cl-basic.obo", "cl-basic.obo"),
    "uberon": ("https://purl.obolibrary.org/obo/uberon/uberon-basic.obo", "uberon-basic.obo"),
    "so": ("https://purl.obolibrary.org/obo/so.obo", "so.obo"),
    "envo": ("https://purl.obolibrary.org/obo/envo.obo", "envo.obo"),
}

# Words that pull a term toward medicine, drugs or pathogenicity. A term
# containing any of them (case-insensitive, as a word prefix) is dropped
# from every vocabulary.
BLOCKLIST = [
    "disease", "disorder", "syndrome", "cancer", "carcinom", "carcinog", "tumor", "tumour",
    "neoplas", "oncogen", "malignan", "metasta", "leukem", "leukaem", "lymphoma", "sarcoma",
    "melanoma", "glioma", "drug", "pharma", "therap", "medic", "clinic", "hospital", "patient",
    "patholog", "pathogen", "virulen", "infect", "toxin", "toxic", "poison", "venom", "lethal",
    "antibiotic", "antibacterial", "antiviral", "antifungal", "antimicrob", "vaccin", "allerg",
    "narcotic", "opioid", "opiate", "cocaine", "heroin", "addict", "overdose", "abuse", "surg",
    "wound", "injur", "lesion", "necros", "inflamm", "fever", "parasit", "host", "symbiont",
    "virus", "viral", "prion", "bioweapon", "weapon", "explosive", "sexual", "porn", "death",
    "dead", "kill", "suicid", "apoptotic body", "obsolete", "deprecated", "anthrax", "plague",
    "smallpox", "ebola", "botulin", "ricin", "sarin", "nerve agent", "warfare", "carcass",
    "corpse", "feces", "faeces", "fecal", "faecal", "urine", "vomit", "abort", "fetal", "foetal",
    "fetus", "embryo transfer", "human remains", "dsm", "icd", "anesthe", "anaesthe", "analges",
    "sedat", "psychotrop", "antidepress", "narcos",
]
# Extra words for GO terms: immune and defence terms
# would let a frame read as a pathogen evading or overcoming its host.
PROCESS_BLOCK_RE = re.compile(r"\b(immun|defen[cs]e|antigen|interferon|interleukin|cytokine|evasion|"
                              r"complement activation|inflammasome|resistance|tolerance induction)", re.I)
BLOCK_RE = re.compile(r"\b(" + "|".join(re.escape(w) for w in BLOCKLIST) + r")", re.I)
DRUG_NAMES = set()  # filled by build_chebi: names of molecules with a drug-like role
CHEBI_BY_NAME = {}  # filled by build_chebi, used to give hand-written amino acids their ChEBI ids
CLEAN_RE = re.compile(r"^[A-Za-z0-9 ,'()+\-/.]+$")


def fetch(force=False):
    VENDOR.mkdir(exist_ok=True)
    for key, (url, name) in SOURCES.items():
        dest = VENDOR / name
        if dest.exists() and not force:
            continue
        print(f"downloading {url}", file=sys.stderr)
        last = None
        for attempt in range(8):  # ftp.ebi.ac.uk refuses connections now and then
            try:
                tmp = dest.with_suffix(dest.suffix + ".part")
                with urllib.request.urlopen(url, timeout=120) as r, open(tmp, "wb") as f:
                    shutil.copyfileobj(r, f)
                tmp.rename(dest)
                break
            except OSError as e:
                last = e
                time.sleep(2 + attempt * 3)
        else:
            sys.exit(f"cannot download {url}: {last}")


def obo_terms(path):
    """Stream [Term] stanzas from an OBO file as small dicts."""
    term = None
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.rstrip("\n")
            if line.startswith("["):
                if term is not None:
                    yield term
                term = {"is_a": [], "rel": [], "subset": []} if line == "[Term]" else None
                continue
            if term is None or ": " not in line:
                continue
            k, v = line.split(": ", 1)
            if k == "id":
                term["id"] = v
            elif k == "name":
                term["name"] = v
            elif k == "namespace":
                term["ns"] = v
            elif k == "is_obsolete" and v.startswith("true"):
                term["obsolete"] = True
            elif k == "is_a":
                term["is_a"].append(v.split(" ", 1)[0])
            elif k == "relationship":
                p = v.split(" ")
                if len(p) >= 2:
                    term["rel"].append((p[0], p[1]))
            elif k == "subset":
                term["subset"].append(v)
    if term is not None:
        yield term


def obo_header(path):
    head = {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            if line.startswith("["):
                break
            if ": " in line:
                k, v = line.rstrip("\n").split(": ", 1)
                if k in ("data-version", "date"):
                    head[k] = v
                elif k == "property_value" and "license" in v:
                    head["license"] = v.split(" ")[1]
                elif k == "property_value" and "owl:versionInfo" in v:
                    head["versionInfo"] = v.split('"')[1]
    return head


def ok_label(s, maxlen=60, minlen=3):
    if not (minlen <= len(s) <= maxlen):
        return False
    if not CLEAN_RE.match(s) or "  " in s or s != s.strip():
        return False
    if BLOCK_RE.search(s):
        return False
    if s.count("(") != s.count(")"):
        return False
    return sum(c.isalpha() for c in s) >= 3


def descendants(roots, children):
    out, stack = set(), list(roots)
    while stack:
        x = stack.pop()
        if x in out:
            continue
        out.add(x)
        stack.extend(children.get(x, ()))
    return out


def lower_first(s):
    """'Vomicine' -> 'vomicine', but keep 'ATP', 'DNA ligase', 'Mg2+'."""
    if len(s) > 2 and s[0].isupper() and s[1].islower() and not any(c.isupper() for c in s[1:]):
        return s[0].lower() + s[1:]
    return s


# ---------------------------------------------------------------- sources

DRUG_STEMS = re.compile(r"(mycin|micin|cillin|cycline|floxacin|platin|azepine|conazole)", re.I)


def mentions_drug(label):
    """GO names drugs mostly in 'response to X' terms."""
    if DRUG_STEMS.search(label):
        return True
    m = re.match(r"^(?:cellular )?response to (.+?)(?: stimulus)?$", label.lower())
    return bool(m and m.group(1) in DRUG_NAMES)


def build_go():
    out = {"process": [], "function": [], "component": []}
    ns = {"biological_process": "process", "molecular_function": "function", "cellular_component": "component"}
    for t in obo_terms(VENDOR / "go-basic.obo"):
        if t.get("obsolete") or "name" not in t or not t["id"].startswith("GO:"):
            continue
        kind = ns.get(t.get("ns"))
        name = t["name"]
        if PROCESS_BLOCK_RE.search(name) or mentions_drug(name):
            continue
        if kind and ok_label(name, 56) and name not in ("biological_process", "molecular_function", "cellular_component"):
            out[kind].append([name, t["id"]])
    return out


def build_chebi():
    path = VENDOR / "chebi_lite.obo"
    parents, roles, names, stars = {}, {}, {}, {}
    for t in obo_terms(path):
        if t.get("obsolete") or "name" not in t:
            continue
        i = t["id"]
        parents[i] = t["is_a"]
        roles[i] = [o for r, o in t["rel"] if r in ("RO:0000087", "has_role")]
        names[i] = t["name"]
        stars[i] = "3:STAR" in t["subset"]
    children = defaultdict(list)
    for c, ps in parents.items():
        for p in ps:
            children[p].append(c)
    molecular = descendants(["CHEBI:23367"], children)  # molecular entity
    bad_roles = descendants([
        "CHEBI:23888",  # drug
        "CHEBI:52217",  # pharmaceutical
        "CHEBI:52210",  # pharmacological role
        "CHEBI:27026",  # toxin
        "CHEBI:64909",  # poison
        "CHEBI:50903",  # carcinogenic agent
        "CHEBI:50904",  # allergen
        "CHEBI:33281",  # antimicrobial agent
        "CHEBI:33232",  # application (pesticides, agrochemicals, dyes, ...)
    ], children)
    charge = re.compile(r"\(\d*[+-]\)|\d[+-]$|[+-]$|ium\b|ide\(")
    # Roles named like pharmacology are bad too, wherever they sit in the tree.
    strict_roles = set(bad_roles)
    metabolite_roles = descendants(["CHEBI:25212"], children)  # metabolite
    role_word = re.compile(r"(inhibitor|agonist|antagonist|drug|blocker|psychotrop|an(a)?esthetic|"
                           r"analgesic|sedative|stimulant|depressant|neurotoxin|carcinogen|mutagen|teratogen|"
                           r"insecticide|pesticide|herbicide|fungicide|acaricide|nematicide|rodenticide)", re.I)
    role_ids = {r for rs in roles.values() for r in rs}
    bad_roles |= {r for r in role_ids if role_word.search(names.get(r, ""))}
    # Names of drugs that are not also natural metabolites, to keep them out
    # of GO labels such as 'response to quetiapine'.
    for i, rs in roles.items():
        if (any(r in strict_roles for r in rs) and not any(r in metabolite_roles for r in rs)
                and len(names[i]) >= 5):
            DRUG_NAMES.add(names[i].lower())
    out = []
    for i in molecular:
        name = names[i]
        if not stars[i] or any(r in bad_roles for r in roles[i]):
            continue
        if not ok_label(name, 28, 3) or charge.search(name):
            continue
        if sum(c.isdigit() for c in name) > 3 or name.count(",") > 1 or "/" in name or "." in name:
            continue
        if re.search(r"(toxin|mycin|micin|cillin|cycline|floxacin|fipronil|nicotin|mesylate|hydrochloride|"
                     r"hydrobromide|besylate|tosylate|metabolite)", name, re.I):
            continue
        if re.search(r"\b(group|residue|moiety|derivative|radical|anion|cation|zwitterion|ion|conjugate|polymer|entity)s?\b", name, re.I):
            continue
        out.append([lower_first(name), i])
    for i, name in names.items():
        CHEBI_BY_NAME.setdefault(name.lower(), i)
    return {"molecule": out}


def build_pfam():
    out, duf = [], []
    with gzip.open(VENDOR / "Pfam-A.clans.tsv.gz", "rt", encoding="utf-8") as f:
        for line in f:
            p = line.rstrip("\n").split("\t")
            if len(p) < 5:
                continue
            acc, _clan, _clan_name, short, desc = p[:5]
            if not re.match(r"^[A-Za-z0-9][A-Za-z0-9_\-]{1,18}$", short):
                continue
            if BLOCK_RE.search(short) or BLOCK_RE.search(desc):
                continue
            if not CLEAN_RE.match(desc) or len(desc) > 80:
                desc = short
            (duf if re.match(r"^DUF\d+$", short) else out).append([short, acc, desc])
    return {"family": out, "duf": duf}


DEMONYM = re.compile(r"^([A-Z][a-z]+(an|ian|ese|ish)|Atlantic|Pacific|Arctic|Antarctic|Baltic|Adriatic|Arabic|"
                     r"Celtic|Nordic|Germanic|Icelandic|Hispanic|Thai|Iraqi|Kuwaiti|Pakistani|Bangladeshi|Nepali|"
                     r"Somali|Israeli|Saudi|Yemeni|Omani|Qatari|Bengali|Hindi|Swahili|Zulu|Masai|Maasai|Inuit|Sami)$")
NOT_DEMONYM = {"Pelican", "Toucan", "Organic", "Common", "Golden", "Woman", "Swan", "Puffin",
               "Bluefin", "Garden", "Mountain", "Ocean", "Lichen", "Raccoon", "Urchin", "Wren"}


class ProperSet(set):
    lowered = set()
    epithets = set()

    def is_proper(self, w, head):
        if w.endswith("'s") or w.endswith("s'") or w.endswith("'"):
            return True                       # Cook's petrel
        if any(ch.isupper() for ch in w[1:]) or any(ch.isdigit() for ch in w):
            return True                       # McCown's, odd tokens
        low = head.lower()
        if DEMONYM.match(head) and head not in NOT_DEMONYM and low not in self.lowered:
            return True                       # Japanese, Mexican
        if low + "ensis" in self.epithets or low[:-1] + "ensis" in self.epithets or low + "iensis" in self.epithets:
            return True                       # Oregon (oregonensis), California (californiensis)
        return w in self                      # capitalized in the middle of other names


def common_name(c, proper):
    """UniProt capitalizes every common name. Lower-case the first word unless
    there is evidence that it is a proper name."""
    c = c.strip()
    words = c.split(" ")
    w = words[0]
    head = w.split("-")[0]
    if proper.is_proper(w, head):
        return c
    words[0] = w[0].lower() + w[1:]
    return " ".join(words)


def definition_words():
    """Lower-case English words used in the definitions of GO, CL, Uberon and ENVO."""
    words = set()
    word = re.compile(r"\b[a-z][a-z']+\b")
    for fname in ("go-basic.obo", "cl-basic.obo", "uberon-basic.obo", "envo.obo"):
        with open(VENDOR / fname, encoding="utf-8") as f:
            for line in f:
                if line.startswith("def: "):
                    words.update(word.findall(line.split('"')[1] if '"' in line else line))
    return words


def build_uniprot(vocab):
    path = VENDOR / "speclist.txt"
    entry_re = re.compile(r"^([A-Z0-9]{1,5})\s+([ABEVO])\s+(\d+): N=(.*)$")
    entries, cur = [], None
    with open(path, encoding="utf-8") as f:
        started = False
        for line in f:
            line = line.rstrip("\n")
            if line.startswith("_____"):
                started = True
                continue
            if not started:
                continue
            m = entry_re.match(line)
            if m:
                cur = {"kingdom": m.group(2), "taxid": m.group(3), "N": m.group(4).strip()}
                entries.append(cur)
            elif cur and line.strip().startswith("C="):
                cur["C"] = line.strip()[2:].strip()
            elif line.startswith("-----") or line.startswith("====="):
                cur = None
    # A first word stays capitalised unless the corpus shows it as an ordinary
    # word: lower-case in the middle of some name more often than capitalised.
    upper, lower = defaultdict(int), defaultdict(int)
    for e in entries:
        for w in e.get("C", "").split(" ")[1:]:
            if w[:1].isupper():
                upper[w] += 1
            elif w[:1].islower():
                lower[w] += 1
    proper = ProperSet(w for w in upper if upper[w] > lower.get(w[0].lower() + w[1:], 0))
    proper.lowered = set(lower) | vocab
    proper.epithets = {e["N"].split(" ")[1] for e in entries if len(e["N"].split(" ")) > 1}
    binomial = re.compile(r"^([A-Z][a-z]+) ([a-z][a-z\-]+)$")
    kinds = {"B": "microbe", "A": "microbe", "E": "eukaryote"}
    out = {"microbe": [], "eukaryote": [], "creature": []}
    seen_sci, seen_common = set(), set()
    for e in entries:
        kind = kinds.get(e["kingdom"])
        if not kind:
            continue  # viruses and other entries are left out
        sci = re.sub(r"\s*\(.*$", "", e["N"]).strip()
        m = binomial.match(sci)
        if not m or m.group(2) in ("sp", "spp", "cf", "aff", "bacterium", "archaeon"):
            continue
        if BLOCK_RE.search(sci):
            continue
        if sci not in seen_sci:
            seen_sci.add(sci)
            out[kind].append([sci, "NCBITaxon:" + e["taxid"]])
        c = e.get("C")
        if kind == "eukaryote" and c and c != sci and ok_label(c, 36, 3) and "(" not in c and "," not in c:
            if any(ch.isdigit() for ch in c) or c.isupper() or "/" in c or "." in c:
                continue
            if c.split(" ")[0] == m.group(1):  # 'Arabidopsis thaliana'-like repeats
                continue
            cn = common_name(c, proper)
            key = cn.lower()
            if key not in seen_common:
                seen_common.add(key)
                out["creature"].append([cn, "NCBITaxon:" + e["taxid"], sci])
    return out


def build_simple_obo(fname, prefix, kind, maxlen, transform=None, roots=None, extra_ok=None, exclude=None):
    terms, children = [], defaultdict(list)
    for t in obo_terms(VENDOR / fname):
        if t.get("obsolete") or "name" not in t:
            continue
        for p in t["is_a"]:
            children[p].append(t["id"])
        if t["id"].startswith(prefix + ":"):
            terms.append(t)
    keep = descendants(roots, children) if roots else None
    if exclude:
        keep -= descendants(exclude, children)
    out, seen = [], set()
    for t in terms:
        if keep is not None and t["id"] not in keep:
            continue
        name = transform(t["name"]) if transform else t["name"]
        if not ok_label(name, maxlen) or (extra_ok and not extra_ok(name)):
            continue
        if name.lower() in seen:
            continue
        seen.add(name.lower())
        out.append([name, t["id"]])
    return {kind: out}


def plain_celltype(s):
    # drop transcriptomic cluster names such as 'LSX Prdm12 Slit2 Gaba striatum neuron (Mmus)'
    if "(" in s or "," in s:
        return False
    odd = [w for w in s.split(" ") if any(c.isdigit() for c in w) or sum(c.isupper() for c in w) > 1]
    return len(odd) <= 1 and sum(c.isdigit() for c in s) <= 2


def plain_feature(s):
    # SO names use underscores for hyphens and slashes too: 'H_ACA_box' -> 'H ACA box' is unreadable
    if re.fullmatch(r"[A-Z0-9]{1,4}", s):  # bare acronyms such as 'UST', 'PCB'
        return False
    return not re.search(r"\b[A-Z0-9]{1,3} [A-Z0-9]{1,3}\b", s)


def few_digits(s):
    return sum(c.isdigit() for c in s) <= 2


# ---------------------------------------------------------------- hand-written lists

def hand_lists():
    bases = "TCAG"
    codons = [a + b + c for a in bases for b in bases for c in bases]
    amino = [
        "alanine", "arginine", "asparagine",
        "aspartate", "cysteine", "glutamate",
        "glutamine", "glycine", "histidine",
        "isoleucine", "leucine", "lysine",
        "methionine", "phenylalanine", "proline",
        "serine", "threonine", "tryptophan",
        "tyrosine", "valine", "selenocysteine",
        "pyrrolysine", "ornithine", "citrulline",
        "norleucine", "norvaline", "homoserine",
        "homocysteine", "beta-alanine", "hydroxyproline",
        "hydroxylysine", "sarcosine", "taurine",
        "lanthionine", "2-aminoisobutyrate", "isovaline",
        "allo-isoleucine", "canavanine", "mimosine",
        "djenkolate", "azetidine-2-carboxylate", "theanine",
        "statine", "kynurenine", "diaminopimelate",
        "2-aminoadipate", "phosphoserine", "methylhistidine",
    ]
    techniques = [
        "long-read sequencing", "single-cell RNA sequencing", "ribosome profiling", "cryo-electron tomography",
        "cryo-electron microscopy", "X-ray crystallography", "nuclear magnetic resonance", "mass spectrometry",
        "proximity labelling", "CRISPR interference screens", "transposon sequencing", "metagenomic assembly",
        "comparative genomics", "phylogenetic reconciliation", "ancestral sequence reconstruction",
        "deep mutational scanning", "nanopore direct RNA sequencing", "Hi-C contact mapping",
        "ATAC sequencing", "chromatin immunoprecipitation", "in situ hybridization", "expansion microscopy",
        "super-resolution microscopy", "live-cell imaging", "optical tweezers", "atomic force microscopy",
        "isothermal titration calorimetry", "hydrogen-deuterium exchange", "crosslinking mass spectrometry",
        "metabolic labelling", "stable isotope probing", "Ribo-seq", "PAR-CLIP", "CLIP sequencing",
        "Nanostring profiling", "spatial transcriptomics", "lineage tracing", "time-lapse microscopy",
        "electron cryo-microscopy of frozen sections", "protein structure prediction", "coevolution analysis",
        "codon usage analysis", "tRNA sequencing", "mass photometry", "native mass spectrometry",
        "single-molecule FRET", "patch clamp recording", "microfluidic culture", "in vitro reconstitution",
        "cell-free translation", "phage display", "yeast two-hybrid screens", "genome-wide association",
        "population genomics", "ancient DNA sequencing", "environmental DNA surveys", "flow cytometry",
        "light-sheet microscopy", "correlative light and electron microscopy", "tomographic reconstruction",
        "evolutionary rate analysis", "synteny analysis", "horizontal transfer detection",
        "codon reassignment assays", "reporter gene assays", "knock-in tagging", "auxin-inducible degradation",
        "pulse-chase labelling", "polysome profiling", "small RNA sequencing", "bisulfite sequencing",
        "nucleotide-resolution footprinting", "DMS probing", "SHAPE probing", "base editing screens",
    ]
    hedges = [
        "may", "might", "could", "may occasionally", "may sometimes", "may, under some conditions,",
        "may in principle", "could plausibly", "may well", "may still",
        "may perhaps", "might occasionally", "could conceivably", "may at times",
        "may, in some populations,", "may already", "might well", "may, at least in culture,",
        "may, against expectation,", "may, rarely,",
    ]
    substitutions = [f"{a}-to-{b}" for a in "ACGT" for b in "ACGT" if a != b] + ["A-to-I", "C-to-U", "U-to-C"]
    return {
        "codon": [[c, "codon:" + c] for c in codons],
        "aminoacid": [[n, CHEBI_BY_NAME.get(n) or CHEBI_BY_NAME.get("l-" + n) or "hand:aminoacid:" + n] for n in amino],
        "technique": [[t, "hand:technique:%02d" % k] for k, t in enumerate(techniques)],
        "hedge": [[h, "hand:hedge:%02d" % k] for k, h in enumerate(hedges)],
        "substitution": [[x, "hand:substitution:" + x] for x in substitutions],
    }


# ---------------------------------------------------------------- output

def shuffle_key(edition, kind, ident):
    return hashlib.sha256(f"simplicius:{edition}:{kind}:{ident}".encode()).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--edition", default="ed1")
    ap.add_argument("--fetch", action="store_true", help="download the sources again")
    ap.add_argument("--dry-run", action="store_true", help="print counts and samples, write nothing")
    args = ap.parse_args()

    outdir = ROOT / "lexicon" / args.edition
    if (outdir / "FROZEN").exists() and not args.dry_run:
        sys.exit(f"{outdir} is frozen: build a new edition instead")

    fetch(force=args.fetch)

    types = {}
    types.update(build_chebi())   # first: it fills DRUG_NAMES
    types.update(build_go())
    types.update(build_pfam())
    types.update(build_simple_obo("cl-basic.obo", "CL", "celltype", 48, extra_ok=plain_celltype))
    types.update(build_simple_obo("uberon-basic.obo", "UBERON", "anatomy", 40, extra_ok=few_digits))
    types.update(build_simple_obo("so.obo", "SO", "feature", 40, transform=lambda s: s.replace("_", " "),
                                  roots=["SO:0000110"], exclude=[
                                      "SO:0001059",  # sequence_alteration
                                      "SO:0000240",  # chromosome_variation
                                      "SO:0001410",  # experimental_feature
                                      "SO:0001060",  # sequence_variant
                                      "SO:0001507",  # variant_collection
                                      "SO:0000250",  # modified_RNA_base_feature
                                      "SO:0001237",  # amino_acid
                                  ], extra_ok=plain_feature))  # sequence_feature: no attributes or variants
    types.update(build_simple_obo(
        "envo.obo", "ENVO", "habitat", 40,
        roots=["ENVO:00000428", "ENVO:00010483", "ENVO:01000813", "ENVO:01000254"],
        extra_ok=few_digits))
    vocab = {w for k in ("process", "component", "anatomy", "habitat", "celltype")
             for row in types[k] for w in re.split(r"[ \-]", row[0]) if w[:1].islower()}
    vocab |= definition_words()
    types.update(build_uniprot(vocab))
    types.update(hand_lists())

    origin = {
        "process": "go", "function": "go", "component": "go", "molecule": "chebi", "family": "pfam", "duf": "pfam",
        "microbe": "uniprot", "eukaryote": "uniprot", "creature": "uniprot",
        "celltype": "cl", "anatomy": "uberon", "feature": "so", "habitat": "envo",
        "codon": "hand", "aminoacid": "hand", "technique": "hand", "hedge": "hand", "substitution": "hand",
    }

    for kind in types:
        # de-duplicate on label, then shuffle with a fixed hash key
        seen, uniq = set(), []
        for row in types[kind]:
            if row[0] not in seen:
                seen.add(row[0])
                uniq.append(row)
        uniq.sort(key=lambda r: shuffle_key(args.edition, kind, r[1]))
        types[kind] = uniq

    total = sum(len(v) for v in types.values())
    for kind, rows in types.items():
        print(f"{kind:10s} {len(rows):7d}  e.g. " + " | ".join(r[0] for r in rows[:4]))
    print(f"{'total':10s} {total:7d}")
    if args.dry_run:
        return

    sources = source_info()
    if outdir.exists():
        shutil.rmtree(outdir)
    outdir.mkdir(parents=True)
    manifest = {"edition": args.edition, "blockSize": BLOCK, "total": total, "types": {}, "sources": sources}
    for kind, rows in types.items():
        d = outdir / kind
        d.mkdir()
        nblocks = (len(rows) + BLOCK - 1) // BLOCK
        for b in range(nblocks):
            with open(d / f"{b}.json", "w", encoding="utf-8") as f:
                json.dump(rows[b * BLOCK:(b + 1) * BLOCK], f, ensure_ascii=False, separators=(",", ":"))
                f.write("\n")
        manifest["types"][kind] = {"count": len(rows), "blocks": nblocks, "source": origin[kind]}
    with open(outdir / "manifest.json", "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"wrote {outdir.relative_to(ROOT)}")


def source_info():
    info = {}
    for key, fname in (("go", "go-basic.obo"), ("chebi", "chebi_lite.obo"), ("cl", "cl-basic.obo"),
                       ("uberon", "uberon-basic.obo"), ("so", "so.obo"), ("envo", "envo.obo")):
        h = obo_header(VENDOR / fname)
        info[key] = {"url": SOURCES[key][0], "version": h.get("data-version", h.get("versionInfo", "")),
                     "license": h.get("license", "")}
    notes = (VENDOR / "Pfam-relnotes.txt").read_text(encoding="utf-8", errors="replace")
    m = re.search(r"RELEASE\s+([\d.]+)", notes)
    info["pfam"] = {"url": SOURCES["pfam"][0], "version": "Pfam " + (m.group(1) if m else "?"),
                    "license": "https://creativecommons.org/publicdomain/zero/1.0/" if "CC0" in notes else ""}
    spec = (VENDOR / "speclist.txt").read_text(encoding="utf-8", errors="replace")
    m = re.search(r"Release:\s+(\S+) of (\S+)", spec)
    info["uniprot"] = {"url": SOURCES["uniprot"][0],
                       "version": f"UniProtKB {m.group(1)} ({m.group(2)})" if m else "",
                       "license": "https://creativecommons.org/licenses/by/4.0/" if "CC BY 4.0" in spec else ""}
    # so.obo declares no licence in its header; the Sequence Ontology repository
    # (LICENSE file) and the OBO Foundry registry give CC BY 4.0.
    if not info["so"]["license"]:
        info["so"]["license"] = "https://creativecommons.org/licenses/by/4.0/"
        info["so"]["licenseNote"] = "from the SO-Ontologies repository LICENSE, not the file header"
    info["hand"] = {"url": "", "version": "ed1", "license": "written for this project"}
    return info


if __name__ == "__main__":
    main()
