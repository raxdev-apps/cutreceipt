// Podstrani (zasebnost, 404): obe jezikovni različici sta v HTML, prikaže se ena.
// Ne uporablja modulov, da deluje tudi na 404 strani v vsaki globini poti.
(function () {
  var KEY = 'rx_lang';
  function saved() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function detect() {
    var s = saved();
    if (s === 'sl' || s === 'en') return s;
    var first = (navigator.languages && navigator.languages[0]) || navigator.language || 'sl';
    return /^sl\b/i.test(first) ? 'sl' : 'en';
  }
  function set(lang, remember) {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-lang-block]').forEach(function (el) { el.hidden = el.getAttribute('data-lang-block') !== lang; });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang)); });
    var title = document.querySelector('[data-lang-block="' + lang + '"][data-title]');
    if (title) document.title = title.getAttribute('data-title');
    if (remember) { try { localStorage.setItem(KEY, JSON.stringify(lang)); } catch (e) {} }
  }
  document.addEventListener('DOMContentLoaded', function () {
    set(detect(), false);
    document.querySelectorAll('[data-lang]').forEach(function (b) {
      b.addEventListener('click', function () { set(b.getAttribute('data-lang'), true); });
    });
    var y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
  });
})();
