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
| `content/projects.json` | Independent project repositories, checked visibility, optional English Lookeng website and optional research-paper PDFs. |
| `content/channels.json` | Curated discovery and follow-up channels. `updatedAt` dates the reading-map edit; optional per-item `inspection` records a separate source-check date and localized scope. |
| `content/relations.json` | Scoped, source-linked mathematical connections between catalogue records; validated against `content/schema/relations.schema.json`. |
| `content/research-taste.json` | Selection framework and task-specific references. Its `checkedAt` dates the framework review; optional `sources[].inspection` records a separate `checkedAt`, `version`, exact HTTPS `url` and localized `locator`. Omit an unrecorded snapshot; never borrow the framework date for it. |

The progress table includes every admitted entry. It shows recorded known cases when
available, with the assessment expandable; remaining scope and the actual
per-entry check date are retained. Keep `statusCheck.knownCases` precise about special cases,
unreviewed claims and provenance so the table can support quick comparison without changing scope.

Project documents use `documents: [{title: {en, zh}, url, format: "pdf"}]`. Use an inspected HTTPS
PDF location or a public repository's PDF viewer URL, preserve the manuscript's draft/review label,
and do not invent a deployment path. Documents appear with the registered project, its matching
folio and the research library. Repository visibility is metadata checked from the actual repository;
it is not permission to change that repository's visibility.

## Fields

| Field | Content |
| --- | --- |
| `id`, `updatedAt`, `order` | Slug, date of the latest edit to the entry (not a catalogue-wide check), sort key. |
| `kind` | `conjecture`, `research-question` (a question posed by the source; counted apart) or `project` (an OmniCAS folio with a real repository). The validator requires `project` exactly when `repository` is present. |
| `folio.numeral`, `folio.featured` | Roman numeral shown on the entry; featured entries appear on the home page. |
| `title`, `summary`, `origin` | Localized strings. `origin` names the paper and the conjecture number. |
| `history` | Required origin evidence: `precision` (`year`, `circa`, `range`, `unknown`), `event` (`proposed`, `documented`, `current-formulation`, `unknown`), optional `year`/`endYear`, localized `summary`, independent `checkedAt`, and `evidence[]` with a linked `source` id and localized `locator`. `documented` means recorded by that year, not a verified first proposal. Unknown dates have no numeric year. |
| `significance` | Required localized `summary`, independent `checkedAt`, and `evidence[]` with `kind` (`consequence`, `connection`, `programme`, `obstruction`, `application`), `assessment` (`source-backed`, `editorial-inference`), localized `claim` and source ids. Explain a mathematical reason; do not invent an objective importance score or citation count. |
| `topics` | Keys of `taxonomy.topics`. Add a topic there first. |
| `status.research`, `status.formalization`, `status.computation` | Keys of the taxonomy vocabularies; these drive the catalogue filters. |
| `status.notes.{research,review,formalization,computation}` | One or two sentences each, specific to the entry. |
| `statement.label`, `.intro`, `.display`, `.after` | The statement as in the source: text, then the displayed formula, then remarks. |
| `background` | Paragraphs, the same number in both languages. |
| `results[]` | `kind` (mathematics, review, formalization, computation), `title`, `body`, `sources` (ids). |
| `coverage.covered`, `coverage.notCovered` | Exact scope; the same number of items in both languages. |
| `metrics.items[]`, `metrics.note` | Integer figures with labels, and a note saying what they count. |
| `attribution` | Who proved what. |
| `sources[]` | `id`, `authors`, `title`, optional `year` and `venue`, `review` (taxonomy key), `role`, `links` or `identifier`. Omit `year` when the source gives none; it renders as “undated” / “未注明年份”. Never substitute an access or status-check year. |
| `repository` | Optional project repository: `name`, `url`, `visibility`, `note`. Omit for a literature-only problem; do not use a fabricated repository or `null`. |
| `provenance.date` | Date the recorded sources were inspected. |
| `provenance.commit`, `.files` | Required with `repository`: a real source SHA or unambiguous abbreviation, plus a nonempty list of checked repository paths. Omit both when there is no repository. |
| `provenance.literature[]` | Required without `repository`, optional with one: `source` (id in `sources`), `locator` (exact problem/section/page), `version` (inspected edition or arXiv version), `statusCheckedAt` (date the research status was checked). The cited original literature must have a checked HTTPS link. |
| `statusCheck` | Required unless `kind` is `project`. `checkedAt` (equals the latest `provenance.literature[].statusCheckedAt`), `basis` (the newest sources the status rests on), `scope` (what was searched and its limits), `ai` (AI-related claims searched for and what was found), `knownCases` (same count in both languages), `sources` (ids). Shown on the entry page as “Latest status check”. |
| `figure` | `motif` (a figure drawn in `scripts/lib/figures.mjs`) and a caption that says it is not evidence. |

### Literature-only problems

The homepage cards and progress-table entry column show historical date qualifiers and
the significance summary. Details retain source locators and distinguish attributed
proposal, verified historical record and current formulation. A source's publication
year remains separate: inspect the relevant version before dating its conjecture.
Updating historical or significance evidence changes `updatedAt`, but does not by
itself refresh `statusCheck.checkedAt` or the mathematical provenance check date.

`content/research-taste.json` supplies the bilingual `/selection/` methods page and is
validated against its own schema. Keep its published evaluation attempts, actual
labels and limitations distinct. See [research-taste.md](research-taste.md) for the
selection and calibration protocol.

### Documented connections

Connections are entered once in `content/relations.json` and shown at both endpoints.
Each has a stable `id`, `from`/`to` entry ids, a mathematical `kind`, explicit
`direction`, localized `claim` and `scope`, and nonempty `evidence`. Each evidence
record names an endpoint `entry`, one of that entry's linked `source` ids and a
localized locator. Keep assumptions and non-implication limits in `scope`.

`conditional-consequence`, `supplies-assumption`, `uses-method` and `special-case`
are directed; `equivalent`, `shared-construction` and `comparison` are symmetric.
An assumption edge does not prove the target conjecture. A method edge may refer
only to specified known partial results. Comparisons are expressly non-logical.
Do not compute transitive implications through mixed relation kinds, infer edges
from topic overlap or treat this small curated set as a complete mathematical graph.
Topic-based recommendations remain separate from these sourced connections.

The template uses this format. Its `example.invalid` URL is a reserved placeholder and is
rejected in actual entry files. Replace it with the original paper, book or author-manuscript
URL that was inspected; a summary, repository or database entry is not a substitute for the
original statement. `locator` and `version` identify exactly which question was read.

```json
"provenance": {
  "date": "2026-11-28",
  "literature": [
    {
      "source": "original-paper",
      "locator": "Conjecture 3.1, page 12",
      "version": "The exact inspected edition or arXiv version",
      "statusCheckedAt": "2026-11-28"
    }
  ]
}
```

Here `original-paper` must refer to a source in the same entry, with its checked URL and
full citation. The dates describe an editorial check, not an exhaustive proof that nobody
has solved the problem. Record the exact known partial results and the limits of the status
search in `status.notes.research` and the relevant source roles. Do not infer that a problem
is unformalized merely because this literature check did not assess formalization.

For an entry with a code project, `repository` requires a matching GitHub `owner/name` URL;
the checked commit and files remain mandatory. The validator checks the SHA format and
rejects all-zero placeholders, but does not make a network request to prove that a commit
exists. The editor must inspect the actual repository at that revision. This keeps the
existing project folios' verification semantics unchanged.

### Status checks and AI-related claims

Write a negative search with its date and scope: “As of <date>, no verified complete solution was
found in the sources searched.” Never write that a problem is certainly unsolved or that no AI proof
exists. Name the channels searched (for example arXiv, author pages, preprint servers that host
AI-generated manuscripts, first-party AI mathematics releases) and record proof claims with their
review state and declared provenance. An unverified complete-proof claim keeps the target off the open
list until assessed; a partial claim (one prime, one family) is listed under known cases as a claim.
`npm run check` verifies structure and consistency only; it cannot certify mathematical status.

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

1. Read the original statement and current literature. For a project folio, also read its
   current status files (for the existing entries, `lean/STATUS.md`, the paper README and the
   project’s own overview pages) at a specific commit.
2. Change the status keys and notes, the coverage lists, results and figures as needed.
3. Set `updatedAt` to today and update the inspected source date. For literature records,
   update the inspected version and `statusCheckedAt`; for projects, update the real commit
   and checked files.
4. Run `npm run check` and open a pull request identifying the literature versions or source
   commit and the status-check scope.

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

## Source channels

`content/channels.json` provides the public research library. Keep both languages for each
title, focus, summary, reading instruction and limitation, plus HTTPS links and, when recorded, a source inspection. Keep the map’s `updatedAt` separate from each item’s optional `inspection: {checkedAt, scope: {en, zh}}`. The scope identifies the pages or passages actually inspected and any limits; a partial follow-up does not recheck a whole channel. Recover historical dates only from explicit intake evidence, not from an unrelated edit. Omit an unrecorded inspection; it renders as unknown rather than inheriting the map date. Source-check dates do not certify the current status of every linked question.
The detailed channel register and unavailable leads belong under `research/`, outside the
static package. Add no public channel until its relevant original page can be inspected.
