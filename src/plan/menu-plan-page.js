// Menu « Plan » et « Seul » des applis plein écran qui dessinent leur propre plan (Plateformes, Métré) : 0.453.0 (demande n° 124).
// Même menu que Lever (types, Geler / Isoler, couleur, Trans., calques, dossiers), réglages propres à l'appli rangés dans
// son « fond » (fondPlateformes, fondMetre) : { plansCaches: [id], reglagesPlans: { id: { couleur, transparence } },
// calques: { id: { n°: { visible, couleur } } } }. Le plan du projet ne change pas.
import { echapper } from '../outils/echapper.js';
import { htmlMenuPlan, htmlDossiersPlan } from '../plans-chantier/pastilles.js';
import { htmlFenetreCalques, messageCalqueTouche } from './fenetre-calques.js';
import { plansAvecCalques, gelIsolementChantier, reafficherCalquesChantier } from '../plans-chantier/gestion-calques.js';
import { calqueSousLeDoigt } from '../topo/calque-sous-doigt.js';
import { typeDePlan } from './types-plans.js';
import { lireSousDossiers } from '../topo/sous-dossiers.js';

/** Couleur choisie (#rrggbb), '' sinon (= couleurs du DXF). */
const couleurChamp = (c) => (/^#[0-9a-f]{6}$/i.test(c ?? '') ? c : '');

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
  if (!tous.length) return '<p class="menu-vide">Aucun plan</p>';
  const caches = new Set(fond.plansCaches ?? []);
  const dossiers = lireSousDossiers(projet);
  return htmlMenuPlan({
    plans: tous.map((x) => ({
      id: x.id, nom: x.nom ?? x.id, type: typeDePlan(x), montre: !caches.has(x.id),
      dossiers: htmlDossiersPlan(x.id, x.sousDossiers ?? [], dossiers),
      transparence: x.transparence ?? 0, couleur: couleurChamp(x.couleur),
      calques: (x.calques ?? []).map((c, i) => ({ i, nom: c.nom, visible: c.visible !== false })),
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
    // 0.476.0 : pastille de couleur comme Lever ; '' = « Couleurs DXF » (couleur d'origine).
    fond.reglagesPlans ??= {};
    const r = { ...(fond.reglagesPlans[d.pastillePlanCouleur] ?? {}), couleur: c.value };
    if (!c.value) delete r.couleur;
    fond.reglagesPlans[d.pastillePlanCouleur] = r;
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

/** Clic sur une pastille de couleur d'un plan dans le menu : champ { dataset, value } pour changerMenuPlan, ou null. */
export function couleurDuClic(cible) {
  const b = cible?.closest?.('[data-choix-couleur][data-pastille-plan-couleur]');
  if (!b) return null;
  b.closest('details.choix-couleur')?.removeAttribute('open');
  return { dataset: { pastillePlanCouleur: b.dataset.pastillePlanCouleur }, value: b.dataset.choixCouleur };
}

/**
 * Geler / Isoler / Calque touché / Tout réafficher, comme Lever (même fenêtre : plan/fenetre-calques.js) : on touche des éléments
 * du plan (orange ; retoucher = retirer), puis « Valider » ; « Calque touché » : un seul trait, sa fenêtre (couleur pour tous ses
 * objets, Isoler, Geler, Masquer). Réglages rangés dans le fond de l'appli (fond.calques[idPlan][n°] = { visible, couleur }).
 * acces : { page, fond(), plansMontres(), modifie(), apres() (redessiner tout), dessus() (redessiner le calque du dessus), message(),
 * avant() (facultatif : appelé avant chaque changement ; faux = ne rien changer) }.
 * La page doit avoir une zone [data-zone="barre-calques"].
 */
export function creerGelCalques(acces) {
  let sel = null; // { mode, elements }
  const avant = () => (acces.avant ? acces.avant() !== false : true);
  const zoneBarre = () => acces.page.querySelector('[data-zone="barre-calques"]');
  const reglageCalque = (e) => acces.fond().calques?.[e.planId]?.[e.calque] ?? {};
  const changerCalque = (e, champs) => {
    const fond = acces.fond();
    fond.calques ??= {};
    fond.calques[e.planId] ??= {};
    fond.calques[e.planId][e.calque] = { ...(fond.calques[e.planId][e.calque] ?? {}), ...champs };
  };
  const couleurActuelle = (e) => {
    if (!e) return '';
    const r = reglageCalque(e);
    return r.couleur ?? acces.plansMontres().find((p) => p.id === e.planId)?.calques?.[e.calque]?.couleur ?? '';
  };
  const majBarre = () => {
    const zone = zoneBarre();
    if (!zone) return;
    zone.hidden = !sel;
    zone.innerHTML = sel ? htmlFenetreCalques({ mode: sel.mode, elements: sel.elements, couleur: couleurActuelle(sel.elements[0]) }) : '';
  };
  const fermer = () => {
    sel = null;
    majBarre();
    acces.apres();
  };
  const colorer = (couleur) => {
    const e = sel?.elements[0];
    if (!e || !/^#[0-9a-f]{6}$/i.test(couleur ?? '') || !avant()) return;
    changerCalque(e, { couleur });
    acces.modifie();
    majBarre();
    acces.apres();
  };
  const api = {
    actif: () => Boolean(sel),
    mode: () => sel?.mode ?? null,
    formes: () => sel?.elements.map((e) => e.forme) ?? [],
    fermer,
    /** 0.479.0 (n° 149) : fenêtre « Calque touché » ouverte tout de suite sur ce calque (clic à la souris). */
    ouvrirTouche(trouve) {
      sel = { mode: 'touche', elements: [trouve] };
      majBarre();
      acces.apres();
    },
    choisir(mode) {
      sel = null;
      if (mode === 'reafficher') {
        if (!avant()) return;
        const remis = reafficherCalquesChantier(acces.fond());
        if (remis) acces.modifie();
        acces.message(remis > 0 ? `${remis} calque${remis > 1 ? 's' : ''} réaffiché${remis > 1 ? 's' : ''}` : 'Tous les calques sont déjà affichés', 3000);
      } else sel = { mode, elements: [] };
      majBarre();
      acces.apres();
    },
    /** Un bouton de la fenêtre (data-action). */
    action(a, bouton) {
      if (!sel) return;
      if (a === 'annuler-calques') return fermer();
      if (a === 'couleur-calque') return colorer(bouton?.dataset.couleur);
      if (a === 'valider-calques' && sel.elements.length) {
        if (!avant()) return;
        const s = sel;
        const caches = gelIsolementChantier(acces.plansMontres(), acces.fond(), s.elements, s.mode);
        acces.modifie();
        acces.message(`Calques ${s.mode === 'geler' ? 'gelés' : 'isolés'} (${caches} masqué${caches > 1 ? 's' : ''}) · Plan › ↺ Tout réafficher pour les remettre`, 5000);
        return fermer();
      }
      const e = sel.elements[0];
      if (!e || !['isoler-calque', 'geler-calque', 'masquer-calque'].includes(a) || !avant()) return;
      if (a === 'masquer-calque') changerCalque(e, { visible: false });
      else gelIsolementChantier(acces.plansMontres(), acces.fond(), [e], a === 'isoler-calque' ? 'isoler' : 'geler');
      acces.modifie();
      acces.message(messageCalqueTouche(e.calqueNom, a), 4000);
      fermer();
    },
    /** Un toucher du plan pendant le choix (pos = { est, nord }, tolérance en m). */
    toucher(pos, tolerance) {
      const trouve = calqueSousLeDoigt(acces.plansMontres(), pos, tolerance);
      if (!trouve) return;
      if (sel.mode === 'touche') sel.elements = [trouve];
      else {
        const deja = sel.elements.findIndex((e) => e.cle === trouve.cle);
        if (deja >= 0) sel.elements.splice(deja, 1);
        else sel.elements.push(trouve);
      }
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
  // Boutons et « Autre… » de la fenêtre : écoutés ici (avant les gestes de la page).
  acces.page.addEventListener('click', (ev) => {
    const bouton = ev.target.closest?.('[data-zone="barre-calques"] [data-action]');
    if (!bouton) return;
    ev.stopImmediatePropagation();
    api.action(bouton.dataset.action, bouton);
  }, true);
  acces.page.addEventListener('change', (ev) => {
    const champ = ev.target.closest?.('[data-zone="barre-calques"] [data-couleur-libre]');
    if (!champ) return;
    ev.stopImmediatePropagation();
    colorer(champ.value);
  }, true);
  return api;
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
