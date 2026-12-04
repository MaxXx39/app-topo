// Outils communs des lignes de construction (0.377.0, demande du 30.11) : Ortho, Construction (2 clics), Décaler, Prolonger,
// Ajuster, Couper, Copier (0.402.0), Effacer, couleur. Mêmes gestes que Plans de chantier. Branché d'abord dans Métré ; à brancher dans
// Plateformes et Lever. Calculs : topo/constructions.js. Les lignes sont rangées par l'appli (ex. projet.constructionsMetre).
import { echapper } from '../outils/echapper.js';
import { orthoDepuis, ligneProche, decalerVers, prolongerJusqua, couperA, lignesPourAccroche } from '../topo/constructions.js';
import { ajusterAuxLimites } from '../topo/modifier-plan.js';
import { aAcces } from '../reglages/reglages.js';

const ICONES = {
  ortho: '<path d="M5 4v15h15"/><path d="M9 15h3v-3"/>',
  tracer: '<path d="M3 20L21 4" stroke-dasharray="3 3"/>',
  decaler: '<path d="M3 17L17 3M7 21L21 7"/>',
  prolonger: '<path d="M3 12h12"/><path d="M15 12h6" stroke-dasharray="2 2"/><path d="M21 6v12"/>',
  ajuster: '<path d="M3 12h10"/><path d="M13 6v12"/><path d="M15 12h6" stroke-dasharray="2 2" opacity=".4"/>',
  couper: '<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="M8.5 8.5 20 18M8.5 15.5 20 6"/>',
  effacer: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  copier: '<rect x="3" y="3" width="11" height="11" rx="1.5"/><rect x="10" y="10" width="11" height="11" rx="1.5" opacity=".6"/>',
};
const NOMS = { tracer: 'Construction', decaler: 'Décaler', prolonger: 'Prolonger', ajuster: 'Ajuster', couper: 'Couper', copier: 'Copier', effacer: 'Effacer' };
const AIDES = {
  ortho: 'Ortho (F8) : traits horizontaux ou verticaux',
  tracer: 'Ligne de construction : 2 clics (elle sert à l\'accroche)',
  decaler: 'Décaler une ligne de construction : touchez-la, puis le côté',
  prolonger: 'Prolonger une ligne jusqu\'à la ligne qu\'elle rencontre : touchez le bout',
  ajuster: 'Ajuster : touchez d\'abord la limite (une ligne du plan ou de construction), puis chaque ligne de construction à couper, sur le morceau à enlever',
  couper: 'Couper une ligne en deux à l\'endroit touché',
  copier: 'Copier avec point de base : touchez les lignes, OK, le point de base, puis chaque endroit où poser une copie',
  effacer: 'Effacer une ligne de construction',
};
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

/**
 * lignes() : tableau (modifiable) des lignes de construction de l'appli ; nouvelId() ; enregistrer() après un changement ;
 * message(texte, durée) ; peutModifier() ; limites(pos, tol) : autres lignes [[e, n], …] du plan pour Prolonger / Ajuster.
 */
export function creerOutilsConstruction({ lignes, nouvelId, enregistrer, message = () => {}, peutModifier = () => true, limites = () => [], orthoHote = null }) {
  // orthoHote() (facultatif) : l'appli a déjà son bouton Ortho (Plateformes) ; on suit le sien et le nôtre n'est pas montré.
  const orthoActif = () => (orthoHote ? Boolean(orthoHote()) : etat.ortho);
  const etat = { outil: null, ortho: false, couleur: '#0891b2', distance: '1', debut: null, choisie: null, curseur: null, limite: null, copie: null };

  const toutes = () => lignes();
  const fin = () => {
    etat.debut = null;
    etat.choisie = null;
    etat.limite = null; // 0.399.0 : Ajuster : la limite choisie ([[e, n], …])
    etat.copie = null; // 0.402.0 : Copier : { ids: lignes à copier, base: [e, n] | null, prete: vrai après OK }
  };

  function htmlBoutons() {
    const b = (cle, texte) => `<button type="button" class="outil-ruban ${(cle === 'ortho' ? etat.ortho : etat.outil === cle) ? 'actif' : ''}" data-construction="${cle}" title="${echapper(AIDES[cle])}" aria-pressed="${cle === 'ortho' ? etat.ortho : etat.outil === cle}">${svg(ICONES[cle])}<span>${texte}</span></button>`;
    return `<div class="groupe-ruban groupe-construction">${orthoHote ? '' : b('ortho', 'Ortho')}${b('tracer', 'Constr.')}${b('decaler', 'Décaler')}
      <label class="champ-construction" title="Distance du décalage (m)"><input type="text" inputmode="decimal" data-construction-champ="distance" value="${echapper(etat.distance)}" aria-label="Distance du décalage (m)">m</label>
      ${b('prolonger', 'Prolonger')}${b('ajuster', 'Ajuster')}${b('couper', 'Couper')}${aAcces('intermediaire') ? b('copier', 'Copier') : ''}${etat.outil === 'copier' ? '<button type="button" class="outil-ruban" data-construction="copier-ok" title="Copier : les lignes touchées sont prises, touchez ensuite le point de base"><span>OK ›</span></button>' : ''}${b('effacer', 'Effacer')}
      <label class="champ-construction" title="Couleur des nouvelles lignes de construction"><input type="color" data-construction-champ="couleur" value="${echapper(etat.couleur)}" aria-label="Couleur des lignes de construction"></label></div>`;
  }

  /** Bouton touché : ortho bascule ; un outil se choisit (le retoucher = l'arrêter). */
  function basculer(cle) {
    if (cle === 'copier-ok') return validerCopie();
    if (cle === 'ortho') etat.ortho = !etat.ortho;
    else etat.outil = etat.outil === cle ? null : cle;
    fin();
  }
  function changer(champ, valeur) {
    if (champ === 'couleur') etat.couleur = valeur;
    if (champ === 'distance') etat.distance = String(valeur ?? '').trim();
  }
  function arreter() {
    etat.outil = null;
    fin();
  }

  function consigne() {
    const o = etat.outil;
    if (!o) return null;
    if (o === 'tracer') return etat.debut ? 'Construction : cliquez le 2e point.' : 'Construction : cliquez le 1er point.';
    if (o === 'decaler') return etat.choisie != null ? `Décaler de ${etat.distance || '?'} m : cliquez le côté.` : 'Décaler : touchez une ligne de construction.';
    if (o === 'copier') {
      const c = etat.copie;
      if (c?.base) return 'Copier : touchez chaque endroit où poser une copie (accroches actives). Retoucher Copier = recommencer.';
      if (c?.prete) return 'Copier : touchez le point de base (accroches actives), par ex. un bout de ligne.';
      return `Copier : touchez la ou les lignes de construction à copier${c?.ids.length ? ` (${c.ids.length} choisie${c.ids.length > 1 ? 's' : ''})` : ''}, puis OK.`;
    }
    if (o === 'ajuster') return etat.limite ? 'Ajuster : touchez chaque ligne de construction à couper, sur le morceau à enlever.' : 'Ajuster : touchez d\'abord la limite (ligne jusqu\'où couper).';
    return `${NOMS[o]} : ${AIDES[o].split(':').slice(1).join(':').trim() || AIDES[o]}`;
  }

  /** Ortho appliqué au point pos ([e, n]) depuis le point d'avant (s'il y en a un et si Ortho est allumé). */
  function ortho(depuis, pos) {
    return orthoActif() && depuis ? orthoDepuis(depuis, pos) : pos;
  }

  function autresLimites(i, pos, tol) {
    return [...toutes().filter((_, k) => k !== i).map((l) => l.p), ...(limites(pos, tol) ?? [])];
  }

  /** Clic sur le plan quand un outil est choisi : pos = point accroché [e, n], brut = point sans accroche ; tol en m. Vrai si utilisé. */
  function clic(pos, brut, tol) {
    const o = etat.outil;
    if (!o) return false;
    if (o === 'tracer') {
      const p = ortho(etat.debut, pos);
      if (!etat.debut) {
        etat.debut = p;
        return true;
      }
      if (Math.hypot(p[0] - etat.debut[0], p[1] - etat.debut[1]) < 1e-3) return true;
      if (!peutModifier()) return true;
      toutes().push({ id: nouvelId(), p: [etat.debut, p].map(([e, n]) => [Math.round(e * 1000) / 1000, Math.round(n * 1000) / 1000]), couleur: etat.couleur });
      etat.debut = null;
      enregistrer();
      return true;
    }
    if (o === 'ajuster') return clicAjuster(brut, tol);
    if (o === 'copier') return clicCopier(pos, brut, tol);
    const proche = ligneProche(toutes(), brut, tol);
    if (o === 'decaler') {
      if (etat.choisie == null) {
        if (!proche) message('Touchez une ligne de construction.', 2500);
        else etat.choisie = toutes()[proche.i].id;
        return true;
      }
      const ligne = toutes().find((l) => l.id === etat.choisie);
      const d = Number(String(etat.distance).replace(',', '.'));
      if (!ligne || !(d > 0)) {
        message('Distance du décalage illisible (exemple : 1.5).', 3000);
        return true;
      }
      if (!peutModifier()) return true;
      toutes().push({ id: nouvelId(), p: decalerVers(ligne, d, brut), couleur: ligne.couleur ?? etat.couleur });
      etat.choisie = null;
      enregistrer();
      return true;
    }
    if (!proche) {
      message('Touchez une ligne de construction.', 2500);
      return true;
    }
    const ligne = toutes()[proche.i];
    if (!peutModifier()) return true;
    if (o === 'effacer') toutes().splice(proche.i, 1);
    else if (o === 'couper') {
      const morceaux = couperA(ligne.p, brut);
      if (!morceaux) return (message('Touchez la ligne plus loin de son bout.', 2500), true);
      toutes().splice(proche.i, 1, { ...ligne, p: morceaux[0] }, { ...ligne, id: nouvelId(), p: morceaux[1] });
    } else {
      const lim = autresLimites(proche.i, brut, tol * 200);
      const res = prolongerJusqua(ligne.p, brut, lim);
      if (!res) return (message('Aucune ligne rencontrée en prolongeant.', 3000), true);
      ligne.p = res;
    }
    enregistrer();
    return true;
  }

  /**
   * Ajuster (0.399.0, demande du 02.12 : comme AutoCAD) : 1er toucher = la limite (ligne de construction ou ligne du plan) ;
   * ensuite chaque toucher sur une ligne de construction enlève le morceau touché jusqu'à la limite. Retoucher Ajuster =
   * changer de limite.
   */
  function clicAjuster(brut, tol) {
    if (!etat.limite) {
      const candidates = [...toutes(), ...(limites(brut, tol) ?? []).map((p) => ({ p }))];
      const proche = ligneProche(candidates, brut, tol);
      if (!proche) return (message('Touchez d\'abord la limite : une ligne du plan ou de construction.', 2500), true);
      etat.limite = candidates[proche.i].p.map((q) => [...q]); // copie : la limite ne bouge pas si on la coupe ensuite
      return true;
    }
    const proche = ligneProche(toutes(), brut, tol);
    if (!proche) return (message('Touchez une ligne de construction, sur le morceau à enlever.', 2500), true);
    const ligne = toutes()[proche.i];
    const morceaux = ajusterAuxLimites(ligne.p, brut, [etat.limite]);
    if (!morceaux) return (message('La limite ne traverse pas cette ligne (ni son prolongement).', 3000), true);
    if (!peutModifier()) return true;
    toutes().splice(proche.i, 1, { ...ligne, p: morceaux[0] }, ...morceaux.slice(1).map((m) => ({ ...ligne, id: nouvelId(), p: m })));
    enregistrer();
    return true;
  }

  /**
   * Copier avec point de base (0.402.0, demande n° 38, comme AutoCAD) : 1) toucher la ou les lignes (retoucher = l'enlever),
   * OK (ou Entrée) ; 2) le point de base ; 3) chaque endroit où poser une copie : autant de copies qu'on veut.
   */
  function validerCopie() {
    if (etat.outil !== 'copier') return false;
    if (!etat.copie?.ids.length) return (message('Copier : touchez d\'abord la ou les lignes de construction à copier.', 2500), true);
    etat.copie.prete = true;
    return true;
  }
  /** Les lignes copiées telles qu'elles seraient posées au point pos (Ortho depuis le point de base). */
  function copiesA(pos) {
    const c = etat.copie;
    if (!c?.base || !pos) return [];
    const q = ortho(c.base, pos);
    const dx = q[0] - c.base[0], dy = q[1] - c.base[1];
    const arrondi = (v) => Math.round(v * 1000) / 1000;
    return toutes().filter((l) => c.ids.includes(l.id)).map((l) => ({ ...l, p: l.p.map(([e, n]) => [arrondi(e + dx), arrondi(n + dy)]) }));
  }
  function clicCopier(pos, brut, tol) {
    if (!etat.copie) etat.copie = { ids: [], base: null, prete: false };
    const c = etat.copie;
    if (!c.prete) {
      const proche = ligneProche(toutes(), brut, tol);
      if (!proche) return (message('Copier : touchez une ligne de construction (puis OK).', 2500), true);
      const id = toutes()[proche.i].id;
      c.ids = c.ids.includes(id) ? c.ids.filter((x) => x !== id) : [...c.ids, id];
      return true;
    }
    if (!c.base) {
      c.base = [pos[0], pos[1]];
      return true;
    }
    const copies = copiesA(pos);
    if (!copies.length || !peutModifier()) return true;
    toutes().push(...copies.map((l) => ({ ...l, id: nouvelId() })));
    enregistrer();
    return true;
  }

  /** Point sous la souris (pour l'aperçu du 2e point). */
  function apercu(pos) {
    etat.curseur = pos;
  }

  /** Dessine les lignes (tirets, leur couleur) et l'aperçu ; ecran(e, n) → { x, y } en pixels. */
  function dessiner(ctx, ecran) {
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 1.3;
    for (const l of toutes()) {
      if (!(l.p?.length >= 2)) continue;
      ctx.strokeStyle = l.couleur ?? '#0891b2';
      ctx.lineWidth = l.id === etat.choisie || (etat.outil === 'copier' && etat.copie?.ids.includes(l.id)) ? 3 : 1.3;
      ctx.beginPath();
      l.p.forEach(([e, n], i) => {
        const q = ecran(e, n);
        i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
      });
      ctx.stroke();
    }
    if (etat.outil === 'ajuster' && etat.limite?.length >= 2) { // la limite choisie, en orange
      ctx.setLineDash([]);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      etat.limite.forEach(([e, n], i) => {
        const q = ecran(e, n);
        i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
      });
      ctx.stroke();
    }
    if (etat.outil === 'copier' && etat.copie?.base && etat.curseur) { // les copies suivent le doigt / la souris, transparentes
      ctx.globalAlpha = 0.55;
      for (const l of copiesA(etat.curseur)) {
        ctx.strokeStyle = l.couleur ?? '#0891b2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        l.p.forEach(([e, n], i) => {
          const q = ecran(e, n);
          i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
        });
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (etat.outil === 'tracer' && etat.debut && etat.curseur) {
      const a = ecran(...etat.debut);
      const b = ecran(...ortho(etat.debut, etat.curseur));
      ctx.strokeStyle = etat.couleur;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    etat, htmlBoutons, basculer, changer, arreter, consigne, ortho, clic, apercu, dessiner, validerCopie,
    actif: () => Boolean(etat.outil),
    sources: () => lignesPourAccroche(toutes()),
  };
}
