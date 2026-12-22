// ==========================================================================
// Lar'Allegria — mise en forme des articles du blog (V01-068)
// Module partagé : utilisé par le navigateur (blog.html, article.html) et par
// le script GitHub qui fabrique les pages statiques (scripts/blog-publier.mjs).
// Tout texte venant de la base est échappé. Seuls les liens internes écrits
// [texte](page.html) ou [texte](blog/slug.html) deviennent des liens.
// ==========================================================================

export const SITE = 'https://web-pub.github.io/Lar-allegria/';

export const THEMES = {
  soins: 'Soins et bien-être',
  equitation: 'Apprendre et comprendre',
  culture: 'Chevaux espagnols',
  club: 'Vie du club et humour',
  pratique: 'Conseils pratiques',
  enfants: 'Pour les enfants'
};

const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];

export function esc(t) {
  return String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Identifiant d'article = nom de la page : minuscules, chiffres, tirets.
export function slugValide(s) {
  return /^[a-z0-9]+(?:-[a-z0-9]+){0,12}$/.test(String(s || '')) && String(s).length <= 80;
}

// Image : un fichier du site (assets/...) uniquement.
export function imageSure(u) {
  const s = String(u || '').trim();
  return /^assets\/[a-z0-9\-/]+\.(jpg|jpeg|webp|png)$/i.test(s) && !s.includes('..') ? s : '';
}

export function dateFr(d) {
  if (!(d instanceof Date) || isNaN(d)) return '';
  const p = new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d);
  const v = (t) => Number((p.find(x => x.type === t) || {}).value);
  return `${v('day')} ${MOIS[v('month') - 1]} ${v('year')}`;
}

// Liens internes seulement, après échappement.
function liens(texteEchappe) {
  return texteEchappe.replace(/\[([^\]\n]{1,120})\]\(((?:blog\/)?[a-z0-9-]+\.html(?:#[a-z0-9-]+)?)\)/g,
    (m, t, href) => `<a href="${href}">${t}</a>`);
}

// Texte : paragraphes séparés par une ligne vide ; « ## » = intertitre ;
// lignes commençant par « - » = liste.
export function corpsHtml(contenu) {
  const blocs = String(contenu || '').replace(/\r/g, '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
  return blocs.map(b => {
    if (b.startsWith('## ')) return `<h2>${liens(esc(b.slice(3).trim()))}</h2>`;
    const lignes = b.split('\n').map(l => l.trim());
    if (lignes.every(l => l.startsWith('- '))) return `<ul>${lignes.map(l => `<li>${liens(esc(l.slice(2)))}</li>`).join('')}</ul>`;
    return `<p>${liens(esc(lignes.join(' ')))}</p>`;
  }).join('\n');
}

export function nbMots(contenu) {
  return String(contenu || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^## /gm, '').split(/\s+/).filter(Boolean).length;
}

// Article complet (partie centrale de la page).
export function articleHtml(a, autres = []) {
  const img = imageSure(a.image);
  const minutes = Math.max(2, Math.round(nbMots(a.contenu) / 220));
  const suite = autres.slice(0, 3);
  return `
<article class="article-blog">
  <header class="article-tete">
    <p class="article-meta"><span>${esc(THEMES[a.theme] || 'Blog')}</span> · <time datetime="${a.date ? a.date.toISOString() : ''}">${esc(dateFr(a.date))}</time> · ${minutes} min de lecture</p>
    <h1>${esc(a.titre)}</h1>
  </header>
  ${img ? `<figure class="article-photo"><img src="${img}" width="1200" height="630" alt="${esc(a.imageAlt || a.titre)}"><figcaption>Photo${a.imageAuteur ? ' : ' + esc(a.imageAuteur) : ''} (Unsplash)</figcaption></figure>` : ''}
  <aside class="article-enbref" aria-label="En bref"><p class="article-enbref-titre">En bref</p><p>${esc(a.enBref)}</p></aside>
  <div class="article-corps">
${corpsHtml(a.contenu)}
  </div>
  <div class="article-appel">
    <p>Envie d'essayer ? Les cours sont individuels, d'une heure, sur le manège privé de Lara à Grâce-Hollogne.</p>
    <a class="btn btn-primary" href="inscription.html">Faire ma demande d'inscription</a>
    <a class="btn btn-outline-sombre" href="contact.html">Poser une question</a>
  </div>
</article>
${suite.length ? `<section class="article-suite" aria-labelledby="titre-suite">
  <h2 id="titre-suite">À lire aussi</h2>
  <div class="article-suite-grille">
    ${suite.map(o => `<a class="article-suite-carte" href="blog/${o.id}.html">${imageSure(o.image) ? `<img src="${imageSure(o.image)}" alt="" loading="lazy" width="1200" height="630">` : ''}<span>${esc(o.titre)}</span></a>`).join('\n    ')}
  </div>
</section>` : ''}`;
}

// Données Google (BlogPosting) d'un article.
export function ldArticle(a) {
  const url = SITE + 'blog/' + a.id + '.html';
  const img = imageSure(a.image);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: a.titre,
    description: a.description || a.enBref,
    datePublished: a.date ? a.date.toISOString() : undefined,
    dateModified: a.date ? a.date.toISOString() : undefined,
    inLanguage: 'fr-BE',
    mainEntityOfPage: url,
    url,
    image: img ? SITE + img : SITE + 'assets/partage-lar-allegria.jpg',
    keywords: Array.isArray(a.motsCles) ? a.motsCles.join(', ') : undefined,
    wordCount: nbMots(a.contenu),
    author: { '@type': 'Person', name: 'Lara Rossoux', url: SITE + 'lara.html' },
    publisher: { '@id': SITE + '#organisation' }
  };
}

// « À lire aussi » : même thème d'abord, puis les plus proches dans le temps.
export function voisins(a, tous) {
  return tous.filter(o => o.id !== a.id)
    .sort((x, y) => (y.theme === a.theme) - (x.theme === a.theme) || Math.abs(x.date - a.date) - Math.abs(y.date - a.date))
    .slice(0, 3);
}
