// « Qui utilise Topo ? » (0.377.0, demande du 30.11) : à l'ouverture de l'appli, s'il y a une liste d'utilisateurs
// (Matériel › Utilisateurs), on continue comme le dernier ou on en choisit un autre. Noté sur l'appareil
// (topo-appareil.utilisateur, comme dans Réglages › Drive) ; sert aux points pris, au journal et aux dossiers visibles.
import { echapper } from '../outils/echapper.js';
import { lireListesPartagees } from '../reglages/listes-partagees.js';
import { appareil, nommerUtilisateur } from '../partage/memoire.js';
import { nettoyerUtilisateurs, utilisateurNomme } from '../topo/utilisateurs.js';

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
    ${actuel ? `<button type="button" class="bouton grand-choix-utilisateur" data-nom="${echapper(actuel.nom)}">Continuer comme <strong>${echapper(actuel.nom)}</strong></button>` : ''}
    <div class="liste-utilisateurs">${liste.filter((u) => u !== actuel).map((u) => `<button type="button" class="bouton-secondaire" data-nom="${echapper(u.nom)}">${echapper(u.nom)}</button>`).join('')}</div>`;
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
