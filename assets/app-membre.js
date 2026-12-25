// Projet : Larallegria — Version V01-065
import {
  auth, db, onAuthStateChanged, signOut,
  updatePassword, reauthenticateWithCredential, EmailAuthProvider,
  doc, getDoc, getDocAvecReessai, setDoc, getDocs, collection, addDoc, updateDoc, query, where, serverTimestamp, motDePasseValide, enregistrerMotDePasse
} from "./firebase-config.js";
import { meteoPour, alerteMeteo, iconeCode } from "./meteo.js";
import { icone } from "./icones.js";
import { doitChangerMdp, ouvrirChangementObligatoire, avertissementMdp, noterChangementMdp } from "./mdp-trimestre.js";

const VERSION_SITE = 'V01-102';
document.getElementById('versionTag').textContent = VERSION_SITE;

// Date lisible : « Dimanche 27/09/2026 »
function jourDateFr(iso) {
  const d = new Date(iso + 'T00:00:00');
  const j = d.toLocaleDateString('fr-BE', { weekday: 'long' });
  return j.charAt(0).toUpperCase() + j.slice(1) + ' ' + d.toLocaleDateString('fr-BE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function dateISOLocale(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const j = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${j}`;
}
function idSur(v) { return String(v ?? '').replace(/[^\w:.\-]/g, ''); }
function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

let membreData = null;
// Prénom nettoyé (sans < > & guillemets), mémorisé sur la réservation pour le planning « consultation » du chef des bénévoles.
function prenomPourPlanning(p) { return String(p || '').replace(/[<>&"'`\\]/g, '').trim().slice(0, 40); }
let membreUid = null;
let disponibilites = { joursOuverts: [1,2,3,4,5,6], heureDebut: '09:00', heureFin: '19:00' };

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = 'connexion.html'; return; }
  const mDoc = await getDocAvecReessai(doc(db, 'membres', user.uid));
  if (!mDoc.exists() || mDoc.data().role !== 'membre') {
    window.location.href = 'connexion.html';
    return;
  }
  if (mDoc.data().archive) {
    alert('Ce compte a été archivé. Contactez Lara si vous pensez qu\'il s\'agit d\'une erreur.');
    await signOut(auth);
    window.location.href = 'connexion.html';
    return;
  }
  membreUid = user.uid;
  membreData = mDoc.data();

  // V01-065 : changement de mot de passe obligatoire chaque trimestre.
  if (doitChangerMdp(membreData)) {
    ouvrirChangementObligatoire('Mot de passe actuel oublié ? Contactez Lara au <a href="tel:+32497639618">0497 63 96 18</a> : elle vous aidera à en obtenir un nouveau.', membreData.mdpAChanger === true);
  } else {
    avertissementMdp(document.getElementById('zoneAvertissementMdp'), membreData);
  }

  document.getElementById('tabChevalBtn').classList.toggle('hidden', membreData.typeMembre !== 'pension');
  document.getElementById('tabNettoyageBtn').classList.toggle('hidden', membreData.typeMembre !== 'pension');
  document.getElementById('tabBenevolatBtn').classList.toggle('hidden', membreData.typeMembre !== 'benevole');
  document.getElementById('tabStockBtn').classList.toggle('hidden', membreData.typeMembre !== 'benevole');
  document.getElementById('tabAbonnementBtn').classList.toggle('hidden', membreData.typeMembre === 'benevole');
  document.getElementById('tabPlanningChefBtn').classList.toggle('hidden', !(membreData.typeMembre === 'benevole' && membreData.chefBenevoles === true));
  document.getElementById('resaTypeChoix').classList.toggle('hidden', membreData.typeMembre !== 'pension');

  afficherAccueil();
  preremplirMonProfil();
  afficherMesChevaux();
  chargerTarifsMembre();
  chargerActivites();
  chargerChat();
  afficherAlerteMessage();
  chargerBoutiqueMembre();
  chargerHistoriquePaiementsMembre();
  chargerStockMembre();
  if (membreData.typeMembre !== 'benevole') chargerAbonnementMembre();
  if (membreData.typeMembre === 'pension') chargerNettoyage();
  if (membreData.typeMembre === 'benevole') chargerPlanningBenevole();
  if (membreData.typeMembre === 'benevole' && membreData.chefBenevoles === true) chargerPlanningChef();

  await chargerDisponibilites();
  await renderGrilleReservations();
  await chargerMesReservations();
});

document.getElementById('chatSendMembre').addEventListener('click', envoyerMessageMembre);
document.getElementById('chatInputMembre').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') envoyerMessageMembre();
});
document.getElementById('logoutBtn').addEventListener('click', () => signOut(auth).then(() => window.location.href = 'connexion.html'));

// ==========================================================================
// ACCUEIL
// ==========================================================================
function afficherAccueil() {
  document.getElementById('membreNom').textContent = `${membreData.prenom || ''} ${membreData.nom || ''}`.trim();
  const badgeType = membreData.typeMembre === 'pension'
    ? `<span class="badge badge-neutral">Membre demi-pension</span>`
    : membreData.typeMembre === 'benevole'
    ? `<span class="badge badge-neutral">Membre bénévole</span>`
    : `<span class="badge badge-neutral">Membre cours</span>`;
  const badgeCotis = membreData.typeMembre === 'benevole' ? '' : (membreData.cotisationPayee
    ? `<span class="badge badge-ok">Cotisation à jour</span>`
    : `<span class="badge badge-warn">Cotisation à régler</span>`);
  const badgeAbo = membreData.abonnement ? `<span class="badge badge-neutral">Abonnement</span>` : '';
  document.getElementById('badgesAbo').innerHTML = badgeType + ' ' + badgeCotis + ' ' + badgeAbo;
  afficherRappelCotisation();
  afficherRappelAbonnement();
  afficherZoneSuppressionCompte();
}

function afficherZoneSuppressionCompte() {
  const zone = document.getElementById('zoneSuppressionCompte');
  if (!zone) return;
  if (membreData.suppressionDemandee) {
    zone.innerHTML = `<p style="color:var(--terre); font-size:0.85rem;">Vous avez demandé la suppression de votre fiche le ${new Date(membreData.suppressionDateDemande?.seconds ? membreData.suppressionDateDemande.seconds*1000 : Date.now()).toLocaleDateString('fr-BE')}. Lara va la traiter.</p>`;
    return;
  }
  zone.innerHTML = `<button class="btn-sm danger" onclick="window.ouvrirModalSuppressionCompte()">Demander la suppression de ma fiche</button>`;
}
window.ouvrirModalSuppressionCompte = () => {
  const html = `
    <div class="modal-overlay" id="modalOverlaySuppressionCompte">
      <div class="modal-box">
        <h3>Demander la suppression de ma fiche</h3>
        <p style="color:var(--terre); font-size:0.85rem; margin-bottom:12px;">Cette demande sera transmise à Lara, qui traitera la suppression définitive de votre compte. Merci d'indiquer le motif de votre départ.</p>
        <div class="field"><label>Motif *</label><textarea id="sc-motif" rows="3" required spellcheck="true" lang="fr"></textarea></div>
        <div class="modal-actions">
          <button class="btn-sm" type="button" onclick="document.getElementById('modalOverlaySuppressionCompte').remove()">Annuler</button>
          <button class="btn-sm danger" type="button" id="sc-confirmer">Envoyer la demande</button>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  document.getElementById('sc-confirmer').addEventListener('click', async () => {
    const motif = document.getElementById('sc-motif').value.trim();
    if (!motif) { alert('Merci d\'indiquer un motif.'); return; }
    try {
      await updateDoc(doc(db, 'membres', membreUid), {
        suppressionDemandee: true,
        suppressionMotif: motif,
        suppressionDateDemande: serverTimestamp()
      });
      membreData.suppressionDemandee = true;
      membreData.suppressionMotif = motif;
      document.getElementById('modalOverlaySuppressionCompte').remove();
      afficherZoneSuppressionCompte();
    } catch (err) {
      alert('Erreur : ' + (err.code || err.message));
    }
  });
};

// Cours restants calculés à partir de l'abonnement ACTIF (collection
// abonnements_membres) — et non d'un ancien champ de la fiche, qui pouvait
// valoir 0 et déclencher à tort une demande de renouvellement.
async function coursRestantsAbonnementActif() {
  const snap = await getDocs(query(collection(db, 'abonnements_membres'), where('membreId', '==', membreUid), where('actif', '==', true)));
  let actif = null;
  snap.forEach(d => { if (!actif) actif = d.data(); });
  if (!actif) return null; // pas d'abonnement actif
  return Math.max(0, 11 - (actif.coursUtilises || []).length);
}
async function afficherRappelAbonnement() {
  const zone = document.getElementById('zoneAbonnement');
  if (!zone) return;
  if (membreData.typeMembre === 'benevole' || !membreData.abonnement) { zone.innerHTML = ''; return; }
  let restants;
  try { restants = await coursRestantsAbonnementActif(); } catch (e) { zone.innerHTML = ''; return; }
  if (restants === null) { zone.innerHTML = ''; return; } // la rubrique Abonnement gère ce cas
  if (restants > 2) { zone.innerHTML = ''; return; }
  if (membreData.abonnementRenouvellementDemande) {
    zone.innerHTML = `<div class="banner-alert">Il vous reste <strong>${restants} cours</strong> — vous avez demandé le renouvellement de votre abonnement, Lara s'en occupe.</div>`;
    return;
  }
  zone.innerHTML = `
    <div class="banner-alert ${restants === 0 ? 'danger' : ''}">
      ${restants === 0 ? "Votre abonnement est épuisé (0 cours restant)." : `Il ne vous reste que <strong>${restants} cours</strong> dans votre abonnement.`}
      <div class="presence-btns">
        <button class="btn-sm primary" onclick="window.demanderRenouvellementAbonnement()">Demander le renouvellement</button>
      </div>
    </div>`;
}
window.demanderRenouvellementAbonnement = async () => {
  const restants = await coursRestantsAbonnementActif();
  if (restants !== null && restants > 2) { alert(`Il vous reste ${restants} cours : pas besoin de renouveler pour l'instant.`); afficherRappelAbonnement(); return; }
  await updateDoc(doc(db, 'membres', membreUid), { abonnementRenouvellementDemande: true });
  membreData.abonnementRenouvellementDemande = true;
  afficherRappelAbonnement();
};

function afficherRappelCotisation() {
  const zone = document.getElementById('zoneCotisation');
  if (membreData.typeMembre === 'benevole' || !membreData.cotisationDateEcheance) { zone.innerHTML = ''; return; }
  const aujourdhui = new Date(); aujourdhui.setHours(0,0,0,0);
  const dansUnMois = new Date(aujourdhui); dansUnMois.setMonth(aujourdhui.getMonth() + 1);
  const echeance = new Date(membreData.cotisationDateEcheance + 'T00:00:00');
  const dateLabel = echeance.toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' });
  const infoDate = `<p style="font-size:0.85rem; color:var(--terre); margin:0 0 8px;">Vous êtes en ordre de cotisation jusqu'au <strong>${dateLabel}</strong>.</p>`;
  if (echeance > dansUnMois) { zone.innerHTML = infoDate; return; }

  if (membreData.cotisationRenouvellement) {
    zone.innerHTML = infoDate + `<div class="banner-alert">Cotisation jusqu'au ${dateLabel} — vous avez indiqué : <strong>${membreData.cotisationRenouvellement === 'oui' ? 'je souhaite renouveler' : 'je ne souhaite pas renouveler'}</strong>. Lara s'en occupe.</div>`;
    return;
  }
  zone.innerHTML = infoDate + `
    <div class="banner-alert">
      Votre cotisation arrive à échéance le ${dateLabel}. Souhaitez-vous la renouveler ?
      <div class="presence-btns">
        <button class="btn-sm primary" onclick="window.repondreCotisation('oui')">Oui, je renouvelle</button>
        <button class="btn-sm" onclick="window.repondreCotisation('non')">Non, pas cette année</button>
      </div>
    </div>`;
}
window.repondreCotisation = async (reponse) => {
  await updateDoc(doc(db, 'membres', membreUid), { cotisationRenouvellement: reponse });
  membreData.cotisationRenouvellement = reponse;
  afficherRappelCotisation();
};

// ==========================================================================
// MON PROFIL
// ==========================================================================
function preremplirMonProfil() {
  const rc = membreData.assuranceRC || {};
  const urg = membreData.contactUrgence || {};
  document.getElementById('mp-gsm').value = membreData.gsm || '';
  document.getElementById('mp-email').value = membreData.email || '';
  document.getElementById('mp-adresse').value = membreData.adressePostale || '';
  document.getElementById('mp-niveau').value = membreData.niveauEquitation || 'debutant';
  document.getElementById('mp-urgenceNom').value = urg.nom || '';
  document.getElementById('mp-urgenceTelephone').value = urg.telephone || '';
  document.getElementById('mp-rcCompagnie').value = rc.compagnie || '';
  document.getElementById('mp-rcNumero').value = rc.numeroPolice || '';
  document.getElementById('mp-rcEcheance').value = rc.dateEcheance || '';
  chargerChevauxChoix().then(chevaux => {
    document.getElementById('mp-chevalPrefere').innerHTML = optionsChevaux(chevaux, membreData.chevalPrefereId || '');
  }).catch(() => {});
}

document.getElementById('mp-enregistrer').addEventListener('click', async () => {
  const btn = document.getElementById('mp-enregistrer');
  const statut = document.getElementById('mp-statut');
  btn.disabled = true;
  statut.textContent = 'Enregistrement...';
  const data = {
    gsm: document.getElementById('mp-gsm').value.trim(),
    email: document.getElementById('mp-email').value.trim(),
    adressePostale: document.getElementById('mp-adresse').value.trim(),
    niveauEquitation: document.getElementById('mp-niveau').value,
    contactUrgence: {
      nom: document.getElementById('mp-urgenceNom').value.trim(),
      telephone: document.getElementById('mp-urgenceTelephone').value.trim()
    },
    assuranceRC: {
      compagnie: document.getElementById('mp-rcCompagnie').value.trim(),
      numeroPolice: document.getElementById('mp-rcNumero').value.trim(),
      dateEcheance: document.getElementById('mp-rcEcheance').value
    }
  };
  // Cheval préféré par défaut (la liste ne contient que des chevaux vivants et proposés).
  const selCheval = document.getElementById('mp-chevalPrefere');
  if (selCheval.options.length > 1 || membreData.chevalPrefereId) {
    data.chevalPrefereId = selCheval.value;
    data.chevalPrefereNom = selCheval.value ? selCheval.options[selCheval.selectedIndex].textContent : '';
  }
  try {
    await updateDoc(doc(db, 'membres', membreUid), data);
    if (data.chevalPrefereId && document.getElementById('mp-chevalAppliquer').checked) {
      const aujourdhui = dateISOLocale(new Date());
      const snapR = await getDocs(query(collection(db, 'reservations'), where('membreId', '==', membreUid)));
      const aMaj = [];
      snapR.forEach(d => { const x = d.data(); if (choixChevalModifiable(x) && !x.chevalSouhaiteId) aMaj.push(d.id); });
      for (const id of aMaj) await updateDoc(doc(db, 'reservations', id), { chevalSouhaiteId: data.chevalPrefereId, chevalSouhaiteNom: data.chevalPrefereNom });
    }
    membreData = { ...membreData, ...data };
    document.getElementById('membreNom').textContent = `${membreData.prenom || ''} ${membreData.nom || ''}`.trim();
    statut.textContent = 'Profil enregistré.';
  } catch (e) {
    statut.textContent = 'Erreur : ' + e.message;
  }
  btn.disabled = false;
});

document.getElementById('btnChangerMotDePasse').addEventListener('click', async () => {
  const errorBox = document.getElementById('pwError');
  const successBox = document.getElementById('pwSuccess');
  errorBox.classList.remove('show');
  successBox.classList.remove('show');

  const actuel = document.getElementById('pw-actuel').value;
  const nouveau = document.getElementById('pw-nouveau').value;
  const confirme = document.getElementById('pw-confirme').value;

  if (!actuel || !nouveau) {
    errorBox.textContent = 'Merci de remplir le mot de passe actuel et le nouveau mot de passe.';
    errorBox.classList.add('show');
    return;
  }
  if (nouveau.length < 10) {
    errorBox.textContent = 'Le nouveau mot de passe doit contenir au moins 10 caractères.';
    errorBox.classList.add('show');
    return;
  }
  if (!motDePasseValide(nouveau)) {
    errorBox.textContent = 'Le mot de passe ne peut contenir que des lettres et des chiffres (pas d\'espace, pas de caractère spécial).';
    errorBox.classList.add('show');
    return;
  }
  if (nouveau !== confirme) {
    errorBox.textContent = 'La confirmation ne correspond pas au nouveau mot de passe.';
    errorBox.classList.add('show');
    return;
  }

  try {
    const user = auth.currentUser;
    const credential = EmailAuthProvider.credential(user.email, actuel);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, nouveau);
    await enregistrerMotDePasse(user.uid, nouveau);
    await noterChangementMdp(user.uid);
    successBox.classList.add('show');
    document.getElementById('pw-actuel').value = '';
    document.getElementById('pw-nouveau').value = '';
    document.getElementById('pw-confirme').value = '';
  } catch (err) {
    errorBox.textContent = err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password'
      ? 'Mot de passe actuel incorrect.'
      : 'Erreur : ' + (err.code || err.message);
    errorBox.classList.add('show');
  }
});

// ==========================================================================
// MON CHEVAL
// ==========================================================================
function alerteVaccinsCheval(cheval) {
  const aujourdhui = new Date(); aujourdhui.setHours(0,0,0,0);
  const dans30Jours = new Date(aujourdhui); dans30Jours.setDate(aujourdhui.getDate() + 30);
  const v = cheval.vaccins || {};
  const alertes = [];
  [['grippe','Grippe'],['tetanos','Tétanos']].forEach(([cle, label]) => {
    const date = v[cle]?.date;
    if (!date) return;
    const echeance = new Date(date + 'T00:00:00');
    echeance.setFullYear(echeance.getFullYear() + 1);
    if (echeance <= dans30Jours) {
      alertes.push(`${label}${echeance < aujourdhui ? ' en retard' : ' à renouveler bientôt'}`);
    }
  });
  return alertes;
}

function afficherMesChevaux() {
  if (membreData.typeMembre !== 'pension') return;
  const chevaux = (membreData.chevaux || []).filter(c => !c.archive);
  const wrap = document.getElementById('mc-liste');
  if (chevaux.length === 0) {
    wrap.innerHTML = '<p style="color:var(--terre); font-size:0.85rem;">Aucun cheval enregistré pour l\'instant.</p>';
    return;
  }
  wrap.innerHTML = chevaux.map(c => {
    const alertes = alerteVaccinsCheval(c);
    return `
    <div class="horse-card">
      <div class="horse-card-head">
        <div>
          <div class="horse-title">${escapeHtml(c.nom || 'Sans nom')} ${c.race ? '— ' + escapeHtml(c.race) : ''}</div>
          <div class="horse-sub">${c.robe ? escapeHtml(c.robe) + ' · ' : ''}${c.puce ? 'Puce ' + escapeHtml(c.puce) : 'Puce non renseignée'}</div>
        </div>
        <div class="data-actions">
          <button class="btn-sm" type="button" onclick="window.ouvrirFormCheval('${c.id}')">Modifier</button>
          <button class="btn-sm danger" type="button" onclick="window.archiverMonCheval('${c.id}')">Archiver</button>
        </div>
      </div>
      ${alertes.length ? `<div class="banner-alert" style="margin-top:10px; padding:8px 12px;">${icone('sante')} ${alertes.join(', ')}</div>` : ''}
    </div>`;
  }).join('');
}

document.getElementById('mc-ajouter').addEventListener('click', () => window.ouvrirFormCheval(null));

window.ouvrirFormCheval = (chevalId) => {
  const cheval = chevalId ? (membreData.chevaux || []).find(c => c.id === chevalId) : null;
  const v = cheval?.vaccins || {};
  const html = `
    <div class="modal-overlay" id="modalOverlayCheval">
      <div class="modal-box" style="max-width:520px;">
        <h3>${cheval ? 'Modifier le cheval' : 'Ajouter un cheval'}</h3>
        <div class="form-grid">
          <div class="field"><label>Nom du cheval</label><input id="fc-nom" value="${cheval ? escapeHtml(cheval.nom||'') : ''}"></div>
          <div class="field"><label>Race</label><input id="fc-race" value="${cheval ? escapeHtml(cheval.race||'') : ''}"></div>
          <div class="field"><label>Robe</label><input id="fc-robe" value="${cheval ? escapeHtml(cheval.robe||'') : ''}"></div>
          <div class="field"><label>Date de naissance</label><input type="date" id="fc-naissance" value="${cheval ? (cheval.naissance||'') : ''}"></div>
          <div class="field"><label>Sexe</label>
            <select id="fc-sexe">
              <option value="hongre" ${cheval?.sexe==='hongre' ? 'selected':''}>Hongre</option>
              <option value="jument" ${cheval?.sexe==='jument' ? 'selected':''}>Jument</option>
              <option value="etalon" ${cheval?.sexe==='etalon' ? 'selected':''}>Étalon</option>
            </select>
          </div>
          <div class="field"><label>N° de puce</label><input id="fc-puce" value="${cheval ? escapeHtml(cheval.puce||'') : ''}"></div>
          <div class="field"><label>Vétérinaire traitant</label><input id="fc-veto" value="${cheval ? escapeHtml(cheval.veterinaire||'') : ''}"></div>
          <div class="field"><label>Maréchal-ferrant</label><input id="fc-marechal" value="${cheval ? escapeHtml(cheval.marechal||'') : ''}"></div>
        </div>
        <h3 style="margin-top:16px;">Vaccins</h3>
        <div class="form-grid">
          <div class="field"><label>Grippe — date</label><input type="date" id="fc-vaxGrippe" value="${v.grippe?.date||''}"></div>
          <div class="field"><label>Tétanos — date</label><input type="date" id="fc-vaxTetanos" value="${v.tetanos?.date||''}"></div>
        </div>
        <div class="field"><label>Alimentation particulière / allergies</label><textarea id="fc-alimentation" rows="2">${cheval ? escapeHtml(cheval.alimentationParticuliere||'') : ''}</textarea></div>
        <div class="modal-actions">
          <button class="btn-sm" type="button" onclick="document.getElementById('modalOverlayCheval').remove()">Annuler</button>
          <button class="btn-sm primary" type="button" id="fc-save">Enregistrer</button>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);

  document.getElementById('fc-save').addEventListener('click', async () => {
    const nouveauCheval = {
      id: cheval ? cheval.id : 'cheval-' + Date.now(),
      nom: document.getElementById('fc-nom').value.trim(),
      race: document.getElementById('fc-race').value.trim(),
      robe: document.getElementById('fc-robe').value.trim(),
      naissance: document.getElementById('fc-naissance').value,
      sexe: document.getElementById('fc-sexe').value,
      puce: document.getElementById('fc-puce').value.trim(),
      veterinaire: document.getElementById('fc-veto').value.trim(),
      marechal: document.getElementById('fc-marechal').value.trim(),
      alimentationParticuliere: document.getElementById('fc-alimentation').value.trim(),
      archive: false,
      vaccins: {
        grippe: { date: document.getElementById('fc-vaxGrippe').value },
        tetanos: { date: document.getElementById('fc-vaxTetanos').value }
      }
    };
    if (!nouveauCheval.nom) { alert('Merci d\'indiquer le nom du cheval.'); return; }
    const chevauxActuels = membreData.chevaux || [];
    const nouveauxChevaux = cheval
      ? chevauxActuels.map(c => c.id === cheval.id ? nouveauCheval : c)
      : [...chevauxActuels, nouveauCheval];
    await updateDoc(doc(db, 'membres', membreUid), { chevaux: nouveauxChevaux });
    membreData.chevaux = nouveauxChevaux;
    document.getElementById('modalOverlayCheval').remove();
    afficherMesChevaux();
  });
};

window.archiverMonCheval = async (chevalId) => {
  if (!confirm('Archiver ce cheval ? Ses informations resteront conservées.')) return;
  const nouveauxChevaux = (membreData.chevaux || []).map(c => c.id === chevalId ? { ...c, archive: true } : c);
  await updateDoc(doc(db, 'membres', membreUid), { chevaux: nouveauxChevaux });
  membreData.chevaux = nouveauxChevaux;
  afficherMesChevaux();
};

// ==========================================================================
// TARIFS (lecture seule)
// ==========================================================================
function libellePrixMembre(t) {
  if (t.prixTexte) return t.prixTexte;
  if (typeof t.prix === 'number') return `${t.prix.toFixed(2)} €${t.unite ? ' — ' + t.unite : ''}`;
  return '—';
}
async function chargerTarifsMembre() {
  const wrap = document.getElementById('zoneTarifs');
  const snap = await getDocs(collection(db, 'tarifs'));
  const tarifs = [];
  snap.forEach(d => tarifs.push(d.data()));
  if (tarifs.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucun tarif publié pour l\'instant.</div>';
    return;
  }
  const categories = [...new Set(tarifs.map(t => t.categorie || 'Autres'))];
  wrap.innerHTML = categories.map(cat => `
    <h3 style="margin-top:14px;">${escapeHtml(cat)}</h3>
    <div class="data-list">
      ${tarifs.filter(t => (t.categorie || 'Autres') === cat).map(t => `
        <div class="data-row">
          <div class="data-main">
            <div class="data-title">${escapeHtml(t.nom)}</div>
            ${t.conditions ? `<div class="data-sub">${escapeHtml(t.conditions)}</div>` : ''}
          </div>
          <div class="data-actions"><span class="badge badge-neutral">${libellePrixMembre(t)}</span></div>
        </div>`).join('')}
    </div>`).join('') + '<p style="color:var(--terre); font-size:0.8rem; margin-top:10px;">Prix TTC.</p>';
}

// ==========================================================================
// RÉSERVATIONS — grille hebdomadaire, une seule personne à la fois sur la piste
// Uniquement le futur : navigation bornée entre la semaine en cours et
// 4 semaines (semaine en cours + 3 suivantes).
// ==========================================================================
const NB_SEMAINES_VISIBLES = 4;
let semaineAffichee = lundiDeLaSemaine(new Date());
const semaineMin = lundiDeLaSemaine(new Date());
const semaineMax = (() => { const d = new Date(semaineMin); d.setDate(d.getDate() + (NB_SEMAINES_VISIBLES - 1) * 7); return d; })();
function lundiDeLaSemaine(d) {
  const date = new Date(d); date.setHours(0,0,0,0);
  const jour = date.getDay(); // 0 = dimanche
  const decalage = jour === 0 ? -6 : 1 - jour;
  date.setDate(date.getDate() + decalage);
  return date;
}

async function chargerDisponibilites() {
  const pDoc = await getDoc(doc(db, 'parametres', 'disponibilites'));
  if (pDoc.exists()) disponibilites = { ...disponibilites, ...pDoc.data() };
}

// Horaires de la piste par jour de la semaine (1 = lundi ... 7 = dimanche) —
// peuvent différer d'un jour à l'autre. Reste compatible avec l'ancien
// format à horaire unique (joursOuverts + heureDebut/heureFin) si l'admin
// n'a pas encore réenregistré ses horaires depuis la mise à jour.
function horaireDuJour(jourISO) {
  if (disponibilites.horaires && disponibilites.horaires[jourISO]) {
    return disponibilites.horaires[jourISO];
  }
  const joursOuverts = disponibilites.joursOuverts || [1,2,3,4,5,6];
  return {
    ouvert: joursOuverts.includes(jourISO),
    heureDebut: disponibilites.heureDebut || '09:00',
    heureFin: disponibilites.heureFin || '19:00'
  };
}

function creneauxHoraires(heureDebut, heureFin) {
  const [hD, mD] = (heureDebut || '09:00').split(':').map(Number);
  const [hF, mF] = (heureFin || '19:00').split(':').map(Number);
  const creneaux = [];
  let h = hD, m = mD || 0;
  while (h < hF || (h === hF && m < mF)) {
    creneaux.push(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`);
    h += 1;
  }
  return creneaux;
}
async function exceptionJour(dateISO) {
  const d = await getDoc(doc(db, 'disponibilites_exceptions', dateISO));
  return d.exists() ? d.data() : null;
}

document.getElementById('resaSemainePrec').addEventListener('click', () => {
  if (semaineAffichee <= semaineMin) return;
  semaineAffichee.setDate(semaineAffichee.getDate() - 7);
  renderGrilleReservations();
});
document.getElementById('resaSemaineSuiv').addEventListener('click', () => {
  if (semaineAffichee >= semaineMax) return;
  semaineAffichee.setDate(semaineAffichee.getDate() + 7);
  renderGrilleReservations();
});

async function renderGrilleReservations() {
  const grille = document.getElementById('resaGrille');
  const jours = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(semaineAffichee);
    d.setDate(d.getDate() + i);
    jours.push(d);
  }
  const dimanche = jours[6];
  document.getElementById('resaSemaineLabel').textContent =
    `Semaine du ${jours[0].toLocaleDateString('fr-BE', {day:'numeric', month:'long'})} au ${dimanche.toLocaleDateString('fr-BE', {day:'numeric', month:'long'})}`;
  document.getElementById('resaSemainePrec').disabled = semaineAffichee <= semaineMin;
  document.getElementById('resaSemaineSuiv').disabled = semaineAffichee >= semaineMax;

  const dateDebut = dateISOLocale(jours[0]);
  const dateFin = dateISOLocale(dimanche);
  const snap = await getDocs(query(collection(db, 'reservations'),
    where('date', '>=', dateDebut), where('date', '<=', dateFin)));
  const parCle = {};
  snap.forEach(d => {
    const r = d.data();
    if (r.statut === 'annulee' || r.statut === 'refusee') return;
    parCle[`${r.date}_${r.heureDebut}`] = { id: d.id, ...r };
  });

  const maintenant = new Date();

  const blocs = await Promise.all(jours.map(async (d) => {
    const jourISO = d.getDay() === 0 ? 7 : d.getDay();
    const dateISO = dateISOLocale(d);
    const exception = await exceptionJour(dateISO);
    if (exception?.ferme) {
      return `
      <div class="resa-jour">
        <div class="resa-jour-titre">${capitalize(d.toLocaleDateString('fr-BE', {weekday:'short', day:'numeric', month:'short'}))}</div>
        <div class="empty-state" style="margin:0;">Fermé ce jour-là${exception.motif ? ' (' + escapeHtml(exception.motif) + ')' : ''}</div>
      </div>`;
    }
    const horaireJour = horaireDuJour(jourISO);
    const ouvertParException = exception && (exception.heureDebut || exception.heureFin);
    if (!horaireJour.ouvert && !ouvertParException) return '';
    const heures = creneauxHoraires(
      exception?.heureDebut || horaireJour.heureDebut,
      exception?.heureFin || horaireJour.heureFin
    );
    const m = await meteoPour(dateISO, '13:00');
    const alerte = alerteMeteo(m);
    const meteoHtml = m
      ? `<span class="meteo" style="${alerte ? `color:${alerte.couleur}; font-weight:700;` : ''}">${iconeCode(m.code)} ${m.temperature}°C${alerte ? ' ' + icone('alerte', 14) : ''}</span>`
      : '';
    const boutons = heures.map(h => {
      const cle = `${dateISO}_${h}`;
      const resa = parCle[cle];
      const dateHeure = new Date(`${dateISO}T${h}:00`);
      const estPasse = dateHeure < maintenant;
      if (estPasse) return `<button class="creneau-btn passe" disabled>${h}</button>`;
      if (resa) {
        const mine = resa.membreId === membreUid;
        const cls = resa.statut === 'validee' ? 'valide' : 'attente';
        const label = resa.statut === 'validee' ? 'pris' : 'en attente';
        return `<button class="creneau-btn ${cls} ${mine ? 'mine' : ''}" disabled>${h} — ${label}</button>`;
      }
      return `<button class="creneau-btn" onclick="window.demanderCreneau('${dateISO}','${h}')">${h}</button>`;
    }).join('');
    return `
    <div class="resa-jour">
      <div class="resa-jour-titre">${capitalize(d.toLocaleDateString('fr-BE', {weekday:'short', day:'numeric', month:'short'}))}${meteoHtml}</div>
      <div class="resa-creneaux">${boutons}</div>
    </div>`;
  }));

  grille.innerHTML = blocs.join('') || '<div class="empty-state">Aucun jour d\'ouverture cette semaine.</div>';
}

// Le membre peut modifier son choix de cheval tant que Lara ne l'a pas validé
// et jusqu'à 24 h avant le cours.
function choixChevalModifiable(r) {
  if (r.type !== 'cours' || !(r.statut === 'validee' || r.statut === 'en_attente')) return false;
  if (r.chevalValideId) return false;
  const heures = (new Date(`${r.date}T${r.heureDebut}:00`) - new Date()) / 3600000;
  return heures >= 24;
}

// Chevaux que le membre peut choisir : ni décédés, ni archivés, ni réservés à Lara.
let chevauxChoixCache = null;
async function chargerChevauxChoix() {
  if (chevauxChoixCache) return chevauxChoixCache;
  const snap = await getDocs(collection(db, 'chevaux_ecurie'));
  const liste = [];
  snap.forEach(d => {
    const c = d.data();
    if (!c.decede && !c.archive && c.proposeAuxMembres !== false && c.nom) liste.push({ id: d.id, nom: c.nom });
  });
  liste.sort((a, b) => a.nom.localeCompare(b.nom));
  chevauxChoixCache = liste;
  return liste;
}
function optionsChevaux(chevaux, selectionId) {
  return '<option value="">Pas de préférence</option>' +
    chevaux.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === selectionId ? 'selected' : ''}>${escapeHtml(c.nom)}</option>`).join('');
}

window.demanderCreneau = async (dateISO, heure) => {
  const type = membreData.typeMembre === 'pension' ? document.getElementById('resa-type').value : 'cours';
  let chevaux = [];
  if (type === 'cours') { try { chevaux = await chargerChevauxChoix(); } catch (e) { chevaux = []; } }
  const libelle = jourDateFr(dateISO);
  const html = `
    <div class="modal-overlay" id="modalOverlayDemandeCreneau">
      <div class="modal-box" style="max-width:440px;">
        <h3>Demande de créneau</h3>
        <p style="color:var(--terre); font-size:0.9rem;">${escapeHtml(libelle)} à ${escapeHtml(heure)} — ${type === 'cours' ? 'cours de dressage' : 'utilisation libre de la piste'}.</p>
        ${type === 'cours' && chevaux.length ? `
        <div class="field"><label>Cheval souhaité <span class="hint">— Lara valide selon les disponibilités (un cheval fait 1 cours puis se repose 1 h)</span></label>
          <select id="dc-cheval">${optionsChevaux(chevaux, membreData.chevalPrefereId || '')}</select>
        </div>` : ''}
        <p style="color:var(--terre); font-size:0.85rem;">Cette demande sera envoyée à Lara pour validation.</p>
        <div class="modal-actions">
          <button class="btn-sm" id="dc-annuler">Annuler</button>
          <button class="btn-sm primary" id="dc-confirmer">Envoyer la demande</button>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  const fermer = () => document.getElementById('modalOverlayDemandeCreneau')?.remove();
  document.getElementById('dc-annuler').addEventListener('click', fermer);
  document.getElementById('dc-confirmer').addEventListener('click', async () => {
    const sel = document.getElementById('dc-cheval');
    const chevalId = sel ? sel.value : '';
    const chevalNom = chevalId ? (chevaux.find(c => c.id === chevalId)?.nom || '') : '';
    const btn = document.getElementById('dc-confirmer'); btn.disabled = true;
    try {
      const data = { membreId: membreUid, date: dateISO, heureDebut: heure, type, statut: 'en_attente', createdAt: serverTimestamp(), membrePrenom: prenomPourPlanning(membreData.prenom) };
      if (chevalId) { data.chevalSouhaiteId = chevalId; data.chevalSouhaiteNom = chevalNom; }
      await addDoc(collection(db, 'reservations'), data);
      fermer();
      await renderGrilleReservations();
      await chargerMesReservations();
    } catch (err) {
      btn.disabled = false;
      alert('Erreur lors de la demande : ' + (err.code || err.message));
    }
  });
};

// Choix / changement du cheval sur une réservation existante (séance unique
// ou, pour un cours récurrent, la séance de la semaine — avec option pour
// appliquer le même souhait à toutes les séances à venir de la récurrence).
window.choisirChevalReservation = async (resaId) => {
  const r = (window._mesReservations || []).find(x => x.id === resaId);
  if (!r) return;
  if (!choixChevalModifiable(r)) { alert('Le cheval est validé par Lara ou le cours a lieu dans moins de 24 h : seule Lara peut encore le modifier.'); return; }
  let chevaux = [];
  try { chevaux = await chargerChevauxChoix(); } catch (e) { alert('Liste des chevaux indisponible.'); return; }
  const aujourdhui = dateISOLocale(new Date());
  const memeSerie = r.recurrenceId ? (window._mesReservations || []).filter(x => x.recurrenceId === r.recurrenceId && x.date >= aujourdhui && choixChevalModifiable(x)) : [];
  const html = `
    <div class="modal-overlay" id="modalOverlayChoixCheval">
      <div class="modal-box" style="max-width:440px;">
        <h3>${icone('cheval')} Mon cheval</h3>
        <p style="color:var(--terre); font-size:0.9rem;">${escapeHtml(libelleDateCourt(r.date))} à ${escapeHtml(r.heureDebut)}. Lara valide votre choix selon les disponibilités ; si le cheval n'est pas disponible, vous recevrez un message.</p>
        <div class="field"><label>Cheval souhaité</label>
          <select id="cc-cheval">${optionsChevaux(chevaux, r.chevalSouhaiteId || '')}</select>
        </div>
        ${memeSerie.length > 1 ? `<label style="display:flex; gap:8px; align-items:center; font-size:0.9rem;"><input type="checkbox" id="cc-serie"> Appliquer à mes ${memeSerie.length} prochaines séances de ce cours récurrent</label>` : ''}
        <div class="modal-actions">
          <button class="btn-sm" id="cc-annuler">Annuler</button>
          <button class="btn-sm primary" id="cc-enregistrer">Enregistrer</button>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  const fermer = () => document.getElementById('modalOverlayChoixCheval')?.remove();
  document.getElementById('cc-annuler').addEventListener('click', fermer);
  document.getElementById('cc-enregistrer').addEventListener('click', async () => {
    const chevalId = document.getElementById('cc-cheval').value;
    const chevalNom = chevalId ? (chevaux.find(c => c.id === chevalId)?.nom || '') : '';
    const cible = document.getElementById('cc-serie')?.checked ? memeSerie : [r];
    const btn = document.getElementById('cc-enregistrer'); btn.disabled = true;
    try {
      for (const x of cible) {
        await updateDoc(doc(db, 'reservations', x.id), { chevalSouhaiteId: chevalId, chevalSouhaiteNom: chevalNom });
      }
      fermer();
      await chargerMesReservations();
    } catch (err) {
      btn.disabled = false;
      alert('Erreur : ' + (err.code || err.message));
    }
  });
};
function libelleDateCourt(dateISO) {
  return jourDateFr(dateISO);
}

async function chargerMesReservations() {
  const snap = await getDocs(query(collection(db, 'reservations'), where('membreId', '==', membreUid)));
  let mesResa = [];
  snap.forEach(d => mesResa.push({ ...d.data(), id: d.id }));
  window._mesReservations = mesResa;
  const aujourdhui = dateISOLocale(new Date());
  const aVenir = mesResa.filter(r => r.date >= aujourdhui && r.statut !== 'refusee').sort((a,b) => (a.date+a.heureDebut).localeCompare(b.date+b.heureDebut));
  // L'historique inclut le cours d'aujourd'hui (décompté de l'abonnement dès le jour J).
  const passees = mesResa.filter(r => r.date <= aujourdhui || r.statut === 'refusee').sort((a,b) => (b.date+b.heureDebut).localeCompare(a.date+a.heureDebut));

  const wrapListe = document.getElementById('zoneMesReservations');
  const wrapAccueil = document.getElementById('zoneProchaines');
  const wrapHisto = document.getElementById('zoneHistoriqueReservations');

  const ligneResa = async (r, avecMeteo) => {
    const dateLabel = jourDateFr(r.date);
    let meteoHtml = '';
    if (avecMeteo) {
      const m = await meteoPour(r.date, r.heureDebut);
      const alerte = alerteMeteo(m);
      meteoHtml = m ? `<div class="data-sub">${iconeCode(m.code)} ${m.temperature}°C</div>${alerte ? `<div class="banner-alert" style="margin-top:6px; padding:6px 10px; background:${alerte.couleur}1a; border-color:${alerte.couleur}; color:${alerte.couleur};">${alerte.texte}</div>` : ''}` : '';
    }
    // V01-088 : l'élève voit toujours avec qui il a cours (Lara par défaut, ou Françoise).
    const profMembre = r.type === 'cours' ? `<div class="data-sub">${icone('diplome', 16)} Cours avec ${r.enseignant === 'francoise' ? 'Françoise' : 'Lara'}</div>` : '';
    const badge = r.statut === 'validee' ? '<span class="badge badge-ok">Validée par Lara</span>'
      : r.statut === 'en_attente' ? '<span class="badge badge-warn">En attente de validation</span>'
      : r.statut === 'refusee' ? '<span class="badge badge-danger">Refusée</span>'
      : r.annulePar === 'admin' ? '<span class="badge badge-danger">Annulée par Lara</span>'
      : '<span class="badge badge-neutral">Annulée</span>';
    const motifLabel = { vacances: 'Vacances', malade: 'Malade' }[r.motifAnnulation] || (r.motifAnnulation === 'autre' ? r.motifAnnulationDetail : '');
    const motifHtml = (r.statut === 'annulee' && motifLabel) ? `<div class="data-sub">Motif : ${escapeHtml(motifLabel)}</div>` : '';
    const heuresRestantes = (new Date(`${r.date}T${r.heureDebut}:00`) - new Date()) / 3600000;
    const peutAnnuler = r.statut === 'en_attente' || (r.statut === 'validee' && heuresRestantes >= 24);
    const troplTardPourAnnuler = r.statut === 'validee' && r.date >= aujourdhui && heuresRestantes >= 0 && heuresRestantes < 24;
    const libelleAnnuler = r.recurrenceId ? 'Libérer ce créneau' : 'Annuler';
    // Cheval : souhait du membre / validation de Lara.
    const peutChoisirCheval = choixChevalModifiable(r);
    const choixVerrouille = r.type === 'cours' && r.date >= aujourdhui && (r.statut === 'validee' || r.statut === 'en_attente') && !peutChoisirCheval;
    let chevalHtml = '';
    if (r.type === 'cours' && (r.statut === 'validee' || r.statut === 'en_attente')) {
      const souhait = r.chevalSouhaiteId || '';
      const traite = r.chevalSouhaiteTraiteId || '';
      if (souhait && souhait === traite && r.chevalValideId === souhait) chevalHtml = `<div class="data-sub">${icone('cheval', 16)} Cheval confirmé : <strong>${escapeHtml(r.chevalValideNom)}</strong></div>`;
      else if (souhait && souhait === traite && r.chevalValideId) chevalHtml = `<div class="data-sub">${icone('cheval', 16)} ${escapeHtml(r.chevalSouhaiteNom)} n'est pas disponible — cheval attribué : <strong>${escapeHtml(r.chevalValideNom)}</strong></div>`;
      else if (souhait && souhait === traite) chevalHtml = `<div class="data-sub">${icone('cheval', 16)} ${escapeHtml(r.chevalSouhaiteNom)} n'est pas disponible — Lara vous communiquera le cheval prévu.</div>`;
      else if (souhait) chevalHtml = `<div class="data-sub">${icone('cheval', 16)} Souhait : ${escapeHtml(r.chevalSouhaiteNom)} — en attente de validation par Lara</div>`;
      else if (r.chevalValideId) chevalHtml = `<div class="data-sub">${icone('cheval', 16)} Cheval attribué : <strong>${escapeHtml(r.chevalValideNom)}</strong></div>`;
      else chevalHtml = `<div class="data-sub">${icone('cheval', 16)} Pas de préférence de cheval</div>`;
      if (choixVerrouille) chevalHtml += `<div class="data-sub" style="font-style:italic;">${icone('cadenas', 16)} ${r.chevalValideId ? 'Cheval validé par Lara : seule Lara peut le modifier.' : 'Moins de 24 h avant le cours : le choix du cheval ne peut plus être modifié en ligne.'}</div>`;
    }
    return `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${dateLabel} — ${escapeHtml(r.heureDebut)} (${r.type === 'libre' ? 'piste libre' : 'cours'}) ${r.date === aujourdhui ? '<span class="badge badge-neutral">Aujourd\'hui</span>' : ''}</div>
        <div class="data-sub">${badge}</div>
        ${profMembre}${chevalHtml}
        ${motifHtml}
        ${troplTardPourAnnuler ? '<div class="data-sub">Annulation en ligne impossible à moins de 24h — contactez Lara si besoin.</div>' : ''}
        ${meteoHtml}
      </div>
      ${(peutAnnuler || peutChoisirCheval) ? `<div class="data-actions">${peutChoisirCheval ? `<button class="btn-sm" onclick="window.choisirChevalReservation('${idSur(r.id)}')">${icone('cheval', 16)} Mon cheval</button>` : ''}${peutAnnuler ? `<button class="btn-sm danger" onclick="window.demanderAnnulationReservation('${idSur(r.id)}','',  '${idSur(r.heureDebut)}',${r.recurrenceId ? 'true' : 'false'},'${idSur(r.type)}',${r.statut==='validee'},'${idSur(r.date)}')">${libelleAnnuler}</button>` : ''}</div>` : ''}
    </div>`;
  };

  wrapListe.innerHTML = mesResa.length ? (await Promise.all([...aVenir, ...passees].map(r => ligneResa(r, false)))).join('') : '<div class="empty-state">Aucune réservation pour l\'instant.</div>';
  wrapAccueil.innerHTML = aVenir.length ? (await Promise.all(aVenir.slice(0,3).map(r => ligneResa(r, true)))).join('') : '<div class="empty-state">Aucune réservation à venir. Rendez-vous dans l\'onglet "Réservations" pour choisir un créneau.</div>';
  wrapHisto.innerHTML = passees.length ? (await Promise.all(passees.map(r => ligneResa(r, false)))).join('') : '<div class="empty-state">Aucun historique pour l\'instant.</div>';
}

window.demanderAnnulationReservation = (id, _ignore, heure, estRecurrence, type, etaitValidee, dateISOCours) => {
  // Libellé recalculé ici (jamais passé via onclick) pour éviter toute injection.
  const dateLabel = escapeHtml(jourDateFr(dateISOCours));
  heure = escapeHtml(heure);
  const html = `
    <div class="modal-overlay" id="modalOverlayAnnulResa">
      <div class="modal-box" style="max-width:440px;">
        <h3>Libérer ce créneau</h3>
        <p style="color:var(--terre); font-size:0.85rem;">${dateLabel} à ${heure}.${estRecurrence ? ' Ce créneau fait partie d\'une récurrence : seule cette occurrence sera libérée, vos prochains créneaux restent réservés.' : ''}</p>
        <div class="field">
          <label>Motif</label>
          <select id="cr-motif">
            <option value="vacances">Vacances</option>
            <option value="malade">Malade</option>
            <option value="autre">Autre — à préciser</option>
          </select>
        </div>
        <div class="field hidden" id="cr-zoneAutre"><label>Précisez</label><input type="text" id="cr-motifAutre"></div>
        <div class="modal-actions">
          <button class="btn-sm" type="button" onclick="document.getElementById('modalOverlayAnnulResa').remove()">Retour</button>
          <button class="btn-sm danger" type="button" id="cr-confirmer">Libérer le créneau</button>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  document.getElementById('cr-motif').addEventListener('change', (e) => {
    document.getElementById('cr-zoneAutre').classList.toggle('hidden', e.target.value !== 'autre');
  });
  document.getElementById('cr-confirmer').addEventListener('click', async () => {
    const motif = document.getElementById('cr-motif').value;
    const motifAutre = document.getElementById('cr-motifAutre').value.trim();
    if (motif === 'autre' && !motifAutre) { alert('Merci de préciser le motif.'); return; }
    try {
      await updateDoc(doc(db, 'reservations', id), {
        statut: 'annulee',
        motifAnnulation: motif,
        motifAnnulationDetail: motif === 'autre' ? motifAutre : ''
      });
      // Annulation à ≥24h d'un cours confirmé sur abonnement : le cours est
      // recrédité automatiquement (comme pour Les Cabots de Fernelmont) en
      // retirant cette date précise de l'abonnement actif.
      if (type === 'cours' && etaitValidee && membreData.abonnement) {
        try {
          const snapAbo = await getDocs(query(collection(db, 'abonnements_membres'), where('membreId', '==', membreUid), where('actif', '==', true)));
          if (!snapAbo.empty) {
            const aboDoc = snapAbo.docs[0];
            const utilises = [...(aboDoc.data().coursUtilises || [])];
            const idx = utilises.findIndex(c => c.date === dateISOCours);
            if (idx !== -1) {
              utilises.splice(idx, 1);
              await updateDoc(doc(db, 'abonnements_membres', aboDoc.id), { coursUtilises: utilises });
              await chargerAbonnementMembre();
            }
          }
        } catch (err) { /* si le crédit échoue, l'annulation reste valable ; Lara pourra ajuster manuellement */ }
      }
      document.getElementById('modalOverlayAnnulResa').remove();
      await renderGrilleReservations();
      await chargerMesReservations();
    } catch (err) {
      alert('Erreur : ' + (err.code || err.message));
    }
  });
};

// ==========================================================================
// ACTIVITÉS (stages, spectacles) — prix par personne, paiement par virement
// ==========================================================================
async function chargerActivites() {
  const snap = await getDocs(collection(db, 'activites'));
  let activites = [];
  snap.forEach(d => activites.push({ ...d.data(), id: d.id }));
  activites.sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  const wrap = document.getElementById('zoneActivites');
  if (activites.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucune activité prévue pour l\'instant.</div>';
    return;
  }

  const paramDoc = await getDoc(doc(db, 'parametres', 'bancaire'));
  const iban = paramDoc.exists() ? (paramDoc.data().iban || '') : '';

  const reponseSnap = await getDocs(query(collection(db, 'activites_reponses'), where('uid', '==', membreUid)));
  const mesReponses = {};
  reponseSnap.forEach(d => {
    const r = d.data();
    mesReponses[r.activiteId] = { id: d.id, ...r };
  });

  wrap.innerHTML = activites.map(a => {
    const dateLabel = a.date ? jourDateFr(a.date) : '';
    const maReponse = mesReponses[a.id];
    let statutHtml;
    if (maReponse) {
      if (maReponse.statut === 'present') {
        statutHtml = `<span class="badge badge-ok">Vous serez présent(e)${maReponse.nombrePersonnes > 1 ? ` (${maReponse.nombrePersonnes} pers.)` : ''}</span>`;
        if (a.prixParPersonne) {
          statutHtml += `
            <div class="banner-alert" style="margin-top:8px;">
              Montant à payer : <strong>${Number(maReponse.montant || 0).toFixed(2)} €</strong><br>
              ${iban ? `Virement sur : <strong>${escapeHtml(iban)}</strong><br>` : ''}
              Communication : <strong>${escapeHtml(a.titre)} ${escapeHtml(membreData.nom||'')}</strong>
              <div class="presence-btns" style="margin-top:8px;">
                ${maReponse.paye
                  ? '<span class="badge badge-ok">Vous avez indiqué avoir payé</span>' + (maReponse.paiementValide ? ' <span class="badge badge-ok">Validé par Lara</span>' : ' <span class="badge badge-warn">En attente de validation</span>')
                  : `<button class="btn-sm primary" onclick="window.signalerPaiementActivite('${maReponse.id}')">J'ai payé</button>`}
              </div>
            </div>`;
        }
      } else {
        statutHtml = '<span class="badge badge-neutral">Absence signalée</span>';
      }
    } else {
      statutHtml = `
        <div class="field" style="max-width:160px;">
          <label>Nombre de personnes</label>
          <input type="number" min="1" value="1" id="act-nb-${a.id}" style="width:100%;">
        </div>
        <div class="presence-btns">
          <button class="btn-sm primary" onclick="window.repondreActivite('${a.id}','present')">Je serai présent(e)</button>
          <button class="btn-sm" onclick="window.repondreActivite('${a.id}','absent')">Je ne pourrai pas venir</button>
        </div>`;
    }
    return `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${escapeHtml(a.titre)} <span class="badge badge-neutral">${a.type === 'stage' ? 'Stage' : 'Spectacle'}</span></div>
        <div class="data-sub">${dateLabel} ${a.heure || ''} · ${escapeHtml(a.lieu || '')}</div>
        ${a.description ? `<div class="data-sub">${escapeHtml(a.description)}</div>` : ''}
        ${a.prixParPersonne ? `<div class="data-sub">${Number(a.prixParPersonne).toFixed(2)} € / personne</div>` : ''}
        <div style="margin-top:8px;">${statutHtml}</div>
      </div>
    </div>`;
  }).join('');
}

window.repondreActivite = async (activiteId, statut) => {
  const activite = (await getDoc(doc(db, 'activites', activiteId))).data();
  const nombrePersonnes = statut === 'present' ? Math.min(20, Math.max(1, parseInt(document.getElementById('act-nb-' + activiteId)?.value, 10) || 1)) : 1;
  const montant = activite.prixParPersonne ? Math.round(Number(activite.prixParPersonne) * nombrePersonnes * 100) / 100 : 0;
  const cle = `${activiteId}_${membreUid}`;
  await setDoc(doc(db, 'activites_reponses', cle), {
    activiteId, uid: membreUid, statut, nombrePersonnes, montant, paye: false, paiementValide: false,
    dateReponse: new Date().toISOString()
  });
  chargerActivites();
};
window.signalerPaiementActivite = async (reponseId) => {
  await updateDoc(doc(db, 'activites_reponses', reponseId), { paye: true });
  chargerActivites();
};

// ==========================================================================
// NETTOYAGE DES BOX
// ==========================================================================
async function chargerNettoyage() {
  const wrap = document.getElementById('zoneNettoyage');
  const snap = await getDocs(query(collection(db, 'nettoyages'), where('assigneA', '==', membreUid)));
  let taches = [];
  snap.forEach(d => taches.push({ ...d.data(), id: d.id }));
  taches.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  if (taches.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucune tâche de nettoyage assignée pour l\'instant.</div>';
    return;
  }

  // Petite vignette ronde avec la photo du cheval du box concerné.
  const [snapBoxes, snapChevaux] = await Promise.all([
    getDocs(collection(db, 'boxes')),
    getDocs(collection(db, 'chevaux_ecurie'))
  ]);
  const chevalParBox = {};
  snapBoxes.forEach(d => { chevalParBox[d.id] = d.data().chevalActuel; });
  const photoParNomCheval = {};
  snapChevaux.forEach(d => {
    const c = d.data();
    if (c.nom && c.photoUrl) photoParNomCheval[c.nom.trim().toLowerCase()] = c.photoUrl;
  });

  wrap.innerHTML = taches.map(t => {
    const dateLabel = t.date ? jourDateFr(t.date) : '';
    const badge = t.statut === 'fait' ? '<span class="badge badge-ok">Fait</span>' : '<span class="badge badge-warn">À faire</span>';
    const nomCheval = chevalParBox[t.boxId]?.trim();
    const photoCheval = nomCheval ? photoParNomCheval[nomCheval.toLowerCase()] : null;
    const vignette = photoCheval ? `<img src="${escapeHtml(photoCheval)}" style="width:36px; height:36px; border-radius:50%; object-fit:cover; flex:none;">` : '';
    return `
    <div class="data-row">
      ${vignette}
      <div class="data-main">
        <div class="data-title">${escapeHtml(t.boxNom || 'Box')} — ${dateLabel}</div>
        <div class="data-sub">${badge}</div>
      </div>
      ${t.statut !== 'fait' ? `<div class="data-actions"><button class="btn-sm primary" onclick="window.marquerNettoyageFait('${t.id}')">Marquer comme fait</button></div>` : ''}
    </div>`;
  }).join('');
}
window.marquerNettoyageFait = async (id) => {
  await updateDoc(doc(db, 'nettoyages', id), { statut: 'fait', dateRealisation: new Date().toISOString() });
  chargerNettoyage();
};

// ==========================================================================
// PLANNING BÉNÉVOLES (mes créneaux + planning complet de l'équipe)
// ==========================================================================
async function chargerPlanningBenevole() {
  await Promise.all([chargerMesCreneauxBenevole(), chargerPlanningEquipeBenevole()]);
}

async function chargerMesCreneauxBenevole() {
  const wrap = document.getElementById('zoneMesCreneauxBenevole');
  const snap = await getDocs(query(collection(db, 'planning_benevoles'), where('assigneA', '==', membreUid)));
  let creneaux = [];
  snap.forEach(d => creneaux.push({ ...d.data(), id: d.id }));
  creneaux.sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.heure || '').localeCompare(b.heure || ''));
  if (creneaux.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucun créneau qui vous soit assigné pour l\'instant.</div>';
    return;
  }
  wrap.innerHTML = creneaux.map(c => {
    const dateLabel = c.date ? jourDateFr(c.date) : '';
    const badge = c.statut === 'fait' ? '<span class="badge badge-ok">Fait</span>' : '<span class="badge badge-warn">À venir</span>';
    return `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${escapeHtml(c.tache)} — ${dateLabel}${c.heure ? ' à ' + escapeHtml(c.heure) : ''}</div>
        <div class="data-sub">${badge}</div>
      </div>
      ${c.statut !== 'fait' ? `<div class="data-actions"><button class="btn-sm primary" onclick="window.marquerPlanningBenevoleFait('${c.id}')">Marquer comme fait</button></div>` : ''}
    </div>`;
  }).join('');
}
window.marquerPlanningBenevoleFait = async (id) => {
  await updateDoc(doc(db, 'planning_benevoles', id), { statut: 'fait', dateRealisation: new Date().toISOString() });
  chargerMesCreneauxBenevole();
  chargerPlanningEquipeBenevole();
};
window.prendreCreneauBenevole = async (id) => {
  try {
    await updateDoc(doc(db, 'planning_benevoles', id), {
      assigneA: membreUid,
      assigneNom: `${membreData.prenom || ''} ${membreData.nom || ''}`.trim()
    });
    chargerMesCreneauxBenevole();
    chargerPlanningEquipeBenevole();
  } catch (err) {
    alert('Erreur : ' + (err.code || err.message) + '\n\nCe créneau a peut-être déjà été pris par quelqu\'un d\'autre entre-temps.');
    chargerPlanningEquipeBenevole();
  }
};

async function chargerPlanningEquipeBenevole() {
  const wrap = document.getElementById('zonePlanningEquipeBenevole');
  const snap = await getDocs(collection(db, 'planning_benevoles'));
  let creneaux = [];
  const aujourdhui = dateISOLocale(new Date());
  snap.forEach(d => {
    const c = d.data();
    if (c.statut !== 'fait' && (c.date || '') >= aujourdhui) creneaux.push({ id: d.id, ...c });
  });
  creneaux.sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.heure || '').localeCompare(b.heure || ''));
  if (creneaux.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucun créneau à venir dans le planning de l\'équipe.</div>';
    return;
  }
  wrap.innerHTML = creneaux.map(c => {
    const dateLabel = c.date ? jourDateFr(c.date) : '';
    const estOuvert = !c.assigneA;
    return `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${escapeHtml(c.tache)} — ${dateLabel}${c.heure ? ' à ' + escapeHtml(c.heure) : ''}</div>
        <div class="data-sub">Bénévole : ${estOuvert ? '<em>Non assigné</em>' : escapeHtml(c.assigneNom || '—')}</div>
      </div>
      ${estOuvert ? `<div class="data-actions"><button class="btn-sm primary" onclick="window.prendreCreneauBenevole('${c.id}')">Je m'en occupe</button></div>` : ''}
    </div>`;
  }).join('');
}

// ==========================================================================
// CHAT AVEC LARA
// ==========================================================================
async function chargerChat() {
  const msgsSnap = await getDocs(collection(db, 'conversations', membreUid, 'messages'));
  const msgs = [];
  msgsSnap.forEach(d => msgs.push({ ...d.data(), id: d.id }));
  msgs.sort((a, b) => (a.dateEnvoi || '').localeCompare(b.dateEnvoi || ''));
  const wrap = document.getElementById('chatThreadMembre');
  wrap.innerHTML = msgs.map(m => bulleMessage(m)).join('') || '<div class="empty-state">Aucun message pour l\'instant. Dites bonjour à Lara !</div>';
  wrap.scrollTop = 999999;
}
async function marquerChatLu() {
  const msgsSnap = await getDocs(collection(db, 'conversations', membreUid, 'messages'));
  const nonLus = [];
  msgsSnap.forEach(d => { const m = d.data(); if (m.expediteur === 'admin' && !m.lu) nonLus.push(d.id); });
  if (nonLus.length > 0) {
    await Promise.all(nonLus.map(id => updateDoc(doc(db, 'conversations', membreUid, 'messages', id), { lu: true })));
    await setDoc(doc(db, 'conversations', membreUid), { nonLuMembre: false }, { merge: true });
  }
  document.getElementById('zoneAlerteMessage').innerHTML = '';
  document.getElementById('tabMessagesBtn')?.classList.remove('has-unread');
  chargerChat();
}
async function afficherAlerteMessage() {
  const convDoc = await getDoc(doc(db, 'conversations', membreUid));
  const zone = document.getElementById('zoneAlerteMessage');
  const nonLu = convDoc.exists() && convDoc.data().nonLuMembre;
  document.getElementById('tabMessagesBtn')?.classList.toggle('has-unread', !!nonLu);
  zone.innerHTML = nonLu ? `<div class="alerte-message" onclick="window.ouvrirMessagesEtLire()">${icone('message')} Vous avez un nouveau message de Lara — cliquez pour le lire</div>` : '';
}
window.ouvrirMessagesEtLire = () => {
  document.querySelector('.tab-btn[data-tab="messages"]').click();
  marquerChatLu();
};
window.marquerMessagesLusDepuisAccordeon = () => marquerChatLu();

async function envoyerMessageMembre() {
  const input = document.getElementById('chatInputMembre');
  const texte = input.value.trim();
  if (!texte) return;
  input.value = '';
  const maintenant = new Date().toISOString();
  await addDoc(collection(db, 'conversations', membreUid, 'messages'), { texte, expediteur: 'membre', dateEnvoi: maintenant, lu: false });
  await setDoc(doc(db, 'conversations', membreUid), { dernierMessage: texte, dateDernierMessage: maintenant, nonLuAdmin: true }, { merge: true });
  chargerChat();
}
function bulleMessage(m) {
  const estMoi = m.expediteur === 'membre';
  const heure = m.dateEnvoi ? new Date(m.dateEnvoi).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }) : '';
  const coche = estMoi ? `<span class="chat-check ${m.lu ? 'lu' : ''}">${m.lu ? icone('coche', 14) + icone('coche', 14) : icone('coche', 14)}</span>` : '';
  return `<div class="chat-bubble ${estMoi ? 'moi' : 'autre'}">${escapeHtml(m.texte)}<div class="chat-meta">${heure} ${coche}</div></div>`;
}

// ==========================================================================
// BOUTIQUE — panier local, commande à valider par l'admin
// ==========================================================================
let panierLocal = [];
async function chargerBoutiqueMembre() {
  const wrap = document.getElementById('zoneArticlesBoutique');
  try {
    const snap = await getDocs(query(collection(db, 'articles_boutique'), where('actif', '==', true)));
    const articles = [];
    snap.forEach(d => articles.push({ ...d.data(), id: d.id }));
    window._catalogueBoutique = {};
    articles.forEach(a => { window._catalogueBoutique[a.id] = { nom: a.nom, prix: Number(a.prix), stock: Number(a.stock) }; });
    if (articles.length === 0) {
      wrap.innerHTML = '<div class="empty-state">Aucun article disponible pour l\'instant.</div>';
    } else {
      wrap.innerHTML = articles.map(a => `
        <div class="data-row">
          ${a.photoURL ? `<img src="${escapeHtml(a.photoURL)}" style="width:52px; height:52px; border-radius:6px; object-fit:cover; flex:none;">` : ''}
          <div class="data-main">
            <div class="data-title">${escapeHtml(a.nom)}</div>
            <div class="data-sub">${Number(a.prix).toFixed(2)} € TTC · ${a.stock > 0 ? `${a.stock} en stock` : '<span class="badge badge-danger">Rupture de stock</span>'}</div>
          </div>
          <div class="data-actions">
            <button class="btn-sm primary" ${a.stock <= 0 ? 'disabled' : ''} onclick="window.ajouterAuPanier('${idSur(a.id)}')">Ajouter au panier</button>
          </div>
        </div>`).join('');
    }
  } catch (err) {
    wrap.innerHTML = `<div class="banner-alert danger">Erreur : ${escapeHtml(err.code || '')} — ${escapeHtml(err.message || String(err))}</div>`;
    return;
  }
  afficherPanier();
  chargerMesCommandes();
}
window.ajouterAuPanier = (articleId) => {
  const art = (window._catalogueBoutique || {})[articleId];
  if (!art) return;
  const { nom, prix, stock } = art;
  const existant = panierLocal.find(l => l.articleId === articleId);
  if (existant) {
    if (existant.quantite >= stock) { alert('Stock insuffisant.'); return; }
    existant.quantite++;
  } else {
    panierLocal.push({ articleId, nom, prix, quantite: 1 });
  }
  afficherPanier();
};
window.retirerDuPanier = (articleId) => {
  panierLocal = panierLocal.filter(l => l.articleId !== articleId);
  afficherPanier();
};
function afficherPanier() {
  const wrap = document.getElementById('zonePanier');
  const totalEl = document.getElementById('panierTotal');
  if (panierLocal.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Panier vide.</div>';
    totalEl.textContent = '';
    return;
  }
  wrap.innerHTML = panierLocal.map(l => `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${l.quantite} × ${escapeHtml(l.nom)}</div>
        <div class="data-sub">${(l.prix * l.quantite).toFixed(2)} € TTC</div>
      </div>
      <div class="data-actions"><button class="btn-sm danger" onclick="window.retirerDuPanier('${idSur(l.articleId)}')">Retirer</button></div>
    </div>`).join('');
  const total = Math.round(panierLocal.reduce((s, l) => s + l.prix * l.quantite, 0) * 100) / 100;
  totalEl.textContent = `Total : ${total.toFixed(2)} € TTC`;
}
document.getElementById('btnValiderPanier').addEventListener('click', async () => {
  if (panierLocal.length === 0) { alert('Votre panier est vide.'); return; }
  const total = Math.round(panierLocal.reduce((s, l) => s + l.prix * l.quantite, 0) * 100) / 100;
  await addDoc(collection(db, 'commandes'), {
    membreId: membreUid,
    lignes: panierLocal.map(l => ({ articleId: l.articleId, nom: l.nom, prixUnitaire: l.prix, quantite: l.quantite })),
    total, statut: 'en_attente', dateCreation: serverTimestamp()
  });
  panierLocal = [];
  afficherPanier();
  alert('Commande envoyée à Lara pour validation.');
  chargerMesCommandes();
});
async function chargerMesCommandes() {
  const snap = await getDocs(query(collection(db, 'commandes'), where('membreId', '==', membreUid)));
  const commandes = [];
  snap.forEach(d => commandes.push({ ...d.data(), id: d.id }));
  commandes.sort((a, b) => (b.dateCreation?.toMillis?.() || 0) - (a.dateCreation?.toMillis?.() || 0));
  const wrap = document.getElementById('zoneMesCommandes');
  if (commandes.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucune commande pour l\'instant.</div>';
    return;
  }
  wrap.innerHTML = commandes.map(c => {
    const detail = (c.lignes || []).map(l => `${l.quantite} × ${escapeHtml(l.nom)}`).join(', ');
    const badge = c.statut === 'validee' ? '<span class="badge badge-ok">Validée</span>'
      : c.statut === 'annulee' ? '<span class="badge badge-danger">Annulée</span>'
      : '<span class="badge badge-warn">En attente</span>';
    return `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${Number(c.total).toFixed(2)} € TTC ${badge}</div>
        <div class="data-sub">${detail}</div>
      </div>
    </div>`;
  }).join('');
}

// ==========================================================================
// HISTORIQUE DE MES PAIEMENTS (lecture seule)
// ==========================================================================
async function chargerHistoriquePaiementsMembre() {
  const zone = document.getElementById('zonePaiements');
  const snap = await getDocs(query(collection(db, 'paiements'), where('membreId', '==', membreUid)));
  const paiements = [];
  snap.forEach(d => paiements.push(d.data()));
  paiements.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (paiements.length === 0) {
    zone.innerHTML = '<div class="empty-state">Aucun paiement enregistré pour l\'instant.</div>';
    return;
  }
  zone.innerHTML = paiements.map(p => `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${escapeHtml(p.type)} — ${Number(p.montant).toFixed(2)} € TTC</div>
        <div class="data-sub">${p.date || ''}${p.note ? ' · ' + escapeHtml(p.note) : ''}</div>
      </div>
    </div>`).join('');
}

// ==========================================================================
// STOCK — les membres peuvent signaler une prise
// ==========================================================================
let stockCache = [];
async function chargerStockMembre() {
  const wrap = document.getElementById('zoneStockMembre');
  try {
    const snap = await getDocs(collection(db, 'stock'));
    stockCache = [];
    snap.forEach(d => stockCache.push({ ...d.data(), id: d.id }));
    document.getElementById('tabStockBtn')?.classList.toggle('has-unread', stockCache.some(x => (Number(x.quantite)||0) <= 1));
    if (stockCache.length === 0) {
      wrap.innerHTML = '<div class="empty-state">Aucun article de stock enregistré pour l\'instant.</div>';
      return;
    }
    wrap.innerHTML = stockCache.map(s => `
      <div class="data-row">
        <div class="data-main">
          <div class="data-title">${(Number(s.quantite)||0) <= 1 ? '<span class="point-rouge"></span>' : ''}${escapeHtml(s.nom)}</div>
          <div class="data-sub">${s.quantite <= 0 ? '<span class="badge badge-danger">Épuisé</span>' : `${s.quantite} ${escapeHtml(s.unite || '')} en stock`} ${(Number(s.quantite)||0) <= 1 ? '<span class="badge badge-danger">À recommander</span>' : ''}</div>
        </div>
        <div class="data-actions">
          ${membreData.chefBenevoles ? `<button class="btn-sm primary" onclick="window.ajouterStock('${s.id}')">+ Ajouter</button>` : ''}
          <button class="btn-sm" ${s.quantite <= 0 ? 'disabled' : ''} onclick="window.signalerPriseStock('${s.id}')">${membreData.chefBenevoles ? '− Retirer' : "J'ai pris quelque chose"}</button>
        </div>
      </div>`).join('');
  } catch (err) {
    wrap.innerHTML = `<div class="banner-alert danger">Erreur : ${escapeHtml(err.code || '')} — ${escapeHtml(err.message || String(err))}</div>`;
  }
}
// Abonnement « 10 cours + 1 offert » présenté en cases à tamponner : 11 cases, la dernière est le cours gratuit.
function carteFidelite(abo) {
  const utilises = [...(abo.coursUtilises || [])].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const restants = 11 - utilises.length;
  const cases = [];
  for (let n = 1; n <= 11; n++) {
    const c = utilises[n - 1];
    const offert = n === 11;
    const jj = c ? new Date(c.date + 'T00:00:00').toLocaleDateString('fr-BE', { day: '2-digit', month: '2-digit' }) : '';
    cases.push(`<div class="carte-case ${c ? 'tampon' : ''} ${offert ? 'offert' : ''}" title="${c ? escapeHtml(formatDateCourteMembre(c.date)) : (offert ? 'Cours offert' : 'Cours ' + n)}">
      ${c ? `<span class="carte-tampon">${icone('cheval', 26)}</span><span class="carte-date">${jj}</span>` : (offert ? '<span class="carte-cadeau">' + icone('cadeau', 26) + '</span><span class="carte-date">GRATUIT</span>' : `<span class="carte-num">${n}</span>`)}
    </div>`);
  }
  return `
    <div class="carte-fidelite">
      <div class="carte-entete">
        <div><div class="carte-titre">Abonnement</div><div class="carte-sous">10 cours + 1 gratuit</div></div>
        <div class="carte-solde ${restants <= 2 ? 'bas' : ''}"><strong>${restants}</strong><span>/ 11 restants</span></div>
      </div>
      <div class="carte-grille">${cases.join('')}</div>
      <div class="carte-pied">
        <span>Souscrit le ${formatDateCourteMembre(abo.dateSouscription)}</span>
        ${abo.paye ? `<span class="badge badge-ok">Payé le ${formatDateCourteMembre(abo.datePaiement)}</span>` : '<span class="badge badge-warn">Non payé</span>'}
      </div>
    </div>`;
}
function formatDateCourteMembre(iso) {
  if (!iso) return '—';
  return new Date(iso + 'T00:00:00').toLocaleDateString('fr-BE', { day:'2-digit', month:'2-digit', year:'numeric' });
}
let abonnementsMembreCache = [];
// Décompte automatique côté membre : à sa 1re connexion, ses cours VALIDÉS dont
// le jour est arrivé (aujourd'hui compris) sont ajoutés à son abonnement actif,
// une seule fois (comparaison par date), en respectant les dates retirées par
// Lara (coursExclus). Même logique que côté admin.
async function synchroniserMonAbonnement() {
  try {
    const snapAbo = await getDocs(query(collection(db, 'abonnements_membres'), where('membreId', '==', membreUid), where('actif', '==', true)));
    if (snapAbo.empty) return;
    const aboDoc = snapAbo.docs[0];
    const abo = aboDoc.data();
    const utilises = [...(abo.coursUtilises || [])];
    const exclus = abo.coursExclus || [];
    const aujourdhui = dateISOLocale(new Date());
    const snapR = await getDocs(query(collection(db, 'reservations'), where('membreId', '==', membreUid)));
    const dejaPris = {};
    utilises.forEach(c => { dejaPris[c.date] = (dejaPris[c.date] || 0) + 1; });
    const cours = [];
    snapR.forEach(d => { const r = d.data(); if (r.type === 'cours' && r.statut === 'validee' && r.date <= aujourdhui && r.date >= (abo.dateSouscription || '')) cours.push(r); });
    cours.sort((a, b) => (a.date + a.heureDebut).localeCompare(b.date + b.heureDebut));
    const nouveaux = [];
    for (const r of cours) {
      if (exclus.includes(r.date)) continue;
      if (dejaPris[r.date] > 0) { dejaPris[r.date]--; continue; }
      if (utilises.length + nouveaux.length >= 11) break;
      nouveaux.push({ date: r.date });
    }
    if (!nouveaux.length) return;
    await updateDoc(doc(db, 'abonnements_membres', aboDoc.id), { coursUtilises: utilises.concat(nouveaux) });
    try { await updateDoc(doc(db, 'membres', membreUid), { abonnementRestants: 11 - utilises.length - nouveaux.length }); } catch (e) {}
    afficherRappelAbonnement();
  } catch (err) { console.warn('Décompte automatique :', err); }
}

async function chargerAbonnementMembre() {
  await synchroniserMonAbonnement();
  const zoneActuel = document.getElementById('zoneAbonnementMembreActuel');
  const zoneHisto = document.getElementById('zoneAbonnementMembreHistorique');
  try {
    const snap = await getDocs(query(collection(db, 'abonnements_membres'), where('membreId', '==', membreUid)));
    abonnementsMembreCache = [];
    snap.forEach(d => abonnementsMembreCache.push({ ...d.data(), id: d.id }));
    abonnementsMembreCache.sort((a, b) => (b.dateSouscription || '').localeCompare(a.dateSouscription || ''));

    const actif = abonnementsMembreCache.find(a => a.actif);
    if (!actif) {
      zoneActuel.innerHTML = `
        <div class="empty-state">Vous n'avez pas d'abonnement actif pour le moment.</div>
        <button class="btn-sm primary" style="margin-top:10px;" onclick="window.demanderNouvelAbonnement()">Demander un nouvel abonnement</button>`;
    } else {
      const utilises = actif.coursUtilises || [];
      const restants = 11 - utilises.length;
      zoneActuel.innerHTML = `
        ${carteFidelite(actif)}
        ${restants <= 2 ? `<div class="banner-alert ${restants===0?'danger':''}" style="margin-top:10px;">${restants === 0 ? "Votre abonnement est épuisé." : `Il ne vous reste que ${restants} cours.`} <button class="btn-sm primary" style="margin-top:6px;" onclick="window.demanderNouvelAbonnement()">Demander un nouvel abonnement</button></div>` : ''}
        `;
    }

    const historique = abonnementsMembreCache.filter(a => !a.actif);
    zoneHisto.innerHTML = historique.length === 0
      ? '<div class="empty-state">Aucun abonnement passé.</div>'
      : historique.map(a => {
          const utilises = a.coursUtilises || [];
          return `<div class="data-row"><div class="data-main"><div class="data-title">Souscrit le ${formatDateCourteMembre(a.dateSouscription)}</div><div class="data-sub">${a.paye ? 'Payé le ' + formatDateCourteMembre(a.datePaiement) : 'Non payé'} · ${utilises.length}/11 cours utilisés</div></div></div>`;
        }).join('');
  } catch (err) {
    zoneActuel.innerHTML = '<div class="empty-state">Impossible de charger votre abonnement pour le moment.</div>';
  }
}
window.demanderNouvelAbonnement = async () => {
  const restants = await coursRestantsAbonnementActif();
  if (restants !== null && restants > 2) { alert(`Il vous reste ${restants} cours sur votre abonnement : pas besoin d'en demander un nouveau pour l'instant.`); return; }
  await updateDoc(doc(db, 'membres', membreUid), { abonnementRenouvellementDemande: true });
  alert('Votre demande a bien été transmise à Lara.');
};

window.signalerPriseStock = async (id) => {
  const item = stockCache.find(s => s.id === id);
  if (!item) return;
  const quantiteStr = prompt(`Quelle quantité de "${item.nom}" avez-vous prise ? (unité : ${item.unite || '—'})`, '1');
  if (quantiteStr === null) return;
  const quantite = parseFloat(quantiteStr.replace(',', '.'));
  if (!quantite || quantite <= 0) { alert('Merci d\'indiquer une quantité valide.'); return; }
  const nouvelleQuantite = Math.max(0, (item.quantite || 0) - quantite);
  try {
    await updateDoc(doc(db, 'stock', id), { quantite: nouvelleQuantite });
    await addDoc(collection(db, 'stock_signalements'), {
      membreId: membreUid,
      stockId: id,
      nom: item.nom,
      quantitePrise: quantite,
      unite: item.unite || '',
      typeMouvement: 'retrait',
      dateSignalement: new Date().toISOString()
    });
    await chargerStockMembre();
  } catch (err) {
    alert('Erreur : ' + (err.code || err.message));
  }
};
window.ajouterStock = async (id) => {
  const item = stockCache.find(s => s.id === id);
  if (!item) return;
  const quantiteStr = prompt(`Quelle quantité de "${item.nom}" ajoutes-tu au stock ? (unité : ${item.unite || '—'})`, '1');
  if (quantiteStr === null) return;
  const quantite = parseFloat(quantiteStr.replace(',', '.'));
  if (!quantite || quantite <= 0) { alert('Merci d\'indiquer une quantité valide.'); return; }
  const nouvelleQuantite = (item.quantite || 0) + quantite;
  try {
    await updateDoc(doc(db, 'stock', id), { quantite: nouvelleQuantite });
    await addDoc(collection(db, 'stock_signalements'), {
      membreId: membreUid,
      stockId: id,
      nom: item.nom,
      quantitePrise: quantite,
      unite: item.unite || '',
      typeMouvement: 'ajout',
      dateSignalement: new Date().toISOString()
    });
    await chargerStockMembre();
  } catch (err) {
    alert('Erreur : ' + (err.code || err.message));
  }
};

// Filet de sécurité : si une zone reste bloquée sur "..." après un moment.
setTimeout(() => {
  document.querySelectorAll('.empty-state').forEach(el => {
    if (el.textContent.trim() === '...') {
      el.textContent = 'Page vide — une erreur a peut-être empêché le chargement. Recharge la page (Ctrl+F5).';
    }
  });
}, 7000);


// ==========================================================================
// PLANNING DES RÉSERVATIONS — consultation seule (chef des bénévoles)
// Aucune action : ni validation, ni annulation, ni modification.
// ==========================================================================
let semainePlanningChef = lundiDeLaSemaine(new Date());
async function chargerPlanningChef() {
  const lundi = new Date(semainePlanningChef);
  const dimanche = new Date(lundi); dimanche.setDate(dimanche.getDate() + 6);
  document.getElementById('pcSemaineLabel').textContent =
    `Semaine du ${lundi.toLocaleDateString('fr-BE', {day:'numeric', month:'long'})} au ${dimanche.toLocaleDateString('fr-BE', {day:'numeric', month:'long', year:'numeric'})}`;
  const grille = document.getElementById('pcGrille');
  try {
    const snap = await getDocs(query(collection(db, 'reservations'), where('date', '>=', dateISOLocale(lundi)), where('date', '<=', dateISOLocale(dimanche))));
    const parJour = {};
    snap.forEach(d => {
      const r = d.data();
      if (r.statut !== 'validee' && r.statut !== 'en_attente') return;
      (parJour[r.date] = parJour[r.date] || []).push(r);
    });
    let html = '';
    for (let i = 0; i < 7; i++) {
      const j = new Date(lundi); j.setDate(j.getDate() + i);
      const iso = dateISOLocale(j);
      const liste = (parJour[iso] || []).sort((a, b) => (a.heureDebut || '').localeCompare(b.heureDebut || ''));
      const exc = await exceptionJour(iso);
      const hj = horaireDuJour(j.getDay() === 0 ? 7 : j.getDay());
      const fermeJour = !!(exc?.ferme || (!hj.ouvert && !(exc && (exc.heureDebut || exc.heureFin))));
      const chefEstEnseignante = membreData.chefBenevoles === true;
      const lignes = liste.map(r => {
        const prenom = r.membrePrenom || 'Membre';
        const profNom = r.type === 'cours' ? (r.enseignant === 'francoise' ? 'Françoise' : 'Lara') : '';
        const cheval = r.type === 'cours' ? (r.chevalValideNom || '') : '';
        const detail = r.type === 'libre' ? `${escapeHtml(prenom)} (piste libre)` : `${escapeHtml(prenom)} (${escapeHtml(cheval)})`;
        const cls = r.statut === 'validee' ? 'valide' : 'attente';
        const avertFerme = fermeJour ? icone('alerte', 14) + ' ' : '';
        const prof = profNom ? ` · ${icone('diplome', 16)} <strong>${chefEstEnseignante && profNom === 'Françoise' ? 'Vous donnez ce cours' : 'avec ' + escapeHtml(profNom)}</strong>` : '';
        return `<div class="creneau-btn ${cls}" style="cursor:default; text-align:left; white-space:normal; line-height:1.25;">${avertFerme}${escapeHtml(r.heureDebut)} — ${detail}${prof}${r.statut === 'en_attente' ? ' <em>(en attente)</em>' : ''}${fermeJour ? ' <em>(jour fermé !)</em>' : ''}</div>`;
      }).join('');
      const titre = j.toLocaleDateString('fr-BE', {weekday:'short', day:'numeric', month:'short'});
      html += `<div class="resa-jour"><div class="resa-jour-titre">${escapeHtml(titre.charAt(0).toUpperCase() + titre.slice(1))}</div>${fermeJour ? '<div class="empty-state" style="margin:0;">Fermé</div>' : ''}<div class="resa-creneaux">${lignes || (fermeJour ? '' : '<div class="empty-state" style="margin:0;">—</div>')}</div></div>`;
    }
    grille.innerHTML = html;
  } catch (err) {
    grille.innerHTML = '<div class="empty-state">Planning indisponible pour le moment.</div>';
  }
}
document.getElementById('pcSemainePrec')?.addEventListener('click', () => { semainePlanningChef.setDate(semainePlanningChef.getDate() - 7); chargerPlanningChef(); });
document.getElementById('pcSemaineSuiv')?.addEventListener('click', () => { semainePlanningChef.setDate(semainePlanningChef.getDate() + 7); chargerPlanningChef(); });
