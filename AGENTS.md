# Representation Theory Folios

This is OmniCAS's public source repository for a publicly readable mathematics catalogue (visibility checked 2026-11-28). Preserve the owner's selected repository visibility; do not change it as part of catalogue work. Publish only the generated static website on Recall through the existing local service-entry mechanism. Read `docs/deployment.md`. The `.openai/hosting.json` identity is retained as historical metadata, not the production deployment target.

## Start here

Read `PRD.md`, `docs/content-guide.md`, `docs/research-program.md` and the latest `research/intake/` record before editing. Inspect Git status and preserve unrelated work. Use focused commits and pull requests; do not rewrite history or overwrite concurrent updates.

## Collection objective

Collect conjectures and open problems in representation theory, with precise primary sources and honest current status. This programme is source research and curation. It does not authorize unbounded mathematical computation or a claim that an unsolved problem has been proved.

- Read the exact mathematical statement, assumptions, version and numbering in a primary source. A search snippet or an old list labelled open is a discovery lead, not a status check.
- Search subsequent literature, all prior intake decisions and equivalent formulations before labelling a target open. Check recent first-party mathematical releases as well as journal and author sources. Save searches, exclusions and uncertainty in `research/intake/`.
- Separate the original question, partial theorems, strengthened variants, preprint proof claims and formalization tasks. A missing Lean development is not mathematical novelty.
- Preserve source-level attribution and the four status dimensions. Do not invent a project repository, commit, theorem number, verification result or deployment URL.
- Literature-only entries use the literature provenance format. Code-backed entries retain their real repository commit and checked files.
- Work in both English and Chinese. Keep quantifiers and hypotheses identical. Mark illustrations as illustrations.
- Add only entries whose statement and current scope are supportable. Keep unresolved intake questions in the editorial intake queue instead of inflating the public catalogue.
- Give independently maintained research and software projects their own repository when work starts. Reuse an existing project repository when one already exists, keep the current private/public policy, and register verified repository links and available website links in `content/projects.json`.
- English is the default website language. Use the English root URL on the selected Lookeng hostname for project links and sharing. Chinese remains an explicit reading option. Keep the default English metadata and language links consistent.

## Completion

Run `npm run check`, review the rendered pages, commit and merge the source changes, then publish the exact checked source on Recall using the existing static release publisher. Verify the local service route, the existing automatic public route and the configured Lookeng alias. Record the GitHub commit, release path and version.json evidence in the intake log. A successful source push alone is not a published update.

The owner selected `math-research.lookeng.cn` and explicitly requires Recall hosting with a local service route and the existing Aliyun entry configuration. Preserve this route. Do not add per-service DNS, issue a certificate, create a tunnel or publish production through Sites. Collection runs only update static releases; entry configuration is managed separately.
