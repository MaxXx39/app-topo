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

/** Nouveau poste vide. */
export function nouveauPoste(id) {
  return { id, refs: ['', '', ''], designation: '', description: '', unite: 'm', prevu: null, mesures: [], note: '', valide: null, couleur: '#dc2626', epaisseur: 3 };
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
  const lignes = [['Réf. 1', 'Réf. 2', 'Réf. 3', 'Désignation', 'Unité', 'Prévu', 'Métré (total)', 'Date', 'Mesure', 'Quantité', 'Note', 'Validé client'].map(c).join(';')];
  for (const p of trierPostes(postes)) {
    const tete = [...[0, 1, 2].map((i) => c(p.refs?.[i])), c(p.designation), c(texteUnite(p.unite)), n(p.prevu), n(totalPoste(p))];
    const valide = p.valide?.oui ? c(`oui ${p.valide.le ?? ''}`.trim()) : c('');
    const mesures = p.mesures?.length ? p.mesures : [null];
    for (const m of mesures) lignes.push([...tete, c(m?.date), c(m ? (m.sorte === 'tapee' ? 'tapée' : `dessinée (${m.sorte})`) : ''), n(m ? quantiteMesure(m) : null), c(m?.note), valide].join(';'));
  }
  return lignes.join('\r\n');
}
