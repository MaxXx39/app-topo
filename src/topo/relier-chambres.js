// « Relier » en touchant deux chambres (0.534.0, demande n° 199, maquette validée le 11.12) : on touche la chambre de
// départ puis celle d'arrivée ; Topo prend, dans chaque chambre, l'arrivée / la sortie libre dont la direction (du
// centre de la chambre vers son point sur le bord) est la plus proche de la direction du tuyau. Si aucune n'est à moins
// de ECART_MAX degrés, ou si deux sont presque aussi proches (moins de ECART_DOUTE degrés de différence), on demande.
// Coordonnées MN95 Est, Nord (m) ; angles en degrés.

export const ECART_MAX = 30;
export const ECART_DOUTE = 10;

/** Écart d'angle (degrés, de 0 à 180) entre deux directions données par des vecteurs { est, nord }. */
export function ecartDirections(a, b) {
  const angle = Math.abs(Math.atan2(a.nord, a.est) - Math.atan2(b.nord, b.est)) * (180 / Math.PI);
  return angle > 180 ? 360 - angle : angle;
}

/**
 * Le candidat dont la direction depuis le centre est la plus proche de la direction centre → vers.
 * centre, vers : { est, nord } ; candidats : [{ nom, est, nord }] (points du bord de la chambre).
 * Renvoie { nom, ecart } quand c'est clair, { doute: true, candidats: [{ nom, ecart }] (du plus proche au plus loin) }
 * quand il faut demander, ou { aucun: true } sans candidat.
 */
export function raccordLePlusProche(centre, vers, candidats, { ecartMax = ECART_MAX, ecartDoute = ECART_DOUTE } = {}) {
  if (!candidats.length) return { aucun: true };
  const direction = { est: vers.est - centre.est, nord: vers.nord - centre.nord };
  const tries = candidats
    .map((c) => ({ nom: c.nom, ecart: ecartDirections({ est: c.est - centre.est, nord: c.nord - centre.nord }, direction) }))
    .sort((a, b) => a.ecart - b.ecart);
  const [premier, second] = tries;
  if (premier.ecart > ecartMax || (second && second.ecart - premier.ecart < ecartDoute)) return { doute: true, candidats: tries };
  return premier;
}

/** Sens que doit avoir l'autre bout d'un tuyau : une sortie va à une arrivée, une arrivée vient d'une sortie, un départ va à un départ. */
export function sensDeLAutreBout(sens) {
  return { sortie: ['arrivee'], arrivee: ['sortie'], depart: ['depart'] }[sens] ?? ['arrivee', 'depart'];
}

/**
 * Arrivées / sorties libres (pas encore raccordées) de la chambre « chambre » (nom), du ou des sens voulus.
 * points : points du levé ; tuyaux : [{ de, a }]. Renvoie [{ nom, est, nord, sens }].
 */
export function raccordsLibres(points, tuyaux, chambre, sens) {
  const pris = new Set((tuyaux ?? []).flatMap((t) => [t.de, t.a]));
  return points
    .filter((p) => p.chantier?.raccord?.ouvrage === chambre && sens.includes(p.chantier.raccord.sens) && !pris.has(p.nom))
    .map((p) => ({ nom: p.nom, est: p.est, nord: p.nord, sens: p.chantier.raccord.sens }));
}
