// Contract checks for literature intake and existing code-backed folios.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateEntry } from './lib/validate.mjs';
import { renderProvenance } from './lib/provenance.mjs';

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
