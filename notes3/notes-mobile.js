/* Mobile enhancements for index.html and scalability.html (pilot).
   Builds: sticky header, bottom action bar, "Sections" sheet, collapsible sections, diagram lightbox,
   reading progress, and (index only) search and part chips.
   Everything is hidden on desktop by notes-mobile.css, and the page still works if this script fails. */
(function () {
  'use strict';
  var body = document.body;
  if (!body || !body.classList.contains('m-ui')) return;

  var mq = window.matchMedia('(max-width: 820px)');
  var topnav = document.querySelector('nav.topnav');
  var isNote = !!topnav;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function cleanText(node) {
    var c = node.cloneNode(true);
    var junk = c.querySelectorAll('a.anchor, .sec-toggle');
    for (var i = 0; i < junk.length; i++) junk[i].parentNode.removeChild(junk[i]);
    return c.textContent.replace(/\s+/g, ' ').trim();
  }

  /* ---------- header, progress ---------- */
  var h1 = document.querySelector('h1');
  var pageTitle = h1 ? h1.textContent.replace(/\s*[–-]\s*Notes$/, '').trim() : document.title;
  var head = el('header', 'm-head');
  if (isNote) {
    var home = el('a', 'm-home', '&#8962;');
    home.href = 'index.html';
    home.setAttribute('aria-label', 'Back to index');
    head.appendChild(home);
  }
  head.appendChild(el('span', 'm-title'));
  head.lastChild.textContent = pageTitle;
  body.insertBefore(head, body.firstChild);

  // The Settings button lives in the page nav on wide screens and in the sticky header on phones.
  // Moving the same element keeps its click handler. It follows the screen size (rotate, resize).
  var themeBox = document.querySelector('.theme-box');
  var boxParent = themeBox ? themeBox.parentNode : null;
  var boxNext = themeBox ? themeBox.nextSibling : null;
  function placeSettings() {
    if (!themeBox) return;
    if (mq.matches) {
      if (themeBox.parentNode !== head) head.appendChild(themeBox);
    } else if (themeBox.parentNode === head) {
      if (boxNext && boxNext.parentNode === boxParent) boxParent.insertBefore(themeBox, boxNext);
      else boxParent.insertBefore(themeBox, boxParent.firstChild);
    }
  }
  placeSettings();
  if (mq.addEventListener) mq.addEventListener('change', placeSettings);
  else if (mq.addListener) mq.addListener(placeSettings);

  var progress = el('div', 'm-progress');
  body.appendChild(progress);

  /* ---------- shared sheet / backdrop ---------- */
  var backdrop = el('div', 'm-backdrop');
  body.appendChild(backdrop);
  function lock(on) { body.classList.toggle('m-lock', !!on); }

  /* =========================================================
     NOTE PAGES
     ========================================================= */
  var h2s = [];
  var sheet, sheetList;

  function openSection(h) { if (h && h._set) h._set(true); }

  function buildNote() {
    h2s = Array.prototype.slice.call(document.querySelectorAll('body > h2'));

    // collapsible sections
    h2s.forEach(function (h) {
      var nodes = [];
      var n = h.nextSibling;
      while (n && !(n.nodeType === 1 && (n.tagName === 'H2' || n.tagName === 'HR' ||
             (n.tagName === 'NAV' && n.classList.contains('botnav'))))) { nodes.push(n); n = n.nextSibling; }
      var wrap = el('div', 'sec-body');
      h.parentNode.insertBefore(wrap, h.nextSibling);
      nodes.forEach(function (x) { wrap.appendChild(x); });

      var btn = el('button', 'sec-toggle');
      btn.type = 'button';
      h.classList.add('has-toggle');
      h.appendChild(btn);
      function set(open) {
        h.classList.toggle('collapsed', !open);
        wrap.classList.toggle('collapsed', !open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        btn.setAttribute('aria-label', (open ? 'Collapse ' : 'Expand ') + cleanText(h));
      }
      set(true);
      h._set = set;
      h.addEventListener('click', function (e) {
        if (!mq.matches) return;
        if (e.target.closest && e.target.closest('a')) return;
        set(h.classList.contains('collapsed'));
      });
    });

    // sections sheet
    sheet = el('div', 'm-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'Sections');
    var sh = el('header');
    sh.appendChild(el('span', null, 'Sections'));
    var acts = el('div', 'acts');
    var bCollapse = el('button', null, 'Collapse all');
    var bExpand = el('button', null, 'Expand all');
    var bClose = el('button', null, 'Close');
    [bCollapse, bExpand, bClose].forEach(function (b) { b.type = 'button'; acts.appendChild(b); });
    sh.appendChild(acts);
    sheetList = el('ol');
    h2s.forEach(function (h) {
      var li = el('li');
      var a = el('a');
      a.href = '#' + h.id;
      a.textContent = cleanText(h);
      a.setAttribute('data-id', h.id);
      a.addEventListener('click', function (e) {
        e.preventDefault();
        closeSheet();
        openSection(h);
        history.replaceState(null, '', '#' + h.id);
        h.scrollIntoView();
      });
      li.appendChild(a);
      sheetList.appendChild(li);
    });
    sheet.appendChild(sh);
    sheet.appendChild(sheetList);
    body.appendChild(sheet);

    bCollapse.addEventListener('click', function () { h2s.forEach(function (h) { h._set(false); }); });
    bExpand.addEventListener('click', function () { h2s.forEach(function (h) { h._set(true); }); });
    bClose.addEventListener('click', closeSheet);

    // bottom bar from the existing prev / next links
    var prev = null, next = null;
    var links = topnav.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) {
      var t = links[i].textContent;
      if (/^\s*←/.test(t)) prev = links[i];
      else if (/→\s*$/.test(t)) next = links[i];
    }
    var bar = el('nav', 'm-bar');
    bar.setAttribute('aria-label', 'Page navigation');
    bar.appendChild(navLink(prev, '‹ Prev'));
    var sec = el('button', 'primary', '&#9776; Sections');
    sec.type = 'button';
    sec.addEventListener('click', openSheet);
    bar.appendChild(sec);
    bar.appendChild(navLink(next, 'Next ›'));
    var top = el('button', null, '&#8593; Top');
    top.type = 'button';
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    bar.appendChild(top);
    body.appendChild(bar);

    buildFigures();
  }

  function navLink(a, label) {
    if (a) {
      var x = el('a');
      x.href = a.getAttribute('href');
      x.textContent = label;
      x.setAttribute('aria-label', a.textContent.replace(/[←→]/g, '').trim());
      return x;
    }
    var d = el('a');
    d.textContent = label;
    d.setAttribute('aria-disabled', 'true');
    return d;
  }

  function currentIndex() {
    var cur = -1;
    for (var i = 0; i < h2s.length; i++) { if (h2s[i].getBoundingClientRect().top <= 100) cur = i; }
    return cur;
  }
  function openSheet() {
    var cur = currentIndex();
    var items = sheetList.querySelectorAll('a');
    for (var i = 0; i < items.length; i++) items[i].classList.toggle('current', i === cur);
    sheet.classList.add('open');
    backdrop.classList.add('open');
    lock(true);
    if (cur > 2 && items[cur]) { sheetList.scrollTop = Math.max(0, items[cur].offsetTop - 80); }
  }
  function closeSheet() {
    if (sheet) sheet.classList.remove('open');
    backdrop.classList.remove('open');
    lock(false);
  }
  backdrop.addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSheet(); closeLightbox(); }
  });

  /* ---------- diagrams: wrapper, hint, lightbox ---------- */
  var lightbox, lbScroll;
  function buildFigures() {
    var figs = document.querySelectorAll('figure.diagram');
    for (var i = 0; i < figs.length; i++) {
      (function (fig) {
        var svg = fig.querySelector('svg');
        if (!svg) return;
        var wrap = el('div', 'm-fig');
        svg.parentNode.insertBefore(wrap, svg);
        wrap.appendChild(svg);
        var hint = el('span', 'm-fig-hint', 'Swipe to pan · tap to enlarge');
        wrap.parentNode.insertBefore(hint, wrap.nextSibling);
        wrap.addEventListener('click', function () { if (mq.matches) openLightbox(svg, fig); });
      })(figs[i]);
    }
  }
  function openLightbox(svg, fig) {
    if (!lightbox) {
      lightbox = el('div', 'm-lightbox');
      lightbox.setAttribute('role', 'dialog');
      lightbox.setAttribute('aria-label', 'Diagram');
      var bar = el('div', 'lb-bar');
      bar.appendChild(el('span', null, 'Scroll or pinch to explore'));
      var close = el('button', null, '✕');
      close.type = 'button';
      close.setAttribute('aria-label', 'Close diagram');
      close.addEventListener('click', closeLightbox);
      bar.appendChild(close);
      lbScroll = el('div', 'lb-scroll');
      lightbox.appendChild(bar);
      lightbox.appendChild(lbScroll);
      body.appendChild(lightbox);
    }
    lbScroll.innerHTML = '';
    lbScroll.appendChild(svg.cloneNode(true));
    lightbox.classList.add('open');
    lock(true);
  }
  function closeLightbox() {
    if (lightbox && lightbox.classList.contains('open')) {
      lightbox.classList.remove('open');
      lock(false);
    }
  }

  /* ---------- open a collapsed section when a link points into it ---------- */
  function revealHash(scroll) {
    var id = '';
    try { id = decodeURIComponent((location.hash || '').slice(1)); } catch (e) { return; }
    if (!id) return;
    var t = document.getElementById(id);
    if (!t) return;
    var owner = t.tagName === 'H2' ? t : (t.closest && t.closest('.sec-body') ? t.closest('.sec-body').previousElementSibling : null);
    openSection(owner);
    if (scroll) t.scrollIntoView();
  }

  /* =========================================================
     INDEX PAGE
     ========================================================= */
  function buildIndex() {
    var parts = Array.prototype.slice.call(document.querySelectorAll('body > h2'));
    var hint = document.querySelector('p.hint');

    // search
    var wrap = el('div', 'm-search-wrap');
    var input = el('input', 'm-search');
    input.type = 'search';
    input.placeholder = 'Search topics and sections…';
    input.setAttribute('aria-label', 'Search topics and sections');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('enterkeyhint', 'search');
    wrap.appendChild(input);

    // chips
    var chips = el('nav', 'm-chips');
    chips.setAttribute('aria-label', 'Jump to a part');
    parts.forEach(function (h, i) {
      var id = 'part-' + (i + 1);
      h.id = id;
      var a = el('a');
      a.href = '#' + id;
      a.textContent = h.textContent.replace(/\s*\(.*\)\s*$/, '');
      chips.appendChild(a);
    });

    var anchor = hint || h1;
    anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
    wrap.parentNode.insertBefore(chips, wrap.nextSibling);
    var empty = el('p', 'm-empty', 'No topics match your search.');
    chips.parentNode.insertBefore(empty, chips.nextSibling);

    // topic lists
    var lists = Array.prototype.slice.call(document.querySelectorAll('body > ol'));
    lists.forEach(function (ol) { ol.classList.add('m-topics'); ol.style.setProperty('--start', String((ol.start || 1) - 1)); });

    var items = [];
    lists.forEach(function (ol) {
      Array.prototype.forEach.call(ol.children, function (li) {
        var c = li.cloneNode(true);
        var d = c.querySelector('details');
        if (d) d.parentNode.removeChild(d);
        li._text = c.textContent.toLowerCase();
        li._det = li.querySelector('details');
        li._secs = Array.prototype.slice.call(li.querySelectorAll('details li'));
        li._secs.forEach(function (s) { s._text = s.textContent.toLowerCase(); });
        items.push(li);
      });
    });

    function filter(raw) {
      var q = raw.trim().toLowerCase();
      var shown = 0;
      items.forEach(function (li) {
        var match = !q || li._text.indexOf(q) > -1;
        var anySec = false;
        li._secs.forEach(function (s) {
          var ok = !q || match || s._text.indexOf(q) > -1;
          s.hidden = !ok;
          if (ok && q && !match) anySec = true;
        });
        var show = match || anySec;
        li.hidden = !show;
        if (li._det) li._det.open = !!q && !match && anySec;
        if (show) shown++;
      });
      parts.forEach(function (h) {
        var ol = h.nextElementSibling;
        var any = false;
        if (ol) Array.prototype.forEach.call(ol.children, function (li) { if (!li.hidden) any = true; });
        h.hidden = !any;
        if (ol) ol.hidden = !any;
      });
      empty.classList.toggle('show', shown === 0);
    }
    input.addEventListener('input', function () { filter(input.value); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') input.blur(); });
  }

  /* ---------- progress bar ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.width = (p * 100).toFixed(1) + '%';
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- go ---------- */
  body.classList.add('m-js');
  if (isNote) {
    buildNote();
    revealHash(false);
    window.addEventListener('hashchange', function () { revealHash(true); });
  } else {
    buildIndex();
  }
  onScroll();
})();
