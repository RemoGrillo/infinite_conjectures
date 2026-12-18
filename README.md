# Infinite Conjectures

An open catalog of every candidate discovery in biology that a grammar can state.

Infinite Conjectures is a parody of, and a homage to, [Claude Conjectures](https://conjectures.claude.com). Its conjectures are produced by **Simplicius**, which is not a model: it is a combinatorial generator in the tradition of Borges's Library of Babel and Queneau's *Cent mille milliards de poèmes*. Sentence frames with interchangeable parts are filled from a large controlled vocabulary of biology, by brute force, on demand, in the visitor's browser.

None of the conjectures is supported by evidence. Sooner or later one of them will be true.

**Status:** in development. The specification is in [`docs/BRIEF.md`](docs/BRIEF.md).

## Running it

The site is static: HTML, CSS and native ES modules, with no build step and no dependencies.

```sh
node tools/serve.mjs 8080      # local server with single-page fallback
node tools/check.mjs           # automatic checks; prints the size of the library
node tools/check.mjs --sample 200   # also prints 200 random titles to read
```

The lexicon in `lexicon/ed1/` is committed. To rebuild it from the sources (downloaded into `vendor/`, which git ignores):

```sh
python3 tools/build_lexicon.py --dry-run   # counts and samples only
python3 tools/build_lexicon.py             # writes lexicon/ed1 (refused once the edition is frozen)
```

`deploy/nginx.conf.example` is an example virtual host and `deploy/publish.sh <webroot>` copies the public files after running the checks. Sources and licences of the lexicon and the fonts are listed in [`NOTICE`](NOTICE).

Not affiliated with or endorsed by Anthropic.
