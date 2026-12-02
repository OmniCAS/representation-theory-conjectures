// A literature-only problem has a versioned citation and a dated status check,
// not an invented project repository or source commit.
const LABELS = {
  en: { heading: 'Literature checked', version: 'Version', checked: 'Research status checked', citation: 'Full citation', undated: 'undated' },
  zh: { heading: '文献核对', version: '版本', checked: '研究状态核对于', citation: '完整书目', undated: '未注明年份' },
};

export const sourceYear = (source, lang) => Number.isInteger(source.year) ? String(source.year) : LABELS[lang].undated;

export function renderProvenance(entry, { lang, text, esc }) {
  const literature = entry.provenance.literature || [];
  const labels = LABELS[lang];
  const literatureItems = literature.map((item) => {
    const source = entry.sources.find((s) => s.id === item.source);
    return `<li>
      <p><a href="#src-${esc(source.id)}">${esc(source.authors)} (${esc(sourceYear(source, lang))})</a> · ${esc(item.locator)}</p>
      <p class="muted">${esc(labels.version)}: ${esc(item.version)}<br>${esc(labels.checked)}: <time datetime="${item.statusCheckedAt}">${item.statusCheckedAt}</time></p>
      <p class="source-links">${source.links.map((link) => `<a href="${esc(link.url)}" rel="noopener">${esc(link.label)}</a>`).join(' · ')}</p>
    </li>`;
  }).join('');
  if (!entry.repository) {
    return `<section class="repo-card" aria-labelledby="repo-h">
      <h2 id="repo-h">${esc(labels.heading)}</h2>
      <ul class="sources" role="list">${literatureItems}</ul>
    </section>`;
  }
  return `<section class="repo-card" aria-labelledby="repo-h">
    <h2 id="repo-h">${esc(text.repository)}</h2>
    <p><a href="${esc(entry.repository.url)}" rel="noopener">${esc(entry.repository.name)}</a> <span class="tag">${esc(text[entry.repository.visibility])}</span></p>
    <p class="muted">${esc(entry.repository.note[lang])}</p>
    <h3>${esc(text.provenance)}</h3>
    <p class="muted">${esc(text.provenanceText.replace('{commit}', entry.provenance.commit).replace('{date}', entry.provenance.date))}</p>
    <ul class="files">${entry.provenance.files.map((file) => `<li><code>${esc(file)}</code></li>`).join('')}</ul>
    ${literature.length ? `<h3>${esc(labels.heading)}</h3><ul class="sources" role="list">${literatureItems}</ul>` : ''}
  </section>`;
}

export function renderChannelInspection(channel, { lang, labels, esc }) {
  if (!channel.inspection) return `<p class="note channel-inspection-unknown">${esc(labels.inspectionUnknown)}</p>`;
  const { checkedAt, scope } = channel.inspection;
  return `<div class="channel-inspection"><p class="note">${esc(labels.checked)} <time datetime="${esc(checkedAt)}">${esc(checkedAt)}</time></p><p class="note">${esc(scope[lang])}</p></div>`;
}
