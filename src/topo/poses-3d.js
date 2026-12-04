// Réglages 3D d'un bloc de Plans de chantier (0.417.0, demande du 04.12) : ce qui ne change que le modèle 3D réaliste,
// jamais le plan 2D. La tourelle n'est pas ici : elle suit la « Rotation de la tourelle » déjà tapée sur le plan.

const BENNE = { cle: 'benneLevee', nom: 'Benne levée' };
const BRAS = { cle: 'brasDeplie', nom: 'Bras déplié (comme pour charger un camion)' };

/** Réglages 3D par clé de bloc de la bibliothèque. */
const PAR_BLOC = {
  'base:Camion Benne Vide': [BENNE], 'base:Camion Benne Plein': [BENNE], 'base:Camion Benne Enrobé': [BENNE],
  'base:Dumper Vide': [BENNE], 'base:Dumper plein': [BENNE], 'base:Dumper Chenille': [BENNE],
  'base:Tracteur + benne': [BENNE], 'base:Fourgon benne': [BENNE],
  'base:Pelle Chenille 20T': [BRAS], 'base:Pelle Pneu': [BRAS], 'base:Pelle Chenille 5t': [BRAS],
};

/** [{ cle, nom }] : les cases de l'onglet « 3D » d'un bloc (liste vide : pas d'onglet). cle = propriété de l'objet posé. */
export function reglages3dDuBloc(cleBloc) {
  return PAR_BLOC[cleBloc] ?? [];
}

/** Toutes les clés de blocs qui ont un réglage 3D (pour les tests). */
export const BLOCS_A_REGLAGE_3D = Object.keys(PAR_BLOC);
