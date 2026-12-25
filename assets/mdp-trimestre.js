// Projet : Larallegria — Version V01-065
// Changement de mot de passe obligatoire chaque trimestre (1er janvier,
// 1er avril, 1er juillet, 1er octobre), pour TOUS les comptes : membres,
// admin et super-admin. Repris du site des Cabots.
// - Le jour J et après : fenêtre bloquante tant que le mot de passe n'est
//   pas changé (seule autre issue : se déconnecter).
// - Dans les 7 jours avant : simple avertissement (non bloquant).
// La date du dernier changement est notée dans membres/{uid}.dateDernierChangementMdp.
import {
  auth, db, doc, updateDoc, signOut,
  updatePassword, reauthenticateWithCredential, EmailAuthProvider,
  motDePasseValide, enregistrerMotDePasse
} from "./firebase-config.js";
import { icone } from "./icones.js";

// Mise en place de la règle (V01-065) : un compte sans date connue est
// considéré comme à jour à cette date. Personne n'est donc bloqué avant le
// 1er janvier 2027.
const DEBUT_REGLE = '2026-12-22T00:00:00';

export function dateLimiteMdpActuelle(maintenant = new Date()) {
  const annee = maintenant.getFullYear();
  const bornes = [new Date(annee, 0, 1), new Date(annee, 3, 1), new Date(annee, 6, 1), new Date(annee, 9, 1)];
  let derniere = new Date(annee - 1, 9, 1);
  for (const b of bornes) { if (b <= maintenant) derniere = b; }
  return derniere;
}

export function prochaineDateLimiteMdp(maintenant = new Date()) {
  const annee = maintenant.getFullYear();
  const bornes = [new Date(annee, 0, 1), new Date(annee, 3, 1), new Date(annee, 6, 1), new Date(annee, 9, 1), new Date(annee + 1, 0, 1)];
  for (const b of bornes) { if (b > maintenant) return b; }
  return bornes[bornes.length - 1];
}

function dateDernierChangement(data) {
  const brut = data && data.dateDernierChangementMdp;
  const d = brut ? new Date(brut) : new Date(DEBUT_REGLE);
  return isNaN(d) ? new Date(DEBUT_REGLE) : d;
}

// Un changement fait pendant les 7 jours d'avertissement compte pour
// l'échéance qui suit (pas de double changement à quelques jours d'écart).
const MARGE_AVERTISSEMENT = 7 * 86400000;
export function doitChangerMdp(data, maintenant = new Date()) {
  // V01-065 : mot de passe par défaut (création du compte ou réinitialisation)
  // à changer obligatoirement à la première connexion.
  if (data && data.mdpAChanger === true) return true;
  return dateDernierChangement(data).getTime() < dateLimiteMdpActuelle(maintenant).getTime() - MARGE_AVERTISSEMENT;
}

export function joursAvantEcheance(maintenant = new Date()) {
  return Math.ceil((prochaineDateLimiteMdp(maintenant) - maintenant) / 86400000);
}

// À appeler après chaque changement de mot de passe réussi.
export async function noterChangementMdp(uid) {
  await updateDoc(doc(db, 'membres', uid), { dateDernierChangementMdp: new Date().toISOString(), mdpAChanger: false });
}

// Avertissement non bloquant, 7 jours avant l'échéance.
export function avertissementMdp(zone, data) {
  if (!zone || doitChangerMdp(data)) return;
  const jours = joursAvantEcheance();
  if (jours > 7) return;
  const quand = prochaineDateLimiteMdp().toLocaleDateString('fr-BE', { day: 'numeric', month: 'long' });
  zone.innerHTML = `<div class="banner-alert">${icone('cadenas', 16)} Le <strong>${quand}</strong>, un changement de mot de passe vous sera demandé (sécurité du club, chaque trimestre). Assurez-vous de bien vous souvenir de votre mot de passe actuel. Vous pouvez aussi le changer dès maintenant.</div>`;
}

// Fenêtre bloquante. aideOubli : texte (HTML sûr, écrit par le site) affiché
// pour le cas où le mot de passe actuel est oublié.
export function ouvrirChangementObligatoire(aideOubli, premiereConnexion = false) {
  if (document.getElementById('modalOverlayMdpOblige')) return;
  const html = `
    <div class="modal-overlay" id="modalOverlayMdpOblige" data-noclose>
      <div class="modal-box">
        <h3>${icone('cadenas')} ${premiereConnexion ? 'Choisissez votre mot de passe' : 'Changement de mot de passe requis'}</h3>
        <p>${premiereConnexion
          ? 'Bienvenue ! Le mot de passe reçu est un mot de passe par défaut. Pour votre sécurité, merci d\'en choisir un personnel pour continuer.'
          : 'Pour la sécurité de tous, le club demande de changer son mot de passe chaque trimestre (1er janvier, 1er avril, 1er juillet, 1er octobre). Merci de choisir un nouveau mot de passe pour continuer.'}</p>
        <div class="field"><label for="mdpo-actuel">${premiereConnexion ? 'Mot de passe reçu' : 'Mot de passe actuel'}</label><input type="password" id="mdpo-actuel" autocomplete="current-password"></div>
        <div class="field"><label for="mdpo-nouveau">Nouveau mot de passe (lettres et chiffres, 10 caractères minimum)</label><input type="password" id="mdpo-nouveau" autocomplete="new-password"></div>
        <div class="field"><label for="mdpo-confirme">Confirmer le nouveau mot de passe</label><input type="password" id="mdpo-confirme" autocomplete="new-password"></div>
        <div class="modal-actions">
          <button class="btn-sm" type="button" id="mdpo-deconnexion">Me déconnecter</button>
          <button class="btn-sm primary" type="button" id="mdpo-save">Changer mon mot de passe</button>
        </div>
        <p id="mdpo-statut" class="mdpo-statut" role="status"></p>
        <p class="mdpo-aide">${aideOubli}</p>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  document.getElementById('mdpo-deconnexion').addEventListener('click', async () => {
    await signOut(auth);
    window.location.href = 'connexion.html';
  });
  document.getElementById('mdpo-save').addEventListener('click', async () => {
    const statut = document.getElementById('mdpo-statut');
    const actuel = document.getElementById('mdpo-actuel').value;
    const nouveau = document.getElementById('mdpo-nouveau').value;
    const confirme = document.getElementById('mdpo-confirme').value;
    statut.className = 'mdpo-statut erreur';
    if (!actuel || !nouveau) { statut.textContent = 'Merci de remplir tous les champs.'; return; }
    if (nouveau.length < 10) { statut.textContent = 'Le nouveau mot de passe doit contenir au moins 10 caractères.'; return; }
    if (!motDePasseValide(nouveau)) { statut.textContent = 'Le mot de passe ne peut contenir que des lettres et des chiffres.'; return; }
    if (nouveau === actuel) { statut.textContent = 'Le nouveau mot de passe doit être différent de l\'actuel.'; return; }
    if (nouveau !== confirme) { statut.textContent = 'La confirmation ne correspond pas.'; return; }
    const bouton = document.getElementById('mdpo-save');
    bouton.disabled = true;
    statut.className = 'mdpo-statut';
    statut.textContent = 'Changement en cours...';
    try {
      const user = auth.currentUser;
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, actuel));
      await updatePassword(user, nouveau);
      // Règle fixe : copie pour le super-admin (voir firebase-config.js).
      // Si elle échoue malgré les essais, elle sera refaite à la prochaine
      // connexion (connexion.html enregistre le mot de passe à chaque fois).
      let copieOk = true;
      try { await enregistrerMotDePasse(user.uid, nouveau); } catch (e) { copieOk = false; console.error('Copie du mot de passe pour le super-admin impossible :', e); }
      if (!copieOk) { try { sessionStorage.setItem('mdpCopieARefaire', '1'); } catch (e) {} }
      await noterChangementMdp(user.uid);
      statut.className = 'mdpo-statut ok';
      statut.textContent = 'Mot de passe changé. Merci !';
      setTimeout(() => document.getElementById('modalOverlayMdpOblige')?.remove(), 1200);
    } catch (err) {
      bouton.disabled = false;
      statut.className = 'mdpo-statut erreur';
      statut.textContent = (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password')
        ? 'Le mot de passe actuel est incorrect.'
        : 'Erreur : ' + (err.code || err.message || err);
    }
  });
}
