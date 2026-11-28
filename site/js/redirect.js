// Root URL: send the visitor to their saved language, else the browser's, else Romanian.
(function () {
  var lang = null;
  try { lang = localStorage.getItem('aim-lang'); } catch (e) {}
  if (lang !== 'ro' && lang !== 'ru') {
    var langs = navigator.languages || [navigator.language || 'ro'];
    lang = 'ro';
    for (var i = 0; i < langs.length; i++) {
      var l = String(langs[i]).toLowerCase().slice(0, 2);
      if (l === 'ru') { lang = 'ru'; break; }
      if (l === 'ro') { lang = 'ro'; break; }
    }
  }
  location.replace('/' + lang + '/' + location.search + location.hash);
})();
