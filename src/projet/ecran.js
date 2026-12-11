// Onglet « Projet » (le premier), court pour s'y retrouver d'un coup d'œil :
// - en haut, deux boutons : « + Nouveau projet » et « Gestion de projets » : une page à part (rien
//   d'autre de l'onglet), une seule liste, appareil et Drive : toucher = ouvrir, menu ⋮ = exporter,
//   dupliquer, supprimer ; fichier projet ; « ← » pour revenir ;
// - le projet ouvert : son titre (affaire - désignation) et un crayon pour le renommer ;
// - ensuite (voir main.js) le bloc « Imports » (fichiers de points, plans DXF) ;
// - tout en bas, le partage par Google Drive (pas besoin de le voir tout le temps), puis la version.
// Le cartouche du PDF (dessiné par, date) se règle au moment du PDF (voir export/cartouche.js).
import { affaireChoisie } from '../topo/affaires.js';
import { ICONES_LIGNE } from '../outils/icones.js';
import { valeurDansListe, CHOIX_AUTRE } from '../materiel/noms-tablette.js';
import { echapper } from '../outils/echapper.js';
import { bulle } from '../aide/bulles.js';
import { titreSection } from '../outils/section.js';
import { titreProjet } from './projet.js';
import { verrouActif } from '../partage/synchro.js';
import { lireDossiers, regrouperParDossier, dossierDuProjet, SANS_DOSSIER } from './dossiers.js';
import { nomsUtilisateurs } from '../materiel/utilisateurs.js';
import { groupesVisibles, utilisateurNomme, nettoyerUtilisateurs, memeUtilisateur } from '../topo/utilisateurs.js';
import { lireListesPartagees } from '../reglages/listes-partagees.js';
import { appareil as appareilCourant } from '../partage/memoire.js';
import { aAcces as accesMode } from '../reglages/reglages.js';

/**
 * Crée l'écran Projet dans "conteneur". Les actions sont faites par main.js via "actions" :
 * renommer(nom), changerCartouche(champ, valeur), modifierProjet() (crayon : affaire et désignation), exporterProjet(id),
 * nouveauProjet(), ouvrirProjet(id), dupliquerProjet(id), supprimerProjet(id), importerFichierProjet(fichier),
 * supprimerPartout(id) (cet appareil et Drive),
 * partage : connecterDrive(), deconnecterDrive(), nommerAppareil(nom), envoyerDrive(), reprendreLaMain(),
 * ouvrirDrive(dossierId), rafraichirDrive()
 * Renvoie { afficher(projet, resumes, partage) } ; partage : { etat (voir partage/partage.js), appareil: { id, nom } } ou null.
 */
export function creerEcranProjet(conteneur, actions, conteneurSuite) {
  // Page « Gestion de projets » ouverte (à la place de tout l'onglet), et projet dont le menu ⋮ est ouvert.
  let panneau = null;
  let menuOuvert = null;
  let derniers = null; // dernier projet et liste affichés (pour redessiner après un clic)
  // Dossiers dépliés dans « Ouvrir projet » (0.125.0) ; au départ, celui du projet ouvert.
  let dossiersOuverts = null;
  // Tri de la liste : 'date' (dernière modification, ici ou sur Drive) ou 'nom' (A → Z), retenu sur l'appareil.
  let triProjets = 'date';
  try {
    if (localStorage.getItem('topo-tri-projets') === 'nom') triProjets = 'nom';
  } catch {
    // Mémoire indisponible : tri par date.
  }

  function quandClic(evenement) {
    const bouton = evenement.target.closest('button[data-action]');
    if (!bouton) return;
    const id = bouton.dataset.id;
    const action = bouton.dataset.action;
    if (action !== 'menu-projet') menuOuvert = null;
    if (action === 'deplier-dossier') {
      const cle = bouton.dataset.dossier ?? SANS_DOSSIER;
      if (dossiersOuverts.has(cle)) dossiersOuverts.delete(cle);
      else dossiersOuverts.add(cle);
      if (derniers) dessiner(...derniers);
      return;
    }
    // 0.521.0 (n° 184) : la carte des projets (Base), rangée ici (plus de bouton dans le menu).
    if (action === 'carte-projets') {
      actions.carteProjets?.();
      return;
    }
    if (['nouveau-dossier', 'renommer-dossier', 'supprimer-dossier'].includes(action)) {
      actions.gererDossier(action, bouton.dataset.dossier);
      return;
    }
    if (action === 'ranger-projet') {
      menuOuvert = null;
      actions.rangerProjet(id);
      return;
    }
    if (action === 'panneau') {
      panneau = panneau === bouton.dataset.panneau ? null : bouton.dataset.panneau;
      // À chaque ouverture de la liste : seul le dossier du projet ouvert est déplié.
      if (panneau === 'projets' && derniers) dossiersOuverts = new Set([dossierDuProjet(lireDossiers(), derniers[0].id)]);
      // 0.217.0 : la liste de Drive est relue à chaque ouverture (sinon « ouvert sur xxx » pouvait rester périmé sur la tablette).
      if (panneau === 'projets') actions.rafraichirDriveEnDouce?.();
      if (derniers) dessiner(...derniers);
      conteneur.closest('.panneau')?.scrollIntoView({ block: 'start' });
      window.scrollTo(0, 0);
    } else if (action === 'trier') {
      triProjets = bouton.dataset.tri === 'nom' ? 'nom' : 'date';
      try {
        localStorage.setItem('topo-tri-projets', triProjets);
      } catch {
        // Mémoire indisponible : le tri vaut jusqu'à la fermeture de l'appli.
      }
      if (derniers) dessiner(...derniers);
    } else if (action === 'menu-projet') {
      menuOuvert = menuOuvert === id ? null : id;
      if (derniers) dessiner(...derniers);
    } else if (action === 'exporter') actions.exporterProjet(id);
    else if (action === 'renommerProjet') actions.modifierProjet();
    else if (action === 'nouveau') {
      panneau = null;
      actions.nouveauProjet();
    } else if (action === 'ouvrir') {
      panneau = null;
      actions.ouvrirProjet(id);
    } else if (action === 'ouvrir-affaire') {
      panneau = null;
      actions.ouvrirAffaire(id, bouton.dataset.affaire);
    } else if (action === 'ouvrir-drive') {
      panneau = null;
      actions.ouvrirDrive(id);
    } else if (['connecterDrive', 'deconnecterDrive', 'envoyerDrive', 'reprendreLaMain', 'rafraichirDrive'].includes(action)) {
      actions[action]();
    } else if (action === 'dupliquer') actions.dupliquerProjet(id);
    else if (action === 'supprimer-projet') actions.supprimerProjet(id);
    else if (action === 'supprimer-partout') actions.supprimerPartout(id);
    if (['exporter', 'dupliquer'].includes(action) && derniers) dessiner(...derniers);
  }

  // On quitte les cases de l'écran : il se redessine avec les dernières données.
  function quandSortie() {
    setTimeout(() => {
      if (derniers && !conteneur.contains(document.activeElement) && !conteneurSuite.contains(document.activeElement)) dessiner(...derniers);
    }, 0);
  }

  async function quandChangement(evenement) {
    const cible = evenement.target;
    if (cible.dataset.champ === 'nom-projet') actions.renommer(cible.value.trim());
    else if (cible.dataset.champ === 'nom-appareil') actions.nommerAppareil(cible.value.trim());
    else if (cible.dataset.cartouche) actions.changerCartouche(cible.dataset.cartouche, cible.value.trim());
    else if (cible.dataset.champ === 'fichier-projet' && cible.files[0]) {
      panneau = null;
      await actions.importerFichierProjet(cible.files[0]);
      cible.value = '';
    }
  }

  // Le haut (#projets) et le bas (#projets-suite : partage, version) réagissent de la même façon.
  for (const zone of [conteneur, conteneurSuite]) {
    zone.addEventListener('click', quandClic);
    zone.addEventListener('focusout', quandSortie);
    zone.addEventListener('change', quandChangement);
  }

  /** Dessine l'écran (projet ouvert, liste des projets de l'appareil). */
  function dessiner(projet, resumes, partage) {
    // On ne redessine pas pendant une saisie : la case perdrait le curseur.
    const enSaisie = (zone) => zone.contains(document.activeElement) && document.activeElement.matches('input');
    if (enSaisie(conteneur) || enSaisie(conteneurSuite)) return;
    // Gestion de projets : une page à part, sans le projet ouvert, les imports ni le partage.
    const pageGestion = panneau === 'projets';
    conteneur.closest('.panneau')?.classList.toggle('page-gestion-projets', pageGestion);
    if (pageGestion) {
      if (!dossiersOuverts) dossiersOuverts = new Set([dossierDuProjet(lireDossiers(), projet.id)]);
      conteneur.innerHTML = pageProjets(projet, resumes, partage, menuOuvert, triProjets, dossiersOuverts);
      return;
    }
    conteneur.innerHTML = `
      <div class="actions-projets">
        <button type="button" class="bouton-projet nouveau-projet seulement-intermediaire" data-action="nouveau">+ Nouveau projet</button>
        <button type="button" class="bouton-projet gestion-projets" data-action="panneau" data-panneau="projets">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h6l2 2h10v10H3z" /></svg>Ouvrir projet</button>
      </div>

      <section class="bloc-ouvert">
        <div class="bloc-entete">
          <span class="etiquette-entete">Projet ouvert ${bulle('projets')}</span>
          <span class="titre-projet-ouvert">${echapper(titreProjet(projet))}
            <button type="button" class="bouton-crayon-projet seulement-expert" data-action="renommerProjet" title="Renommer le projet" aria-label="Renommer le projet">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m14 6 4 4" /></svg></button></span>
          ${ligneDossier(projet.id)}
        </div>
      </section>
    `;
    // Le partage par Google Drive est dans les réglages (roue de l'en-tête, version 0.54.0), la version
    // de l'appli aussi (0.114.0).
    conteneurSuite.innerHTML = '';
  }

  return {
    /** Redessine l'écran. */
    afficher(projet, resumes, partage = null) {
      derniers = [projet, resumes, partage];
      // Un peu plus tard : quand on passe d'une case à l'autre (Affaire → Lieu), la case suivante a
      // alors le curseur et l'écran ne se redessine pas sous le doigt (ce qu'on tape serait perdu).
      requestAnimationFrame(() => dessiner(...derniers));
    },
  };
}

/**
 * Tous les projets, chacun une seule fois : ceux de cet appareil (📱) et ceux de Google Drive (☁),
 * réunis par leur identifiant. tri : 'date' (le plus récent d'abord, la date la plus récente entre
 * l'appareil et Drive) ou 'nom' (ordre alphabétique).
 */
export function projetsReunis(resumes, partage, tri = 'date') {
  const parId = new Map();
  for (const r of resumes) parId.set(r.id, { id: r.id, titre: r.titre ?? r.nom, sousTitre: r.sousTitre, modifieLe: r.modifieLe, centre: r.centre ?? null, local: r, drive: null });
  if (partage?.etat.connecte) {
    for (const p of partage.etat.projetsDrive) {
      const deja = parId.get(p.projetId);
      if (deja) {
        deja.drive = p;
        deja.centre ??= p.centre ?? null; // le centre de l'appareil d'abord, sinon celui de Drive
        if (String(p.modifieLe ?? '') > String(deja.modifieLe ?? '')) deja.modifieLe = p.modifieLe;
      } else parId.set(p.projetId, { id: p.projetId, titre: p.titre, sousTitre: '', modifieLe: p.modifieLe ?? '', centre: p.centre ?? null, local: null, drive: p });
    }
  }
  const liste = [...parId.values()];
  if (tri === 'nom') return liste.sort((a, b) => String(a.titre ?? '').localeCompare(String(b.titre ?? ''), 'fr', { numeric: true, sensitivity: 'base' }));
  return liste.sort((a, b) => String(b.modifieLe ?? '').localeCompare(String(a.modifieLe ?? '')));
}

/**
 * 0.419.0 (demande n° 93) : projets que l'utilisateur de la tablette peut voir (mêmes règles que la liste « Ouvrir projet » :
 * ses dossiers et ses projets ; l'Expert voit tout). Un projet à plusieurs affaires est gardé si une de ses affaires est permise.
 */
export function projetsPermis(projets) {
  const dossiers = lireDossiers();
  if (dossiers.liste.length === 0) return projets;
  const entrees = projets.flatMap((p) => ((p.local?.affaires ?? []).length > 0 ? p.local.affaires.map((a) => ({ ...p, affaireLigne: a, cleDossier: `${p.id}#${a.id}` })) : [p]));
  const utilisateur = utilisateurNomme(nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []), appareilCourant().utilisateur);
  const groupes = groupesVisibles(regrouperParDossier(entrees, dossiers), utilisateur, accesMode('expert'));
  const ids = new Set(groupes.flatMap((g) => g.projets.map((p) => p.id)));
  return projets.filter((p) => ids.has(p.id));
}

/**
 * Page « Gestion de projets » : « ← » pour revenir, puis une seule liste. Toucher un projet l'ouvre ;
 * ⋮ : exporter, dupliquer, supprimer de cet appareil, supprimer partout (appareil et Drive).
 * Puis un fichier projet (.topo.json).
 */
function pageProjets(projet, resumes, partage, menuOuvert, tri, ouverts) {
  const projets = projetsReunis(resumes, partage, tri);
  const dossiers = lireDossiers();
  // 0.352.0 : un projet à plusieurs affaires = une entrée par affaire, chacune dans son propre dossier.
  const entrees = projets.flatMap((p) => ((p.local?.affaires ?? []).length > 0 ? p.local.affaires.map((a) => ({ ...p, affaireLigne: a, cleDossier: `${p.id}#${a.id}` })) : [p]));
  // 0.377.0 : l'utilisateur choisi ne voit que ses dossiers (sauf en mode Expert, qui voit tout).
  const utilisateur = utilisateurNomme(nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []), appareilCourant().utilisateur);
  const groupes = groupesVisibles(regrouperParDossier(entrees, dossiers), utilisateur, accesMode('expert'));
  // Aucun dossier encore : la liste comme avant (pas de « Sans dossier » tout seul).
  const liste = dossiers.liste.length === 0
    ? projets.map((p) => ligneProjet(p, p.id === projet.id, menuOuvert, partage)).join('')
    : groupes.map((g) => blocDossier(g, ouverts.has(g.id), projet, menuOuvert, partage)).join('');
  return `<div class="entete-page-projets">
    <button type="button" class="bouton-retour-partie" data-action="panneau" data-panneau="projets" title="Retour au projet ouvert" aria-label="Retour au projet ouvert">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" /></svg></button>
    <h2>Ouvrir projet</h2>
    ${partage?.etat.connecte ? '<button type="button" class="bouton-retour" data-action="rafraichirDrive" title="Actualiser la liste de Google Drive" aria-label="Actualiser">↻</button>' : ''}
  </div>
  <section class="carte-section panneau-projets">
    <div class="actions-page-projets">
      <button type="button" class="bouton-secondaire bouton-nouveau-page seulement-intermediaire" data-action="nouveau">+ Nouveau projet</button>
      <button type="button" class="bouton-secondaire seulement-expert" data-action="nouveau-dossier">+ Nouveau dossier</button>
      <button type="button" class="bouton-secondaire bouton-carte-page" data-action="carte-projets" title="Choisir un projet sur la carte"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></svg>Carte des projets</button>
    </div>
    <div class="tri-projets" role="group" aria-label="Trier">
      <span class="aide">Trier :</span>
      <button type="button" class="puce-choix ${tri === 'date' ? 'actif' : ''}" data-action="trier" data-tri="date">Récents</button>
      <button type="button" class="puce-choix ${tri === 'nom' ? 'actif' : ''}" data-action="trier" data-tri="nom">A → Z</button>
    </div>
    <div class="liste-projets">${liste}</div>
    <label class="bouton-secondaire bouton-fichier seulement-expert">
      Ouvrir un fichier projet (.topo.json)
      <input type="file" data-champ="fichier-projet" accept=".json,application/json" hidden />
    </label>
  </section>`;
}

/** Un dossier repliable (0.125.0) : nom, nombre de projets ; dedans ses projets ; renommer / supprimer en Expert. */
function blocDossier(groupe, ouvert, projet, menuOuvert, partage) {
  const icone = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h6l2 2h10v10H3z" /></svg>';
  const vrai = groupe.id !== SANS_DOSSIER;
  return `<div class="dossier-projets ${ouvert ? 'ouvert' : ''} ${vrai ? '' : 'sans-dossier'}">
    <button type="button" class="titre-dossier" data-action="deplier-dossier" data-dossier="${echapper(groupe.id)}" aria-expanded="${ouvert}">
      <span class="fleche-dossier">${ouvert ? '▾' : '▸'}</span>${icone}<strong>${echapper(groupe.nom)}</strong><span class="nombre-dossier">${groupe.projets.length}</span>
    </button>
    ${ouvert ? `<div class="contenu-dossier">
      ${vrai ? `<div class="outils-dossier seulement-expert">
        <button type="button" class="bouton-lien bouton-lien-neutre" data-action="renommer-dossier" data-dossier="${echapper(groupe.id)}">renommer</button>
        <button type="button" class="bouton-lien" data-action="supprimer-dossier" data-dossier="${echapper(groupe.id)}">supprimer</button>
      </div>` : ''}
      ${groupe.projets.length > 0 ? groupe.projets.map((p) => ligneProjet(p, p.id === projet.id, menuOuvert, partage)).join('') : '<p class="aide vide-dossier">Aucun projet</p>'}
    </div>` : ''}
  </div>`;
}

/** Carte du projet ouvert (0.125.0) : son dossier ; « changer » en Expert (s'il y a des dossiers). */
function ligneDossier(projetId) {
  const dossiers = lireDossiers();
  if (dossiers.liste.length === 0) return '<button type="button" class="dossier-projet-ouvert seulement-expert" data-action="ranger-projet" data-id="' + echapper(projetId) + '">' + ICONES_LIGNE.dossier + ' ranger dans un dossier</button>';
  const id = dossierDuProjet(dossiers, projetId);
  const nom = dossiers.liste.find((d) => d.id === id)?.nom ?? 'Sans dossier';
  return `<span class="dossier-projet-ouvert">${ICONES_LIGNE.dossier} ${echapper(nom)}
    <button type="button" class="bouton-lien bouton-lien-neutre seulement-expert" data-action="ranger-projet" data-id="${echapper(projetId)}">changer</button></span>`;
}

/** Une ligne : on la touche pour ouvrir le projet ; ⋮ ouvre le menu. */
function ligneProjet(p, estOuvert, menuOuvert, partage) {
  // 0.346.0 : un projet à plusieurs affaires apparaît une fois par affaire (Base / Intermédiaire entrent par l'une ou l'autre).
  // 0.352.0 : chaque ligne d'affaire a son ⋮ (et son dossier : clé « projet#affaire »).
  // La ligne de l'affaire ouverte sur cette tablette est marquée « ouvert » (l'autre reste à toucher pour y passer).
  const ligneAffaire = (a) => ligneProjetUne(p, estOuvert && a.id === affaireChoisie(), menuOuvert === `${p.id}#${a.id}`, partage, a, `${p.id}#${a.id}`);
  if (p.affaireLigne) return ligneAffaire(p.affaireLigne);
  const affaires = p.local?.affaires ?? [];
  if (affaires.length === 0) return ligneProjetUne(p, estOuvert, menuOuvert === p.id, partage, null, p.id);
  return affaires.map(ligneAffaire).join('');
}

function ligneProjetUne(p, estOuvert, menu, partage, affaire, cle) {
  const date = p.modifieLe ? new Date(p.modifieLe).toLocaleDateString('fr-CH') : '';
  const ou = `${p.local ? ICONES_LIGNE.tablette : ''}${p.drive ? ICONES_LIGNE.nuage : ''}`;
  const verrou = p.drive?.verrou;
  const ailleurs = verrou && verrou.appareilId !== partage?.appareil.id && verrouActif(verrou);
  const details = [
    p.sousTitre ? echapper(p.sousTitre) : '',
    date,
    p.local ? `${compter(p.local.nombreLeves, 'levé')} · ${compter(p.local.nombreSurfaces, 'surface')}` : '',
    ailleurs ? `<span class="verrou-drive">${ICONES_LIGNE.cadenas} Ouvert sur ${echapper(verrou.nom)}</span>` : '',
  ].filter(Boolean).join(' · ');
  const ouvrir = affaire && estOuvert ? 'disabled' : affaire ? `data-action="ouvrir-affaire" data-id="${p.id}" data-affaire="${echapper(affaire.id)}"` : estOuvert ? 'disabled' : p.local ? `data-action="ouvrir" data-id="${p.id}"` : `data-action="ouvrir-drive" data-id="${p.drive.dossierId}"`;
  return `<div class="ligne-projet ${estOuvert ? 'projet-ouvert' : ''}">
    <button type="button" class="infos-projet" ${ouvrir}>
      <strong><span class="ou-projet" title="${p.local ? 'sur cet appareil' : ''}${p.local && p.drive ? ' et ' : ''}${p.drive ? 'sur Google Drive' : ''}">${ou}</span> ${echapper(affaire ? [affaire.numero, p.local?.lieu].filter(Boolean).join(' - ') : p.titre)}${affaire ? ` <span class="etiquette-affaire">${echapper(affaire.categorie || '—')}</span>` : ''}${estOuvert ? ' <span class="etiquette-ouvert">ouvert</span>' : ''}</strong>
      <span class="aide">${details}</span>
    </button>
    <button type="button" class="bouton-menu-projet seulement-expert" data-action="menu-projet" data-id="${echapper(cle)}" aria-expanded="${menu}" aria-label="Plus d'actions">⋮</button>
    ${menu ? `<div class="menu-projet">
      ${estOuvert ? '<button type="button" class="bouton-lien bouton-lien-neutre seulement-expert" data-action="renommerProjet">renommer</button>' : ''}
      <button type="button" class="bouton-lien bouton-lien-neutre seulement-expert" data-action="ranger-projet" data-id="${echapper(cle)}">ranger ${affaire ? `cette affaire (${echapper(affaire.categorie || affaire.numero)})` : ''} dans un dossier</button>
      ${p.local ? `<button type="button" class="bouton-lien bouton-lien-neutre seulement-expert" data-action="exporter" data-id="${p.id}">exporter (.topo.json)</button>
        <button type="button" class="bouton-lien bouton-lien-neutre seulement-expert" data-action="dupliquer" data-id="${p.id}">dupliquer</button>
        <button type="button" class="bouton-lien seulement-expert" data-action="supprimer-projet" data-id="${p.id}">supprimer de cet appareil</button>` : ''}
      ${p.drive ? `<button type="button" class="bouton-lien seulement-expert" data-action="supprimer-partout" data-id="${p.id}">supprimer partout${p.local ? '' : ' (Drive)'}</button>` : ''}
    </div>` : ''}
  </div>`;
}

// Textes et couleurs de l'état du partage.
const ETATS_PARTAGE = {
  deconnecte: ['non connecté', ''],
  connexion: ['connexion…', 'etat-attente'],
  'a-jour': ['à jour', 'etat-ok'],
  'a-envoyer': ['pas encore envoyé (dans 1 min au plus)', 'etat-attente'],
  envoi: ['envoi…', 'etat-attente'],
  attente: ['pas envoyé (nouvel essai bientôt)', 'etat-attente'],
  repris: ['lecture seule (un autre appareil a la main)', 'etat-erreur'],
  rendu: ['lecture seule (main rendue)', 'etat-attente'],
  erreur: ['erreur', 'etat-erreur'],
};

/**
 * Bloc « Partage » : nom de l'appareil, connexion à Drive, état de l'envoi du projet ouvert.
 * Affiché dans la fenêtre des réglages (voir reglages/reglages.js) ; boutons data-action :
 * connecterDrive, deconnecterDrive, envoyerDrive, reprendreLaMain, rendreLaMain, reprendreApresRendu,
 * mettreAJourRecap (recap Excel des contrôles sur Drive, 0.119.0),
 * modifierNomAppareil ; case
 * data-champ="nom-appareil". Le nom de l'appareil n'est modifiable qu'après le crayon (modifierNom :
 * vrai), avec un avertissement (le changer une fois réglé déconnecte de Drive) ; tant qu'il n'est
 * pas donné, la case est ouverte.
 */
export function blocPartage({ etat, appareil, noms = { articles: [], responsables: [] } }, { modifierNom = false, modifierUtilisateur = false, modifierArticle = false, autre = {} } = {}) {
  const [texte, classe] = ETATS_PARTAGE[etat.etat] ?? ['?', ''];
  // 0.415.0 (demande n° 72) : l'un ou l'autre : une tablette avec un article du parc montre l'article (pas « Cet appareil ») ;
  // un PC (sans article) montre « Cet appareil ». Drive se connecte même sans nom (nom donné tout seul).
  const avecArticle = String(appareil.article ?? '').trim() !== '';
  const heure = etat.etat === 'a-jour' && etat.derniereSynchro ? ` · ${etat.derniereSynchro.toLocaleTimeString('fr-CH', { hour: '2-digit', minute: '2-digit' })}` : '';
  const reprise = etat.etat === 'repris' && etat.repris
    ? `<p class="avertissement"><strong>${echapper(etat.repris.nom)}</strong> a la main : lecture seule, rien ne s'enregistre.
        <button type="button" class="bouton-lien bouton-lien-neutre ${memeUtilisateur(etat.repris, appareil.utilisateur) ? '' : 'seulement-expert'}" data-action="reprendreLaMain">prendre la main</button></p>`
    : '';
  return `<section class="carte-section bloc-partage">
    ${titreSection('partage', 'Partage (Google Drive)', bulle('partage'))}
    ${etat.possible ? '' : '<p class="aide">Pas encore réglé sur cet appareil.</p>'}
    ${modifierNom || (!appareil.nom && !avecArticle)
      ? `<label class="nom-appareil">Cet appareil <input type="text" data-champ="nom-appareil" value="${echapper(appareil.nom)}" placeholder="ex. Tablette Max" /></label>
         ${appareil.nom ? '<p class="avertissement">⚠ Ne change pas ce nom une fois réglé : Drive te déconnecte et les verrous des projets ne te reconnaissent plus.</p>' : ''}`
      : avecArticle ? '' : `<p class="nom-appareil-fixe"><span>Cet appareil</span><strong>${echapper(appareil.nom)}</strong>
          <button type="button" class="bouton-crayon-libelles" data-action="modifierNomAppareil" title="Modifier le nom de l'appareil" aria-label="Modifier le nom de l'appareil">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m14 6 4 4" /></svg></button></p>`}
    ${modifierArticle
      ? champListe({ quoi: 'article', titre: 'Article du parc', valeur: appareil.article, autre: autre.article, exemple: 'ex. 953',
        options: (noms.articles ?? []).map((a) => [a.numero, `${[a.numero, a.designation].filter(Boolean).join(' · ')}${a.categorie ? ` (${a.categorie})` : ''}`]) })
      : avecArticle ? `<p class="nom-appareil-fixe"><span>Article du parc ${bulle('articleTablette')}</span><strong>${echapper(texteArticle(appareil.article, noms))}</strong>
          <button type="button" class="bouton-crayon-libelles" data-action="modifierArticle" title="Changer l'article de la tablette" aria-label="Changer l'article de la tablette">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m14 6 4 4" /></svg></button></p>`
        : `<p class="aide"><button type="button" class="bouton-lien bouton-lien-neutre" data-action="modifierArticle">＋ article du parc (tablette)</button> ${bulle('articleTablette')}</p>`}
    ${appareil.nom || avecArticle ? (modifierUtilisateur
      ? champListe({ quoi: 'utilisateur', titre: 'Utilisateur', valeur: appareil.utilisateur, autre: autre.utilisateur, exemple: 'ex. Dupont',
        options: [...new Set([...nomsUtilisateurs(), ...(noms.responsables ?? [])])].map((r) => [r, r]) })
      : `<p class="nom-appareil-fixe"><span>Utilisateur</span><strong>${echapper(appareil.utilisateur || '—')}</strong>
          <button type="button" class="bouton-crayon-libelles" data-action="modifierUtilisateur" title="Changer l'utilisateur de la tablette" aria-label="Changer l'utilisateur de la tablette">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m14 6 4 4" /></svg></button></p>`) : ''}
    ${etat.possible ? `<div class="ligne-outils">
      ${etat.connecte
        ? `<span class="etat-partage ${classe}">${texte}${heure}</span>
           ${['repris', 'rendu'].includes(etat.etat) ? '' : '<button type="button" class="bouton-lien bouton-lien-neutre" data-action="envoyerDrive">envoyer maintenant</button>'}
           ${['repris', 'rendu'].includes(etat.etat) ? '' : '<button type="button" class="bouton-lien bouton-lien-neutre seulement-expert" data-action="rendreLaMain">rendre la main</button>'}
           ${etat.etat === 'rendu' ? '<button type="button" class="bouton-lien bouton-lien-neutre seulement-expert" data-action="reprendreApresRendu">reprendre la main</button>' : ''}
           <button type="button" class="bouton-lien bouton-lien-neutre seulement-expert" data-action="mettreAJourRecap">recap des contrôles</button>
           <button type="button" class="bouton-lien" data-action="deconnecterDrive">se déconnecter</button>`
        : `<button type="button" class="bouton-secondaire" data-action="connecterDrive">Se connecter à Google Drive</button>`}
    </div>` : ''}
    ${etat.message && !['a-jour', 'deconnecte'].includes(etat.etat) ? `<p class="${etat.etat === 'erreur' ? 'erreur' : 'aide'}">${echapper(etat.message)}</p>` : ''}
    ${reprise}
  </section>`;
}

/** « 953 · Canne RX2 » (article du parc de la tablette, d'après la liste du parc) ; « — » si pas choisi. */
export function texteArticle(numero, noms) {
  const n = String(numero ?? '').trim();
  if (!n) return '—';
  const article = (noms?.articles ?? []).find((a) => a.numero.toLowerCase() === n.toLowerCase());
  return article?.designation ? `${n} · ${article.designation}` : n;
}

/**
 * Liste déroulante de Réglages › Drive (0.274.0, article ou utilisateur de la tablette) : options
 * [valeur, texte] du parc, puis « Autre… » qui ouvre un champ pour taper un nom ponctuel (choisi
 * d'office si la valeur actuelle n'est pas dans la liste, ou s'il n'y a pas de liste).
 */
export function champListe({ quoi, titre, valeur, options, autre = false, exemple = '' }) {
  const { valeur: v, dansListe } = valeurDansListe(valeur, options.map(([o]) => o));
  const tape = autre || !dansListe || options.length === 0;
  const choisie = options.find(([o]) => o.toLowerCase() === v.toLowerCase())?.[0] ?? '';
  return `<label class="nom-appareil">${echapper(titre)}
      <select data-champ="${quoi}">
        <option value="" ${!tape && !v ? 'selected' : ''}>— aucun —</option>
        ${options.map(([o, texte]) => `<option value="${echapper(o)}" ${!tape && o === choisie ? 'selected' : ''}>${echapper(texte)}</option>`).join('')}
        <option value="${CHOIX_AUTRE}" ${tape ? 'selected' : ''}>Autre…</option>
      </select></label>
    ${tape ? `<label class="nom-appareil">${echapper(titre)} (autre) <input type="text" data-champ="${quoi}-autre" value="${echapper(v)}" placeholder="${echapper(exemple)}" /></label>` : ''}`;
}

// Mots féminins (« aucune surface ») ; les autres sont masculins (« aucun levé »).
const FEMININS = ['surface', 'mesure'];

/** « 1 levé », « 3 levés », « aucun levé », « aucune surface ». */
function compter(nombre, mot) {
  if (nombre === 0) return `${FEMININS.includes(mot) ? 'aucune' : 'aucun'} ${mot}`;
  return `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;
}
