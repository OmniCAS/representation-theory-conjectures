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
    const url = m[1];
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
JSON.stringify([content.entries, content.channels, content.projects]).replace(/https:\/\/[^"\s]+/g, (u) => contentUrls.add(u));
const repo = 'https://github.com/OmniCAS/representation-theory-conjectures';
for (const u of external) if (!contentUrls.has(u) && !u.startsWith(repo)) problems.push(`external link not taken from content: ${u}`);
ok(`external links (${external.size}), all https:\n        ${[...external].sort().join('\n        ')}`);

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
