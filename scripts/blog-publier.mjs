// ===================================================================
// Lar'Allegria — publication du blog (V01-068)
// Lancé par .github/workflows/blog-publier.yml, le mercredi après 18 h 30.
//
// 1. Lit dans Firestore les articles dont la date de publication est passée
//    (lecture publique, aucune clé secrète : la règle n'autorise rien d'autre).
// 2. Fabrique une vraie page HTML par article : blog/<id>.html (meilleur pour
//    Google que la page dynamique article.html, qui sert seulement de secours).
// 3. Met à jour sitemap.xml.
// 4. Publie les nouveaux articles sur la page Facebook de Lara, seulement si
//    les secrets FB_PAGE_ID et FB_PAGE_TOKEN existent (sinon : rien).
//    Le jeton n'est jamais affiché dans les journaux.
// Lancement à la main : ESSAI_A_BLANC=true n'envoie rien à Facebook.
// ===================================================================
import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { esc, articleHtml, ldArticle, voisins, slugValide, imageSure, SITE } from '../assets/blog-rendu.js';

const PROJET = 'lar-allegria';
const CLE_API = 'AIzaSyDjm0tOjFpQ3V5_zEYyKsMf_X7F9bLx1ek'; // clé publique Firebase (déjà dans le site)
const VERSION_API = process.env.FB_API_VERSION || 'v23.0';
const ETAT = 'facebook-publies.json';
const MAX_FACEBOOK = 2;            // garde-fou : jamais plus de 2 publications d'un coup
const ESSAI = process.env.ESSAI_A_BLANC === 'true';
const SOURCE = process.env.BLOG_SOURCE_JSON; // tests : fichier local au lieu de Firestore

function champ(c) {
  if (!c) return undefined;
  if ('arrayValue' in c) return (c.arrayValue.values || []).map(champ);
  return c.stringValue ?? c.timestampValue ?? c.booleanValue ?? c.integerValue;
}

async function articlesPublies() {
  if (SOURCE) {
    const brut = JSON.parse(await readFile(SOURCE, 'utf8'));
    return brut.map(a => ({ ...a, date: new Date(a.datePublication) })).filter(a => a.date <= new Date());
  }
  const avant = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const url = `https://firestore.googleapis.com/v1/projects/${PROJET}/databases/(default)/documents:runQuery?key=${CLE_API}`;
  const corps = { structuredQuery: {
    from: [{ collectionId: 'articles_blog' }],
    where: { fieldFilter: { field: { fieldPath: 'datePublication' }, op: 'LESS_THAN_OR_EQUAL', value: { timestampValue: avant } } },
    orderBy: [{ field: { fieldPath: 'datePublication' }, direction: 'DESCENDING' }]
  } };
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  if (!r.ok) throw new Error('Lecture Firestore impossible : HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const lignes = await r.json();
  return lignes.filter(l => l.document).map(l => {
    const f = l.document.fields || {};
    const a = { id: l.document.name.split('/').pop() };
    for (const k of ['titre', 'enBref', 'contenu', 'image', 'imageAlt', 'imageAuteur', 'theme', 'motsCles']) a[k] = champ(f[k]);
    a.date = new Date(champ(f.datePublication));
    return a;
  });
}

function remplacer(s, motif, par) {
  if (!motif.test(s)) throw new Error('Modèle article.html : élément introuvable ' + motif);
  return s.replace(motif, par);
}

function pageArticle(modele, a, tous) {
  const url = SITE + 'blog/' + a.id + '.html';
  const img = imageSure(a.image) ? SITE + imageSure(a.image) : SITE + 'assets/partage-lar-allegria.jpg';
  const ld = [ldArticle(a), {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: SITE + 'blog.html' },
      { '@type': 'ListItem', position: 3, name: a.titre, item: url }
    ]
  }].map(o => '<script type="application/ld+json">\n' + JSON.stringify(o, null, 1).replace(/</g, '\\u003c') + '\n</script>').join('\n');

  let s = modele;
  s = remplacer(s, /<title>[^<]*<\/title>/, `<title>${esc(a.titre)} | Lar'Allegria</title>`);
  s = remplacer(s, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(a.enBref)}">`);
  s = remplacer(s, /<meta name="robots" content="noindex, follow">\n?/, '');
  s = remplacer(s, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  s = remplacer(s, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(a.titre)}">`);
  s = remplacer(s, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(a.enBref)}">`);
  s = remplacer(s, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  s = remplacer(s, /<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${img}">`);
  s = remplacer(s, /<!--LD-->/, ld);
  s = remplacer(s, /<div class="container article-zone" id="zoneArticle">[\s\S]*?\n<\/div>\n/,
    `<div class="container article-zone" id="zoneArticle">\n  <p class="fil-ariane-article"><a href="index.html">Accueil</a> › <a href="blog.html">Blog</a></p>\n${articleHtml(a, voisins(a, tous))}\n</div>\n`);
  s = remplacer(s, /<script type="module" id="scriptArticle">[\s\S]*?<\/script>\n?/, '');
  return s;
}

async function majSitemap(articles) {
  const xml = await readFile('sitemap.xml', 'utf8');
  const fixes = xml.split('\n').filter(l => l.includes('<url>') && !l.includes('/blog/'));
  const jour = d => d.toISOString().slice(0, 10);
  const lignes = articles.map(a => `  <url><loc>${SITE}blog/${a.id}.html</loc><lastmod>${jour(a.date)}</lastmod></url>`);
  const nouveau = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...fixes, ...lignes, '</urlset>', ''].join('\n');
  if (nouveau !== xml) { await writeFile('sitemap.xml', nouveau); console.log(`Sitemap : ${articles.length} article(s).`); }
}

function texteFacebook(a) {
  return `${a.titre}\n\n${a.enBref}\n\nL'article complet sur le blog :\n${SITE}blog/${a.id}.html\n\nLar'Allegria by Lara Rossoux, école équestre à Grâce-Hollogne.`;
}

async function publierFacebook(a) {
  const img = imageSure(a.image) ? SITE + imageSure(a.image) : SITE + 'assets/partage-lar-allegria.jpg';
  const params = new URLSearchParams({ url: img, caption: texteFacebook(a), published: 'true', access_token: process.env.FB_PAGE_TOKEN });
  const r = await fetch(`https://graph.facebook.com/${VERSION_API}/${encodeURIComponent(process.env.FB_PAGE_ID)}/photos`, { method: 'POST', body: params });
  const rep = await r.json().catch(() => ({}));
  if (!r.ok || rep.error) throw new Error('Facebook a refusé : ' + (rep.error?.message || 'HTTP ' + r.status));
  return rep.post_id || rep.id;
}

// ---------------------------------------------------------------
const articles = (await articlesPublies()).filter(a => slugValide(a.id) && a.titre && a.enBref && a.contenu && !isNaN(a.date))
  .sort((x, y) => y.date - x.date);
console.log(`${articles.length} article(s) en ligne.`);

const modele = await readFile('article.html', 'utf8');
await mkdir('blog', { recursive: true });
const attendus = new Set();
for (const a of articles) {
  const f = `blog/${a.id}.html`; attendus.add(a.id + '.html');
  const html = pageArticle(modele, a, articles);
  let avant = ''; try { avant = await readFile(f, 'utf8'); } catch (e) { /* nouvelle page */ }
  if (html !== avant) { await writeFile(f, html); console.log('Page : ' + f); }
}
for (const f of await readdir('blog')) {
  if (f.endsWith('.html') && !attendus.has(f)) { await unlink('blog/' + f); console.log('Page retirée : blog/' + f); }
}
await majSitemap(articles);

let etat = { publies: {} };
try { etat = JSON.parse(await readFile(ETAT, 'utf8')); } catch (e) { /* premier passage */ }
const nouveaux = articles.filter(a => !etat.publies[a.id]).slice(0, MAX_FACEBOOK);
if (!nouveaux.length) console.log('Rien de nouveau pour Facebook.');
else if (ESSAI) nouveaux.forEach(a => console.log('--- ESSAI À BLANC (rien n\'est publié) ---\n' + texteFacebook(a)));
else if (!process.env.FB_PAGE_ID || !process.env.FB_PAGE_TOKEN) console.log('Secrets Facebook absents : aucune publication.');
else for (const a of nouveaux) {
  const post = await publierFacebook(a);
  etat.publies[a.id] = { titre: a.titre, le: new Date().toISOString(), post };
  await writeFile(ETAT, JSON.stringify(etat, null, 2) + '\n');
  console.log('Publié sur Facebook : ' + a.titre);
}
