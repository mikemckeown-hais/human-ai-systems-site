/* Site shell: mobile menu (R-002331, 19 Dec 2026). Loaded on every page from _shell/end.html.
   Older pages carry their own menu script inline (or in learn.js). This one first checks whether something
   already answers the menu button; if so it leaves it alone, so the menu never opens and shuts on one tap.
   New pages need no menu script of their own. */
(function () {
  var t = document.querySelector('.site-header .menu-toggle');
  var m = document.getElementById('mobile-menu');
  if (!t || !m) return;
  var before = t.getAttribute('aria-expanded');
  t.click();
  if (t.getAttribute('aria-expanded') !== before) { t.click(); return; }
  function set(open) {
    t.setAttribute('aria-expanded', open ? 'true' : 'false');
    t.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    m.classList.toggle('is-open', open);
    m.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.classList.toggle('menu-open', open);
  }
  t.addEventListener('click', function () { set(t.getAttribute('aria-expanded') !== 'true'); });
  m.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) set(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && t.getAttribute('aria-expanded') === 'true') { set(false); t.focus(); }
  });
  window.addEventListener('resize', function () { if (window.innerWidth > 860) set(false); });
})();
