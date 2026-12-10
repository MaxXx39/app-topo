// Forme des points sur le plan, choisie par libellé (0.97.0, demande du 29.10.2026, réglée en
// Expert dans « Libellés des points ») : rond, carré, triangle pointe en haut ou en bas (pleins ou vides), croix, croix
// tournée à 45°, étoile, losange. '' = rond plein (la forme habituelle).
// 0.206.0 (demande du 11.11) : le triangle vide pointe en haut est réservé aux points de contrôle (avec un x dedans) ;
// le triangle vide pointe en bas n'est plus proposé. Les anciens libellés qui les gardent les montrent encore.
// Annotation : une bulle (rectangle à bord arrondi avec une encoche), forme « bulle ».

// [clé, symbole, nom] dans l'ordre de la liste de choix. 0.207.0 : la liste montre le nom, et un aperçu
// dessiné (même style que le plan) s'affiche à côté ; le symbole texte ne sert plus.
export const FORMES = [
  ['', '●', 'Rond plein'],
  ['rond-vide', '○', 'Rond vide'],
  ['carre', '■', 'Carré plein'],
  ['carre-vide', '□', 'Carré vide'],
  ['triangle', '▲', 'Triangle pointe en haut'],
  ['triangle-bas', '▼', 'Triangle pointe en bas'],
  ['losange', '◆', 'Losange plein'],
  ['losange-vide', '◇', 'Losange vide'],
  ['croix', '✚', 'Croix'],
  ['croix-45', '✖', 'Croix tournée'],
  ['etoile', '★', 'Étoile'],
  ['grille', '▥', 'Grille (carré rayé)'], // 0.497.0 (n° 168) : grilles et caniveaux à grille
  ['arbre', '♣', 'Arbre'], // 0.500.0 (n° 172) ; 0.511.0 : couronne festonnée, sans tronc
  // 0.511.0 (demande du 10.12) : logos de Bordure, Caniveau, Angle de bâtiment, Borne et Pavé.
  ['bordure', '▙', 'Bordure (en coupe)'],
  ['double-trait', '═', 'Double trait'],
  ['maison', '⌂', 'Maison'],
  ['double-rond', '◎', 'Double rond'],
  ['rectangle', '▬', 'Rectangle'],
];

/** Vrai si la forme se dessine en trait seulement (vide, croix, bulle). */
export function formeEnTrait(forme) {
  return /-vide$/.test(forme ?? '') || ['croix', 'croix-45', 'bulle', 'grille', 'double-trait', 'double-rond'].includes(forme);
}

/** Vrai pour une forme vide (contour seul, sans croix) : elle reçoit un petit point léger au centre (0.207.0). */
export function formeVide(forme) {
  return /-vide$/.test(forme ?? '') || forme === 'bulle';
}

/** Rayon du petit point léger au centre d'une forme vide : 30 % de r, 1,2 px au moins. */
export function rayonPointLeger(r) {
  return Math.max(1.2, r * 0.3);
}

/** Centre du point léger d'une forme vide en (x, y), ou null si la forme n'est pas vide. La bulle : au-dessus du milieu. */
export function centrePointLeger(forme, x, y, r) {
  if (!formeVide(forme)) return null;
  return forme === 'bulle' ? { x, y: y - 0.2 * r } : { x, y };
}

/**
 * Marque au centre d'un point selon son type (0.212.0, demande du 12.11) : levé = rond noir, importé = carré noir,
 * dessiné = losange noir, contrôle = triangle rouge ; annoté = rien. Même taille que l'ancien point léger (rayonPointLeger).
 */
export const MARQUES_CENTRE = { leve: 'rond', import: 'carre', dessin: 'losange', controle: 'triangle' };

/**
 * Marque du centre pour un point de ce type, centrée en (x, y) ; r = rayon des formes (pixels).
 * Renvoie { type, forme ('rond', 'carre', 'losange', 'triangle'), x, y, r (rayon du rond), chemin (tracé SVG ; null pour le rond),
 * couleur } ou null (annoté ou type inconnu : rien).
 */
export function marqueCentre(type, x, y, r) {
  const forme = MARQUES_CENTRE[type];
  if (!forme) return null;
  const rp = rayonPointLeger(r);
  const f = (v) => v.toFixed(1);
  const polygone = (sommets) => `M${sommets.map(([px, py]) => `${f(px)} ${f(py)}`).join('L')}Z`;
  let chemin = null;
  if (forme === 'carre') chemin = polygone([[x - rp, y - rp], [x + rp, y - rp], [x + rp, y + rp], [x - rp, y + rp]]);
  else if (forme === 'losange') chemin = polygone([[x, y - rp * 1.4], [x + rp * 1.4, y], [x, y + rp * 1.4], [x - rp * 1.4, y]]);
  else if (forme === 'triangle') chemin = polygone([[x, y - rp * 1.4], [x + rp * 1.3, y + rp * 0.9], [x - rp * 1.3, y + rp * 0.9]]);
  return { type, forme, x, y, r: rp, chemin, couleur: type === 'controle' ? '#dc2626' : '#000000' };
}

/**
 * Tracé SVG (attribut d) d'une forme centrée en (x, y), de « rayon » r (pixels). Le rond n'a pas de
 * tracé ici (cercle SVG) : renvoie null pour '' et 'rond-vide'.
 */
export function cheminForme(forme, x, y, r) {
  const f = (v) => v.toFixed(1);
  const polygone = (sommets) => `M${sommets.map(([px, py]) => `${f(px)} ${f(py)}`).join('L')}Z`;
  switch (String(forme ?? '').replace(/-vide$/, '')) {
    case 'carre':
      return polygone([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]);
    case 'triangle':
      return polygone([[x, y - r * 1.2], [x + r * 1.1, y + r * 0.8], [x - r * 1.1, y + r * 0.8]]);
    case 'triangle-bas':
      return polygone([[x, y + r * 1.2], [x + r * 1.1, y - r * 0.8], [x - r * 1.1, y - r * 0.8]]);
    case 'losange':
      return polygone([[x, y - r * 1.3], [x + r * 1.3, y], [x, y + r * 1.3], [x - r * 1.3, y]]);
    case 'bulle': {
      // Bulle d'annotation (0.206.0) : rectangle à bord arrondi (rayon 0,5 r) avec une encoche (la pointe)
      // vers le bas à gauche. Largeur 2,8 r, de y - 1,1 r à y + 0,7 r ; la pointe descend jusqu'à y + 1,5 r.
      const g = x - 1.4 * r, d = x + 1.4 * r, h = y - 1.1 * r, b = y + 0.7 * r, k = 0.5 * r;
      return [
        `M${f(g + k)} ${f(h)}`,
        `L${f(d - k)} ${f(h)}Q${f(d)} ${f(h)} ${f(d)} ${f(h + k)}`,
        `L${f(d)} ${f(b - k)}Q${f(d)} ${f(b)} ${f(d - k)} ${f(b)}`,
        `L${f(x - 0.1 * r)} ${f(b)}L${f(x - 0.8 * r)} ${f(y + 1.5 * r)}L${f(x - 0.7 * r)} ${f(b)}`,
        `L${f(g + k)} ${f(b)}Q${f(g)} ${f(b)} ${f(g)} ${f(b - k)}`,
        `L${f(g)} ${f(h + k)}Q${f(g)} ${f(h)} ${f(g + k)} ${f(h)}Z`,
      ].join('');
    }
    case 'grille': {
      // Carré rayé (0.497.0) : le contour du carré et 3 barreaux verticaux, comme une grille de route.
      const barreaux = [-0.5, 0, 0.5].map((k) => `M${f(x + k * r)} ${f(y - r)}L${f(x + k * r)} ${f(y + r)}`).join('');
      return `${polygone([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]])}${barreaux}`;
    }
    case 'arbre': {
      // Arbre (0.511.0, demande du 10.12 : sans le tronc) : une couronne festonnée (8 arrondis), centrée sur le point.
      const n = 8;
      const pt = (i) => [x + r * 1.1 * Math.cos((i * 2 * Math.PI) / n - Math.PI / 2), y + r * 1.1 * Math.sin((i * 2 * Math.PI) / n - Math.PI / 2)];
      const corde = 2 * r * 1.1 * Math.sin(Math.PI / n);
      let d = `M${f(pt(0)[0])} ${f(pt(0)[1])}`;
      for (let i = 1; i <= n; i++) d += `A${f(corde * 0.62)} ${f(corde * 0.62)} 0 0 1 ${f(pt(i)[0])} ${f(pt(i)[1])}`;
      return `${d}Z`;
    }
    case 'bordure':
      // Bordure vue en coupe (0.511.0) : dos droit, face avant avec le chanfrein en haut à gauche.
      return polygone([[x - 0.75 * r, y + 1.1 * r], [x + 0.75 * r, y + 1.1 * r], [x + 0.75 * r, y - 1.1 * r], [x - 0.2 * r, y - 1.1 * r], [x - 0.75 * r, y - 0.5 * r]]);
    case 'double-trait':
      // Caniveau (0.511.0) : deux traits parallèles.
      return `M${f(x - 1.3 * r)} ${f(y - 0.5 * r)}L${f(x + 1.3 * r)} ${f(y - 0.5 * r)}M${f(x - 1.3 * r)} ${f(y + 0.5 * r)}L${f(x + 1.3 * r)} ${f(y + 0.5 * r)}`;
    case 'maison':
      // Angle de bâtiment (0.511.0) : une petite maison (murs et toit).
      return polygone([[x - r, y + r], [x + r, y + r], [x + r, y - 0.15 * r], [x, y - 1.2 * r], [x - r, y - 0.15 * r]]);
    case 'double-rond': {
      // Borne (0.511.0) : deux ronds l'un dans l'autre, pour ne pas la confondre avec la chambre.
      const rond = (R) => `M${f(x - R)} ${f(y)}A${f(R)} ${f(R)} 0 1 0 ${f(x + R)} ${f(y)}A${f(R)} ${f(R)} 0 1 0 ${f(x - R)} ${f(y)}Z`;
      return `${rond(1.15 * r)}${rond(0.55 * r)}`;
    }
    case 'rectangle':
      // Pavé (0.511.0) : un rectangle couché.
      return polygone([[x - 1.3 * r, y - 0.7 * r], [x + 1.3 * r, y - 0.7 * r], [x + 1.3 * r, y + 0.7 * r], [x - 1.3 * r, y + 0.7 * r]]);
    case 'croix':
      return `M${f(x - r * 1.3)} ${f(y)}L${f(x + r * 1.3)} ${f(y)}M${f(x)} ${f(y - r * 1.3)}L${f(x)} ${f(y + r * 1.3)}`;
    case 'croix-45':
      return `M${f(x - r)} ${f(y - r)}L${f(x + r)} ${f(y + r)}M${f(x - r)} ${f(y + r)}L${f(x + r)} ${f(y - r)}`;
    case 'etoile': {
      const sommets = [];
      for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        const rayon = i % 2 === 0 ? r * 1.5 : r * 0.65;
        sommets.push([x + rayon * Math.cos(angle), y + rayon * Math.sin(angle)]);
      }
      return polygone(sommets);
    }
    default:
      return null;
  }
}

/**
 * Point de contrôle (0.207.0) : triangle vide pointe en haut, avec un petit point léger au centre du triangle
 * (plus de x). Le contrôle est 1,5 fois plus gros que les autres formes : r est déjà la taille voulue.
 * Renvoie { triangle (tracé en trait), point ({x, y}), rayonPoint (rayon du point léger) }.
 */
export function cheminControle(x, y, r) {
  return {
    triangle: cheminForme('triangle', x, y, r),
    point: { x, y: y + 0.133 * r }, // centre du triangle (à peu près le centre de gravité)
    rayonPoint: rayonPointLeger(r),
  };
}

/**
 * Aperçu dessiné d'une forme (0.207.0), même style que le plan : liseré noir, ombre légère, point léger dans
 * les formes vides. Prend la couleur du texte (currentColor) : à mettre dans une balise qui a la couleur voulue.
 */
export function apercuForme(forme) {
  const r = 6;
  const trace = cheminForme(forme ?? '', 12, 12, r);
  const vide = formeEnTrait(forme);
  let corps;
  if (trace === null) {
    // Rond : cercle (plein, ou vide avec liseré).
    corps = vide
      ? `<circle cx="12" cy="12" r="${r}" class="apercu-liseret" /><circle cx="12" cy="12" r="${r}" class="apercu-vide" />`
      : `<circle cx="12" cy="12" r="${r}" class="apercu-plein" />`;
  } else {
    corps = vide
      ? `<path d="${trace}" class="apercu-liseret" /><path d="${trace}" class="apercu-vide" />`
      : `<path d="${trace}" class="apercu-plein" />`;
  }
  const centre = centrePointLeger(forme ?? '', 12, 12, r);
  if (centre) corps += `<circle cx="${centre.x}" cy="${centre.y}" r="${rayonPointLeger(r)}" class="apercu-point" />`;
  return `<span class="apercu-forme" aria-hidden="true"><svg viewBox="0 0 24 24">${corps}</svg></span>`;
}

/** Aperçu d'une forme pour les listes de choix et les boutons (0.207.0 : remplace le symbole texte). */
export function symboleDeForme(forme) {
  return apercuForme(forme ?? '');
}
