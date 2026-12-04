// Implanter le plan de chantier (0.394.0, demande du 24.11 précisée le 02.12, Intermédiaire) : les éléments d'un plan de
// chantier montré sur le plan (menu Plan › Plans de chantier, dans la phase choisie) deviennent un « plan » où l'on peut
// accrocher, comme un plan DXF : Implanter › Point, Ligne (et l'abscisse) marchent alors dessus.
//  - zone, ligne, piste, flèche : leur tracé (traits ; sommets, milieux, « sur ligne ») ; rond : un cercle (centre, bord) ;
//  - bloc posé (symbole, grue) : le contour de sa boîte (pour une grue : son châssis) et ses points de prise
//    (4 coins, milieux des côtés, centre, ou les points donnés par le bloc), les mêmes que les petits ronds de l'appli ;
//  - textes, cotations, lignes de construction : rien.
// Coordonnées MN95 (m), sans altitude (un plan de chantier n'en a pas : implantation en plan seulement).
import { estPose } from './plan-chantier.js';
import { coinsSymbole } from './symboles.js';
import { pointsDePrise } from './prise-bloc.js';
import { lignesChassisGrue } from './grue-accroches.js';

const plat = (points) => points.flatMap(([x, y]) => [x, y]);

/**
 * Plan « accrochable » (même forme qu'un plan DXF lu : origine, calques, contenu { traits, cercles, points }) fait des
 * éléments « objets » d'un plan de chantier. symboleDe(o) : symbole de la bibliothèque d'un bloc posé (ou null).
 * Renvoie null s'il n'y a rien où accrocher.
 */
export function planAccrochableDuChantier(pc, objets, symboleDe = () => null) {
  const traits = [];
  const cercles = [];
  const points = [];
  for (const o of objets ?? []) {
    if (o.type === 'zone' && o.cercle) {
      cercles.push({ x: o.cercle.centre[0], y: o.cercle.centre[1], r: o.cercle.rayon, c: 0 });
      points.push({ x: o.cercle.centre[0], y: o.cercle.centre[1], c: 0 });
    } else if (['zone', 'ligne', 'piste', 'fleche'].includes(o.type) && (o.points ?? []).length >= 2) {
      traits.push({ p: plat(o.points), f: o.type === 'zone' ? 1 : 0, c: 0 });
    } else if (estPose(o) && o.point) {
      const symbole = symboleDe(o);
      if (o.type === 'grue') {
        const chassis = lignesChassisGrue(o)[0];
        if (chassis) traits.push({ p: plat(chassis.points.map((q) => [q.est, q.nord])), f: 1, c: 0 });
      } else if (symbole) traits.push({ p: plat(coinsSymbole(o, symbole)), f: 1, c: 0 });
      for (const [x, y] of pointsDePrise(o, symbole)) points.push({ x, y, c: 0 });
    }
  }
  if (!traits.length && !cercles.length && !points.length) return null;
  return {
    id: `chantier-${pc.id}`,
    nom: pc.nom ?? 'Plan de chantier',
    planChantier: true,
    visible: true,
    origine: { est: 0, nord: 0 },
    calques: [{ nom: 'Plan de chantier', visible: true }],
    contenu: { traits, cercles, points, pleins: [], textes: [] },
  };
}
