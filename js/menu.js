document.addEventListener('DOMContentLoaded', function () {
  const hamburger = document.querySelector('header .hamburger');
  const navMenu = document.querySelector('header nav ul');

  if (!hamburger || !navMenu || hamburger.dataset.menuBound === 'true') return;
  hamburger.dataset.menuBound = 'true';

  function closeMenu() {
    hamburger.classList.remove('open');
    navMenu.classList.remove('show');
    hamburger.setAttribute('aria-expanded', 'false');
  }

  hamburger.addEventListener('click', function (e) {
    e.stopImmediatePropagation();
    const isOpen = navMenu.classList.toggle('show');
    hamburger.classList.toggle('open', isOpen);
    hamburger.setAttribute('aria-expanded', String(isOpen));
  });

  navMenu.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('click', function (e) {
    if (navMenu.classList.contains('show') && !navMenu.contains(e.target) && !hamburger.contains(e.target)) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });
});