/* Settings for all notes: theme and font style.
   1) Applies the saved choices before the page is drawn (no flash).
   2) Builds a right-hand flyout (full screen on phones) with  Settings > Theme  and  Settings > Font style.
   Choices are saved in localStorage (wrapped in try/catch, so the page works when storage is blocked). */
(function () {
  'use strict';

  var THEME_KEY = 'notes-theme';
  var FONT_KEY = 'notes-font';
  var MODE_KEY = 'notes-mode';

  var THEMES = [
    { id: 'classic', name: 'Classic (default)', sub: 'The original plain look', sw: ['#ffffff', '#0b57d0'] },
    { id: 'paper', name: 'Paper', sub: 'Warm and easy on the eyes', sw: ['#faf5ea', '#8a4a0c'] },
    { id: 'ocean', name: 'Ocean', sub: 'Cool and clean blue', sw: ['#f2f8fd', '#0a6bb0'] },
    { id: 'midnight', name: 'Midnight', sub: 'Dark', sw: ['#13161b', '#7fb3ff'] },
    { id: 'ios', name: 'iOS Feel', sub: 'Soft depth, glass, indigo. Follows the system dark mode', sw: ['#fafafa', '#4f46e5'] }
  ];

  var FONTS = [
    { id: 'default', name: 'Default', sub: 'The font of the selected theme', stack: '' },
    { id: 'aptos', name: 'Aptos', sub: 'Microsoft 365 / Windows 11 font. Falls back to Segoe UI', stack: 'Aptos, "Aptos Display", "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif' },
    { id: 'segoe', name: 'Segoe UI', sub: 'Windows system font', stack: '"Segoe UI", "Segoe UI Variable Text", Tahoma, system-ui, sans-serif' },
    { id: 'system', name: 'System UI', sub: 'SF Pro on Apple, Roboto on Android, Segoe on Windows', stack: 'system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif' },
    { id: 'inter', name: 'Inter', sub: 'Used by the iOS Feel design (when installed)', stack: '"Inter Variable", Inter, ui-sans-serif, system-ui, sans-serif' },
    { id: 'calibri', name: 'Calibri', sub: 'Office classic', stack: 'Calibri, Carlito, "Segoe UI", sans-serif' },
    { id: 'arial', name: 'Arial / Helvetica', sub: 'Plain and neutral', stack: 'Arial, Helvetica, "Liberation Sans", sans-serif' },
    { id: 'verdana', name: 'Verdana', sub: 'Wide letters, easy to read on small screens', stack: 'Verdana, Geneva, "DejaVu Sans", sans-serif' },
    { id: 'trebuchet', name: 'Trebuchet MS', sub: 'Friendly humanist sans-serif', stack: '"Trebuchet MS", "Lucida Grande", "Lucida Sans Unicode", sans-serif' },
    { id: 'georgia', name: 'Georgia (serif)', sub: 'Book-like reading', stack: 'Georgia, "Times New Roman", Times, serif' },
    { id: 'palatino', name: 'Palatino (serif)', sub: 'Classic serif', stack: '"Palatino Linotype", Palatino, "Book Antiqua", serif' },
    { id: 'mono', name: 'Monospace', sub: 'Code-style text', stack: '"Cascadia Mono", Consolas, "SF Mono", Menlo, monospace' }
  ];

  // Light / dark for the iOS Feel theme. Light is the default.
  var MODES = [
    { id: 'light', name: 'Light', sub: 'Always light (default)' },
    { id: 'dark', name: 'Dark', sub: 'Always dark' },
    { id: 'system', name: 'System', sub: 'Follow the device setting' }
  ];

  function find(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function read(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage blocked: keep the choice for this visit only */ }
  }

  var root = document.documentElement;
  root.classList.add('js');                 // the CSS shows the Settings button only when this script runs
  var theme =find(THEMES, read(THEME_KEY, 'classic')) ? read(THEME_KEY, 'classic') : 'classic';
  var font = find(FONTS, read(FONT_KEY, 'default')) ? read(FONT_KEY, 'default') : 'default';
  var mode = find(MODES, read(MODE_KEY, 'light')) ? read(MODE_KEY, 'light') : 'light';
  root.setAttribute('data-theme', theme);
  root.setAttribute('data-font', font);
  root.setAttribute('data-mode', mode);

  function applyTheme(id) { theme = id; root.setAttribute('data-theme', id); write(THEME_KEY, id); }
  function applyFont(id) { font = id; root.setAttribute('data-font', id); write(FONT_KEY, id); }
  function applyMode(id) { mode = id; root.setAttribute('data-mode', id); write(MODE_KEY, id); }

  // keep several open tabs in sync
  window.addEventListener('storage', function (e) {
    if (e.key === THEME_KEY && find(THEMES, e.newValue)) { theme = e.newValue; root.setAttribute('data-theme', theme); }
    if (e.key === FONT_KEY && find(FONTS, e.newValue)) { font = e.newValue; root.setAttribute('data-font', font); }
    if (e.key === MODE_KEY && find(MODES, e.newValue)) { mode = e.newValue; root.setAttribute('data-mode', mode); }
    if (refresh) refresh();
  });

  var refresh = null;

  document.addEventListener('DOMContentLoaded', function () {
    var trigger = document.getElementById('settings-btn');
    var body = document.body;
    var views = ['root', 'theme', 'font'];
    var titles = { root: 'Settings', theme: 'Theme', mode: 'Appearance', font: 'Font style' };
    var view = 'root';
    var opener = null;

    function el(tag, cls, html) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (html != null) e.innerHTML = html;
      return e;
    }
    function text(node, t) { node.textContent = t; return node; }

    /* ---------- skeleton ---------- */
    var backdrop = el('div', 'st-backdrop');
    var panel = el('aside', 'st-panel');
    panel.id = 'settings-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'st-title');
    panel.setAttribute('data-view', 'root');

    var head = el('div', 'st-head');
    var back = el('button', 'st-back', '&#8249; Settings');
    back.type = 'button';
    back.className += ' is-hidden';        // keeps its place in the header grid (the title stays centred)
    var title = el('div', 'st-title');
    title.id = 'st-title';
    title.textContent = 'Settings';
    var done = el('button', 'st-close', 'Done');
    done.type = 'button';
    head.appendChild(back); head.appendChild(title); head.appendChild(done);

    var bodyBox = el('div', 'st-body');

    /* root view: two rows */
    var vRoot = el('div', 'st-view');
    vRoot.setAttribute('data-view-id', 'root');
    var gRoot = el('div', 'st-group');
    function rootRow(icon, label, target) {
      var r = el('button', 'st-row');
      r.type = 'button';
      r.appendChild(el('span', 'st-ico', icon));
      var nm = el('span', 'st-name'); nm.textContent = label; r.appendChild(nm);
      var val = el('span', 'st-val'); r.appendChild(val);
      r.appendChild(el('span', 'st-chev', '&#8250;'));
      r.addEventListener('click', function () { show(target); });
      r._val = val;
      return r;
    }
    var rowTheme = rootRow('&#9681;', 'Theme', 'theme');
    var rowMode = rootRow('&#9728;', 'Appearance', 'mode');
    var rowFont = rootRow('Aa', 'Font style', 'font');
    gRoot.appendChild(rowTheme); gRoot.appendChild(rowMode); gRoot.appendChild(rowFont);
    vRoot.appendChild(gRoot);
    vRoot.appendChild(text(el('p', 'st-note'), 'Your choices are saved on this device and apply to every page of the notes.'));

    /* theme view */
    var vTheme = el('div', 'st-view');
    vTheme.setAttribute('data-view-id', 'theme');
    var gTheme = el('div', 'st-group');
    gTheme.setAttribute('role', 'radiogroup');
    gTheme.setAttribute('aria-label', 'Theme');
    THEMES.forEach(function (t) {
      var r = el('button', 'st-row');
      r.type = 'button';
      r.setAttribute('role', 'radio');
      r.setAttribute('data-id', t.id);
      var sw = el('span', 'st-sw');
      sw.style.setProperty('--sw1', t.sw[0]);
      sw.style.setProperty('--sw2', t.sw[1]);
      var main = el('span', 'st-main');
      main.appendChild(text(el('span', 'st-name'), t.name));
      main.appendChild(text(el('span', 'st-sub'), t.sub));
      r.appendChild(sw); r.appendChild(main); r.appendChild(el('span', 'st-chk', '&#10003;'));
      r.addEventListener('click', function () { applyTheme(t.id); refresh(); });
      gTheme.appendChild(r);
    });
    vTheme.appendChild(gTheme);

    /* appearance (light / dark) view */
    var vMode = el('div', 'st-view');
    vMode.setAttribute('data-view-id', 'mode');
    var gMode = el('div', 'st-group');
    gMode.setAttribute('role', 'radiogroup');
    gMode.setAttribute('aria-label', 'Appearance');
    MODES.forEach(function (m) {
      var r = el('button', 'st-row');
      r.type = 'button';
      r.setAttribute('role', 'radio');
      r.setAttribute('data-id', m.id);
      var main = el('span', 'st-main');
      main.appendChild(text(el('span', 'st-name'), m.name));
      main.appendChild(text(el('span', 'st-sub'), m.sub));
      r.appendChild(main); r.appendChild(el('span', 'st-chk', '&#10003;'));
      r.addEventListener('click', function () { applyMode(m.id); refresh(); });
      gMode.appendChild(r);
    });
    vMode.appendChild(gMode);
    vMode.appendChild(text(el('p', 'st-note'),
      'Light or dark applies to the iOS Feel theme. Classic, Paper and Ocean are always light, and Midnight is always dark.'));

    /* font view */
    var vFont = el('div', 'st-view');
    vFont.setAttribute('data-view-id', 'font');
    var gFont = el('div', 'st-group');
    gFont.setAttribute('role', 'radiogroup');
    gFont.setAttribute('aria-label', 'Font style');
    FONTS.forEach(function (f) {
      var r = el('button', 'st-row');
      r.type = 'button';
      r.setAttribute('role', 'radio');
      r.setAttribute('data-id', f.id);
      var main = el('span', 'st-main');
      var nm = text(el('span', 'st-name'), f.name);
      if (f.stack) nm.style.fontFamily = f.stack;     // each name is shown in its own font
      main.appendChild(nm);
      main.appendChild(text(el('span', 'st-sub'), f.sub));
      r.appendChild(main); r.appendChild(el('span', 'st-chk', '&#10003;'));
      r.addEventListener('click', function () { applyFont(f.id); refresh(); });
      gFont.appendChild(r);
    });
    vFont.appendChild(gFont);
    vFont.appendChild(text(el('p', 'st-note'),
      'A font is used only if it is installed on your device. Aptos comes with Microsoft 365 and recent Windows. If a font is missing, the next similar font is used.'));

    bodyBox.appendChild(vRoot); bodyBox.appendChild(vTheme); bodyBox.appendChild(vMode); bodyBox.appendChild(vFont);

    var foot = el('div', 'st-foot');
    var reset = el('button', 'st-reset');
    reset.type = 'button';
    reset.textContent = 'Reset to defaults';
    foot.appendChild(reset);

    panel.appendChild(head); panel.appendChild(bodyBox); panel.appendChild(foot);
    body.appendChild(backdrop);
    body.appendChild(panel);

    /* ---------- behaviour ---------- */
    refresh = function () {
      var t = find(THEMES, theme), f = find(FONTS, font), m = find(MODES, mode);
      rowTheme._val.textContent = t ? t.name.replace(' (default)', '') : '';
      rowMode._val.textContent = m ? m.name : '';
      rowFont._val.textContent = f ? f.name : '';
      Array.prototype.forEach.call(gTheme.children, function (r) { r.setAttribute('aria-checked', r.getAttribute('data-id') === theme ? 'true' : 'false'); });
      Array.prototype.forEach.call(gMode.children, function (r) { r.setAttribute('aria-checked', r.getAttribute('data-id') === mode ? 'true' : 'false'); });
      Array.prototype.forEach.call(gFont.children, function (r) { r.setAttribute('aria-checked', r.getAttribute('data-id') === font ? 'true' : 'false'); });
    };

    function focusables() {
      return Array.prototype.filter.call(panel.querySelectorAll('button'), function (b) {
        return !b.hidden && b.offsetParent !== null && getComputedStyle(b).visibility !== 'hidden';
      });
    }
    function show(v, noFocus) {
      view = v;
      panel.setAttribute('data-view', v);
      title.textContent = titles[v];
      back.classList.toggle('is-hidden', v === 'root');
      bodyBox.scrollTop = 0;
      if (!noFocus) {
        var target = null;
        if (v === 'root') target = rowTheme;
        else target = panel.querySelector('[data-view-id="' + v + '"] [aria-checked="true"]') || panel.querySelector('[data-view-id="' + v + '"] .st-row');
        if (target) target.focus();
      }
    }
    function open() {
      opener = document.activeElement;
      refresh();
      show('root', true);
      backdrop.classList.add('open');
      panel.classList.add('open');
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
      body.style.overflow = 'hidden';
      window.setTimeout(function () { rowTheme.focus(); }, 30);
    }
    function close() {
      if (!panel.classList.contains('open')) return;
      backdrop.classList.remove('open');
      panel.classList.remove('open');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      body.style.overflow = '';
      var returnTo = trigger || opener;
      if (returnTo && returnTo.focus) returnTo.focus();
    }

    if (trigger) trigger.addEventListener('click', open);
    backdrop.addEventListener('click', close);
    done.addEventListener('click', close);
    back.addEventListener('click', function () { show('root'); });
    reset.addEventListener('click', function () { applyTheme('classic'); applyMode('light'); applyFont('default'); refresh(); });
    document.addEventListener('keydown', function (e) {
      if (!panel.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (view !== 'root') show('root'); else close(); return; }
      if (e.key === 'Tab') {
        var f = focusables();
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }, true);

    refresh();
  });
})();
