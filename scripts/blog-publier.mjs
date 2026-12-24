// ===================================================================
// Lar'Allegria — publication du blog (V01-068)
// Lancé par .github/workflows/blog-publier.yml, le mercredi après 18 h 30.
//
// 1. Lit dans Firestore les articles dont la date de publication est passée
//    (lecture publique, aucune clé secrète : la règle n'autorise rien d'autre).
// 2. Fabrique une vraie page HTML par article : blog/<id>.html (meilleur pour
//    Google que la page dynamique article.html, qui sert seulement de secours).
// 3. Met à jour sitemap.xml, puis référence les nouveaux articles
//    (flux RSS, IndexNow, Search Console, texte Google Business).
// 4. Publie les nouveaux articles sur la page Facebook de Lara, seulement si
//    les secrets FB_PAGE_ID et FB_PAGE_TOKEN existent (sinon : rien).
//    Le jeton n'est jamais affiché dans les journaux.
// Lancement à la main : ESSAI_A_BLANC=true n'envoie rien à Facebook.
// ===================================================================
import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { referencer } from './referencement.mjs';
import { esc, articleHtml, ldArticle, voisins, slugValide, imageSure, SITE, metaDescription, titrePage } from '../assets/blog-rendu.js';

const PROJET = 'lar-allegria';
// 22/12/2026 : lecture publique sans clé (les règles Firestore autorisent ces lectures ;
// la clé du site est limitée à son adresse).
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

// La base ne donne aucune liste au public (règle V01-069) : on lit les articles
// un par un, d'après la liste des identifiants de scripts/photos-blog.json.
// Un article pas encore paru répond 403 : il est ignoré.
async function articlesPublies() {
  if (SOURCE) {
    const brut = JSON.parse(await readFile(SOURCE, 'utf8'));
    return brut.map(a => ({ ...a, date: new Date(a.datePublication) })).filter(a => a.date <= new Date());
  }
  const ids = JSON.parse(await readFile('scripts/photos-blog.json', 'utf8')).photos.map(p => p.article);
  // V01-074 : les articles créés dans l'onglet Blog de l'administration sont
  // listés dans articles_blog_index/ids (identifiants seulement, lecture publique).
  const ri = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJET}/databases/(default)/documents/articles_blog_index/ids`);
  if (ri.ok) ids.push(...(champ((await ri.json()).fields?.ids) || []));
  else if (ri.status !== 404) throw new Error('Lecture de la liste des articles impossible : HTTP ' + ri.status);
  const base = `https://firestore.googleapis.com/v1/projects/${PROJET}/databases/(default)/documents/articles_blog/`;
  const out = [];
  for (const id of [...new Set(ids.filter(slugValide))]) {
    const r = await fetch(base + id);
    if (r.status === 403 || r.status === 404) continue;           // pas encore paru, ou absent
    if (!r.ok) throw new Error('Lecture Firestore impossible pour ' + id + ' : HTTP ' + r.status);
    const f = (await r.json()).fields || {};
    const a = { id };
    for (const k of ['titre', 'titreSeo', 'enBref', 'description', 'categorie', 'contenu', 'image', 'imageAlt', 'imageAuteur', 'theme', 'motsCles']) a[k] = champ(f[k]);
    a.date = new Date(champ(f.datePublication));
    if (a.date <= new Date()) out.push(a);
  }
  return out;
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
  s = remplacer(s, /<title>[^<]*<\/title>/, `<title>${esc(titrePage(a))}</title>`);
  s = remplacer(s, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(metaDescription(a.description || a.enBref))}">`);
  s = remplacer(s, /<meta name="robots" content="noindex, follow">\n?/, '');
  s = remplacer(s, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  s = remplacer(s, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(titrePage(a))}">`);
  s = remplacer(s, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(metaDescription(a.description || a.enBref))}">`);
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
  // Une entrée <url> peut tenir sur plusieurs lignes : on lit les blocs entiers, pas les lignes.
  const fixes = (xml.match(/<url>[\s\S]*?<\/url>/g) || [])
    .filter(b => !b.includes('/blog/'))
    .map(b => '  ' + b.replace(/\s*\n\s*/g, ''));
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
// Liste publique lue par blog.html et « À lire aussi » (sans le texte complet).
const liste = articles.map(a => ({ id: a.id, titre: a.titre, enBref: a.enBref, theme: a.theme, image: a.image, date: a.date.toISOString() }));
const listeJson = JSON.stringify({ maj: articles.length ? articles[0].date.toISOString() : null, articles: liste }, null, 1) + '\n';
let ancienne = ''; try { ancienne = await readFile('blog/articles.json', 'utf8'); } catch (e) { /* premier passage */ }
if (listeJson !== ancienne) { await writeFile('blog/articles.json', listeJson); console.log('Liste du blog mise à jour.'); }

let etat = { publies: {} };
try { etat = JSON.parse(await readFile(ETAT, 'utf8')); } catch (e) { /* premier passage */ }
// Référencement automatique de chaque nouvel article (règle fixe, voir referencement.mjs).
// Au tout premier passage, les articles déjà en ligne sont aussi signalés.
if (!SOURCE) await referencer(articles, etat, { essai: ESSAI });
await writeFile(ETAT, JSON.stringify(etat, null, 2) + '\n');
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
