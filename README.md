# Representation Theory Folios

A catalogue of conjectures and research problems in representation theory, maintained by OmniCAS.
Every entry states the conjecture exactly, cites its source, and records four things separately:
the mathematical result, the literature and its review status, Lean coverage, and computational
evidence. A Lean certificate is reported for the statements it certifies, and for nothing more.

The catalogue includes code-backed OmniCAS research folios as well as literature-only questions.
The original project folios are:

| Folio | Entry | Route |
| --- | --- | --- |
| I | Lusztig’s sharp bound for Hecke algebras | `/conjectures/lusztig-sharp-bound/` |
| II | Odd singular vectors of Verma modules (LLW Conjecture 8) | `/conjectures/odd-singular-vectors/` |

The site is English by default; every page has a Chinese counterpart under `/zh/`.
Entries may also describe literature-only open problems. Such an entry cites the original
paper or book, its exact problem number and version, and the date its research status was
checked; it does not need a project repository or a source commit.

## Requirements

Node.js 20 or newer. There are no npm dependencies.

## Commands

```bash
npm run build     # writes the static site to dist/
npm run dev       # builds, serves http://127.0.0.1:10371/ and rebuilds on changes
npm run preview   # builds and serves without watching
npm run check     # builds, then validates content, links, pages and source hygiene
```

`PORT=<n>` and `HOST=0.0.0.0` change where the preview listens. If port 10371 is taken the server
says so and exits; pick another port with `PORT`.

`dist/` is plain static files. All internal links are relative, so the site works at a domain root
or under a sub-path. Each route is a directory with an `index.html`.

## Routes

| English | Chinese | Page |
| --- | --- | --- |
| `/` | `/zh/` | Home: open conjectures, research questions, research folios, the four status dimensions |
| `/conjectures/` | `/zh/conjectures/` | Catalogue with search and filters (`?q=&kind=&topic=&research=&formalization=`) |
| `/conjectures/<id>/` | `/zh/conjectures/<id>/` | Entry: statement, background, results, scope, sources and repository or literature provenance |
| `/resources/` | `/zh/resources/` | Research channels, source-reading route and follow-up examples |
| `/projects/` | `/zh/projects/` | Independent project websites and direct repository links |
| `/methods/` | `/zh/methods/` | How status is recorded, vocabulary, what a certificate covers |
| `/contribute/` | `/zh/contribute/` | How to add or update an entry |

## Layout

```text
content/
  entries/*.json            one file per entry (the file name is the id and the URL slug)
  schema/entry.schema.json  JSON Schema for entries; the build validates against it
  templates/entry.template.json
  taxonomy.json             topics and status vocabularies, with en/zh labels
  channels.json             selected bilingual source channels, with inspection date and limitations
  projects.json             verified independent repositories and English-root project websites
  i18n/en.json, zh.json     interface text and the prose of the methods and contribute pages
assets/                     styles.css, app.js (search and filters), brand/omni-cas-mark.svg
scripts/
  build.mjs                 static site generator
  dev.mjs                   preview server
  check.mjs                 content, link, page and hygiene checks
  lib/                      content loading, validation, math notation, figures
docs/content-guide.md       how to write and update entries
.openai/hosting.json        historical Sites identity (production is on Recall)
```

## Adding a conjecture

1. Copy `content/templates/entry.template.json` to `content/entries/<id>.json`.
2. Fill in both languages. Mathematics is written in a small notation (`$…$` inline, `$$…$$`
   displayed) that the build turns into MathML; see `docs/content-guide.md`.
3. Check the research status against the original literature. For a literature-only problem,
   omit `repository` and record `provenance.date` plus `provenance.literature` with `source`
   (an id in `sources`), `locator`, `version` and `statusCheckedAt`. Replace the template's
   reserved example URL with a checked original-source link.
   For a code project, give the real `repository`, checked `provenance.commit` and nonempty
   `provenance.files` instead; literature records may also be supplied.
4. Run `npm run check`.

The full guide, including the editorial rules, is in [`docs/content-guide.md`](docs/content-guide.md).

## Source repositories of the entries

The project directory links the separate repositories and websites for the catalogue, Lusztig's a-function, odd singular vectors and the related Riemann project. The catalogue, Lusztig and odd-singular-vector source repositories are public; the Riemann audit repository currently requires access. Each project displays its checked visibility. The public websites open at their English roots, with Chinese available through the language switch.

## Continuing exploration

The public reading map at `/resources/` is selected from the reusable editorial register
`research/channels.json`. Historical problem lists are discovery leads; only exact statements
with a fresh follow-up check become catalogue entries. `research/decision-index.json` and all
`research/intake/` records prevent reintroducing resolved or uncertain targets. These research
files are not copied into `dist/`. The owner-selected domain is `math-research.lookeng.cn`;
preserve it during source updates.

Production hosting uses Recall and the existing local service-entry mechanism; see [deployment](docs/deployment.md). Do not add per-service DNS or publish new production versions through Sites.
