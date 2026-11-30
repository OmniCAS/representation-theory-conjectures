// Loads and validates everything under content/. Shared by build and check.
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { validateEntry, validateResearchTaste, validateRelations } from './validate.mjs';

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

export function loadContent(root) {
  const dir = join(root, 'content');
  const taxonomy = readJson(join(dir, 'taxonomy.json'));
  const schema = readJson(join(dir, 'schema', 'entry.schema.json'));
  const i18n = { en: readJson(join(dir, 'i18n', 'en.json')), zh: readJson(join(dir, 'i18n', 'zh.json')) };
  const errors = [];
  const researchTaste = readJson(join(dir, 'research-taste.json'));
  const tasteSchema = readJson(join(dir, 'schema', 'research-taste.schema.json'));
  for (const err of validateResearchTaste(researchTaste, tasteSchema)) errors.push(`content/research-taste.json ${err}`);
  const projects = readJson(join(dir, 'projects.json'));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(projects.checkedAt)) errors.push('content/projects.json: invalid checkedAt');
  if (!Array.isArray(projects.items) || !projects.items.length) errors.push('content/projects.json: items must be nonempty');
  const projectIds = new Set();
  const projectRepos = new Set();
  for (const project of Array.isArray(projects.items) ? projects.items : []) {
    const at = `content/projects.json ${project.id}`;
    if (typeof project.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.id) || projectIds.has(project.id)) errors.push(`${at}: invalid or duplicate id`);
    projectIds.add(project.id);
    for (const field of ['title', 'summary']) for (const lang of ['en', 'zh']) {
      if (typeof project[field]?.[lang] !== 'string' || !project[field][lang].trim()) errors.push(`${at}: missing ${field}.${lang}`);
    }
    const repo = project.repository;
    if (!repo || !/^OmniCAS\/[A-Za-z0-9_.-]+$/.test(repo.name) || repo.url !== `https://github.com/${repo.name}` || !['private', 'public'].includes(repo.visibility)) errors.push(`${at}: invalid repository identity`);
    if (projectRepos.has(repo?.name)) errors.push(`${at}: duplicate repository`);
    projectRepos.add(repo?.name);
    if (Object.hasOwn(project, 'website')) try {
      const url = new URL(project.website);
      if (url.protocol !== 'https:' || !url.hostname.endsWith('.lookeng.cn') || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error();
    } catch { errors.push(`${at}: an optional website must be an English HTTPS root URL on lookeng.cn`); }
    if (Object.hasOwn(project, 'documents')) {
      if (!Array.isArray(project.documents)) errors.push(`${at}: documents must be an array`);
      const documentUrls = new Set();
      for (const document of Array.isArray(project.documents) ? project.documents : []) {
        for (const lang of ['en', 'zh']) if (typeof document.title?.[lang] !== 'string' || !document.title[lang].trim()) errors.push(`${at}: document missing title.${lang}`);
        try {
          const url = new URL(document.url);
          if (url.protocol !== 'https:' || url.username || url.password || !url.pathname.toLowerCase().endsWith('.pdf') || document.format !== 'pdf') throw new Error();
        } catch { errors.push(`${at}: a PDF document needs format pdf and a real HTTPS PDF URL`); }
        if (documentUrls.has(document.url)) errors.push(`${at}: duplicate PDF document`);
        documentUrls.add(document.url);
      }
    }
  }
  const channels = readJson(join(dir, 'channels.json'));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(channels.checkedAt)) errors.push('content/channels.json: invalid checkedAt');
  if (!Array.isArray(channels.items) || !channels.items.length) errors.push('content/channels.json: items must be a nonempty array');
  const channelIds = new Set();
  for (const channel of Array.isArray(channels.items) ? channels.items : []) {
    const at = `content/channels.json ${channel.id}`;
    if (typeof channel.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(channel.id) || channelIds.has(channel.id)) errors.push(`${at}: invalid or duplicate id`);
    channelIds.add(channel.id);
    if (!['original', 'followup'].includes(channel.group)) errors.push(`${at}: invalid group`);
    for (const field of ['title', 'focus', 'summary', 'use', 'limit']) {
      for (const lang of ['en', 'zh']) if (typeof channel[field]?.[lang] !== 'string' || !channel[field][lang].trim()) errors.push(`${at}: missing ${field}.${lang}`);
    }
    if (!Array.isArray(channel.links) || !channel.links.length) errors.push(`${at}: missing links`);
    for (const link of Array.isArray(channel.links) ? channel.links : []) {
      try {
        const url = new URL(link.url);
        if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
      } catch { errors.push(`${at}: invalid HTTPS link`); }
      if (typeof link.label !== 'string' || !link.label.trim()) errors.push(`${at}: missing link label`);
    }
  }
  const entries = [];
  for (const file of readdirSync(join(dir, 'entries')).filter((f) => f.endsWith('.json')).sort()) {
    let entry;
    try { entry = readJson(join(dir, 'entries', file)); } catch (e) { errors.push(`content/entries/${file}: invalid JSON (${e.message})`); continue; }
    for (const err of validateEntry(entry, { schema, taxonomy, fileId: basename(file, '.json') })) errors.push(`content/entries/${file} ${err}`);
    entries.push(entry);
  }
  const template = readJson(join(dir, 'templates', 'entry.template.json'));
  for (const err of validateEntry(template, { schema, taxonomy })) errors.push(`content/templates/entry.template.json ${err}`);
  const relations = readJson(join(dir, 'relations.json'));
  const relationsSchema = readJson(join(dir, 'schema', 'relations.schema.json'));
  for (const err of validateRelations(relations, relationsSchema, entries)) errors.push(`content/relations.json ${err}`);
  const numerals = new Map();
  for (const project of Array.isArray(projects.items) ? projects.items : []) {
    const entry = entries.find((e) => e.id === project.folio);
    if (project.folio && (!entry || entry.repository?.name !== project.repository?.name)) errors.push(`content/projects.json ${project.id}: folio must match its project repository`);
  }
  for (const e of entries) {
    if (numerals.has(e.folio.numeral)) errors.push(`content/entries/${e.id}.json: folio numeral ${e.folio.numeral} is also used by ${numerals.get(e.folio.numeral)}`);
    numerals.set(e.folio.numeral, e.id);
  }
  checkI18n(i18n.en, i18n.zh, '', errors);
  entries.sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || a.id.localeCompare(b.id));
  return { taxonomy, schema, i18n, entries, template, channels, projects, researchTaste, relations, errors };
}

// Both languages must have the same keys (and the same list lengths).
function checkI18n(a, b, path, errors) {
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) errors.push(`content/i18n: "${path}" differs in length between en and zh`);
    else a.forEach((value, i) => checkI18n(value, b[i], `${path}${i}.`, errors));
    return;
  }
  if (typeof a === 'object' && a && typeof b === 'object' && b) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (!(k in a)) errors.push(`content/i18n/en.json: missing "${path}${k}"`);
      else if (!(k in b)) errors.push(`content/i18n/zh.json: missing "${path}${k}"`);
      else checkI18n(a[k], b[k], `${path}${k}.`, errors);
    }
  }
}
