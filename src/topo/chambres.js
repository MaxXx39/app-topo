// Chambres et tuyaux d'un levé chantier (0.517.0, demande n° 185, réponses du 10.12) : fiche d'une chambre (ses
// arrivées et ses sorties), liste des chambres, tuyaux raccordés d'une sortie à une arrivée, pente et sens de l'eau.
// Calcul validé par l'utilisateur le 10.12 : pente (%) = (FE haut − FE bas) / longueur en plan × 100, 1 décimale.
// Avec des pièces levées en chemin (coude, Y…), la longueur en plan est celle du tracé (somme des tronçons).
// Coordonnées MN95 Est, Nord, altitude (m) ; diamètres en mm.
import { SENS_RACCORD, tamponDeLOuvrage } from './raccords-chambre.js';

/** Pièces qu'on peut poser sur un tuyau sans les lever : [clé, nom, lettre écrite sur le plan]. */
export const PIECES_TUYAU = [['y', 'Y', 'Y'], ['coude', 'Coude', 'C'], ['te', 'Té', 'T'], ['reduction', 'Réduction', 'R']];

const ORDRE_SENS = ['arrivee', 'sortie', 'depart'];

/** Nom court d'une arrivée ou d'une sortie : « A1 », « S2 ». */
export const nomCourtRaccord = (raccord) => `${SENS_RACCORD[raccord.sens]?.[0] ?? ''}${raccord.numero ?? ''}`;

/** FE d'une chambre : son radier (levée au tampon avec profondeur) ou le FE levé ; null si inconnu. */
export function feDeLaChambre(point) {
  const c = point?.chantier;
  if (!c) return null;
  if (Number.isFinite(c.radier)) return c.radier;
  if (Number.isFinite(c.filEau)) return c.filEau;
  return null;
}

/**
 * Les chambres d'un levé, dans l'ordre du levé. points : points du levé ; estOuvrage(abréviation) : vrai pour un type
 * à arrivées / sorties ; photos : photos du levé ([{ point, nord }]) ; tuyaux : [{ id, de, a }] (noms des points).
 * Renvoie [{ nom, point, forme ('ronde' / 'rect'), diametre (m, calculé, ou null), nature, tampon, profondeur, fe,
 *   photos, photosNord, raccords: [{ nom, court, point, sens, principale, chute, hauteurChute (m ou null), diametre,
 *   materiau, profondeur, fe, tuyau (id ou null), vers: { chambre, court } ou null }] }] (arrivées puis sorties).
 */
export function chambresDuLeve(points, { estOuvrage, photos = [], tuyaux = [] } = {}) {
  const parNom = new Map(points.map((p) => [p.nom, p]));
  const chambres = [];
  for (const point of points) {
    const c = point.chantier;
    if (!c || c.raccord || !estOuvrage(c.libelle)) continue;
    const fe = feDeLaChambre(point);
    const raccords = points.filter((p) => p.chantier?.raccord?.ouvrage === point.nom).map((p) => {
      const r = p.chantier.raccord;
      const feTuyau = r.sens === 'depart' ? null : Number.isFinite(p.chantier.filEau) ? p.chantier.filEau : p.altitude ?? null;
      const tuyau = tuyaux.find((t) => t.de === p.nom || t.a === p.nom) ?? null;
      const autre = tuyau ? parNom.get(tuyau.de === p.nom ? tuyau.a : tuyau.de) : null;
      return {
        nom: p.nom, court: nomCourtRaccord(r), point: p, sens: r.sens, numero: r.numero ?? 0, principale: Boolean(r.principale), chute: Boolean(r.chute),
        hauteurChute: r.chute && fe != null && feTuyau != null ? feTuyau - fe : null,
        nature: p.chantier.nature ?? '', fourreaux: r.fourreaux ?? null, disposition: r.disposition ?? '', remarque: p.chantier.remarque ?? '', pose: r.pose ?? '',
        diametre: p.chantier.diametre ?? null, materiau: p.chantier.materiau ?? '', profondeur: p.chantier.profondeur ?? null, fe: feTuyau,
        tuyau: tuyau?.id ?? null,
        vers: autre?.chantier?.raccord ? { chambre: autre.chantier.raccord.ouvrage, court: nomCourtRaccord(autre.chantier.raccord) } : null,
      };
    }).sort((a, b) => (a.sens === b.sens ? a.numero - b.numero : ORDRE_SENS.indexOf(a.sens) - ORDRE_SENS.indexOf(b.sens)));
    const noms = new Set([point.nom, ...raccords.map((r) => r.nom)]);
    const lesPhotos = photos.filter((ph) => noms.has(ph.point));
    chambres.push({
      nom: point.nom, point, forme: c.forme === 'rect' ? 'rect' : 'ronde', diametre: Number.isFinite(c.diametreCalcule) ? c.diametreCalcule : null,
      nature: c.nature ?? '', tampon: tamponDeLOuvrage(point), profondeur: c.profondeur ?? null, fe,
      photos: lesPhotos.length, photosNord: lesPhotos.filter((ph) => ph.nord).length, raccords,
    });
  }
  return chambres;
}

/**
 * Peut-on raccorder ces deux points (noms) par un tuyau ? Il faut une sortie et une arrivée (dans l'ordre qu'on veut),
 * de deux chambres différentes, pas encore raccordées. Renvoie { de (la sortie), a (l'arrivée) } ou { erreur }.
 */
export function verifierRaccordement(points, tuyaux, nom1, nom2) {
  const p1 = points.find((p) => p.nom === nom1), p2 = points.find((p) => p.nom === nom2);
  const r1 = p1?.chantier?.raccord, r2 = p2?.chantier?.raccord;
  if (!r1 || !r2) return { erreur: 'touche une sortie, puis une arrivée' };
  // 0.519.0 (n° 186) : deux départs (fourreaux, tuyau simple) se relient entre eux ; pas avec une arrivée ou une sortie.
  const departs = [r1, r2].filter((r) => r.sens === 'depart').length;
  if (departs === 1) return { erreur: 'un départ (fourreaux, tuyau simple) se relie à un autre départ, pas à une arrivée ou une sortie' };
  if (departs === 2) {
    if (r1.ouvrage === r2.ouvrage) return { erreur: 'les deux départs sont sur la même chambre' };
    for (const nom of [nom1, nom2]) {
      if ((tuyaux ?? []).some((t) => t.de === nom || t.a === nom)) return { erreur: `${nom} est déjà raccordé` };
    }
    return { de: nom1, a: nom2 };
  }
  if (r1.sens === r2.sens) return { erreur: `il faut une sortie et une arrivée (ici deux ${r1.sens === 'sortie' ? 'sorties' : 'arrivées'})` };
  if (r1.ouvrage === r2.ouvrage) return { erreur: 'la sortie et l\'arrivée sont sur la même chambre' };
  for (const nom of [nom1, nom2]) {
    if ((tuyaux ?? []).some((t) => t.de === nom || t.a === nom)) return { erreur: `${nom} est déjà raccordé` };
  }
  return r1.sens === 'sortie' ? { de: nom1, a: nom2 } : { de: nom2, a: nom1 };
}

/**
 * Pente d'un tracé (validé le 10.12) : sommets = [{ est, nord }] du tracé, feDebut et feFin = FE aux deux bouts (m).
 * Renvoie { longueur (m, en plan), pente (%, positive, 1 décimale) ou null (FE inconnu ou longueur nulle),
 * versFin (vrai si l'eau coule du début vers la fin : FE du début plus haut ; null si même FE ou inconnu) }.
 */
export function penteDuTrace(sommets, feDebut, feFin) {
  let longueur = 0;
  for (let i = 1; i < sommets.length; i += 1) longueur += Math.hypot(sommets[i].est - sommets[i - 1].est, sommets[i].nord - sommets[i - 1].nord);
  if (!Number.isFinite(feDebut) || !Number.isFinite(feFin) || longueur < 0.001) return { longueur, pente: null, versFin: null };
  const pente = Math.round((Math.abs(feDebut - feFin) / longueur) * 1000) / 10;
  return { longueur, pente, versFin: feDebut === feFin ? null : feDebut > feFin };
}

/** Point à la part t (0 à 1) de la longueur du tracé : { est, nord }. */
export function pointSurTrace(sommets, t) {
  const longueurs = sommets.slice(1).map((s, i) => Math.hypot(s.est - sommets[i].est, s.nord - sommets[i].nord));
  const total = longueurs.reduce((s, l) => s + l, 0);
  let reste = Math.min(1, Math.max(0, t)) * total;
  for (let i = 0; i < longueurs.length; i += 1) {
    if (reste <= longueurs[i] || i === longueurs.length - 1) {
      const k = longueurs[i] > 0 ? Math.min(1, reste / longueurs[i]) : 0;
      return { est: sommets[i].est + (sommets[i + 1].est - sommets[i].est) * k, nord: sommets[i].nord + (sommets[i + 1].nord - sommets[i].nord) * k };
    }
    reste -= longueurs[i];
  }
  return { est: sommets[0].est, nord: sommets[0].nord };
}

/** Part (0 à 1) de la longueur du tracé la plus proche de la position, et la distance (m) : { t, distance }. */
export function partSurTrace(sommets, position) {
  let total = 0, meilleur = { t: 0, distance: Infinity }, avant = 0;
  const longueurs = sommets.slice(1).map((s, i) => Math.hypot(s.est - sommets[i].est, s.nord - sommets[i].nord));
  total = longueurs.reduce((s, l) => s + l, 0);
  for (let i = 0; i < longueurs.length; i += 1) {
    const a = sommets[i], b = sommets[i + 1];
    const dx = b.est - a.est, dy = b.nord - a.nord;
    const k = longueurs[i] > 0 ? Math.min(1, Math.max(0, ((position.est - a.est) * dx + (position.nord - a.nord) * dy) / (longueurs[i] * longueurs[i]))) : 0;
    const distance = Math.hypot(position.est - (a.est + dx * k), position.nord - (a.nord + dy * k));
    if (distance < meilleur.distance) meilleur = { t: total > 0 ? (avant + k * longueurs[i]) / total : 0, distance };
    avant += longueurs[i];
  }
  return meilleur;
}

/**
 * Ce qu'il faut pour dessiner un tuyau : tuyau = { id, de (sortie), a (arrivée), par: [noms de pièces levées en chemin],
 * pieces: [{ id, type, t }] } ; parNom : Map nom → point. Renvoie null si un bout manque, sinon { id, sommets, texte
 * (« Ø250 PVC · 1.8 % »), pente, longueur, fleche: { est, nord, angle (rad, sens de l'eau, 0 = vers l'est, sens
 * trigonométrique), vers: { est, nord } (1 m plus loin dans ce sens) } ou null, pieces: [{ id, est, nord, lettre, nom }] }.
 */
export function dessinDuTuyau(tuyau, parNom) {
  const de = parNom.get(tuyau.de), a = parNom.get(tuyau.a);
  if (!de || !a) return null;
  const sommets = [de, ...(tuyau.par ?? []).map((nom) => parNom.get(nom)).filter(Boolean), a].map((p) => ({ est: p.est, nord: p.nord }));
  // Un départ (fourreaux, tuyau simple) n'a pas de fil d'eau : ni pente ni flèche.
  const fe = (p) => (p.chantier?.raccord?.sens === 'depart' ? null : Number.isFinite(p.chantier?.filEau) ? p.chantier.filEau : p.altitude);
  const { longueur, pente, versFin } = penteDuTrace(sommets, fe(de), fe(a));
  const diametre = de.chantier?.diametre ?? a.chantier?.diametre ?? null;
  const materiau = de.chantier?.materiau || a.chantier?.materiau || '';
  const parties = [];
  const fourreaux = de.chantier?.raccord?.fourreaux ?? a.chantier?.raccord?.fourreaux;
  if (fourreaux?.length) parties.push(fourreaux.map((f) => `${f.nombre}${f.gaine ? ` × Ø${f.gaine}` : ''}`).join(' + '));
  if (diametre != null) parties.push(`Ø${diametre}${materiau ? ` ${materiau}` : ''}`);
  else if (materiau) parties.push(materiau);
  if (pente != null) parties.push(`${pente.toFixed(1)} %`);
  let fleche = null;
  if (versFin != null) {
    // Flèche au milieu du tracé, dans le sens de l'eau (du FE haut vers le FE bas).
    // Au milieu ; avec des pièces posées (réparties sur le tuyau), au milieu du 1er tronçon libre pour ne pas les cacher.
    const ou = (tuyau.pieces ?? []).length ? Math.min(...tuyau.pieces.map((p) => p.t ?? 0.5)) / 2 : 0.5;
    const avant = pointSurTrace(sommets, ou - 0.01), apres = pointSurTrace(sommets, ou + 0.01), milieu = pointSurTrace(sommets, ou);
    const sens = versFin ? 1 : -1;
    const angle = Math.atan2((apres.nord - avant.nord) * sens, (apres.est - avant.est) * sens);
    // vers : un point 1 m plus loin dans le sens de l'eau (le plan peut être tourné : il recalcule l'angle à l'écran).
    fleche = { est: milieu.est, nord: milieu.nord, angle, vers: { est: milieu.est + Math.cos(angle), nord: milieu.nord + Math.sin(angle) } };
  }
  const pieces = (tuyau.pieces ?? []).map((piece) => {
    const type = PIECES_TUYAU.find(([cle]) => cle === piece.type);
    return type ? { id: piece.id, ...pointSurTrace(sommets, piece.t), lettre: type[2], nom: type[1] } : null;
  }).filter(Boolean);
  return { id: tuyau.id, sommets, texte: parties.join(' · '), pente, longueur, fleche, pieces };
}

/** Retire les tuyaux dont un bout n'existe plus (point effacé) et les pièces levées disparues. Renvoie la liste propre. */
export function nettoyerTuyaux(tuyaux, noms) {
  return (tuyaux ?? []).filter((t) => noms.has(t.de) && noms.has(t.a)).map((t) => ({ ...t, par: (t.par ?? []).filter((n) => noms.has(n)) }));
}

const nombre = (v, decimales) => (Number.isFinite(v) ? v.toFixed(decimales) : '');

/**
 * Tableau des chambres pour l'export (CSV, PDF) : une ligne par chambre, puis une ligne par arrivée / sortie.
 * Renvoie { entetes: [...], lignes: [[...]] } (textes).
 */
export function tableauDesChambres(chambres) {
  const entetes = ['Chambre', 'Point', 'Sens', 'Principale', 'Est', 'Nord', 'Tampon', 'Prof. (m)', 'FE', 'Ø (mm)', 'Matériau', 'Chute (m)', 'Raccordé à', 'Nature', 'Forme', 'Photos', 'Photos Nord'];
  const lignes = [];
  for (const ch of chambres) {
    lignes.push([ch.nom, ch.nom, 'Chambre', '', nombre(ch.point.est, 3), nombre(ch.point.nord, 3), nombre(ch.tampon, 3), nombre(ch.profondeur, 2), nombre(ch.fe, 3), '', '', '', '', ch.nature,
      ch.forme === 'rect' ? 'Carrée' : `Ronde${ch.diametre ? ` Ø ${ch.diametre.toFixed(2)}` : ''}`, String(ch.photos), String(ch.photosNord)]);
    for (const r of ch.raccords) {
      lignes.push([ch.nom, r.nom, SENS_RACCORD[r.sens]?.[1] ?? '', r.principale ? 'oui' : '', nombre(r.point.est, 3), nombre(r.point.nord, 3), '', nombre(r.profondeur, 2), nombre(r.fe, 3),
        r.fourreaux?.length ? r.fourreaux.map((f) => `${f.nombre}${f.gaine ? ` × ${f.gaine}` : ''}`).join(' + ') : r.diametre != null ? String(r.diametre) : '', r.materiau, r.chute ? (r.hauteurChute != null ? nombre(r.hauteurChute, 2) : 'oui') : '', r.vers ? `${r.vers.chambre} ${r.vers.court}` : '', r.nature || ch.nature, '', '', '']);
    }
  }
  return { entetes, lignes };
}

/** Le tableau en CSV (point-virgule, pour Excel ; texte entre guillemets si besoin). */
export function csvDesChambres(chambres) {
  const { entetes, lignes } = tableauDesChambres(chambres);
  const champ = (t) => (/[";\n]/.test(t) ? `"${String(t).replaceAll('"', '""')}"` : t);
  return [entetes, ...lignes].map((l) => l.map(champ).join(';')).join('\r\n');
}
