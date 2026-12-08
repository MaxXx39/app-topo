// Implantation d'un point (onglet Terrain, mode Implanter › Point) : trouver le point voulu sur le
// plan en le touchant (« accroche »), puis guider jusqu'à lui et noter les écarts une fois dessus.
//
// Cinq façons d'accrocher (choisies par l'utilisateur, 22.10.2026) :
// - 'point'   : un point du projet (levé, importé ou « À implanter »), pas ceux du plan DXF ;
// - 'sommet'  : le sommet (ou l'extrémité) de ligne le plus proche du doigt, et les points du plan DXF ;
// - 'milieu'  : le milieu du segment de ligne touché ;
// - 'ligne'   : l'endroit de la ligne le plus proche du doigt (projection sur le segment) ;
// - 'centre'  : le centre du cercle touché (sur le cercle ou dedans) ;
// - 'croisement' (0.152.0, tous les modes) : le croisement de 2 lignes le plus proche du doigt, sans
//   altitude (demande du 07.11 : « aucune »).
// Coordonnées MN95 Est, Nord (m) ; altitude (m) ou null si inconnue (plan en 2D).

export const MODES_ACCROCHE = ['point', 'sommet', 'milieu', 'ligne', 'croisement', 'centre'];

/**
 * Cherche le point accroché près de "position" ({ est, nord }), à moins de "tolerance" m.
 * sources = {
 *   lignes:  [{ points: [{ est, nord, altitude }] , ferme }],   (traits des plans DXF)
 *   cercles: [{ est, nord, rayon }],
 *   points:  [{ est, nord, altitude, nom }],                    (mode 'point' : points du projet ;
 *                                                                 mode 'sommet' : points du plan DXF)
 * }
 * Renvoie { est, nord, altitude (ou null), mode, nom (pour un point existant) } ou null.
 */
export function accrocher(mode, position, tolerance, { lignes = [], cercles = [], points = [] }) {
  if (mode === 'centre') {
    let meilleur = null;
    for (const cercle of cercles) {
      const d = Math.hypot(position.est - cercle.est, position.nord - cercle.nord);
      // Dans le cercle, ou sur son bord à la tolérance près ; le plus proche du centre ou du bord.
      if (d > cercle.rayon + tolerance) continue;
      const proximite = Math.min(d, Math.abs(d - cercle.rayon));
      if (!meilleur || proximite < meilleur.proximite) meilleur = { proximite, cercle };
    }
    return meilleur ? { est: meilleur.cercle.est, nord: meilleur.cercle.nord, altitude: meilleur.cercle.altitude ?? null, mode } : null;
  }

  if (mode === 'sommet' || mode === 'point') {
    let meilleur = null;
    const essayer = (p, nom = null) => {
      const d = Math.hypot(position.est - p.est, position.nord - p.nord);
      if (d <= tolerance && (!meilleur || d < meilleur.d)) meilleur = { d, p, nom };
    };
    for (const point of points) essayer(point, point.nom ?? null);
    if (mode === 'sommet') for (const ligne of lignes) for (const sommet of ligne.points) essayer(sommet);
    return meilleur ? { est: meilleur.p.est, nord: meilleur.p.nord, altitude: meilleur.p.altitude ?? null, mode, nom: meilleur.nom } : null;
  }

  if (mode === 'croisement') {
    const trouve = croisementProche(position, tolerance, lignes);
    return trouve ? { est: trouve.est, nord: trouve.nord, altitude: null, mode } : null;
  }

  // 'milieu' et 'ligne' : le segment le plus proche du doigt.
  let meilleur = null;
  for (const ligne of lignes) {
    const sommets = ligne.points;
    const nombre = ligne.ferme ? sommets.length : sommets.length - 1;
    for (let i = 0; i < nombre; i++) {
      const a = sommets[i];
      const b = sommets[(i + 1) % sommets.length];
      const { d, t } = projeterSurSegment(position, a, b);
      if (d <= tolerance && (!meilleur || d < meilleur.d)) meilleur = { d, t, a, b };
    }
  }
  if (!meilleur) return null;
  const t = mode === 'milieu' ? 0.5 : meilleur.t;
  const { a, b } = meilleur;
  const altitude = a.altitude != null && b.altitude != null ? a.altitude + (b.altitude - a.altitude) * t : null;
  return { est: a.est + (b.est - a.est) * t, nord: a.nord + (b.nord - a.nord) * t, altitude, mode };
}

/**
 * Croisement de deux segments a-b et c-d (plan, Est / Nord) : { est, nord } ou null s'ils ne se
 * croisent pas (parallèles, ou croisement hors des segments).
 */
export function croisementSegments(a, b, c, d) {
  const rx = b.est - a.est;
  const ry = b.nord - a.nord;
  const sx = d.est - c.est;
  const sy = d.nord - c.nord;
  const det = rx * sy - ry * sx;
  if (Math.abs(det) < 1e-12) return null;
  const t = ((c.est - a.est) * sy - (c.nord - a.nord) * sx) / det;
  const u = ((c.est - a.est) * ry - (c.nord - a.nord) * rx) / det;
  const marge = 1e-9;
  if (t < -marge || t > 1 + marge || u < -marge || u > 1 + marge) return null;
  return { est: a.est + rx * t, nord: a.nord + ry * t };
}

/**
 * Croisement de 2 lignes le plus proche de "position", à moins de "tolerance" m (lignes : comme
 * accrocher). Deux segments qui se suivent dans la même ligne (ils se touchent à leur sommet) ne
 * comptent pas : c'est un sommet, pas un croisement. Renvoie { est, nord, d } ou null.
 */
export function croisementProche(position, tolerance, lignes = []) {
  // Segments près du doigt seulement (le croisement est à moins de "tolerance" du doigt).
  const proches = [];
  lignes.forEach((ligne, l) => {
    const sommets = ligne.points;
    const nombre = ligne.ferme ? sommets.length : sommets.length - 1;
    for (let i = 0; i < nombre; i++) {
      const a = sommets[i];
      const b = sommets[(i + 1) % sommets.length];
      if (projeterSurSegment(position, a, b).d <= tolerance) proches.push({ a, b, l, i, n: nombre, ferme: ligne.ferme });
    }
  });
  let meilleur = null;
  for (let j = 0; j < proches.length; j++) {
    for (let k = j + 1; k < proches.length; k++) {
      const s1 = proches[j];
      const s2 = proches[k];
      if (s1.l === s2.l) {
        const ecart = Math.abs(s1.i - s2.i);
        if (ecart === 1 || (s1.ferme && ecart === s1.n - 1)) continue; // segments voisins
      }
      const x = croisementSegments(s1.a, s1.b, s2.a, s2.b);
      if (!x) continue;
      const d = Math.hypot(x.est - position.est, x.nord - position.nord);
      if (d <= tolerance && (!meilleur || d < meilleur.d)) meilleur = { ...x, d };
    }
  }
  return meilleur;
}

/**
 * Implantation d'une ligne : le trait du plan DXF le plus proche du doigt (à moins de "tolerance"
 * m), en entier (une polyligne fermée revient à son premier sommet), et le n° du segment touché.
 * 0.469.0 : deux traits superposés (à 1 cm près, ex. un trait 2D posé sur un tuyau 3D) : celui dont
 * le segment touché a ses deux altitudes passe devant.
 * Renvoie { sommets: [{ est, nord, altitude }], segment, ligne (celle des lignes données) } ou null.
 */
export function accrocherTrait(position, tolerance, lignes = []) {
  const SUPERPOSES = 0.01;
  const en3D = (a, b) => a.altitude != null && b.altitude != null;
  let meilleur = null;
  for (const ligne of lignes) {
    const sommets = ligne.ferme && ligne.points.length >= 3 ? [...ligne.points, ligne.points[0]] : ligne.points;
    for (let i = 0; i + 1 < sommets.length; i++) {
      const { d } = projeterSurSegment(position, sommets[i], sommets[i + 1]);
      if (d > tolerance) continue;
      const z = en3D(sommets[i], sommets[i + 1]);
      const mieux = !meilleur
        || (Math.abs(d - meilleur.d) <= SUPERPOSES ? (z && !meilleur.z) || (z === meilleur.z && d < meilleur.d) : d < meilleur.d);
      if (mieux) meilleur = { d, z, sommets, segment: i, ligne };
    }
  }
  return meilleur ? { sommets: meilleur.sommets, segment: meilleur.segment, ligne: meilleur.ligne } : null;
}

/**
 * Projection d'un point sur le segment a-b : t (0 en a, 1 en b) et distance d (m) entre le point
 * et sa projection.
 */
export function projeterSurSegment(p, a, b) {
  const dx = b.est - a.est;
  const dy = b.nord - a.nord;
  const longueur2 = dx * dx + dy * dy;
  const t = longueur2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.est - a.est) * dx + (p.nord - a.nord) * dy) / longueur2));
  return { t, d: Math.hypot(p.est - (a.est + dx * t), p.nord - (a.nord + dy * t)) };
}

/**
 * Accroche « perpendiculaire » (0.162.0, Expert) : "depuis" est le point déjà posé ; on touche une ligne
 * (le segment le plus proche du doigt, à moins de "tolerance" m) et le nouveau point est le pied de la
 * perpendiculaire menée de "depuis" sur la droite de ce segment (la droite peut dépasser le segment).
 * Altitude : interpolée le long du segment si le pied tombe dessus et que ses deux bouts en ont une,
 * sinon null (jamais inventée). Renvoie { est, nord, altitude, distance (de depuis au pied) } ou null.
 */
export function piedPerpendiculaire(depuis, position, tolerance, lignes = []) {
  let meilleur = null;
  for (const ligne of lignes) {
    const sommets = ligne.ferme && ligne.points.length >= 3 ? [...ligne.points, ligne.points[0]] : ligne.points;
    for (let i = 0; i + 1 < sommets.length; i++) {
      const { d } = projeterSurSegment(position, sommets[i], sommets[i + 1]);
      if (d <= tolerance && (!meilleur || d < meilleur.d)) meilleur = { d, a: sommets[i], b: sommets[i + 1] };
    }
  }
  if (!meilleur) return null;
  const { a, b } = meilleur;
  const dx = b.est - a.est;
  const dy = b.nord - a.nord;
  const longueur2 = dx * dx + dy * dy;
  if (longueur2 === 0) return null;
  const t = ((depuis.est - a.est) * dx + (depuis.nord - a.nord) * dy) / longueur2;
  const est = a.est + dx * t;
  const nord = a.nord + dy * t;
  const altitude = t >= 0 && t <= 1 && a.altitude != null && b.altitude != null ? a.altitude + (b.altitude - a.altitude) * t : null;
  return { est, nord, altitude, distance: Math.hypot(depuis.est - est, depuis.nord - nord) };
}

/**
 * Ce qu'il reste à faire pour aller de la position à la cible (m) :
 * - nord, est : écarts sur la carte (positifs vers le nord, vers l'est) ;
 * - avance, droite : les mêmes dans la direction regardée (azimut en degrés depuis le nord, sens
 *   des aiguilles d'une montre) : avance > 0 devant, < 0 derrière ; droite > 0 à droite, < 0 à gauche ;
 *   null si l'orientation n'est pas connue ;
 * - distance : distance en plan ; direction : azimut de la cible vu de la position (°).
 */
export function guidage(position, cible, azimut = null) {
  const est = cible.est - position.est;
  const nord = cible.nord - position.nord;
  const distance = Math.hypot(est, nord);
  const direction = ((Math.atan2(est, nord) * 180) / Math.PI + 360) % 360;
  if (azimut == null) return { est, nord, distance, direction, avance: null, droite: null };
  const a = (azimut * Math.PI) / 180;
  return {
    est,
    nord,
    distance,
    direction,
    avance: est * Math.sin(a) + nord * Math.cos(a),
    droite: est * Math.cos(a) - nord * Math.sin(a),
  };
}

/**
 * Écarts d'une implantation : position mesurée − position voulue (m), comme dans un rapport
 * d'implantation : dEst, dNord, distance en plan, et dAltitude si l'altitude voulue est connue.
 */
export function ecartsImplantation(cible, mesure) {
  const dEst = mesure.est - cible.est;
  const dNord = mesure.nord - cible.nord;
  return {
    dEst,
    dNord,
    distance: Math.hypot(dEst, dNord),
    dAltitude: cible.altitude != null && mesure.altitude != null ? mesure.altitude - cible.altitude : null,
  };
}

/**
 * Couleur de la distance qui reste jusqu'au point (m) : vert clair jusqu'à 2 cm, jaune orangé
 * jusqu'à 5 cm, sinon bleu nuit (encore loin). Renvoie 'vert-clair', 'jaune-orange' ou 'loin'.
 */
export function classeDistance(distance) {
  const valeur = Math.round(distance * 10000) / 10000;
  if (valeur <= 0.02) return 'vert-clair';
  if (valeur <= 0.05) return 'jaune-orange';
  return 'loin';
}

// Cibles affichées près du point (choix de l'utilisateur, 22.10.2026) : en dessous de 2 m, une
// cible dont le centre est le point ; elle « zoome » en dessous de 1 m, puis de 20 cm.
// [distance où elle commence (m), rayons des cercles (m), du plus grand au plus petit].
export const CIBLES = [
  // 0.189.2 (cible validée le 10.11) : 2 m sans cercle intermédiaire, 1 m avec 50 cm, 20 cm avec 15, 10 et 5 cm ;
  // la pastille centrale de 2 cm est dessinée à part (toujours pleine et plus foncée).
  { jusqua: 2, cercles: [2] },
  { jusqua: 1, cercles: [1, 0.5] },
  { jusqua: 0.2, cercles: [0.2, 0.15, 0.1, 0.05] },
];
// Marge pour ne pas passer sans cesse d'une cible à l'autre quand on est juste à la limite (5 %).
const MARGE_CIBLE = 0.05;

/**
 * Cible à montrer pour une distance au point (m) : 0 = pas de cible (2 m ou plus), 1, 2 ou 3 =
 * numéro dans CIBLES. "precedente" (numéro affiché juste avant) évite de changer de cible tant
 * qu'on ne dépasse pas la limite de plus de 5 %.
 */
export function cibleSelonDistance(distance, precedente = 0) {
  let numero = 0;
  CIBLES.forEach((cible, i) => {
    if (distance < cible.jusqua) numero = i + 1;
  });
  if (numero === precedente) return numero;
  // Changement : seulement si on est bien entré dans la nouvelle zone (ou bien sorti de l'ancienne).
  if (numero > precedente) {
    const limite = CIBLES[numero - 1].jusqua;
    return distance < limite * (1 - MARGE_CIBLE) ? numero : precedente;
  }
  const limiteAncienne = CIBLES[precedente - 1].jusqua;
  return distance >= limiteAncienne * (1 + MARGE_CIBLE) ? numero : precedente;
}

// Couleur du rond de la canne dans la cible (choix de l'utilisateur, 22.10.2026) : rouge à plus
// de 1 m, orange de 1 m à 20 cm, puis de l'orange au vert peu à peu jusqu'à 3 cm, vert en dessous.
const ROUGE_CANNE = [220, 38, 38];
const ORANGE_CANNE = [249, 115, 22];
const VERT_CANNE = [22, 163, 74];

/** Couleur (« rgb(…) ») du rond de la canne selon la distance qui reste jusqu'au point (m). */
export function couleurCanne(distance) {
  const ecrire = (rvb) => `rgb(${rvb.map((v) => Math.round(v)).join(', ')})`;
  if (distance > 1) return ecrire(ROUGE_CANNE);
  if (distance > 0.2) return ecrire(ORANGE_CANNE);
  if (distance <= 0.03) return ecrire(VERT_CANNE);
  // Entre 20 cm (orange) et 3 cm (vert) : mélange proportionnel.
  const t = (0.2 - distance) / (0.2 - 0.03);
  return ecrire(ORANGE_CANNE.map((v, i) => v + (VERT_CANNE[i] - v) * t));
}

/**
 * Écarts à montrer selon le guidage choisi :
 * - 'rx2' : « avance / recule », « droite / gauche » selon la direction regardée (cap du RX2, ou
 *   sens de la marche ; sans orientation : comme 'nseo') ;
 * - 'nseo' : nord / sud, est / ouest (on se tourne vers le nord : devant = nord, derrière = sud).
 * Renvoie { haut, droite } (m) : ce qui est devant / en haut de la cible (> 0) et à droite (> 0),
 * et nordEnHaut (vrai si la cible et la flèche sont orientées nord en haut).
 */
export function ecartsGuidage(g, mode) {
  if (mode === 'rx2' && g.avance != null) return { haut: g.avance, droite: g.droite, nordEnHaut: false };
  return { haut: g.nord, droite: g.est, nordEnHaut: true };
}

/** Nom proposé pour un nouveau point à implanter : I-1, I-2… (le plus grand du projet + 1). */
export function nomPointAImplanter(points) {
  let plusGrand = 0;
  for (const { nom } of points) {
    const trouve = /^I-(\d+)$/.exec(nom);
    if (trouve) plusGrand = Math.max(plusGrand, Number(trouve[1]));
  }
  return `I-${plusGrand + 1}`;
}

/**
 * Traits, cercles et points des plans DXF (calques visibles seulement) près de "position", à moins
 * de "rayon" m, en coordonnées MN95, prêts pour accrocher() (voir topo/dxf-plan.js pour le format).
 * Une altitude 0 veut dire « pas d'altitude » (plan en 2D).
 */
export function sourcesDesPlans(plans, position, rayon) {
  const lignes = [];
  const cercles = [];
  const points = [];
  const altitude = (z) => (z ? z : null);
  for (const plan of plans) {
    // Plan caché (œil fermé) : on n'y accroche rien.
    if (!plan.contenu || plan.visible === false) continue;
    const { est: e0, nord: n0 } = plan.origine;
    const visible = (objet) => plan.calques[objet.c]?.visible !== false;
    // Zone touchée, dans le repère du plan.
    const x = position.est - e0;
    const y = position.nord - n0;
    const pres = (xMin, yMin, xMax, yMax) => xMin <= x + rayon && xMax >= x - rayon && yMin <= y + rayon && yMax >= y - rayon;
    for (const trait of plan.contenu.traits ?? []) {
      if (!visible(trait)) continue;
      const p = trait.p;
      let xMin = Infinity;
      let yMin = Infinity;
      let xMax = -Infinity;
      let yMax = -Infinity;
      for (let i = 0; i < p.length; i += 2) {
        if (p[i] < xMin) xMin = p[i];
        if (p[i] > xMax) xMax = p[i];
        if (p[i + 1] < yMin) yMin = p[i + 1];
        if (p[i + 1] > yMax) yMax = p[i + 1];
      }
      if (!pres(xMin, yMin, xMax, yMax)) continue;
      const sommets = [];
      for (let i = 0; i < p.length; i += 2) sommets.push({ est: e0 + p[i], nord: n0 + p[i + 1], altitude: altitude(trait.z?.[i / 2]) });
      lignes.push({ points: sommets, ferme: Boolean(trait.f), calque: plan.calques[trait.c]?.nom ?? null });
    }
    for (const cercle of plan.contenu.cercles ?? []) {
      if (!visible(cercle) || !pres(cercle.x - cercle.r, cercle.y - cercle.r, cercle.x + cercle.r, cercle.y + cercle.r)) continue;
      cercles.push({ est: e0 + cercle.x, nord: n0 + cercle.y, rayon: cercle.r });
    }
    for (const point of plan.contenu.points ?? []) {
      if (!visible(point) || !pres(point.x, point.y, point.x, point.y)) continue;
      points.push({ est: e0 + point.x, nord: n0 + point.y, altitude: altitude(point.z) });
    }
  }
  return { lignes, cercles, points };
}

/**
 * Lignes CSV (point-virgule, comme les autres exports) des implantations enregistrées :
 * nom, position voulue, position mesurée, écarts (m, 3 décimales), date ; pour une ligne, aussi
 * l'abscisse et le décalage (m) ; pour un talus (entrée en terre), aussi le talus (« 3/2 haut droite »).
 */
export function csvImplantations(implantations) {
  const n = (valeur) => (valeur == null ? '' : valeur.toFixed(3));
  const texte = (valeur) => (/[;"\r\n]/.test(valeur) ? `"${valeur.replaceAll('"', '""')}"` : valeur);
  const lignes = ['Nom;Est voulu;Nord voulu;Altitude voulue;Est mesuré;Nord mesuré;Altitude mesurée;dEst;dNord;Distance;dAltitude;Date;Abscisse;Décalage;Talus'];
  for (const { nom, cible, mesure, ecarts, le, ligne, talus } of implantations) {
    // Ligne : abscisse (depuis le début) et décalage (+ à droite) en plus ; vides pour un point.
    lignes.push([texte(nom ?? ''), n(cible.est), n(cible.nord), n(cible.altitude), n(mesure.est), n(mesure.nord), n(mesure.altitude), n(ecarts.dEst), n(ecarts.dNord), n(ecarts.distance), n(ecarts.dAltitude), le ?? '', n(ligne?.abscisse), n(ligne?.decalage), texte(talus?.texte ?? '')].join(';'));
  }
  return `${lignes.join('\r\n')}\r\n`;
}
