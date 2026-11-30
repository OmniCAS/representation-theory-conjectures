# Selecting problems and developing mathematical taste

The public English and Chinese `/selection/` pages are generated from
`content/research-taste.json`. They distinguish mathematical payoff, naturalness,
connections, literature attention, cross-field reach, community judgment and
tractability. These are complementary questions, not calibrated numerical weights.

## Evidence before ranking

1. Check statement identity, hypotheses, equivalent forms, prior solutions and recent
   proof or counterexample claims. A compelling but already resolved target is not
   admitted as an open conjecture. Record claimed resolutions with exact scope and
   follow-up work rather than independently certifying their proofs.
2. Inspect the original version before dating the exact statement. Record a proposal,
   a verified historical record, or the current formulation; distinguish preprint,
   journal, book and retrospective attribution. A recorded-by year is a historical
   bound, not a priority result. Preserve approximate, interval and unknown dates.
3. Explain why the question matters through a specific consequence, connection,
   programme, obstruction or application. Resolve evidence to source ids and retain
   locators. Label editorial inferences separately from source-backed statements.
4. Treat citations, fame, discussion and graph position as distinct observations.
   Do not fill missing observations with zero or present an uncalibrated total score.
   Citation collection, if introduced, needs problem-to-paper disambiguation,
   preprint/journal deduplication, dated snapshots and explicit field/year/type
   comparison groups. No citation census has been conducted for this catalogue.
5. A graph must define node and edge types, coverage and version. An implication or
   equivalence needs direction, assumptions and a source; semantic similarity,
   shared topics and co-citation are different relations. Diversity or centrality
   within a small curated graph cannot establish global mathematical importance.

## Learning and evaluating judgment

Develop taste through comparisons of natural variants, small examples and
counterexamples, the histories of influential problems, independent reuse of ideas,
and specialist feedback. Preserve differences between theory-building and
problem-solving goals and between specialists' preferences.

Published evaluation attempts are linked with task-specific limitations on the
selection page. After42 studies expert/model rankings of research questions in one
subfield and explicitly does not release its questions as an AI benchmark. Competition
interestingness, selecting already proved theorems, predicting paper impact and
choosing unsolved research questions are separate tasks.

The framework review date is independent of each reference's inspection date.
An optional `sources[].inspection` records a real check date, the inspected version,
a direct HTTPS link and a passage locator in both languages. An arXiv version's
submission date is not the date of our check; a living webpage may have no release
date or version. References without a separately recorded snapshot say so on the
page. Do not infer a fresh source check from a framework edit, or refresh an entry's
mathematical status date when updating this bibliography.

A future local experiment should compare independent expert pairwise preferences or
rankings with AI judgments, preserve ties and confidence, and report human-to-human
agreement. Compare anonymous statements with literature-augmented inputs and test
the effects of names, prestige and citation counts. Split by problem family, field
and time, freeze available evidence, and prevent future results or citations from
leaking into prospective inputs. Use uncertainty estimates, field slices, calibration
and abstention alongside agreement, rank correlation or budgeted top-k metrics.

The catalogue has not collected expert gold labels, run such a taste experiment,
computed global graph centrality, or validated a universal importance function.
The framework guides continuing evidence collection and editorial choices.
