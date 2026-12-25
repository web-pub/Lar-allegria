// Test hors navigateur : archivage automatique après 3 mois sans connexion (règle fixe d'Hélène).
// Lancer : node outils/test_inactivite.mjs
import { aArchiverPourInactivite, derniereTrace } from '../assets/inactivite.js';
const now = new Date('2027-04-15T10:00:00Z');
const il = (j) => new Date(now.getTime() - j * 864e5).toISOString();
const protege = (m) => ['admin', 'superadmin', 'super_admin'].includes(m.role) || m.compteDemo === true || m.identifiant === 'Hexelya';
const a = (m) => aArchiverPourInactivite(m, protege, now);
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log('ECHEC :', n); } };
t('membre inactif depuis 100 jours : archivé', a({ role: 'membre', derniereConnexion: il(100) }));
t('membre connecté il y a 30 jours : gardé', !a({ role: 'membre', derniereConnexion: il(30) }));
t('activité récente compte', !a({ role: 'membre', derniereConnexion: il(200), derniereActivite: il(5) }));
t('jamais connecté, créé il y a 4 mois : archivé', a({ role: 'membre', dateInscription: { toMillis: () => now.getTime() - 125 * 864e5 } }));
t('jamais connecté, créé il y a 1 mois : gardé', !a({ role: 'membre', createdAt: { seconds: (now.getTime() - 30 * 864e5) / 1000 } }));
t('réactivé il y a 10 jours : gardé', !a({ role: 'membre', derniereConnexion: il(300), dateReactivation: il(10) }));
t('admin jamais archivé', !a({ role: 'admin', derniereConnexion: il(400) }));
t('super admin jamais archivé', !a({ role: 'superadmin', derniereConnexion: il(400) }));
t('compte démo jamais archivé', !a({ role: 'membre', compteDemo: true, derniereConnexion: il(400) }));
t('déjà archivé : rien', !a({ role: 'membre', archive: true, derniereConnexion: il(400) }));
t('aucune date : on ne touche à rien', !a({ role: 'membre' }));
t('date illisible ignorée', derniereTrace({ derniereConnexion: 'n/importe quoi' }) === 0);
console.log(ko ? `GLOBAL ECHEC ${ko}` : `GLOBAL OK ${ok}`); process.exit(ko ? 1 : 0);
