// Plans de chantier (0.335.0, demande du 26.11) : pastilles Fond / Plan / Points posées sur le plan, en haut à gauche, comme dans
// les autres modules (mêmes classes `plan-calques`, `plan-puces`, `puce`, `menu-plans-dxf`). Ce fichier ne fait que fabriquer le HTML ;
// les gestes (cases, couleurs, appui long) sont dans `appli.js`.
// Appui long sur une pastille = tout montrer (si tout est caché) ou tout cacher. Menus comme dans Lever : réglettes « Trans. »,
// Geler / Isoler / Tout réafficher (on touche des éléments du plan, puis « Valider »).
import { echapper } from '../outils/echapper.js';
import { plansParType } from '../plan/types-plans.js';
import { choixCouleur } from '../outils/palette.js';
import { COULEURS_PLANS } from '../plan/dxf-canvas.js';
import { pastilleSousDossier } from '../topo/sous-dossiers.js';

const icone = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const PASTILLES = [
  ['fond', 'Fond', '<path d="m12 3 9 5-9 5-9-5 9-5zM3 13l9 5 9-5" />'],
  ['plan', 'Plan', '<path d="M4 4h11l5 5v11H4z" /><path d="M15 4v5h5M8 13h8M8 17h5" />'],
  ['points', 'Points', '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />'],
];

/**
 * Pastilles + menu ouvert. ouvert : 'fond' | 'plan' | 'points' | null ; pales : { fond, plan, points } (vrai = tout est caché) ;
 * menus : { fond, plan, points } = HTML du contenu de chaque menu.
 */
export function htmlPastilles({ ouvert, pales, menus, extra = '' }) {
  return `<div class="plan-puces">${PASTILLES.map(([cle, texte, d]) => `<button type="button" class="puce ${pales[cle] ? 'pale' : ''} ${ouvert === cle ? 'ouvert' : ''}" data-pastille="${cle}" aria-expanded="${ouvert === cle}" title="Appui long : tout montrer / tout cacher">${icone(d)}${texte}</button>`).join('')}${extra}</div>
    ${ouvert ? `<div class="menu-plans-dxf menu-pastille" data-menu-pastille="${ouvert}">${menus[ouvert] ?? ''}</div>` : ''}`;
}

const caseHtml = (attr, valeur, texte, coche) => `<label class="case ligne-menu-plan"><input type="checkbox" ${attr}="${echapper(valeur)}" ${coche ? 'checked' : ''}> ${texte}</label>`;

const reglette = (cle, valeur, texte = 'Trans.') => `<label class="reglette-transparence"><b>${texte}</b><input type="range" min="0" max="${cle.startsWith('plan:') ? 100 : 90}" step="5" value="${valeur}" data-pastille-trans="${echapper(cle)}"><span data-vivant-trans="${echapper(cle)}">${valeur} %</span></label>`;

/**
 * Menu Fond (comme Lever) : photo aérienne, carte nationale, cadastre, surfaces ; une réglette « Trans. » (en %) sous la photo
 * et sous la carte. valeurs : { paleur, paleurCarte } en %.
 */
export function htmlMenuFond(fond, valeurs = {}) {
  return [
    caseHtml('data-pastille-fond', 'ortho', 'Photo aérienne swisstopo', Boolean(fond.ortho)),
    fond.ortho ? reglette('photo', valeurs.paleur ?? 0) : '',
    caseHtml('data-pastille-fond', 'carte', 'Carte nationale swisstopo', Boolean(fond.carte)),
    fond.carte ? reglette('carte', valeurs.paleurCarte ?? 0) : '',
    caseHtml('data-pastille-fond', 'cadastre', 'Cadastre', Boolean(fond.cadastre)),
    caseHtml('data-pastille-fond', 'surfaces', 'Surfaces du projet', fond.surfaces !== false),
  ].join('');
}

/** Nom d'un plan (comme Lever) : si le nom est coupé, c'est au milieu : la fin (« _ind-B », l'indice) reste visible. */
function htmlNomDePlan(nom) {
  const m = /^(.*)(_ind-[^_]+)$/i.exec(String(nom));
  if (!m) return `<span title="${echapper(nom)}">${echapper(nom)}</span>`;
  return `<span class="nom-plan-coupe" title="${echapper(nom)}"><span class="debut">${echapper(m[1])}</span><span class="fin">${echapper(m[2])}</span></span>`;
}

/**
 * Pastilles des dossiers d'un plan (comme Lever) : les toucher ouvre la fenêtre de cases (main.js écoute data-dossiers-de) ;
 * sans dossier : « + dossier » (Intermédiaire). noms = dossiers du plan ; liste = dossiers du projet (lireSousDossiers).
 */
export function htmlDossiersPlan(id, noms = [], liste = []) {
  return noms.length
    ? `<span class="dossiers-cliquables" data-dossiers-de="${echapper(id)}">${noms.map((nom) => pastilleSousDossier(nom, liste)).join('')}</span>`
    : `<span class="dossiers-cliquables ajout-dossier seulement-intermediaire" data-dossiers-de="${echapper(id)}">+ dossier</span>`;
}

/**
 * Menu Plan, le même que celui de Lever (0.451.0 ; 0.476.0, n° 124 « harmoniser » : même HTML, mêmes classes, donc même allure) :
 * Geler / Isoler / Calque touché / Tout réafficher ; puis les plans rangés par type, chaque type repliable avec sa case « tout » ;
 * pour chaque plan : case + nom + ses dossiers, pastille de couleur (« Couleurs DXF » = d'origine), réglette « Trans. » et
 * « Calques ▾ » (une case par calque ; la couleur d'un calque : « Calque touché »).
 * plans = [{ id, nom, type, dossiers (HTML), montre, transparence, couleur ('' = d'origine), calques: [{ i, nom, visible }] }] ;
 * deplie = id du plan dont on voit les calques ; ouverts = types dépliés (Set) ; phase = { nom, propre } s'il y a plusieurs phases.
 */
export function htmlMenuPlan({ plans, deplie, phase, ouverts = null }) {
  if (!plans.length) return '<p class="menu-vide">Aucun plan</p>';
  const lignePlan = (p) => `<div class="ligne-menu-plan">
        <label class="oeil-plan" title="Afficher / cacher"><input type="checkbox" data-pastille-plan="${echapper(p.id)}" ${p.montre ? 'checked' : ''} />
          ${htmlNomDePlan(p.nom)}${p.dossiers ?? ''}</label>
        ${choixCouleur({ couleur: p.couleur, options: COULEURS_PLANS, attributs: `data-pastille-plan-couleur="${echapper(p.id)}"`, nom: `Couleur de ${p.nom}` })}
        <div class="ligne-trans-calques"><label class="reglette-transparence reglette-plan"><b>Trans.</b>
          <input type="range" min="0" max="100" step="5" value="${p.transparence}" data-pastille-trans="plan:${echapper(p.id)}" /><span data-vivant-trans="plan:${echapper(p.id)}">${p.transparence} %</span></label>
        ${p.calques.length ? `<button type="button" class="fleche-calques-dxf" data-pastille-deplier="${echapper(p.id)}" aria-expanded="${deplie === p.id}" title="Calques" aria-label="Calques de ${echapper(p.nom)}"><span>Calques</span><b>${deplie === p.id ? '▴' : '▾'}</b></button>` : ''}</div>
      </div>
      ${deplie === p.id ? `<div class="calques-dxf-menu">${p.calques.map((c) => `<label class="case"><input type="checkbox" data-pastille-calque="${echapper(p.id)}:${c.i}" ${c.visible ? 'checked' : ''} /> ${echapper(c.nom)}</label>`).join('')}</div>` : ''}`;
  return `<div class="ligne-menu-plan ligne-gel-calques seulement-intermediaire">
        <button type="button" class="bouton-gel" data-gel-calques="geler" title="Geler : cacher le calque des éléments touchés">Geler</button>
        <button type="button" class="bouton-gel" data-gel-calques="isoler" title="Isoler : ne garder que le calque des éléments touchés">Isoler</button>
        <button type="button" class="bouton-gel" data-gel-calques="touche" title="Calque touché : toucher un trait pour régler son calque (couleur, Isoler, Geler, Masquer)">Calque touché</button>
        <button type="button" class="bouton-gel" data-gel-calques="reafficher" title="Tout réafficher : tous les calques de tous les plans">↺ Tout réafficher</button>
      </div>
    ${phase ? caseHtml('data-pastille-phase-propre', '1', `Choix propre à « ${echapper(phase.nom)} »`, phase.propre) : ''}
    ${plansParType(plans.map((p) => ({ ...p, typeMenu: p.type ?? 'importe' }))).map(({ type, titre, plans: groupe }) => {
      const n = groupe.filter((p) => p.montre).length;
      const etat = n === 0 ? 'rien' : n === groupe.length ? 'tout' : 'partiel';
      return `<details class="categorie-affichage section-plans-${type}" data-pastille-type="${type}" ${!ouverts || ouverts.has(type) ? 'open' : ''}>
          <summary class="titre-partie-menu"><input type="checkbox" data-pastille-plans-tous="${type}" data-etat="${etat}" ${etat === 'tout' ? 'checked' : ''} aria-label="Tout afficher ou cacher : ${titre}" />
            <span>${titre}</span><span class="nombre-categorie">${groupe.length}</span></summary>
          ${groupe.map(lignePlan).join('')}
        </details>`;
    }).join('')}`;
}

/** Après avoir posé le HTML du menu : les cases « tout » d'un type à moitié coché passent en « indéterminé ». */
export function cocherCasesPartielles(zone) {
  for (const c of zone.querySelectorAll('[data-pastille-plans-tous]')) c.indeterminate = c.dataset.etat === 'partiel';
}

/** Menu Points : noms + une case par liste de points levés. */
export function htmlMenuPoints({ listes, noms }) {
  if (!listes.length) return '<p class="aide-calage">Le projet n\'a aucun point levé.</p>';
  return `${caseHtml('data-pastille-points', '__noms', 'Écrire les noms des points', noms)}
    ${listes.map((l) => caseHtml('data-pastille-points', l.id, `${echapper(l.nom)} (${l.n})`, l.montre)).join('')}`;
}
