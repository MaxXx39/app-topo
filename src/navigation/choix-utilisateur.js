// « Qui utilise Topo ? » (0.377.0, demande du 30.11) : à l'ouverture de l'appli, s'il y a une liste d'utilisateurs
// (Matériel › Utilisateurs), on continue comme le dernier ou on en choisit un autre. Noté sur l'appareil
// (topo-appareil.utilisateur, comme dans Réglages › Drive) ; sert aux points pris, au journal et aux dossiers visibles.
import { echapper } from '../outils/echapper.js';
import { lireListesPartagees } from '../reglages/listes-partagees.js';
import { appareil, nommerUtilisateur } from '../partage/memoire.js';
import { nettoyerUtilisateurs, utilisateurNomme, nomComplet, utilisateursTries, estInvite } from '../topo/utilisateurs.js';

const CLE_SESSION = 'topo-utilisateur-choisi'; // une seule fois par ouverture de l'appli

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
  fenetre.innerHTML = `<h2>Qui utilise Topo ?</h2>
    ${actuel ? `<button type="button" class="bouton grand-choix-utilisateur" data-nom="${echapper(nomComplet(actuel))}">Continuer comme <strong>${echapper(nomComplet(actuel))}</strong></button>` : ''}
    <div class="liste-utilisateurs">${utilisateursTries(liste.filter((u) => u !== actuel)).map((u) => `<button type="button" class="bouton-secondaire${estInvite(u) ? ' utilisateur-invite' : ''}" data-nom="${echapper(nomComplet(u))}">${echapper(u.abreviation ? `${u.abreviation} · ` : '')}${echapper(nomComplet(u))}</button>`).join('')}</div>`;
  fenetre.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-nom]');
    if (!b) return;
    nommerUtilisateur(b.dataset.nom);
    fenetre.close();
    quandChoisi(b.dataset.nom);
  });
  fenetre.addEventListener('cancel', (ev) => ev.preventDefault()); // il faut choisir
  fenetre.addEventListener('close', () => fenetre.remove());
  document.body.append(fenetre);
  fenetre.showModal();
  return true;
}

/** Abréviation de l'utilisateur de cette tablette (liste partagée), '' si pas de liste ou pas d'abréviation. */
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
export function demanderDemarrage({ titreProjet = '', nouveau = false } = {}) {
  const liste = nettoyerUtilisateurs(lireListesPartagees().utilisateurs ?? []);
  if (!liste.length) return null;
  const actuel = utilisateurNomme(liste, appareil().utilisateur);
  return new Promise((resoudre) => {
    const fenetre = document.createElement('dialog');
    fenetre.className = 'fenetre-choix fenetre-utilisateur fenetre-demarrage';
    const tuile = (u) => `<button type="button" class="bouton-secondaire tuile-utilisateur${estInvite(u) ? ' utilisateur-invite' : ''}" data-nom="${echapper(nomComplet(u))}"><strong>${echapper(u.abreviation || u.nom.slice(0, 3).toUpperCase())}</strong><span>${echapper(nomComplet(u))}</span></button>`;
    const etape1 = () => {
      fenetre.innerHTML = `<p class="aide etape-demarrage">Étape 1 / ${titreProjet ? 2 : 1}</p><h2>Qui utilise Topo ?</h2>
        ${actuel ? `<button type="button" class="bouton grand-choix-utilisateur" data-nom="${echapper(nomComplet(actuel))}">Continuer comme <strong>${echapper(actuel.abreviation ? `${actuel.abreviation} · ` : '')}${echapper(nomComplet(actuel))}</strong></button>` : ''}
        <div class="liste-utilisateurs">${utilisateursTries(liste.filter((u) => u !== actuel)).map(tuile).join('')}</div>`;
    };
    const etape2 = () => {
      fenetre.innerHTML = `<p class="aide etape-demarrage">Étape 2 / 2</p><h2>Que veux-tu faire ?</h2>
        <button type="button" class="bouton grand-choix-utilisateur" data-choix="continuer">Continuer sur « ${echapper(titreProjet)} »<span class="aide">le dernier projet ouvert sur cette tablette</span></button>
        <button type="button" class="bouton-secondaire" data-choix="ouvrir">Ouvrir un autre projet</button>
        ${nouveau ? '<button type="button" class="bouton-secondaire" data-choix="nouveau">Nouveau projet</button>' : ''}`;
    };
    etape1();
    fenetre.addEventListener('click', (ev) => {
      const nom = ev.target.closest('[data-nom]');
      if (nom) {
        nommerUtilisateur(nom.dataset.nom);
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
