// « Qui utilise Topo ? » (0.377.0, demande du 30.11) : à l'ouverture de l'appli, s'il y a une liste d'utilisateurs
// (Matériel › Utilisateurs), on continue comme le dernier ou on en choisit un autre. Noté sur l'appareil
// (topo-appareil.utilisateur, comme dans Réglages › Drive) ; sert aux points pris, au journal et aux dossiers visibles.
import { echapper } from '../outils/echapper.js';
import { lireListesPartagees, ecrireListesPartagees } from '../reglages/listes-partagees.js';
import { appareil, nommerUtilisateur } from '../partage/memoire.js';
import { aAcces } from '../reglages/reglages.js';
import { nettoyerUtilisateurs, utilisateurNomme, nomComplet, estInvite, ordreDemarrage, chercherUtilisateurs, ajouterUtilisateur } from '../topo/utilisateurs.js';

const CLE_SESSION = 'topo-utilisateur-choisi'; // une seule fois par ouverture de l'appli

/**
 * Tuile « Nouvel utilisateur » (0.415.0, demande n° 73) : 2 champs, nom et prénom, et « ＋ Ajouter ». Aussi dans la fenêtre
 * « Qui utilise Topo ? » (navigation/choix-utilisateur.js), en Expert.
 */
export function tuileNouvelUtilisateur() {
  return `<div class="tuile-nouvel-utilisateur"><strong>Nouvel utilisateur</strong>
    <input type="text" data-nouveau-nom placeholder="NOM" maxlength="40" aria-label="Nom du nouvel utilisateur" autocomplete="off" style="text-transform:uppercase">
    <input type="text" data-nouveau-prenom placeholder="Prénom" maxlength="40" aria-label="Prénom du nouvel utilisateur" autocomplete="off">
    <button type="button" class="bouton" data-action="utilisateur-ajouter">＋ Ajouter</button></div>`;
}

/** Expert : la tuile en bas de la fenêtre « Qui utilise Topo ? » (repliée : « ＋ Nouvel utilisateur »). */
function blocNouveau() {
  return aAcces('expert') ? `<details class="nouvel-utilisateur-demarrage"><summary class="bouton-secondaire">＋ Nouvel utilisateur</summary>${tuileNouvelUtilisateur()}<p class="aide erreur-nouvel-utilisateur" hidden></p></details>` : '';
}

/**
 * Clic sur « ＋ Ajouter » dans la fenêtre : ajoute la personne aux utilisateurs (listes partagées) et renvoie son nom complet
 * (choisi tout de suite), ou null avec l'erreur écrite sous la tuile.
 */
function ajouterDepuisFenetre(bouton) {
  const tuile = bouton.closest('.tuile-nouvel-utilisateur');
  const listes = lireListesPartagees();
  const res = ajouterUtilisateur(nettoyerUtilisateurs(listes.utilisateurs ?? []), tuile.querySelector('[data-nouveau-nom]').value, tuile.querySelector('[data-nouveau-prenom]').value);
  const erreur = bouton.closest('dialog').querySelector('.erreur-nouvel-utilisateur');
  if (res.erreur) { if (erreur) { erreur.textContent = `⚠ ${res.erreur}`; erreur.hidden = false; } return null; }
  ecrireListesPartagees({ ...listes, utilisateurs: nettoyerUtilisateurs(res.liste) });
  return nomComplet(res.utilisateur);
}

/**
 * Choix de la personne (0.402.0, demande n° 40 du 02.12), commun aux deux fenêtres : le dernier utilisateur de l'appareil
 * en jaune (« Continuer comme … »), les 2 d'avant, une barre de recherche (nom, prénom ou abréviation, dès 1 lettre ;
 * Entrée = le 1er trouvé), puis l'Invité et les autres par ordre alphabétique. tuile(u) = bouton d'une personne.
 */
function blocChoix(liste, actuel, tuile) {
  const { derniers, autres } = ordreDemarrage(liste, appareil().utilisateursRecents ?? [], actuel);
  const [dernier, ...avant] = derniers;
  return `${dernier ? `<button type="button" class="bouton grand-choix-utilisateur dernier-utilisateur" data-nom="${echapper(nomComplet(dernier))}">Continuer comme <strong>${echapper(dernier.abreviation ? `${dernier.abreviation} · ` : '')}${echapper(nomComplet(dernier))}</strong></button>` : ''}
    ${avant.length ? `<div class="derniers-utilisateurs">${avant.map(tuile).join('')}</div>` : ''}
    <input type="search" class="recherche-utilisateur" placeholder="Chercher : nom, prénom, abréviation" autocomplete="off" aria-label="Chercher un utilisateur" />
    <div class="liste-utilisateurs">${autres.map(tuile).join('')}</div>${blocNouveau()}`;
}

/** Recherche dans la fenêtre : la liste du bas montre ce qui correspond ; Entrée choisit le 1er trouvé. */
function brancherRecherche(fenetre, liste, tuile) {
  const champ = fenetre.querySelector('.recherche-utilisateur');
  if (!champ) return;
  const bas = fenetre.querySelector('.liste-utilisateurs'), depart = bas.innerHTML;
  champ.addEventListener('input', () => {
    const t = champ.value.trim();
    const trouves = t ? chercherUtilisateurs(liste, t) : null;
    bas.innerHTML = !trouves ? depart : trouves.length ? trouves.map(tuile).join('') : '<p class="aide">Personne ne correspond.</p>';
  });
  champ.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter') return;
    ev.preventDefault();
    if (champ.value.trim()) bas.querySelector('[data-nom]')?.click();
  });
}

/** Montre la fenêtre si besoin (renvoie vrai si elle est montrée) ; quandChoisi(nom) après le choix. */
export function demanderUtilisateur(quandChoisi = () => {}, { forcer = false } = {}) {
  const liste = nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []);
  if (!liste.length) return false;
  try {
    if (!forcer && sessionStorage.getItem(CLE_SESSION)) return false;
    sessionStorage.setItem(CLE_SESSION, '1');
  } catch {
    // mémoire de session refusée : on demande quand même
  }
  const actuel = utilisateurNomme(liste, appareil().utilisateur);
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-utilisateur';
  const tuile = (u) => `<button type="button" class="bouton-secondaire${estInvite(u) ? ' utilisateur-invite' : ''}" data-nom="${echapper(nomComplet(u))}">${echapper(u.abreviation ? `${u.abreviation} · ` : '')}${echapper(nomComplet(u))}</button>`;
  fenetre.innerHTML = `<h2>Qui utilise Topo ?</h2>${blocChoix(liste, actuel, tuile)}`;
  brancherRecherche(fenetre, liste, tuile);
  fenetre.addEventListener('click', (ev) => {
    const ajout = ev.target.closest('[data-action="utilisateur-ajouter"]');
    const nom = ajout ? ajouterDepuisFenetre(ajout) : ev.target.closest('[data-nom]')?.dataset.nom;
    if (!nom) return;
    nommerUtilisateur(nom);
    fenetre.close();
    quandChoisi(nom);
  });
  fenetre.addEventListener('cancel', (ev) => ev.preventDefault()); // il faut choisir
  fenetre.addEventListener('close', () => fenetre.remove());
  document.body.append(fenetre);
  fenetre.showModal();
  return true;
}

/** Abréviation de l'utilisateur de cette tablette (liste partagée), '' si pas de liste ou pas d'abréviation. */
/** Utilisateur de cet appareil ({ nom, prenom, abreviation }) ou null (0.433.0 : signature des mails). */
export function utilisateurActuel() {
  return utilisateurNomme(nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []), appareil().utilisateur) ?? null;
}

export function abreviationActuelle() {
  const u = utilisateurNomme(nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []), appareil().utilisateur);
  return u?.abreviation || '';
}

/** Tuile du haut (à côté du nom du projet) : montre l'abréviation, cachée s'il n'y a pas de liste d'utilisateurs. */
export function majTuileUtilisateur(tuile = document.querySelector('#pastille-utilisateur')) {
  if (!tuile) return;
  const liste = nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []);
  const u = utilisateurNomme(liste, appareil().utilisateur);
  tuile.hidden = liste.length === 0;
  tuile.textContent = u?.abreviation || (u ? u.nom.slice(0, 3).toUpperCase() : '?');
  tuile.title = u ? `Utilisateur : ${nomComplet(u)} (toucher pour changer)` : 'Choisir l\'utilisateur';
}

/**
 * Fenêtre de démarrage en 2 étapes (demande du 01.12, une seule fenêtre) : 1/2 « Qui utilise Topo ? » (grosses tuiles
 * avec l'abréviation), 2/2 « Continuer sur … / Ouvrir un projet / Nouveau projet ». Renvoie la promesse du choix
 * ('continuer' | 'ouvrir' | 'nouveau'), ou null s'il n'y a pas de liste d'utilisateurs (l'appelant fait comme avant).
 * Sans projet à continuer (premier lancement), il n'y a que l'étape 1 : renvoie 'continuer'.
 */
export function demanderDemarrage({ titreProjet = '', nouveau = false, sansProjet = false } = {}) {
  const liste = nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []);
  if (!liste.length) return null;
  const actuel = utilisateurNomme(liste, appareil().utilisateur);
  return new Promise((resoudre) => {
    const fenetre = document.createElement('dialog');
    fenetre.className = 'fenetre-choix fenetre-utilisateur fenetre-demarrage';
    const tuile = (u) => `<button type="button" class="bouton-secondaire tuile-utilisateur${estInvite(u) ? ' utilisateur-invite' : ''}" data-nom="${echapper(nomComplet(u))}"><strong>${echapper(u.abreviation || u.nom.slice(0, 3).toUpperCase())}</strong><span>${echapper(nomComplet(u))}</span></button>`;
    const etape1 = () => {
      fenetre.innerHTML = `<p class="aide etape-demarrage">Étape 1 / ${titreProjet ? 2 : 1}</p><h2>Qui utilise Topo ?</h2>${blocChoix(liste, actuel, tuile)}`;
      brancherRecherche(fenetre, liste, tuile);
    };
    const etape2 = () => {
      fenetre.innerHTML = `<p class="aide etape-demarrage">Étape 2 / 2</p><h2>Que veux-tu faire ?</h2>
        <button type="button" class="bouton grand-choix-utilisateur" data-choix="continuer">Continuer sur « ${echapper(titreProjet)} »<span class="aide">le dernier projet ouvert sur cette tablette</span></button>
        <button type="button" class="bouton-secondaire" data-choix="ouvrir">Ouvrir un autre projet</button>
        ${nouveau ? '<button type="button" class="bouton-secondaire" data-choix="nouveau">Nouveau projet</button>' : ''}
        ${sansProjet ? '<button type="button" class="bouton-secondaire" data-choix="sans">Sans projet<span class="aide">aller dans les applis sans ouvrir de projet</span></button>' : ''}`;
    };
    etape1();
    fenetre.addEventListener('click', (ev) => {
      const ajout = ev.target.closest('[data-action="utilisateur-ajouter"]');
      const nom = ajout ? ajouterDepuisFenetre(ajout) : ev.target.closest('[data-nom]')?.dataset.nom;
      if (ajout && !nom) return;
      if (nom) {
        nommerUtilisateur(nom);
        majTuileUtilisateur();
        if (!titreProjet) { fenetre.close(); resoudre('continuer'); } else etape2();
        return;
      }
      const choix = ev.target.closest('[data-choix]');
      if (choix) { fenetre.close(); resoudre(choix.dataset.choix); }
    });
    fenetre.addEventListener('cancel', (ev) => ev.preventDefault());
    fenetre.addEventListener('close', () => fenetre.remove());
    document.body.append(fenetre);
    fenetre.showModal();
  });
}
