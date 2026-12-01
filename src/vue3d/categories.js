// Catégories de la fenêtre 3D (0.374.0, demande du 30.11) : les éléments (onglets Éléments et Images) sont rangés par
// catégorie repliable, avec une case « tout » ; une catégorie de plus de 6 éléments est repliée au départ.
// Les plateformes sont regroupées par étape (sous-titre) quand elles en ont une.

export const CATEGORIES_3D = [
  ['plateformes', 'Plateformes'],
  ['surfaces', 'Surfaces'],
  ['batiments', 'Bâtiments'],
  ['ifc', 'Maquettes IFC'],
  ['plans', 'Plans'],
  ['chantier', 'Plans de chantier'],
  ['autres', 'Points, réseaux, coupes'],
];

export const REPLIEE_AU_DELA = 6;

/** Catégorie d'un élément de la 3D (voir fenetre.js : sorte, plateforme, batiments). */
export function categorie3d(e) {
  if (e.sorte === 'surface') return e.plateforme ? 'plateformes' : 'surfaces';
  if (e.sorte === 'maquette') return e.batiments ? 'batiments' : 'ifc';
  if (e.sorte === 'lignes') return 'plans';
  if (e.sorte === 'chantier') return 'chantier'; // 0.383.0
  return 'autres';
}

/** Éléments rangés : [{ cle, titre, elements }], seulement les catégories non vides, dans l'ordre de CATEGORIES_3D. */
export function rangerParCategorie(elements) {
  return CATEGORIES_3D
    .map(([cle, titre]) => ({ cle, titre, elements: elements.filter((e) => categorie3d(e) === cle) }))
    .filter((c) => c.elements.length > 0);
}

/** Sous-groupes par étape (plateformes) : [{ etape (nom ou null), elements }], dans l'ordre de première apparition. */
export function parEtape(elements) {
  const groupes = [];
  for (const e of elements) {
    const nom = e.etape ?? null;
    let g = groupes.find((x) => x.etape === nom);
    if (!g) groupes.push((g = { etape: nom, elements: [] }));
    g.elements.push(e);
  }
  return groupes;
}
