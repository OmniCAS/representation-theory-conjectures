// Progressive enhancement only: every page is complete without this script.
(function () {
  'use strict';

  // Keep the current query and fragment when switching language, so a filtered
  // catalogue view or a deep link to a section survives the switch.
  var langSwitch = document.getElementById('lang-switch');
  if (langSwitch) {
    var base = langSwitch.getAttribute('href');
    langSwitch.addEventListener('click', function () {
      langSwitch.setAttribute('href', base + location.search + location.hash);
    });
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
      text: norm(el.getAttribute('data-search')),
      topics: (el.getAttribute('data-topics') || '').split(' '),
      research: el.getAttribute('data-research'),
      formalization: el.getAttribute('data-formalization')
    };
  });
  var q = document.getElementById('q');
  var selects = { topic: document.getElementById('f-topic'), research: document.getElementById('f-research'), formalization: document.getElementById('f-formalization') };
  var count = document.getElementById('result-count');
  var empty = document.getElementById('empty');
  var template = count.getAttribute('data-template');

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
  }

  function apply() {
    var terms = norm(q.value).split(/\s+/).filter(Boolean);
    var topic = selects.topic.value, research = selects.research.value, formalization = selects.formalization.value;
    var shown = 0;
    rows.forEach(function (r) {
      var match = terms.every(function (t) { return r.text.indexOf(t) !== -1; }) &&
        (!topic || r.topics.indexOf(topic) !== -1) &&
        (!research || r.research === research) &&
        (!formalization || r.formalization === formalization);
      r.el.hidden = !match;
      if (match) shown++;
    });
    count.textContent = template.replace('{n}', shown).replace('{total}', rows.length);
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
