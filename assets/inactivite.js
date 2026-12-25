/* RÈGLE FIXE D'HÉLÈNE (tous ses sites) : un membre (jamais un admin, le super
   admin ni le compte démo Hexelya) qui ne s'est pas connecté depuis 3 mois est
   archivé automatiquement. Archivage seulement, jamais de suppression.
   Dernière trace = la plus récente des dates connues (connexion, activité,
   inscription, création, réactivation). Sans aucune date : on ne touche à rien. */
export const INACTIVITE_MOIS = 3;
export const CHAMPS_TRACE = ['derniereConnexion', 'derniereActivite', 'dateInscription', 'dateCreation', 'createdAt', 'dateReactivation'];
export function versMs(v) {
  if (!v) return 0;
  if (typeof v === 'number') return v;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (typeof v.seconds === 'number') return v.seconds * 1000;
  if (v instanceof Date) return v.getTime();
  const t = Date.parse(v);
  return isNaN(t) ? 0 : t;
}
export function derniereTrace(m) {
  return Math.max(0, ...CHAMPS_TRACE.map(c => versMs(m && m[c])));
}
export function limiteInactivite(maintenant = new Date()) {
  const d = new Date(maintenant.getTime());
  d.setMonth(d.getMonth() - INACTIVITE_MOIS);
  return d.getTime();
}
// estProtege(m) : vrai pour un admin, le super admin ou le compte démo.
export function aArchiverPourInactivite(m, estProtege, maintenant = new Date()) {
  if (!m || m.archive || estProtege(m)) return false;
  const trace = derniereTrace(m);
  return trace > 0 && trace < limiteInactivite(maintenant);
}
export const MOTIF_ARCHIVAGE_AUTO = 'Aucune connexion depuis 3 mois (archivage automatique)';
