// Builds the static site into dist/. No dependencies: `node scripts/build.mjs`.
import { mkdirSync, rmSync, writeFileSync, readFileSync, cpSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './lib/content.mjs';
import { renderMath, stripToText } from './lib/math.mjs';
import { figures } from './lib/figures.mjs';
import { renderProvenance, sourceYear, renderChannelInspection } from './lib/provenance.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
export const REPO_URL = 'https://github.com/OmniCAS/representation-theory-conjectures';
const LANGS = ['en', 'zh'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rich = (s) => renderMath(s);

// ---------- routing ----------
// Every page is a directory with an index.html. English at the root, Chinese under zh/.
const routes = {
  home: () => '',
  catalogue: () => 'conjectures/',
  entry: (id) => `conjectures/${id}/`,
  methods: () => 'methods/',
  contribute: () => 'contribute/',
  resources: () => 'resources/',
  projects: () => 'projects/',
  selection: () => 'selection/',
  connections: () => 'connections/',
};
const pagePath = (lang, key, arg) => (lang === 'en' ? '' : 'zh/') + routes[key](arg);
// Relative URL from one page directory to a target path (directory or file).
const rel = (from, to) => {
  const depth = from.split('/').filter(Boolean).length;
  return (depth ? '../'.repeat(depth) : './') + to;
};

export function build() {
  const content = loadContent(ROOT);
  if (content.errors.length) {
    console.error(`Content errors (${content.errors.length}):\n  ` + content.errors.join('\n  '));
    process.exit(1);
  }
  const { entries, taxonomy, i18n, template, channels, projects, researchTaste, relations } = content;
  const markSvg = readFileSync(join(ROOT, 'assets', 'brand', 'omni-cas-mark.svg'), 'utf8');
  const markG = markSvg.match(/<g id="mark">[\s\S]*?<\/g>/)[0].replace('id="mark"', '');
  // The latest edit to any entry. This is not a catalogue-wide verification date: each entry
  // shows its own status-check date (statusCheck.checkedAt or project provenance date).
  const lastUpdated = entries.map((e) => e.updatedAt).sort().at(-1);
  const checkDates = entries.filter((e) => e.statusCheck).map((e) => e.statusCheck.checkedAt).sort();
  const checkRange = checkDates.length ? { from: checkDates[0], to: checkDates.at(-1), n: checkDates.length } : null;

  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });
  cpSync(join(ROOT, 'assets'), join(DIST, 'assets'), { recursive: true });

  const pages = [];
  for (const lang of LANGS) {
    const T = i18n[lang];
    const ctx = { lang, T, entries, taxonomy, i18n, template, channels, projects, researchTaste, relations, markG, lastUpdated, checkRange };
    pages.push(page(ctx, 'home', null, T.home.title, T.home.lede, homeBody));
    pages.push(page(ctx, 'catalogue', null, T.catalogue.title, T.catalogue.lede, catalogueBody));
    for (const e of entries) pages.push(page(ctx, 'entry', e.id, e.title[lang], stripToText(e.summary[lang]), (c, from) => entryBody(c, from, e)));
    pages.push(page(ctx, 'methods', null, T.methods.title, T.methods.lede, methodsBody));
    pages.push(page(ctx, 'selection', null, T.selection.title, T.selection.lede, selectionBody));
    pages.push(page(ctx, 'connections', null, T.connections.title, T.connections.lede, connectionsBody));
    pages.push(page(ctx, 'resources', null, T.resources.title, T.resources.lede, resourcesBody));
    pages.push(page(ctx, 'projects', null, T.projects.title, T.projects.lede, projectsBody));
    pages.push(page(ctx, 'contribute', null, T.contribute.title, T.contribute.lede, contributeBody));
  }
  for (const p of pages) {
    mkdirSync(join(DIST, p.path), { recursive: true });
    writeFileSync(join(DIST, p.path, 'index.html'), p.html);
  }
  writeFileSync(join(DIST, '404.html'), notFound(i18n));
  return { pages: pages.length, entries: entries.length };
}

// ---------- layout ----------
function page(ctx, key, arg, title, description, bodyFn) {
  const { lang, T, i18n, markG } = ctx;
  const path = pagePath(lang, key, arg);
  const other = lang === 'en' ? 'zh' : 'en';
  const otherPath = pagePath(other, key, arg);
  const r = (to) => rel(path, to);
  const navItems = ['home', 'catalogue', 'projects', 'resources', 'methods', 'contribute'].map((k) => {
    const current = k === key || (k === 'catalogue' && key === 'entry');
    return `<li><a href="${r(pagePath(lang, k))}"${current ? ` aria-current="${k === key ? 'page' : 'true'}"` : ''}>${esc(T.nav[k])}</a></li>`;
  }).join('');
  const sourceVisibility = ctx.projects.items.find((project) => project.repository.url === REPO_URL)?.repository.visibility;
  const sourceNote = sourceVisibility ? T.entry[sourceVisibility] : T.footer.sourceNote;
  const fullTitle = key === 'home' ? `${T.siteName} · OmniCAS` : `${title} · ${T.siteName}`;
  const html = `<!doctype html>
<html lang="${lang === 'zh' ? 'zh-Hans' : 'en'}" data-page="${key}">
<head>
<meta charset="utf-8">
<script>(function(){var p=location.pathname;if(location.protocol!=='file:'&&!/\\/$|\\.html?$/.test(p))location.replace(p+'/'+location.search+location.hash);})();</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(stripToText(fullTitle))}</title>
<meta name="description" content="${esc(stripToText(description))}">
<meta name="theme-color" content="#f4efe4">
<link rel="icon" href="${r('assets/brand/omni-cas-mark.svg')}" type="image/svg+xml">
<link rel="alternate" hreflang="${other === 'zh' ? 'zh-Hans' : 'en'}" href="${r(otherPath)}">
<link rel="alternate" hreflang="x-default" href="${r(pagePath('en', key, arg))}">
<link rel="stylesheet" href="${r('assets/styles.css')}">
<script src="${r('assets/app.js')}" defer></script>
</head>
<body>
<a class="skip-link" href="#main">${esc(T.skip)}</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="${r(pagePath(lang, 'home'))}">
      <svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${markG}</svg>
      <span class="brand-text"><span class="brand-org">OmniCAS</span><span class="brand-site">${esc(T.siteName)}</span></span>
    </a>
    <nav class="site-nav" aria-label="${esc(T.nav.label)}"><ul>${navItems}</ul></nav>
    <a class="lang-switch" id="lang-switch" href="${r(otherPath)}" hreflang="${other === 'zh' ? 'zh-Hans' : 'en'}" lang="${other === 'zh' ? 'zh-Hans' : 'en'}" aria-label="${esc(T.langSwitchLabel)}">${esc(T.langSwitch)}</a>
  </div>
</header>
<main id="main" tabindex="-1">
${bodyFn(ctx, path)}
</main>
<footer class="site-footer">
  <div class="wrap footer-inner">
    <p class="footer-about"><svg class="footer-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${markG}</svg>${esc(T.footer.about)}</p>
    <p class="footer-meta"><span>${esc(T.footer.source)}: <a href="${REPO_URL}">OmniCAS/representation-theory-conjectures</a> (${esc(sourceNote)})</span><span>${esc(T.footer.lastUpdated)}: <time datetime="${ctx.lastUpdated}">${ctx.lastUpdated}</time></span></p>
  </div>
</footer>
</body>
</html>
`;
  return { path, html };
}

// ---------- shared pieces ----------
const label = (ctx, dim, key) => ctx.taxonomy[dim][key][ctx.lang];
function badge(ctx, dim, key) {
  return `<span class="badge badge--${dim} badge--${dim}-${key}"><span class="badge-dim">${esc(ctx.T.dims[dim])}</span>${esc(label(ctx, dim, key))}</span>`;
}
const kindTag = (ctx, e) => `<span class="kind-tag kind-tag--${e.kind}">${esc(ctx.taxonomy.kind[e.kind][ctx.lang])}</span>`;
// The date an entry's status was last checked: the visible status check, or a project's checked commit date.
const checkedOn = (e) => e.statusCheck ? e.statusCheck.checkedAt : e.provenance.date;
// Open conjectures are counted apart from research questions and the project folios' local results.
const isOpenConjecture = (e) => e.kind === 'conjecture' && ['open', 'partial'].includes(e.status.research);
const topicChips = (ctx, e) => `<ul class="chips" role="list">${e.topics.map((t) => `<li class="chip">${esc(ctx.taxonomy.topics[t][ctx.lang])}</li>`).join('')}</ul>`;
const repositoryLink = (ctx, e) => e.repository ? `<p class="project-repo-link"><a href="${esc(e.repository.url)}">${esc(ctx.T.projects.repository)} ↗</a> <span class="tag">${esc(ctx.T.entry[e.repository.visibility])}</span></p>` : '';
// Historical dates belong to the problem, not to the entry update or status-check clock.
// A documented date is only an upper bound on priority; never render it as "proposed".
function historyLine(ctx, entry) {
  if (!entry.history) return '';
  const h = entry.history;
  const H = ctx.T.history;
  const value = h.precision === 'unknown' ? esc(H.unknown)
    : h.precision === 'range' ? `${h.year}–${h.endYear}`
    : `${h.precision === 'circa' ? `${esc(H.circa)} ` : ''}${h.year}`;
  return `<p class="entry-history" data-entry-history data-origin-precision="${esc(h.precision)}" data-origin-event="${esc(h.event)}"><span class="entry-context-label">${esc(H.events[h.event])}</span> <span class="origin-value" data-origin-year>${value}</span></p>`;
}
function significanceLine(ctx, entry) {
  return entry.significance ? `<p class="entry-significance" data-entry-significance><span class="entry-context-label">${esc(ctx.T.significance.short)}</span> ${rich(entry.significance.summary[ctx.lang])}</p>` : '';
}
const entryContext = (ctx, entry) => historyLine(ctx, entry) + significanceLine(ctx, entry);
// Associations come only from an explicit folio id or the same verified repository URL.
const entriesForProject = (ctx, project) => ctx.entries.filter((entry) => entry.id === project.folio || entry.repository?.url === project.repository.url);
const projectForEntry = (ctx, entry) => ctx.projects.items.find((project) => entry.id === project.folio || (entry.repository && entry.repository.url === project.repository.url));
const uniqueDocuments = (documents) => [...new Map(documents.map((document) => [document.url, document])).values()];
function documentsForEntry(ctx, entry) {
  const registered = projectForEntry(ctx, entry)?.documents || [];
  const cited = entry.sources.flatMap((source) => (source.links || []).filter((link) => /\.pdf$/i.test(new URL(link.url).pathname) || (/^(?:arxiv\.org|hexagonmath\.org)$/.test(new URL(link.url).hostname) && new URL(link.url).pathname.startsWith('/pdf/'))).map((link) => ({title: {en: source.title, zh: source.title}, sourceLabel: link.label, url: link.url, format: 'pdf'})));
  return uniqueDocuments([...registered, ...cited]);
}
function documentLinks(ctx, documents, className = 'document-links') {
  if (!documents.length) return '';
  return `<ul class="${className}" role="list">${documents.map((document) => `<li><a data-project-document="${esc(document.format)}" href="${esc(document.url)}" rel="noopener"><span class="document-format">${esc(document.format.toUpperCase())}</span> ${esc(document.title[ctx.lang])} <span aria-hidden="true">↗</span>${document.sourceLabel ? `<span class="document-source-label">${esc(document.sourceLabel)}</span>` : ''}</a></li>`).join('')}</ul>`;
}
function entryDocumentPanel(ctx, entry) {
  const documents = documentsForEntry(ctx, entry);
  return documents.length ? `<div class="entry-documents"><h2>${esc(entry.repository ? ctx.T.projects.documents : ctx.T.entry.sourceDocuments)}</h2>${documentLinks(ctx, documents)}</div>` : '';
}

// A directed edge describes the named relation, not an unstated implication.
// Evidence links retain the source's owning entry, including on the other endpoint.
function connectionCard(ctx, from, item, headingLevel = 2) {
  const { lang, T } = ctx;
  const C = T.connections;
  const endpoint = (id) => {
    const entry = ctx.entries.find((e) => e.id === id);
    return `<a class="connection-node" href="${rel(from, pagePath(lang, 'entry', id))}"><span>${esc(T.entry.folio)} ${esc(entry.folio.numeral)}</span><strong>${esc(entry.title[lang])}</strong></a>`;
  };
  const symmetric = item.direction === 'symmetric';
  const arrow = symmetric ? (item.kind === 'equivalent' ? '↔' : '—') : '→';
  const evidence = item.evidence.map((e) => {
    const entry = ctx.entries.find((x) => x.id === e.entry);
    const source = entry.sources.find((s) => s.id === e.source);
    return `<li><p class="result-sources"><a href="${rel(from, pagePath(lang, 'entry', entry.id))}#src-${esc(source.id)}">${esc(source.authors.split(/[,;]/)[0].trim())} ${esc(sourceYear(source, lang))} · ${esc(source.title)}</a></p><p>${rich(e.locator[lang])}</p></li>`;
  }).join('');
  const headingId = `connection-${item.id}-h`;
  return `<article id="connection-${esc(item.id)}" class="connection connection--${esc(item.kind)} connection--${item.direction}" aria-labelledby="${esc(headingId)}" data-relation-id="${esc(item.id)}" data-relation-kind="${esc(item.kind)}" data-relation-direction="${item.direction}" data-from="${esc(item.from)}" data-to="${esc(item.to)}">
    <div class="connection-flow">${endpoint(item.from)}<div class="connection-edge"><span class="connection-arrow" aria-hidden="true">${arrow}</span><h${headingLevel} id="${esc(headingId)}">${esc(C.kinds[item.kind])}</h${headingLevel}><span class="connection-arrow" aria-hidden="true">${arrow}</span></div>${endpoint(item.to)}</div>
    <p class="connection-direction">${esc(C.directions[item.direction])}</p>
    <p class="connection-claim">${rich(item.claim[lang])}</p>
    <div class="connection-scope"><h${headingLevel + 1}>${esc(C.scope)}</h${headingLevel + 1}><p>${rich(item.scope[lang])}</p></div>
    <div class="connection-evidence"><h${headingLevel + 1}>${esc(C.evidence)}</h${headingLevel + 1}><ol>${evidence}</ol></div>
  </article>`;
}
function progressSourceLinks(ctx, from, entry) {
  const primaryId = entry.provenance.literature?.[0]?.source || entry.sources[0].id;
  const primary = entry.sources.find((source) => source.id === primaryId);
  const statusSource = (entry.statusCheck?.sources || []).map((id) => entry.sources.find((source) => source.id === id)).filter((source) => source && source.id !== primaryId && source.links?.length).reverse().sort((a, b) => (b.year || 0) - (a.year || 0))[0];
  const direct = (source, text) => source?.links?.length ? `<li><a href="${esc(source.links[0].url)}" title="${esc(source.title)}" rel="noopener">${esc(text)} ↗</a></li>` : '';
  return `<ul class="progress-links" role="list">${direct(primary, ctx.T.catalogue.statementSource)}${direct(statusSource, ctx.T.catalogue.statusSource)}<li><a href="${rel(from, pagePath(ctx.lang, 'entry', entry.id))}#src-h">${esc(ctx.T.catalogue.allSources)} (${entry.sources.length})</a></li>${entry.repository ? `<li><a data-entry-repository href="${esc(entry.repository.url)}">${esc(ctx.T.projects.repository)} ↗</a> <span class="tag">${esc(ctx.T.entry[entry.repository.visibility])}</span></li>` : `<li class="muted">${esc(ctx.T.catalogue.noRepository)}</li>`}</ul>${documentLinks(ctx, documentsForEntry(ctx, entry), 'document-links progress-documents')}`;
}

function figure(ctx, motif, caption, cls = '') {
  return `<figure class="figure ${cls}">${figures[motif]()}<figcaption>${rich(caption)}</figcaption></figure>`;
}

// Status ledger: one row per entry, one column per dimension.
function ledger(ctx, from) {
  const { T, entries, lang } = ctx;
  const rows = entries.map((e) => `<tr>
    <th scope="row"><a href="${rel(from, pagePath(lang, 'entry', e.id))}">${esc(e.title[lang])}</a></th>
    <td>${esc(label(ctx, 'research', e.status.research))}</td>
    <td>${[...new Set(e.sources.map((s) => s.review))].map((k) => esc(ctx.taxonomy.review[k][lang])).join('<br>')}</td>
    <td>${esc(label(ctx, 'formalization', e.status.formalization))}</td>
    <td>${esc(label(ctx, 'computation', e.status.computation))}</td>
  </tr>`).join('');
  return `<div class="table-scroll" role="region" aria-label="${esc(T.home.ledgerHeading)}" tabindex="0"><table class="ledger">
  <thead><tr><th scope="col">${esc(T.entry.folio)}</th><th scope="col">${esc(T.dims.research)}</th><th scope="col">${esc(T.dims.review)}</th><th scope="col">${esc(T.dims.formalization)}</th><th scope="col">${esc(T.dims.computation)}</th></tr></thead>
  <tbody>${rows}</tbody></table></div>`;
}

const countBy = (entries, f) => entries.reduce((m, e) => (m.set(f(e), (m.get(f(e)) || 0) + 1), m), new Map());

// ---------- home ----------
function homeBody(ctx, from) {
  const { T, entries, lang, taxonomy } = ctx;
  const entryHref = (e) => rel(from, pagePath(lang, 'entry', e.id));
  const catHref = (params) => rel(from, pagePath(lang, 'catalogue')) + (params ? `?${params}` : '');
  // Research folios: the code-backed OmniCAS projects, shown as the original folio cards.
  const projects = entries.filter((e) => e.kind === 'project');
  const folios = projects.map((e) => {
    const metrics = e.metrics.items.slice(0, 2).map((m) => `<span><strong>${m.value}</strong> ${esc(m.label[lang])}</span>`).join('');
    return `<article class="folio folio--${e.figure.motif}">
      <div class="folio-spine" aria-hidden="true"><span>${esc(T.entry.folio)} ${e.folio.numeral}</span></div>
      <div class="folio-art">${figures[e.figure.motif]({ compact: true })}</div>
      <div class="folio-body">
        <p class="eyebrow">${esc(T.entry.folio)} ${e.folio.numeral} · ${e.topics.map((t) => esc(taxonomy.topics[t][lang])).join(' · ')}</p>
        <h3 class="folio-title"><a class="stretched" href="${entryHref(e)}">${esc(e.title[lang])}</a></h3>
        <p class="folio-summary">${rich(e.summary[lang])}</p>
        <p class="folio-origin">${rich(e.origin[lang])}</p>
        ${entryContext(ctx, e)}
        <div class="badges">${badge(ctx, 'research', e.status.research)}${badge(ctx, 'formalization', e.status.formalization)}</div>
        <p class="folio-metrics">${metrics}</p>
        <p class="folio-more" aria-hidden="true">${esc(T.home.readFolio)} →</p>
        ${repositoryLink(ctx, e)}
      </div>
    </article>`;
  }).join('');
  // Open conjectures and research questions: a compact index, each with its own check date.
  const card = (e) => `<li class="open-card">
      <p class="eyebrow">${esc(T.entry.folio)} ${e.folio.numeral} · ${e.topics.slice(0, 2).map((t) => esc(taxonomy.topics[t][lang])).join(' · ')}</p>
      <h3><a href="${entryHref(e)}">${esc(e.title[lang])}</a></h3>
      <p class="open-summary">${rich(e.summary[lang])}</p>
      ${entryContext(ctx, e)}
      <p class="open-meta">${badge(ctx, 'research', e.status.research)} <span class="entry-date">${esc(T.catalogue.checked)} <time datetime="${checkedOn(e)}">${checkedOn(e)}</time></span></p>
    </li>`;
  const conjectures = entries.filter((e) => e.kind === 'conjecture');
  const openConj = conjectures.filter(isOpenConjecture);
  const questions = entries.filter((e) => e.kind === 'research-question');
  const topicsUsed = new Set(entries.flatMap((e) => e.topics));
  const range = ctx.checkRange;
  return `<section class="hero">
  <div class="wrap hero-inner">
    <div class="hero-text">
      <p class="eyebrow">${esc(T.home.eyebrow)}</p>
      <h1 class="display">${esc(T.home.heading)}</h1>
      <p class="lede">${esc(T.home.lede)}</p>
      <p class="actions"><a class="button" href="${catHref('')}">${esc(T.home.ctaCatalogue)}</a><a class="button button--quiet" href="${rel(from, pagePath(lang, 'methods'))}">${esc(T.home.ctaMethods)}</a></p>
      <dl class="hero-counts">
        <div><dt>${esc(T.home.statOpen)}</dt><dd><a href="#open-h">${openConj.length}</a></dd></div>
        <div><dt>${esc(T.home.statQuestions)}</dt><dd><a href="${catHref('kind=research-question')}">${questions.length}</a></dd></div>
        <div><dt>${esc(T.home.statFolios)}</dt><dd><a href="${catHref('kind=project')}">${projects.length}</a></dd></div>
      </dl>
    </div>
    ${figure(ctx, 'lattice', T.home.heroCaption, 'hero-figure')}
  </div>
</section>
<section class="section" aria-labelledby="open-h">
  <div class="wrap">
    <header class="section-head"><h2 id="open-h">${esc(T.home.openHeading)}</h2><p>${esc(T.home.openIntro.replace('{n}', openConj.length))}</p></header>
    <ol class="open-grid" role="list">${openConj.map(card).join('')}</ol>
    ${questions.length ? `<h3 class="sub-head">${esc(T.home.questionsHeading)}</h3><p class="note">${esc(T.home.questionsIntro)}</p><ol class="open-grid" role="list">${questions.map(card).join('')}</ol>` : ''}
    <p class="section-more"><a class="button" href="${catHref('kind=conjecture')}">${esc(T.home.openCatalogue)}</a></p>
  </div>
</section>
<section class="section section--rule" aria-labelledby="folios-h">
  <div class="wrap">
    <header class="section-head"><h2 id="folios-h">${esc(T.home.foliosHeading)}</h2><p>${esc(T.home.foliosIntro)}</p></header>
    <div class="folios">${folios}</div>
  </div>
</section>
<section class="section section--rule" aria-labelledby="ledger-h">
  <div class="wrap">
    <header class="section-head"><h2 id="ledger-h">${esc(T.home.ledgerHeading)}</h2><p>${esc(T.home.ledgerIntro)} <a href="${rel(from, pagePath(lang, 'methods'))}#l-h">${esc(T.home.ledgerLink)} →</a></p></header>
    <dl class="dims">${['research', 'review', 'formalization', 'computation'].map((d, i) => `<div class="dim"><dt><span class="dim-n">${i + 1}</span>${esc(T.dims[d])}</dt><dd>${esc(T.methods.dimText[d])}</dd></div>`).join('')}</dl>
  </div>
</section>
<section class="section section--rule" aria-labelledby="cat-h">
  <div class="wrap cat-teaser">
    <div><h2 id="cat-h">${esc(T.home.catalogueHeading)}</h2><p>${esc(T.home.catalogueText)}</p><p class="note">${esc(T.home.datesNote)}</p><p><a class="button" href="${catHref('')}">${esc(T.home.openAll)}</a></p><p><a href="${rel(from, pagePath(lang, 'resources'))}">${esc(T.home.libraryLink)} →</a></p></div>
    <dl class="stats">
      <div><dt>${esc(T.home.statEntries)}</dt><dd>${entries.length}</dd></div>
      <div><dt>${esc(T.home.statTopics)}</dt><dd>${topicsUsed.size}</dd></div>
      <div><dt>${esc(T.home.statUpdated)}</dt><dd><time datetime="${ctx.lastUpdated}">${ctx.lastUpdated}</time></dd></div>
    </dl>
    ${range ? `<p class="stat-range">${esc(T.home.statChecks.replace('{n}', range.n).replace('{from}', range.from).replace('{to}', range.to))}</p>` : ''}
  </div>
</section>
<section class="section section--rule" aria-labelledby="projects-h">
  <div class="wrap"><header class="section-head"><h2 id="projects-h">${esc(T.projects.heading)}</h2><p>${esc(T.projects.teaser)}</p></header>
    <p><a class="button" href="${rel(from, pagePath(lang, 'projects'))}">${esc(T.projects.openDirectory)} →</a></p>
  </div>
</section>`;
}

function projectsBody(ctx, from) {
  const { T, lang, projects } = ctx;
  const cards = projects.items.map((project) => {
    const linked = entriesForProject(ctx, project);
    const status = linked.length ? `<div class="project-status"><h3>${esc(T.projects.progress)}</h3><ul role="list">${linked.map((entry) => `<li data-project-entry="${esc(entry.id)}"><a href="${rel(from, pagePath(lang, 'entry', entry.id))}">${esc(entry.title[lang])}</a><div class="badges">${badge(ctx, 'research', entry.status.research)}${badge(ctx, 'formalization', entry.status.formalization)}</div><p>${rich(entry.status.notes.research[lang])}</p><p class="entry-date">${esc(entry.statusCheck ? T.catalogue.checked : T.catalogue.projectChecked)} <time datetime="${checkedOn(entry)}">${checkedOn(entry)}</time></p></li>`).join('')}</ul></div>` : `<p class="project-status-note">${esc(project.repository.url === REPO_URL ? T.projects.catalogueEntries.replace('{n}', ctx.entries.length) : T.projects.noLinkedEntry)}</p>`;
    return `<article class="project-card" id="project-${esc(project.id)}">
      <h2>${esc(project.title[lang])}</h2>
      <p>${esc(project.summary[lang])}</p>
      <p class="project-identity"><a href="${esc(project.repository.url)}">${esc(project.repository.name)}</a> <span class="tag">${esc(T.entry[project.repository.visibility])}</span></p>
      ${status}
      ${project.documents?.length ? `<div class="project-documents"><h3>${esc(T.projects.documents)}</h3>${documentLinks(ctx, project.documents)}</div>` : ''}
      <p class="project-actions">${project.website ? `<a class="button" href="${esc(project.website)}">${esc(T.projects.website)} ↗</a>` : ''}<a class="button${project.website ? ' button--quiet' : ''}" href="${esc(project.repository.url)}">${esc(T.projects.repository)} ↗</a>${project.folio ? `<a href="${rel(from, pagePath(lang, 'entry', project.folio))}">${esc(T.projects.folio)} →</a>` : ''}${project.repository.url === REPO_URL ? `<a href="${rel(from, pagePath(lang, 'catalogue'))}">${esc(T.projects.allProgress)} →</a>` : ''}</p>
    </article>`;
  }).join('');
  return `<div class="wrap page"><header class="page-head"><p class="eyebrow">${esc(T.siteTagline)}</p><h1>${esc(T.projects.heading)}</h1><p class="lede">${esc(T.projects.lede)}</p></header>
    <div class="project-grid">${cards}</div>
    <p class="library-note">${esc(T.projects.access)}</p>
    <p class="muted">${esc(T.projects.checked)}: <time datetime="${projects.checkedAt}">${projects.checkedAt}</time></p>
  </div>`;
}

// ---------- catalogue ----------
function catalogueBody(ctx, from) {
  const { T, entries, lang, taxonomy } = ctx;
  const optLabel = (dim, k) => dim === 'topics' ? taxonomy.topics[k][lang] : label(ctx, dim, k);
  const option = (dim, k, n) => `<option value="${k}">${esc(optLabel(dim, k))} (${n})</option>`;
  const select = (id, name, dim, counts) => `<div class="field"><label for="${id}">${esc(T.catalogue[name])}</label><select id="${id}" name="${name}"><option value="">${esc(T.catalogue.any)}</option>${Object.keys(taxonomy[dim]).filter((k) => counts.get(k)).sort((x, y) => dim === 'topics' ? optLabel(dim, x).localeCompare(optLabel(dim, y), lang) : 0).map((k) => option(dim, k, counts.get(k))).join('')}</select></div>`;
  const topicCounts = new Map(); entries.forEach((e) => e.topics.forEach((t) => topicCounts.set(t, (topicCounts.get(t) || 0) + 1)));
  const mobileLabel = (text) => `<span class="progress-mobile-label" aria-hidden="true">${esc(text)}</span>`;
  const rows = entries.map((e) => {
    const search = [...LANGS.flatMap((l) => [e.title[l], e.summary[l], e.origin[l], e.history?.summary[l] || '', e.significance?.summary[l] || '', e.statement.intro[l], e.statement.display[l], taxonomy.kind[e.kind][l], ...Object.values(e.status.notes).map((note) => note[l]), ...(e.statusCheck?.knownCases[l] || []), ...e.coverage.notCovered[l], ...e.topics.map((t) => taxonomy.topics[t][l])]), String(e.history?.year || ''), String(e.history?.endYear || ''), ...e.sources.map((source) => `${source.authors} ${source.title}`), e.repository?.name || '', e.id].map(stripToText).join(' ').toLowerCase();
    const remaining = e.coverage.notCovered[lang];
    const knownCases = e.statusCheck?.knownCases[lang] || [];
    const progress = knownCases.length ? `<ul class="progress-cases" data-known-cases>${knownCases.map((item) => `<li>${rich(item)}</li>`).join('')}</ul><details class="scope-more"><summary>${esc(T.catalogue.assessmentAndCases)}</summary><p class="progress-note" data-progress-note>${rich(e.status.notes.research[lang])}</p></details>` : `<p class="progress-note" data-progress-note>${rich(e.status.notes.research[lang])}</p>`;
    return `<tr class="entry-row" role="row" data-entry-id="${e.id}" data-kind="${e.kind}" data-topics="${e.topics.join(' ')}" data-research="${e.status.research}" data-formalization="${e.status.formalization}" data-search="${esc(search)}">
      <th scope="row" role="rowheader" class="progress-entry"><p class="entry-kind">${kindTag(ctx, e)}</p><h2 class="entry-title"><a href="${rel(from, pagePath(lang, 'entry', e.id))}">${esc(e.title[lang])}</a></h2>${historyLine(ctx, e)}${topicChips(ctx, e)}${significanceLine(ctx, e)}</th>
      <td role="cell" class="progress-status-cell">${mobileLabel(T.catalogue.statusColumn)}<dl class="progress-status"><div><dt>${esc(T.dims.research)}</dt><dd>${esc(label(ctx, 'research', e.status.research))}</dd></div><div><dt>${esc(T.dims.formalization)}</dt><dd>${esc(label(ctx, 'formalization', e.status.formalization))}</dd></div></dl></td>
      <td role="cell" class="progress-current">${mobileLabel(T.catalogue.progressColumn)}${progress}<a class="progress-detail" href="${rel(from, pagePath(lang, 'entry', e.id))}#res-h">${esc(T.catalogue.readProgress)} →</a></td>
      <td role="cell" class="progress-remaining">${mobileLabel(T.catalogue.remainingColumn)}<p class="progress-note" data-remaining-scope>${rich(remaining[0])}</p>${remaining.length > 1 ? `<details class="scope-more"><summary>${esc(T.catalogue.moreScope.replace('{n}', remaining.length - 1))}</summary><ul>${remaining.slice(1).map((item) => `<li>${rich(item)}</li>`).join('')}</ul></details>` : ''}</td>
      <td role="cell" class="progress-evidence">${mobileLabel(T.catalogue.evidenceColumn)}<p class="entry-date"><span>${esc(e.statusCheck ? T.catalogue.checked : T.catalogue.projectChecked)}</span><time datetime="${checkedOn(e)}">${checkedOn(e)}</time></p>${progressSourceLinks(ctx, from, e)}</td>
    </tr>`;
  }).join('');
  const byDim = (dim) => [...countBy(entries, (e) => e.status[dim])].map(([k, n]) => `<li><span class="num">${n}</span> ${esc(label(ctx, dim, k))}</li>`).join('');
  const byKind = [...countBy(entries, (e) => e.kind)].map(([k, n]) => `<li><span class="num">${n}</span> ${esc(label(ctx, 'kind', k))}</li>`).join('');
  const openN = entries.filter(isOpenConjecture).length;
  return `<div class="wrap page page--progress">
  <header class="page-head">
    <p class="eyebrow">${esc(T.siteTagline)}</p>
    <h1>${esc(T.catalogue.heading)}</h1>
    <p class="lede">${esc(T.catalogue.lede)}</p>
  </header>
  <div class="catalogue catalogue--progress">
    <div class="catalogue-filters">
      <details class="panel" id="filter-panel" open>
        <summary>${esc(T.catalogue.filters)} <span class="panel-active" id="active-count" data-template="${esc(T.catalogue.active)}"></span></summary>
        <form class="filters" id="filters" role="search" aria-label="${esc(T.catalogue.filters)}" hidden>
          <div class="field field--search"><label for="q">${esc(T.catalogue.search)}</label><input id="q" name="q" type="search" autocomplete="off" placeholder="${esc(T.catalogue.searchPlaceholder)}"></div>
          ${select('f-kind', 'kind', 'kind', countBy(entries, (e) => e.kind))}
          ${select('f-topic', 'topic', 'topics', topicCounts)}
          ${select('f-research', 'research', 'research', countBy(entries, (e) => e.status.research))}
          ${select('f-formalization', 'formalization', 'formalization', countBy(entries, (e) => e.status.formalization))}
          <button type="button" class="button button--quiet" id="reset">${esc(T.catalogue.reset)}</button>
        </form>
        <noscript><p class="note">${esc(T.catalogue.noScript)}</p></noscript>
      </details>
    </div>
    <div class="catalogue-main">
      <p class="result-count" id="result-count" role="status" aria-live="polite" data-template="${esc(T.catalogue.showing)}">${esc(T.catalogue.showing.replace('{n}', entries.length).replace('{total}', entries.length))}</p>
      <div class="progress-scroll" id="entry-list" role="region" aria-label="${esc(T.catalogue.tableCaption)}" tabindex="0"><table class="progress-table" role="table"><caption>${esc(T.catalogue.tableCaption)}</caption><colgroup><col class="progress-col-entry"><col class="progress-col-status"><col class="progress-col-current"><col class="progress-col-remaining"><col class="progress-col-evidence"></colgroup><thead role="rowgroup"><tr role="row">${[T.catalogue.entryColumn, T.catalogue.statusColumn, T.catalogue.progressColumn, T.catalogue.remainingColumn, T.catalogue.evidenceColumn].map((heading) => `<th scope="col" role="columnheader">${esc(heading)}</th>`).join('')}</tr></thead><tbody role="rowgroup">${rows}</tbody></table></div>
      <div class="empty" id="empty" hidden><p><strong>${esc(T.catalogue.empty)}</strong></p><p>${esc(T.catalogue.emptyHint)}</p><button type="button" class="button" id="reset-empty">${esc(T.catalogue.reset)}</button></div>
    </div>
    <div class="catalogue-summary">
      <details class="panel" id="summary-panel" open>
        <summary id="sum-h">${esc(T.catalogue.summaryHeading)}</summary>
        <section class="summary" aria-labelledby="sum-h">
          <p class="note">${esc(T.catalogue.openCount.replace('{n}', openN))}</p>
          <div class="summary-group"><h3>${esc(T.catalogue.byKind)}</h3><ul class="stat-list" role="list">${byKind}</ul></div>
          <div class="summary-group"><h3>${esc(T.catalogue.byResearch)}</h3><ul class="stat-list" role="list">${byDim('research')}</ul></div>
          <div class="summary-group"><h3>${esc(T.catalogue.byFormalization)}</h3><ul class="stat-list" role="list">${byDim('formalization')}</ul></div>
          <p class="note">${esc(T.catalogue.datesNote)}</p>
        </section>
      </details>
    </div>
  </div>
</div>`;
}

// ---------- entry ----------
function entryBody(ctx, from, e) {
  const { T, lang, taxonomy, entries } = ctx;
  const statusRow = (dim) => `<div class="status-row"><dt>${esc(T.dims[dim])}</dt><dd>${dim === 'review' ? '' : `<span class="status-value status-value--${dim}-${e.status[dim]}">${esc(label(ctx, dim, e.status[dim]))}</span>`}<span class="status-note">${rich(e.status.notes[dim][lang])}</span></dd></div>`;
  const results = e.results.map((r) => `<li class="result result--${r.kind}">
    <p class="result-kind">${esc(T.entry.kinds[r.kind])}</p>
    <h3>${esc(r.title[lang])}</h3>
    <p>${rich(r.body[lang])}</p>
    ${r.sources?.length ? `<p class="result-sources">${r.sources.map((id) => { const s = e.sources.find((x) => x.id === id); return `<a href="#src-${id}">${esc(s.authors.split(',')[0].trim())}${s.id === 'project' && s.year !== undefined ? '' : ` ${esc(sourceYear(s, lang))}`}</a>`; }).join(' · ')}</p>` : ''}
  </li>`).join('');
  const sources = e.sources.map((s) => `<li id="src-${s.id}" class="source">
    <p class="source-cite">${esc(s.authors)}, <cite>${esc(s.title)}</cite>${s.venue ? `, ${esc(s.venue)}` : ''}, ${esc(sourceYear(s, lang))}.</p>
    <p class="source-meta"><span class="tag tag--${s.review}">${esc(taxonomy.review[s.review][lang])}</span> ${esc(s.role[lang])}</p>
    ${s.links?.length ? `<p class="source-links">${s.links.map((l) => `<a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`).join(' · ')}${s.review === 'repository' && e.repository ? ` <span class="tag">${esc(T.entry[e.repository.visibility])}</span>` : ''}</p>` : ''}
    ${s.identifier ? `<p class="source-links"><code>${esc(s.identifier)}</code> <span class="muted">(${esc(T.entry.identifierNote)})</span></p>` : ''}
  </li>`).join('');
  // Topic recommendations are navigational and carry no mathematical implication.
  const shared = (x) => x.topics.filter((t) => e.topics.includes(t)).length;
  const others = entries.filter((x) => x.id !== e.id)
    .map((x) => ({ x, score: shared(x) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || (a.x.order ?? 1e9) - (b.x.order ?? 1e9))
    .slice(0, 4)
    .map(({ x }) => `<li><a href="${rel(from, pagePath(lang, 'entry', x.id))}"><span class="muted">${esc(T.entry.folio)} ${x.folio.numeral} · ${esc(label(ctx, 'kind', x.kind))}</span> ${esc(x.title[lang])}</a></li>`).join('');
  const connections = ctx.relations.items.filter((item) => item.from === e.id || item.to === e.id);
  const connectionsBlock = connections.length ? `<section aria-labelledby="conn-h" class="block entry-connections">
        <h2 id="conn-h">${esc(T.connections.entryHeading)}</h2>
        <p class="note">${esc(T.connections.entryIntro)}</p>
        <div class="connection-list">${connections.map((item) => connectionCard(ctx, from, item, 3)).join('')}</div>
        <p class="context-checked">${esc(T.connections.checked)} <time datetime="${ctx.relations.checkedAt}">${ctx.relations.checkedAt}</time></p>
        <p class="status-link"><a href="${rel(from, pagePath(lang, 'connections'))}">${esc(T.connections.all)} →</a></p>
      </section>` : '';
  const sc = e.statusCheck;
  const srcLinks = (ids) => ids.map((id) => { const s = e.sources.find((x) => x.id === id); return `<a href="#src-${id}">${esc(s.authors.split(/[,;]/)[0].trim())} ${esc(sourceYear(s, lang))}</a>`; }).join(' · ');
  const historyBlock = e.history ? `<section aria-labelledby="hist-h" class="block history-record" data-history-record>
        <h2 id="hist-h">${esc(T.history.heading)}</h2>
        ${historyLine(ctx, e)}
        <p>${rich(e.history.summary[lang])}</p>
        ${e.history.evidence.length ? `<ol class="history-evidence">${e.history.evidence.map((item) => `<li><p class="result-sources">${srcLinks([item.source])}</p><p>${rich(item.locator[lang])}</p></li>`).join('')}</ol>` : `<p class="note">${esc(T.history.noEvidence)}</p>`}
        <p class="context-checked">${esc(T.history.checked)} <time datetime="${e.history.checkedAt}">${e.history.checkedAt}</time></p>
      </section>` : '';
  const significanceBlock = e.significance ? `<section aria-labelledby="sig-h" class="block significance-record" data-significance-record>
        <h2 id="sig-h">${esc(T.significance.heading)}</h2>
        <p>${rich(e.significance.summary[lang])}</p>
        <ol class="significance-evidence">${e.significance.evidence.map((item) => `<li data-significance-kind="${esc(item.kind)}" data-assessment="${esc(item.assessment)}"><p class="evidence-labels"><span>${esc(T.significance.kinds[item.kind])}</span> · <span>${esc(T.significance.assessments[item.assessment])}</span></p>${item.claim[lang] === e.significance.summary[lang] ? '' : `<p>${rich(item.claim[lang])}</p>`}<p class="result-sources">${srcLinks(item.sources)}</p></li>`).join('')}</ol>
        <p class="context-checked">${esc(T.significance.checked)} <time datetime="${e.significance.checkedAt}">${e.significance.checkedAt}</time></p>
        <p class="note">${esc(T.significance.boundary)} <a href="${rel(from, pagePath(lang, 'selection'))}">${esc(T.significance.methodLink)} →</a></p>
      </section>` : '';
  const checkBlock = sc ? `<section aria-labelledby="chk-h" class="block status-check">
        <h2 id="chk-h">${esc(T.entry.checkHeading)}</h2>
        <p class="status-check-date">${esc(T.entry.checkDate)} <time datetime="${sc.checkedAt}">${sc.checkedAt}</time> · ${badge(ctx, 'research', e.status.research)}</p>
        <dl class="check-list">
          <div><dt>${esc(T.entry.checkBasis)}</dt><dd>${rich(sc.basis[lang])}<p class="result-sources">${srcLinks(sc.sources)}</p></dd></div>
          <div><dt>${esc(T.entry.checkCases)}</dt><dd><ul>${sc.knownCases[lang].map((x) => `<li>${rich(x)}</li>`).join('')}</ul></dd></div>
          <div><dt>${esc(T.entry.checkScope)}</dt><dd>${rich(sc.scope[lang])}</dd></div>
          <div><dt>${esc(T.entry.checkAi)}</dt><dd>${rich(sc.ai[lang])}</dd></div>
        </dl>
        <p class="note">${esc(T.entry.checkNote)}</p>
      </section>` : '';
  return `<article class="wrap page entry entry--${e.figure.motif}">
  <nav class="breadcrumb" aria-label="${esc(T.entry.breadcrumb)}"><ol><li><a href="${rel(from, pagePath(lang, 'home'))}">${esc(T.nav.home)}</a></li><li><a href="${rel(from, pagePath(lang, 'catalogue'))}">${esc(T.nav.catalogue)}</a></li><li><span aria-current="page">${esc(T.entry.folio)} ${e.folio.numeral}</span></li></ol></nav>
  <header class="entry-head">
    <p class="eyebrow">${esc(T.entry.folio)} ${e.folio.numeral} · ${kindTag(ctx, e)}</p>
    <h1>${esc(e.title[lang])}</h1>
    <p class="lede">${rich(e.summary[lang])}</p>
    <p class="entry-origin">${rich(e.origin[lang])}</p>
    ${entryContext(ctx, e)}
    ${topicChips(ctx, e)}
    ${entryDocumentPanel(ctx, e)}
    <p class="entry-checked">${sc ? `${esc(T.entry.checkDate)} <time datetime="${sc.checkedAt}">${sc.checkedAt}</time> · ` : `${esc(T.entry.projectChecked)} <time datetime="${e.provenance.date}">${e.provenance.date}</time> · `}${esc(T.entry.updated)} <time datetime="${e.updatedAt}">${e.updatedAt}</time></p>
  </header>
  <nav class="entry-jump" aria-label="${esc(T.entry.onThisPage)}"><span>${esc(T.entry.onThisPage)}</span><ul role="list">${[['st-h', 'statement'], ...(e.history ? [['hist-h', 'historyShort']] : []), ...(e.significance ? [['sig-h', 'significanceShort']] : []), ...(connections.length ? [['conn-h', 'connectionsShort']] : []), ...(sc ? [['chk-h', 'checkShort']] : []), ['res-h', 'results'], ['cov-h', 'coverage'], ['src-h', 'sources']].map(([id, text]) => `<li><a href="#${id}">${esc(T.entry[text])}</a></li>`).join('')}</ul></nav>
  <div class="entry-grid">
    <div class="entry-content">
      <section aria-labelledby="st-h" class="block">
        <h2 id="st-h">${esc(T.entry.statement)}</h2>
        <div class="statement">
          ${e.statement.label ? `<p class="statement-label">${esc(e.statement.label[lang])}</p>` : ''}
          <p>${rich(e.statement.intro[lang])}</p>
          <div class="display-math">${rich(e.statement.display[lang])}</div>
          ${e.statement.after ? `<p>${rich(e.statement.after[lang])}</p>` : ''}
        </div>
      </section>
      ${historyBlock}
      ${significanceBlock}
      ${connectionsBlock}
      ${checkBlock}
      <section aria-labelledby="bg-h" class="block">
        <h2 id="bg-h">${esc(T.entry.background)}</h2>
        ${e.background[lang].map((p) => `<p>${rich(p)}</p>`).join('')}
      </section>
      <section aria-labelledby="res-h" class="block">
        <h2 id="res-h">${esc(T.entry.results)}</h2>
        <ol class="results" role="list">${results}</ol>
      </section>
      <section aria-labelledby="cov-h" class="block">
        <h2 id="cov-h">${esc(T.entry.coverage)}</h2>
        <div class="coverage">
          <div class="coverage-col coverage-col--yes"><h3>${esc(T.entry.covered)}</h3><ul>${e.coverage.covered[lang].map((x) => `<li>${rich(x)}</li>`).join('')}</ul></div>
          <div class="coverage-col coverage-col--no"><h3>${esc(T.entry.notCovered)}</h3><ul>${e.coverage.notCovered[lang].map((x) => `<li>${rich(x)}</li>`).join('')}</ul></div>
        </div>
      </section>
      ${e.metrics.items.length ? `<section aria-labelledby="met-h" class="block">
        <h2 id="met-h">${esc(T.entry.metrics)}</h2>
        <dl class="metrics">${e.metrics.items.map((m) => `<div><dt>${esc(m.label[lang])}</dt><dd>${m.value}</dd></div>`).join('')}</dl>
        <p class="note">${rich(e.metrics.note[lang])}</p>
      </section>` : ''}
      <section aria-labelledby="att-h" class="block">
        <h2 id="att-h">${esc(T.entry.attribution)}</h2>
        <p>${rich(e.attribution[lang])}</p>
      </section>
      <section aria-labelledby="src-h" class="block">
        <h2 id="src-h">${esc(T.entry.sources)}</h2>
        <ol class="sources" role="list">${sources}</ol>
      </section>
    </div>
    <aside class="entry-aside">
      <section class="status-card" aria-labelledby="sg-h">
        <h2 id="sg-h">${esc(T.entry.statusHeading)}</h2>
        <dl>${['research', 'review', 'formalization', 'computation'].map(statusRow).join('')}</dl>
        <p class="status-link"><a href="${rel(from, pagePath(lang, 'methods'))}">${esc(T.entry.methodsLink)} →</a></p>
      </section>
      ${figure(ctx, e.figure.motif, e.figure.caption[lang], 'entry-figure')}
      ${renderProvenance(e, { lang, text: T.entry, esc })}
    </aside>
  </div>
  <nav class="entry-foot" aria-label="${esc(T.entry.otherEntries)}">
    <p><a href="${rel(from, pagePath(lang, 'catalogue'))}">← ${esc(T.entry.back)}</a></p>
    ${others ? `<div><h2>${esc(T.entry.otherEntries)}</h2><p class="note">${esc(T.entry.sharedTopicsNote)}</p><ul>${others}</ul><p class="status-link"><a href="${rel(from, pagePath(lang, 'catalogue'))}">${esc(T.entry.allEntries)} →</a></p></div>` : ''}
  </nav>
</article>`;
}

// ---------- methods ----------
function methodsBody(ctx, from) {
  const { T, taxonomy, lang } = ctx;
  const vocabName = (dim) => ({ research: T.methods.vocabResearch, formalization: T.methods.vocabFormalization, kind: T.methods.vocabKind })[dim];
  const vocab = (dim) => `<div class="table-scroll" role="region" aria-label="${esc(vocabName(dim))}" tabindex="0"><table class="vocab"><caption>${esc(vocabName(dim))}</caption><tbody>${Object.entries(taxonomy[dim]).map(([k, v]) => `<tr><th scope="row"><span class="status-value status-value--${dim}-${k}">${esc(v[lang])}</span></th><td>${esc(v.definition[lang])}</td></tr>`).join('')}</tbody></table></div>`;
  return `<div class="wrap page prose-page">
  <header class="page-head"><p class="eyebrow">${esc(T.siteTagline)}</p><h1>${esc(T.methods.heading)}</h1><p class="lede">${esc(T.methods.lede)}</p><p class="method-crosslink">${esc(T.methods.selectionText)} <a href="${rel(from, pagePath(lang, 'selection'))}">${esc(T.methods.selectionLink)} →</a></p></header>
  <section class="block" aria-labelledby="d-h"><h2 id="d-h">${esc(T.methods.dimsHeading)}</h2>
    <dl class="dims dims--long">${['research', 'review', 'formalization', 'computation'].map((d, i) => `<div class="dim"><dt><span class="dim-n">${i + 1}</span>${esc(T.dims[d])}</dt><dd>${esc(T.methods.dimText[d])}</dd></div>`).join('')}</dl>
  </section>
  <section class="block" aria-labelledby="c-h"><h2 id="c-h">${esc(T.methods.certHeading)}</h2>${T.methods.certParas.map((p) => `<p>${esc(p)}</p>`).join('')}</section>
  <section class="block" aria-labelledby="v-h"><h2 id="v-h">${esc(T.methods.vocabHeading)}</h2>${vocab('kind')}${vocab('research')}${vocab('formalization')}</section>
  <section class="block" aria-labelledby="dt-h"><h2 id="dt-h">${esc(T.methods.datesHeading)}</h2>${T.methods.datesParas.map((p) => `<p>${esc(p)}</p>`).join('')}</section>
  <section class="block" aria-labelledby="l-h"><h2 id="l-h">${esc(T.home.ledgerHeading)}</h2>${ledger(ctx, from)}</section>
  <section class="block" aria-labelledby="f-h"><h2 id="f-h">${esc(T.methods.figuresHeading)}</h2><p>${esc(T.methods.figuresText)}</p></section>
  <section class="block" aria-labelledby="a-h"><h2 id="a-h">${esc(T.methods.attributionHeading)}</h2><p>${esc(T.methods.attributionText)}</p></section>
</div>`;
}

// ---------- question selection and mathematical taste ----------
function selectionBody(ctx, from) {
  const { T, lang, researchTaste } = ctx;
  const S = T.selection;
  return `<div class="wrap page prose-page selection-page">
  <header class="page-head"><p class="eyebrow">${esc(T.siteTagline)}</p><h1>${esc(S.heading)}</h1><p class="lede">${esc(S.lede)}</p><p class="note">${esc(S.checked)} <time datetime="${researchTaste.checkedAt}">${researchTaste.checkedAt}</time></p></header>
  <p class="selection-intro">${rich(researchTaste.intro[lang])}</p>
  <aside class="selection-boundary" aria-label="${esc(S.boundaryLabel)}"><p>${esc(S.noScore)}</p><p>${esc(S.unknown)}</p></aside>
  <p class="method-crosslink">${esc(T.connections.selectionIntro)} <a href="${rel(from, pagePath(lang, 'connections'))}">${esc(T.connections.title)} →</a></p>
  <section class="block" aria-labelledby="selection-dimensions-h"><h2 id="selection-dimensions-h">${esc(S.dimensionsHeading)}</h2>
    <div class="selection-dimensions">${researchTaste.dimensions.map((dimension) => `<section class="selection-dimension" aria-labelledby="dimension-${esc(dimension.id)}"><h3 id="dimension-${esc(dimension.id)}">${esc(dimension.title[lang])}</h3><p class="selection-question">${rich(dimension.question[lang])}</p><h4>${esc(S.signals)}</h4><ul>${dimension.signals[lang].map((signal) => `<li>${rich(signal)}</li>`).join('')}</ul><p class="selection-caution"><span class="entry-context-label">${esc(S.caution)}</span> ${rich(dimension.caution[lang])}</p></section>`).join('')}</div>
  </section>
  <section class="block" aria-labelledby="selection-protocol-h"><h2 id="selection-protocol-h">${esc(S.protocolHeading)}</h2><ol class="steps">${researchTaste.protocol[lang].map((step) => `<li>${rich(step)}</li>`).join('')}</ol></section>
  <section class="block" aria-labelledby="selection-sources-h"><h2 id="selection-sources-h">${esc(S.sourcesHeading)}</h2><p>${esc(S.sourcesIntro)}</p><p class="note">${esc(S.sourcesDateNote)}</p>
    <ol class="selection-sources">${researchTaste.sources.map((source) => `<li id="selection-source-${esc(source.id)}"><h3><a href="${esc(source.url)}" rel="noopener">${esc(source.title)} ↗</a> <span class="source-year">${esc(sourceYear(source, lang))}</span></h3><dl><div><dt>${esc(S.focus)}</dt><dd>${rich(source.focus[lang])}</dd></div><div><dt>${esc(S.limit)}</dt><dd>${rich(source.limit[lang])}</dd></div>${source.inspection ? `<div><dt>${esc(S.inspectedVersion)}</dt><dd><a href="${esc(source.inspection.url)}" rel="noopener">${esc(source.inspection.version)} ↗</a></dd></div><div><dt>${esc(S.sourceChecked)}</dt><dd><time datetime="${source.inspection.checkedAt}">${source.inspection.checkedAt}</time></dd></div><div><dt>${esc(S.locator)}</dt><dd>${rich(source.inspection.locator[lang])}</dd></div>` : ''}</dl>${source.inspection ? '' : `<p class="note source-inspection-unknown">${esc(S.inspectionUnknown)}</p>`}</li>`).join('')}</ol>
  </section>
  <p class="selection-return"><a href="${rel(from, pagePath(lang, 'catalogue'))}">${esc(T.resources.catalogue)} →</a> <a href="${rel(from, pagePath(lang, 'methods'))}">${esc(T.resources.methods)} →</a></p>
</div>`;
}

// ---------- source-backed relations ----------
function connectionsBody(ctx, from) {
  const { T, lang, relations } = ctx;
  const C = T.connections;
  return `<div class="wrap page connections-page">
  <header class="page-head"><p class="eyebrow">${esc(T.siteTagline)}</p><h1>${esc(C.heading)}</h1><p class="lede">${esc(C.lede)}</p><p class="note">${esc(C.checked)} <time datetime="${relations.checkedAt}">${relations.checkedAt}</time></p></header>
  <aside class="connections-key" aria-label="${esc(C.keyHeading)}"><h2>${esc(C.keyHeading)}</h2><p>${esc(C.keyText)}</p><p>${esc(C.keyDirection)}</p></aside>
  <div class="connection-list">${relations.items.length ? relations.items.map((item) => connectionCard(ctx, from, item)).join('') : `<p class="note">${esc(C.empty)}</p>`}</div>
  <p class="selection-return"><a href="${rel(from, pagePath(lang, 'selection'))}">${esc(T.resources.selection)} →</a><a href="${rel(from, pagePath(lang, 'catalogue'))}">${esc(T.resources.catalogue)} →</a></p>
</div>`;
}

// ---------- research library ----------
function resourcesBody(ctx, from) {
  const { T, lang, channels } = ctx;
  const R = T.resources;
  const group = (key, heading, intro) => `<section class="library-group" aria-labelledby="${key}-h">
    <header class="section-head"><h2 id="${key}-h">${esc(heading)}</h2><p>${esc(intro)}</p></header>
    <div class="channel-grid">${channels.items.filter((c) => c.group === key).map((c) => `<article class="channel" id="channel-${c.id}">
      <p class="eyebrow">${esc(c.focus[lang])}</p>
      <h3>${esc(c.title[lang])}</h3>
      <p>${esc(c.summary[lang])}</p>
      <dl class="channel-notes"><div><dt>${esc(R.use)}</dt><dd>${esc(c.use[lang])}</dd></div><div><dt>${esc(R.limit)}</dt><dd>${esc(c.limit[lang])}</dd></div></dl>
      ${renderChannelInspection(c, { lang, labels: R, esc })}
      <ul class="channel-links" role="list">${c.links.map((l) => `<li><a href="${esc(l.url)}" rel="noopener">${esc(l.label)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>
    </article>`).join('')}</div>
  </section>`;
  return `<div class="wrap page library-page">
    <header class="page-head"><p class="eyebrow">${esc(T.siteTagline)}</p><h1>${esc(R.heading)}</h1><p class="lede">${esc(R.lede)}</p><p class="method-crosslink"><a href="${rel(from, pagePath(lang, 'selection'))}">${esc(R.selection)} →</a></p><p class="method-crosslink"><a href="${rel(from, pagePath(lang, 'connections'))}">${esc(T.connections.title)} →</a></p><p class="note">${esc(R.updated)} <time datetime="${channels.updatedAt}">${esc(channels.updatedAt)}</time></p></header>
    <section class="reading-route" aria-labelledby="route-h"><h2 id="route-h">${esc(R.pathHeading)}</h2><ol>${R.steps.map((s, i) => `<li><span class="route-number" aria-hidden="true">0${i + 1}</span><h3>${esc(s.title)}</h3><p>${esc(s.body)}</p></li>`).join('')}</ol></section>
    ${ctx.projects.items.some((project) => project.documents?.length) ? `<section class="library-group project-paper-library" aria-labelledby="project-papers-h"><header class="section-head"><h2 id="project-papers-h">${esc(T.projects.documents)}</h2><p>${esc(T.projects.documentsIntro)}</p></header><div class="channel-grid">${ctx.projects.items.filter((project) => project.documents?.length).map((project) => `<article class="channel"><h3><a href="${rel(from, pagePath(lang, 'projects'))}#project-${esc(project.id)}">${esc(project.title[lang])}</a></h3>${documentLinks(ctx, project.documents)}</article>`).join('')}</div></section>` : ''}
    ${group('original', R.originalHeading, R.originalIntro)}
    ${group('followup', R.followupHeading, R.followupIntro)}
    <aside class="library-note"><p>${esc(R.boundary)}</p><p><a href="${rel(from, pagePath(lang, 'catalogue'))}">${esc(R.catalogue)} →</a> <a href="${rel(from, pagePath(lang, 'methods'))}">${esc(R.methods)} →</a> <a href="${rel(from, pagePath(lang, 'selection'))}">${esc(R.selection)} →</a></p></aside>
  </div>`;
}

// ---------- contribute ----------
function contributeBody(ctx) {
  const { T, template } = ctx;
  const C = T.contribute;
  const links = [
    ['entries', `${REPO_URL}/tree/main/content/entries`],
    ['template', `${REPO_URL}/blob/main/content/templates/entry.template.json`],
    ['schema', `${REPO_URL}/blob/main/content/schema/entry.schema.json`],
    ['taxonomy', `${REPO_URL}/blob/main/content/taxonomy.json`],
    ['guide', `${REPO_URL}/blob/main/docs/content-guide.md`],
  ].map(([k, u]) => `<li><a href="${u}" rel="noopener">${esc(C.links[k])}</a></li>`).join('');
  const sample = { id: template.id, updatedAt: template.updatedAt, title: template.title, history: template.history, significance: template.significance, topics: template.topics, status: { research: template.status.research, formalization: template.status.formalization, computation: template.status.computation, notes: { research: template.status.notes.research, '…': '…' } }, statement: template.statement, '…': '…' };
  return `<div class="wrap page prose-page">
  <header class="page-head"><p class="eyebrow">${esc(T.siteTagline)}</p><h1>${esc(C.heading)}</h1><p class="lede">${esc(C.lede)}</p></header>
  <section class="block" aria-labelledby="r-h"><h2 id="r-h">${esc(C.repoHeading)}</h2>
    <p>${esc(C.repoText).replace('{repo}', `<a href="${REPO_URL}" rel="noopener">OmniCAS/representation-theory-conjectures</a>`)}</p>
    <ul class="link-list">${links}</ul>
  </section>
  <section class="block" aria-labelledby="s-h"><h2 id="s-h">${esc(C.stepsHeading)}</h2><ol class="steps">${C.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>
  <section class="block" aria-labelledby="u-h"><h2 id="u-h">${esc(C.updateHeading)}</h2><p>${esc(C.updateText)}</p></section>
  <section class="block" aria-labelledby="ru-h"><h2 id="ru-h">${esc(C.rulesHeading)}</h2><ul>${C.rules.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>
  <section class="block" aria-labelledby="fm-h"><h2 id="fm-h">${esc(C.formatHeading)}</h2><p>${esc(C.formatText)}</p>
    <pre class="code" tabindex="0"><code>${esc(JSON.stringify(sample, null, 2))}</code></pre>
    <p><code>npm run check</code></p>
  </section>
</div>`;
}

// A standalone 404 page: its depth is unknown, so it links nowhere relative and
// only offers the way back the browser already knows.
function notFound(i18n) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(i18n.en.notFound)}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4efe4;color:#1b2a23;font:1.1rem/1.6 "Iowan Old Style",Palatino,Georgia,serif}main{max-width:32rem;padding:2rem;text-align:center}h1{font-weight:500}button{font:inherit;padding:.5rem 1rem;border:1px solid #1f4d3a;background:transparent;color:#1f4d3a;cursor:pointer}button:focus-visible{outline:3px solid #9a5527;outline-offset:2px}</style></head>
<body><main><h1>404 · ${esc(i18n.en.notFound)}</h1><p lang="zh-Hans">${esc(i18n.zh.notFound)}</p><p><button type="button" onclick="history.back()">←</button></p></main></body></html>
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t0 = Date.now();
  const { pages, entries } = build();
  console.log(`Built ${pages} pages (${entries} entries × 2 languages + index pages) into dist/ in ${Date.now() - t0} ms`);
}
