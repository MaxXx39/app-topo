// Étiquette d'un levé (0.496.0, n° 169, tous les modes) : un petit mot (« Chantier », « Terrain », « Recollement »,
// « Libre », ou une étiquette ajoutée) pour s'y retrouver dans la liste des levés. Elle ne change aucun calcul.
// Rangement : levee.etiquette (texte, absent = sans étiquette) ; étiquettes ajoutées : projet.etiquettesLeve = [{ nom, couleur }].

export const ETIQUETTES_DEPART = [
  { nom: 'Chantier', couleur: '#b45309' },
  { nom: 'Terrain', couleur: '#15803d' },
  { nom: 'Recollement', couleur: '#1d4ed8' },
  { nom: 'Libre', couleur: '#64748b' },
];

// Couleurs données, dans l'ordre, aux étiquettes ajoutées.
const COULEURS_AJOUT = ['#7c3aed', '#be123c', '#0e7490', '#a16207', '#4d7c0f', '#c026d3'];
const pareil = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Toutes les étiquettes du projet : celles de départ, puis celles ajoutées. [{ nom, couleur }] */
export function etiquettesDuProjet(projet) {
  return [...ETIQUETTES_DEPART, ...(projet?.etiquettesLeve ?? [])];
}

/** Couleur d'une étiquette (gris si elle n'est pas, ou plus, dans la liste). */
export function couleurEtiquette(projet, nom) {
  return etiquettesDuProjet(projet).find((e) => pareil(e.nom, nom ?? ''))?.couleur ?? '#64748b';
}

/**
 * Ajoute une étiquette au projet. Renvoie { etiquette } (celle qui existe déjà si le nom est pris) ou { erreur }.
 * Nom : 1 à 20 caractères.
 */
export function ajouterEtiquette(projet, nom) {
  const propre = String(nom ?? '').trim().replace(/\s+/g, ' ');
  if (!propre) return { erreur: 'Écris le nom de l\'étiquette.' };
  if (propre.length > 20) return { erreur: 'Nom trop long (20 caractères au plus).' };
  const deja = etiquettesDuProjet(projet).find((e) => pareil(e.nom, propre));
  if (deja) return { etiquette: deja };
  projet.etiquettesLeve ??= [];
  const etiquette = { nom: propre, couleur: COULEURS_AJOUT[projet.etiquettesLeve.length % COULEURS_AJOUT.length] };
  projet.etiquettesLeve.push(etiquette);
  return { etiquette };
}

/** Pose (ou retire, nom vide) l'étiquette d'un levé. Renvoie vrai si quelque chose a changé. */
export function fixerEtiquette(levee, nom) {
  const propre = String(nom ?? '').trim();
  if ((levee.etiquette ?? '') === propre) return false;
  if (propre) levee.etiquette = propre;
  else delete levee.etiquette;
  return true;
}

/** Étiquette du levé qui remplit la liste de points "leveId" (« » si aucune). */
export function etiquetteDeLaListe(projet, leveId) {
  return [...(projet.surfaces ?? []), ...(projet.autres ?? [])].find((l) => l.leveId === leveId && l.etiquette)?.etiquette ?? '';
}
