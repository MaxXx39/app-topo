// Métré (0.376.0, demande du 30.11, Intermédiaire) : un tableau de postes (comme un CAN : 1 à 3 numéros de référence,
// désignation, description, unité, quantité de la soumission) ; chaque poste a ses mesures (plusieurs dates, tapées ou
// dessinées sur le plan), une note et une coche « validé par le client ». Une mesure est toujours liée à un poste.
// Rangé dans le projet : projet.postesMetre (par affaire, avec les pastilles). Points : [est, nord] (m, MN95).
import { mesureRapide } from './mesure-rapide.js';

/** Unités proposées : [code, texte, sorte de mesure dessinée (ou null = tapée seulement)]. */
export const UNITES_METRE = [
  ['m', 'm', 'longueur'], ['m2', 'm²', 'surface'], ['m3', 'm³', null], ['pce', 'pce', 'nombre'],
  ['kg', 'kg', null], ['t', 't', null], ['h', 'h', null], ['gl', 'gl (global)', null],
];

export const texteUnite = (code) => UNITES_METRE.find(([c]) => c === code)?.[1] ?? code ?? '';

/** Sorte de mesure qu'on dessine sur le plan pour cette unité (longueur, surface, nombre) ou null. */
export const sorteDessinee = (unite) => UNITES_METRE.find(([c]) => c === unite)?.[2] ?? null;

/** 0.377.0 : couleurs proposées aux nouveaux postes (la première qui n'est pas déjà prise), au lieu de toujours rouge. */
export const COULEURS_POSTES = ['#dc2626', '#2563eb', '#16a34a', '#ea580c', '#7c3aed', '#0891b2', '#db2777', '#ca8a04', '#4f46e5', '#059669', '#b45309', '#475569'];

/** Première couleur de COULEURS_POSTES qu'aucun poste n'a encore (sinon on recommence la liste). */
export function couleurLibre(postes) {
  const prises = new Set((postes ?? []).map((p) => String(p.couleur ?? '').toLowerCase()));
  return COULEURS_POSTES.find((c) => !prises.has(c)) ?? COULEURS_POSTES[(postes?.length ?? 0) % COULEURS_POSTES.length];
}

/** Nouveau poste vide. */
export function nouveauPoste(id, couleur = COULEURS_POSTES[0]) {
  return { id, refs: ['', '', ''], designation: '', description: '', unite: 'm', prevu: null, mesures: [], note: '', validations: [], couleur, epaisseur: 3 };
}

/**
 * Validations du client (0.377.0, demande du 30.11) : une situation datée = une quantité validée ce jour-là, qui s'ajoute aux
 * précédentes (ex. 100 ml le 01.01.2027 puis encore 100 ml le 01.02.2027 = 200 ml validés). [{ id, date (AAAA-MM-JJ), quantite, note }].
 * Ancien poste (0.376.0 : valide = { oui, le }) : lu comme une seule validation de tout le métré à cette date.
 */
export function validationsPoste(poste) {
  if (Array.isArray(poste?.validations)) return poste.validations;
  if (poste?.valide?.oui) return [{ id: 'ancienne', date: poste.valide.le ?? '', quantite: totalPoste(poste), note: '' }];
  return [];
}

/** Total validé (somme des situations). */
export function totalValide(poste) {
  return validationsPoste(poste).reduce((s, v) => s + (Number.isFinite(v.quantite) ? v.quantite : 0), 0);
}

/** Validations triées par date (les plus anciennes d'abord), avec le cumul : [{ ...v, cumul }]. */
export function situationsCumulees(poste) {
  let cumul = 0;
  return [...validationsPoste(poste)].sort((a, b) => String(a.date).localeCompare(String(b.date))).map((v) => {
    cumul += Number.isFinite(v.quantite) ? v.quantite : 0;
    return { ...v, cumul };
  });
}

/** Nouvelle mesure tapée (quantité) ou dessinée (points), datée (AAAA-MM-JJ). */
export function nouvelleMesure(id, date, { sorte = 'tapee', quantite = null, points = [] } = {}) {
  return { id, date, sorte, quantite, points, note: '' };
}

/** Références jointes : « 211 · 101 · 1 » (les vides sautées). */
export function texteReferences(poste) {
  return (poste?.refs ?? []).map((r) => String(r ?? '').trim()).filter(Boolean).join(' · ');
}

/**
 * Quantité d'une mesure (dans l'unité du poste) : tapée = la valeur ; longueur = longueur à plat de la ligne (m) ;
 * surface = surface à plat de la figure fermée (m², 3 points au moins) ; nombre = nombre de points. null si incomplète.
 */
export function quantiteMesure(mesure) {
  if (mesure.sorte === 'tapee') return Number.isFinite(mesure.quantite) ? mesure.quantite : null;
  const pts = (mesure.points ?? []).map(([est, nord]) => ({ est, nord }));
  if (mesure.sorte === 'nombre') return pts.length || null;
  if (mesure.sorte === 'longueur') return pts.length >= 2 ? mesureRapide(pts, { fermee: false }).longueur2d : null;
  if (mesure.sorte === 'surface') return pts.length >= 3 ? mesureRapide(pts, { fermee: true }).ferme.surface2d : null;
  return null;
}

/** Total métré d'un poste (somme de ses mesures complètes). */
export function totalPoste(poste) {
  return (poste?.mesures ?? []).reduce((s, m) => s + (quantiteMesure(m) ?? 0), 0);
}

/** Écart métré − prévu : { valeur, pourcent (ou null si prévu vide ou 0) }, ou null sans quantité prévue. */
export function ecartPoste(poste) {
  if (!Number.isFinite(poste?.prevu)) return null;
  const valeur = totalPoste(poste) - poste.prevu;
  return { valeur, pourcent: poste.prevu ? (valeur / poste.prevu) * 100 : null };
}

/** Postes triés par références (numérique : 2 avant 10), puis désignation. */
export function trierPostes(postes) {
  const cle = (p) => (p.refs ?? []).map((r) => String(r ?? ''));
  return [...(postes ?? [])].sort((a, b) => {
    const [x, y] = [cle(a), cle(b)];
    for (let i = 0; i < 3; i++) {
      const c = (x[i] ?? '').localeCompare(y[i] ?? '', 'fr', { numeric: true });
      if (c) return c;
    }
    return String(a.designation ?? '').localeCompare(String(b.designation ?? ''), 'fr');
  });
}

/** CSV (point-virgule) du métré : une ligne par mesure, et une ligne par poste sans mesure. */
export function csvMetre(postes) {
  const c = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const n = (v) => (Number.isFinite(v) ? (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3) : '');
  const lignes = [['Réf. 1', 'Réf. 2', 'Réf. 3', 'Désignation', 'Unité', 'Prévu', 'Métré (total)', 'Date', 'Mesure', 'Quantité', 'Note', 'Validé (total)', 'Validations'].map(c).join(';')];
  for (const p of trierPostes(postes)) {
    const tete = [...[0, 1, 2].map((i) => c(p.refs?.[i])), c(p.designation), c(texteUnite(p.unite)), n(p.prevu), n(totalPoste(p))];
    const situations = situationsCumulees(p).map((v) => `${v.date}: ${n(v.quantite)}`).join(' / ');
    const valide = `${n(totalValide(p))};${c(situations)}`;
    const mesures = p.mesures?.length ? p.mesures : [null];
    for (const m of mesures) lignes.push([...tete, c(m?.date), c(m ? (m.sorte === 'tapee' ? 'tapée' : `dessinée (${m.sorte})`) : ''), n(m ? quantiteMesure(m) : null), c(m?.note), valide].join(';'));
  }
  return lignes.join('\r\n');
}

/**
 * 0.482.0 (n° 153) : tracé d'une mesure du poste repris d'une Mesure rapide enregistrée
 * (projet.mesuresRapides : { nom, fermee, points: [{ est, nord }] }, m MN95). sorte = 'longueur', 'surface' ou 'nombre'.
 * Longueur : la ligne (fermée : le tour, le 1er point remis à la fin) ; surface : le contour (au moins 3 points) ;
 * nombre : les points. Renvoie { points: [[e, n]…], note } ou { erreur } (texte).
 */
export function traceDepuisMesureRapide(mr, sorte) {
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const pts = (mr?.points ?? []).filter((p) => Number.isFinite(p?.est) && Number.isFinite(p?.nord)).map((p) => [r3(p.est), r3(p.nord)]);
  const note = `Mesure rapide « ${String(mr?.nom ?? '').trim() || 'sans nom'} »`;
  if (sorte === 'nombre') return pts.length ? { points: pts, note } : { erreur: 'Cette mesure rapide n\'a aucun point.' };
  if (sorte === 'surface') return pts.length >= 3 ? { points: pts, note } : { erreur: 'Une surface a au moins 3 points.' };
  if (sorte === 'longueur') {
    if (pts.length < 2) return { erreur: 'Une longueur a au moins 2 points.' };
    return { points: mr.fermee && pts.length >= 3 ? [...pts, pts[0]] : pts, note };
  }
  return { erreur: 'Unité sans dessin : quantité tapée.' };
}

/**
 * 0.483.0 (n° 153) : poignée d'une mesure dessinée sous le doigt (comme Plans de chantier) : un sommet (carré) ou le « + »
 * au milieu d'un côté (longueur : n − 1 côtés ; surface : n côtés ; nombre : pas de « + »). mesures : [{ id, sorte, points }] ;
 * pos [e, n] ; tolerance en m. Renvoie { id, index, plus } (plus : le nouveau point va après index) ou null. Les sommets d'abord.
 */
export function poigneeMesureSous(mesures, pos, tolerance) {
  let meilleur = null;
  const voir = (id, index, plus, p) => {
    const d = Math.hypot(p[0] - pos[0], p[1] - pos[1]);
    if (d <= tolerance && (!meilleur || d < meilleur.d - 1e-9)) meilleur = { id, index, plus, d };
  };
  for (const m of mesures) if (m.sorte !== 'tapee') (m.points ?? []).forEach((p, i) => voir(m.id, i, false, p));
  if (meilleur) return { id: meilleur.id, index: meilleur.index, plus: false };
  for (const m of mesures) {
    for (const c of milieuxMesure(m)) voir(m.id, c.index, true, c.milieu);
  }
  return meilleur && { id: meilleur.id, index: meilleur.index, plus: true };
}

/** Milieux des côtés d'une mesure dessinée : [{ index (côté index → index + 1), milieu [e, n] }]. */
export function milieuxMesure(m) {
  const pts = m?.points ?? [];
  if (!['longueur', 'surface'].includes(m?.sorte) || pts.length < 2) return [];
  const cotes = m.sorte === 'surface' && pts.length >= 3 ? pts.length : pts.length - 1;
  const res = [];
  for (let i = 0; i < cotes; i += 1) {
    const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
    res.push({ index: i, milieu: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
  }
  return res;
}
