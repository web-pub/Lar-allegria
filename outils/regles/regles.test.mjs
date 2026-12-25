// Lar'Allegria — tests automatiques des règles Firestore (émulateur, aucune vraie donnée).
import { initializeTestEnvironment, assertSucceeds as ok, assertFails as non } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, getDoc, setDoc, updateDoc, getDocs, collection, addDoc, deleteDoc, Timestamp, serverTimestamp, setLogLevel } from 'firebase/firestore';
setLogLevel('silent');
const env = await initializeTestEnvironment({ projectId:'demo-lar-allegria', firestore:{ host:'127.0.0.1', port:8080, rules: readFileSync('firestore.rules','utf8') } });
const ctx=(id,prov='password')=>env.authenticatedContext(id,{ firebase:{sign_in_provider:prov} }).firestore();
const hier=Timestamp.fromMillis(Date.now()-864e5), demain=Timestamp.fromMillis(Date.now()+864e5);
await env.withSecurityRulesDisabled(async c=>{ const d=c.firestore();
  await setDoc(doc(d,'membres/sup'),{role:'superadmin',prenom:'S'});
  await setDoc(doc(d,'membres/adm'),{role:'admin',prenom:'L'});
  await setDoc(doc(d,'membres/m1'),{role:'membre',prenom:'A',typeMembre:'cours'});
  await setDoc(doc(d,'membres/m2'),{role:'membre',prenom:'B'});
  await setDoc(doc(d,'membres/demo'),{role:'membre',prenom:'Hexelya',compteDemo:true});
  await setDoc(doc(d,'membres/chef'),{role:'membre',typeMembre:'benevole',chefBenevoles:true});
  await setDoc(doc(d,'membres/ben'),{role:'membre',typeMembre:'benevole'});
  await setDoc(doc(d,'mots_de_passe/m1'),{motDePasseActuel:'x',maj:'2026'});
  await setDoc(doc(d,'mots_de_passe/sup'),{motDePasseActuel:'x',maj:'2026'});
  await setDoc(doc(d,'comptabilite_ecritures/e1'),{montant:10});
  await setDoc(doc(d,'stock/foin'),{quantite:10});
  await setDoc(doc(d,'articles_blog/paru'),{titre:'t',datePublication:hier});
  await setDoc(doc(d,'articles_blog/avenir'),{titre:'t',datePublication:demain});
  await setDoc(doc(d,'articles_blog/brou'),{titre:'t',datePublication:hier,brouillon:true});
  await setDoc(doc(d,'contrat_versions/v1'),{texte:'x'});
  await setDoc(doc(d,'partenaires/hexelya'),{nom:'Hexelya',partenaireDefaut:true});
  await setDoc(doc(d,'livre_or/pub'),{statut:'publie',nom:'x',message:'y'});
  await setDoc(doc(d,'livre_or/att'),{statut:'en_attente',nom:'x',message:'y'});
  await setDoc(doc(d,'conversations/m1/messages/a'),{texte:'x',expediteur:'admin',lu:false});
});
const pub=env.unauthenticatedContext().firestore(), sup=ctx('sup'), adm=ctx('adm'), m1=ctx('m1'), chef=ctx('chef'), ben=ctx('ben');
const T=[
['coffre : lu par le super admin',()=>ok(getDocs(collection(sup,'mots_de_passe')))],
['coffre : lu par l’admin refusé',()=>non(getDocs(collection(adm,'mots_de_passe')))],
['coffre : un membre ne relit pas son mot de passe',()=>non(getDoc(doc(m1,'mots_de_passe/m1')))],
['coffre : le membre dépose son nouveau mot de passe',()=>ok(setDoc(doc(m1,'mots_de_passe/m1'),{motDePasseActuel:'nouveau1234',maj:'x'}))],
['coffre : le membre n’écrit pas celui d’un autre',()=>non(setDoc(doc(m1,'mots_de_passe/m2'),{motDePasseActuel:'x',maj:'x'}))],
['coffre : l’admin ne touche pas à celui du super admin',()=>non(setDoc(doc(adm,'mots_de_passe/sup'),{motDePasseActuel:'x',maj:'x'}))],
['coffre : visiteur refusé',()=>non(getDoc(doc(pub,'mots_de_passe/m1')))],
['super admin invisible pour l’admin',()=>non(getDoc(doc(adm,'membres/sup')))],
['membre lit sa fiche',()=>ok(getDoc(doc(m1,'membres/m1')))],
['membre lit une autre fiche : refusé',()=>non(getDoc(doc(m1,'membres/m2')))],
['membre se nomme admin : refusé',()=>non(updateDoc(doc(m1,'membres/m1'),{role:'admin'}))],
['membre change son GSM',()=>ok(updateDoc(doc(m1,'membres/m1'),{gsm:'0470'}))],
['admin se nomme super admin : refusé',()=>non(updateDoc(doc(adm,'membres/adm'),{role:'superadmin'}))],
['admin crée un admin : refusé',()=>non(setDoc(doc(adm,'membres/x'),{role:'admin'}))],
['admin crée un membre',()=>ok(setDoc(doc(adm,'membres/x'),{role:'membre',prenom:'X'}))],
['compte démo Hexelya : l’admin ne le modifie pas',()=>non(updateDoc(doc(adm,'membres/demo'),{archive:true}))],
['compte démo Hexelya : l’admin ne le supprime pas',()=>non(deleteDoc(doc(adm,'membres/demo')))],
['compte démo Hexelya : le super admin le modifie',()=>ok(updateDoc(doc(sup,'membres/demo'),{prenom:'Hexelya'}))],
['Google non lié (pas super admin) : refusé',()=>non(getDoc(doc(ctx('m1','google.com'),'membres/m1')))],
['Google du super admin : accepté',()=>ok(getDocs(collection(ctx('sup','google.com'),'mots_de_passe')))],
['comptabilité : membre refusé',()=>non(getDocs(collection(m1,'comptabilite_ecritures')))],
['comptabilité : admin',()=>ok(getDocs(collection(adm,'comptabilite_ecritures')))],
['stock : bénévole simple ne fait que diminuer',async()=>{await ok(updateDoc(doc(ben,'stock/foin'),{quantite:9})); await non(updateDoc(doc(ben,'stock/foin'),{quantite:50}));}],
['stock : chef des bénévoles augmente',()=>ok(updateDoc(doc(chef,'stock/foin'),{quantite:20}))],
['stock : membre cours refusé',()=>non(updateDoc(doc(m1,'stock/foin'),{quantite:1}))],
['blog : article paru lisible',()=>ok(getDoc(doc(pub,'articles_blog/paru')))],
['blog : article à venir caché',()=>non(getDoc(doc(pub,'articles_blog/avenir')))],
['blog : brouillon caché',()=>non(getDoc(doc(pub,'articles_blog/brou')))],
['blog : liste publique refusée',()=>non(getDocs(collection(pub,'articles_blog')))],
['blog : l’admin écrit',()=>ok(setDoc(doc(adm,'articles_blog/n'),{titre:'t',datePublication:demain}))],
['convention : l’admin signe une fois',async()=>{const r=doc(adm,'contrat_versions/v1'); await ok(updateDoc(r,{signeLe:'2026-12-25',signeVersion:1})); await non(updateDoc(r,{signeLe:'2027-01-01',signeVersion:1}));}],
['convention : l’admin ne change pas le texte',()=>non(updateDoc(doc(adm,'contrat_versions/v1'),{texte:'autre'}))],
['convention : personne ne supprime',()=>non(deleteDoc(doc(sup,'contrat_versions/v1')))],
['partenaire Hexelya : l’admin ne le supprime pas',()=>non(deleteDoc(doc(adm,'partenaires/hexelya')))],
['livre d’or : message publié visible',()=>ok(getDoc(doc(pub,'livre_or/pub')))],
['livre d’or : message en attente caché',()=>non(getDoc(doc(pub,'livre_or/att')))],
['livre d’or : visiteur ne publie pas lui-même',()=>non(addDoc(collection(pub,'livre_or'),{statut:'publie',nom:'x',message:'y',date:'x'}))],
['réservation : champ piégé refusé',()=>non(addDoc(collection(m1,'reservations'),{membreId:'m1',date:'2027-01-10',heureDebut:'10:00',type:'cours',statut:'en_attente',membrePrenom:'<img src=x onerror=alert(1)>'}))],
['réservation : demande normale',()=>ok(addDoc(collection(m1,'reservations'),{membreId:'m1',date:'2027-01-10',heureDebut:'10:00',type:'cours',statut:'en_attente'}))],
['messagerie : le membre ne se fait pas passer pour l’admin',()=>non(addDoc(collection(m1,'conversations/m1/messages'),{texte:'x',expediteur:'admin',dateEnvoi:'x',lu:false}))],
['messagerie : lecture d’une autre conversation refusée',()=>non(getDoc(doc(ctx('m2'),'conversations/m1/messages/a')))],
['demande d’inscription : visiteur peut écrire mais pas lire',async()=>{await ok(addDoc(collection(pub,'demandes_inscription'),{statut:'en_attente',nom:'x'})); await non(getDocs(collection(pub,'demandes_inscription')));}],
['veille admin : date lisible par tous',async()=>{await env.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),'public/activite_admin'),{derniere:hier});}); await ok(getDoc(doc(pub,'public/activite_admin')));}],
['veille admin : Lara note sa connexion',()=>ok(setDoc(doc(adm,'public/activite_admin'),{derniere:serverTimestamp()}))],
['veille admin : un membre ne peut pas la changer',()=>non(setDoc(doc(m1,'public/activite_admin'),{derniere:serverTimestamp()}))],
['veille admin : date choisie à la main refusée',()=>non(setDoc(doc(adm,'public/activite_admin'),{derniere:demain}))],
['veille admin : autre document public refusé',()=>non(getDoc(doc(pub,'public/autre')))],
];
let ko=0; for(const [n,f] of T){ try{ await f(); console.log('OK   ',n);}catch(e){ko++;console.log('ECHEC',n,e.message.slice(0,120)); console.log('::error::'+n);} }
console.log(ko?'GLOBAL ECHEC '+ko:'GLOBAL OK '+T.length); await env.cleanup(); process.exit(ko?1:0);
