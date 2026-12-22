// Lar'Allegria — V01-080
// © 2026 Hélène Laruelle. Tous droits réservés.
// ==========================================================================
// POINT ROUGE « NOUVEL ARTICLE » (règle d'Hélène, même chose sur les 3 sites)
// --------------------------------------------------------------------------
// Espace membre : la tuile « Blog » porte un point rouge et un encart
// « Nouveau » s'affiche en haut de l'accueil quand un article est paru depuis
// la dernière visite du blog. Pages blog : on note la date de la visite.
// Seule donnée gardée : la date de la dernière visite, dans ce navigateur
// (localStorage), jamais envoyée ailleurs. Premier passage : seulement les
// articles des 14 derniers jours.
// ==========================================================================
(function () {
  const CLE = 'larallegria_blog_vu';
  const lire = () => { try { return localStorage.getItem(CLE) || ''; } catch (e) { return ''; } };
  const marquer = () => { try { localStorage.setItem(CLE, new Date().toISOString()); } catch (e) { /* stockage refusé */ } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slugOk = s => typeof s === 'string' && /^[a-z0-9-]{1,90}$/.test(s);

  const tuile = document.getElementById('tabBlogLien');
  if (!tuile) { marquer(); return; } // page du blog ou d'un article

  tuile.addEventListener('click', marquer);

  (async () => {
    let articles = [];
    try {
      const rep = await fetch('blog/articles.json?t=' + Math.floor(Date.now() / 600000), { cache: 'no-cache' });
      const donnees = rep.ok ? await rep.json() : { articles: [] };
      const maintenant = new Date();
      articles = (donnees.articles || [])
        .map(a => ({ ...a, date: new Date(a.date) }))
        .filter(a => slugOk(a.id) && a.titre && !isNaN(a.date) && a.date <= maintenant)
        .sort((x, y) => y.date - x.date);
    } catch (e) { return; }
    const vu = lire();
    const seuil = vu ? new Date(vu) : new Date(Date.now() - 14 * 864e5);
    const nouveaux = articles.filter(a => a.date > seuil);
    tuile.classList.toggle('has-unread', nouveaux.length > 0);
    if (!nouveaux.length) return;
    const [premier, ...autres] = nouveaux;
    const encart = document.createElement('div');
    encart.className = 'encart-nouveau-blog';
    encart.innerHTML = `
      <span class="etiquette-nouveau">Nouveau sur le blog</span>
      <h3>${esc(premier.titre)}</h3>
      <p>${esc(premier.enBref || '')}</p>
      <a class="btn-sm primary" href="blog/${premier.id}.html">Lire l'article</a>
      ${autres.length ? `<p class="encart-autres">Aussi paru depuis votre dernière visite : ${autres.slice(0, 3).map(a => `<a href="blog/${a.id}.html">${esc(a.titre)}</a>`).join(', ')}</p>` : ''}`;
    encart.querySelectorAll('a').forEach(a => a.addEventListener('click', marquer));
    const accueil = document.getElementById('panel-accueil');
    if (accueil) accueil.prepend(encart);
  })();
})();
