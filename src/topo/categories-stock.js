// 0.513.0 (n° 158, maquette « Lever un stock » validée le 10.12) : catégorie d'un stock, choisie en tuiles de couleur à sa
// création (Horizon A, B, C, Déblais, Fraisat, Grave, Autres, ou une nouvelle). Elle ne change plus ensuite (un stock = une
// catégorie). Les catégories ajoutées sont communes (listes partagées, Drive).

/** Catégories de départ : [nom, couleur]. */
export const CATEGORIES_STOCK_DEPART = [
  ['Horizon A', '#5b3a1e'],
  ['Horizon B', '#8a5a2b'],
  ['Horizon C', '#b98d55'],
  ['Déblais', '#6b7280'],
  ['Fraisat', '#111827'],
  ['Grave', '#7c746c'],
  ['Autres', '#7c3aed'],
];

/** Couleurs données tour à tour aux catégories ajoutées. */
const COULEURS_AJOUTEES = ['#0e7490', '#be185d', '#4d7c0f', '#c2410c', '#1d4ed8', '#a16207'];

/** Catégories proposées : celles de départ puis les ajoutées ([{ nom, couleur }]), sans doublon de nom. */
export function categoriesStock(ajoutees = []) {
  const liste = CATEGORIES_STOCK_DEPART.map(([nom, couleur]) => ({ nom, couleur }));
  for (const c of Array.isArray(ajoutees) ? ajoutees : []) {
    const nom = String(c?.nom ?? '').trim();
    if (nom && !liste.some((l) => l.nom.toLowerCase() === nom.toLowerCase())) liste.push({ nom, couleur: /^#[0-9a-f]{6}$/i.test(c.couleur ?? '') ? c.couleur : '#6b7280' });
  }
  return liste;
}

/**
 * Ajoute une catégorie (nom tapé) : renvoie { ajoutees (nouvelle liste des catégories ajoutées), categorie } ou { erreur }.
 * Elle reçoit la couleur suivante de COULEURS_AJOUTEES.
 */
export function ajouterCategorieStock(nom, ajoutees = []) {
  const n = String(nom ?? '').trim();
  if (!n) return { erreur: 'écris le nom de la catégorie' };
  if (n.length > 24) return { erreur: 'nom trop long (24 lettres au plus)' };
  if (categoriesStock(ajoutees).some((c) => c.nom.toLowerCase() === n.toLowerCase())) return { erreur: `« ${n} » existe déjà` };
  const categorie = { nom: n, couleur: COULEURS_AJOUTEES[ajoutees.length % COULEURS_AJOUTEES.length] };
  return { ajoutees: [...ajoutees, categorie], categorie };
}

/** Nom court d'un stock sur le plan et dans les bandeaux : « S1 · Horizon B » (ou « S1 » sans catégorie). */
export function titreStock(surface) {
  if (!surface?.numeroStock) return '';
  return surface.categorieStock?.nom ? `S${surface.numeroStock} · ${surface.categorieStock.nom}` : `S${surface.numeroStock}`;
}

/**
 * Contrôle du stock en cours (case « Contrôle » du 2e bandeau) : [{ ok, texte }]. Contour fermé dès 3 points ;
 * nombre de lignes et de points ; dernier refus (texte gardé dans surface.dernierRefus).
 */
export function controleStock(surface) {
  const n = surface?.contour?.length ?? 0;
  const lignes = (surface?.lignesRupture ?? []).filter((l) => l.noms.length > 0).length;
  const points = surface?.points?.length ?? 0;
  const lignesTexte = [];
  if (n >= 3) lignesTexte.push({ ok: true, texte: `Contour fermé · ${n} pts` });
  else lignesTexte.push({ ok: false, texte: `Contour : ${n} pt${n > 1 ? 's' : ''} (3 au moins)` });
  if (n >= 3) lignesTexte.push({ ok: true, texte: `${lignes} ligne${lignes > 1 ? 's' : ''} · ${points} point${points > 1 ? 's' : ''}` });
  if (surface?.dernierRefus) lignesTexte.push({ ok: false, texte: surface.dernierRefus });
  return lignesTexte;
}

/** Vrai si ce rôle peut être levé : Ligne et Point seulement quand le contour a 3 points (stock numéroté). */
export function roleStockPermis(surface, role) {
  return !surface?.numeroStock || role === 'contour' || (surface.contour?.length ?? 0) >= 3;
}
