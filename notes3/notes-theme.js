/* Applies the saved theme before the page is drawn (no flash) and wires the theme picker. */
(function () {
  var KEY = 'notes-theme';
  var theme = 'classic';
  try { theme = localStorage.getItem(KEY) || 'classic'; } catch (e) { /* storage blocked: use default */ }
  document.documentElement.setAttribute('data-theme', theme);

  document.addEventListener('DOMContentLoaded', function () {
    var select = document.getElementById('theme-select');
    if (!select) return;
    select.value = theme;
    select.addEventListener('change', function () {
      theme = select.value;
      document.documentElement.setAttribute('data-theme', theme);
      try { localStorage.setItem(KEY, theme); } catch (e) { /* ignore */ }
    });
  });
})();
