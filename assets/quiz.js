// Lar'Allegria — quiz et fiche A4 du magazine jeunesse « Sacrés Sabots ! » (V01-072)
// Aucune donnée n'est envoyée : tout se passe dans le navigateur.
(function () {
  function verifier(fs) {
    var choix = fs.querySelector('input:checked');
    var expl = fs.querySelector('.quiz-explic');
    var verdict = fs.querySelector('.quiz-verdict');
    if (!choix) { verdict.textContent = 'Choisis une réponse.'; expl.hidden = false; return; }
    var bonne = fs.getAttribute('data-bonne');
    fs.querySelectorAll('label').forEach(function (l, i) {
      l.classList.toggle('juste', String(i) === bonne);
      l.classList.toggle('faux', l.contains(choix) && String(i) !== bonne);
    });
    var ok = choix.value === bonne;
    fs.classList.toggle('reussi', ok);
    verdict.textContent = ok ? 'Bravo !' : 'Pas tout à fait.';
    expl.hidden = false;
    var quiz = fs.closest('.rubrique') || document;
    var toutes = quiz.querySelectorAll('.quiz-q'), faites = 0, bonnes = 0;
    toutes.forEach(function (q) { if (!q.querySelector('.quiz-explic').hidden && q.querySelector('input:checked')) { faites++; if (q.classList.contains('reussi')) bonnes++; } });
    var score = quiz.querySelector('.quiz-score');
    if (!score) { score = document.createElement('p'); score.className = 'quiz-score'; score.setAttribute('aria-live', 'polite'); toutes[toutes.length - 1].after(score); }
    score.textContent = faites === toutes.length ? 'Ton score : ' + bonnes + ' sur ' + toutes.length + (bonnes === toutes.length ? '. Tu es un vrai pro des sabots !' : '. Relis l\'article et retente ta chance !') : '';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.btn-quiz');
    if (b) verifier(b.closest('.quiz-q'));
    if (e.target.closest('[data-imprimer-fiche]')) {
      document.body.classList.add('impression-fiche');
      window.print();
    }
  });
  window.addEventListener('afterprint', function () { document.body.classList.remove('impression-fiche'); });
})();
