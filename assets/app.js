// Progressive enhancement only: every page is complete without this script.
(function () {
  'use strict';

  // Keep the current query and fragment when switching language, so a filtered
  // catalogue view or a deep link to a section survives the switch.
  var langSwitch = document.getElementById('lang-switch');
  var base = langSwitch ? langSwitch.getAttribute('href') : '';
  function syncLanguageLink() {
    if (langSwitch) langSwitch.setAttribute('href', base + location.search + location.hash);
  }
  if (langSwitch) {
    // The destination must already be current for copy-link and auxiliary clicks.
    syncLanguageLink();
    langSwitch.addEventListener('click', syncLanguageLink);
    window.addEventListener('hashchange', syncLanguageLink);
    window.addEventListener('popstate', syncLanguageLink);
  }

  if (document.documentElement.getAttribute('data-page') !== 'catalogue') return;

  var form = document.getElementById('filters');
  var list = document.getElementById('entry-list');
  if (!form || !list) return;
  form.hidden = false;

  var norm = function (s) {
    return String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
  };
  var rows = Array.prototype.slice.call(list.querySelectorAll('.entry-row')).map(function (el) {
    return {
      el: el,
      kind: el.getAttribute('data-kind'),
      text: norm(el.getAttribute('data-search')),
      topics: (el.getAttribute('data-topics') || '').split(' '),
      research: el.getAttribute('data-research'),
      formalization: el.getAttribute('data-formalization')
    };
  });
  var q = document.getElementById('q');
  var selects = { kind: document.getElementById('f-kind'), topic: document.getElementById('f-topic'), research: document.getElementById('f-research'), formalization: document.getElementById('f-formalization') };
  var count = document.getElementById('result-count');
  var empty = document.getElementById('empty');
  var template = count.getAttribute('data-template');
  var active = document.getElementById('active-count');
  var activeTemplate = active ? active.getAttribute('data-template') : '';

  // On narrow screens the filter and summary panels start folded so entries appear sooner,
  // unless the address already carries a filter.
  var narrow = window.matchMedia && window.matchMedia('(max-width: 960px)').matches;
  if (narrow) {
    var filterPanel = document.getElementById('filter-panel');
    var summaryPanel = document.getElementById('summary-panel');
    if (summaryPanel) summaryPanel.open = false;
    if (filterPanel && !location.search) filterPanel.open = false;
  }

  function setSelect(sel, value) {
    var ok = Array.prototype.some.call(sel.options, function (o) { return o.value === value; });
    sel.value = ok ? value : '';
  }

  function readUrl() {
    var p = new URLSearchParams(location.search);
    q.value = p.get('q') || '';
    Object.keys(selects).forEach(function (k) { setSelect(selects[k], p.get(k) || ''); });
  }

  function writeUrl() {
    var p = new URLSearchParams();
    if (q.value.trim()) p.set('q', q.value.trim());
    Object.keys(selects).forEach(function (k) { if (selects[k].value) p.set(k, selects[k].value); });
    var s = p.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
    syncLanguageLink();
  }

  function apply() {
    var terms = norm(q.value).split(/\s+/).filter(Boolean);
    var kind = selects.kind.value, topic = selects.topic.value, research = selects.research.value, formalization = selects.formalization.value;
    var shown = 0;
    rows.forEach(function (r) {
      var match = terms.every(function (t) { return r.text.indexOf(t) !== -1; }) &&
        (!kind || r.kind === kind) &&
        (!topic || r.topics.indexOf(topic) !== -1) &&
        (!research || r.research === research) &&
        (!formalization || r.formalization === formalization);
      r.el.hidden = !match;
      if (match) shown++;
    });
    count.textContent = template.replace('{n}', shown).replace('{total}', rows.length);
    if (active) {
      var n = (terms.length ? 1 : 0) + Object.keys(selects).filter(function (k) { return selects[k].value; }).length;
      active.textContent = n ? activeTemplate.replace('{n}', n) : '';
    }
    empty.hidden = shown !== 0;
    list.hidden = shown === 0;
  }

  function reset() {
    q.value = '';
    Object.keys(selects).forEach(function (k) { selects[k].value = ''; });
    apply(); writeUrl(); q.focus();
  }

  readUrl(); apply();
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', function () { apply(); writeUrl(); });
  form.addEventListener('change', function () { apply(); writeUrl(); });
  document.getElementById('reset').addEventListener('click', reset);
  document.getElementById('reset-empty').addEventListener('click', reset);
  window.addEventListener('popstate', function () { readUrl(); apply(); });
})();
