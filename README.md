# Lar'Allegria by Lara Rossoux — site du club (V01-089)

Dépôt GitHub : **web-pub/Lar-allegria**. Projet Firebase : **Lar-allegria**.

Site de l'école équestre **Lar'Allegria by Lara Rossoux** (ASBL, Grâce-Hollogne),
construit sur le même modèle que le site "Les Cabots de Fernelmont" : un site
statique (HTML/CSS/JS, sans framework ni étape de build) hébergé sur
**Firebase Hosting** et connecté à **Firebase Authentication** + **Firestore**
pour tout ce qui est dynamique (espace membre, espace admin, réservations,
boutique...).

## V01-105 — Publication du contrat : confirmation dans la page

- Le bouton « Publier la version N » ne passe plus par une fenêtre du navigateur : un premier clic affiche le message de confirmation sous le bouton, un 2e clic dans les 30 secondes publie. Les messages d'erreur s'affichent au même endroit.

## V01-104
- Règle fixe d'Hélène : si ni Lara ni le super admin ne se sont connectés depuis 6 mois, le site est mis hors ligne sur GitHub (GitHub Pages désactivé, rien n'est supprimé). Alerte (ticket GitHub) à 5 mois.
- Date écrite dans public/activite_admin à chaque ouverture de l'admin (une date, rien d'autre). Automate mensuel veille-admin.yml + outils/veille_admin.py. Secret PAGES_TOKEN (jeton du compte web-pub) nécessaire pour la désactivation.
- Règles : bloc public/activite_admin (5 tests).

## V01-103
- Règle fixe d'Hélène : un membre (jamais Lara, le super admin ni le compte démo) sans connexion depuis 3 mois est archivé automatiquement à l'ouverture de l'administration. Archivage seulement, aucune suppression. « Réactiver » note la date pour éviter un réarchivage immédiat.
- Module assets/inactivite.js, test outils/test_inactivite.mjs (12 cas, contre-épreuve faite). Règles Firestore inchangées.

## V01-102
- Règles Firestore : une fiche bénévole sans champ « chefBenevoles » bloquait le bénévole simple (stock). Champs lus avec une valeur par défaut. Trouvé par les nouveaux tests automatiques des règles (outils/regles, GitHub Actions).

## 1. Ce que fait le site

- Pages publiques : Accueil, Le Club, Activités, **Nos chevaux**, Lara,
  **Événements**, **Blog**, Tarifs (grille tenue à jour par Lara), Inscription
  (formulaire public de demande d'adhésion), Contact, CGV, Confidentialité.
- **Inscription en ligne** : un visiteur choisit "membre cours", "membre
  demi-pension" (les chevaux appartiennent tous à Lara ; un membre demi-pension
  en a un mis à sa disposition comme s'il était le sien) ou **"membre
  bénévole"** (vient régulièrement aider au club selon un planning de tâches)
  et remplit sa fiche complète. La demande part dans Firestore
  (`demandes_inscription`) ; Lara la valide depuis l'espace admin et crée le
  compte membre.
- **Espace membre** (après connexion) : profil, cheval (si membre demi-pension),
  réservation de la piste dans une grille horaire (cours d'1h ou usage libre
  de la piste, avec prise en compte des jours fermés / horaires exceptionnels
  fixés par Lara), météo affichée sur chaque créneau, activités (stages,
  spectacles), nettoyage du box (si assigné), tarifs, boutique, **stock du
  club** (signaler ce qu'on a pris), messages, historique. Un membre
  "bénévole" voit en plus l'onglet **"Bénévolat"** : ses propres créneaux
  (avec bouton "marquer comme fait") et le planning complet de l'équipe, pour
  que chacun voie qui vient quand et pour quelle tâche.
- **Espace admin** (Lara) : validation des réservations (une seule personne
  à la fois sur la piste), gestion des membres et des demandes d'inscription,
  box et planning de nettoyage, **planning des bénévoles** (assigner une
  tâche, une date et une heure à chaque bénévole, marquer fait, supprimer),
  tarifs, activités, **fiches des chevaux de l'écurie** (nom,
  race, photo, description — les photos sont déposées manuellement dans
  `assets/chevaux/` sur GitHub puis leur URL est collée dans la fiche),
  **calendrier** (jours fermés / horaires exceptionnels de la piste),
  **événements publics** (titre, date, heure, photo, description — visibles
  de tous les visiteurs), **articles de blog** (mode newsletter, brouillon ou
  publié), **stock** (foin, nourriture...), boutique/commandes, messages,
  horaires d'ouverture de la piste, et un onglet **"Contenu du site"** pour
  modifier les textes principaux des pages publiques (titre et texte
  d'accueil, présentation du club, bio de Lara) sans toucher au code.
- **Météo** : via [Open-Meteo](https://open-meteo.com/) (gratuit, sans clé),
  coordonnées de Grâce-Hollogne. Une alerte (pluie, vent, chaleur, gel)
  s'affiche automatiquement sur les créneaux concernés.

## 2. Projet Firebase

✅ Déjà fait : le projet Firebase **`lar-allegria`** est créé et sa config
est déjà branchée dans `assets/firebase-config.js` et `.firebaserc`. Il reste
seulement à activer les deux services suivants dans la
[console Firebase](https://console.firebase.google.com/project/lar-allegria) :

1. **Authentication** → Sign-in method → active **E-mail/Mot de passe** (si
   ce n'est pas déjà fait).
2. **Firestore Database** → Créer une base de données → région Europe (ex.
   `eur3` ou `europe-west1`) → mode production (si ce n'est pas déjà fait).

## 3. Créer le compte de Lara (administratrice)

Comme le site n'a pas de serveur (pas de Cloud Functions), la création d'un
compte se fait en deux étapes toutes simples. **Identifiant prévu pour
Lara : `ADMIN`** — choisis toi-même un mot de passe fort au moment de créer
le compte (ne le note pas ici ni dans aucun fichier du dépôt : garde-le dans
un gestionnaire de mots de passe). Lara pourra le changer elle-même ensuite
depuis l'espace admin, onglet "Paramètres" → "Mon mot de passe".

1. Dans la console Firebase → **Authentication** → **Users** → **Add user**.
   - Email : `admin@membres.lar-allegria.local` (le mot-clé, ici "admin",
     est l'identifiant que Lara tapera pour se connecter sur
     `connexion.html`, qui transforme automatiquement l'identifiant saisi en
     cette adresse — donc taper "ADMIN" ou "admin" fonctionne pareil).
   - Mot de passe : au choix (fort, non stocké ici).
   - Une fois créé, **copie l'UID** généré (une longue chaîne du type
     `8f3kd92J...`).
2. Dans la console Firebase → **Firestore Database** → **Start collection** →
   nom de la collection : `membres`. Crée un document dont l'**ID est
   exactement cet UID**, avec au minimum les champs :
   - `role` (string) = `admin`
   - `identifiant` (string) = `ADMIN`
   - `prenom` (string) = `Lara`
   - `nom` (string) = `Rossoux`

Lara peut alors se connecter sur `connexion.html` avec l'identifiant `ADMIN`
et le mot de passe choisi à l'étape 1, et elle arrive sur `admin.html`. Elle
peut changer ce mot de passe à tout moment depuis l'onglet **Paramètres** de
l'espace admin.

## 3bis. Créer le compte super-admin (HeleneL)

Même principe, mais avec `role` = `superadmin` : ce compte a toutes les
permissions d'un admin classique, plus un onglet exclusif **"🔑 Mots de
passe"** invisible pour Lara, qui liste le mot de passe actuel de tous les
comptes (admin et membres) et permet de les réinitialiser. Comme pour
Katia/Lara côté club canin, ce compte est invisible dans les listes de
membres et ne peut pas recevoir de messages (déjà géré par construction :
les requêtes excluent les rôles `admin` et `superadmin`).

1. Firebase Console → **Authentication** → **Users** → **Add user**.
   - Email : `helenel@membres.lar-allegria.local`
   - Mot de passe : au choix (fort, non stocké ici).
   - Copie l'UID généré.
2. Firebase Console → **Firestore Database** → collection `membres` → crée un
   document dont l'**ID est exactement cet UID**, avec les champs :
   - `role` (string) = `superadmin`
   - `identifiant` (string) = `HeleneL`
   - `prenom` (string) = `Hélène`
   - `motDePasseActuel` (string) = le même mot de passe choisi à l'étape 1 —
     **important** : c'est ce champ que l'onglet "Mots de passe" affiche et
     utilise pour pouvoir réinitialiser les mots de passe des autres comptes
     (le SDK Firebase client ne permet de changer le mot de passe d'un
     compte tiers qu'en se connectant brièvement avec son mot de passe actuel
     connu — pas d'accès Admin SDK sur le plan Spark).
3. Pour que le mot de passe de Lara soit lui aussi visible/réinitialisable
   dès le départ (son compte a été créé avant cette fonctionnalité), ajoute
   aussi le champ `motDePasseActuel` sur le document `membres` de Lara, avec
   la valeur exacte de son mot de passe actuel. Les comptes créés ensuite
   (nouveaux membres, ou tout compte dont le mot de passe est changé depuis
   le site) ont ce champ renseigné automatiquement.

HeleneL se connecte alors sur `connexion.html` avec l'identifiant `HeleneL`
et le mot de passe choisi à l'étape 1.

**⚠️ Aucun mot de passe réel ne doit jamais être écrit dans ce fichier ni
dans aucun fichier du dépôt** — ce dépôt GitHub est public, tout son contenu
(y compris ce README) est donc lisible par n'importe qui à l'adresse du site.

**Pour chaque membre ensuite**, tout se fait directement depuis l'espace
admin du site (onglet "Membres") → **"+ Ajouter un membre"** : Lara choisit
un identifiant et un mot de passe temporaire (pré-rempli, modifiable), remplit
la fiche, clique **Enregistrer** — le compte Firebase Authentication *et* la
fiche Firestore sont créés automatiquement en un seul clic, sans passer par
la console Firebase. Depuis une **demande d'inscription**, le bouton "Créer
la fiche membre" pré-remplit tout le formulaire automatiquement. Le membre
pourra ensuite changer ce mot de passe lui-même depuis son espace, onglet
"Mon profil" → "Mon mot de passe" (même fonctionnement que pour Lara).

Seul le tout premier compte (celui de Lara, l'administratrice) doit être créé
à la main via la console Firebase, comme décrit ci-dessus — logique, puisqu'il
n'y a pas encore d'espace admin accessible avant que ce compte existe.

## 4. Déployer les règles Firestore

⚠️ **Étape indispensable à chaque fois que `firestore.rules` change** (par
exemple à chaque nouvelle fonctionnalité livrée : chevaux, événements, blog,
stock, planning bénévoles, contenu du site...). Uploader les fichiers sur
GitHub ne suffit pas : les règles de sécurité vivent dans le projet Firebase
et doivent être copiées à part. Tant que ce n'est pas fait, toute tentative
d'écriture sur une collection qui n'existe pas encore dans les règles
publiées échoue silencieusement (le bouton "Enregistrer" ne fait rien, ou
affiche une erreur de type "permissions insuffisantes").

**Option simple, sans rien installer (recommandée)** :

1. Ouvre la [console Firebase](https://console.firebase.google.com/project/lar-allegria/firestore/rules).
2. Va dans **Firestore Database** → onglet **Règles**.
3. Ouvre le fichier `firestore.rules` du projet (avec un éditeur de texte, ou
   directement sur GitHub), sélectionne tout son contenu et copie-le.
4. Colle-le dans l'éditeur de règles de la console Firebase, à la place du
   contenu existant.
5. Clique sur **Publier**.

C'est tout — pas besoin d'installer quoi que ce soit. À refaire à chaque fois
que le fichier `firestore.rules` est mis à jour.

**Option CLI** (si tu as déjà Node.js et que tu préfères la ligne de commande) :

```bash
npm install -g firebase-tools
firebase login
cd lar-allegria
firebase deploy --only firestore:rules,firestore:indexes
```

## 5. Héberger le site

### Option recommandée : Firebase Hosting

```bash
firebase deploy --only hosting
```

Le site sera en ligne sur `https://TON-PROJET.web.app`.

### Alternative : GitHub Pages

Le dépôt `web-pub/Lar-allegria` existe déjà (vide) sur GitHub. Pour y pousser
le site :

```bash
cd lar-allegria
git init
git add .
git commit -m "Site Lar'Allegria V04"
git branch -M main
git remote add origin https://github.com/web-pub/Lar-allegria.git
git push -u origin main
```

Puis dans le dépôt GitHub → **Settings** → **Pages** → **Build and
deployment** → Source = "Deploy from a branch" → Branch = `main`, dossier
`/ (root)` → **Save**. Le site sera en ligne en 1-2 minutes sur
`https://web-pub.github.io/Lar-allegria/` (déjà l'adresse utilisée dans les
`canonical`, `sitemap.xml` et `robots.txt` de ce projet).

Dans les deux cas, Firebase Authentication + Firestore restent utilisés
normalement (ils ne dépendent pas de l'endroit où le HTML est hébergé) —
pense juste à ajouter le domaine final (`....github.io` ou `....web.app`)
dans Firebase Authentication → **Settings** → **Authorized domains**.

## 6. Premiers pas une fois en ligne

1. Connecte-toi en tant que Lara sur `/connexion.html`.
2. Onglet **Paramètres** : règle les horaires d'ouverture de la piste — un
   horaire différent est possible pour chaque jour de la semaine (coche les
   jours ouverts, indique l'heure d'ouverture et de fermeture pour chacun) —
   c'est cette grille qui apparaît ensuite côté membres. Pour un jour précis
   qui déroge à ces horaires habituels (fermeture exceptionnelle, horaire
   spécial ponctuel), utilise le bloc "Jours fermés / horaires exceptionnels"
   juste en dessous.
3. Onglet **Tarifs** : encode la grille tarifaire (cours, demi-pension, stages...).
   Elle apparaît automatiquement sur la page publique `tarifs.html` et dans
   l'espace membre.
4. Onglet **Nettoyage box** : crée les box de l'écurie.
5. Partage le lien `inscription.html` pour que les premiers membres
   s'inscrivent, puis crée leurs comptes comme décrit au point 3 ci-dessus.

## 7. Arborescence du projet

```
lar-allegria/
├── index.html, club.html, activites.html, chevaux.html, lara.html,
│   evenements.html, blog.html, tarifs.html, inscription.html, contact.html,
│   connexion.html, cgv.html, confidentialite.html   → pages publiques
├── espace-membre.html             → espace membre (connecté)
├── admin.html                     → espace admin (Lara)
├── assets/
│   ├── style.css, app.css         → charte graphique (ambiance flamenco)
│   ├── firebase-config.js         → config Firebase (à compléter, voir §2)
│   ├── meteo.js                   → météo Open-Meteo (Grâce-Hollogne)
│   ├── app-membre.js              → logique espace membre
│   ├── app-admin.js               → logique espace admin
│   ├── chevaux/                   → photos des chevaux déposées par Lara (voir §1)
│   ├── logo.png, photo-spectacle-lara.jpg, photo-equipe-spectacle.jpg → visuels du club
├── firebase.json, .firebaserc, firestore.rules, firestore.indexes.json
└── robots.txt, sitemap.xml
```

Nouvelles collections Firestore (V06-V08) : `contenu_site` (textes éditables des
pages publiques), `chevaux_ecurie` (fiches chevaux), `disponibilites_exceptions`
(jours fermés / horaires spéciaux, un document par date), `evenements`,
`articles_blog`, `stock` et `stock_signalements` (journal des prises de stock
par les membres), `planning_benevoles` (créneaux des membres bénévoles : qui
vient quand et pour quelle tâche). Les règles d'accès sont dans `firestore.rules`.

## 8. Prochaines pistes d'évolution

Ce premier site couvre l'ensemble des besoins décrits (inscription en ligne,
réservation de piste avec météo et validation, gestion des deux types de
membres, nettoyage des box, tarifs, boutique, stages/spectacles). Des
évolutions naturelles pour la suite : facturation/PDF automatique,
notifications par e-mail (nécessiterait des Cloud Functions, donc le plan
Firebase payant à l'usage "Blaze"), ou une page publique listant les
prochains stages/spectacles ouverts au public.

## V01-061 — Blog et menu

- **Blog** : présenté comme celui des Cabots. Les articles s'affichent l'un sous l'autre, du plus récent au plus ancien : date, titre, résumé, puis « Lire l'article » qui déplie le texte sur place.
- **Articles programmés** : un article daté dans le futur reste caché jusqu'à sa date (heure belge). L'admin affiche le badge « Programmé ».
- **Nouveau champ Firestore** `articles_blog.resume` (facultatif, 220 caractères). Sans résumé, le début du texte est repris.
- Une ligne vide dans le contenu crée un nouveau paragraphe. La photo doit être en `https://` ou dans `assets/`.
- Lien direct vers un article : `blog.html#article-<id>` l'ouvre directement.
- **Menu** : « Nos chevaux » est rangé sous « Le Club », et « Inscription » sous « Nous contacter » (menu déroulant sur ordinateur, sous-liens sur smartphone). Des onglets en haut de ces quatre pages permettent de passer de l'une à l'autre.

## V01-059 — Mots de passe et fermetures

- Mots de passe dans `mots_de_passe/{uid}`, lisibles par le super-admin seul. Migration automatique à la connexion du super-admin.
- Fermeture ou horaire spécial : annule les cours concernés (jamais ceux déjà passés), avec un motif repris dans le message aux membres.

## V01-061 — Affichage, SEO, icônes, mot de passe trimestriel

- **Plus aucun émoji** : remplacés par des icônes dessinées aux couleurs du site (`assets/icones.js`, généré depuis un jeu unique de dessins). Les messages envoyés aux membres sont en texte simple, sans émoji.
- **Onglets en tuiles compactes** (admin et espace membre) : 46 px de haut, icône de 18 px à côté du texte, 5 par ligne sur ordinateur, 4 sur tablette, 3 sur téléphone. Les boutons prennent la police du site.
- **Polices hébergées sur le site** (`assets/fonts/`, licence SIL OFL) : plus aucun appel à Google Fonts (RGPD). La politique de sécurité (CSP) des pages est resserrée en conséquence.
- **Images en WebP** avec largeur et hauteur (pages plus légères, pas de saut à l'affichage). Image de partage 1200 × 630 : `assets/partage-lar-allegria.jpg`.
- **SEO** : titres de moins de 60 caractères, aperçus Open Graph / Twitter sur toutes les pages publiques, adresse canonique partout, fil d'Ariane (BreadcrumbList) pour Google, `lastmod` dans le sitemap, page **404** personnalisée.
- Numéro de version `?v=V01-061` sur les CSS et JS (le navigateur recharge la nouvelle version).
- **Changement de mot de passe obligatoire chaque trimestre** (1er janvier, 1er avril, 1er juillet, 1er octobre), pour tous les comptes, comme sur le site des Cabots (`assets/mdp-trimestre.js`). Fenêtre bloquante le jour J, avertissement 7 jours avant. Un changement fait pendant ces 7 jours compte pour l'échéance. Point de départ : 22/12/2026, donc premier changement demandé le 1er janvier 2027.
- Nouveau champ Firestore : `membres.dateDernierChangementMdp` (le membre peut l'écrire sur sa propre fiche).
- Fichier `googleba32b5e5b6a34871.html` à la racine : vérification Google Search Console. **Ne jamais le supprimer.**

## V01-062 — Mot de passe par défaut, tableaux en fiches, SEO local

- **Mot de passe par défaut** : à la création d'un compte, l'admin reçoit un mot de passe tiré au hasard (8 lettres et chiffres, sans caractères qui se confondent). Avant, il se devinait (début du prénom et du nom + jour et mois de naissance).
- **Changement obligatoire à la première connexion** : nouveau champ Firestore `membres.mdpAChanger` (vrai à la création et après une réinitialisation par le super-admin, remis à faux après le changement). Même fenêtre bloquante que le changement trimestriel, avec un texte d'accueil.
- **Inscription** : le candidat ne choisit plus de mot de passe dans le formulaire (il était stocké en clair dans la demande et lisible par l'admin). Les anciens mots de passe souhaités sont effacés des demandes à la connexion du super-admin.
- **Comptabilité sur smartphone** : sous 700 px, les tableaux (caisse, achats et ventes, recettes) s'affichent en fiches, avec le nom de la colonne devant chaque valeur (`assets/tableaux-fiches.js`).
- **SEO local** : données structurées de l'accueil complétées (nom de la fiche Google, adresse du site, image, logo, lien Google Maps).

## V01-063 — Règle fixe : mots de passe visibles par le super-admin

- **Règle fixe d'Hélène, écrite dans le code** (`assets/firebase-config.js`, `firestore.rules`) : le super-admin voit toujours le mot de passe actuel de chaque compte (onglet « Mots de passe »). Lecture réservée au super-admin ; l'admin et les membres ne peuvent que l'écrire.
- Chaque chemin qui crée ou change un mot de passe enregistre la copie : création de compte et compte démo, changement volontaire (admin et membre), réinitialisation par le super-admin, changement obligatoire (trimestriel et première connexion), et chaque connexion réussie.
- La copie est retentée jusqu'à 3 fois en cas de coupure. Si elle échoue quand même, elle est refaite à la connexion suivante.

## V01-064 — Look : menu, accueil, bande de contact

- **Menu sur une seule ligne** (ordinateur) : 5 entrées. Le Club (Lara, Nos chevaux, Partenaires, Livre d'or), Activités (Événements, Blog), Nous contacter (Inscription), avec menus déroulants. Onglets en haut de chaque page d'un groupe. Fil d'Ariane Google mis à jour.
- **Accueil** : sur ordinateur, la photo occupe tout le bandeau (texte sur un dégradé sombre) ; sur smartphone, la photo vient en premier, bord à bord.
- **Bande de contact** en rouge profond et brun avec un filet or (au lieu du rose-rouge) ; motif à points retiré du pied de page et de la bande, allégé ailleurs.
- Correctif : titres des fiches « Informations pratiques » qui dépassaient entre 861 et 1000 px.

## V01-065 — Accessibilité, SEO, rangement du code

- **Accessibilité** (contrôle axe-core, normes WCAG 2 AA) : 0 erreur sur toutes les pages. Rouge du site un peu plus profond (#C9374C au lieu de #E2445A) et textes gris-brun plus foncés pour les contrastes ; zone de contenu principale et lien « Aller au contenu » ; libellés reliés à leurs champs (inscription, livre d'or, admin) ; ordre des titres corrigé ; contour visible au clavier.
- **SEO** : fiche d'identité de l'organisation (`#organisation`) sur toutes les pages publiques, `WebSite` sur l'accueil, `Person` sur la page Lara, **questions fréquentes** visibles sur la page Activités avec `FAQPage` (textes repris du site, à faire relire par Lara).
- **Événements et blog** : données Google (`Event`, `BlogPosting`) générées à partir de ce que Lara saisit (`assets/donnees-google.js`), sans risque d'injection (texte échappé).
- **Code** : styles collés dans les pages publiques remplacés par des classes (`style.css`), sans changement visible (vérifié élément par élément).

## V01-066 — Nouveau look « arène et sang-de-bœuf »

- Palette : cuir #2B1B14, sang-de-bœuf #8E1F2F, laiton #C9A24A, sable #E9DCC3, ivoire #FBF7EF (variables de `assets/style.css`).
- Accueil : découpe en biais sous la grande photo, trait doré tracé à la main sous le titre, cartes avec photo (sépia, couleur au survol sur ordinateur ; toujours en couleur sur téléphone), bande « Comment ça se passe » en sable inclinée, pointillés dorés sur la bande de contact.
- Nouvelle photo : `assets/photo-lara-cheval.webp` (carte Lara). `assets/hero-lara.webp` sert à la carte Inscription.
- Animations coupées si l'appareil demande moins de mouvement.
- Aucun changement Firestore (seul le numéro de version des règles change).

## V01-067 — Harmonisation et texte Google Business

- Dernières couleurs de l'ancienne palette remplacées (ornements des bandeaux, fonds légers, couleurs de secours).
- Administration > Blog : bouton « Google Business » sur chaque article publié. Il prépare le texte de l'actualité (titre + résumé ou premier paragraphe, 1 500 caractères au plus) et le lien du bouton « En savoir plus » vers l'article. La fiche Google est gérée par Lara : elle copie et colle.
- Aucun changement Firestore (seul le numéro de version des règles change).

## V01-068 — Nouveau blog, Événements regroupés, Facebook

- Événements : la page sépare « À venir » et « Déjà vécu au club ». Les deux anciens articles du blog (« Lar'Allegria en Feria », « La Pequeña Feria ») ont été copiés dans `evenements` (texte complet, photo) puis retirés du blog. Un long texte se déplie avec « Lire la suite ».
- Administration : l'onglet Blog est retiré (admin et super admin). Les nouvelles du club passent par Événements.
- Blog sur le modèle du site de Céline : titre, « En bref » (aussi description Google), texte avec intertitres (`## `), listes (`- `), liens internes `[texte](page.html)`, photo libre de droit.
- `articles_blog/{id}` : l'identifiant est le nom de la page (`blog/<id>.html`). Champs : `titre`, `enBref`, `contenu`, `theme` (soins, equitation, club, pratique), `motsCles` (liste), `image` (`assets/blog/<id>.jpg`), `imageAlt`, `imageAuteur`, `datePublication` (horodatage).
- Règle (V01-069) : un article ne se lit qu'un par un (`get`), et seulement une fois `datePublication` passée ; aucune liste publique (`list` réservé au super admin, comme l'écriture). Firestore ne sait pas vérifier une liste filtrée sur l'heure : la requête publique était refusée.
- 50 articles programmés : un chaque mercredi à 18 h 30, du 6 janvier au 15 décembre 2027.
- Pages statiques : `scripts/blog-publier.mjs` (tâche GitHub « Publication du blog », mercredi 18 h 35 et chaque matin) fabrique `blog/<id>.html` à partir du modèle `article.html`, met à jour `sitemap.xml` et, si les secrets `FB_PAGE_ID` et `FB_PAGE_TOKEN` existent, publie l'article sur la page Facebook de Lara (https://www.facebook.com/byLaraRossoux/). Sans secrets : rien n'est publié sur Facebook.
- Secours : tant que la page statique n'existe pas, `404.html` renvoie `blog/<id>.html` vers `article.html?id=<id>` (page dynamique, non indexée).
- Photos : `scripts/photos-blog.json` + tâche « Photos du blog » (licence Unsplash), enregistrées dans `assets/blog/` en 1200 x 630.
- Module partagé `assets/blog-rendu.js` (navigateur et script GitHub) : tout le texte est échappé.
- Facebook : lien dans le pied de page et `sameAs` dans les données Google de l'accueil.

## V01-069 — Liste du blog fabriquée par GitHub

- La liste du blog est le fichier `blog/articles.json` (titre, En bref, thème, image, date ; jamais le texte complet), fabriqué par `scripts/blog-publier.mjs` en même temps que les pages.
- Le script lit les articles un par un d'après les identifiants de `scripts/photos-blog.json` (champ `article`). Pour ajouter un article : l'ajouter dans Firestore (super admin) ET ajouter sa ligne dans `scripts/photos-blog.json` (avec sa photo).
- Entre 18 h 30 et le passage de la tâche (quelques minutes, parfois plus), le nouvel article n'apparaît pas encore dans la liste ; sa page fonctionne déjà via `article.html`.

## V01-070 — Traces de sabots

- Comme les petites pattes des Cabots : piste de sabots en laiton dans les bandeaux de titre (et sous la photo d'accueil sur téléphone), petit fer à cheval devant les petits titres, motif de sabots très discret au pied de page. Dessins SVG dans `assets/style.css`, aucun émoji.

## V01-079 — Google Business de la semaine

- Onglet Blog > Blog public : encadré « Publication Google Business de la semaine » (texte tiré du dernier article paru, bouton Copier, lien vers Google Business).
- Articles relus sans motifs d'écriture IA ; article 40 ramené sous 1000 mots.

## V01-078 — Correctif

- Onglet Blog : le tableau des articles s'affiche en vraies lignes sur ordinateur (les lignes reprenaient par erreur le style des fiches `.data-row`).

## V01-077 — Blog modifiable par l'admin et le super admin, Infos membres

- Règle fixe d'Hélène : le blog est toujours modifiable par l'admin ET le super admin (règles Firestore `articles_blog` et `articles_blog_index` : `estAdmin()`).
- Onglet « Blog » de l'administration en deux sous-onglets : « Blog public » (visible sans connexion) et « Infos membres » (réservé aux membres connectés).
- Nouvelle collection `infos_membres` (titre, texte, date, auteur) : lecture par les membres connectés, écriture par l'admin et le super admin. Lue dans l'espace membre, onglet « Infos du club ».

## V01-076 — Lucero, l'illustration d'Hélène

- La mascotte du magazine jeunesse est l'illustration de Lucero fournie par Hélène (`assets/sacres-sabots/lucero.webp`, tête : `lucero-tete.webp`), dans le bandeau de chaque numéro et les encadrés « Mission observation ».

## V01-075 — Sabots « fantômes » sur l'accueil

- La bande de sable sous le bandeau est supprimée (demande d'Hélène).
- Les sabots apparaissent au bas de la photo d'accueil, en suivant la diagonale du bandeau, de gauche à droite : empreintes claires, transparentes et légèrement floues, qui s'effacent peu à peu (`.sabots-fantomes`).

## V01-074 — Onglet Blog comme sur le site de Céline, mascotte Lucero

- Onglet « Blog » du Super Admin présenté comme chez Céline : tableau Titre / Statut (Brouillon, Programmé, En ligne) / Mise en ligne, le plus récent en haut ; boutons Nouvel article, Modifier, Programmer, Repasser en brouillon, Voir, Supprimer.
- Nouvel article : adresse tirée du titre, date proposée au prochain dimanche libre à 20 h 30.
- Champ `brouillon` : un article en brouillon n'est jamais lisible par le public (règle Firestore), et sa page est retirée au passage suivant de la publication.
- `articles_blog_index/ids` : liste publique des identifiants (sans contenu), tenue à jour par l'onglet Blog et lue par la publication automatique.
- Mascotte du magazine jeunesse : Lucero, dans le bandeau de chaque numéro.

## V01-073 — Référencement automatique, onglet Blog, sabots et effets 3D

- Titre pour Google (`titreSeo`, 60 caractères au plus) et description (155 au plus) : règle en dur dans `assets/blog-rendu.js` (`titrePage`, `metaDescription`). Titres courts fournis par Hélène pour les 62 articles.
- Référencement automatique à chaque parution (`scripts/referencement.mjs`) : flux RSS `blog/flux.xml`, IndexNow (Bing et autres, clé publique `329ad2d79d4897ccf4a09c4111f48a8d.txt`), renvoi du sitemap à Search Console si le secret `GSC_COMPTE_SERVICE` existe, texte prêt pour Google Business dans `google-business/<id>.txt`.
- Onglet « Blog » dans l'administration, visible par le Super Admin seulement : liste des articles (en ligne / programmés) et modification (titre, titre Google, description, date, texte…).
- Accueil : sabots refaits (vraie empreinte, bande en bas du bandeau, hors du texte).
- Effets 3D : cartes qui s'inclinent vers la souris, boutons qui s'enfoncent, relief du grand titre (rien sur écran tactile ni en mode « moins d'animations »).

## V01-072 — 50 articles du dimanche et magazine « Sacrés Sabots ! »

- Les 50 articles d'Hélène (série « Blog équestre 2027 ») sont dans Firestore, un chaque dimanche à 20 h 30 (du 3 janvier au 26 décembre 2027, pauses les 25 juillet et 22 août).
- Magazine jeunesse « Sacrés Sabots ! » (8 à 18 ans, tutoiement) : 12 numéros, le premier mercredi du mois à 14 h 30. Thème `enfants`, catégorie « Sacrés Sabots ! », identifiants `sacres-sabots-…`.
- Schémas dessinés pour le site (SVG, couleurs du site) dans `assets/sacres-sabots/`, avec la mascotte (cheval espagnol gris) dans les encadrés « Mission ».
- Syntaxe du contenu (assets/blog-rendu.js) : `## ` rubrique, `### ` sous-titre, `1. ` liste numérotée, `- ` liste, `![légende](assets/… .svg)` schéma, `>> Titre` encadré. Une rubrique « Correction… » se replie (réponses cachées jusqu'au clic).
- `assets/quiz.js` : bouton « Imprimer la fiche » (A4 : mots des pros et défi du mois, sans les réponses) et quiz à choix (syntaxe `Q:` / `- ` / `+ ` / `= `, gardée pour plus tard).
- Publication automatique : dimanche 20 h 35 et mercredi 14 h 35 (heure belge), plus le rattrapage du matin.
- Photos libres de droit (Unsplash) pour les 62 articles, téléchargées par la tâche « Photos du blog ».

## V01-071 — Articles d'Hélène, dimanche 20 h 30, sabots animés, rubrique enfants

- Les 50 articles de départ sont retirés de la base (copie gardée hors du dépôt, sur demande). Ils sont remplacés par la série d'Hélène « Blog équestre 2027 » : lots 1 (articles 1 à 5) et 9-10 (articles 41 à 50) reçus ; lots 2 à 8 attendus.
- Publication : le dimanche à 20 h 30 (dates du calendrier d'Hélène), photo Unsplash par article.
- Nouveaux champs : `description` (méta-description Google, à défaut « En bref ») et `categorie` (catégorie éditoriale d'Hélène). Thèmes : soins, equitation, culture, club, pratique, enfants.
- Rubrique enfants : un article le premier mercredi du mois (thème `enfants`), la tâche GitHub passe aussi le mercredi à 18 h 35.
- Accueil : piste de sabots qui avance (animation CSS), arrêtée si l'appareil demande moins d'animations. Sur téléphone, elle remplace la piste fixe.

## V01-080 — Point rouge « nouvel article » dans l'espace membre

- Nouvelle tuile « Blog » dans l'espace membre (lien vers blog.html). Elle porte un point rouge qui pulse doucement quand un article est paru depuis la dernière visite du blog, et un encart « Nouveau sur le blog » (titre, en bref, bouton « Lire l'article ») s'affiche en haut de l'accueil. Même fonctionnement sur les sites des Cabots et de Céline (règle d'Hélène).
- `assets/nouveaux-articles.js` : lit `blog/articles.json` (comme la page Blog), ne garde que les articles déjà parus. Seule donnée gardée : la date de la dernière visite du blog, dans le navigateur du membre (localStorage), jamais envoyée. Premier passage : seulement les articles des 14 derniers jours.
- Le point s'éteint dès que le membre ouvre le blog, un article, ou clique sur la tuile.
- Aucune règle Firebase à changer.


## V01-084 — Compteur de pages sans cookie et onglet Statistiques

- Chaque page publique ajoute +1 au compteur du jour (collection `stats_vues`, documents `AAAA-MM-JJ__cle`, champs `n`, `jour`, `cle`). À l'arrivée sur le site, +1 aussi pour la provenance : Google, autre moteur, Facebook, Instagram, autre site, accès direct.
- Aucun cookie, aucun stockage sur l'appareil, aucune adresse IP ni identifiant : pas de bandeau de consentement. Code dans `assets/nav.js` (appel REST Firestore, sans charger Firebase).
- Pages non comptées : administration, espace membre, connexion, tarifs. Les robots de test (`navigator.webdriver`) et les tests en local non plus.
- Règles : n'importe qui peut seulement ajouter +1 ; lecture réservée au super admin. Les chiffres peuvent être un peu gonflés par des robots.
- Lecture : Paramètres > Statistiques (super admin) : pages les plus vues, provenance, articles les plus lus, vues par jour, sur 7, 30 ou 90 jours.
- Rapport mensuel : chaque 5 du mois, à partir du 05/01/2027 (Search Console, Google Business et ces compteurs).

## V01-083 — Menu : Activités dans Le Club, Livre d'or au premier niveau

- Le Club : Lara, Nos chevaux, Activités, Partenaires.
- Premier niveau : Accueil, Le Club, Événements, Blog, Livre d'or, Nous contacter, Connexion.

## Accès Google Cloud gardé en attente (Search Console)

- Projet Google Cloud `lar-allegria` : compte de service `blog-search-console@lar-allegria.iam.gserviceaccount.com` (aucun rôle sur le projet) et pool de fédération d'identité `github` / fournisseur `github-actions`, limité au dépôt `web-pub/Lar-allegria` (aucune clé).
- But : renvoyer automatiquement le sitemap à Search Console à chaque parution. En décembre 2026, Search Console refuse d'ajouter ce compte comme utilisateur (« adresse e-mail introuvable »). Gardé pour un essai futur ; à supprimer si l'idée est abandonnée.

## V01-082 — Activités, Événements et Blog dans le menu

- Menu du haut : Activités, Événements et Blog visibles directement (plus de sous-menu sous Activités), sur toutes les pages.
- Espace membre : nouvel onglet « Événements » (mêmes événements que la page publique, à venir et déjà vécus).

## V01-081 — Boutons des articles sur une ligne

- Onglet Blog > Blog public : Modifier, Repasser en brouillon (ou Programmer), Voir et Supprimer restent sur une seule ligne sur ordinateur, comme aux Cabots. Sur téléphone, rien ne change.
- Espaces connectés (admin, super admin, membre) : largeur maximale portée de 980 à 1440 px sur ordinateur, comme sur le site de Céline. Tablette et téléphone inchangés.

## V01-085 — Affichage sans « saut »

- Règle d'Hélène, en dur sur tous ses sites : jamais de version provisoire (texte d'origine, « Chargement… ») qui change sous les yeux du visiteur.
- `assets/affichage-sans-saut.js` (dans <head> des 11 pages publiques) : masque les textes modifiables (`site-…`) et les zones Firebase (`zone…`) en gardant leur place, remet aussitôt la dernière version vue dans ce navigateur, montre dès que Firebase a répondu, et tout au plus tard après 1,5 s. En quittant la page, la version affichée est gardée (contenus publics uniquement).
- Les blocs `contenu_site` des pages appellent `AffichageSansSaut.pret()` quand Firebase a répondu.
- Tests (image par image, Firebase ralenti à 1 s) : 1re visite, zone masquée puis bonne version directement ; 2e visite, bonne version visible en 0,04 s. Accueil, Activités, Lara.


## V01-086 — Affichage sans « saut » : prise en charge plus tôt

- Les éléments sont pris en charge dès leur apparition, même pendant la lecture de la page, et une zone déjà remplie est montrée tout de suite. 2e visite : bonne version visible en 0,04 à 0,09 s.

## V01-102 — Accessibilité (lecteurs d'écran)

- Titre principal de l'accueil (H1) : il n'est plus caché pendant le chargement. Seul son texte reste transparent le temps de recevoir la bonne version (règle « sans saut » respectée, H1 toujours lu par Google et les lecteurs d'écran).
- Espace membre, encart « Nouveau sur le blog » : titre en H2 (au lieu de H3), pour suivre l'ordre des titres.
- Bannière des fêtes : zone nommée « Fêtes de fin d'année » (role="region"), sur les 24 pages.
- Aucun changement dans Firestore ni dans les règles.

## V01-101 — Mots de passe : 10 caractères minimum

- Règle commune aux 3 sites d'Hélène : tout mot de passe de compte fait au moins 10 caractères (avant : 6).
- Contrôlé au mot de passe temporaire d'un nouveau compte, au changement par le membre, au changement par l'admin et au changement trimestriel ; textes mis à jour.
- Les mots de passe actuels plus courts restent valables pour se connecter ; la règle s'applique au prochain changement (1er janvier).
- Règles Firestore inchangées.

## V01-100 — Contrat : 15 jours pour lire et signer

- Après la publication d'une nouvelle version du contrat, Lara a 15 jours pour la lire et la signer. Pendant ce délai, elle utilise le site normalement.
- Un bandeau en haut de l'administration affiche le décompte (jours, puis heures le dernier jour) et la date limite, avec deux boutons : « Lire le contrat » (Paramètres > Contrat) et « Signer » (fenêtre que l'on peut fermer).
- Après 15 jours sans signature, la fenêtre de signature devient bloquante.
- Le texte du contrat accepte maintenant les titres (« ## »), les puces (« - ») et le gras (« ** »), comme sur les autres sites. Les anciennes versions restent lisibles.
- Règles Firestore inchangées.

## V01-099 — Bannière de Noël avec la photo de Lara sur tout le site

- La bannière « Joyeux Noël et bonne année 2027 » montre la photo de Lara et de son cheval en bonnet de Noël (`assets/fetes-2027-photo.webp`, version smartphone `assets/fetes-2027-photo-mobile.webp`).
- Elle est sur toutes les pages publiques (articles du blog compris) et sur la page de connexion. Elle disparaît d'elle-même le 03/01/2027 à 23 h (`assets/fetes-2027.js`, lancé dans le `<head>` : aucun saut).
- Après les fêtes : retirer la bannière et ses deux balises du `<head>` des pages, et les images `fetes-2027*`.

## V01-098 — Le cheval du logo galope dans l'en-tête

- `assets/galop-logo.js` (chargé par `assets/nav.js` sur les pages qui ont le logo) : le cheval du logo, découpé en morceaux (`assets/galop/` : corps avec la cavalière, queue, jambes en deux segments), galope avec les jambes articulées, un léger relief (ombre au sol, reflet, inclinaison 3D) et revient exactement dans la pose du logo.
- 3 foulées à l'arrivée sur la page, puis au survol du logo. Rien si l'appareil demande moins d'animations ; le logo fixe reste affiché si une image ne charge pas.
- Le logo n'est remplacé qu'une fois toutes les images chargées : aucun changement visible au chargement.
- Logo source en 200 px : un logo de Lara en haute définition rendrait le galop plus net en grand.

## V01-097
- Correctif « Accès Hexelya » : la règle de sécurité (CSP) de la page de connexion autorise maintenant le script Google (apis.google.com) nécessaire à la fenêtre de connexion Google. Sans lui, Google répondait « auth/internal-error ».
- Règles Firestore inchangées (en-tête toujours V01-096).

## V01-096 — Accès Hexelya (connexion Google du Super Admin)

- Lien discret « Accès Hexelya » sous le bouton de connexion. Première fois : saisir l'identifiant et le mot de passe du Super Admin, puis toucher « Accès Hexelya » pour lier le compte Google. Ensuite, le lien seul suffit.
- Le compte Super Admin et son mot de passe restent en place (accès de secours, changement trimestriel). Pendant une connexion Google, la fenêtre de changement trimestriel ne s'ouvre pas.
- Règles : une connexion Google ne compte que pour le Super Admin ; tout autre compte Google est traité comme non connecté. Un compte Google non lié est supprimé tout de suite.

## V01-095 — Bannière de fin d'année

- Bannière « Joyeux Noël et bonne année 2027 » (image fournie par Hélène) sur l'accueil, sous le menu, et en haut de la page de connexion des membres. Image entière sur ordinateur, partie texte sur téléphone et dans la carte de connexion (WebP). Retrait automatique le 03/01/2027 à 23 h, heure belge (assets/fetes-2027.js).

## V01-094 — Retour au site de base

- Règle en dur : logo HL (lien vers hexelya.web.app) sur toutes les pages publiques ; contrôle automatique à chaque publication (croix rouge sur GitHub si une page publique n'a pas le logo). Nouveau : outils/controle_site.py et .github/workflows/controle-site.yml.
- Retour au site de base : habillage de Noël retiré (couleurs, guirlande, neige, boules, carte de vœux, chapeaux). Les fichiers noel.js, noel.css et chapeau-noel.svg sont supprimés. Le logo HL net (V01-093) reste.

## V01-093 — Logo HL bien visible, comme sur le site des Cabots

- Le logo HL (lien vers hexelya.web.app) passe à 64 px et devient net (il était à moitié transparent), 48 px sur téléphone.
- Ajouté aussi sur les pages Tarifs et Connexion.

## V01-092 — Vœux de Noël et chapeau de Père Noël

- Carte de vœux sous le menu de l'accueil (visible jusqu'au 03/01/2027 23 h) avec guirlande lumineuse, boules et cadeaux dessinés ; chapeau de Père Noël sur le logo ; sapin flottant retiré.
- Message : Lara et l'équipe souhaitent de belles fêtes et une belle année 2027 ; bouton « Découvrir les activités ».

## V01-091 — Noël renforcé

- Noël renforcé : guirlande lumineuse qui clignote, sapin illuminé avec étoile, boules qui se balancent, plus de neige. Sapin et boules sur grand écran seulement (dans les marges, rien ne cache le texte ni les boutons) ; sur téléphone : guirlande, neige et couleurs. Arrêt automatique le 03/01/2027 à 23 h.

## V01-090 — Habillage de Noël jusqu'au 03/01/2027 à 23 h

- `assets/noel.js` et `assets/noel.css` sur toutes les pages (articles du blog compris, via le modèle `article.html`) : couleurs de Noël, guirlande fine en haut de l'écran, neige légère dessinée en CSS.
- Arrêt automatique le dimanche 3 janvier 2027 à 23 h, heure belge, sans nouvelle publication. Pas de neige si l'appareil demande moins d'animations.

## V01-089 — 5 articles de fin 2026 déjà parus, tableaux dans les articles

- 5 articles fournis par Hélène, publiés tels quels pour voir le rendu (corrections plus tard si besoin), datés des dimanches 22/11, 29/11, 06/12, 13/12 et 20/12/2026 à 20 h 30 : cheval espagnol, acheter un cheval, passion de l'équitation, petits bonheurs de l'écurie, Noël à l'écurie.
- Photos libres de droit (Unsplash) ajoutées à `scripts/photos-blog.json`.
- Les articles acceptent un tableau simple au format `| a | b |` (1re ligne = en-têtes, 2e = `|---|`). Le gras `**…**` n'est pas géré : il a été retiré du texte.

## V01-088 — La monitrice est toujours indiquée

- Calendrier de l'administration : chaque cours affiche la monitrice, « · Lara » ou « · Françoise » (avant, seul Françoise apparaissait). Un cours sans monitrice choisie compte pour Lara.
- Espace membre : « Cours avec Lara » ou « Cours avec Françoise » sur chaque réservation de cours, comme le nom du cheval, et dans le planning de la semaine.
- Aucun changement de règles Firestore ni de données.

## V01-087 — Filtres au-dessus des colonnes dans la liste des articles

- Onglet Blog (admin et super admin), au-dessus des colonnes : recherche dans le titre (sans tenir compte des accents), thème, statut (non planifiés = brouillons, programmés, en ligne), mois de mise en ligne, bouton « Effacer les filtres ».
- Compteur : articles affichés et total par statut. Le filtre reste en place quand la liste se recharge après une modification.
- Sur téléphone, les filtres restent visibles au-dessus des fiches ; correction d'un léger débordement des fiches (5 px).
