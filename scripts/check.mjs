// Checks after a build (`npm run check` builds first):
//   1. content validates against the schema and taxonomy (also done by the build)
//   2. every internal href/src in dist/ resolves to a file, and every #fragment exists
//   3. every page has its counterpart in the other language, a skip link, one h1, lang and title
//   4. external links are https and come from content (listed for review)
//   5. tracked source files contain no local paths, e-mail addresses or token-like strings
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { loadContent } from './lib/content.mjs';
import { renderMath } from './lib/math.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const problems = [];
const ok = (msg) => console.log(`  ok  ${msg}`);

// 1. content
const content = loadContent(ROOT);
problems.push(...content.errors);
if (!content.errors.length) ok(`content: ${content.entries.length} entries and the template validate against the schema; en/zh UI strings have the same keys`);

// 2–4. built site
if (!existsSync(DIST)) { console.error('dist/ is missing: run npm run build'); process.exit(1); }
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } })(DIST);
const html = files.filter((f) => f.endsWith('.html'));
const ids = new Map();
for (const f of html) ids.set(f, new Set([...readFileSync(f, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));

let internal = 0; const external = new Set();
for (const f of html) {
  const src = readFileSync(f, 'utf8');
  const rel = relative(DIST, f);
  for (const m of src.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    // Compare the actual URL, not the HTML escaping required in an attribute.
    const url = m[1].replace(/&amp;/g, '&');
    if (/^(mailto:|javascript:)/i.test(url)) { problems.push(`${rel}: disallowed link ${url}`); continue; }
    if (/^https?:\/\//.test(url)) {
      if (!url.startsWith('https://')) problems.push(`${rel}: insecure link ${url}`);
      external.add(url); continue;
    }
    if (url.startsWith('/')) { problems.push(`${rel}: root-absolute link ${url} breaks under a sub-path`); continue; }
    internal++;
    const [withQuery, frag] = url.split('#');
    const pathPart = withQuery.split('?')[0];
    let target = pathPart ? join(dirname(f), pathPart) : f;
    if (pathPart && (pathPart.endsWith('/') || pathPart === '.' || pathPart === '..')) target = join(target, 'index.html');
    if (!existsSync(target) || statSync(target).isDirectory()) { problems.push(`${rel}: broken link ${url}`); continue; }
    if (frag && target.endsWith('.html') && !ids.get(target)?.has(frag)) problems.push(`${rel}: missing anchor #${frag} in ${relative(DIST, target)}`);
  }
}
ok(`links: ${internal} internal links in ${html.length} pages resolve`);

const pages = html.filter((f) => !f.endsWith('404.html')).map((f) => relative(DIST, f).split('\\').join('/'));
for (const p of pages) {
  const counterpart = p.startsWith('zh/') ? p.slice(3) : `zh/${p}`;
  if (!pages.includes(counterpart)) problems.push(`${p}: no counterpart ${counterpart}`);
  const src = readFileSync(join(DIST, p), 'utf8');
  if (!/<html lang="(en|zh-Hans)"/.test(src)) problems.push(`${p}: missing lang`);
  const expectedLanguage = p.startsWith('zh/') ? 'zh-Hans' : 'en';
  if (!src.includes(`<html lang="${expectedLanguage}"`)) problems.push(`${p}: route has the wrong default language`);
  if (!src.includes('hreflang="x-default"')) problems.push(`${p}: missing default English route`);
  const defaultLink = src.match(/<link rel="alternate" hreflang="x-default" href="([^"]+)"/);
  if (defaultLink) {
    const defaultPage = posix.normalize(posix.join(posix.dirname(p), defaultLink[1], 'index.html'));
    const expectedPage = p.startsWith('zh/') ? p.slice(3) : p;
    if (defaultPage !== expectedPage) problems.push(`${p}: x-default does not resolve to the matching English page`);
  }
  if (!src.includes('class="skip-link" href="#main"') || !src.includes('id="main"')) problems.push(`${p}: missing skip link target`);
  if ((src.match(/<h1[\s>]/g) || []).length !== 1) problems.push(`${p}: expected exactly one h1`);
  if (!/<title>[^<]+<\/title>/.test(src)) problems.push(`${p}: missing title`);
  if (/\$[^$<]*\$/.test(src.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<pre[\s\S]*?<\/pre>/g, '').replace(/<ol class="steps">[\s\S]*?<\/ol>/g, ''))) problems.push(`${p}: unconverted $…$ formula`);
  if (/\{(n|total|repo|commit|date)\}/.test(src.replace(/data-template="[^"]*"/g, ''))) problems.push(`${p}: unreplaced placeholder`);
}
ok(`pages: ${pages.length} pages, each with an en/zh counterpart, lang, title, skip link and one h1`);

const contentUrls = new Set();
JSON.stringify([content.entries, content.channels, content.projects, content.researchTaste]).replace(/https:\/\/[^"\s]+/g, (u) => contentUrls.add(u));
const repo = 'https://github.com/OmniCAS/representation-theory-conjectures';
for (const u of external) if (!contentUrls.has(u) && !u.startsWith(repo)) problems.push(`external link not taken from content: ${u}`);
ok(`external links (${external.size}), all https:\n        ${[...external].sort().join('\n        ')}`);

// Complete progress-table contract: every record appears once, with its actual notes,
// remaining scope, per-entry check date and only a real optional project repository.
const esc = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
for (const lang of ['en', 'zh']) {
  const prefix = lang === 'en' ? '' : 'zh/';
  const catalogue = readFileSync(join(DIST, prefix, 'conjectures/index.html'), 'utf8');
  const rows = [...catalogue.matchAll(/<tr\b[^>]*data-entry-id="([^"]+)"[^>]*>[\s\S]*?<\/tr>/g)];
  if (rows.length !== content.entries.length || new Set(rows.map((row) => row[1])).size !== content.entries.length) problems.push(`${prefix}conjectures/: progress table does not contain each entry exactly once`);
  for (const id of ['entry-list', 'filters', 'q', 'f-kind', 'f-topic', 'f-research', 'f-formalization', 'result-count', 'empty', 'reset', 'reset-empty']) if (!catalogue.includes(`id="${id}"`)) problems.push(`${prefix}conjectures/: missing filter contract #${id}`);
  if (!catalogue.includes('class="progress-table" role="table"')) problems.push(`${prefix}conjectures/: missing accessible progress table`);
  for (const entry of content.entries) {
    const row = rows.find((match) => match[1] === entry.id)?.[0];
    if (!row) { problems.push(`${prefix}conjectures/: missing ${entry.id}`); continue; }
    const detail = readFileSync(join(DIST, prefix, `conjectures/${entry.id}/index.html`), 'utf8');
    for (const [where, markup] of [['progress row', row], ['detail', detail]]) {
      if (!markup.includes('data-entry-history') || !markup.includes(`data-origin-event="${entry.history.event}"`) || !markup.includes(`data-origin-precision="${entry.history.precision}"`)) problems.push(`${entry.id}: historical event/precision missing from ${where} in ${lang}`);
      if (entry.history.year && !markup.includes(String(entry.history.year))) problems.push(`${entry.id}: origin year missing from ${where} in ${lang}`);
      if (!markup.includes('data-entry-significance') || !markup.includes(renderMath(entry.significance.summary[lang]))) problems.push(`${entry.id}: significance summary missing from ${where} in ${lang}`);
    }
    if (!detail.includes('id="hist-h"') || !detail.includes('id="sig-h"') || !detail.includes(renderMath(entry.history.summary[lang]))) problems.push(`${entry.id}: historical explanation or significance section missing in ${lang}`);
    for (const [field, value] of [['kind', entry.kind], ['research', entry.status.research], ['formalization', entry.status.formalization]]) if (!row.includes(`data-${field}="${esc(value)}"`)) problems.push(`${entry.id}: wrong progress-table ${field}`);
    if (!row.includes(renderMath(entry.status.notes.research[lang]))) problems.push(`${entry.id}: recorded progress note missing in ${lang}`);
    for (const knownCase of entry.statusCheck?.knownCases[lang] || []) if (!row.includes(renderMath(knownCase))) problems.push(`${entry.id}: recorded known case missing in ${lang}`);
    for (const remaining of entry.coverage.notCovered[lang]) if (!row.includes(renderMath(remaining))) problems.push(`${entry.id}: remaining scope missing in ${lang}`);
    const checkedAt = entry.statusCheck?.checkedAt || entry.provenance.date;
    if (!row.includes(`<time datetime="${checkedAt}">`)) problems.push(`${entry.id}: wrong progress check date in ${lang}`);
    if (entry.repository) {
      if (!row.includes('data-entry-repository') || !row.includes(`href="${esc(entry.repository.url)}"`)) problems.push(`${entry.id}: actual project repository missing in ${lang}`);
    } else if (row.includes('data-entry-repository')) problems.push(`${entry.id}: literature entry gained a project repository in ${lang}`);
  }
  const projectPage = readFileSync(join(DIST, prefix, 'projects/index.html'), 'utf8');
  const libraryPage = readFileSync(join(DIST, prefix, 'resources/index.html'), 'utf8');
  for (const channel of content.channels.items) {
    const block = libraryPage.match(new RegExp(`<article class="channel" id="channel-${channel.id}">[\\s\\S]*?</article>`))?.[0];
    if (!block) { problems.push(`resources/: missing channel ${channel.id} in ${lang}`); continue; }
    if (channel.inspection) {
      const { checkedAt, scope } = channel.inspection;
      if (!block.includes(`<time datetime="${checkedAt}">${checkedAt}</time>`) || !block.includes(esc(scope[lang]))) problems.push(`resources/: missing independent inspection for ${channel.id} in ${lang}`);
      if (block.includes('channel-inspection-unknown')) problems.push(`resources/: recorded check marked unknown for ${channel.id} in ${lang}`);
    } else if (!block.includes('channel-inspection-unknown') || block.includes('<time ')) problems.push(`resources/: unrecorded channel check must remain unknown for ${channel.id} in ${lang}`);
  }
  const selectionPage = readFileSync(join(DIST, prefix, 'selection/index.html'), 'utf8');
  for (const dimension of content.researchTaste.dimensions) if (!selectionPage.includes(esc(dimension.title[lang]))) problems.push(`selection/: missing ${dimension.id} in ${lang}`);
  for (const source of content.researchTaste.sources) {
    const block = selectionPage.match(new RegExp(`<li id="selection-source-${source.id}">[\\s\\S]*?</li>`))?.[0];
    if (!block || !block.includes(`href="${esc(source.url)}"`)) { problems.push(`selection/: missing ${source.id} in ${lang}`); continue; }
    if (source.inspection) {
      const { url, version, checkedAt, locator } = source.inspection;
      if (!block.includes(`href="${esc(url)}"`) || !block.includes(esc(version)) || !block.includes(`<time datetime="${checkedAt}">${checkedAt}</time>`) || !block.includes(renderMath(locator[lang]))) problems.push(`selection/: missing inspected version, date or passage for ${source.id} in ${lang}`);
      if (block.includes('source-inspection-unknown')) problems.push(`selection/: recorded inspection marked unknown for ${source.id} in ${lang}`);
    } else if (!block.includes('source-inspection-unknown') || block.includes('<time ')) problems.push(`selection/: unrecorded source check must stay unknown for ${source.id} in ${lang}`);
  }
  const connectionsPage = readFileSync(join(DIST, prefix, 'connections/index.html'), 'utf8');
  const relationCards = (markup) => [...markup.matchAll(/<article\b[^>]*data-relation-id="([^"]+)"[^>]*>[\s\S]*?<\/article>/g)];
  const cards = relationCards(connectionsPage);
  if (cards.length !== content.relations.items.length || new Set(cards.map((card) => card[1])).size !== cards.length) problems.push(`connections/: each connection must appear once in ${lang}`);
  for (const relation of content.relations.items) {
    const surfaces = [['connections/', cards.find((card) => card[1] === relation.id)?.[0]]];
    for (const endpoint of [relation.from, relation.to]) {
      const detail = readFileSync(join(DIST, prefix, `conjectures/${endpoint}/index.html`), 'utf8');
      const matches = relationCards(detail).filter((card) => card[1] === relation.id);
      if (matches.length !== 1 || !detail.includes('id="conn-h"')) problems.push(`${endpoint}: missing or duplicate connection ${relation.id} in ${lang}`);
      surfaces.push([endpoint, matches[0]?.[0]]);
    }
    for (const [surface, card] of surfaces) {
      if (!card) { problems.push(`${surface}: missing ${relation.id} in ${lang}`); continue; }
      for (const [key, value] of [['from', relation.from], ['to', relation.to], ['relation-kind', relation.kind], ['relation-direction', relation.direction]]) if (!card.includes(`data-${key}="${esc(value)}"`)) problems.push(`${surface}: changed relation meaning ${relation.id} in ${lang}`);
      if (!card.includes(renderMath(relation.claim[lang])) || !card.includes(renderMath(relation.scope[lang]))) problems.push(`${surface}: claim or scope omitted for ${relation.id} in ${lang}`);
      for (const evidence of relation.evidence) if (!card.includes(`#src-${evidence.source}`) || !card.includes(renderMath(evidence.locator[lang]))) problems.push(`${surface}: evidence omitted for ${relation.id} in ${lang}`);
    }
  }
  for (const project of content.projects.items) {
    const linked = content.entries.filter((entry) => entry.id === project.folio || entry.repository?.url === project.repository.url);
    for (const entry of linked) if (!projectPage.includes(`data-project-entry="${entry.id}"`)) problems.push(`${project.id}: linked entry progress missing in ${lang}`);
    for (const document of project.documents || []) {
      const href = `href="${esc(document.url)}"`;
      if (!projectPage.includes(href) || !libraryPage.includes(href)) problems.push(`${project.id}: registered document missing from project/library in ${lang}`);
      for (const entry of linked) {
        const detail = readFileSync(join(DIST, prefix, `conjectures/${entry.id}/index.html`), 'utf8');
        const row = rows.find((match) => match[1] === entry.id)?.[0] || '';
        if (!row.includes(href) || !detail.includes(href)) problems.push(`${entry.id}: registered project document missing from progress/detail in ${lang}`);
      }
    }
  }
}
ok('progress catalogue: every entry, remaining scope, dated status, real optional repository, linked project state and registered PDF routes checked in both languages');

// 5. source hygiene (tracked + untracked-but-not-ignored files)
let tracked = [];
try {
  tracked = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
} catch { tracked = []; }
const patterns = [
  [/\/Users\/[A-Za-z]/, 'local macOS path'],
  [/\/home\/[a-z]+\//, 'local home path'],
  [/[A-Za-z]:\\\\Users\\\\/, 'local Windows path'],
  [/\b[A-Za-z0-9._%+-]+@(?!example\.invalid\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/, 'e-mail address'],
  [/\b(ghp|gho|ghs|github_pat)_[A-Za-z0-9_]{20,}/, 'GitHub token'],
  [/\bsk-[A-Za-z0-9_-]{20,}/, 'API key'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
];
const self = 'scripts/check.mjs';
for (const f of tracked) {
  if (f === self) continue;
  const p = join(ROOT, f);
  if (!existsSync(p) || statSync(p).size > 2e6) continue;
  const text = readFileSync(p, 'utf8');
  for (const [re, what] of patterns) if (re.test(text)) problems.push(`${f}: contains a ${what}`);
}
ok(`source hygiene: ${tracked.length} repository files scanned for local paths, e-mail addresses and keys`);

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log('\nAll checks passed.');
