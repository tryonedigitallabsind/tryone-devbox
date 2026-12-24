/* Applies the saved theme before first paint. */
(function () {
  'use strict';
  var theme = 'dark';
  try { if (JSON.parse(localStorage.getItem('devbox.prefs') || '{}').theme === 'light') theme = 'light'; } catch (e) { /* storage blocked */ }
  document.documentElement.setAttribute('data-theme', theme);
})();
