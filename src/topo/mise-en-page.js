// Mise en page commune des PDF (0.377.0, demande du 30.11 : « l'onglet de mise en page de Plans de chantier pour tous les
// exports PDF »). Un réglage par projet (projet.miseEnPage, part sur Drive avec le projet) : cartouche sur mesure, logos,
// texte au-dessus du cartouche, flèche du Nord, barre d'échelle, titre, indice, auteur. Mêmes réglages et mêmes dessins
// que Plans de chantier (topo/feuille-chantier.js, plans-chantier/feuille.js), mais en vrais traits (export/crayon-pdf.js).
// Calculs sans écran. Unités : mm de papier.
import { texteDuPoint } from './chantier.js';
import { reglagesElements, cartouchePersoDe, texteCartoucheDe, titrePageDe, listeLogos, hauteurTitrePage, hauteurTexteCartouche, tailleCartouche } from './feuille-chantier.js';

/** Réglages complétés de la mise en page du projet (valeurs de départ pour ce qui manque). */
export function reglagesMiseEnPage(projet) {
  const f = projet?.miseEnPage ?? {};
  return {
    ...reglagesElements(f),
    nord: f.nord !== false,
    barre: f.barre !== false,
    cartouchePerso: cartouchePersoDe(f.cartouchePerso),
    texteCartouche: texteCartoucheDe(f.texteCartouche),
    titrePage: titrePageDe(f.titrePage),
    logos: listeLogos(f),
    indice: f.indice ?? 'A',
    auteur: f.auteur ?? '',
    titre: f.titre ?? '',
    chantier: f.chantier ?? '',
    etiquettes: etiquettesDe(f.etiquettes),
  };
}

// 0.377.0 (demande du 30.11) : étiquettes des points dans les PDF : les infos voulues, un style et une taille.
export const CHAMPS_ETIQUETTE = [['nom', 'Nom'], ['altitude', 'Altitude'], ['libelle', 'Libellé / nature'], ['chantier', 'Ø, profondeur, FE / radier'], ['remarque', 'Remarque'], ['texte', 'Texte libre du point']];
export const STYLES_ETIQUETTE = [['simple', 'Texte seul'], ['encadre', 'Encadré'], ['bulle', 'Encadré avec trait vers le point']];

/** Réglage des étiquettes complété : { actif, champs, style, taille (pt, 4 à 12) }. Sans réglage : l'étiquette d'avant (nom). */
export function etiquettesDe(e) {
  const t = e && typeof e === 'object' ? e : {};
  const taille = Number(t.taille);
  return {
    actif: Boolean(t.actif),
    champs: Array.isArray(t.champs) ? CHAMPS_ETIQUETTE.map(([c]) => c).filter((c) => t.champs.includes(c)) : ['nom', 'texte'],
    style: STYLES_ETIQUETTE.some(([c]) => c === t.style) ? t.style : 'encadre',
    taille: Number.isFinite(taille) && taille > 0 ? Math.min(12, Math.max(4, taille)) : 6,
  };
}

/** Lignes de texte de l'étiquette d'un point selon les champs cochés (les vides sont sautées). */
export function lignesEtiquette(point, champs) {
  const c = point.chantier ?? {};
  const f3 = (v) => (Number.isFinite(v) ? (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3) : '');
  const morceaux = {
    nom: point.nom ?? '',
    altitude: f3(point.altitude),
    libelle: [c.libelle, c.nature].filter(Boolean).join(' '),
    chantier: point.chantier ? texteDuPoint(c, { filEau: c.filEau, radier: c.radier }) : '',
    remarque: c.remarque ?? point.remarque ?? '',
    texte: point.etiquette ?? '',
  };
  return champs.map((k) => String(morceaux[k] ?? '').trim()).filter(Boolean);
}

/** Taille des éléments d'une feuille (A3 = 1, A4 ≈ 0,71), comme Plans de chantier. */
export const tailleElements = (page) => Math.max(page.largeur, page.hauteur) / 420;

/**
 * Cartouche commun posé en bas d'une colonne (x, largeur) d'une feuille de hauteur « hauteurPage » avec une marge :
 * { cartouche, texteCartouche (ou null), haut (mm : la colonne s'arrête là) }. k : taille des éléments.
 */
export function cartoucheEnColonne({ x, largeur, hauteurPage, marge }, k, r) {
  // 0.409.0 (n° 44) : « taille A4 » : cartouche plus petit, collé à droite de la colonne
  const kc = tailleCartouche(k, r.cartoucheA4);
  const l = largeur * (kc / k);
  const xc = x + largeur - l;
  const h = 36 * kc;
  const cartouche = { x: xc, y: hauteurPage - marge - h, l, h };
  const ex = hauteurTexteCartouche(r.texteCartouche, kc);
  const texteCartouche = ex ? { x: xc, y: cartouche.y - ex, l, h: ex } : null;
  return { cartouche, texteCartouche, haut: cartouche.y - ex, kc };
}

/** Bandeau du titre posé en haut du cadre du plan { x, y, largeur, hauteur } (ou null si le titre n'est pas actif). */
export function titreDansCadre(cadre, k, r) {
  const h = hauteurTitrePage(r.titrePage, k);
  return h ? { x: cadre.x, y: cadre.y, l: cadre.largeur, h } : null;
}

/**
 * Champs du cartouche à partir du cartouche d'un export : { affaire, lieu, date, dessinePar, echelle, texteEchelle,
 * fichierPoints, titre }. format : « A4 paysage ». Le réglage du projet (titre, indice, auteur, chantier) passe devant.
 */
export function champsDuCartouche(cartouche = {}, r, format = '') {
  const affaire = r.chantier || [cartouche.affaire, cartouche.lieu].filter((t) => t && t !== '-').join(' - ');
  return {
    affaire,
    projet: cartouche.fichierPoints ? `Points : ${cartouche.fichierPoints}` : 'Coordonnées MN95 (m)',
    titre: r.titre || cartouche.titre || 'Plan',
    phase: cartouche.texteEchelle && !Number.isFinite(Number(cartouche.echelle)) ? cartouche.texteEchelle : '',
    echelle: Number.isFinite(Number(cartouche.echelle)) && cartouche.echelle ? cartouche.echelle : '',
    format,
    date: cartouche.date || new Date().toLocaleDateString('fr-CH'),
    indice: r.indice,
    auteur: r.auteur || (cartouche.dessinePar && cartouche.dessinePar !== '-' ? cartouche.dessinePar : ''),
  };
}

/** Réglage « sur mesure » du cartouche pour ces champs : l'échelle est cachée quand il n'y en a pas (3D, coupes à 2 échelles…). */
export function persoPourChamps(perso, champs) {
  if (champs.echelle) return perso;
  const base = perso ?? { champs: {} };
  return { ...base, champs: { ...base.champs, echelle: { ...(base.champs?.echelle ?? {}), visible: false } } };
}
