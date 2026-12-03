# CLAUDE.md - Application Topo (Topo Web + Topo Android + Topo Tablette Windows + Topo Bureau, usage personnel)

## Atelier Topo (espace d'échange, décision du 02.12)
- Page privée https://claude.ai/artifact/2jvZXuecJN8JmY1fXL3Env (base de données de la page, lue / écrite avec l'outil ArtifactData) : Demandes, À essayer, À valider, Carte de l'appli (applis ↔ briques communes), Versions, Décisions. Seulement l'utilisateur.
- **« J'attends de vous » (03.12)** : une demande qui attend quelque chose de l'utilisateur (un go, un mode, un choix, un fichier, un essai terrain, une action dans Google Cloud…) a **toujours** son champ `attendu` rempli (phrase courte : ce qu'il doit faire) ; la page l'affiche en orange, le compte sur l'Accueil et le filtre « Claude attend de moi ». Vider `attendu` dès que c'est reçu. Jamais de demande « en attente » sans `attendu`.
- **Numéros (02.12)** : chaque demande a un champ `numero` (« n° 12 » dans la page ; une demande créée par Claude prend le plus grand + 1) ; essais `eNN` = « Essai NN », validations `vNN` = « VNN ». L'utilisateur parle par numéro (« regarde la demande 19 »).
- **Au début de chaque conversation** : lire `demandes`, `essais` (surtout « pas-ok »), `valider` (réponses). **À chaque livraison** : passer la demande en `a-essayer` (avec la version), ajouter l'essai, ajouter la version dans `historique/versions`, tenir `carte/principale` à jour si une brique commune change.
- **Noms (02.12)** : **Topo Web** (navigateur), **Topo Android** (APK), **Topo Tablette Windows** (CC180, l'ancien « Topo Tablette »), **Topo Bureau** ; versions de test = même nom + « Test ». **Seules les versions publiées (main) vont sur les vrais appareils** (0.387.0).
- **Une seule suite de versions (règle du 02.12)** : deux conversations ont fait chacune une « 0.385.0 » le même jour. **Au début de chaque conversation** : `git fetch origin` puis regarder les branches `claude/*` et `ccr-*` non fusionnées dans main (`git branch -r --no-merged origin/main`) ; s'il y a une version plus récente que la sienne, la reprendre (`git merge`) avant de coder et continuer la numérotation après elle.
- **Versions de test (0.387.0)** : chaque envoi sur une branche de travail fabrique **Topo Android Test** (`ch.apptopo.test`, icône rouge, release `apk-test` › `TopoTest.apk`) et **TopoTabletteTest.exe / TopoBureauTest.exe** (release `windows-test`, à chaque changement de `package.json`) : installées à côté des vraies, données à part, bandeau « TEST ». C'est là que l'utilisateur essaie avant publication. Drive dans Topo Android Test : identifiant OAuth Android `ch.apptopo.test` à créer par l'utilisateur. Pas encore de Topo Web Test.

## Utilisateur et manière de travailler
- Géomètre topo suisse, **débutant en développement**. Répondre **en français**, simplement, sans jargon (définir un terme technique en une phrase).
- Poser **toujours** des questions **avant** une décision importante ou ambiguë. Ne **jamais deviner** une formule ou une norme de topo : le dire et faire valider.
- Fonctionnalité : lancer les tests, expliquer, dire comment l'essayer, proposer la suite.
- Nouvelle fonctionnalité : **toujours demander** dans quel mode la mettre (**Base**, **Intermédiaire** ou **Expert**) avant de la coder.
- Tout se fait dans le cloud ; l'utilisateur n'utilise que navigateur / tablette.
- **Tablettes Android toujours en portrait** (décidé le 13.11) : tester et dessiner en portrait (tablette 8" simulée à 800 × 1280 ; téléphone < 500 px). Paysage non prioritaire.
- **Quatre applis, même appli web, même numéro de version** (noms du 02.12) : **Topo Web** (navigateur, de n'importe où) ; **Topo Android** (APK, tablettes terrain, en portrait) ; **Topo Tablette Windows** (`TopoTablette.exe`, l'ancien `Topo.exe` : tablette terrain CC180, en paysage 1280 × 800) ; **Topo Bureau** (`TopoBureau.exe` : le PC du bureau, comme Topo Web mais installé, avec DWG par ODA File Converter, calage de plans…). Topo Bureau = même code C# que Topo Tablette Windows (`windows/TopoBureau/TopoBureau.csproj` compile `windows/Topo/*.cs` avec la constante `BUREAU`, voir `Edition.cs`). Dans le code, les anciens mots restent (« site », « APK », `estDansAppliWindows`) : seuls les textes visibles portent les nouveaux noms.
- Toute modification se fait et s'essaie **d'abord pour Topo Android**. `windows.yml` refait les .exe à chaque changement de `package.json` (donc à chaque version).
- **Git** : commit en français après chaque fonctionnalité qui marche. Ne jamais demander mot de passe ni jeton dans le chat. Aucun identifiant de modèle dans commits / PR.
- Avant d'ajouter une bibliothèque : dire ce qu'elle fait, pourquoi, demander l'accord.

## Stack
- JavaScript vanilla (modules ES), **Vite 8**, **vite-plugin-pwa**, **Vitest 5** ; plan en SVG (fond DXF en canvas).
- Bibliothèques : `delaunator` + `@kninnug/constrainautor` (triangulation), `jspdf` (PDF), `three` 0.170.0 (vraie 3D, accord du 30.11 ; chargé à la 1re ouverture de la 3D, cache `lecture-3d`), `pdf-lib` 1.17.1 (rapport du comparateur de PDF, accord du 22.11, chargé au 1er rapport), `heic-to` (photos HEIC), `pdfjs-dist` 6.4.299 (plans PDF, version legacy, accord du 05.11), `web-ifc` 0.0.78 (maquettes IFC, accord du 17.11 ; ~5 Mo chargés seulement au 1er import IFC, gardés hors ligne : cache `lecture-ifc`), `draco3d` 1.5.9 (décompression des formes 3D des bâtiments swisstopo, accord du 30.11 ; ~330 Ko chargés au 1er import de bâtiments, cache `lecture-batiments`).
- Topo Android : Kotlin sans bibliothèque (sauf `play-services-auth`), WebView ; la même appli web sert l'APK.
- Appli Windows : C# .NET Framework 4.8, WinForms, une seule bibliothèque `Microsoft.Web.WebView2` 1.0.2903.40 (accord du 14.11) ; la même appli web sert le `.exe`.
- Hébergement : GitHub Pages (`publier.yml`) ; APK par `apk.yml` (release `apk-derniere-version`). Partage de projets : Google Drive (`drive.file`).

## Structure
```
src/main.js          point d'entrée, état, liaison des écrans (gros fichier : chercher avec grep)
src/topo/            calculs de topo (volume, coupe, mesure, implantation, talus, accroche, recalage, contrôle,
                     dessin, lame, levé direct, DXF, PDF, noms de fichiers, zone Genève–Vaud…)
src/import/          lecture CSV Emlid, TXT, LandXML, DXF, PDF, IFC (ifc.js, web-ifc) ; bâtiments swisstopo (batiments.js réseau + Draco, zone-batiments.js barre sur le plan ; calculs topo/batiments.js, tuiles3d.js) ; écran de l'onglet Projet (ecran.js, tableau-points.js)
src/plan/            plan SVG/canvas (vue, fonds swisstopo, DXF, listes de points, dessins, loupe « Manuel », coupe-ifc.js)
src/surfaces/ volumes/ mesures/ coupes/ photos/ dessin/   Calculs (dessin/ : écran de l'ancien Dessin, caché depuis la 0.300.0 ; talus-surface.js = talus d'une surface, encore utilisé)
src/plateformes/     application Plateformes (appli.js page ; calculs : topo/plateforme.js)
src/leve/            Terrain (lever, implanter, contrôle, guidage/lame, récepteur, croquis, fenêtres)
src/annotation/ mesure-rapide/ reseaux/ laser/   applications Annotation, Mesure rapide, Réseaux, Test laser
src/calage/          application Calage de plans (appli.js page, vue-calage.js vue à double plan, pdf-calage.js PDF reçu, plans.js plan calé / recette, calcul-auto.js + travail-calage.js calage auto en arrière-plan ; calculs : topo/calage-plan.js, calage-auto.js, nettoyage-plan.js, indice-plan.js, differences-plan.js)
src/plans-chantier/  application Plans de chantier (appli.js page, vue.js plan à 3 canvas, dessin.js dessin commun écran / feuille, bibliotheque.js + symboles-base.json (symboles livrés), tuiles.js fond swisstopo, feuille.js aperçu + PDF ; calculs : topo/plan-chantier.js, blocs-dxf.js, symboles.js, feuille-chantier.js, plan-chantier-dxf.js)
src/comparateur/     application Comparer des PDF (appli.js page, lecture.js pdf.js, calculs.js + travail-diff.js détection en arrière-plan, rapport.js pdf-lib ; calculs : topo/comparaison-pdf.js)
src/materiel/        application Matériel (donnees.js parc / chantiers, planning.js règles des affectations, comparaison.js prévu / vu (recap), ecran-planning.js, pdf-mois.js, excel-mois.js, sauvegarde.js (zip), stockage.js, appli.js = page, noms-tablette.js)
src/recalage/ export/ projet/ partage/ (Drive)   recalage ; exports ; projets (IndexedDB) ; synchro
src/recap/           journal de l'appareil, recap Excel des contrôles (xlsx sans bibliothèque)
src/android/pont.js  pont web ↔ Android (window.AppliAndroid)
src/navigation/      bande du bas, page Applications (applis.js), roue des favoris
src/calculatrice/   application Calculatrice (0.384.0 ; calculs : topo/calculatrice.js, aussi dans le clavier de Topo)
src/aide/textes.js   bulles d'aide ; src/reglages/ réglages et modes ; src/outils/ utilitaires (icônes, code, choix, nom-fichier…)
tests/               tests Vitest (*.test.js)
tests-ecran/         essais d'écran Playwright (*.ecran.js, outils.js : ouvrirTopo({ appli, mode }))
android/             app Kotlin ; android/noyau/ = NMEA, MN95/RAN95, NTRIP (avec tests)
windows/Topo/        Topo Tablette Windows (C#) : Fenetre.cs, pont-windows.js (fabrique window.AppliAndroid), récepteur COM, NTRIP, Nmea, Mn95, Drive, MiseAJour, BoutonsTablette (+ / −), Edition.cs (Tablette / Bureau), ConversionDwg.cs (DWG par ODA, Topo Bureau)
windows/TopoBureau/  projet Topo Bureau (même code que windows/Topo, constante BUREAU)
windows/Topo.Tests/  tests des calculs C#
src/topo/symboles-*.js  symboles (symboles.js : calculs, symboles-outils.js : formes, -vehicules.js, -divers.js, -dessines.js : signaux, -retouches.js : assemblage de la bibliothèque)
outils-dev/           outils pour Claude, pas dans l'appli (convertir-symboles.mjs : DXF de blocs → symboles-base.json ; fichier-entreprise-perrin.mjs + entreprise-perrin/ : fichier entreprise Perrin)
docs/                etat-fonctionnalites.md (détail de ce qui est en place) ; historique/versions.md ; tableau des modes (xlsx) ; audit-2026-11/ (présentation de l'audit) ; exemples/ = fichiers de référence (NE PAS modifier)
```

## Commandes
- `npm run test:ecran` : **essais d'écran automatiques** (`@playwright/test`, accord du 02.12, outil d'essai seulement : pas dans l'appli) : `tests-ecran/*.ecran.js`, construit puis sert l'appli, ouvre Topo Web / Android / Tablette Windows / Bureau simulés et chaque appli ; aussi lancés par `publier.yml` avant chaque publication. Une nouvelle appli = une ligne dans `tests-ecran/applis.ecran.js`.
- `npm run dev` ; `npm run preview -- --port 4173` (aperçu, base `/app-topo/`) ; `npm run build` ; `npm run build:android` ; `npm run build:windows` ; `npm test`.
- Essais visuels : Playwright (Chromium préinstallé) sur l'aperçu ; arrêter l'aperçu : `pkill -f "[v]ite preview"`. Pour Terrain, simuler l'APK avec un faux `window.AppliAndroid` (`prendrePoint`, `lireReglagesCorrections`, `choisirRecepteur`…) puis `window.recevoirEtatRecepteur(etat)`, `window.recevoirPositionTablette(position)`.
- Windows : pas de Windows ici ; le `.exe` est compilé par `windows.yml`. Syntaxe C# vérifiable avec `mcs` (`mono-mcs`) et `windows/Topo.Tests/Tests.cs`. Essai « comme sous Windows » : Playwright + `windows/Topo/pont-windows.js` en `addInitScript` avec un faux `window.chrome.webview.postMessage`, puis `window.__topoWindows.etat(...)`.
- Pas de SDK Android ici : le Kotlin est compilé par `apk.yml`.

## Livraison et publication
- À chaque livraison : version augmentée dans `package.json` (ligne 4) **et** `package-lock.json` (lignes 3 et 9), section en tête de `docs/historique/versions.md`, CLAUDE.md (seulement si une règle change) et bulles d'aide à jour, `npm test`, `npm run build` et `npm run test:ecran` sans erreur, essai Playwright de la nouveauté, commit puis envoi sur la branche de travail donnée par la session, **puis l'Atelier** (demande, essai, version).
- Publier site + APK (seulement sur demande) : PR vers `main`, attendre « construire » et « apk » au vert, fusionner, puis `git fetch origin main && git merge --ff-only origin/main`. Jamais de rebase ni de force-push. Si « apk » échoue avec « a release with the same tag name already exists » : relancer le job une fois.
- **Windows** : `…/releases/download/windows-derniere-version/Topo.exe` (aussi `Topo-<version>.exe`) ; fabriqué à chaque envoi qui change `package.json` (nouvelle version, décision du 18.11) ou `windows/Topo/**`, ou à la main (Actions › « Fabriquer l'appli Windows ») ; un envoi sans changement de version (ex. CLAUDE.md seul) ne le refait pas. Après chaque livraison : vérifier que « apk » ET « Fabriquer l'appli Windows » sont au vert, au même numéro.
- APK : `…/releases/download/apk-derniere-version/Topo.apk` (lien fixe, + `Topo-<version>.apk`).
- **0.277.0** : release `windows-derniere-version` = **`TopoTablette.exe`** + `TopoTablette-<version>.exe` + **`Topo.exe` / `Topo-<version>.exe` (le même fichier, gardé pour les tablettes qui ont encore l'ancienne appli : elles cherchent ces noms pour se mettre à jour ; ne pas les retirer)** ; release **`bureau-derniere-version`** = `TopoBureau.exe` + `TopoBureau-<version>.exe`. Les deux sont fabriqués par `windows.yml`.
- **Publications** : la liste est dans l'Atelier (`historique/versions`, champ `publie`) et `git log origin/main`. Dernière publiée : **0.384.0** (PR 151 le 01.12) ; 0.385.0 → 0.410.0 sur la branche de travail (versions de test, pas encore publiées). Depuis la 0.387.0, `apk.yml` / `windows.yml` ne publient les vraies applis que depuis main ; une branche de travail publie les versions de test (`apk-test`, `windows-test`).

## Conventions de code
- **Découpage de `main.js`** : petit à petit, au fil des demandes (jamais en gros) ; même comportement, avec tests et essai Playwright.
- Code et commentaires **simples, en français**. Une fonction de calcul = courte, commentée (rôle, unités), **avec un test**, dans `src/topo/`.
- Coordonnées **Est, Nord, altitude** (LandXML : Nord, Est, altitude), tout en **MN95**, mètres ; aucune conversion dans l'appli web (l'APK convertit GNSS et GPS tablette en MN95 / RAN95). Nombres : point décimal, 3 décimales, jamais « -0.000 » (`fixe3`).
- Messages d'erreur compréhensibles, jamais d'échec silencieux. Pas de phrases d'explication dans les écrans : l'aide est dans les bulles (`textes.js`, apostrophes `\'`).
- Texte venant de l'extérieur (noms d'appareils, fichiers, points) toujours passé par `echapper()`.
- **Préfixes fixes** (impossibles à modifier : `demanderTexte({ prefixe })`, `sansPrefixe`, `.champ-prefixe`, `prefixerNoms` à chaque modification et ouverture) : **`LV-`** levé (stock, terrain, libre, chantier), **`Surf-`** surface (importée ou de Dessin), **`PDF-`** plan PDF (`PREFIXE_PDF`), **`Imp-`** liste de points importée (`PREFIXE_IMPORT`, sans extension). `LV-` est réservé aux noms de listes (les boutons de nature disent « Levé stock »…). Surfaces importées sans nature : utilisables comme stock ou terrain.
- Noms de points jamais interprétés. Noms levés : contour `C-Stock-n-m`, ligne `L-lib-n-m`, point `P-lib-n`, aire `A-lib-n-m` ; sommets de dessin `D1-1`.
- Dans l'appli on écrit **GNSS**, jamais « RX2 » (sauf l'ancien nom de liste « Levé RX2 date »).
- Données sur l'appareil (IndexedDB) ; seule exception : Drive. Mot de passe NTRIP jamais dans le projet (sauf liste partagée swipos sur Drive, acceptée).
- Réglages de l'appareil (hors projet) : `topo-affichage`, `topo-sous-dossier`, `topo-colonnes-points`, `topo-export-plan`, `topo-reglages` (téléphone, mode, `tailleFormes`, `tailleTexte` : 4 tailles ; `theme` : `normal` / `sombre`), `topo-terrain`, `topo-plan-terrain-part`, `topo-plan-guidage-part`, `topo-favoris-applis`, `topo-ordre-applis`, `topo-applis-masquees`, `topo-coupe-ifc` (altitude de coupe des IFC, par projet), `topo-fenetre-coupe` / `topo-fenetre-3d` (place et taille des fenêtres Coupe et 3D sur PC), `topo-vue3d` (réglages de la 3D), `topo-plans-chantier-plan` (plans de chantier montrés sur le plan et leur phase, 0.374.0), `topo-materiel-noms` (articles et responsables du parc pour Réglages › Drive), `topo-materiel-drive` (état de la copie Drive du parc), `topo-metre-tailles` (hauteur du tableau et largeur de la fiche du Métré, 0.377.0), `topo-export-choix` (format et cases de la page Exporter, par projet, 0.403.0 ; la fenêtre Exporter ouverte depuis une appli ne retient rien, 0.404.0). `topo-appareil` a aussi `article` (n° du parc de la tablette, 0.274.0) et `utilisateursRecents` (les 3 derniers utilisateurs, 0.402.0).
- Fichiers exportés : un seul modèle **`affaire_contenu_date`** (`outils/nom-fichier.js`).
- Icônes dessinées (`outils/icones.js`, `ICONES_LIGNE`, `.ico-ligne`) à la place des émojis ; signes de texte ✓ ⚠ ✎ ✕ ⚙ ★ gardés.
- Pas de bouton « Annuler » visible : ne pas promettre d'annulation (Mesure rapide : « ↶ Retirer »).
- **Sticky** : ne jamais mettre `overflow-x: hidden` sur `html, body` (casse l'en-tête fixe) : `overflow-x: clip`.

## Référence de calcul
Levé du 20/05/2026 (affaire 10 203), tolérance **0,5 %** : Stock 1 = 1636.197 m³, Stock 2 = 648.979 m³, Stock 3 = 372.201 m³. Tests automatiques sur ce cas.

## Modes : Base, Intermédiaire, Expert
- Réglages ⚙ ; logo = **pyramide** (vert / jaune / pointe rouge) ; **Intermédiaire par défaut** ; l'ancien « Confirmé » = Expert. Rien n'est supprimé du projet en changeant de mode. Règle : Base ⇒ Intermédiaire ⇒ Expert.
- Tableau de référence : `docs/modes-base-intermediaire-expert.xlsx` (remis à jour le 16.11, **à relire avant de coder**).
- Code (`reglages/reglages.js`) : `modeAppli()`, `aAcces('intermediaire' | 'expert')`, `estModeBase()`, `lameActive()` (= Expert) ; HTML : classes `.seulement-intermediaire` / `.seulement-expert` ; calques du plan : propriété `niveau`. **Nouvelle fonction : demander le mode, puis poser la classe ou `aAcces`.**
- **Base** : ouvrir un projet, carte des projets, Drive, **Lever = seulement le Levé chantier**, implanter point / ligne / surface (sans « Enregistrer l'implantation », coupes dans l'axe), Contrôle, récepteur, GPS tablette, plan (fonds, plans DXF, « Afficher »), liste de points, plans (état visible), archives (sans supprimer), export du contrôle, « Enregistrer » de la fenêtre Exporter.
- **Intermédiaire** en plus : créer un projet, toutes les natures de levé (Stock, Terrain, Terrassement, Libre), lignes / contours, libellés, Annotation, Mesure rapide, Delta, mesure de durée, accroches Manuel et Centre pts, « Enregistrer l'implantation », liste « À implanter » (coches), Calculs (volumes), exports PDF / DXF / mail, couleurs et exports de listes, supprimer un point (×), archiver, contrôler / recaler un plan, masquer / geler / isoler des calques, listes partagées, réglage swipos.
- **Expert** en plus : Calage de plans complet (Intermédiaire : version simple points / canne, 0.385.0), Plateformes (0.300.0, site + Topo Bureau), bloc Importer (points, plans DXF / PDF, maquette IFC (0.262.0 ; voir la coupe IFC : tous les modes), surfaces, Swisstopo, cadastre, avertissements d'import), exporter / dupliquer / supprimer un projet, Surface Projet, export CSV / LandXML, « Quoi exporter ? », prendre la main, talus, créer des « À implanter », coupes, Dessin / DAO, **Guidage** et 2e GNSS, **Réseaux**, réglages NTRIP, journal NMEA, supprimer un levé, calque Triangles, recalage par axes, vraie suppression (archives).
- Mode des nouveautés décidé le 16.11 : liste d'implantation avec coches = Intermédiaire ; noms cachés de loin = tous ; « Contrôler » un plan = Intermédiaire (état visible dès Base) ; avertissements d'import = Expert.
- **Code de sécurité** (`outils/code.js`, simple barrière, ne jamais l'écrire dans les bulles) : passer en Expert, nom de l'appareil, réglages NTRIP, roue ⚙ de Contrôle, prendre la main, listes partagées, Entreprise. Import de points de contrôle : sans code. « Relancer NTRIP » : sans code.

## Fonctionnalités (état à la 0.410.0)
- Le **détail de ce qui est en place** (navigation, Lever, Implanter, Coupes / 3D, Plan, Projet, Plans de chantier, idées, reste à faire, historique des publications) est dans **`docs/etat-fonctionnalites.md`** : ne pas le lire en entier, `grep -n` puis `sed -n`. Le détail version par version est dans `docs/historique/versions.md` (même méthode).
- **À essayer, à valider, demandes, reste à faire** : dans l'**Atelier Topo** (collections `essais`, `valider`, `demandes`), plus dans ce fichier.
- **Briques communes** (une modification touche plusieurs applis : relancer tous les tests et vérifier la carte de l'Atelier) : plan (`plan/`), fenêtres Coupe (`coupes/fenetre.js`) et 3D (`vue3d/`), règle du Z (`topo/altitude-reference.js` : Z à moins de 50 m du terrain de référence = vrai Z, sinon posé sur la surface), lignes de construction (`plan/outils-construction.js`, `topo/constructions.js`), mise en page des PDF (`topo/mise-en-page.js`, `export/feuille-commune.js`, `export/crayon-pdf.js`), cadre des applis plein écran (`navigation/cadre-page.js`, `habillerPage`), fenêtres flottantes (`outils/fenetre-flottante.js`), fenêtre Exporter commune (`export/module.js`, `export/fenetre-exporter.js`, 0.404.0 : ouverte par les applis avec `ouvrirExporter`), bande du bas (`navigation/bande.js`, `RELAIS_BANDE`), clavier de Topo, listes partagées Drive (`listes-partagees.js`), mise à jour (`outils/mise-a-jour.js`), ponts Android / Windows (`android/pont.js`, `windows/Topo/pont-windows.js`), affaires (`topo/affaires.js`), utilisateurs (`topo/utilisateurs.js`), entreprise (`topo/entreprise.js` : logos des cartouches, couleurs des PDF et des engins, 0.406.0).
- **Harmoniser toujours (30.11)** : toute nouvelle fenêtre ou appli reprend l'allure des autres (barre de titre sombre, panneau de droite repliable sur PC, tiroir « ⚙ Réglages » sur tablette / téléphone, `habillerPage` pour les applis plein écran, couleur de tuile qui ne ressemble à aucune autre).
- **Un seul mot « Enreg. »** ; un bouton grisé reste touchable et **dit pourquoi** (`aria-disabled`, `raisonBoutonGrise`) ; messages **en haut** (`afficherMessage`).

## Décisions de l'utilisateur à ne pas remettre en cause
- Tablettes Android en portrait ; Windows en paysage ; APK d'abord ; **même numéro de version pour l'APK et Topo.exe** (18.11).
- FE (fil d'eau) = bas **extérieur** du tuyau ; tolérances Contrôle 2 cm / 4 cm ; contrôle d'un plan 2 / 15 mm ; palier orange d'Implanter › Ligne 2 / 5 cm ; « 5 s = 6 lectures » voulu.
- Lever en Base = Chantier seulement ; tablette neuve toujours lancée par un Expert ; mesure de durée dès Intermédiaire.
- Audit du 15–16.11 (`docs/audit-2026-11/presentation.html`) : **lot 1 (boutons à 44 px partout) refusé** ; lots 2 à 9 faits (0.240 → 0.247) ; tuile Lever gardée en texte blanc ; retour ambre de Réglages et d'Implanter gardé ; thème « Plein soleil » supprimé.
- Abandonnés : poignée du plan, noms sous les accroches, déblai / remblai en direct, mode des tablettes à distance, fusion des deux bandes de l'en-tête. En attente : double mesure de contrôle (HappySurvey), nom de la tablette à chaque ligne du journal.
- À confirmer : « 80 / 92 » du chantier (Ø ext. = 2e valeur supposé), « retour » du bandeau Lever = ↶, « harmoniser » Annotation, nom de la liste Annotation si le nom libre change, plan d'Annotation 30–70 %, cercles 20 cm = 15 / 10 / 5.

- **Abréviation des utilisateurs (03.12, n° 37 / 43)** : 1re lettre du prénom + 2 du nom (GOYARD Maxime = **MGO**) ; elle remplit « Dessiné par » des cartouches (tous les modes).
- **Fichier entreprise (03.12, demande n° 42, d21 / d23)** : rien de propre à une entreprise dans le code (logos, couleurs des engins, dossiers) : tout vient du fichier entreprise (Réglages › Entreprise, Expert + code, partie `entreprise` des listes partagées, `topo/entreprise.js`). Sans fichier : appli neutre. Le fichier Perrin = `outils-dev/fichier-entreprise-perrin.mjs`. Couleurs = PDF + engins, pas l'allure de l'appli. Un compte Google = une entreprise.
- **Couleurs des blocs (01.12)** : avec le fichier Perrin, engins de base = **jaune Perrin** (`#f4b000`) ; **toupies blanc et bleu** (couleurs Perrin) ; **voitures** de couleurs différentes ; **conteneurs** bleus comme le 2D ; **Manuscop, raboteuses et camions** : couleurs du bloc 2D ; **tout bloc** : couleur principale modifiable (`couleurBase`, 2D + 3D). 3D : se rapprocher des vraies machines en gardant les proportions du 2D (dimensions approchées suffisent) ; camion benne d'après une photo de Scania série P 8×4 (01.12).
- **Volume d'un tas de Plans de chantier (28.11)** : formule exacte du prismatoïde V = h / 6 × (A bas + 4 A milieu + A haut), base décalée de z × talus (talus 1/1 par défaut), `volumeDuTas` ; pas le tronc de pyramide.
- **Plans de chantier (26.11)** : la présentation choisie se met à jour toute seule, et l'échelle fait partie de la présentation ; la barre d'échelle suit le cartouche ; glisser un angle de rectangle déplace le rectangle ; cote = poignée de distance ; rotation par alignement + poignée ; cadres de détail = autre endroit, échelle propre, repère sur le plan principal, bord et fond au choix, 2 au plus.
- **Matériel (26.11)** : désignation = « Marque - Modèle - Autre - N° interne » (Marque et Modèle = listes qui grandissent avec le parc) ; logos par catégorie (famille A, trait simple) ; case « Logos » du PDF du mois seulement (pas dans l'Excel).
- **Calage (26.11)** : liste des plans calés = une ligne par plan, actions dans un bouton ⋮ ; « Nettoyage… » garde le plan reçu d'origine (`plan.contenu.original`).
