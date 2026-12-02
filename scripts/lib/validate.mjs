// Validates content against content/schema/entry.schema.json (the subset of JSON Schema it uses:
// type, required, properties, additionalProperties:false, enum, pattern, minItems, minLength,
// minimum, items, boolean schemas, if/then/else, $ref to #/$defs) and then checks what a schema cannot: taxonomy keys,
// source references, HTML allowed in rich strings, and that every formula compiles.
import { mathml } from './math.mjs';

function typeOf(v) {
  if (Array.isArray(v)) return 'array';
  if (v === null) return 'null';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
}

export function validateSchema(value, schema, root = schema, path = '$', errors = []) {
  if (schema === true) return errors;
  if (schema === false) { errors.push(`${path}: not applicable in this provenance format`); return errors; }
  if (schema.if) {
    const branch = validateSchema(value, schema.if, root, path, []).length ? schema.else : schema.then;
    if (branch) validateSchema(value, branch, root, path, errors);
  }
  if (schema.$ref) {
    const ref = schema.$ref.replace(/^#\//, '').split('/');
    let target = root; for (const k of ref) target = target[k];
    return validateSchema(value, target, root, path, errors);
  }
  if (schema.type) {
    const t = typeOf(value);
    const ok = schema.type === t || (schema.type === 'number' && t === 'integer');
    if (!ok) { errors.push(`${path}: expected ${schema.type}, got ${t}`); return errors; }
  }
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${path}: ${JSON.stringify(value)} is not one of ${schema.enum.join(', ')}`);
  if (typeof value === 'string') {
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${path}: "${value}" does not match ${schema.pattern}`);
    if (schema.minLength && value.length < schema.minLength) errors.push(`${path}: empty string`);
  }
  if (typeof value === 'number' && schema.minimum !== undefined && value < schema.minimum) errors.push(`${path}: below ${schema.minimum}`);
  if (Array.isArray(value)) {
    if (schema.minItems && value.length < schema.minItems) errors.push(`${path}: needs at least ${schema.minItems} item(s)`);
    if (schema.items) value.forEach((v, i) => validateSchema(v, schema.items, root, `${path}[${i}]`, errors));
  }
  if (typeOf(value) === 'object') {
    for (const k of schema.required || []) if (!(k in value)) errors.push(`${path}: missing "${k}"`);
    for (const [k, v] of Object.entries(value)) {
      if (schema.properties && Object.hasOwn(schema.properties, k)) validateSchema(v, schema.properties[k], root, `${path}.${k}`, errors);
      else if (schema.additionalProperties === false) errors.push(`${path}: unknown field "${k}"`);
    }
  }
  return errors;
}

const ALLOWED_TAGS = new Set(['em', 'strong', 'a', 'code', 'br', 'sub', 'sup']);

function checkRich(str, path, errors) {
  const noMath = str.replace(/\$\$[\s\S]+?\$\$/g, '').replace(/\$(?:\\\$|[^$])+?\$/g, '');
  if (noMath.includes('$')) errors.push(`${path}: unbalanced $ in "${str.slice(0, 60)}…"`);
  for (const m of noMath.matchAll(/<\/?([a-zA-Z0-9]+)([^>]*)>/g)) {
    if (!ALLOWED_TAGS.has(m[1].toLowerCase())) errors.push(`${path}: tag <${m[1]}> is not allowed`);
    if (/\son\w+=/i.test(m[2]) || /javascript:/i.test(m[2])) errors.push(`${path}: scripting attribute not allowed`);
  }
  for (const m of str.matchAll(/\$\$([\s\S]+?)\$\$|\$((?:\\\$|[^$])+?)\$/g)) {
    try { mathml(m[1] ?? m[2]); } catch (e) { errors.push(`${path}: formula "${m[1] ?? m[2]}": ${e.message}`); }
  }
}

function walkStrings(value, path, fn) {
  if (typeof value === 'string') fn(value, path);
  else if (Array.isArray(value)) value.forEach((v, i) => walkStrings(v, `${path}[${i}]`, fn));
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walkStrings(v, `${path}.${k}`, fn);
}

export function validateEntry(entry, { schema, taxonomy, fileId }) {
  const errors = validateSchema(entry, schema);
  if (errors.length) return errors;
  if (fileId && entry.id !== fileId) errors.push(`$.id: "${entry.id}" must equal the file name "${fileId}"`);
  for (const t of entry.topics) if (!taxonomy.topics[t]) errors.push(`$.topics: unknown topic "${t}" (add it to content/taxonomy.json)`);
  for (const dim of ['research', 'formalization', 'computation']) {
    if (!taxonomy[dim][entry.status[dim]]) errors.push(`$.status.${dim}: unknown value "${entry.status[dim]}"`);
  }
  const sourceIds = new Set();
  for (const s of entry.sources) {
    if (sourceIds.has(s.id)) errors.push(`$.sources: duplicate id "${s.id}"`);
    sourceIds.add(s.id);
    if (!taxonomy.review[s.review]) errors.push(`$.sources.${s.id}.review: unknown value "${s.review}"`);
    if (!s.links?.length && !s.identifier) errors.push(`$.sources.${s.id}: give links or an identifier`);
    for (const link of s.links || []) {
      try {
        const url = new URL(link.url);
        if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) throw new Error();
        if (fileId && (url.hostname === 'example.invalid' || url.hostname.endsWith('.example.invalid'))) errors.push(`$.sources.${s.id}: replace the template URL with a checked source`);
      } catch { errors.push(`$.sources.${s.id}: links must be absolute HTTPS URLs without credentials`); }
    }
  }
  entry.results.forEach((r, i) => (r.sources || []).forEach((id) => {
    if (!sourceIds.has(id)) errors.push(`$.results[${i}].sources: unknown source "${id}"`);
  }));
  const dateFields = [['$.updatedAt', entry.updatedAt], ['$.provenance.date', entry.provenance.date]];
  // A publication year is not automatically a proposal year. Unknown dates carry
  // no numeric stand-in, while a documented date is a historical bound only.
  const history = entry.history;
  dateFields.push(['$.history.checkedAt', history.checkedAt], ['$.significance.checkedAt', entry.significance.checkedAt]);
  const checkedYear = Number(history.checkedAt.slice(0, 4));
  if (history.precision === 'unknown') {
    if (history.event !== 'unknown' || Object.hasOwn(history, 'year') || Object.hasOwn(history, 'endYear')) errors.push('$.history: an unknown origin has event unknown and no numeric year');
  } else {
    if (history.event === 'unknown' || !Number.isInteger(history.year)) errors.push('$.history: a dated origin needs an event and a year');
    if (!history.evidence.length) errors.push('$.history.evidence: a dated origin needs a source and locator');
    if (history.precision === 'range') {
      if (!Number.isInteger(history.endYear) || history.endYear <= history.year) errors.push('$.history: a range needs endYear greater than year');
    } else if (Object.hasOwn(history, 'endYear')) errors.push('$.history.endYear: use only with range precision');
    if (history.year > checkedYear || history.endYear > checkedYear) errors.push('$.history: an origin year cannot be later than its check');
  }
  for (const [i, evidence] of history.evidence.entries()) {
    if (!sourceIds.has(evidence.source)) errors.push(`$.history.evidence[${i}].source: unknown source "${evidence.source}"`);
    else if (!entry.sources.find((source) => source.id === evidence.source)?.links?.length) errors.push(`$.history.evidence[${i}]: historical evidence needs a linked source`);
  }
  for (const [i, evidence] of entry.significance.evidence.entries()) {
    for (const id of evidence.sources) if (!sourceIds.has(id)) errors.push(`$.significance.evidence[${i}].sources: unknown source "${id}"`);
    if (new Set(evidence.sources).size !== evidence.sources.length) errors.push(`$.significance.evidence[${i}].sources: duplicate source`);
  }
  for (const key of ['history', 'significance']) if (entry[key].checkedAt > entry.updatedAt) errors.push(`$.${key}.checkedAt: later than updatedAt`);
  if (entry.repository) {
    if (entry.repository.url !== `https://github.com/${entry.repository.name}`) errors.push('$.repository: url must match its owner/name');
    for (const file of entry.provenance.files) {
      if (/^(?:\/|[A-Za-z]:|\\)/.test(file) || file.split(/[\\/]/).includes('..')) errors.push('$.provenance.files: use paths inside the project repository');
    }
  }
  for (const [i, item] of (entry.provenance.literature || []).entries()) {
    const source = entry.sources.find((s) => s.id === item.source);
    if (!source) errors.push(`$.provenance.literature[${i}].source: unknown source "${item.source}"`);
    else if (!source.links?.length) errors.push(`$.provenance.literature[${i}]: the cited literature needs a checked HTTPS link`);
    else if (source.review === 'repository') errors.push(`$.provenance.literature[${i}]: cite the original literature, not a repository`);
    dateFields.push([`$.provenance.literature[${i}].statusCheckedAt`, item.statusCheckedAt]);
    if (item.statusCheckedAt > entry.updatedAt) errors.push(`$.provenance.literature[${i}].statusCheckedAt: later than updatedAt`);
  }
  // Entry kind: only a code-backed OmniCAS folio is a "project"; every other entry carries a
  // visible status check. These rules keep structure consistent; they cannot certify that a
  // problem is open or that no AI-produced proof exists.
  if (taxonomy.kind && !taxonomy.kind[entry.kind]) errors.push(`$.kind: unknown value "${entry.kind}"`);
  if (entry.kind === 'project' && !entry.repository) errors.push('$.kind: a project entry needs its repository');
  if (entry.kind !== 'project' && entry.repository) errors.push('$.kind: an entry with a project repository must have kind "project"');
  if (entry.kind !== 'project' && !entry.statusCheck) errors.push('$.statusCheck: required for conjectures and research questions');
  if (entry.statusCheck) {
    const sc = entry.statusCheck;
    dateFields.push(['$.statusCheck.checkedAt', sc.checkedAt]);
    if (sc.checkedAt > entry.updatedAt) errors.push('$.statusCheck.checkedAt: later than updatedAt');
    const latest = (entry.provenance.literature || []).map((l) => l.statusCheckedAt).sort().at(-1);
    if (latest && sc.checkedAt !== latest) errors.push(`$.statusCheck.checkedAt: must equal the latest provenance.literature statusCheckedAt (${latest})`);
    for (const id of sc.sources) if (!sourceIds.has(id)) errors.push(`$.statusCheck.sources: unknown source "${id}"`);
    if (sc.knownCases.en.length !== sc.knownCases.zh.length) errors.push('$.statusCheck.knownCases: en and zh have different lengths');
  }
  for (const [path, date] of dateFields) {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date) errors.push(`${path}: invalid calendar date`);
  }
  for (const key of ['background']) if (entry[key].en.length !== entry[key].zh.length) errors.push(`$.${key}: en and zh have different numbers of paragraphs`);
  for (const key of ['covered', 'notCovered']) if (entry.coverage[key].en.length !== entry.coverage[key].zh.length) errors.push(`$.coverage.${key}: en and zh have different lengths`);
  walkStrings(entry, '$', (s, p) => checkRich(s, p, errors));
  return errors;
}

export function validateResearchTaste(value, schema) {
  const errors = validateSchema(value, schema);
  if (errors.length) return errors;
  const checked = new Date(`${value.checkedAt}T00:00:00Z`);
  if (!Number.isFinite(checked.valueOf()) || checked.toISOString().slice(0, 10) !== value.checkedAt) errors.push('$.checkedAt: invalid calendar date');
  if (value.protocol.en.length !== value.protocol.zh.length) errors.push('$.protocol: en and zh have different lengths');
  for (const group of ['dimensions', 'sources']) {
    const ids = new Set();
    for (const [i, item] of value[group].entries()) {
      if (ids.has(item.id)) errors.push(`$.${group}[${i}]: duplicate id`);
      ids.add(item.id);
      if (group === 'dimensions' && item.signals.en.length !== item.signals.zh.length) errors.push(`$.dimensions[${i}].signals: en and zh have different lengths`);
      if (group === 'sources') {
        const urls = [['url', item.url]];
        if (item.inspection) {
          urls.push(['inspection.url', item.inspection.url]);
          const date = item.inspection.checkedAt;
          const parsed = new Date(`${date}T00:00:00Z`);
          if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date) errors.push(`$.sources[${i}].inspection.checkedAt: invalid calendar date`);
        }
        for (const [field, value] of urls) try {
          const url = new URL(value);
          if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
        } catch { errors.push(`$.sources[${i}].${field}: needs an absolute HTTPS URL without credentials`); }
      }
    }
  }
  walkStrings(value, '$', (s, p) => checkRich(s, p, errors));
  return errors;
}

export function validateRelations(value, schema, entries) {
  const errors = validateSchema(value, schema);
  if (errors.length) return errors;
  const parsed = new Date(`${value.checkedAt}T00:00:00Z`);
  if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value.checkedAt) errors.push('$.checkedAt: invalid calendar date');
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const ids = new Set();
  const signatures = new Set();
  const symmetricKinds = new Set(['equivalent', 'shared-construction', 'comparison']);
  for (const [i, item] of value.items.entries()) {
    const at = `$.items[${i}]`;
    if (ids.has(item.id)) errors.push(`${at}: duplicate id`);
    ids.add(item.id);
    if (!byId.has(item.from) || !byId.has(item.to)) errors.push(`${at}: both endpoints must be catalogue entries`);
    if (item.from === item.to) errors.push(`${at}: self-links are not a connection between entries`);
    const expectedDirection = symmetricKinds.has(item.kind) ? 'symmetric' : 'directed';
    if (item.direction !== expectedDirection) errors.push(`${at}: ${item.kind} needs ${expectedDirection} direction`);
    const endpoints = item.direction === 'symmetric' ? [item.from, item.to].sort() : [item.from, item.to];
    const signature = JSON.stringify([item.kind, ...endpoints]);
    if (signatures.has(signature)) errors.push(`${at}: duplicate connection, including reversed symmetric links`);
    signatures.add(signature);
    for (const [j, evidence] of item.evidence.entries()) {
      if (![item.from, item.to].includes(evidence.entry)) errors.push(`${at}.evidence[${j}]: cite a source attached to an endpoint`);
      const source = byId.get(evidence.entry)?.sources.find((candidate) => candidate.id === evidence.source);
      if (!source?.links?.length) errors.push(`${at}.evidence[${j}]: source must resolve to linked endpoint literature`);
    }
  }
  walkStrings(value, '$', (s, p) => checkRich(s, p, errors));
  return errors;
}

// Channel source dates are independent of edits to the reading map.
export function validateChannels(channels) {
  const errors = [];
  const validDate = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
  };
  if (!validDate(channels.updatedAt)) errors.push('$.updatedAt: invalid calendar date');
  if (!Array.isArray(channels.items) || !channels.items.length) errors.push('content/channels.json: items must be a nonempty array');
  const channelIds = new Set();
  for (const channel of Array.isArray(channels.items) ? channels.items : []) {
    const at = `content/channels.json ${channel.id}`;
    if (typeof channel.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(channel.id) || channelIds.has(channel.id)) errors.push(`${at}: invalid or duplicate id`);
    channelIds.add(channel.id);
    if (Object.hasOwn(channel, 'inspection')) {
      const inspection = channel.inspection;
      if (!validDate(inspection?.checkedAt)) errors.push(`${at}: invalid inspection.checkedAt`);
      else if (inspection.checkedAt > channels.updatedAt) errors.push(`${at}: inspection is later than map update`);
      for (const lang of ['en', 'zh']) {
        if (typeof inspection?.scope?.[lang] !== 'string' || !inspection.scope[lang].trim()) errors.push(`${at}: missing inspection.scope.${lang}`);
      }
    }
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
  return errors;
}
