// Gallery: category filter and a keyboard-friendly lightbox built on <dialog>.
(function () {
  'use strict';
  var grid = document.querySelector('[data-gallery]');
  if (!grid) return;
  var shots = Array.prototype.slice.call(grid.querySelectorAll('.shot'));
  var empty = document.querySelector('[data-gallery-empty]');

  document.querySelectorAll('[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cat = btn.dataset.filter, shown = 0;
      document.querySelectorAll('[data-filter]').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      shots.forEach(function (s) {
        var show = cat === 'all' || s.dataset.cat === cat;
        s.hidden = !show;
        if (show) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    });
  });

  var box = document.querySelector('[data-lightbox]');
  if (!box || !box.showModal) return;
  var img = box.querySelector('[data-lb-img]');
  var title = box.querySelector('[data-lb-title]');
  var desc = box.querySelector('[data-lb-desc]');
  var current = 0, opener = null;

  function visible() { return shots.filter(function (s) { return !s.hidden; }); }
  function show(i) {
    var v = visible();
    if (!v.length) return;
    current = (i + v.length) % v.length;
    var s = v[current], b = s.querySelector('.shot-btn'), thumb = b.querySelector('img');
    img.src = b.dataset.full;
    img.width = b.dataset.w; img.height = b.dataset.h;
    img.alt = thumb.alt;
    title.textContent = s.querySelector('h2').textContent;
    desc.textContent = s.querySelector('figcaption p').textContent;
    var many = v.length > 1;
    box.querySelector('[data-lb-prev]').hidden = !many;
    box.querySelector('[data-lb-next]').hidden = !many;
  }
  grid.addEventListener('click', function (ev) {
    var b = ev.target.closest('.shot-btn');
    if (!b) return;
    opener = b;
    show(visible().indexOf(b.closest('.shot')));
    box.showModal();
  });
  box.querySelector('[data-lb-close]').addEventListener('click', function () { box.close(); });
  box.querySelector('[data-lb-prev]').addEventListener('click', function () { show(current - 1); });
  box.querySelector('[data-lb-next]').addEventListener('click', function () { show(current + 1); });
  box.addEventListener('click', function (ev) { if (ev.target === box || ev.target.classList.contains('lightbox-fig')) box.close(); });
  box.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowLeft') show(current - 1);
    if (ev.key === 'ArrowRight') show(current + 1);
  });
  box.addEventListener('close', function () { img.removeAttribute('src'); if (opener) opener.focus(); });
  // Swipe on touch screens.
  var x0 = null;
  box.addEventListener('touchstart', function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (ev) {
    if (x0 === null) return;
    var dx = ev.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
  });
  // Deep link from the home page: /lucrari/#project-id
  if (location.hash) {
    var t = document.getElementById(location.hash.slice(1));
    if (t && t.classList.contains('shot')) t.querySelector('.shot-btn').focus({ preventScroll: false });
  }
})();
