# Content guide

This guide explains how entries are written and kept up to date. The site is generated from the
files under `content/`; nothing in the interface needs to change to add an entry.

## Editorial rules

- Add a conjecture only after its statement and status have been checked against a source.
  The catalogue is not filled with well-known open problems for the sake of size.
- Keep the four dimensions apart:
  - **research**: is the statement on the entry proved, partially proved, open or disproved?
  - **review**: where the arguments appear and whether they are refereed;
  - **formalization**: which statements are checked in Lean, and certified by comparator;
  - **computation**: computational evidence, and for which cases it is the only evidence.
- A certificate covers the listed Lean statements only. Never write that a conjecture is solved
  because part of it is certified, and never present a special case as the general statement.
- Counts (comparator configurations, certified targets, register items) describe the coverage of a
  project. Label them that way; they are not counts of conjectures.
- Credit precisely. A formalization of someone else’s proof is a formalization. Do not claim
  priority; say when a literature search was not exhaustive.
- Use a link only for a URL that has been checked. Otherwise give the identifier as text in
  `identifier`. Do not invent deployment URLs; if a repository is private, say so.
- Paper titles stay in their original language in both versions of the site.

## Files

| File | Purpose |
| --- | --- |
| `content/entries/<id>.json` | One entry. `id` must equal the file name; it is the URL slug. |
| `content/schema/entry.schema.json` | The schema. Field descriptions are in it. |
| `content/templates/entry.template.json` | A starting point; it is validated too, so it stays current. |
| `content/taxonomy.json` | Topics and the vocabularies for research, formalization, computation and review. |
| `content/i18n/{en,zh}.json` | Interface text. Both files must have the same keys. |

## Fields

| Field | Content |
| --- | --- |
| `id`, `updatedAt`, `order` | Slug, date of the last check against sources, sort key. |
| `folio.numeral`, `folio.featured` | Roman numeral shown on the entry; featured entries appear on the home page. |
| `title`, `summary`, `origin` | Localized strings. `origin` names the paper and the conjecture number. |
| `topics` | Keys of `taxonomy.topics`. Add a topic there first. |
| `status.research`, `status.formalization`, `status.computation` | Keys of the taxonomy vocabularies; these drive the catalogue filters. |
| `status.notes.{research,review,formalization,computation}` | One or two sentences each, specific to the entry. |
| `statement.label`, `.intro`, `.display`, `.after` | The statement as in the source: text, then the displayed formula, then remarks. |
| `background` | Paragraphs, the same number in both languages. |
| `results[]` | `kind` (mathematics, review, formalization, computation), `title`, `body`, `sources` (ids). |
| `coverage.covered`, `coverage.notCovered` | Exact scope; the same number of items in both languages. |
| `metrics.items[]`, `metrics.note` | Integer figures with labels, and a note saying what they count. |
| `attribution` | Who proved what. |
| `sources[]` | `id`, `authors`, `title`, `year`, optional `venue`, `review` (taxonomy key), `role`, `links` or `identifier`. |
| `repository` | Project repository: `name`, `url`, `visibility`, `note`. |
| `provenance` | `commit`, `date` and `files` of the project repository the entry was checked against. |
| `figure` | `motif` (a figure drawn in `scripts/lib/figures.mjs`) and a caption that says it is not evidence. |

## Writing mathematics

Rich strings may contain the tags `em`, `strong`, `a`, `code`, `br`, `sub`, `sup`, and formulas.
Formulas are compiled to MathML at build time; no script or font is loaded from the network.

| Write | Meaning |
| --- | --- |
| `$ … $` | inline formula |
| `$$ … $$` | displayed formula (use in `statement.display`) |
| `x_i`, `f_{x,y,z}` | subscript (one character, or a `{group}`) |
| `v^{−1}` | superscript |
| `\text{ finite}` | upright text inside a formula |
| `\tilde A_2` | accent on the next atom (`\tilde`, `\bar`, `\hat`) |
| `\,`, `\;` | thin / medium space, e.g. `dim \, Hom` |
| `\{`, `\}` | literal braces |

A run of two or more ASCII letters is set upright (`deg`, `max`, `Hom`, `gl`, `osp`); single
letters and other letters (`λ`, `β`, `ℂ`, `𝔤`) are italic identifiers. Separate a product of
letters with a space (`x y`), or it is read as one word. Use Unicode for symbols: `≤ ⊆ ∈ ≅ − ±`.

## Updating a status

1. Read the project’s current status files (for the existing entries, `lean/STATUS.md`, the paper
   README and the project’s own overview pages) at a specific commit.
2. Change the status keys and notes, the coverage lists, results and figures as needed.
3. Set `updatedAt` to today and `provenance` to the commit and files you read.
4. Run `npm run check` and open a pull request that names the commit.

## Adding a topic or a status value

Add it to `content/taxonomy.json` with English and Chinese labels (and, for research and
formalization values, a definition; the methods page lists them). The catalogue filters only offer
values that at least one entry uses.

## Adding a figure

Figures are SVG drawn by functions in `scripts/lib/figures.mjs`, styled by the `.fig-*` classes in
`assets/styles.css`. Add a function, export it in `figures`, add its name to the `figure.motif` enum
in the schema, and write a caption that says what is drawn and that it is an illustration.

## Checks

`npm run check` builds the site and then verifies:

- every entry and the template against the schema, taxonomy keys, source references, the allowed
  HTML in rich strings, and that every formula compiles;
- that the English and Chinese interface files have the same keys;
- every internal link and `#fragment` in `dist/`, and that every page has a counterpart in the
  other language, a `lang`, a title, a skip link and one `h1`;
- that external links are `https` and come from the content;
- that no repository file contains a local path, an e-mail address or a token-like string.
