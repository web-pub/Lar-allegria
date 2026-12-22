// ===================================================================
// Lar'Allegria — référencement automatique à chaque sortie d'article (V01-073)
// RÈGLE FIXE D'HÉLÈNE (en dur) : chaque nouvel article est signalé aux moteurs
// de recherche dès sa parution, sans intervention.
//
// 1. Flux RSS blog/flux.xml (les moteurs et lecteurs de flux le suivent).
// 2. IndexNow : Bing, Yandex, Seznam, Naver… reçoivent l'adresse des nouvelles
//    pages. Clé publique dans le fichier <clé>.txt à la racine du site.
// 3. Google Search Console : renvoi du sitemap par l'API, seulement si le secret
//    GSC_COMPTE_SERVICE existe (compte de service ajouté comme utilisateur de
//    la propriété). Sans ce secret : rien, et le journal le dit.
// 4. Texte prêt pour Google Business : google-business/<id>.txt.
// Aucune donnée personnelle n'est envoyée : seulement des adresses de pages.
// ===================================================================
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { createSign } from 'node:crypto';
import { esc, metaDescription, SITE } from '../assets/blog-rendu.js';

const HOTE = new URL(SITE).host;

async function cleIndexNow() {
  const f = (await readdir('.')).find(n => /^[0-9a-f]{32}\.txt$/.test(n));
  return f ? f.slice(0, -4) : null;
}

export async function fluxRss(articles) {
  const items = articles.slice(0, 30).map(a => `  <item>
    <title>${esc(a.titre)}</title>
    <link>${SITE}blog/${a.id}.html</link>
    <guid isPermaLink="true">${SITE}blog/${a.id}.html</guid>
    <pubDate>${a.date.toUTCString()}</pubDate>
    <description>${esc(metaDescription(a.description || a.enBref))}</description>
  </item>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Blog de Lar'Allegria</title>
  <link>${SITE}blog.html</link>
  <atom:link href="${SITE}blog/flux.xml" rel="self" type="application/rss+xml"/>
  <description>Articles sur les chevaux et l'équitation, et le magazine jeunesse « Sacrés Sabots ! ».</description>
  <language>fr-BE</language>
${items}
</channel>
</rss>
`;
  let avant = ''; try { avant = await readFile('blog/flux.xml', 'utf8'); } catch (e) { /* premier passage */ }
  if (xml !== avant) { await writeFile('blog/flux.xml', xml); console.log('Flux RSS mis à jour.'); }
}

async function indexNow(urls) {
  const cle = await cleIndexNow();
  if (!cle) { console.log('IndexNow : fichier de clé absent.'); return false; }
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOTE, key: cle, keyLocation: SITE + cle + '.txt', urlList: urls })
  });
  console.log(`IndexNow : ${urls.length} adresse(s), réponse HTTP ${r.status}.`);
  return r.status === 200 || r.status === 202;
}

async function jetonGoogle(compte) {
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const maintenant = Math.floor(Date.now() / 1000);
  const entete = b64({ alg: 'RS256', typ: 'JWT' });
  const corps = b64({ iss: compte.client_email, scope: 'https://www.googleapis.com/auth/webmasters', aud: 'https://oauth2.googleapis.com/token', iat: maintenant, exp: maintenant + 600 });
  const signature = createSign('RSA-SHA256').update(entete + '.' + corps).sign(compte.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${entete}.${corps}.${signature}` }) });
  if (!r.ok) throw new Error('Jeton Google refusé : HTTP ' + r.status);
  return (await r.json()).access_token;
}

async function searchConsole() {
  if (!process.env.GSC_COMPTE_SERVICE) { console.log('Search Console : secret GSC_COMPTE_SERVICE absent, sitemap non renvoyé (Google le relit seul).'); return false; }
  const jeton = await jetonGoogle(JSON.parse(process.env.GSC_COMPTE_SERVICE));
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/sitemaps/${encodeURIComponent(SITE + 'sitemap.xml')}`;
  const r = await fetch(url, { method: 'PUT', headers: { Authorization: 'Bearer ' + jeton } });
  console.log(`Search Console : sitemap renvoyé, réponse HTTP ${r.status}.`);
  return r.ok;
}

export function texteGoogleBusiness(a) {
  const t = `${a.titre}\n\n${a.enBref}\n\nÀ lire sur le blog de Lar'Allegria : ${SITE}blog/${a.id}.html`;
  return t.length <= 1500 ? t : `${a.titre}\n\n${metaDescription(a.enBref)}\n\nÀ lire sur le blog : ${SITE}blog/${a.id}.html`;
}

// À appeler après la fabrication des pages et du sitemap.
// etat.references garde la trace des articles déjà signalés.
export async function referencer(articles, etat, { essai = false } = {}) {
  await fluxRss(articles);
  etat.references = etat.references || {};
  const nouveaux = articles.filter(a => !etat.references[a.id]);
  if (!nouveaux.length) { console.log('Référencement : aucun nouvel article.'); return; }
  await mkdir('google-business', { recursive: true });
  for (const a of nouveaux) await writeFile(`google-business/${a.id}.txt`, texteGoogleBusiness(a) + '\n');
  if (essai) { console.log('Référencement (essai à blanc) : ' + nouveaux.map(a => a.id).join(', ')); return; }
  const urls = [...nouveaux.map(a => `${SITE}blog/${a.id}.html`), SITE + 'blog.html', SITE + 'sitemap.xml'];
  let ok = false;
  try { ok = await indexNow(urls); } catch (e) { console.log('IndexNow : échec (' + e.message + ').'); }
  try { await searchConsole(); } catch (e) { console.log('Search Console : échec (' + e.message + ').'); }
  const le = new Date().toISOString();
  for (const a of nouveaux) etat.references[a.id] = { le, indexNow: ok };
}
