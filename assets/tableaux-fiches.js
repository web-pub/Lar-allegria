// Projet : Larallegria — Version V01-064
// Tableaux de comptabilité lisibles sur smartphone : sous 700 px, chaque
// ligne devient une fiche. Ce script recopie le titre de chaque colonne
// dans data-label sur les cellules (même quand les lignes sont redessinées).
(function () {
  function etiqueter(table) {
    var titres = Array.prototype.map.call(table.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
    Array.prototype.forEach.call(table.querySelectorAll('tbody tr'), function (tr) {
      Array.prototype.forEach.call(tr.children, function (td, i) {
        if (td.hasAttribute('colspan')) { td.classList.add('cellule-pleine'); return; }
        if (titres[i]) td.setAttribute('data-label', titres[i]);
      });
    });
  }
  function surveiller(table) {
    etiqueter(table);
    var corps = table.querySelector('tbody') || table;
    new MutationObserver(function () { etiqueter(table); }).observe(corps, { childList: true, subtree: true });
  }
  function demarrer() { Array.prototype.forEach.call(document.querySelectorAll('table.compta-table'), surveiller); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
