// Plans de chantier montrés sur le plan (0.374.0, demande du 30.11, Intermédiaire) : dans le menu « Plan », catégorie
// « Plans de chantier », une case et une phase (une à la fois) par plan. Seuls les éléments dessinés dans l'appli
// Plans de chantier sont montrés (pas leur fond, leurs plans ou points : le plan les gère déjà ; pas les lignes de
// construction). Le choix (montré, phase) est gardé par appareil : topo-plans-chantier-plan { idProjet: { idPlan: … } }.
import { objetsVus } from '../topo/plan-chantier.js';
import { dessinerObjets, symboleDeLObjet } from '../plans-chantier/dessin.js';
import { planAccrochableDuChantier } from '../topo/accroches-chantier.js';
import { chargerBibliothequeBase } from '../plans-chantier/bibliotheque.js';
import { couleursEntreprise } from '../topo/entreprise.js';
import { metresParMm } from '../topo/plan-chantier.js';

const CLE = 'topo-plans-chantier-plan';

function toutLire() {
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

/** Choix de ce projet : { idPlan: { visible, phase } }. */
export function lireChoixPlansChantier(idProjet) {
  return toutLire()[idProjet] ?? {};
}

/** Change le choix d'un plan de chantier (champs : visible et / ou phase). */
export function ecrireChoixPlanChantier(idProjet, idPlan, champs) {
  const tout = toutLire();
  tout[idProjet] = { ...(tout[idProjet] ?? {}), [idPlan]: { ...(tout[idProjet]?.[idPlan] ?? {}), ...champs } };
  try {
    localStorage.setItem(CLE, JSON.stringify(tout));
  } catch {
    // stockage plein ou bloqué : le choix vaut jusqu'à la fermeture
  }
}

/** Phase montrée : celle choisie si elle existe encore, sinon la phase active du plan, sinon la première. */
export function phaseMontree(pc, choisie) {
  const phases = pc.phases ?? [];
  if (phases.some((p) => p.id === choisie)) return choisie;
  if (phases.some((p) => p.id === pc.phaseActive)) return pc.phaseActive;
  return phases[0]?.id ?? null;
}

/** Éléments du plan de chantier à montrer dans cette phase (comme dans l'appli, sans les lignes de construction). */
export function objetsPourLePlan(pc, phase) {
  const objets = phase ? objetsVus(pc, phase) : pc.objets ?? [];
  return objets.filter((o) => o.type !== 'construction');
}

/**
 * Menu et dessin pour le plan. plans : plans de chantier de l'affaire ; choix : lireChoixPlansChantier.
 * Renvoie { menu: [{ id, nom, visible, phase, phases, pastilles }], dessin: [{ id, pc, objets, signature }] }.
 */
export function preparerPlansChantier(plans, choix) {
  const menu = [];
  const dessin = [];
  for (const pc of plans ?? []) {
    const c = choix[pc.id] ?? {};
    const phase = phaseMontree(pc, c.phase);
    const visible = c.visible === true; // caché au départ
    menu.push({ id: pc.id, nom: pc.nom ?? 'Plan de chantier', visible, phase, phases: (pc.phases ?? []).map((p) => ({ id: p.id, nom: p.nom ?? 'Phase' })), pastilles: pc.pastilles });
    if (visible) {
      const objets = objetsPourLePlan(pc, phase);
      dessin.push({ id: pc.id, pc, objets, signature: `${pc.id}:${phase}:${objets.length}:${JSON.stringify(objets).length}` });
    }
  }
  return { menu, dessin };
}

let bibliotheque = null; // symboles livrés (chargés une fois)
let chargement = null;
let couleursChargees = null;
/** 0.406.0 : les couleurs du fichier entreprise ont changé : les symboles livrés sont rechargés à leurs nouvelles couleurs. */
function verifierCouleurs() {
  if (couleursChargees === couleursEntreprise()) return;
  couleursChargees = couleursEntreprise();
  bibliotheque = null;
  chargement = null;
}

/**
 * Dessine les plans de chantier sur le canvas du plan (ctx réglé en pixels CSS). symbolesProjet : projet.symboles.
 * Les symboles livrés sont chargés à la première fois : quandCharge() est alors appelé pour redessiner.
 */
export function dessinerPlansChantierSurPlan(ctx, vue, liste, symbolesProjet, quandCharge) {
  verifierCouleurs();
  if (!bibliotheque) {
    chargement ??= chargerBibliothequeBase().then((b) => {
      bibliotheque = b;
      quandCharge?.();
    });
  }
  const bib = [...(bibliotheque ?? []), ...(symbolesProjet ?? [])];
  for (const { pc, objets } of liste) dessinerObjets({ ctx, vue, pc, bib, mm: vue.echelle * metresParMm(pc) }, objets);
}

/**
 * 0.383.0 : symboles (livrés + du projet) pour la fenêtre 3D. Les symboles livrés sont chargés à la première fois :
 * quandCharge() est alors appelé (la 3D se refait).
 */
export function bibliothequePlansChantier(symbolesProjet, quandCharge) {
  verifierCouleurs();
  if (!bibliotheque) {
    chargement ??= chargerBibliothequeBase().then((b) => {
      bibliotheque = b;
    });
    chargement.then(() => quandCharge?.());
  }
  return [...(bibliotheque ?? []), ...(symbolesProjet ?? [])];
}

/** Vrai quand les symboles livrés sont chargés (pour la signature du dessin). */
export const bibliothequeChargee = () => Boolean(bibliotheque);

let memoAccroches = { cle: null, plans: [] };

/**
 * 0.394.0 : plans de chantier montrés sur le plan (dessin de preparerPlansChantier), en plans où l'on peut accrocher
 * (Implanter › Point, Ligne, abscisse, comme un DXF). Gardés tant que rien ne change (appelé à chaque toucher).
 */
export function plansChantierAccrochables(dessin, symbolesProjet) {
  const bib = bibliothequePlansChantier(symbolesProjet);
  const cle = `${bibliothequeChargee() ? 'b' : ''}${(symbolesProjet ?? []).length}|${(dessin ?? []).map((d) => d.signature).join('|')}`;
  if (memoAccroches.cle !== cle) {
    const plans = (dessin ?? []).map((d) => planAccrochableDuChantier(d.pc, d.objets, (o) => symboleDeLObjet(bib, o))).filter(Boolean);
    memoAccroches = { cle, plans };
  }
  return memoAccroches.plans;
}
