// Menu « Plan » et « Seul » des applis plein écran qui dessinent leur propre plan (Plateformes, Métré) : 0.453.0 (demande n° 124).
// Même menu que Lever (types, Geler / Isoler, couleur, Trans., calques, dossiers), réglages propres à l'appli rangés dans
// son « fond » (fondPlateformes, fondMetre) : { plansCaches: [id], reglagesPlans: { id: { couleur, transparence } },
// calques: { id: { n°: { visible, couleur } } } }. Le plan du projet ne change pas.
import { echapper } from '../outils/echapper.js';
import { htmlMenuPlan } from '../plans-chantier/pastilles.js';
import { plansAvecCalques, gelIsolementChantier, reafficherCalquesChantier } from '../plans-chantier/gestion-calques.js';
import { calqueSousLeDoigt } from '../topo/calque-sous-doigt.js';
import { typeDePlan } from './types-plans.js';
import { lireSousDossiers, pastilleSousDossier } from '../topo/sous-dossiers.js';

/** Couleur pour un champ couleur (#rrggbb), noir sinon. */
const couleurChamp = (c) => (/^#[0-9a-f]{6}$/i.test(c ?? '') ? c : '#000000');

/** Plans du menu : ceux du projet affichés (le sous-dossier choisi coche / décoche), avec les réglages de l'appli appliqués. */
export function plansDuMenu(plans, fond) {
  return plansAvecCalques(plans.filter((p) => p.visible !== false), fond);
}

/** Plans dessinés : ceux du menu qui ne sont pas décochés. */
export function plansMontresPage(plans, fond) {
  const caches = new Set(fond.plansCaches ?? []);
  return plansDuMenu(plans, fond).filter((p) => !caches.has(p.id));
}

/** HTML du menu « Plan ». etat : { planDeplie, typesOuverts }. */
export function htmlMenuPlanPage({ plans, fond, projet, etat }) {
  const tous = plansDuMenu(plans, fond);
  if (!tous.length) return '<p class="aide-calage">Aucun plan affiché dans le projet (ou aucun dans le dossier choisi).</p>';
  const caches = new Set(fond.plansCaches ?? []);
  const dossiers = lireSousDossiers(projet);
  return htmlMenuPlan({
    plans: tous.map((x) => ({
      id: x.id, nom: x.nom ?? x.id, type: typeDePlan(x), montre: !caches.has(x.id),
      dossiers: (x.sousDossiers ?? []).length ? `<span class="dossiers-cliquables">${x.sousDossiers.map((d) => pastilleSousDossier(d, dossiers)).join('')}</span>` : '',
      transparence: x.transparence ?? 0, couleur: couleurChamp(x.couleur),
      calques: (x.calques ?? []).map((c, i) => ({ i, nom: c.nom, visible: c.visible !== false, couleur: couleurChamp(c.couleur) })),
    })),
    deplie: etat.planDeplie, ouverts: etat.typesOuverts,
  });
}

/** Pastille « Seul » (comme Lever) : cache plans et points de l'appli. */
export function htmlBoutonSeul(actif) {
  return `<button type="button" class="puce puce-seul ${actif ? 'actif' : ''}" data-action="seul-page" aria-pressed="${Boolean(actif)}" title="Seulement ce sur quoi je travaille : cache les plans et les points"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></svg>Seul</button>`;
}

/**
 * Changement d'une case / couleur du menu « Plan » (élément c) : renvoie vrai s'il a été traité (il faut alors enregistrer et
 * redessiner). plans = plans du projet.
 */
export function changerMenuPlan(c, fond, plans) {
  const d = c.dataset ?? {};
  if (d.pastillePlan) {
    const caches = new Set(fond.plansCaches ?? []);
    if (c.checked) caches.delete(d.pastillePlan); else caches.add(d.pastillePlan);
    fond.plansCaches = [...caches];
  } else if (d.pastillePlansTous) {
    const caches = new Set(fond.plansCaches ?? []);
    for (const x of plansDuMenu(plans, fond)) if (typeDePlan(x) === d.pastillePlansTous) { if (c.checked) caches.delete(x.id); else caches.add(x.id); }
    fond.plansCaches = [...caches];
  } else if (d.pastillePlanCouleur) {
    fond.reglagesPlans ??= {};
    fond.reglagesPlans[d.pastillePlanCouleur] = { ...(fond.reglagesPlans[d.pastillePlanCouleur] ?? {}), couleur: c.value };
  } else if (d.pastilleCalque || d.pastilleCouleur) {
    const cle = d.pastilleCalque ?? d.pastilleCouleur;
    const [id, i] = [cle.slice(0, cle.lastIndexOf(':')), cle.slice(cle.lastIndexOf(':') + 1)];
    fond.calques ??= {};
    fond.calques[id] ??= {};
    fond.calques[id][i] = { ...(fond.calques[id][i] ?? {}), ...(d.pastilleCalque ? { visible: c.checked } : { couleur: c.value }) };
  } else return false;
  return true;
}

/** Réglette « Trans. » glissée (photo, carte, un plan) : la valeur va dans le fond. Renvoie vrai si c'était une réglette. */
export function glisserTransMenu(champ, fond, page) {
  const cle = champ.dataset?.pastilleTrans;
  if (cle === undefined) return false;
  const v = Number(champ.value);
  const etiquette = page.querySelector(`[data-vivant-trans="${cle}"]`);
  if (etiquette) etiquette.textContent = `${v} %`;
  if (cle === 'photo') fond.paleur = v;
  else if (cle === 'carte') fond.paleurCarte = v;
  else if (cle.startsWith('plan:')) {
    fond.reglagesPlans ??= {};
    fond.reglagesPlans[cle.slice(5)] = { ...(fond.reglagesPlans[cle.slice(5)] ?? {}), transparence: v };
  }
  return true;
}

/**
 * Geler / Isoler / Tout réafficher, comme Lever : on touche des éléments du plan (orange ; retoucher = retirer), puis « Valider ».
 * acces : { page, fond(), plansMontres(), modifie(), apres() (redessiner tout), dessus() (redessiner le calque du dessus), message() }.
 * La page doit avoir une zone [data-zone="barre-calques"].
 */
export function creerGelCalques(acces) {
  let sel = null; // { mode, elements }
  const majBarre = () => {
    const zone = acces.page.querySelector('[data-zone="barre-calques"]');
    if (!zone) return;
    zone.hidden = !sel;
    if (!sel) {
      zone.innerHTML = '';
      return;
    }
    const n = sel.elements.length;
    const noms = [...new Set(sel.elements.map((e) => e.calqueNom || 'Calque sans nom'))];
    zone.innerHTML = `<strong>${sel.mode === 'geler' ? 'Geler' : 'Isoler'}</strong><span>${n} élément${n > 1 ? 's' : ''}</span>
      <span class="noms-calques">${n ? noms.map(echapper).join(' · ') : 'Touchez un ou plusieurs éléments du plan'}</span>
      <button type="button" class="bouton" data-barre-calques="valider" ${n ? '' : 'disabled'}>Valider</button>
      <button type="button" class="bouton-secondaire" data-barre-calques="annuler">Annuler</button>`;
  };
  return {
    actif: () => Boolean(sel),
    choisir(mode) {
      sel = null;
      if (mode === 'reafficher') {
        const remis = reafficherCalquesChantier(acces.fond());
        if (remis) acces.modifie();
        acces.message(remis > 0 ? `${remis} calque${remis > 1 ? 's' : ''} réaffiché${remis > 1 ? 's' : ''}` : 'Tous les calques sont déjà affichés', 3000);
      } else sel = { mode, elements: [] };
      majBarre();
      acces.apres();
    },
    action(a) {
      if (!sel) return;
      const s = sel;
      sel = null;
      if (a === 'valider' && s.elements.length) {
        const caches = gelIsolementChantier(acces.plansMontres(), acces.fond(), s.elements, s.mode);
        acces.modifie();
        acces.message(`Calques ${s.mode === 'geler' ? 'gelés' : 'isolés'} (${caches} masqué${caches > 1 ? 's' : ''}) · Plan › ↺ Tout réafficher pour les remettre`, 5000);
      }
      majBarre();
      acces.apres();
    },
    /** Un toucher du plan pendant le choix (pos = { est, nord }, tolérance en m). */
    toucher(pos, tolerance) {
      const trouve = calqueSousLeDoigt(acces.plansMontres(), pos, tolerance);
      if (!trouve) return;
      const deja = sel.elements.findIndex((e) => e.cle === trouve.cle);
      if (deja >= 0) sel.elements.splice(deja, 1);
      else sel.elements.push(trouve);
      majBarre();
      acces.dessus();
    },
    /** Éléments choisis en orange (ecran(pt) → { x, y } ; echelle = px par m). */
    dessiner(ctx, ecran, echelle) {
      for (const e of sel?.elements ?? []) {
        const f = e.forme;
        ctx.save();
        ctx.strokeStyle = '#ea580c';
        ctx.fillStyle = '#ea580c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (f.type === 'trait') {
          f.pts.forEach((pt, i) => { const q = ecran(pt); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); });
          if (f.ferme) ctx.closePath();
          ctx.stroke();
        } else if (f.type === 'cercle') {
          const q = ecran(f);
          ctx.arc(q.x, q.y, Math.max(2, f.r * echelle), 0, 2 * Math.PI);
          ctx.stroke();
        } else {
          const q = ecran(f);
          ctx.arc(q.x, q.y, 5, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.restore();
      }
    },
  };
}

/** Types du menu « Plan » repliés / dépliés : à brancher une fois sur la page (etat.typesOuverts). */
export function suivreTypesOuverts(page, etat) {
  page.addEventListener('toggle', (ev) => {
    const type = ev.target.dataset?.pastilleType;
    if (!type) return;
    etat.typesOuverts ??= new Set([...page.querySelectorAll('[data-pastille-type]')].map((x) => x.dataset.pastilleType));
    if (ev.target.open) etat.typesOuverts.add(type); else etat.typesOuverts.delete(type);
  }, true);
}
