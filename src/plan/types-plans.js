// Rangement des plans du menu « Plan » par type (0.374.0, demande du 30.11) : importés, PDF, IFC, cadastre, bâtiments
// swisstopo, plans de chantier. Chaque type est une catégorie repliable avec sa case « tout ».

/** Types, dans l'ordre du menu : [clé, titre]. */
export const TYPES_PLANS = [
  ['importe', 'Plans importés'],
  ['pdf', 'Plans PDF'],
  ['ifc', 'Maquettes IFC'],
  ['cadastre', 'Cadastre'],
  ['batiment', 'Bâtiments'],
  ['chantier', 'Plans de chantier'],
];

/** Type d'un plan du projet (projet.plansDxf) : 'cadastre', 'batiment', 'ifc', 'pdf' ou 'importe' (DXF importé). */
export function typeDePlan(plan) {
  if (plan?.cadastre) return 'cadastre';
  if (plan?.batiments) return 'batiment';
  if (plan?.ifc) return 'ifc';
  if (plan?.pdf) return 'pdf';
  return 'importe';
}

/** Plans rangés par type : [{ type, titre, plans }], seulement les types qui ont au moins un plan. */
export function plansParType(plans) {
  return TYPES_PLANS
    .map(([type, titre]) => ({ type, titre, plans: (plans ?? []).filter((p) => (p.typeMenu ?? typeDePlan(p)) === type) }))
    .filter((g) => g.plans.length > 0);
}
