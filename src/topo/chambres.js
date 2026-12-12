// Chambres et tuyaux d'un levé chantier (0.517.0, demande n° 185, réponses du 10.12) : fiche d'une chambre (ses
// arrivées et ses sorties), liste des chambres, tuyaux raccordés d'une sortie à une arrivée, pente et sens de l'eau.
// Calcul validé par l'utilisateur le 10.12 : pente (%) = (FE haut − FE bas) / longueur en plan × 100, 1 décimale.
// Avec des pièces levées en chemin (coude, Y…), la longueur en plan est celle du tracé (somme des tronçons).
// Coordonnées MN95 Est, Nord, altitude (m) ; diamètres en mm.
import { SENS_RACCORD, tamponDeLOuvrage, lettreDuRaccord } from './raccords-chambre.js';

/** Pièces qu'on peut poser sur un tuyau sans les lever : [clé, nom, lettre écrite sur le plan]. */
export const PIECES_TUYAU = [['y', 'Y', 'Y'], ['coude', 'Coude', 'C'], ['te', 'Té', 'T'], ['reduction', 'Réduction', 'R']];

const ORDRE_SENS = ['arrivee', 'sortie', 'depart'];

/** Nom court d'une arrivée ou d'une sortie : « A1 », « S2 ». */
export const nomCourtRaccord = (raccord) => `${lettreDuRaccord(raccord)}${raccord.numero ?? ''}`;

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
        vers: autre?.chantier?.raccord ? { chambre: autre.chantier.raccord.ouvrage, court: nomCourtRaccord(autre.chantier.raccord) } : autre ? { chambre: autre.nom, court: '' } : null,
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
 * Peut-on raccorder ces deux points (noms) par un tuyau ? Deux arrivées / sorties : une sortie et une arrivée (dans
 * l'ordre qu'on veut), de deux chambres différentes, pas encore raccordées ; deux départs entre eux (0.519.0).
 * 0.520.0 (n° 188, réponse 12) : un bout peut aussi être un autre point levé du chantier (grille, té, Y, coude,
 * réduction, bout de tuyau, caniveau grille, cap de vanne, borne hydrante…) : il peut recevoir plusieurs tuyaux.
 * Renvoie { de, a } (de = la sortie ; avec un point levé : la sortie ou le départ d'abord, l'arrivée à la fin ;
 * deux points levés : dans l'ordre touché) ou { erreur }.
 */
export function verifierRaccordement(points, tuyaux, nom1, nom2) {
  const p1 = points.find((p) => p.nom === nom1), p2 = points.find((p) => p.nom === nom2);
  if (!p1?.chantier || !p2?.chantier) return { erreur: 'touche deux points de ce levé' };
  if (nom1 === nom2) return { erreur: 'c\'est le même point' };
  const r1 = p1.chantier.raccord, r2 = p2.chantier.raccord;
  const pris = (nom) => (tuyaux ?? []).some((t) => t.de === nom || t.a === nom);
  // Une arrivée, une sortie ou un départ ne reçoit qu'un tuyau.
  for (const [nom, r] of [[nom1, r1], [nom2, r2]]) if (r && pris(nom)) return { erreur: `${nom} est déjà relié` };
  if (r1 && r2) {
    // 0.519.0 (n° 186) : deux départs (fourreaux, tuyau simple) se relient entre eux ; pas avec une arrivée ou une sortie.
    const departs = [r1, r2].filter((r) => r.sens === 'depart').length;
    if (departs === 1) return { erreur: 'un départ (fourreaux, tuyau simple) se relie à un autre départ, pas à une entrée ou une sortie' };
    if (departs === 2) return r1.ouvrage === r2.ouvrage ? { erreur: 'les deux départs sont sur la même chambre' } : { de: nom1, a: nom2 };
    if (r1.sens === r2.sens) return { erreur: `il faut une sortie et une entrée (ici deux ${r1.sens === 'sortie' ? 'sorties' : 'entrées'})` };
    if (r1.ouvrage === r2.ouvrage) return { erreur: 'la sortie et l\'entrée sont sur la même chambre' };
    return r1.sens === 'sortie' ? { de: nom1, a: nom2 } : { de: nom2, a: nom1 };
  }
  // Une chambre qui a déjà des arrivées / sorties se raccorde par elles (sinon on ne saurait pas par où passe le tuyau).
  for (const [nom, r] of [[nom1, r1], [nom2, r2]]) {
    if (!r && points.some((p) => p.chantier?.raccord?.ouvrage === nom)) return { erreur: `${nom} a des entrées / sorties : touche sa sortie ou son entrée (pas la chambre)` };
  }
  if ((tuyaux ?? []).some((t) => (t.de === nom1 && t.a === nom2) || (t.de === nom2 && t.a === nom1))) return { erreur: 'ces deux points sont déjà reliés' };
  if (!r1 && !r2) return { de: nom1, a: nom2 };
  const [raccord, nomRaccord, nomAutre] = r1 ? [r1, nom1, nom2] : [r2, nom2, nom1];
  if (raccord.ouvrage === nomAutre) return { erreur: 'ce point est la chambre de ce tuyau' };
  return raccord.sens === 'arrivee' ? { de: nomAutre, a: nomRaccord } : { de: nomRaccord, a: nomAutre };
}

/**
 * Fil d'eau connu d'un bout ou d'une pièce levée d'un tuyau (m), ou null : un départ n'en a pas ; une arrivée / sortie :
 * son FE (l'altitude du point) ; un autre point levé : son FE (levé au FE ou sur le dessus du tuyau) ou son radier.
 */
export function feDuBout(point) {
  const c = point?.chantier;
  if (!c) return null;
  if (c.raccord) return c.raccord.sens === 'depart' ? null : Number.isFinite(c.filEau) ? c.filEau : point.altitude ?? null;
  if (Number.isFinite(c.filEau)) return c.filEau;
  if (Number.isFinite(c.radier)) return c.radier;
  return null;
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

/** Longueur en plan (m) d'un tracé [{ est, nord }]. */
const longueurDuTrace = (sommets) => sommets.slice(1).reduce((somme, s, i) => somme + Math.hypot(s.est - sommets[i].est, s.nord - sommets[i].nord), 0);

/** Morceau du tracé entre les parts t1 et t2 (0 à 1, t1 < t2) : ses sommets [{ est, nord }]. */
export function morceauDuTrace(sommets, t1, t2) {
  const total = longueurDuTrace(sommets);
  const milieu = [];
  let avant = 0;
  for (let i = 1; i < sommets.length - 1; i += 1) {
    avant += Math.hypot(sommets[i].est - sommets[i - 1].est, sommets[i].nord - sommets[i - 1].nord);
    const t = total > 0 ? avant / total : 0;
    if (t > t1 + 1e-9 && t < t2 - 1e-9) milieu.push({ est: sommets[i].est, nord: sommets[i].nord });
  }
  return [pointSurTrace(sommets, t1), ...milieu, pointSurTrace(sommets, t2)];
}

/** Texte court d'une pièce posée : « Coude 45° », « Réduction Ø200 → 160 », « Y ». */
export function texteDeLaPiece(piece) {
  const nom = PIECES_TUYAU.find(([cle]) => cle === piece.type)?.[1] ?? piece.type;
  if (piece.type === 'coude' && piece.angle) return `${nom} ${piece.angle}°`;
  if (piece.type === 'reduction' && (piece.diametre || piece.diametreApres)) return `${nom} Ø${piece.diametre ?? '?'} → ${piece.diametreApres ?? '?'}`;
  return nom;
}

/**
 * Lit la fiche d'une pièce posée au doigt (0.520.0, n° 188, réponse 9) : saisie = { type, diametre, materiau, fe,
 * angle, diametreApres, remarque } (textes). Tout est facultatif sauf le type. Renvoie { piece } ou { erreur }.
 */
export function lirePiece(saisie = {}) {
  if (!PIECES_TUYAU.some(([cle]) => cle === saisie.type)) return { erreur: 'choisis la pièce (Y, coude, té, réduction)' };
  const piece = { type: saisie.type };
  const nombre = (cle, nom, { positif = true } = {}) => {
    const texte = String(saisie[cle] ?? '').trim().replace(',', '.');
    if (!texte) return '';
    const n = Number(texte);
    if (!Number.isFinite(n) || (positif && n <= 0)) return `${nom} : écris un nombre${positif ? ' plus grand que 0' : ''}`;
    piece[cle] = n;
    return '';
  };
  const refus = nombre('diametre', 'Ø') || nombre('fe', 'FE', { positif: false })
    || (saisie.type === 'coude' ? nombre('angle', 'Angle') : '') || (saisie.type === 'reduction' ? nombre('diametreApres', 'Ø après') : '');
  if (refus) return { erreur: refus };
  // 0.523.0 (n° 189, réponse du 11.12) : selon le chantier on connaît le FE, le dessus (terrain) ou la profondeur.
  // Tout est facultatif ; dessus + profondeur donnent le FE (dessus − profondeur, comme pour une arrivée de chambre).
  const refus2 = nombre('dessus', 'Dessus', { positif: false }) || nombre('profondeur', 'Profondeur');
  if (refus2) return { erreur: refus2 };
  if (piece.dessus != null && piece.profondeur != null) {
    const fe = Math.round((piece.dessus - piece.profondeur) * 1000) / 1000;
    if (piece.fe != null && Math.abs(piece.fe - fe) > 0.005) return { erreur: `FE, dessus et profondeur ne vont pas ensemble (dessus − profondeur = ${fe.toFixed(3)}) : vide une des trois cases` };
    piece.fe = fe;
  }
  for (const cle of ['materiau', 'remarque']) if (String(saisie[cle] ?? '').trim()) piece[cle] = String(saisie[cle]).trim();
  return { piece };
}

/**
 * Ce qu'il faut pour dessiner un tuyau : tuyau = { id, de, a, par: [noms de pièces levées en chemin],
 * pieces: [{ id, type, t, fe?, diametre?, angle?… }] } ; parNom : Map nom → point. Renvoie null si un bout manque, sinon
 * { id, sommets, texte (« Ø250 PVC · 1.8 % »), pente, longueur, fleche: { est, nord, angle (rad, sens de l'eau, 0 = vers
 * l'est, sens trigonométrique), vers: { est, nord } (1 m plus loin dans ce sens) } ou null,
 * pieces: [{ id, est, nord, lettre, nom, texte, diametre, materiau, remarque, fe (tapé, ou calculé sur le tuyau, ou null), feCalcule (vrai si calculé),
 *   dessus (terrain tapé ou null), profondeur (tapée, sinon dessus − fe, ou null), profondeurCalculee }],
 * troncons: [{ texte, pente, longueur, fleche, milieu: { est, nord } }] }.
 * 0.520.0 (n° 188, réponses 10 et 11) : une pente par tronçon. Un tronçon va d'un FE connu au suivant (bouts, pièces
 * levées en chemin avec un FE, pièces posées avec un FE tapé) ; une pièce sans FE est sur la pente régulière de son
 * tronçon (FE calculé). Avec un seul tronçon, texte / pente / fleche sont ceux du tuyau entier, comme avant.
 */
export function dessinDuTuyau(tuyau, parNom) {
  const de = parNom.get(tuyau.de), a = parNom.get(tuyau.a);
  if (!de || !a) return null;
  const leves = [de, ...(tuyau.par ?? []).map((nom) => parNom.get(nom)).filter(Boolean), a];
  const sommets = leves.map((p) => ({ est: p.est, nord: p.nord }));
  const total = longueurDuTrace(sommets);
  // Distance (m) du bout de tuyau au centre de sa chambre (0 si le bout n'est pas l'entrée / la sortie d'une chambre).
  const versCentre = (p) => {
    const c = p.chantier?.raccord?.ouvrage ? parNom.get(p.chantier.raccord.ouvrage) : null;
    return c ? Math.hypot(p.est - c.est, p.nord - c.nord) : 0;
  };
  // Allonge le tracé de « plus » mètres au-delà de son dernier sommet (seule la longueur compte pour la pente).
  const decaler = (fin, avantFin, plus) => {
    const l = Math.hypot(fin.est - avantFin.est, fin.nord - avantFin.nord);
    return l > 0 ? { est: fin.est + ((fin.est - avantFin.est) / l) * plus, nord: fin.nord + ((fin.nord - avantFin.nord) / l) * plus } : { est: fin.est + plus, nord: fin.nord };
  };
  const diametre = de.chantier?.diametre ?? a.chantier?.diametre ?? null;
  const materiau = de.chantier?.materiau || a.chantier?.materiau || '';
  const parties = [];
  const fourreaux = de.chantier?.raccord?.fourreaux ?? a.chantier?.raccord?.fourreaux;
  if (fourreaux?.length) parties.push(fourreaux.map((f) => `${f.nombre}${f.gaine ? ` × Ø${f.gaine}` : ''}`).join(' + '));
  if (diametre != null) parties.push(`Ø${diametre}${materiau ? ` ${materiau}` : ''}`);
  else if (materiau) parties.push(materiau);
  // Un départ (fourreaux, tuyau simple) n'a pas de fil d'eau : ni pente ni flèche.
  const sansFe = [de, a].some((p) => p.chantier?.raccord?.sens === 'depart');
  // Les endroits où le FE est connu : [{ t (part du tracé), fe }], du début à la fin.
  const connus = [];
  let avant = 0;
  leves.forEach((p, i) => {
    if (i > 0) avant += Math.hypot(p.est - leves[i - 1].est, p.nord - leves[i - 1].nord);
    const fe = sansFe ? null : feDuBout(p);
    if (i === 0 || i === leves.length - 1 || Number.isFinite(fe)) connus.push({ t: i === 0 ? 0 : i === leves.length - 1 ? 1 : total > 0 ? avant / total : 0, fe });
  });
  if (!sansFe) for (const piece of tuyau.pieces ?? []) if (Number.isFinite(piece.fe) && piece.t > 0 && piece.t < 1) connus.push({ t: piece.t, fe: piece.fe });
  connus.sort((x, y) => x.t - y.t);
  const posees = (tuyau.pieces ?? []).map((p) => p.t ?? 0.5);
  const troncons = [];
  for (let i = 1; i < connus.length; i += 1) {
    const [debut, fin] = [connus[i - 1], connus[i]];
    if (fin.t - debut.t < 1e-9) continue;
    const morceau = morceauDuTrace(sommets, debut.t, fin.t);
    // 0.537.0 (n° 201 R38, réponse du 12.12) : la pente se calcule entre les centres des chambres : un bout de tuyau
    // posé sur le bord d'une chambre (entrée / sortie) compte en plus la distance du bord au centre de sa chambre.
    const enPlus = (debut.t === 0 ? versCentre(de) : 0) + (fin.t === 1 ? versCentre(a) : 0);
    const { longueur, pente, versFin } = penteDuTrace(enPlus > 0 ? [morceau[0], ...morceau.slice(1, -1), decaler(morceau.at(-1), morceau.at(-2) ?? morceau[0], enPlus)] : morceau, debut.fe, fin.fe);
    let fleche = null;
    // Au milieu du tronçon ; avec des pièces posées dedans, au milieu du 1er bout libre pour ne pas les cacher.
    const dedans = posees.filter((t) => t > debut.t + 1e-9 && t < fin.t - 1e-9);
    const ou = dedans.length ? (debut.t + Math.min(...dedans)) / 2 : (debut.t + fin.t) / 2;
    const milieu = pointSurTrace(sommets, ou);
    // 0.537.0 (n° 201 R32, réponses du 12.12) : le tuyau va de la sortie vers l'entrée (de → a) ; si le FE remonte dans ce
    // sens (moins de 0 %), c'est une contre-pente : pente négative, écrite en rouge « contre-pente » ; la flèche garde le
    // sens sortie → entrée.
    const contrePente = versFin === false;
    if (versFin != null) {
      const avantM = pointSurTrace(sommets, ou - 0.01), apresM = pointSurTrace(sommets, ou + 0.01);
      const sens = 1;
      const angle = Math.atan2((apresM.nord - avantM.nord) * sens, (apresM.est - avantM.est) * sens);
      // vers : un point 1 m plus loin dans le sens de l'eau (le plan peut être tourné : il recalcule l'angle à l'écran).
      fleche = { est: milieu.est, nord: milieu.nord, angle, vers: { est: milieu.est + Math.cos(angle), nord: milieu.nord + Math.sin(angle) } };
    }
    // Le Ø et le matériau sont écrits une fois, sur le 1er tronçon.
    const penteSignee = pente != null && contrePente ? -pente : pente;
    const texte = [...(troncons.length === 0 ? parties : []), ...(pente != null ? [`${penteSignee.toFixed(1)} %${contrePente ? ' contre-pente' : ''}`] : [])].join(' · ');
    troncons.push({ texte, pente: penteSignee, contrePente, longueur, fleche, milieu, debut, fin });
  }
  // FE d'un endroit du tuyau, sur la pente régulière de son tronçon (null si un des deux FE manque).
  const feA = (t) => {
    const tr = troncons.find((x) => t >= x.debut.t - 1e-9 && t <= x.fin.t + 1e-9);
    if (!tr || !Number.isFinite(tr.debut.fe) || !Number.isFinite(tr.fin.fe)) return null;
    return tr.debut.fe + ((tr.fin.fe - tr.debut.fe) * (t - tr.debut.t)) / (tr.fin.t - tr.debut.t);
  };
  const pieces = (tuyau.pieces ?? []).map((piece) => {
    const type = PIECES_TUYAU.find(([cle]) => cle === piece.type);
    if (!type) return null;
    const tape = !sansFe && Number.isFinite(piece.fe);
    const fe = tape ? piece.fe : feA(piece.t);
    // 0.523.0 (n° 189) : dessus (terrain) tapé ; profondeur tapée, sinon dessus − FE (« ≈ » si le FE est calculé).
    const dessus = Number.isFinite(piece.dessus) ? piece.dessus : null;
    const profTapee = Number.isFinite(piece.profondeur) ? piece.profondeur : null;
    const profondeur = profTapee ?? (dessus != null && fe != null ? Math.round((dessus - fe) * 1000) / 1000 : null);
    return { id: piece.id, ...pointSurTrace(sommets, piece.t), lettre: type[2], nom: type[1], texte: texteDeLaPiece(piece), diametre: piece.diametre ?? null, materiau: piece.materiau ?? '', remarque: piece.remarque ?? '', fe, feCalcule: !tape,
      dessus, profondeur, profondeurCalculee: profTapee == null && profondeur != null && !tape };
  }).filter(Boolean);
  const seul = troncons.length === 1 ? troncons[0] : null;
  return {
    id: tuyau.id, sommets, texte: seul ? seul.texte : parties.join(' · '), pente: seul ? seul.pente : null, longueur: total, fleche: seul ? seul.fleche : null, pieces,
    contrePente: troncons.some((t) => t.contrePente),
    troncons: troncons.map(({ texte, pente, contrePente, longueur, fleche, milieu }) => ({ texte, pente, contrePente, longueur, fleche, milieu })),
  };
}

/** Retire les tuyaux dont un bout n'existe plus (point effacé) et les pièces levées disparues. Renvoie la liste propre. */
export function nettoyerTuyaux(tuyaux, noms) {
  return (tuyaux ?? []).filter((t) => noms.has(t.de) && noms.has(t.a)).map((t) => ({ ...t, par: (t.par ?? []).filter((n) => noms.has(n)) }));
}

const nombre = (v, decimales) => (Number.isFinite(v) ? v.toFixed(decimales) : '');

/** 0.535.0 (n° 201, R26) : une seule colonne « Photos » : « 3 (1 Nord) », « 2 », ou vide. */
export const texteDesPhotos = (ch) => (ch.photos ? `${ch.photos}${ch.photosNord ? ` (${ch.photosNord} Nord)` : ''}` : '');

/**
 * Tableau des chambres pour l'export (CSV, PDF) : une ligne par chambre, puis une ligne par arrivée / sortie.
 * Renvoie { entetes: [...], lignes: [[...]] } (textes).
 */
export function tableauDesChambres(chambres, pieces = []) {
  const entetes = ['Chambre', 'Point', 'Sens', 'Principale', 'Est', 'Nord', 'Tampon', 'Prof. (m)', 'FE', 'Ø (mm)', 'Matériau', 'Chute (m)', 'Relié à', 'Nature', 'Forme', 'Photos'];
  const lignes = [];
  for (const ch of chambres) {
    lignes.push([ch.nom, ch.nom, 'Chambre', '', nombre(ch.point.est, 3), nombre(ch.point.nord, 3), nombre(ch.tampon, 3), nombre(ch.profondeur, 2), nombre(ch.fe, 3), '', '', '', '', ch.nature,
      ch.forme === 'rect' ? 'Carrée' : `Ronde${ch.diametre ? ` Ø ${ch.diametre.toFixed(2)}` : ''}`, texteDesPhotos(ch)]);
    for (const r of ch.raccords) {
      lignes.push([ch.nom, r.nom, SENS_RACCORD[r.sens]?.[1] ?? '', r.principale ? 'oui' : '', nombre(r.point.est, 3), nombre(r.point.nord, 3), '', nombre(r.profondeur, 2), nombre(r.fe, 3),
        r.fourreaux?.length ? r.fourreaux.map((f) => `${f.nombre}${f.gaine ? ` × ${f.gaine}` : ''}`).join(' + ') : r.diametre != null ? String(r.diametre) : '', r.materiau, r.chute ? (r.hauteurChute != null ? nombre(r.hauteurChute, 2) : 'oui') : '', r.vers ? `${r.vers.chambre} ${r.vers.court}` : '', r.nature || ch.nature, '', '']);
    }
  }
  // 0.520.0 (n° 188) : les pièces posées au doigt (pieces : [{ tuyau (« de → a »), texte, est, nord, fe, feCalcule,
  // diametre, materiau, nature, remarque }]) : une ligne par pièce, à la fin ; FE calculé sur le tuyau = « ≈ ».
  for (const p of pieces) {
    lignes.push([p.tuyau, p.texte, 'Pièce', '', nombre(p.est, 3), nombre(p.nord, 3), nombre(p.dessus, 3), p.profondeur != null ? `${p.profondeurCalculee ? '≈ ' : ''}${nombre(p.profondeur, 2)}` : '', p.fe != null ? `${p.feCalcule ? '≈ ' : ''}${nombre(p.fe, 3)}` : '',
      p.diametre != null ? String(p.diametre) : '', p.materiau ?? '', '', p.tuyau, p.nature ?? '', p.remarque ?? '', '']);
  }
  return { entetes, lignes };
}

/** Le tableau en CSV (point-virgule, pour Excel ; texte entre guillemets si besoin). */
export function csvDesChambres(chambres, pieces = []) {
  const { entetes, lignes } = tableauDesChambres(chambres, pieces);
  const champ = (t) => (/[";\n]/.test(t) ? `"${String(t).replaceAll('"', '""')}"` : t);
  return [entetes, ...lignes].map((l) => l.map(champ).join(';')).join('\r\n');
}

/**
 * 0.535.0 (n° 201, R12) : pièces posées sur les tuyaux (Té, Y…) comme points « calculés » pour les exports de points
 * (CSV, tableau PDF, DXF). Nom : le point de départ du tuyau + la lettre de la pièce et son rang (P-EU-CH-1-S1-T1).
 * Altitude = FE de la pièce (tapé ou calculé sur le tuyau). tuyaux : ceux du levé ; parNom : Map nom → point
 * (arrivées / sorties comprises). Renvoie [{ nom, est, nord, altitude, chantier: { libelle, nature, filEau, diametre,
 * materiau, remarque, piece: true, calcule } }].
 */
export function pointsDesPieces(tuyaux, parNom) {
  const points = [];
  for (const tuyau of tuyaux ?? []) {
    const dessin = dessinDuTuyau(tuyau, parNom);
    if (!dessin) continue;
    const depart = parNom.get(tuyau.de);
    const nature = depart?.chantier?.nature ?? '';
    const rangs = new Map();
    for (const piece of dessin.pieces) {
      const rang = (rangs.get(piece.lettre) ?? 0) + 1;
      rangs.set(piece.lettre, rang);
      points.push({
        nom: `${tuyau.de}-${piece.lettre}${rang}`,
        est: piece.est,
        nord: piece.nord,
        altitude: piece.fe ?? null,
        chantier: {
          libelle: piece.nom,
          libelleNom: piece.texte || piece.nom,
          nature,
          filEau: piece.fe ?? null,
          diametre: piece.diametre ?? depart?.chantier?.diametre ?? null,
          materiau: piece.materiau || depart?.chantier?.materiau || '',
          remarque: [piece.feCalcule ? 'calculé (pièce posée)' : 'pièce posée', piece.remarque].filter(Boolean).join(' · '),
          piece: true,
          calcule: Boolean(piece.feCalcule),
        },
      });
    }
  }
  return points;
}
