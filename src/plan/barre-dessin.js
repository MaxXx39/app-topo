// 0.482.0 (n° 153, « même accroche, ortho… que Plans de chantier » ; « harmoniser dans toutes les applis où il y a du dessin ») :
// groupes « Accroche » et « Ortho » de la bande du bas, les mêmes que Plans de chantier (mêmes boutons, mêmes icônes, même
// allure), pour les autres applis qui dessinent (Métré d'abord). Le point pris : topo/accroche-dessin.js.
import { echapper } from '../outils/echapper.js';
import { pointAccrocheDessin } from '../topo/accroche-dessin.js';

const ico = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICONES_ACCROCHE = {
  point: '<rect x="5" y="5" width="14" height="14" rx="1"/><circle cx="12" cy="12" r="2.2"/>',
  sommet: '<rect x="6" y="6" width="12" height="12"/>',
  milieu: '<path d="M12 5L19 18H5Z"/>',
  ligne: '<path d="M4 19L20 5"/><circle cx="12" cy="12" r="2.4"/>',
  croisement: '<path d="M5 5L19 19M19 5L5 19"/><rect x="8.5" y="8.5" width="7" height="7"/>',
  perpendiculaire: '<path d="M5 19H19M12 19V6"/><path d="M12 15H16V19"/>',
  centre: '<circle cx="12" cy="12" r="8"/><path d="M10 12H14M12 10V14"/>',
};
const ACCROCHES = [['point', 'Accroche : point levé', 'Point'], ['sommet', 'Accroche : sommet', 'Sommet'], ['milieu', 'Accroche : milieu', 'Milieu'],
  ['ligne', 'Accroche : sur la ligne', 'Ligne'], ['croisement', 'Accroche : croisement', 'Croisem.'], ['perpendiculaire', 'Accroche : perpendiculaire', 'Perpend.'],
  ['centre', 'Accroche : centre d\'un cercle', 'Centre']];

/**
 * acces : { message(texte, durée), apres() : redessiner / remettre la bande à jour, extra() : HTML ajouté après Ortho (ex. Survol),
 *   modes (0.484.0) : accroches montrées (par défaut les 6 de Plans de chantier ; 'centre' = centre d'un cercle, Mesure rapide),
 *   avant() : HTML mis avant le groupe Accroche (ex. GNSS, Manuel, Centre pts de Mesure rapide) }.
 */
export function creerBarreDessin(acces = {}) {
  const PAR_DEFAUT = ['point', 'sommet', 'milieu', 'ligne', 'croisement', 'perpendiculaire'];
  const lesModes = () => (typeof acces.modes === 'function' ? acces.modes() : acces.modes) ?? PAR_DEFAUT;
  const etat = { accroches: new Set(['point', 'sommet']), mode: 'aucun', angle: 0, angleMemo: 0, attenteRepere: false };
  const bt = (attrs, icone, titre, court, actif) => `<button type="button" class="outil-ruban ${actif ? 'actif' : ''}" ${attrs} title="${echapper(titre)}" aria-label="${echapper(titre)}" aria-pressed="${Boolean(actif)}">${ico(icone)}<span>${court}</span></button>`;
  const groupe = (titre, html, classe = '') => `<div class="groupe-ruban ${classe}" role="group" aria-label="${titre}"><span class="mini-titre">${titre}</span>${html}</div>`;
  const regler = (mode) => {
    etat.mode = mode;
    etat.attenteRepere = false;
    etat.angle = mode === 'repere' ? etat.angleMemo : 0;
  };
  const api = {
    orthoActif: () => etat.mode !== 'aucun',
    angle: () => etat.angle,
    attendRepere: () => etat.attenteRepere,
    accroches: () => new Set([...etat.accroches].filter((c) => lesModes().includes(c))),
    html() {
      return `${acces.avant?.() ?? ''}${groupe('Accroche', ACCROCHES.filter(([c]) => lesModes().includes(c)).map(([c, titre, court]) => bt(`data-accroche="${c}"`, ICONES_ACCROCHE[c], titre, court, etat.accroches.has(c))).join(''), 'groupe-accroches')}
        ${groupe('Ortho', `${bt('data-action="ortho"', '<path d="M5 5V19H19"/><path d="M5 14H10V19"/>', 'Ortho (F8) : le dessin est aimanté aux directions N / S / E / O ou à celles du repère', 'Ortho F8', etat.mode !== 'aucun')}
          ${bt('data-action="ortho-zero"', '<path d="M12 3V21M3 12H21"/><path d="M12 3L9.5 7H14.5Z"/>', 'Repère à 0° : Nord / Sud / Est / Ouest', 'N S E O', etat.mode === 'nseo' && !etat.attenteRepere)}
          ${bt('data-action="ortho-repere"', '<path d="M3 17L21 7"/><path d="M14 12V20L16.4 17.6L19 20.6"/>', 'Repère de l\'Ortho = l\'angle d\'une ligne cliquée', 'Repère', etat.attenteRepere || etat.mode === 'repere')}
          <label class="champ-ortho-angle" title="Angle du repère de l'Ortho en degrés (0 = Nord / Sud / Est / Ouest)"><span>°</span><input type="number" step="0.1" value="${etat.angle}" data-reglage="orthoAngle" class="champ-ortho" aria-label="Angle du repère de l'Ortho"></label>`)}
        ${acces.extra?.() ?? ''}`;
    },
    /** F8 / bouton Ortho : rien → N S E O → repère (si un repère a été choisi) → rien. */
    cycler() {
      if (etat.mode === 'aucun') regler('nseo');
      else if (etat.mode === 'nseo' && etat.angleMemo) regler('repere');
      else regler('aucun');
      acces.apres?.();
    },
    /** Un bouton de la bande touché : vrai s'il est pour la barre. */
    clic(bouton) {
      if (!bouton) return false;
      if (bouton.dataset.accroche) {
        const a = bouton.dataset.accroche;
        if (etat.accroches.has(a)) etat.accroches.delete(a); else etat.accroches.add(a);
        acces.apres?.();
        return true;
      }
      const action = bouton.dataset.action;
      if (action === 'ortho') { api.cycler(); return true; }
      if (action === 'ortho-zero') {
        regler(etat.mode === 'nseo' ? 'aucun' : 'nseo');
        acces.message?.(etat.mode === 'nseo' ? 'Ortho : repère à 0° (Nord / Sud / Est / Ouest).' : 'Ortho coupé.', 2500);
        acces.apres?.();
        return true;
      }
      if (action === 'ortho-repere') {
        if (etat.mode === 'repere' && !etat.attenteRepere) regler('aucun');
        else {
          etat.attenteRepere = !etat.attenteRepere;
          if (etat.mode === 'aucun') etat.mode = 'nseo';
        }
        if (etat.attenteRepere) acces.message?.('Cliquez une ligne du plan : son angle devient le repère de l\'Ortho.', 4000);
        acces.apres?.();
        return true;
      }
      return false;
    },
    /** Champ d'angle changé : vrai s'il est pour la barre. */
    changer(champ) {
      if (champ?.dataset?.reglage !== 'orthoAngle') return false;
      const v = Number(String(champ.value).replace(',', '.'));
      etat.angleMemo = Number.isFinite(v) ? Math.round(v * 100) / 100 : 0;
      regler(etat.angleMemo ? 'repere' : 'nseo');
      acces.apres?.();
      return true;
    },
    /** Pendant « Repère » : le segment cliqué [[e, n], [e, n]] (ou null) donne l'angle. */
    choisirRepere(seg) {
      etat.attenteRepere = false;
      if (!seg) {
        acces.message?.('Aucune ligne ici : l\'angle de repère n\'a pas changé.', 3000);
      } else {
        const a = (Math.atan2(seg[1][1] - seg[0][1], seg[1][0] - seg[0][0]) * 180) / Math.PI;
        etat.angleMemo = Math.round((((a % 180) + 180) % 180) * 100) / 100;
        regler('repere');
        acces.message?.(`Repère de l'Ortho : ${etat.angle}° (angle de la ligne cliquée)`, 3500);
      }
      acces.apres?.();
    },
    /** Point pris au clic (voir pointAccrocheDessin) : { est, nord, mode } ou null (point libre). */
    point({ position, tolerance, points, sources, dernier }) {
      return pointAccrocheDessin({ position, tolerance, accroches: api.accroches(), points, sources, dernier, ortho: { actif: etat.mode !== 'aucun', angle: etat.angle } });
    },
    /** Carré orange de l'accroche (comme Plans de chantier) ; q = point écran { x, y }. */
    dessinerMarque(ctx, q) {
      if (!q) return;
      ctx.save();
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.strokeRect(q.x - 6, q.y - 6, 12, 12);
      ctx.restore();
    },
  };
  return api;
}
