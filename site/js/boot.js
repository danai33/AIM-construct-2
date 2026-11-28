// Runs in <head>, before first paint. The opening animation plays on the home page,
// once per browser session.
(function () {
  var d = document.documentElement;
  d.classList.remove('no-js');
  d.classList.add('js');
  var isHome = /^\/(ro|ru)\/?$/.test(location.pathname);
  var seen = true;
  if (isHome) {
    try {
      seen = !!sessionStorage.getItem('aim-intro');
      sessionStorage.setItem('aim-intro', '1');
    } catch (e) {}
  }
  if (seen) d.classList.add('intro-seen');
})();
