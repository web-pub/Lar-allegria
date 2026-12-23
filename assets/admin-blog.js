// ===================================================================
// Lar'Allegria — onglet « Blog » de l'administration (V01-073)
// RÈGLE FIXE D'HÉLÈNE (V01-077, ne pas retirer) : le blog est toujours
// modifiable par l'admin ET le super admin. Deux sous-onglets : « Blog public »
// (visible sans connexion) et « Infos membres » (réservé aux membres connectés).
// Présenté comme l'onglet Blog du site de Céline (V01-074) : tableau Titre /
// Statut / Mise en ligne, nouvel article, programmer, repasser en brouillon,
// supprimer.
// Les pages publiques sont refaites automatiquement au passage suivant de la
// tâche « Publier le blog » (chaque matin, dimanche 20 h 35, mercredi 14 h 35).
// ===================================================================
import { auth, db, doc, getDoc, getDocs, setDoc, addDoc, deleteDoc, collection, onAuthStateChanged } from './firebase-config.js';
import { esc, imageSure, slugValide, THEMES, TITRE_MAX, META_MAX } from './blog-rendu.js';

const btn = document.getElementById('tabBlogBtn');
const zone = document.getElementById('blogAdmin');
let articles = [];

const deux = n => String(n).padStart(2, '0');
// Date affichée et saisie en heure de Bruxelles (l'appareil peut être ailleurs).
function versChamp(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
function depuisChamp(v) {
  const [j, h] = v.split('T'); const [a, m, d] = j.split('-').map(Number); const [hh, mm] = h.split(':').map(Number);
  let t = Date.UTC(a, m - 1, d, hh, mm);
  for (let i = 0; i < 2; i++) { // corrige le décalage de Bruxelles (heure d'été / d'hiver)
    const vu = versChamp(new Date(t)); const [j2, h2] = vu.split('T');
    const ecart = Date.UTC(...j2.split('-').map((x, k) => k === 1 ? x - 1 : +x), ...h2.split(':').map(Number)) - Date.UTC(a, m - 1, d, hh, mm);
    t -= ecart;
  }
  return new Date(t);
}
const dateLisible = d => new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);

async function charger() {
  zone.innerHTML = '<div class="empty-state">Chargement…</div>';
  const s = await getDocs(collection(db, 'articles_blog'));
  articles = [];
  s.forEach(d => { const a = d.data(); a.id = d.id; a.date = a.datePublication?.toDate?.() || new Date(0); articles.push(a); });
  articles.sort((x, y) => x.date - y.date);
  afficherListe();
}

// V01-087 : filtres au-dessus des colonnes (titre, thème, statut, mois).
// Le filtre reste en place quand la liste se recharge après une modification.
const FILTRE = { texte: '', theme: '', statut: '', mois: '' };
const MOIS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const sansAccent = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cleStatut = a => a.brouillon ? 'brouillon' : (a.date <= new Date() ? 'publie' : 'programme');
const cleMois = a => { if (!a.date || a.date.getTime() === 0) return 'sans'; const c = versChamp(a.date); return c.slice(0, 7); };
const libelleMois = c => c === 'sans' ? 'Sans date' : MOIS_FR[+c.slice(5, 7) - 1] + ' ' + c.slice(0, 4);
function appliquerFiltres() {
  const q = sansAccent(FILTRE.texte.trim());
  let vus = 0;
  zone.querySelectorAll('#blogListe .blog-ligne').forEach(r => {
    const ok = (!q || r.dataset.titre.includes(q)) && (!FILTRE.theme || r.dataset.theme === FILTRE.theme) &&
      (!FILTRE.statut || r.dataset.statut === FILTRE.statut) && (!FILTRE.mois || r.dataset.mois === FILTRE.mois);
    r.hidden = !ok; if (ok) vus++;
  });
  const vide = zone.querySelector('#blogAucun'); if (vide) vide.hidden = vus > 0;
  const n = { brouillon: 0, programme: 0, publie: 0 }; articles.forEach(a => n[cleStatut(a)]++);
  const c = zone.querySelector('#blogCompte');
  if (c) c.textContent = `${vus} article${vus > 1 ? 's' : ''} affiché${vus > 1 ? 's' : ''} sur ${articles.length} : ${n.publie} en ligne, ${n.programme} programmé${n.programme > 1 ? 's' : ''}, ${n.brouillon} brouillon${n.brouillon > 1 ? 's' : ''}.`;
}

function statut(a) {
  if (a.brouillon) return '<span class="badge badge-warn">Brouillon</span>';
  return a.date <= new Date() ? '<span class="badge badge-ok">En ligne</span>' : '<span class="badge badge-neutral">Programmé</span>';
}

// Publication Google Business de la semaine (règle d'Hélène) : texte prêt à
// copier, tiré de l'article paru, à coller dans la fiche Google Business.
function texteGB(a) {
  const url = `https://web-pub.github.io/Lar-allegria/blog/${a.id}.html`;
  return `${a.titre}\n\n${a.enBref || a.description || ''}\n\nÀ lire sur le blog de Lar'Allegria : ${url}`.slice(0, 1500);
}
function carteGB(a) {
  return `<div class="blog-gb"><div><strong>Publication Google Business de la semaine</strong><br><span class="blog-admin-info">Article paru : ${esc(a.titre)} (${dateLisible(a.date)})</span></div>
    <textarea readonly rows="5" id="gbTexte">${esc(texteGB(a))}</textarea>
    <div class="blog-admin-actions" style="justify-content:flex-start"><button class="btn-sm primary" id="gbCopier">Copier le texte</button><a class="btn-sm" href="https://business.google.com/" target="_blank" rel="noopener">Ouvrir Google Business</a></div></div>`;
}

function afficherListe() {
  const tries = [...articles].sort((x, y) => y.date - x.date); // le plus récent en haut, comme chez Céline
  zone.innerHTML = `<div class="section-heading" style="margin-top:0"><p class="blog-admin-info" style="margin:0">${articles.length} articles. Un article programmé se met en ligne tout seul à la date indiquée (le dimanche à 20 h 30, « Sacrés Sabots ! » le premier mercredi du mois à 14 h 30).</p>
    <button class="btn-sm primary" id="blogNouveau">+ Nouvel article</button></div>
  ${(() => { const p = [...articles].filter(x => !x.brouillon && x.date <= new Date()).sort((x, y) => y.date - x.date)[0]; return p ? carteGB(p) : ''; })()}
  <div class="table-wrap table-filtres"><table class="blog-admin-table"><thead><tr><th>Titre</th><th>Statut</th><th>Mise en ligne</th><th></th></tr>
    <tr class="ligne-filtres">
      <th><input id="blogFiltre" type="search" placeholder="Chercher un titre" aria-label="Chercher un titre" value="${esc(FILTRE.texte)}">
        <select id="blogFiltreTheme" aria-label="Filtrer par thème"><option value="">Tous les thèmes</option>${Object.entries(THEMES).map(([k, l]) => `<option value="${esc(k)}"${FILTRE.theme === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></th>
      <th><select id="blogFiltreStatut" aria-label="Filtrer par statut">${[['', 'Tous les statuts'], ['brouillon', 'Non planifiés (brouillons)'], ['programme', 'Programmés'], ['publie', 'En ligne']].map(([v, l]) => `<option value="${v}"${FILTRE.statut === v ? ' selected' : ''}>${l}</option>`).join('')}</select></th>
      <th><select id="blogFiltreMois" aria-label="Filtrer par mois">${[['', 'Tous les mois'], ...[...new Set(articles.map(cleMois))].sort().map(m => [m, libelleMois(m)])].map(([v, l]) => `<option value="${esc(v)}"${FILTRE.mois === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></th>
      <th><button type="button" class="btn-sm" id="blogFiltreEffacer">Effacer les filtres</button></th>
    </tr></thead><tbody id="blogListe">${tries.map(a => `
    <tr class="blog-ligne" data-titre="${esc(sansAccent(a.titre + ' ' + (THEMES[a.theme] || '')))}" data-theme="${esc(a.theme || '')}" data-statut="${cleStatut(a)}" data-mois="${esc(cleMois(a))}">
      <td data-label="Titre"><strong>${esc(a.titre)}</strong><br><span class="blog-admin-info">${esc(THEMES[a.theme] || a.theme || '')}</span>
        ${(a.titreSeo || a.titre).length > TITRE_MAX ? '<span class="badge badge-warn">Titre Google trop long</span>' : ''} ${(a.description || '').length > META_MAX ? '<span class="badge badge-warn">Description trop longue</span>' : ''}</td>
      <td data-label="Statut">${statut(a)}</td>
      <td data-label="Mise en ligne">${dateLisible(a.date)}</td>
      <td><div class="blog-admin-actions">
        <button class="btn-sm" data-modifier="${esc(a.id)}">Modifier</button>
        ${a.brouillon ? `<button class="btn-sm primary" data-programmer="${esc(a.id)}">Programmer</button>` : `<button class="btn-sm" data-brouillon="${esc(a.id)}">Repasser en brouillon</button>`}
        ${a.date > new Date() || a.brouillon ? '' : `<a class="btn-sm" href="blog/${esc(a.id)}.html" target="_blank" rel="noopener">Voir</a>`}
        <button class="btn-sm danger" data-supprimer="${esc(a.id)}">Supprimer</button>
      </div></td>
    </tr>`).join('')}<tr id="blogAucun" hidden><td colspan="4" class="blog-admin-info">Aucun article ne correspond à ces filtres.</td></tr></tbody></table></div>
  <p class="blog-admin-info" id="blogCompte"></p>`;
  const lier = (id, cle, evt) => zone.querySelector(id).addEventListener(evt, e => { FILTRE[cle] = e.target.value; appliquerFiltres(); });
  lier('#blogFiltre', 'texte', 'input'); lier('#blogFiltreTheme', 'theme', 'change'); lier('#blogFiltreStatut', 'statut', 'change'); lier('#blogFiltreMois', 'mois', 'change');
  zone.querySelector('#blogFiltreEffacer').addEventListener('click', () => { Object.keys(FILTRE).forEach(k => { FILTRE[k] = ''; }); afficherListe(); });
  appliquerFiltres();
  zone.querySelector('#blogNouveau').addEventListener('click', () => editer(null));
  const gb = zone.querySelector('#gbCopier');
  if (gb) gb.addEventListener('click', async () => { try { await navigator.clipboard.writeText(zone.querySelector('#gbTexte').value); gb.textContent = 'Texte copié'; } catch (e) { zone.querySelector('#gbTexte').select(); } });
  zone.querySelectorAll('[data-modifier]').forEach(b => b.addEventListener('click', () => editer(b.dataset.modifier)));
  zone.querySelectorAll('[data-programmer]').forEach(b => b.addEventListener('click', () => basculer(b.dataset.programmer, false)));
  zone.querySelectorAll('[data-brouillon]').forEach(b => b.addEventListener('click', () => basculer(b.dataset.brouillon, true)));
  zone.querySelectorAll('[data-supprimer]').forEach(b => b.addEventListener('click', () => supprimer(b.dataset.supprimer)));
}

async function majIndex() {
  await setDoc(doc(db, 'articles_blog_index', 'ids'), { ids: articles.map(a => a.id), maj: new Date() });
}

async function basculer(id, brouillon) {
  const a = articles.find(x => x.id === id); if (!a) return;
  if (brouillon && !confirm('Retirer cet article du blog et le repasser en brouillon ?')) return;
  try { await setDoc(doc(db, 'articles_blog', id), { brouillon }, { merge: true }); a.brouillon = brouillon; afficherListe(); }
  catch (e) { alert('Modification refusée (' + (e.code || 'erreur') + ').'); }
}

async function supprimer(id) {
  const a = articles.find(x => x.id === id); if (!a) return;
  if (!confirm(`Supprimer définitivement l'article « ${a.titre} » ? Cette action ne peut pas être annulée.`)) return;
  try {
    await deleteDoc(doc(db, 'articles_blog', id));
    articles = articles.filter(x => x.id !== id);
    await majIndex();
    afficherListe();
  } catch (e) { alert('Suppression refusée (' + (e.code || 'erreur') + ').'); }
}

// Prochain dimanche libre à 20 h 30 après le dernier article (comme chez Céline).
function prochaineDateLibre() {
  const dims = articles.filter(a => a.theme !== 'enfants').map(a => a.date);
  let d = new Date(Math.max(Date.now(), ...dims.map(x => +x)));
  d = new Date(d.getTime() + 86400000);
  while (new Intl.DateTimeFormat('en', { timeZone: 'Europe/Brussels', weekday: 'short' }).format(d) !== 'Sun') d = new Date(d.getTime() + 86400000);
  return depuisChamp(versChamp(d).slice(0, 10) + 'T20:30');
}

function slugDepuis(titre) {
  let s = titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '');
  if (!s) s = 'article';
  let id = s, n = 2;
  while (articles.some(a => a.id === id)) id = `${s}-${n++}`;
  return id;
}

function compteur(id, max) {
  const el = zone.querySelector('#' + id); const c = zone.querySelector(`[data-compte="${id}"]`);
  const maj = () => { const n = el.value.length; c.textContent = `${n} / ${max}`; c.classList.toggle('trop', n > max); };
  el.addEventListener('input', maj); maj();
}

function editer(id) {
  const nouveau = !id;
  const a = nouveau ? { id: '', titre: '', titreSeo: '', description: '', enBref: '', theme: 'soins', categorie: '', image: '', imageAlt: '', motsCles: [], contenu: '', brouillon: true, date: prochaineDateLibre() }
                    : articles.find(x => x.id === id);
  if (!a) return;
  zone.innerHTML = `<button class="btn-sm" id="blogRetour">← Retour à la liste</button>
  <h3 style="margin:14px 0 4px">${nouveau ? 'Nouvel article' : esc(a.titre)}</h3>
  <p class="blog-admin-info">${nouveau ? 'L\'adresse de la page sera tirée du titre. Date proposée : prochain dimanche libre à 20 h 30.' : 'Adresse : blog/' + esc(a.id) + '.html (ne change pas).'}</p>
  <div class="field"><label for="ba-titre">Titre de l'article (grand titre de la page)</label><input id="ba-titre" value="${esc(a.titre)}"></div>
  <div class="field"><label for="ba-titreSeo">Titre pour Google <span class="hint">(${TITRE_MAX} caractères maximum, coupé au-delà)</span></label><input id="ba-titreSeo" value="${esc(a.titreSeo || '')}"><span class="compteur" data-compte="ba-titreSeo"></span></div>
  <div class="field"><label for="ba-description">Description pour Google <span class="hint">(${META_MAX} caractères maximum)</span></label><textarea id="ba-description" rows="2">${esc(a.description || '')}</textarea><span class="compteur" data-compte="ba-description"></span></div>
  <div class="field"><label for="ba-enBref">En bref</label><textarea id="ba-enBref" rows="3">${esc(a.enBref || '')}</textarea></div>
  <div class="blog-admin-grille">
    <div class="field"><label for="ba-date">Parution (heure de Bruxelles)</label><input id="ba-date" type="datetime-local" value="${versChamp(a.date)}"></div>
    <div class="field"><label for="ba-theme">Thème</label><select id="ba-theme">${Object.entries(THEMES).map(([k, v]) => `<option value="${k}"${k === a.theme ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
    <div class="field"><label for="ba-categorie">Catégorie</label><input id="ba-categorie" value="${esc(a.categorie || '')}"></div>
  </div>
  <div class="field"><label for="ba-image">Photo <span class="hint">(adresse assets/blog/… .jpg)</span></label><input id="ba-image" value="${esc(a.image || '')}"></div>
  <div class="field"><label for="ba-imageAlt">Description de la photo (accessibilité)</label><input id="ba-imageAlt" value="${esc(a.imageAlt || '')}"></div>
  <div class="field"><label for="ba-motsCles">Mots-clés <span class="hint">(séparés par des virgules)</span></label><input id="ba-motsCles" value="${esc((a.motsCles || []).join(', '))}"></div>
  <div class="field"><label for="ba-contenu">Texte <span class="hint">(## intertitre, - liste, 1. liste numérotée, >> encadré, ![légende](assets/….svg) schéma)</span></label><textarea id="ba-contenu" rows="22" class="blog-admin-texte">${esc(a.contenu || '')}</textarea></div>
  <p class="blog-admin-msg" id="blogMsg" role="status"></p>
  <div class="modal-actions"><button class="btn-sm" id="blogAnnuler">Annuler</button>${a.brouillon ? '<button class="btn-sm" id="blogGarder">Garder en brouillon</button><button class="btn-sm primary" id="blogEnregistrer">Programmer</button>' : '<button class="btn-sm primary" id="blogEnregistrer">Enregistrer</button>'}</div>`;
  compteur('ba-titreSeo', TITRE_MAX); compteur('ba-description', META_MAX);
  zone.querySelector('#blogRetour').onclick = zone.querySelector('#blogAnnuler').onclick = afficherListe;
  zone.querySelector('#blogEnregistrer').onclick = () => enregistrer(a, false);
  const garder = zone.querySelector('#blogGarder'); if (garder) garder.onclick = () => enregistrer(a, true);
}

async function enregistrer(a, brouillon) {
  const v = id => zone.querySelector('#ba-' + id).value.trim();
  const msg = zone.querySelector('#blogMsg');
  const erreurs = [];
  if (!v('titre')) erreurs.push('le titre est vide');
  if (v('titreSeo').length > TITRE_MAX) erreurs.push(`le titre pour Google dépasse ${TITRE_MAX} caractères`);
  if (v('description').length > META_MAX) erreurs.push(`la description dépasse ${META_MAX} caractères`);
  if (v('image') && !imageSure(v('image'))) erreurs.push('l\'adresse de la photo doit être du type assets/blog/nom.jpg');
  if (!v('date')) erreurs.push('la date de parution est vide');
  if (!v('contenu')) erreurs.push('le texte est vide');
  if (erreurs.length) { msg.textContent = 'À corriger : ' + erreurs.join(', ') + '.'; msg.className = 'blog-admin-msg erreur'; return; }
  const donnees = {
    titre: v('titre'), titreSeo: v('titreSeo'), description: v('description'), enBref: v('enBref'),
    datePublication: depuisChamp(v('date')), theme: v('theme'), categorie: v('categorie'),
    image: v('image'), imageAlt: v('imageAlt'), contenu: zone.querySelector('#ba-contenu').value,
    motsCles: v('motsCles').split(',').map(x => x.trim()).filter(Boolean),
    brouillon
  };
  const nouveau = !a.id;
  const id = nouveau ? slugDepuis(donnees.titre) : a.id;
  if (!slugValide(id)) { msg.textContent = 'Titre impossible à transformer en adresse de page.'; msg.className = 'blog-admin-msg erreur'; return; }
  try {
    await setDoc(doc(db, 'articles_blog', id), donnees, { merge: true });
    Object.assign(a, donnees, { id, date: donnees.datePublication });
    if (nouveau) { articles.push(a); await majIndex(); }
    articles.sort((x, y) => x.date - y.date);
    if (nouveau) { afficherListe(); return; }
    msg.textContent = 'Enregistré. Le site sera mis à jour au prochain passage de la publication automatique.';
    msg.className = 'blog-admin-msg ok';
  } catch (e) {
    msg.textContent = 'Enregistrement refusé (' + (e.code || 'erreur') + ').'; msg.className = 'blog-admin-msg erreur';
  }
}

// ---------------------------------------------------------------- Infos membres
const zoneInfos = document.getElementById('infosAdmin');
let infos = [], auteur = '';

async function chargerInfos() {
  zoneInfos.innerHTML = '<div class="empty-state">Chargement…</div>';
  const s = await getDocs(collection(db, 'infos_membres'));
  infos = [];
  s.forEach(d => { const x = d.data(); x.id = d.id; x.d = x.date?.toDate?.() || new Date(0); infos.push(x); });
  infos.sort((a, b) => b.d - a.d);
  listeInfos();
}

function listeInfos() {
  if (!infos.length) { zoneInfos.innerHTML = '<div class="empty-state">Aucune info pour le moment.</div>'; return; }
  zoneInfos.innerHTML = `<div class="table-wrap"><table class="blog-admin-table"><thead><tr><th>Titre</th><th>Date</th><th></th></tr></thead><tbody>${infos.map(x => `
    <tr><td data-label="Titre"><strong>${esc(x.titre)}</strong><br><span class="blog-admin-info">${esc((x.texte || '').slice(0, 120))}${(x.texte || '').length > 120 ? '…' : ''}</span></td>
    <td data-label="Mise en ligne">${dateLisible(x.d)}</td>
    <td><div class="blog-admin-actions"><button class="btn-sm" data-info-modifier="${esc(x.id)}">Modifier</button><button class="btn-sm danger" data-info-supprimer="${esc(x.id)}">Supprimer</button></div></td></tr>`).join('')}</tbody></table></div>`;
  zoneInfos.querySelectorAll('[data-info-modifier]').forEach(b => b.addEventListener('click', () => editerInfo(b.dataset.infoModifier)));
  zoneInfos.querySelectorAll('[data-info-supprimer]').forEach(b => b.addEventListener('click', () => supprimerInfo(b.dataset.infoSupprimer)));
}

function editerInfo(id) {
  const x = id ? infos.find(i => i.id === id) : { titre: '', texte: '', d: new Date() };
  if (!x) return;
  zoneInfos.innerHTML = `<button class="btn-sm" id="infoRetour">← Retour à la liste</button>
  <h3 style="margin:14px 0 8px">${id ? 'Modifier l\'info' : 'Nouvelle info pour les membres'}</h3>
  <div class="field"><label for="in-titre">Titre</label><input id="in-titre" maxlength="200" value="${esc(x.titre)}"></div>
  <div class="field"><label for="in-date">Date (heure de Bruxelles)</label><input id="in-date" type="datetime-local" value="${versChamp(x.d)}"></div>
  <div class="field"><label for="in-texte">Texte <span class="hint">(une ligne vide sépare deux paragraphes)</span></label><textarea id="in-texte" rows="12" maxlength="20000">${esc(x.texte)}</textarea></div>
  <p class="blog-admin-msg" id="infoMsg" role="status"></p>
  <div class="modal-actions"><button class="btn-sm" id="infoAnnuler">Annuler</button><button class="btn-sm primary" id="infoEnregistrer">Enregistrer</button></div>`;
  zoneInfos.querySelector('#infoRetour').onclick = zoneInfos.querySelector('#infoAnnuler').onclick = listeInfos;
  zoneInfos.querySelector('#infoEnregistrer').onclick = async () => {
    const titre = zoneInfos.querySelector('#in-titre').value.trim(), texte = zoneInfos.querySelector('#in-texte').value.trim(), dv = zoneInfos.querySelector('#in-date').value;
    const msg = zoneInfos.querySelector('#infoMsg');
    if (!titre || !texte || !dv) { msg.textContent = 'Merci de compléter le titre, la date et le texte.'; msg.className = 'blog-admin-msg erreur'; return; }
    const donnees = { titre, texte, date: depuisChamp(dv), auteur };
    try {
      if (id) await setDoc(doc(db, 'infos_membres', id), donnees);
      else await addDoc(collection(db, 'infos_membres'), donnees);
      await chargerInfos();
    } catch (e) { msg.textContent = 'Enregistrement refusé (' + (e.code || 'erreur') + ').'; msg.className = 'blog-admin-msg erreur'; }
  };
}

async function supprimerInfo(id) {
  const x = infos.find(i => i.id === id); if (!x) return;
  if (!confirm(`Supprimer définitivement l'info « ${x.titre} » ?`)) return;
  try { await deleteDoc(doc(db, 'infos_membres', id)); infos = infos.filter(i => i.id !== id); listeInfos(); }
  catch (e) { alert('Suppression refusée (' + (e.code || 'erreur') + ').'); }
}

onAuthStateChanged(auth, async user => {
  if (!user || !btn) return;
  const m = await getDoc(doc(db, 'membres', user.uid));
  if (!m.exists() || !['admin', 'superadmin'].includes(m.data().role)) { btn.classList.add('hidden'); return; }
  auteur = m.data().prenom || (m.data().role === 'superadmin' ? 'Super admin' : 'Admin');
  btn.classList.remove('hidden');
  let charge = false, infosPromesse = null;
  const assurerInfos = () => infosPromesse || (infosPromesse = chargerInfos().catch(() => { zoneInfos.innerHTML = '<div class="empty-state">Lecture impossible.</div>'; }));
  btn.addEventListener('click', () => { if (!charge) { charge = true; charger().catch(() => { zone.innerHTML = '<div class="empty-state">Lecture impossible.</div>'; }); } });
  document.querySelector('.subtab-btn[data-sub="infosmembres"]')?.addEventListener('click', assurerInfos);
  document.getElementById('infosNouveau')?.addEventListener('click', async () => { await assurerInfos(); editerInfo(null); });
});
