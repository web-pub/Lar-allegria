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

// =====================================================================
// RÈGLE FIXE D'HÉLÈNE (V01-084) : compteur de pages SANS cookie.
// Une page vue ajoute +1 au compteur du jour pour cette page, et +1 pour
// la provenance (Google, Facebook, direct…) à l'arrivée sur le site.
// Rien n'est écrit sur l'appareil du visiteur (ni cookie, ni stockage
// local), aucune adresse IP ni identifiant n'est enregistré.
// Collection Firestore "stats_vues" : documents « AAAA-MM-JJ__cle »,
// champs n, jour, cle. Lecture réservée au super admin.
// =====================================================================
(function () {
  var PROJET = 'lar-allegria';
  var CLE_API = 'AIzaSyDjm0tOjFpQ3V5_zEYyKsMf_X7F9bLx1ek';
  try {
    if (navigator.webdriver || !/github\.io$|lar-allegria/.test(location.hostname)) return;
    var chemin = location.pathname.replace(/^\/Lar-allegria\//i, '').replace(/^\//, '');
    var page = chemin.replace(/\.html$/, '').replace(/\//g, '-') || 'index';
    if (page === 'article') {
      var s = new URLSearchParams(location.search).get('slug') || '';
      page = 'blog-' + s;
    }
    page = page.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 85);
    if (!page || /^(admin|espace-membre|connexion|tarifs)$/.test(page)) return;
    var cles = ['p-' + page];
    var ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    if (ref !== location.hostname) {
      var src = !ref ? 'direct'
        : /(^|\.)google\./.test(ref) ? 'google'
        : /bing\.|duckduckgo|ecosia|qwant|yahoo/.test(ref) ? 'autre-moteur'
        : /facebook\.|fb\.|messenger/.test(ref) ? 'facebook'
        : /instagram\./.test(ref) ? 'instagram'
        : 'autre-site';
      cles.push('s-' + src);
    }
    var d = new Date();
    var jour = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Brussels' }).format(d);
    var base = 'projects/' + PROJET + '/databases/(default)/documents/stats_vues/';
    var writes = cles.map(function (c) {
      return {
        update: { name: base + jour + '__' + c, fields: { jour: { stringValue: jour }, cle: { stringValue: c } } },
        updateMask: { fieldPaths: ['jour', 'cle'] },
        updateTransforms: [{ fieldPath: 'n', increment: { integerValue: '1' } }]
      };
    });
    fetch('https://firestore.googleapis.com/v1/projects/' + PROJET + '/databases/(default)/documents:commit?key=' + CLE_API, {
      method: 'POST', keepalive: true, credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: writes })
    }).catch(function () {});
  } catch (e) {}
})();

// V01-098 : galop du cheval dans le logo de l'en-tête (chargé seulement sur les pages qui ont le logo).
(function () {
  if (!document.querySelector('.brand-logo')) return;
  var moi = document.currentScript && document.currentScript.src;
  var s = document.createElement('script');
  s.src = moi ? moi.replace(/nav\.js(\?.*)?$/, 'galop-logo.js$1') : 'assets/galop-logo.js';
  s.defer = true;
  document.head.appendChild(s);
})();
