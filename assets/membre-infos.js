// Lar'Allegria — onglet « Infos du club » de l'espace membre (V01-077).
// Lit les infos réservées aux membres connectés (collection infos_membres),
// écrites par l'admin et le super admin. Lecture seule, texte échappé.
import { auth, db, getDocs, collection, onAuthStateChanged } from './firebase-config.js';
import { esc } from './blog-rendu.js';

const zone = document.getElementById('listeInfosMembres');
const btn = document.querySelector('.tab-btn[data-tab="infos"]');
const dateFr = d => new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', day: 'numeric', month: 'long', year: 'numeric' }).format(d);

async function charger() {
  zone.innerHTML = '<div class="empty-state">Chargement…</div>';
  try {
    const s = await getDocs(collection(db, 'infos_membres'));
    const l = []; s.forEach(d => { const x = d.data(); x.d = x.date?.toDate?.() || new Date(0); if (x.d <= new Date()) l.push(x); });
    l.sort((a, b) => b.d - a.d);
    zone.innerHTML = l.length ? l.map(x => `<article class="info-membre"><h3>${esc(x.titre)}</h3><p class="info-membre-date">${dateFr(x.d)}${x.auteur ? ' · ' + esc(x.auteur) : ''}</p>${
      esc(x.texte).split(/\n\s*\n/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('')}</article>`).join('')
      : '<div class="empty-state">Aucune info pour le moment.</div>';
  } catch (e) { zone.innerHTML = '<div class="empty-state">Lecture impossible pour le moment.</div>'; }
}

onAuthStateChanged(auth, user => {
  if (!user || !btn || !zone) return;
  let fait = false;
  btn.addEventListener('click', () => { if (!fait) { fait = true; charger(); } });
});
