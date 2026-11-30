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
    .map((c) => ({ materiau: String(c.materiau).trim(), epaisseur: Number(c.epaisseur), ...(/^#[0-9a-f]{6}$/i.test(c.couleur ?? '') ? { couleur: c.couleur } : {}) }));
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

// 0.377.0 (demande du 30.11) : couleur de chaque matériau (schéma de principe, coupes) : celle choisie dans la bibliothèque,
// sinon une couleur connue d'après le nom, sinon une couleur tirée du nom (toujours la même pour un même nom).
const COULEURS_MATERIAUX = [
  [/enrob|bitum|asphalt/i, '#374151'], [/b[ée]ton/i, '#9ca3af'], [/g[ée]otext/i, '#16a34a'], [/0\/16|0\/22|0\/32/i, '#d6b98c'],
  [/0\/45|0\/63|grave|tout-venant|gravier/i, '#b08d57'], [/sable/i, '#fde68a'], [/terre|v[ée]g[ée]tal|humus/i, '#78350f'], [/pav[ée]|dall/i, '#a8a29e'],
];
const PALETTE_MATERIAUX = ['#0891b2', '#7c3aed', '#db2777', '#ea580c', '#65a30d', '#4338ca'];
export function couleurMateriau(couche) {
  if (/^#[0-9a-f]{6}$/i.test(couche?.couleur ?? '')) return couche.couleur;
  const nom = String(couche?.materiau ?? '');
  const connue = COULEURS_MATERIAUX.find(([r]) => r.test(nom));
  if (connue) return connue[1];
  let h = 0;
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE_MATERIAUX[h % PALETTE_MATERIAUX.length];
}

/**
 * Schéma de principe d'une structure (SVG, texte) : une bande par couche, de haut en bas, hauteur selon l'épaisseur
 * (au moins 9 px ; une couche de 0 cm = trait), avec « 5 cm Enrobé » à droite ; sous la dernière : « fond de forme ».
 */
export function svgSchemaStructure(structure, largeur = 300) {
  const couches = couchesDe(structure);
  if (!couches.length) return '';
  const total = couches.reduce((t, c) => t + c.epaisseur, 0) || 1;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let y = 4;
  const morceaux = [];
  for (const c of couches) {
    const h = c.epaisseur > 0 ? Math.max(14, (c.epaisseur / total) * 110) : 12;
    const coul = couleurMateriau(c);
    morceaux.push(c.epaisseur > 0
      ? `<rect x="4" y="${y.toFixed(1)}" width="120" height="${h.toFixed(1)}" fill="${coul}" stroke="#1b2b36" stroke-width="0.6"/>`
      : `<line x1="4" y1="${(y + 1.5).toFixed(1)}" x2="124" y2="${(y + 1.5).toFixed(1)}" stroke="${coul}" stroke-width="2.5" stroke-dasharray="5 3"/>`);
    morceaux.push(`<text x="132" y="${(y + h / 2 + 3.5).toFixed(1)}" font-size="10" fill="#1b2b36">${esc(c.epaisseur > 0 ? `${Math.round(c.epaisseur * 1000) / 10} cm ${c.materiau}` : c.materiau)}</text>`);
    y += h;
  }
  morceaux.push(`<text x="4" y="${(y + 12).toFixed(1)}" font-size="9" fill="#5f6d77">fond de forme (−${(Math.round(total * 1000) / 1000).toFixed(3)} m)</text>`);
  return `<svg class="schema-structure" viewBox="0 0 ${largeur} ${(y + 18).toFixed(0)}" width="100%" role="img" aria-label="Schéma de la structure">${morceaux.join('')}</svg>`;
}
