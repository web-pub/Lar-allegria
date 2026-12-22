// ===================================================================
// Lar'Allegria — onglet « Blog » de l'administration (V01-073)
// Visible et utilisable par le Super Admin seulement (la règle Firestore
// articles_blog n'autorise l'écriture qu'au Super Admin).
// Liste tous les articles (publiés et programmés) et permet de les modifier.
// Les pages publiques sont refaites automatiquement au passage suivant de la
// tâche « Publier le blog » (chaque matin, dimanche 20 h 35, mercredi 14 h 35).
// ===================================================================
import { auth, db, doc, getDoc, getDocs, setDoc, collection, onAuthStateChanged } from './firebase-config.js';
import { esc, imageSure, THEMES, TITRE_MAX, META_MAX } from './blog-rendu.js';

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

function afficherListe() {
  const now = new Date();
  zone.innerHTML = `<p class="blog-admin-info">${articles.length} articles. Une modification enregistrée ici apparaît sur le site au passage suivant de la publication automatique (chaque matin, le dimanche à 20 h 35 et le mercredi à 14 h 35).</p>
  <div class="field" style="max-width:360px"><label for="blogFiltre">Rechercher</label><input id="blogFiltre" type="search" placeholder="Titre ou thème"></div>
  <div class="data-list" id="blogListe">${articles.map(a => `
    <div class="data-row" data-titre="${esc((a.titre + ' ' + (THEMES[a.theme] || '')).toLowerCase())}">
      <div class="data-main" style="min-width:0">
        <div class="data-title">${esc(a.titre)}</div>
        <div class="data-sub">${dateLisible(a.date)} · ${esc(THEMES[a.theme] || a.theme || '')} ${a.date <= now ? '<span class="badge badge-ok">En ligne</span>' : '<span class="badge badge-neutral">Programmé</span>'}
        ${(a.titreSeo || a.titre).length > TITRE_MAX ? '<span class="badge badge-warn">Titre Google trop long</span>' : ''} ${(a.description || '').length > META_MAX ? '<span class="badge badge-warn">Description trop longue</span>' : ''}</div>
      </div>
      <div class="data-actions"><button class="btn-sm" data-modifier="${esc(a.id)}">Modifier</button></div>
    </div>`).join('')}</div>`;
  zone.querySelector('#blogFiltre').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    zone.querySelectorAll('#blogListe .data-row').forEach(r => { r.hidden = q && !r.dataset.titre.includes(q); });
  });
  zone.querySelectorAll('[data-modifier]').forEach(b => b.addEventListener('click', () => editer(b.dataset.modifier)));
}

function compteur(id, max) {
  const el = zone.querySelector('#' + id); const c = zone.querySelector(`[data-compte="${id}"]`);
  const maj = () => { const n = el.value.length; c.textContent = `${n} / ${max}`; c.classList.toggle('trop', n > max); };
  el.addEventListener('input', maj); maj();
}

function editer(id) {
  const a = articles.find(x => x.id === id); if (!a) return;
  zone.innerHTML = `<button class="btn-sm" id="blogRetour">← Retour à la liste</button>
  <h3 style="margin:14px 0 4px">${esc(a.titre)}</h3>
  <p class="blog-admin-info">Adresse : blog/${esc(a.id)}.html (ne change pas).</p>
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
  <div class="modal-actions"><button class="btn-sm" id="blogAnnuler">Annuler</button><button class="btn-sm primary" id="blogEnregistrer">Enregistrer</button></div>`;
  compteur('ba-titreSeo', TITRE_MAX); compteur('ba-description', META_MAX);
  zone.querySelector('#blogRetour').onclick = zone.querySelector('#blogAnnuler').onclick = afficherListe;
  zone.querySelector('#blogEnregistrer').onclick = () => enregistrer(a);
}

async function enregistrer(a) {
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
    motsCles: v('motsCles').split(',').map(x => x.trim()).filter(Boolean)
  };
  try {
    await setDoc(doc(db, 'articles_blog', a.id), donnees, { merge: true });
    Object.assign(a, donnees, { date: donnees.datePublication });
    articles.sort((x, y) => x.date - y.date);
    msg.textContent = 'Enregistré. Le site sera mis à jour au prochain passage de la publication automatique.';
    msg.className = 'blog-admin-msg ok';
  } catch (e) {
    msg.textContent = 'Enregistrement refusé (' + (e.code || 'erreur') + ').'; msg.className = 'blog-admin-msg erreur';
  }
}

onAuthStateChanged(auth, async user => {
  if (!user || !btn) return;
  const m = await getDoc(doc(db, 'membres', user.uid));
  if (!m.exists() || m.data().role !== 'superadmin') return; // l'Admin ne voit pas l'onglet
  btn.classList.remove('hidden');
  let charge = false;
  btn.addEventListener('click', () => { if (!charge) { charge = true; charger().catch(() => { zone.innerHTML = '<div class="empty-state">Lecture impossible.</div>'; }); } });
});
