// Projet : Larallegria — Version V01-105
// © 2026 Hélène Laruelle. Tous droits réservés.
// ==========================================================================
// AFFICHAGE SANS « SAUT » (règle d'Hélène, en dur sur tous ses sites)
// --------------------------------------------------------------------------
// Les textes modifiables (id « site-… ») et les zones remplies depuis
// Firebase (id « zone… ») ne doivent jamais montrer d'abord une version
// provisoire (texte d'origine, « Chargement… ») qui change ensuite sous les
// yeux du visiteur.
// 1. Chargé dans <head> : ces éléments sont masqués (la place est gardée).
// 2. Dès que la page est lue : la dernière version vue dans ce navigateur
//    est remise en place et montrée aussitôt.
// 3. Quand Firebase répond, la page met la bonne version et l'élément est
//    montré. Au plus tard après 1,5 s, tout est montré quoi qu'il arrive.
// 4. En quittant la page, la version affichée est gardée pour la prochaine
//    visite. Uniquement des contenus publics, aucune donnée personnelle.
// ==========================================================================
(function () {
  var racine = document.documentElement;
  var CLE = 'larallegria_affichage_' + location.pathname + location.search;
  var CIBLES = '[id^="site-"], [id^="zone"]';
  racine.classList.add('contenu-en-attente');
  setTimeout(function () { racine.classList.remove('contenu-en-attente'); }, 1500);

  var ZONE = function (el) { return el.id.indexOf('zone') === 0; };
  function marquer(el) { el.classList.add('contenu-pret'); }
  function toutMarquer(prefixe) {
    document.querySelectorAll('[id^="' + prefixe + '"]').forEach(marquer);
  }

  function lire() { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { return null; } }
  function garder() {
    var copie = {};
    document.querySelectorAll(CIBLES).forEach(function (el) {
      if (!el.classList.contains('contenu-pret')) return;
      var estZone = ZONE(el);
      var valeur = estZone ? el.innerHTML : el.textContent;
      if (estZone && /Chargement/.test(el.textContent)) return;
      if (valeur.length < 200000) copie[el.id] = { z: estZone, v: valeur };
    });
    try { localStorage.setItem(CLE, JSON.stringify(copie)); } catch (e) { /* stockage refusé ou plein */ }
  }

  // Chaque élément est pris en charge dès qu'il existe, même pendant la
  // lecture de la page (scripts Firebase qui la ralentissent).
  var copieLue = null;
  function preparer(el) {
    if (el.dataset.sansSautVu) return;
    el.dataset.sansSautVu = '1';
    if (copieLue === null) copieLue = lire() || {};
    var c = copieLue[el.id];
    var estZone = ZONE(el);
    if (c && (!estZone || /Chargement/.test(el.textContent))) {
      // Copie faite par ce même site dans ce navigateur (même origine).
      if (c.z) el.innerHTML = c.v; else el.textContent = c.v;
      marquer(el);
    } else if (estZone && !/Chargement/.test(el.textContent)) {
      marquer(el); // déjà remplie par la page
    }
    if (estZone) {
      new MutationObserver(function () {
        if (!/Chargement/.test(el.textContent)) marquer(el);
      }).observe(el, { childList: true, subtree: true, characterData: true });
    }
  }
  function balayer() { document.querySelectorAll(CIBLES).forEach(preparer); }
  (function boucle() {
    balayer();
    if (document.readyState === 'loading') requestAnimationFrame(boucle);
  })();
  function auPlusTot() { balayer(); }
  document.addEventListener('readystatechange', auPlusTot);
  document.addEventListener('DOMContentLoaded', auPlusTot);
  window.addEventListener('pagehide', garder);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') garder(); });

  // Appelé par la page quand les textes « site-… » ont reçu la réponse de Firebase.
  window.AffichageSansSaut = { pret: function () { toutMarquer('site-'); } };
})();
