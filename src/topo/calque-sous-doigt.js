// Calque d'un plan DXF touché au doigt (0.222.0, demande du 12.11) : quel élément (trait, cercle, texte, point) est le plus près du
// toucher, et sur quel calque il se trouve. Sert à masquer un calque en le touchant sur le plan. Coordonnées MN95, m.
// Les plans sont ceux de plan.contenu (voir topo/dxf-plan.js) : coordonnées rangées par rapport à plan.origine.
// 0.225.0 : l'élément touché est aussi rendu avec sa forme (en MN95) et une clé unique, pour le montrer en orange
// pendant le choix « Geler / Isoler » (plusieurs éléments).

/** Distance (m) d'un point (px, py) à un segment (ax, ay)-(bx, by). */
function distanceSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const carre = dx * dx + dy * dy;
  const t = carre === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / carre));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

// 0.478.0 (n° 149, survol à la souris) : boîte englobante de chaque trait, calculée une fois : les traits loin du curseur
// sont sautés sans calcul de distance.
const boites = new WeakMap();
function horsBoite(trait, x, y, rayon) {
  let b = boites.get(trait);
  if (!b || b.p !== trait.p) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i + 1 < trait.p.length; i += 2) {
      x0 = Math.min(x0, trait.p[i]); x1 = Math.max(x1, trait.p[i]);
      y0 = Math.min(y0, trait.p[i + 1]); y1 = Math.max(y1, trait.p[i + 1]);
    }
    b = { p: trait.p, x0, y0, x1, y1 };
    boites.set(trait, b);
  }
  return x < b.x0 - rayon || x > b.x1 + rayon || y < b.y0 - rayon || y > b.y1 + rayon;
}

/**
 * Élément de plan le plus proche de position { est, nord } (à moins de rayon m), parmi les calques visibles des plans visibles.
 * Renvoie { planId, planNom, calque (n° dans plan.calques), calqueNom, distance, cle, forme } ou null.
 * forme (MN95) : { type: 'trait', pts: [{est, nord}…], ferme } | { type: 'cercle', est, nord, r } | { type: 'texte' | 'point', est, nord }.
 * cle : identifie l'élément (plan, sorte, rang) pour le retrouver au second toucher.
 */
export function calqueSousLeDoigt(plans, position, rayon) {
  return calquesSousLeDoigt(plans, position, rayon)[0] ?? null;
}

/**
 * 0.477.0 (n° 149) : tous les calques touchés (à moins de rayon m) : pour chaque calque de chaque plan, son élément le plus proche ;
 * du plus proche au plus loin. Mêmes champs que calqueSousLeDoigt.
 */
export function calquesSousLeDoigt(plans, position, rayon) {
  const parCalque = new Map(); // « plan|n° de calque » → meilleur élément
  const essayer = (plan, objet, distance, cle, forme) => {
    if (distance > rayon) return;
    const k = `${plan.id}|${objet.c}`;
    const deja = parCalque.get(k);
    if (deja && distance >= deja.distance) return;
    parCalque.set(k, { planId: plan.id, planNom: plan.nom, calque: objet.c, calqueNom: plan.calques?.[objet.c]?.nom ?? '', distance, cle: `${plan.id}|${cle}`, forme: forme(plan) });
  };
  for (const plan of plans) {
    if (!plan.contenu || !plan.origine || plan.visible === false) continue;
    const x = position.est - plan.origine.est;
    const y = position.nord - plan.origine.nord;
    const visible = (objet) => plan.calques?.[objet.c]?.visible !== false;
    const enMn95 = (px, py) => ({ est: px + plan.origine.est, nord: py + plan.origine.nord });
    (plan.contenu.traits ?? []).forEach((trait, rang) => {
      if (!visible(trait) || horsBoite(trait, x, y, rayon)) return;
      const p = trait.p;
      let plusProche = Infinity;
      for (let i = 0; i + 3 < p.length; i += 2) plusProche = Math.min(plusProche, distanceSegment(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]));
      if (trait.f && p.length >= 6) plusProche = Math.min(plusProche, distanceSegment(x, y, p[p.length - 2], p[p.length - 1], p[0], p[1]));
      if (p.length === 2) plusProche = Math.hypot(x - p[0], y - p[1]);
      essayer(plan, trait, plusProche, `t${rang}`, () => {
        const pts = [];
        for (let i = 0; i + 1 < p.length; i += 2) pts.push(enMn95(p[i], p[i + 1]));
        return { type: 'trait', pts, ferme: Boolean(trait.f) };
      });
    });
    (plan.contenu.cercles ?? []).forEach((cercle, rang) => {
      if (visible(cercle)) essayer(plan, cercle, Math.abs(Math.hypot(x - cercle.x, y - cercle.y) - cercle.r), `c${rang}`, () => ({ type: 'cercle', ...enMn95(cercle.x, cercle.y), r: cercle.r }));
    });
    (plan.contenu.textes ?? []).forEach((texte, rang) => {
      if (visible(texte)) essayer(plan, texte, Math.hypot(x - texte.x, y - texte.y), `x${rang}`, () => ({ type: 'texte', ...enMn95(texte.x, texte.y) }));
    });
    (plan.contenu.points ?? []).forEach((point, rang) => {
      if (visible(point)) essayer(plan, point, Math.hypot(x - point.x, y - point.y), `p${rang}`, () => ({ type: 'point', ...enMn95(point.x, point.y) }));
    });
  }
  return [...parCalque.values()].sort((u, v) => u.distance - v.distance);
}

/**
 * Applique « Geler » (cacher les calques choisis) ou « Isoler » (ne garder que les calques choisis) sur les plans du projet.
 * choisis : éléments renvoyés par calqueSousLeDoigt. Renvoie le nombre de calques cachés.
 */
export function appliquerGelIsolement(plansDuProjet, choisis, mode) {
  const gardes = new Set(choisis.map((e) => `${e.planId}|${e.calque}`));
  let caches = 0;
  for (const plan of plansDuProjet) {
    (plan.calques ?? []).forEach((calque, numero) => {
      const choisi = gardes.has(`${plan.id}|${numero}`);
      const doitCacher = mode === 'geler' ? choisi : !choisi;
      if (doitCacher && calque.visible !== false) {
        calque.visible = false;
        caches += 1;
      }
    });
  }
  return caches;
}

/** « Tout réafficher » : tous les calques de tous les plans redeviennent visibles. Renvoie le nombre de calques remis. */
export function reafficherTousLesCalques(plansDuProjet) {
  let remis = 0;
  for (const plan of plansDuProjet) {
    for (const calque of plan.calques ?? []) {
      if (calque.visible === false) {
        calque.visible = true;
        remis += 1;
      }
    }
  }
  return remis;
}

/**
 * Toutes les lignes d'un calque d'un plan (0.266.0, Réseaux « Par calque ») : [[{ est, nord, altitude }]] en MN95 (m).
 * altitude = Z du DXF 3D, ou null s'il n'y en a pas (Z à 0 = pas d'altitude). Une ligne fermée revient à son début.
 */
export function lignesDuCalque(plan, numeroCalque) {
  const lignes = [];
  if (!plan?.contenu || !plan.origine) return lignes;
  for (const trait of plan.contenu.traits ?? []) {
    if (trait.c !== numeroCalque || trait.p.length < 4) continue;
    const points = [];
    for (let i = 0; i + 1 < trait.p.length; i += 2) {
      const z = trait.z?.[i / 2];
      points.push({ est: plan.origine.est + trait.p[i], nord: plan.origine.nord + trait.p[i + 1], altitude: typeof z === 'number' && Math.abs(z) > 1e-9 ? z : null });
    }
    if (trait.f) points.push({ ...points[0] });
    lignes.push(points);
  }
  return lignes;
}
