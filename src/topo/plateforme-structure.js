// Structure d'une plateforme (0.374.0, demande du 30.11) : couches sous le dessus fini (ex. 5 cm enrobé, 5 cm 0/16,
// 40 cm 0/45, géotextile). Règle choisie (À VALIDER par l'utilisateur) :
//  - les altitudes de la plateforme sont celles du DESSUS fini ;
//  - le terrassement (déblai / remblai, talus) est calculé au FOND DE FORME = dessus − épaisseur totale de la structure ;
//  - quantité de chaque couche = surface en plan de la plateforme × épaisseur (m³) ; une couche d'épaisseur 0
//    (géotextile) compte en m².
// Unités : mètres, m², m³. Bibliothèque partagée par Drive (listes partagées, partie « structures »).

/** Structures proposées tant que la bibliothèque est vide (l'exemple donné par l'utilisateur le 30.11). */
export const STRUCTURES_DEPART = [
  { id: 'route-exemple', nom: 'Route (exemple)', couches: [
    { materiau: 'Enrobé', epaisseur: 0.05 }, { materiau: 'Grave 0/16', epaisseur: 0.05 },
    { materiau: 'Grave 0/45', epaisseur: 0.4 }, { materiau: 'Géotextile', epaisseur: 0 },
  ] },
];

/** Couches lisibles d'une structure (épaisseurs ≥ 0, nom non vide). */
export function couchesDe(structure) {
  return (structure?.couches ?? []).filter((c) => c && String(c.materiau ?? '').trim() && Number.isFinite(Number(c.epaisseur)) && Number(c.epaisseur) >= 0)
    .map((c) => ({ materiau: String(c.materiau).trim(), epaisseur: Number(c.epaisseur) }));
}

/** Épaisseur totale (m) : somme des couches. */
export function epaisseurTotale(structure) {
  return Math.round(couchesDe(structure).reduce((s, c) => s + c.epaisseur, 0) * 1000) / 1000;
}

/** Quantités pour une surface en plan (m²) : [{ materiau, epaisseur, volume (m³) ou null, surface (m²) }]. */
export function quantitesStructure(structure, surfacePlan) {
  return couchesDe(structure).map((c) => ({ ...c, surface: surfacePlan, volume: c.epaisseur > 0 ? surfacePlan * c.epaisseur : null }));
}

/** Texte court : « 5 cm Enrobé · 5 cm Grave 0/16 · 40 cm Grave 0/45 · Géotextile ». */
export function texteStructure(structure) {
  return couchesDe(structure).map((c) => (c.epaisseur > 0 ? `${Math.round(c.epaisseur * 1000) / 10} cm ${c.materiau}` : c.materiau)).join(' · ');
}

/** Lit « 5 enrobé ; 5 0/16 ; 40 0/45 ; géotextile » (cm puis matériau, séparés par « ; ») en couches, ou null. */
export function lireCouches(texte) {
  const morceaux = String(texte ?? '').split(/[;\n]/).map((m) => m.trim()).filter(Boolean);
  if (!morceaux.length) return null;
  const couches = [];
  for (const m of morceaux) {
    const r = m.match(/^(\d+(?:[.,]\d+)?)\s*(?:cm)?\s+(.+)$/i);
    if (r) couches.push({ materiau: r[2].trim(), epaisseur: Math.round(Number(r[1].replace(',', '.')) * 10) / 1000 });
    else couches.push({ materiau: m, epaisseur: 0 });
  }
  return couches;
}

/** Surface en plan (m²) d'un contour fermé [{ est, nord }] (formule du lacet, valeur positive). */
export function surfaceDuContour(sommets) {
  let s = 0;
  const n = sommets?.length ?? 0;
  for (let i = 0; i < n; i++) {
    const a = sommets[i];
    const b = sommets[(i + 1) % n];
    s += a.est * b.nord - b.est * a.nord;
  }
  return Math.abs(s) / 2;
}

/**
 * Sur-largeur avant le talus (0.374.0) : bande plate de « largeur » m au niveau du bord, puis le talus de même pente.
 * Renvoie la « berme » attendue par talusPlateforme ({ hauteur: 0, largeur, p3 }), ou null sans sur-largeur.
 */
export function bermeDeSurLargeur(largeur, pentes) {
  return largeur > 0 && pentes ? { hauteur: 0, largeur, p3: pentes } : null;
}
