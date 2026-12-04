// Branchement des modèles réalistes dans la fenêtre 3D (0.417.0). Ce fichier n'est chargé que si l'utilisateur choisit
// « Modèles du chantier : Réalistes » (Affichage de la fenêtre 3D) : les modèles simples restent ceux de départ sur
// tablette et servent de secours quand un modèle réaliste manque ou tombe en panne.
// Repère de tous les modèles : x = x du plan, y = hauteur, z = −y du plan.
import { MODELES_REALISTES } from './index.js';
import { LIGNES_REALISTES } from './lignes-realistes.js';
import { creerTas, creerZoneSol } from './sols-formes.js';
import { aspectSol } from './sols.js';

/** Matériau de l'appli → aspect de sol réaliste (« Enrobé (revêtement) » de l'appli = l'aspect enrobé). */
const aspectDe = (materiau) => (materiau === 'revetement' ? 'enrobe' : materiau);

const PAR_CLE = new Map(MODELES_REALISTES.map((m) => [m.cle, m]));

/**
 * Modèle réaliste d'un bloc ou d'une grue posé (entree : { cle, pose } comme pour les modèles simples), ou null s'il
 * n'existe pas. Les réglages 3D de l'objet posé sont passés au modèle : benne levée, bras déplié, tourelle du plan.
 */
export function bloc(entree, couleur) {
  const m = PAR_CLE.get(entree.cle);
  if (!m) return null;
  const o = entree.pose ?? {};
  const objet = m.creer({ couleur: couleur || undefined, pose: o, tourelle: Number(o.tourelle) || 0, benneLevee: o.benneLevee === true, brasDeplie: o.brasDeplie === true });
  if (o.crochet?.visible === false) { // grue : case « Crochet » décochée sur le plan = ni chariot ni crochet
    const aRetirer = [];
    objet.traverse((x) => { if (x.userData.piece === 'chariot') aRetirer.push(x); });
    for (const x of aRetirer) x.parent?.remove(x);
  }
  return objet;
}

/** Tronçon de ligne réaliste, de 0 à l (m) le long de +x, ou null si ce genre de ligne n'a pas de modèle. */
export function ligne(cle, l, objet) {
  if (objet?.logoBache) return null; // logo de l'entreprise sur la bâche : seulement sur le modèle simple pour l'instant
  const f = LIGNES_REALISTES[cle];
  return f ? f([[0, 0], [l, 0]], objet ?? {}) : null;
}

/** Tas de stock réaliste (points autour du centre du tas), ou null si le tas n'a pas de matériau connu. */
export function tas(objet) {
  const materiau = aspectDe(objet?.materiau);
  if (!materiau || !aspectSol(materiau)) return null;
  return creerTas(objet.points, { materiau, tasH: Number(objet.tasH) || 3, tasTalus: Number(objet.tasTalus) || 1 });
}

/** Zone au sol réaliste (dalle béton, enrobé, gravier…) : points [[x, y]] autour du centre ; null sans matériau connu. */
export function zone(points, materiau) {
  const aspect = aspectDe(materiau);
  if (!aspect || !aspectSol(aspect)) return null;
  return creerZoneSol(points, { aspect });
}
