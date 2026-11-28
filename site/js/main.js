// Header state, mobile menu, language memory, scroll reveals, quick-action bar.
(function () {
  'use strict';
  var data = JSON.parse(document.getElementById('page-data').textContent);
  window.AIM = { data: data, t: function (key, vars) {
    var s = data.t[key] || key;
    return s.replace(/\{(\w+)\}/g, function (m, k) { return vars && k in vars ? vars[k] : m; });
  } };

  // Remember the language of the page being viewed, and of any explicit switch.
  function remember(lang) { try { localStorage.setItem('aim-lang', lang); } catch (e) {} }
  remember(data.lang);
  document.querySelectorAll('[data-set-lang]').forEach(function (a) {
    a.addEventListener('click', function () { remember(a.dataset.setLang); });
  });

  // Header hairline once the page has scrolled.
  var header = document.querySelector('[data-header]');
  var quick = document.querySelector('[data-quickbar]');
  var contact = document.getElementById('contact');
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 8);
    if (quick) {
      // Show the call bar after the first screen, hide it while the contact section is on screen.
      var inContact = false;
      if (contact) { var r = contact.getBoundingClientRect(); inContact = r.top < window.innerHeight && r.bottom > 0; }
      quick.classList.toggle('is-on', y > window.innerHeight * 0.6 && !inContact);
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Mobile menu: a native <dialog>, so focus is trapped and Esc closes it.
  var menu = document.querySelector('[data-menu]');
  if (menu && menu.showModal) {
    document.querySelectorAll('[data-menu-open]').forEach(function (b) { b.addEventListener('click', function () { menu.showModal(); }); });
    menu.querySelector('[data-menu-close]').addEventListener('click', function () { menu.close(); });
    menu.addEventListener('click', function (ev) { if (ev.target.closest('a')) menu.close(); });
    window.matchMedia('(min-width: 900px)').addEventListener('change', function (m) { if (m.matches && menu.open) menu.close(); });
  }

  // Back / forward arrows. Shown only when scripts run, since they do nothing otherwise.
  var hist = document.querySelector('[data-hist]');
  if (hist) {
    var back = hist.querySelector('[data-hist-back]'), fwd = hist.querySelector('[data-hist-fwd]');
    var nav = window.navigation;
    var sync = function () {
      // Where the browser can tell us, dim an arrow that has nowhere to go.
      back.disabled = nav && 'canGoBack' in nav ? !nav.canGoBack : history.length < 2;
      fwd.disabled = nav && 'canGoForward' in nav ? !nav.canGoForward : false;
    };
    back.addEventListener('click', function () { history.back(); });
    fwd.addEventListener('click', function () { history.forward(); });
    if (nav && nav.addEventListener) nav.addEventListener('currententrychange', sync);
    window.addEventListener('pageshow', sync);
    hist.hidden = false;
    sync();
  }

  // Reveal on scroll.
  var targets = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && targets.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add('is-in'); });
  }

  // Remove the intro from the tree when it has finished.
  var intro = document.querySelector('[data-intro]');
  if (intro) {
    var done = function () { intro.remove(); document.documentElement.classList.add('intro-seen'); };
    if (getComputedStyle(intro).display === 'none') done();
    else setTimeout(done, 3200);
  }
})();
