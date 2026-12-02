// Fenêtre « Plan compliqué » (0.391.0) : commune au Calage de plans et à Importer › Plan DXF, dans tous les modes.
import { demanderChoix } from './choix.js';
import { difficultesDuPlan } from '../topo/plan-complique.js';

/**
 * Vrai si on continue avec ce plan : plan simple, ou « Continuer quand même » choisi dans la fenêtre qui liste ses
 * problèmes. Faux = « Annuler » (nettoyer le plan dans AutoCAD puis recommencer).
 */
export async function accepterPlanComplique(plan, nomFichier) {
  const raisons = difficultesDuPlan(plan);
  if (!raisons.length) return true;
  const choix = await demanderChoix({
    titre: `Plan compliqué : « ${nomFichier} »`,
    texte: raisons.join(' '),
    boutons: [
      { cle: 'annuler', texte: 'Annuler', detail: 'nettoyer le plan dans AutoCAD (PURGER, enlever masques et images), puis recommencer', principal: true },
      { cle: 'continuer', texte: 'Continuer quand même', detail: 'le plan sera montré sans ces objets' },
    ],
  });
  return choix === 'continuer';
}
