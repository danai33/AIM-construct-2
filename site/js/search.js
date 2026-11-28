// Service search. The index is a small JSON file generated at build time; it holds the
// names and keywords of every service in both languages, so a Russian query finds
// services from a Romanian page and the other way round.
(function () {
  'use strict';
  var AIM = window.AIM;
  var dialog = document.querySelector('[data-search]');
  if (!dialog || !dialog.showModal) return;
  var input = dialog.querySelector('[data-search-input]');
  var list = dialog.querySelector('[data-search-results]');
  var status = dialog.querySelector('[data-search-status]');
  var index = null, loading = null, active = -1, lastOpener = null;

  // Lower-case, strip diacritics (ă â î ș ț), fold ё into е.
  function norm(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ё/g, 'е').replace(/[^a-z0-9а-я]+/g, ' ').trim();
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function load() {
    if (index) return Promise.resolve(index);
    if (!loading) {
      loading = fetch(AIM.data.root + AIM.data.searchIndex).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (j) { index = j; return j; })
        .catch(function (e) { loading = null; throw e; });
    }
    return loading;
  }

  // Every query word must match the start of some word of the entry.
  // Matches in the name count most, then keywords, then the other language.
  function score(item, words) {
    var total = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i], best = 0;
      if (hit(item.n, w)) best = item.n.indexOf(w) === 0 ? 12 : 9;
      else if (hit(item.k, w)) best = 5;
      else if (hit(item.x, w)) best = 4;
      else if (w.length > 3 && (item.n + ' ' + item.k + ' ' + item.x).indexOf(w) !== -1) best = 2;
      if (!best) return 0;
      total += best;
    }
    return total;
  }
  function hit(hay, w) { return hay.indexOf(w) === 0 || hay.indexOf(' ' + w) !== -1; }

  function highlight(name, words) {
    // Mark the word starts that matched, working on the original string.
    var out = '', parts = name.split(/(\s+)/);
    parts.forEach(function (p) {
      var n = norm(p), len = 0;
      words.forEach(function (w) { if (n && n.indexOf(w) === 0 && w.length > len) len = w.length; });
      out += len ? '<mark>' + esc(p.slice(0, len)) + '</mark>' + esc(p.slice(len)) : esc(p);
    });
    return out;
  }

  function render(items, words) {
    active = -1;
    input.removeAttribute('aria-activedescendant');
    list.innerHTML = items.map(function (it, i) {
      return '<li role="option" id="sr-' + i + '" aria-selected="false"><a href="' + esc(AIM.data.root + it.u.slice(1)) + '" tabindex="-1"><b>' +
        (words ? highlight(it.t, words) : esc(it.t)) + '</b><small>' + esc(it.c) + '</small></a></li>';
    }).join('');
  }

  function update() {
    var q = input.value.trim();
    load().then(function (idx) {
      if (input.value.trim() !== q) return;
      var words = norm(q).split(' ').filter(Boolean);
      if (!words.length) {
        status.textContent = AIM.t('search_suggestions');
        render(idx.items.filter(function (it) { return it.f; }));
        return;
      }
      var found = idx.items.map(function (it) { return { it: it, s: score(it, words) }; })
        .filter(function (r) { return r.s > 0; })
        .sort(function (a, b) { return b.s - a.s || a.it.t.localeCompare(b.it.t); })
        .slice(0, 12).map(function (r) { return r.it; });
      if (!found.length) {
        status.textContent = AIM.t('search_none', { q: q });
        render([]);
      } else {
        status.textContent = found.length === 1 ? AIM.t('search_count_one') : AIM.t('search_count_many', { n: found.length });
        render(found, words);
      }
    }).catch(function () {
      status.textContent = AIM.t('search_error');
      render([]);
    });
  }

  function move(delta) {
    var opts = list.querySelectorAll('[role=option]');
    if (!opts.length) return;
    if (active >= 0) opts[active].setAttribute('aria-selected', 'false');
    active = (active + delta + opts.length) % opts.length;
    opts[active].setAttribute('aria-selected', 'true');
    opts[active].scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', opts[active].id);
  }

  function open(ev) {
    lastOpener = ev.currentTarget;
    var menu = document.querySelector('[data-menu]');
    if (menu && menu.open) { menu.close(); lastOpener = document.querySelector('[data-menu-open]'); }
    dialog.showModal();
    input.value = '';
    update();
    input.focus();
  }

  document.querySelectorAll('[data-search-open]').forEach(function (b) { b.addEventListener('click', open); });
  dialog.querySelector('[data-search-close]').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (ev) { if (ev.target === dialog) dialog.close(); });
  dialog.addEventListener('close', function () { if (lastOpener) lastOpener.focus(); });
  input.addEventListener('input', update);
  input.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowDown') { ev.preventDefault(); move(1); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); move(-1); }
    else if (ev.key === 'Enter') {
      var opts = list.querySelectorAll('[role=option] a');
      var target = opts[active >= 0 ? active : 0];
      if (target) { ev.preventDefault(); location.href = target.href; }
    }
  });
  // "/" opens search from anywhere outside a form field.
  document.addEventListener('keydown', function (ev) {
    if (ev.key === '/' && !dialog.open && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
      ev.preventDefault();
      open({ currentTarget: document.querySelector('[data-search-open]') });
    }
  });
})();
