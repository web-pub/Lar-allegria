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
  enfants: 'Sacrés Sabots ! (jeunesse)'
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

// Texte : paragraphes séparés par une ligne vide.
//   ## Titre            intertitre (ouvre une rubrique)
//   - élément           liste (toutes les lignes du bloc)
//   ![légende](assets/sacres-sabots/x.svg)   schéma ou image du site
//   >> Titre            encadré (« Le savais-tu ? »…) ; lignes suivantes = texte
//   Q: question / - mauvaise réponse / + bonne réponse / = explication   (quiz)
// Rubriques imprimées sur la fiche A4 (magazine jeunesse) :
const FICHE = ['ce que tu dois retenir', 'les mots des pros', 'le défi du mois', 'vrai ou faux ?'];
const SCHEMA = /^!\[([^\]\n]{1,200})\]\((assets\/[a-z0-9\-\/]+\.(svg|webp|jpg|png))\)$/i;
// RÈGLE FIXE D'HÉLÈNE (en dur, ne pas retirer) : une méta-description fait au plus
// 155 caractères (limite d'affichage de Google). Au-delà, coupure au dernier mot
// entier, puis « … ». Utilisée pour <meta name="description">, og:description et
// les données Google (BlogPosting).
export const META_MAX = 155;
export function metaDescription(texte) {
  const t = String(texte || '').replace(/\s+/g, ' ').trim();
  if (t.length <= META_MAX) return t;
  const coupe = t.slice(0, META_MAX - 1);
  const dernier = coupe.lastIndexOf(' ');
  return (dernier > 80 ? coupe.slice(0, dernier) : coupe).replace(/[\s,;:.!?…-]+$/, '') + '…';
}

// RÈGLE FIXE D'HÉLÈNE (en dur, ne pas retirer) : le titre de page (<title>, og:title)
// fait au plus 60 caractères pour ne pas être coupé par Google. On prend le titre court
// « titreSeo » de l'article (sinon le titre complet), suivi de « | Lar'Allegria » s'il
// reste la place ; au-delà, coupure au dernier mot entier. Le grand titre (H1) de la
// page garde le titre complet.
export const TITRE_MAX = 60;
const SUFFIXE_TITRE = " | Lar'Allegria";
export function titrePage(a) {
  const t = String(a.titreSeo || a.titre || '').replace(/\s+/g, ' ').trim();
  if (t.length + SUFFIXE_TITRE.length <= TITRE_MAX) return t + SUFFIXE_TITRE;
  if (t.length <= TITRE_MAX) return t;
  const coupe = t.slice(0, TITRE_MAX - 1);
  const dernier = coupe.lastIndexOf(' ');
  return (dernier > 30 ? coupe.slice(0, dernier) : coupe).replace(/[\s,;:.!?…-]+$/, '') + '…';
}

export function corpsHtml(contenu, cle = 'q') {
  const blocs = String(contenu || '').replace(/\r/g, '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
  let nq = 0;
  const parts = blocs.map(b => {
    if (b.startsWith('## ')) return { h2: b.slice(3).trim() };
    if (b.startsWith('### ')) return { html: `<h3>${esc(b.slice(4).trim())}</h3>` };
    const lignes = b.split('\n').map(l => l.trim());
    const m = lignes.length === 1 && lignes[0].match(SCHEMA);
    if (m && !m[2].includes('..')) return { html: `<figure class="schema"><img src="${m[2]}" alt="${esc(m[1])}" loading="lazy"><figcaption>${esc(m[1])}</figcaption></figure>` };
    if (lignes[0].startsWith('>> ')) {
      return { html: `<aside class="encadre"><p class="encadre-titre">${esc(lignes[0].slice(3))}</p>${lignes.slice(1).map(l => `<p>${liens(esc(l))}</p>`).join('')}</aside>` };
    }
    if (lignes[0].startsWith('Q: ')) {
      nq += 1;
      const opts = lignes.filter(l => /^[-+] /.test(l));
      const bonne = opts.findIndex(l => l.startsWith('+ '));
      const expl = (lignes.find(l => l.startsWith('= ')) || '= ').slice(2);
      const nom = `${cle}-${nq}`;
      return { html: `<fieldset class="quiz-q" data-bonne="${bonne}"><legend>${esc(lignes[0].slice(3))}</legend>${opts.map((o, i) => `<label><input type="radio" name="${nom}" value="${i}"> <span>${esc(o.slice(2))}</span></label>`).join('')}<button type="button" class="btn-quiz">Vérifier</button><p class="quiz-explic" hidden><strong class="quiz-verdict"></strong> ${esc(expl)}</p></fieldset>` };
    }
    // V01-096 : tableau simple au format « | a | b | » (1re ligne = en-têtes, 2e = |---|).
    if (lignes.length >= 3 && lignes.every(l => l.startsWith('|') && l.endsWith('|')) && /^\|[\s:|-]+\|$/.test(lignes[1])) {
      const cel = l => l.slice(1, -1).split('|').map(c => liens(esc(c.trim())));
      const tete = cel(lignes[0]);
      return { html: `<div class="table-article"><table><thead><tr>${tete.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${lignes.slice(2).map(l => `<tr>${cel(l).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` };
    }
    if (lignes.every(l => /^\d+\. /.test(l))) {
      const debut = parseInt(lignes[0], 10);
      return { html: `<ol${debut > 1 ? ` start="${debut}"` : ''}>${lignes.map(l => `<li>${liens(esc(l.replace(/^\d+\. /, '')))}</li>`).join('')}</ol>` };
    }
    if (lignes.every(l => l.startsWith('- '))) return { html: `<ul>${lignes.map(l => `<li>${liens(esc(l.slice(2)))}</li>`).join('')}</ul>` };
    return { html: `<p>${liens(esc(lignes.join(' ')))}</p>` };
  });
  // regroupement en rubriques (une par intertitre)
  // Une rubrique « Correction… » se replie : les réponses restent cachées jusqu'au clic.
  let out = '', ouvert = '';
  for (const p of parts) {
    if (p.h2 !== undefined) {
      if (ouvert) out += `</${ouvert}>\n`;
      if (/^correction/i.test(p.h2)) {
        out += `<details class="rubrique reponses"><summary>${esc(p.h2)} : voir les réponses</summary>\n`; ouvert = 'details';
      } else {
        const fiche = FICHE.some(f => p.h2.toLowerCase().startsWith(f)) ? ' fiche' : '';
        out += `<section class="rubrique${fiche}"><h2>${liens(esc(p.h2))}</h2>\n`; ouvert = 'section';
      }
    } else out += p.html + '\n';
  }
  if (ouvert) out += `</${ouvert}>\n`;
  return out;
}

export function nbMots(contenu) {
  return String(contenu || '').replace(/^!\[.*$/gm, '').replace(/^(>> |Q: |[-+=] |#+ |\d+\. )/gm, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^## /gm, '').split(/\s+/).filter(Boolean).length;
}

// Article complet (partie centrale de la page).
export function articleHtml(a, autres = []) {
  const img = imageSure(a.image);
  const minutes = Math.max(2, Math.round(nbMots(a.contenu) / 220));
  const suite = autres.slice(0, 3);
  return `
<article class="article-blog${a.theme === 'enfants' ? ' article-enfants' : ''}">
  <header class="article-tete">
    <p class="article-meta"><span>${esc(THEMES[a.theme] || 'Blog')}</span> · <time datetime="${a.date ? a.date.toISOString() : ''}">${esc(dateFr(a.date))}</time> · ${minutes} min de lecture</p>
    <h1>${esc(a.titre)}</h1>
  </header>
  ${img ? `<figure class="article-photo"><img src="${img}" width="1200" height="630" alt="${esc(a.imageAlt || a.titre)}"><figcaption>Photo${a.imageAuteur ? ' : ' + esc(a.imageAuteur) : ''} (Unsplash)</figcaption></figure>` : ''}
  ${a.theme === 'enfants' ? `<p class="sacres-sabots-bandeau"><img class="mascotte" src="assets/sacres-sabots/lucero-tete.webp" alt="" width="52" height="52"><span>Sacrés Sabots !</span> Le magazine des jeunes curieux du monde équestre, avec Lucero, notre cheval espagnol malicieux. <button type="button" class="btn-fiche" data-imprimer-fiche>Imprimer la fiche</button></p>` : ''}
  <aside class="article-enbref" aria-label="En bref"><p class="article-enbref-titre">En bref</p><p>${esc(a.enBref)}</p></aside>
  <div class="article-corps">
${corpsHtml(a.contenu, 'q-' + a.id)}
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
    description: metaDescription(a.description || a.enBref),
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
