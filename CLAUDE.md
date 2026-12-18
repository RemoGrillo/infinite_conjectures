# Infinite Conjectures — working rules

Read `docs/BRIEF.md` first. It is the specification.

## Rules

- **Commits:** plain messages. No AI attribution lines of any kind (no `Co-Authored-By`, no "Generated with"), in commits or pull requests.
- **Language:** English for all site copy, code comments and documentation.
- **Nothing from the original site enters this repository:** no fonts, images, stylesheets, scripts, logo or text from conjectures.claude.com. Recreate the look with open fonts and generated graphics.
- **Raw ontology dumps stay out of git.** They live in `vendor/`, which is ignored. Commit only the built lexicon.
- **Edition 1 is frozen once deployed:** `lexicon/ed1/`, the frame list and the permutation constants. A change to any of them is a new edition, and old addresses must keep resolving.
- **No medical content:** no disease or drug vocabularies, no therapeutic frames, no frames about making a pathogen more dangerous.
- **Apocrypha must be unmistakable:** invented journals and authors only, and identifiers that do not imitate DOIs or real accession numbers.
- **This repository is public.** Keep server details (hosts, paths, keys, logins) out of it.
- Once `tools/check.mjs` exists, run `node tools/check.mjs` before every commit and do not commit while it fails.
