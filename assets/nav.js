// The top bar's menu on narrow screens (styles in nav.css): the menu button opens
// and closes the links; choosing a link, pressing Escape, clicking elsewhere or
// widening the window closes it. The bar also darkens once the page scrolls.
(function () {
  var nav = document.querySelector('nav.top');
  if (!nav) return;
  var button = nav.querySelector('.menu');
  var links = nav.querySelector('.links');

  var fr = document.documentElement.lang === 'fr';

  function setOpen(open) {
    nav.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? (fr ? 'Fermer le menu' : 'Close menu') : (fr ? 'Ouvrir le menu' : 'Open menu'));
  }
  button.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); button.focus(); } });
  document.addEventListener('click', function (e) { if (!nav.contains(e.target)) setOpen(false); });
  var wide = window.matchMedia('(min-width: 1024px)');
  (wide.addEventListener ? wide.addEventListener.bind(wide, 'change') : wide.addListener.bind(wide))(function (e) { if (e.matches) setOpen(false); });

  function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 20); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
