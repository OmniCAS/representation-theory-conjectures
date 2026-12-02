// Contract checks for literature intake and existing code-backed folios.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateEntry, validateResearchTaste, validateRelations, validateChannels } from './lib/validate.mjs';
import { renderProvenance, renderChannelInspection } from './lib/provenance.mjs';

const read = (file) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url)));
const schema = read('content/schema/entry.schema.json');
const taxonomy = read('content/taxonomy.json');
const template = read('content/templates/entry.template.json');
const project = read('content/entries/lusztig-sharp-bound.json');
const check = (value, extra = {}) => validateEntry(value, { schema, taxonomy, ...extra });
assert.deepEqual(check(template), []);
assert.deepEqual(check(project), []);
assert.ok(check(template, { fileId: template.id }).some((e) => e.includes('template URL')));

const reject = (base, change, message) => {
  const value = structuredClone(base);
  change(value);
  assert.ok(check(value).length, message);
};
reject(template, (e) => { delete e.provenance.literature; }, 'literature needs versioned evidence');
reject(template, (e) => { e.provenance.commit = 'abcdef0'; }, 'a literature entry cannot pretend to have a code commit');
reject(template, (e) => { e.provenance.literature[0].source = 'missing'; }, 'provenance must resolve to a cited source');
reject(template, (e) => { e.provenance.literature[0].statusCheckedAt = '2026-02-30'; }, 'invalid status-check dates are rejected');
reject(project, (e) => { e.provenance.commit = '0000000'; }, 'a zero placeholder is not a checked commit');
reject(project, (e) => { e.provenance.files = []; }, 'code-backed evidence must name checked files');
reject(project, (e) => { e.repository.url += '/other'; }, 'the repository link must match its identity');
// Entry kind and visible status check stay structurally consistent.
reject(template, (e) => { delete e.statusCheck; }, 'a literature conjecture needs a visible status check');
reject(template, (e) => { e.kind = 'project'; }, 'a project entry needs a real repository');
reject(project, (e) => { e.kind = 'conjecture'; }, 'a code-backed folio keeps kind project');
reject(template, (e) => { e.kind = 'theorem'; }, 'kind must come from the taxonomy');
reject(template, (e) => { e.statusCheck.checkedAt = '2025-12-31'; }, 'status check date must match the literature check');
reject(template, (e) => { e.statusCheck.knownCases.zh.push('多余'); }, 'known cases must match across languages');
reject(template, (e) => { e.statusCheck.sources = ['missing']; }, 'status check sources must resolve');
// History is distinct from publication and status-check dates; uncertainty cannot
// silently turn into an exact-looking year or an untraceable priority claim.
reject(project, (e) => { delete e.history; }, 'every entry declares its historical evidence');
reject(template, (e) => { e.history.year = 1950; }, 'unknown history cannot contain a numeric stand-in');
reject(project, (e) => { e.history.year = 9999; }, 'origin cannot be in the future of its check');
reject(project, (e) => { e.history.precision = 'range'; e.history.endYear = e.history.year - 1; }, 'a historical range cannot run backwards');
reject(project, (e) => { e.history.evidence = []; }, 'a dated history requires evidence');
reject(project, (e) => { e.history.evidence[0].source = 'missing'; }, 'history citations must resolve');
reject(project, (e) => { e.significance.evidence[0].sources = ['missing']; }, 'significance claims must resolve to evidence');
reject(project, (e) => { e.significance.evidence[0].assessment = 'expert-consensus'; }, 'editorial claims cannot silently become expert consensus');
reject(project, (e) => { e.significance.checkedAt = '2026-02-30'; }, 'significance checks use real calendar dates');
const unknownHistory = structuredClone(project);
unknownHistory.history.precision = 'unknown';
unknownHistory.history.event = 'unknown';
delete unknownHistory.history.year;
delete unknownHistory.history.endYear;
assert.deepEqual(check(unknownHistory), []);
const taste = read('content/research-taste.json');
const tasteSchema = read('content/schema/research-taste.schema.json');
assert.deepEqual(validateResearchTaste(taste, tasteSchema), []);
// A source check is independent of the framework date; absent snapshots stay valid.
const independentTaste = structuredClone(taste);
independentTaste.sources[0].inspection = {
  checkedAt: '2026-11-30', version: 'unversioned page', url: 'https://example.org/source',
  locator: { en: 'Section 1', zh: '第1节' },
};
independentTaste.checkedAt = '2026-11-29';
assert.deepEqual(validateResearchTaste(independentTaste, tasteSchema), []);
for (const change of [
  (value) => { value.sources[0].inspection.checkedAt = '2026-02-30'; },
  (value) => {
    const url = new URL('https://example.org/');
    url.username = 'name'; url.password = 'invalid';
    value.sources[0].inspection.url = url.href;
  },
  (value) => { delete value.sources[0].inspection.locator.zh; },
  (value) => { delete value.sources[0].inspection.version; },
]) {
  const value = structuredClone(independentTaste);
  change(value);
  assert.ok(validateResearchTaste(value, tasteSchema).length);
}
delete independentTaste.sources[0].inspection;
assert.deepEqual(validateResearchTaste(independentTaste, tasteSchema), []);
// A map edit must not turn an old or unknown source check into a fresh one.
const channels = read('content/channels.json');
assert.deepEqual(validateChannels(channels), []);
const datedChannel = structuredClone(channels.items[0]);
datedChannel.inspection = { checkedAt: '2026-11-28', scope: { en: 'Original article', zh: '原始论文' } };
const map = { updatedAt: '2026-12-02', items: [datedChannel] };
assert.deepEqual(validateChannels(map), []);
for (const lang of ['en', 'zh']) {
  const options = { lang, labels: read(`content/i18n/${lang}.json`).resources, esc: (s) => String(s) };
  const recorded = renderChannelInspection(datedChannel, options);
  assert.ok(recorded.includes('2026-11-28') && !recorded.includes(map.updatedAt));
  const unknown = structuredClone(datedChannel);
  delete unknown.inspection;
  const unrecorded = renderChannelInspection(unknown, options);
  assert.ok(unrecorded.includes(options.labels.inspectionUnknown));
  assert.ok(!unrecorded.includes('<time') && !unrecorded.includes(map.updatedAt));
  assert.deepEqual(validateChannels({ ...map, items: [unknown] }), []);
}
for (const change of [
  (value) => { value.items[0].inspection.checkedAt = '2026-02-30'; },
  (value) => { value.items[0].inspection.checkedAt = '2026-12-03'; },
  (value) => { delete value.items[0].inspection.scope.zh; },
  (value) => { value.updatedAt = '2026-11-31'; },
]) {
  const value = structuredClone(map);
  change(value);
  assert.ok(validateChannels(value).length);
}
const relations = read('content/relations.json');
const relationSchema = read('content/schema/relations.schema.json');
const relationEntries = [...new Set(relations.items.flatMap((item) => [item.from, item.to]))].map((id) => read(`content/entries/${id}.json`));
assert.deepEqual(validateRelations(relations, relationSchema, relationEntries), []);
if (relations.items.length) {
  for (const change of [
    (value) => { value.items[0].to = 'unlisted-problem'; },
    (value) => { value.items[0].evidence[0].source = 'missing'; },
    (value) => { value.items[0].direction = value.items[0].direction === 'directed' ? 'symmetric' : 'directed'; },
  ]) {
    const value = structuredClone(relations);
    change(value);
    assert.ok(validateRelations(value, relationSchema, relationEntries).length);
  }
  const symmetric = relations.items.find((item) => item.direction === 'symmetric');
  if (symmetric) {
    const value = structuredClone(relations);
    value.items.push({ ...structuredClone(symmetric), id: 'reversed-comparison', from: symmetric.to, to: symmetric.from });
    assert.ok(validateRelations(value, relationSchema, relationEntries).some((error) => error.includes('reversed symmetric')));
  }
}
for (const change of [
  (value) => { value.sources[0].url = 'http://example.invalid/'; },
  (value) => { value.dimensions[1].id = value.dimensions[0].id; },
  (value) => { value.protocol.zh.pop(); },
]) {
  const value = structuredClone(taste);
  change(value);
  assert.ok(validateResearchTaste(value, tasteSchema).length);
}
for (const lang of ['en', 'zh']) {
  const html = renderProvenance(template, { lang, text: {}, esc: (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;') });
  assert.ok(!html.includes('undefined'));
  assert.ok(!html.includes('github.com'));
  assert.ok(html.includes(template.provenance.literature[0].statusCheckedAt));
}
// Author-maintained literature pages need not state a publication year.
const undated = structuredClone(template);
delete undated.sources[0].year;
assert.deepEqual(check(undated), []);
for (const lang of ['en', 'zh']) {
  const html = renderProvenance(undated, { lang, text: {}, esc: (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;') });
  assert.ok(html.includes(lang === 'en' ? 'undated' : '未注明年份'));
  assert.ok(!html.includes('undefined') && !html.includes('null'));
}
console.log('Provenance contracts passed for literature and code-backed entries.');
