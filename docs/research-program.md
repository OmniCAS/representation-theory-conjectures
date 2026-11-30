# Continuing collection programme

## One collection cycle

1. Read the current catalogue, the decision index and relevant historical intake records. Search all earlier decisions by original-source identifier, statement number and hypotheses, including aliases and equivalent formulations. Reopening an excluded target requires new evidence and a link to the earlier decision.
2. Select a bounded batch across the topic areas in `PRD.md`. Look at author-maintained question pages, surveys, original papers and their follow-up literature. A familiar conjecture name is a lead, not proof that it remains open.
3. Record the source version, statement number, hypotheses, mathematical objects and quantifiers. Check later papers and current proof or counterexample claims. Distinguish a new theorem from a conjecture, and a mathematical gap from a formalization gap.
4. For each candidate choose one outcome: ready for a catalogue entry; existing entry needs a scope or status correction; already answered and excluded; or further evidence needed. Do not fill the catalogue to meet a numeric quota.
5. For a ready entry write matching English and Chinese statements, source roles, known special cases, remaining scope and the date checked. Use `formalization: unassessed` when libraries have not been audited. State proposed research directions as proposals.
6. Run `npm run check`. Review the source changes and rendered routes, then commit and merge a focused pull request. Publish the exact merged source to Recall with the retained static release process in `docs/deployment.md`, then verify the local/public routes and Lookeng alias.
7. Append an intake record with accepted ids, exclusions and reasons, source links, status-check dates, unresolved questions and publication evidence. Leave the next cycle a concrete starting point.

## Intake record

Store a dated JSON or Markdown record under `research/intake/`. It is editorial working material, outside the static build; this repository is public, so it must contain no private data. Record candidates and actions separately so a rejected candidate cannot silently reappear as a new open problem.

An intake record should include:

- scope and date;
- candidate identifier and exact source;
- current status evidence, including any newer proof claim;
- decision and reason;
- catalogue entry id when accepted;
- review and publication evidence;
- questions that remain for the next cycle.

## Evidence and review

Use original papers, author surveys and official mathematical project repositories. Search engines and secondary lists help discover sources but do not settle mathematical status. When a new preprint claims a proof, preserve the claim's review status and do not continue presenting its exact statement as simply open without explaining the conflicting evidence.

Internal source review does not constitute independent peer review of a mathematical proof. This programme checks statements, provenance and scope; it does not certify all mathematical arguments in the literature.

## Working limits

Aim for a small reviewed batch per cycle. Stop adding candidates when source access, statement identity or current status cannot be resolved in the available time; record the precise follow-up instead. Avoid installations, full Lean builds, broad repository clones, searches over large mathematical spaces and permanent local processes.

## Project repositories and language

Maintain `content/projects.json` as the verified directory of independent project repositories and optional websites. A repository can be listed before a website exists. Give a new independently maintained research or software project its own repository when implementation starts, and reuse existing repositories rather than duplicating them. Keep source visibility unchanged unless the owner requests a change. A catalogue question may later link to a separate research project; it does not require an empty repository merely to be listed.

English is the default language for all associated mathematical sites. Use the English root URL on the project's Lookeng hostname in public project links and delivery messages. Keep Chinese as an explicit option and preserve its corresponding page. Check both the initial HTML language and the client-side fallback when changing an existing site.

## Publication boundary

The public site is generated only from the catalogue and interface assets. Do not publish intake notes, credentials, local machine paths or private source files as website assets. Preserve the owner-selected GitHub visibility and publish only the generated static site on Recall. Sites is a historical copy, not the production target. Preserve the owner-selected domain `math-research.lookeng.cn`; do not change DNS, certificates, proxy routes or custom domains during collection.

## Research channels and reading experience

Use `research/channels.json` as the reusable channel register and `content/channels.json` as its deliberately selected public reading map. A channel check does not certify every linked problem as currently open. Revisit the original statement and subsequent literature for each intake decision. Keep unavailable channels in the editorial register until their original content can be inspected.

Each cycle may improve a small part of the bilingual reading experience after inspecting actual pages. Preserve the existing mathematical visual style, static publication boundary and accessible navigation. Optional external model suggestions remain discovery leads; record the real authentication outcome and cost, then independently inspect cited sources.

## Discovery and follow-up records

Read [research-taste.md](research-taste.md) and the public selection methods before
prioritising a batch. Record the exact target's history and a source-supported reason
to care, rather than using age, prestige, difficulty or raw citations as a substitute.
Keep uncertainty, specialist disagreement and unmeasured signals visible. Every new
admission needs `history` and `significance`; a history-only edit does not renew the
mathematical status check. Include structurally natural, less visible candidates in
the field rotation and retain useful exclusions or deferred claimed resolutions.

Read `content/relations.json` before proposing new connections. Admit a connection
only when its primary source supports the exact relation and scope; keep direction,
assumptions and a precise source locator together. Reuse the same record on both
endpoint pages and the connections page. Shared topics, citations or an editorial
similarity alone do not imply a mathematical consequence. Follow the documented
connection schema in [content-guide.md](content-guide.md); do not infer transitive
links or turn comparison edges into implications.

Use field-tagged public indexes such as MathDB, author problem lists, conference problem sessions and arXiv references to discover candidates. Return to the original statement before admission; a database’s open label may be stale, and a reported solution is not the same as an independently accepted proof. Search author aliases, source identifiers, original and final-paper statement numbers, and equivalent formulations. Keep accepted, excluded and deferred records so later cycles do not rediscover an already answered target.

The progress catalogue lists every admitted conjecture, research question and project folio. Keep known results, remaining scope, mathematical status, review, formalization and computation separate. Give each status check its actual date and search limits; do not label a literature entry as an active OmniCAS proof effort merely because it appears in the catalogue. The two existing project-paper PDFs are draft manuscripts, linked from verified public repositories without changing their mathematical claims.
