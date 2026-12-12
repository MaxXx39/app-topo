// Éditeur de chambre (0.519.0, demande n° 186, maquette validée le 11.12, Expert) : la chambre en grand sur un schéma
// tourné comme la tablette ; on touche une accroche du bord pour y poser une arrivée, une sortie ou un départ.
// Réponses du 11.12 : chambre ronde = une accroche tous les 15° ; chambre carrée = milieu et quarts de chaque côté ;
// gravitaire = EU, EC ; fourreaux / câbles = Swisscom, Elec, Éclairage ; le reste = tuyau simple (ni FE ni fourreaux) ;
// fourreaux : nombre, Ø de gaine (plusieurs tailles possibles), disposition, remarque ; pas de profondeur.
// Coordonnées MN95 Est, Nord (m) ; azimuts en degrés (0 = nord, 90 = est, sens horaire).

/** Natures des deux groupes particuliers ; toute autre nature est un tuyau « simple ». */
export const NATURES_PAR_GROUPE = { gravitaire: ['EU', 'EC'], fourreaux: ['Swisscom', 'Elec', 'Éclairage'] };

/** Groupe d'une nature : 'gravitaire', 'fourreaux' ou 'simple'. */
export function groupeDeLaNature(nature) {
  const n = String(nature ?? '').trim().toLowerCase();
  for (const [groupe, natures] of Object.entries(NATURES_PAR_GROUPE)) {
    if (natures.some((x) => x.toLowerCase() === n)) return groupe;
  }
  return 'simple';
}

/** Pas des accroches d'une chambre ronde (°). */
export const PAS_ACCROCHES = 15;

/**
 * Accroches du bord d'une chambre. ouvrage = { centre: { est, nord }, rayon } (ronde) ou { centre, coins: [4 coins] }.
 * Ronde : une tous les 15° (24). Carrée : le quart, le milieu et les trois quarts de chaque côté (12).
 * Renvoie [{ est, nord, azimut (°, du centre vers l'accroche), forte (vrai : nord / est / sud / ouest, ou milieu d'un côté) }].
 */
export function accrochesDeLaChambre(ouvrage) {
  const { centre } = ouvrage;
  const azimutDe = (p) => ((Math.atan2(p.est - centre.est, p.nord - centre.nord) * 180) / Math.PI + 360) % 360;
  if (!ouvrage.coins) {
    if (!(ouvrage.rayon > 0)) return [];
    const liste = [];
    for (let azimut = 0; azimut < 360; azimut += PAS_ACCROCHES) {
      const a = (azimut * Math.PI) / 180;
      liste.push({ est: centre.est + Math.sin(a) * ouvrage.rayon, nord: centre.nord + Math.cos(a) * ouvrage.rayon, azimut, forte: azimut % 90 === 0 });
    }
    return liste;
  }
  const liste = [];
  const coins = ouvrage.coins;
  for (let i = 0; i < coins.length; i += 1) {
    const a = coins[i], b = coins[(i + 1) % coins.length];
    for (const part of [0.25, 0.5, 0.75]) {
      const p = { est: a.est + (b.est - a.est) * part, nord: a.nord + (b.nord - a.nord) * part };
      liste.push({ ...p, azimut: azimutDe(p), forte: part === 0.5 });
    }
  }
  return liste;
}

/**
 * Place d'un point sur le schéma : x vers la droite, y vers le bas (pixels), le centre de la chambre en (0, 0).
 * capHaut : azimut (°) montré en haut de l'écran (0 = Nord en haut) ; echelle : pixels par mètre.
 */
export function versSchema(point, centre, capHaut, echelle) {
  const dx = point.est - centre.est, dy = point.nord - centre.nord;
  const c = (capHaut * Math.PI) / 180;
  // Vecteur « vers le haut » = (sin c, cos c) ; « vers la droite » = (cos c, −sin c).
  return { x: (dx * Math.cos(c) - dy * Math.sin(c)) * echelle, y: -(dx * Math.sin(c) + dy * Math.cos(c)) * echelle };
}

/** Demi-largeur (m) à montrer pour voir toute la chambre : son rayon, ou son coin le plus loin du centre. */
export function porteeDeLaChambre(ouvrage) {
  if (!ouvrage.coins) return ouvrage.rayon > 0 ? ouvrage.rayon : 0.3;
  return Math.max(0.3, ...ouvrage.coins.map((p) => Math.hypot(p.est - ouvrage.centre.est, p.nord - ouvrage.centre.nord)));
}

/** Numéro de l'accroche la plus proche d'un point du bord ({ est, nord }) ; −1 s'il n'y en a pas. */
export function accrocheLaPlusProche(accroches, point) {
  let meilleur = -1, distance = Infinity;
  accroches.forEach((a, i) => {
    const d = Math.hypot(a.est - point.est, a.nord - point.nord);
    if (d < distance) { distance = d; meilleur = i; }
  });
  return meilleur;
}

const texteDe = (v) => String(v ?? '').trim();

/**
 * Lit un départ de fourreaux : saisie = { fourreaux: [{ nombre, gaine }] (textes ; les lignes vides sont oubliées),
 * disposition (« 2 × 3 », facultatif), remarque }. Il faut au moins une ligne avec un nombre entier ≥ 1.
 * Le Ø de gaine est gardé tel que tapé (« 92 » ou « 80/92 »). Renvoie { depart } ou { erreur }.
 */
export function lireDepartFourreaux(saisie = {}) {
  const fourreaux = [];
  for (const ligne of saisie.fourreaux ?? []) {
    const nombre = texteDe(ligne.nombre), gaine = texteDe(ligne.gaine);
    if (!nombre && !gaine) continue;
    const n = Number(nombre);
    if (!Number.isInteger(n) || n < 1) return { erreur: 'le nombre de fourreaux doit être un entier (1 ou plus)' };
    fourreaux.push({ nombre: n, ...(gaine ? { gaine } : {}) });
  }
  if (fourreaux.length === 0) return { erreur: 'tape le nombre de fourreaux' };
  const depart = { sens: 'depart', fourreaux };
  if (texteDe(saisie.disposition)) depart.disposition = texteDe(saisie.disposition);
  if (texteDe(saisie.remarque)) depart.remarque = texteDe(saisie.remarque);
  return { depart };
}

/**
 * Lit un départ de tuyau simple (eau sous pression, gaz…) : saisie = { diametre (mm, facultatif), materiau, remarque }.
 * Renvoie { depart } ou { erreur }.
 */
export function lireDepartSimple(saisie = {}) {
  const depart = { sens: 'depart' };
  const d = texteDe(saisie.diametre).replace(',', '.');
  if (d) {
    const n = Number(d);
    if (!(n > 0)) return { erreur: 'le Ø doit être un nombre de mm plus grand que 0' };
    depart.diametre = n;
  }
  if (texteDe(saisie.materiau)) depart.materiau = texteDe(saisie.materiau);
  if (texteDe(saisie.remarque)) depart.remarque = texteDe(saisie.remarque);
  return { depart };
}

/** « 6 × Ø80/92 + 2 × Ø110 » ; total : nombre de fourreaux. */
export function texteDesFourreaux(fourreaux = []) {
  return fourreaux.map((f) => `${f.nombre}${f.gaine ? ` × Ø${f.gaine}` : ''}`).join(' + ');
}
export const nombreDeFourreaux = (fourreaux = []) => fourreaux.reduce((s, f) => s + (f.nombre || 0), 0);

/**
 * Lit ce qui a été rempli dans l'éditeur pour un tuyau : saisie = { nature, sens, principale, chute, diametre, materiau,
 * profondeur, fourreaux, disposition, remarque }. Le groupe de la nature décide : gravitaire = arrivée / sortie avec
 * profondeur du FE (lireRaccord) ; fourreaux = départ de fourreaux ; sinon départ simple.
 * lireRaccord : la fonction de raccords-chambre.js (passée pour éviter un import croisé). Renvoie { raccord, nature } ou { erreur }.
 */
export function lireSaisieDeLEditeur(saisie, lireRaccord) {
  const nature = texteDe(saisie?.nature);
  const groupe = groupeDeLaNature(nature);
  if (groupe === 'gravitaire') {
    const lu = lireRaccord(saisie);
    return lu.erreur ? lu : { raccord: lu.raccord, nature };
  }
  const lu = groupe === 'fourreaux' ? lireDepartFourreaux(saisie) : lireDepartSimple(saisie);
  return lu.erreur ? lu : { raccord: lu.depart, nature };
}

/**
 * 0.530.0 (n° 199) : profondeur (m) proposée d'office pour un nouveau tuyau : celle de l'arrivée ou de la sortie
 * principale déjà saisie dans la chambre, si elle a le même Ø (mm). raccords : [{ principale, diametre, profondeur }].
 * null si rien à proposer (pas de principale de ce Ø, ou sans profondeur). Ce n'est qu'une proposition : elle se corrige.
 */
export function profondeurProposee(raccords, diametre) {
  const d = Number(String(diametre ?? '').replace(',', '.'));
  if (!(d > 0)) return null;
  const principale = (raccords ?? []).find((r) => r.principale && Number(r.diametre) === d && Number.isFinite(r.profondeur));
  return principale ? principale.profondeur : null;
}

/** 0.539.0 (n° 203) : profondeur d'une entrée / sortie (m) = tampon − FE ; sinon la profondeur tapée ; null si inconnue. */
export function profondeurDuTuyau(tampon, r) {
  if (r?.sens === 'depart') return null;
  if (Number.isFinite(tampon) && Number.isFinite(r?.fe)) return Math.round((tampon - r.fe) * 100) / 100;
  return Number.isFinite(r?.profondeur) ? r.profondeur : null;
}
