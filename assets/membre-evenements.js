// Lar'Allegria — onglet « Événements » de l'espace membre (V01-082).
// Même contenu que la page publique evenements.html : les événements du club
// sont visibles par tous, connectés ou non. Lecture seule, texte échappé.
import { db, collection, getDocs, onAuthStateChanged, auth } from './firebase-config.js';
import { esc } from './blog-rendu.js';

const zone = document.getElementById('listeEvenementsMembre');
const btn = document.querySelector('.tab-btn[data-tab="evenements"]');
const dateFr = iso => { const [a, m, j] = String(iso || '').split('-').map(Number); return a ? new Intl.DateTimeFormat('fr-BE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(a, m - 1, j))) : ''; };
const photoSure = u => /^(https:\/\/|assets\/)[^"'<>\s]+$/.test(u || '');

function carte(e) {
  return `<article class="info-membre evt-membre">${photoSure(e.photoUrl) ? `<img src="${esc(e.photoUrl)}" alt="" loading="lazy">` : ''}
    <div><h3>${esc(e.titre)}</h3><p class="info-membre-date">${dateFr(e.date)}${e.heure ? ' à ' + esc(e.heure) : ''}</p>
    ${esc(e.description || '').split(/\n\s*\n/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('')}</div></article>`;
}

async function charger() {
  zone.innerHTML = '<div class="empty-state">Chargement…</div>';
  try {
    const s = await getDocs(collection(db, 'evenements'));
    const l = []; s.forEach(d => l.push(d.data()));
    l.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const auj = new Date().toISOString().slice(0, 10);
    const avenir = l.filter(e => (e.date || '') >= auj), passes = l.filter(e => (e.date || '') < auj).reverse();
    zone.innerHTML = `<h3 class="evt-membre-titre">À venir</h3>${avenir.length ? avenir.map(carte).join('') : '<div class="empty-state">Aucun événement programmé pour l\'instant.</div>'}
      ${passes.length ? `<h3 class="evt-membre-titre">Déjà vécu au club</h3>${passes.map(carte).join('')}` : ''}`;
  } catch (e) { zone.innerHTML = '<div class="empty-state">Lecture impossible pour le moment.</div>'; }
}

onAuthStateChanged(auth, user => {
  if (!user || !btn || !zone) return;
  let fait = false;
  btn.addEventListener('click', () => { if (!fait) { fait = true; charger(); } });
});
