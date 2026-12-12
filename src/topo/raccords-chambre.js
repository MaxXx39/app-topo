// Arrivées et sorties d'une chambre (0.516.0, demande n° 185, réponses du 10.12) : une chambre (ou un regard, une
// grille…) peut avoir plusieurs tuyaux, chacun avec son fil d'eau (FE). Sur le terrain on lève la DIRECTION du tuyau
// (un point n'importe où vers le tuyau) ; Topo crée le point sur le bord de la chambre, du centre vers cette direction.
// Calculs validés par l'utilisateur le 10.12 : FE du tuyau = altitude du tampon de la chambre − profondeur tapée.
// Coordonnées MN95 Est, Nord, altitude (m) ; diamètres en mm ; profondeurs en m.

/** Les deux sens : [lettre du nom, texte]. */
// 0.519.0 (n° 186) : « départ » (D1, D2…) pour les réseaux sans fil d'eau : fourreaux / câbles, tuyaux simples.
// 0.537.0 (n° 201 R32, réponse du 12.12) : « Arrivée » devient « Entrée » (E1, E2…) ; la clé reste « arrivee ».
export const SENS_RACCORD = { arrivee: ['E', 'Entrée'], sortie: ['S', 'Sortie'], depart: ['D', 'Départ'] };

/** Lettre d'une entrée / sortie : la sienne (notée depuis la 0.537.0) ; une entrée levée avant garde « A » (A1). */
export function lettreDuRaccord(raccord) {
  if (raccord?.lettre) return raccord.lettre;
  return raccord?.sens === 'arrivee' ? 'A' : SENS_RACCORD[raccord?.sens]?.[0] ?? '';
}

/**
 * Point du bord de la chambre dans la direction visée. ouvrage = { centre: { est, nord }, rayon (m) } pour une chambre
 * ronde, ou { centre, coins: [4 coins du pourtour] } pour une chambre carrée. vise = { est, nord } : le point levé
 * vers le tuyau. Renvoie { est, nord } ; lance une erreur si le point visé est sur le centre.
 */
export function pointSurContour(ouvrage, vise) {
  const { centre } = ouvrage;
  const dx = vise.est - centre.est, dy = vise.nord - centre.nord;
  const distance = Math.hypot(dx, dy);
  if (distance < 0.005) throw new Error('le point levé est sur le centre de la chambre : pas de direction');
  const ux = dx / distance, uy = dy / distance;
  if (!ouvrage.coins) {
    if (!(ouvrage.rayon > 0)) throw new Error('rayon de la chambre inconnu');
    return { est: centre.est + ux * ouvrage.rayon, nord: centre.nord + uy * ouvrage.rayon };
  }
  // Chambre carrée : la demi-droite du centre vers la direction coupe un côté ; on garde la coupe la plus proche.
  let meilleur = null;
  const coins = ouvrage.coins;
  for (let i = 0; i < coins.length; i += 1) {
    const a = coins[i], b = coins[(i + 1) % coins.length];
    const ax = a.est - centre.est, ay = a.nord - centre.nord;
    const cx = b.est - a.est, cy = b.nord - a.nord;
    const d = ux * cy - uy * cx;
    if (Math.abs(d) < 1e-12) continue; // côté parallèle à la direction
    const t = (ax * cy - ay * cx) / d; // distance depuis le centre
    const s = (ax * uy - ay * ux) / d; // place sur le côté (0 à 1)
    if (t > 0 && s >= -1e-9 && s <= 1 + 1e-9 && (meilleur === null || t < meilleur)) meilleur = t;
  }
  if (meilleur === null) throw new Error('le centre n\'est pas dans le cadre de la chambre');
  return { est: centre.est + ux * meilleur, nord: centre.nord + uy * meilleur };
}

/** Fil d'eau d'un tuyau qui arrive ou qui sort : altitude du tampon − profondeur mesurée sous le tampon (validé le 10.12). */
export function filEauDuRaccord(tampon, profondeur) {
  return tampon - profondeur;
}

/**
 * Altitude du tampon d'une chambre levée (point du levé chantier) : le tampon levé, ou FE levé + profondeur de la
 * chambre (chambre levée au fond). null si on ne peut pas le savoir.
 */
export function tamponDeLOuvrage(point) {
  const c = point?.chantier;
  if (!c) return null;
  if (Number.isFinite(c.tampon)) return c.tampon;
  if ((c.mode ?? 'tampon') === 'tampon' && Number.isFinite(c.altitudeLevee)) return c.altitudeLevee;
  return null;
}

/** Numéro suivant pour ce sens sur cette chambre (A1, A2… et S1, S2… comptés à part). noms : noms des points du projet. */
export function numeroDuRaccord(nomOuvrage, sens, noms) {
  // Les entrées levées avant la 0.537.0 (A1, A2) comptent aussi : la suivante est E3, jamais un 2e n° 1.
  const lettres = sens === 'arrivee' ? [SENS_RACCORD[sens][0], 'A'] : [SENS_RACCORD[sens][0]];
  let max = 0;
  for (const lettre of lettres) {
    const debut = `${nomOuvrage}-${lettre}`;
    for (const nom of noms) {
      if (!String(nom).startsWith(debut)) continue;
      const n = Number(String(nom).slice(debut.length));
      if (Number.isInteger(n) && n > max) max = n;
    }
  }
  return max + 1;
}

/** Nom du point d'une arrivée ou d'une sortie : nom de la chambre + « -A1 » ou « -S1 ». */
export function nomDuRaccord(nomOuvrage, sens, numero) {
  return `${nomOuvrage}-${SENS_RACCORD[sens][0]}${numero}`;
}

/**
 * Lit ce qui a été tapé pour une arrivée ou une sortie : saisie = { sens, profondeur (m, sous le tampon : obligatoire),
 * diametre (mm, facultatif), materiau, principale, chute, remarque } (textes). Renvoie { raccord } ou { erreur }.
 */
export function lireRaccord(saisie = {}) {
  if (!SENS_RACCORD[saisie.sens]) return { erreur: 'choisis Entrée ou Sortie' };
  const nombre = (valeur) => {
    const texte = String(valeur ?? '').trim().replace(',', '.');
    if (texte === '') return null;
    const n = Number(texte);
    return Number.isFinite(n) ? n : NaN;
  };
  const profondeur = nombre(saisie.profondeur);
  if (profondeur === null) return { erreur: 'tape la profondeur du FE sous le tampon' };
  if (!(profondeur >= 0)) return { erreur: 'la profondeur doit être un nombre de mètres (0 ou plus)' };
  const diametre = nombre(saisie.diametre);
  if (diametre !== null && !(diametre > 0)) return { erreur: 'le Ø doit être un nombre de mm plus grand que 0' };
  const raccord = { sens: saisie.sens, profondeur, principale: Boolean(saisie.principale), chute: Boolean(saisie.chute) };
  if (diametre !== null) raccord.diametre = diametre;
  if (String(saisie.materiau ?? '').trim()) raccord.materiau = String(saisie.materiau).trim();
  if (String(saisie.remarque ?? '').trim()) raccord.remarque = String(saisie.remarque).trim();
  return { raccord };
}

/** Texte court d'une arrivée ou d'une sortie sur le plan : « A1 ★ · Ø250 PVC · FE 410.860 · chute » (★ = principale). */
export function texteDuRaccord(attributs, filEau) {
  const r = attributs.raccord;
  const parties = [`${lettreDuRaccord(r)}${r.numero ?? ''}${r.principale ? ' ★' : ''}`];
  if (r.fourreaux?.length) parties.push(`${r.fourreaux.map((f) => `${f.nombre}${f.gaine ? ` × Ø${f.gaine}` : ''}`).join(' + ')}${r.disposition ? ` (${r.disposition})` : ''}`);
  if (attributs.diametre != null) parties.push(`Ø${attributs.diametre}${attributs.materiau ? ` ${attributs.materiau}` : ''}`);
  else if (attributs.materiau) parties.push(attributs.materiau);
  if (filEau != null && r.sens !== 'depart') parties.push(`FE ${filEau.toFixed(3)}`);
  if (r.chute) parties.push('chute');
  return parties.join(' · ');
}

/** Bout de trait qui part du bord de la chambre vers le tuyau (longueur en m) : [{ est, nord }, { est, nord }]. */
export function amorceDuRaccord(centre, bord, longueur = 0.5) {
  const dx = bord.est - centre.est, dy = bord.nord - centre.nord;
  const d = Math.hypot(dx, dy) || 1;
  return [{ est: bord.est, nord: bord.nord }, { est: bord.est + (dx / d) * longueur, nord: bord.nord + (dy / d) * longueur }];
}
