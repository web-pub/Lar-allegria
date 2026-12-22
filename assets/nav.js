// Projet : Larallegria — Version V01-065
// Menu hamburger (smartphone) — commun à toutes les pages publiques.
(function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('main-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', function () {
    var isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', isOpen);
  });
})();

// V01-073 : effet 3D sur les cartes (règle fixe d'Hélène). La carte s'incline
// doucement vers la souris. Rien sur écran tactile ni si l'appareil demande
// moins d'animations.
(function () {
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SEL = '.link-card, .activity-card, .media-card, .contact-card, .horse-card, .blog-carte, .article-suite-carte, .card-grid > *';
  var MAX = 6; // degrés
  function brancher(el) {
    if (el.dataset.effet3d) return;
    el.dataset.effet3d = '1';
    el.classList.add('effet-3d');
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--ry', (x * MAX * 2).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-y * MAX * 2).toFixed(2) + 'deg');
      el.classList.add('actif');
    });
    el.addEventListener('pointerleave', function () {
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
      el.classList.remove('actif');
    });
  }
  function tout() { document.querySelectorAll(SEL).forEach(brancher); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tout); else tout();
  // Cartes ajoutées plus tard (blog, événements chargés depuis la base).
  var attente = false;
  new MutationObserver(function () { if (attente) return; attente = true; requestAnimationFrame(function () { attente = false; tout(); }); }).observe(document.documentElement, { childList: true, subtree: true });
})();
