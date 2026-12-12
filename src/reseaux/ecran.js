// Écran de l'application Réseaux (0.235.0, Expert, test, demande du 14.11) : sous le plan, deux pages :
// « Créer » (un réseau : polyligne touchée sur le DXF, ou points touchés un à un avec leur fil d'eau ; type, nom,
// diamètre extérieur, surface de référence, tranchée facultative avec bords droits possibles) et « Voir » (liste des
// réseaux, coupe en travers ou dans l'axe, tranchées et bords G / D du fond sur le plan). Tout est rendu en HTML ;
// les actions passent par data-action (voir main.js « Réseaux »).
import { echapper } from '../outils/echapper.js';
import { formaterNombre } from '../topo/format.js';
import { entreesAvecProfondeur, couleurDuReseau, pentesDesSegments, longueurReseau, CIBLES_RESEAU, ALTITUDES_RESEAU, CIBLES_COMMUNE, fesDuTrace, diametreDuSegment, diametresVariables } from '../topo/reseau.js';
import { DIAMETRES_LISTE } from '../topo/chantier.js';
import { ACCROCHES } from '../leve/ecran.js';
import { bulle } from '../aide/bulles.js';
import { ICONES_LIGNE } from '../outils/icones.js';

const nombre = (v) => (v == null ? '—' : formaterNombre(v));

/**
 * Puces des types (ceux de départ + ceux partagés par Drive + ceux créés dans le projet) et « ＋ Type » (0.414.0, demande
 * n° 66) : un petit formulaire (nom, couleur) pour créer un nouveau type de réseau, gardé dans le projet ou, avec la case
 * « Pour tous les projets » (0.423.0, n° 13, code de sécurité), dans les listes partagées par Drive. Le formulaire ouvert
 * montre aussi les types ajoutés, avec ✕ pour les retirer.
 */
function puces(types, actif, nouveauType = null) {
  const liste = types.map((t) => `<button type="button" class="puce-type ${t.cle === actif ? 'actif' : ''}" style="--couleur:${t.couleur}" data-action="type-reseau" data-valeur="${echapper(t.cle)}" aria-pressed="${t.cle === actif}">${echapper(t.cle)}</button>`).join('');
  const plus = nouveauType ? '' : '<button type="button" class="puce-type nouveau-type-reseau" data-action="nouveau-type-reseau" title="Nouveau type de réseau" aria-label="Nouveau type de réseau">＋ Type</button>';
  const ajoutes = types.filter((t) => t.ajoute);
  const formulaire = nouveauType ? `<div class="formulaire-type-reseau">
      <input type="text" data-champ="nom-type-reseau" value="${echapper(nouveauType.nom)}" placeholder="Nom du type (ex. Fibre)" autocomplete="off" aria-label="Nom du nouveau type" />
      <input type="color" data-champ="couleur-type-reseau" value="${echapper(nouveauType.couleur)}" aria-label="Couleur du nouveau type" />
      <button type="button" class="bouton" data-action="ajouter-type-reseau">Ajouter</button>
      <button type="button" class="bouton-secondaire" data-action="annuler-type-reseau" aria-label="Fermer">✕</button>
      <button type="button" class="bouton-secondaire case-tous-projets" data-action="type-partage-reseau" role="switch" aria-checked="${Boolean(nouveauType.partage)}">${nouveauType.partage ? ICONES_LIGNE.caseCochee : ICONES_LIGNE.caseVide} Pour tous les projets (Drive) ${bulle('reseauxTypesPartages')}</button>
      ${ajoutes.length ? `<ul class="types-ajoutes-reseau">${ajoutes.map((t) => `<li><span class="pastille-reseau" style="--couleur:${t.couleur}"></span>${echapper(t.cle)} <small>${t.partage ? 'tous les projets' : 'ce projet'}</small>
        <button type="button" class="bouton-lien" data-action="retirer-type-reseau" data-valeur="${echapper(t.cle)}" aria-label="Retirer le type ${echapper(t.cle)}">✕</button></li>`).join('')}</ul>` : ''}</div>` : '';
  return `<div class="puces-types" role="group" aria-label="Type de réseau">${liste}${plus}</div>${formulaire}`;
}

// Accroches du mode « Point par point » (0.266.0, comme Implanter).
const ACCROCHES_RESEAU = ['point', 'sommet', 'milieu', 'ligne', 'croisement', 'centre'];

/** Lecture d'un nombre tapé (virgule acceptée), ou null. */
const nombreTape = (texte) => {
  const t = String(texte ?? '').trim().replace(',', '.');
  return t === '' || !Number.isFinite(Number(t)) ? null : Number(t);
};

/**
 * Tableau des points d'un tracé avec leur FE (0.266.0) et leur pente (0.267.0) : pour chaque point (sauf le 1er), on tape
 * soit le FE, soit la pente en % depuis le point d'avant (−2 = descend dans le sens du tracé) ; « = » reprend la pente du
 * segment d'avant. Un FE calculé (par la pente, ou interpolé entre deux FE) est écrit en gris italique dans le champ vide
 * (texte d'exemple) avec « pente » ou « interpolé » à côté ; la pente calculée aussi. troncon : n° du tronçon (« Par calque »).
 */
export function tableauPoints(sommets, troncon = null, diametre = '', terrainEn = null) {
  // 0.428.0 (n° 102) : avec une surface de référence, colonne « Prof. » : FE = Z du terrain − profondeur.
  const entrees = entreesAvecProfondeur(sommets.map((s) => ({ est: s.est, nord: s.nord, fe: nombreTape(s.fe), pente: nombreTape(s.pente), prof: terrainEn ? nombreTape(s.prof) : null })), terrainEn);
  const calcules = fesDuTrace(entrees);
  const attributTroncon = troncon == null ? '' : ` data-troncon="${troncon}"`;
  const prof = (s, i) => (terrainEn ? `<td class="cellule-prof"><input data-clavier="chiffres" type="text" inputmode="decimal" data-champ="prof-point-reseau" data-index="${i}"${attributTroncon} value="${echapper(s.prof ?? '')}" placeholder="m" aria-label="Profondeur du point ${i + 1} sous le terrain jusqu'au FE (m)" /></td>` : '');
  const lignes = sommets.map((s, i) => {
    const c = calcules[i];
    const e = entrees[i];
    const calcule = c.source === 'pente' || c.source === 'interpole' || e.depuisProfondeur;
    const note = e.depuisProfondeur ? 'profondeur' : c.source === 'pente' ? 'pente' : 'interpolé';
    const penteCalculee = c.pente != null && nombreTape(s.pente) == null;
    const pente = i === 0 ? '<td></td>' : `<td class="cellule-pente"><input data-clavier="chiffres" type="text" inputmode="text" data-champ="pente-point-reseau" data-index="${i}"${attributTroncon} value="${echapper(s.pente ?? '')}" placeholder="${penteCalculee ? c.pente.toFixed(2) : '%'}" class="${penteCalculee ? 'fe-interpole' : ''}" aria-label="Pente vers le point ${i + 1} (%)" />${i >= 2 ? `<button type="button" class="bouton-meme-pente" data-action="meme-pente" data-index="${i}"${attributTroncon} title="Même pente que le segment d'avant" aria-label="Même pente que le segment d'avant">=</button>` : ''}</td>`;
    // 0.414.0 (demande n° 66) : Ø du tronçon qui arrive à ce point (vide = celui du réseau).
    const dm = i === 0 ? '<td></td>' : `<td class="cellule-diametre"><input data-clavier="chiffres" type="text" inputmode="decimal" data-champ="diametre-point-reseau" data-index="${i}"${attributTroncon} value="${echapper(s.diametre ?? '')}" placeholder="${echapper(String(diametre ?? '').trim() || 'Ø')}" aria-label="Diamètre du tronçon vers le point ${i + 1} (mm)" /></td>`;
    return `<tr><td>${i + 1}</td><td class="coord-reseau">${nombre(s.est)}<br />${nombre(s.nord)}</td>
      <td class="cellule-fe"><input type="text" inputmode="decimal" data-champ="fe-point-reseau" data-index="${i}"${attributTroncon} value="${echapper(s.fe)}" placeholder="${calcule && c.fe != null ? c.fe.toFixed(3) : 'FE'}" class="${calcule ? 'fe-interpole' : ''}" aria-label="Fil d'eau du point ${i + 1}" />
        <small class="note-interpole" ${calcule || e.horsSurface ? '' : 'hidden'}>${e.horsSurface ? 'hors surface' : note}</small></td>${prof(s, i)}${pente}${dm}</tr>`;
  }).join('');
  return `<table class="points-reseau ${terrainEn ? 'avec-profondeur' : ''}"><thead><tr><th>#</th><th>Est · Nord</th><th>FE</th>${terrainEn ? '<th>Prof.</th>' : ''}<th>Pente %</th><th>Ø mm</th></tr></thead><tbody>${lignes}</tbody></table>`;
}

/** Barre d'accroches du mode « Point par point » (mêmes dessins que dans Implanter). */
function barreAccroches(active) {
  return `<div class="accroches accroches-reseau" role="group" aria-label="Accroche : ce que l'on prend en touchant le plan">${ACCROCHES_RESEAU.map((mode) => {
    const [mot, nom, dessin] = ACCROCHES[mode];
    return `<button type="button" class="bouton-accroche ${active === mode ? 'actif' : ''}" data-action="accroche-reseau" data-valeur="${mode}" title="${nom}" aria-label="${nom}" aria-pressed="${active === mode}"><svg viewBox="0 0 24 24" aria-hidden="true">${dessin}</svg><span class="mot-accroche">${mot}</span></button>`;
  }).join('')}</div>`;
}

function htmlCreer(b, surfaces, types, nouveauType, terrainEn = null, barre = '') {
  const mode = (cle, titre) => `<button type="button" data-action="mode-reseau" data-valeur="${cle}" class="${b.mode === cle ? 'actif' : ''}" aria-pressed="${b.mode === cle}">${titre}</button>`;
  // 0.423.0 (n° 13) : un réseau modifié se continue point par point (pas de changement de façon de choisir le tracé).
  const selection = `${b.modifieId ? '' : `<div class="choix-segment-reseau" role="group" aria-label="Façon de choisir le tracé">
      ${mode('dxf', 'Clic sur le DXF')}${mode('points', 'Point par point')}${mode('calque', 'Par calque')}</div>`}
      ${b.mode === 'points' ? (barre ? `<div class="barre-dessin-mesure" role="toolbar" aria-label="Accroches et Ortho (souris)">${barre}</div>` : barreAccroches(b.accroche)) : ''}`;
  const vide = b.mode === 'calque' ? b.troncons.length === 0 : b.sommets.length === 0;
  const invites = { dxf: 'Touche une polyligne sur le plan', points: 'Touche le premier point sur le plan', calque: 'Touche une ligne du calque sur le plan' };
  const invite = vide
    ? `<p class="invite-reseau">${invites[b.mode] ?? invites.dxf}</p>`
    : b.message ? `<p class="ok-reseau">${echapper(b.message)}</p>` : '';
  let points = '';
  if (b.mode === 'calque' && b.troncons.length > 0) {
    points = b.troncons.map((t, k) => `<div class="cadre-reseau"><h3>Tronçon ${k + 1}${b.troncons.length > 1 ? ` / ${b.troncons.length}` : ''} (fil d'eau en m)</h3>${tableauPoints(t.sommets, k, b.diametre, terrainEn)}</div>`).join('');
  } else if (b.sommets.length > 0) {
    points = `<div class="cadre-reseau"><h3>Points du tracé (fil d'eau en m)</h3>
        ${tableauPoints(b.sommets, null, b.diametre, terrainEn)}
        <p class="note-reseau">${b.mode === 'points' ? 'Touche un autre point du plan pour continuer. ' : ''}<button type="button" class="bouton-lien" data-action="enlever-point-reseau" ${b.mode === 'points' ? '' : 'hidden'}>enlever le dernier</button></p></div>`;
  }
  const t = b.tranchee;
  const options = surfaces.map((s) => `<option value="${echapper(s.id)}" ${b.surfaceId === s.id ? 'selected' : ''}>${echapper(s.nom)}</option>`).join('');
  const titre = b.modifieId ? `<div class="cadre-reseau bandeau-modif-reseau"><strong>Modifier « ${echapper(b.nomAvant)} »</strong>
      <button type="button" class="bouton-secondaire" data-action="abandonner-modif-reseau">Abandonner</button></div>` : '';
  return `${titre}<div class="cadre-reseau"><h3>Tracé ${bulle('reseaux')}</h3>${selection}${invite}</div>
    ${points}
    <div class="cadre-reseau"><h3>Réseau</h3>${puces(types, b.type, nouveauType)}
      <label class="ligne-champ-reseau">Nom<input type="text" data-champ="nom-reseau" value="${echapper(b.nom)}" placeholder="ex. EU-1" autocomplete="off" /></label>
      <label class="ligne-champ-reseau">Diamètre extérieur (mm)<span class="champ-diametre-reseau"><input type="text" inputmode="decimal" data-champ="diametre-reseau" value="${echapper(b.diametre)}" placeholder="ex. 315" />
        <select data-champ="diametre-liste-reseau" aria-label="Choisir le diamètre dans la liste"><option value="">liste</option>${DIAMETRES_LISTE.map((d) => `<option value="${d}" ${String(d) === String(b.diametre).trim() ? 'selected' : ''}>${d}</option>`).join('')}</select></span></label>
      <label class="ligne-champ-reseau">Surface de référence<select data-champ="surface-reseau"><option value="">— aucune —</option>${options}</select></label></div>
    <div class="cadre-reseau"><h3>Tranchée</h3>
      <button type="button" class="bouton-secondaire" data-action="tranchee-reseau" role="switch" aria-checked="${t.actif}">${t.actif ? ICONES_LIGNE.caseCochee : ICONES_LIGNE.caseVide} Avec une tranchée</button>
      ${t.actif ? `<label class="ligne-champ-reseau">Hauteur fond de tranchée → FE (m)<input type="text" inputmode="decimal" data-champ="hauteur-tranchee" value="${echapper(t.hauteur)}" placeholder="ex. 0.150" /></label>
        <label class="ligne-champ-reseau">Largeur au fond (m)<input type="text" inputmode="decimal" data-champ="largeur-tranchee" value="${echapper(t.largeur)}" placeholder="ex. 0.800" /></label>
        <button type="button" class="bouton-secondaire" data-action="bords-droits-reseau" role="switch" aria-checked="${t.droit}">${t.droit ? ICONES_LIGNE.caseCochee : ICONES_LIGNE.caseVide} Bords droits (blindage, sans talus)</button>
        ${t.droit ? '' : `<label class="ligne-champ-reseau">Pente du talus (H/V)<input type="text" inputmode="decimal" data-champ="talus-tranchee" value="${echapper(t.talus)}" placeholder="ex. 0.500" /></label>`}` : ''}</div>
    <div class="cadre-reseau"><button type="button" class="bouton" data-action="enregistrer-reseau">${b.modifieId ? 'Enregistrer les changements' : 'Enregistrer le réseau'}</button>
      ${b.modifieId ? '' : `<button type="button" class="bouton-secondaire" data-action="recommencer-reseau" ${vide ? 'disabled' : ''}>Recommencer</button>`}</div>`;
}

function htmlVoir(e) {
  const { reseaux, selectionId } = e;
  if (reseaux.length === 0) return '<div class="cadre-reseau"><p class="invite-reseau">Aucun réseau : crée-en un dans « Créer »</p></div>';
  const choisi = reseaux.find((r) => r.id === selectionId) ?? reseaux[0];
  const liste = reseaux.map((r) => `<div class="ligne-reseau ${r.id === choisi.id ? 'choisi' : ''}">
      <span class="pastille-reseau" style="--couleur:${couleurDuReseau(r)}"></span>
      <button type="button" class="bouton-lien nom" data-action="choisir-reseau" data-id="${echapper(r.id)}">${echapper(r.nom)} <small>${echapper(r.type)} · Ø${texteDiametre(r)}</small>${marqueLeve(r)}</button>
      <small>${nombre(r.sommets[0].fe)} → ${nombre(r.sommets.at(-1).fe)}</small></div>`).join('');
  const L = longueurReseau(choisi);
  const pentes = pentesDesSegments(choisi).map((p) => (p == null ? '—' : `${p >= 0 ? '+' : '−'}${Math.abs(p).toFixed(2)} %`)).join(' · ');
  const case_ = (cle, texte, actif) => `<button type="button" class="case-reseau ${actif ? 'actif' : ''}" data-action="afficher-reseau" data-valeur="${cle}" role="switch" aria-checked="${actif}">${actif ? ICONES_LIGNE.caseCochee : ICONES_LIGNE.caseVide} ${texte}</button>`;
  const coupe = (cle, texte) => `<button type="button" class="${e.coupe === cle ? 'actif' : ''}" data-action="coupe-reseau" data-valeur="${cle}" aria-pressed="${e.coupe === cle}">${texte}</button>`;
  return `<div class="cadre-reseau liste-reseaux"><h3>Réseaux (${reseaux.length})</h3>${liste}</div>
    <div class="cadre-reseau"><h3>${echapper(choisi.nom)} · ${echapper(choisi.type)} · Ø${texteDiametre(choisi)}${marqueLeve(choisi)}</h3>
      <p class="note-reseau">Longueur ${nombre(L)} m · FE ${nombre(choisi.sommets[0].fe)} → ${nombre(choisi.sommets.at(-1).fe)} · pentes ${pentes}${choisi.tranchee ? ` · tranchée ${nombre(choisi.tranchee.largeur)} m au fond, ${choisi.tranchee.talus === 0 ? 'bords droits' : `talus ${nombre(choisi.tranchee.talus)}`}` : ''}</p>
      <div class="cases-reseau">${case_('tranchees', 'Tranchées', e.afficher.tranchees)}${case_('bords', 'Bords G / D du fond', e.afficher.bords)}</div>
      ${tableauTroncons(choisi)}</div>
    ${htmlCommune(e, choisi)}
    <div class="cadre-reseau"><div class="choix-segment-reseau" role="group" aria-label="Coupe">${coupe('perp', 'Perpendiculaire')}${coupe('axe', 'Dans l\'axe')}</div>
      ${e.coupe === 'perp' ? `<div class="barre-abscisse" style="margin-top:8px"><button type="button" class="bouton-secondaire" data-action="abscisse-reseau" data-valeur="-1" aria-label="Reculer d'un mètre">◀</button>
        <input type="range" min="0" max="${L.toFixed(3)}" step="0.1" value="${Math.min(e.abscisse, L).toFixed(1)}" data-champ="abscisse-reseau" aria-label="Place de la coupe sur le réseau" />
        <button type="button" class="bouton-secondaire" data-action="abscisse-reseau" data-valeur="1" aria-label="Avancer d'un mètre">▶</button>
        <strong>${nombre(Math.min(e.abscisse, L))} m</strong></div>
      <div class="puces-points-coupe" role="group" aria-label="Coupe sur un point du réseau">${choisi.sommets.map((s, k) => `<button type="button" class="puce-choix" data-action="coupe-sommet-reseau" data-valeur="${k}" title="Coupe sur le point ${k + 1}">${echapper(String(s.nom ?? k + 1))}</button>`).join('')}</div>` : ''}
      <div style="margin-top:8px">${e.coupeSvg || '<p class="note-reseau">Pas de coupe à cet endroit.</p>'}</div>
      <p class="note-reseau">${e.coupe === 'axe' ? `Hauteurs ×${e.exageration ?? 1} par rapport aux longueurs. ` : ''}${choisi.surfaceId ? '' : 'Pas de surface de référence : le terrain n\'est pas dessiné. '}</p>
      ${choisi.source === 'leve' ? `<p class="note-reseau note-leve-reseau">Levé dans Lever (${echapper(choisi.leve?.nom ?? '')}) : on le modifie dans Lever ${bulle('reseauLeve')}</p>`
        : `<div class="actions-reseau"><button type="button" class="bouton-secondaire" data-action="modifier-reseau" data-id="${echapper(choisi.id)}">✎ Modifier</button>
      <button type="button" class="bouton-secondaire suppression-vraie" data-action="supprimer-reseau" data-id="${echapper(choisi.id)}">Supprimer ce réseau</button></div>`}</div>`;
}

/**
 * Tranchée commune en escalier (0.427.0, demande n° 76) : celle du réseau choisi (réseaux, réglages, volume de fouille) ou
 * « ＋ Tranchée commune » : cocher les autres réseaux de la fouille, taper la place entre chaque tuyau et le bord de sa marche,
 * le lit sous le FE et le talus des bords.
 */
function htmlCommune(e, choisi) {
  const info = e.commune;
  if (info) {
    const c = info.commune;
    const bords = c.talus === 0 ? 'bords droits' : `talus ${nombre(c.talus)}`;
    const volume = info.erreur ? `<p class="note-reseau">${echapper(info.erreur)}</p>`
      : `<p class="volume-commune">Volume de fouille <strong>${nombre(info.volume)} m³</strong> <small>sur ${nombre(info.longueur)} m (le long de ${echapper(info.noms[0])})</small></p>`;
    return `<div class="cadre-reseau cadre-commune"><h3>Tranchée commune « ${echapper(c.nom)} » ${bulle('trancheeCommune')}</h3>
      <p class="note-reseau">${info.noms.map(echapper).join(' + ')} · ${nombre(c.marge)} m de chaque côté du tuyau · lit ${nombre(c.lit)} m sous le FE · ${bords}</p>
      ${volume}
      <div class="actions-reseau"><button type="button" class="bouton-secondaire suppression-vraie" data-action="supprimer-commune" data-id="${echapper(c.id)}">Supprimer la tranchée commune</button></div></div>`;
  }
  const f = e.formCommune;
  if (!f) {
    if (!(e.libres?.length > 0)) return '';
    return `<div class="actions-reseau actions-commune"><button type="button" class="bouton-secondaire" data-action="nouvelle-commune">＋ Tranchée commune</button> ${bulle('trancheeCommune')}</div>`;
  }
  const cases = e.libres.map((r) => {
    const coche = f.autres.includes(r.id);
    return `<button type="button" class="case-reseau ${coche ? 'actif' : ''}" data-action="commune-reseau" data-id="${echapper(r.id)}" role="switch" aria-checked="${coche}">${coche ? ICONES_LIGNE.caseCochee : ICONES_LIGNE.caseVide} ${echapper(r.nom)} <small>Ø${texteDiametre(r)}</small></button>`;
  }).join('');
  const champ = (cle, texte, valeur, exemple) => `<label class="ligne-champ-reseau">${texte}<input data-clavier="chiffres" type="text" inputmode="decimal" data-champ="${cle}-commune" value="${echapper(valeur)}" placeholder="${exemple}" /></label>`;
  return `<div class="cadre-reseau cadre-commune"><h3>Tranchée commune avec ${echapper(choisi.nom)} ${bulle('trancheeCommune')}</h3>
    <div class="cases-reseau">${cases}</div>
    ${champ('marge', 'Tuyau → bord de sa marche (m)', f.marge, 'ex. 0.300')}
    ${champ('lit', 'Lit sous le FE (m)', f.lit, 'ex. 0.100')}
    ${champ('talus', 'Talus des bords (H/V, vide = droits)', f.talus, '0')}
    <div class="actions-reseau"><button type="button" class="bouton" data-action="enregistrer-commune">Enregistrer</button>
      <button type="button" class="bouton-secondaire" data-action="annuler-commune">Abandonner</button></div></div>`;
}

/** 0.543.0 (n° 202) : petite étiquette « Levé » d'un réseau qui vient d'un levé chantier. */
const marqueLeve = (r) => (r.source === 'leve' ? ' <span class="marque-leve-reseau">Levé</span>' : '');

/** Ø d'un réseau en mm : « 200 », ou « 160–315 » si les tronçons n'ont pas tous le même. */
function texteDiametre(r) {
  if (r.diametreInconnu) return ' ?';
  if (!diametresVariables(r)) return String(Math.round(r.diametre * 1000));
  const ds = r.sommets.slice(1).map((_, i) => Math.round(diametreDuSegment(r, i) * 1000));
  return `${Math.min(...ds)}–${Math.max(...ds)}`;
}

/**
 * Tronçons du réseau choisi (0.414.0, demande n° 66) : de point en point, pente et Ø modifiable tronçon par tronçon
 * (vide = le Ø du réseau). Gardé tout de suite dans le projet.
 */
function tableauTroncons(r) {
  const pentes = pentesDesSegments(r);
  const lignes = r.sommets.slice(1).map((s, i) => {
    const d = r.sommets[i + 1].diametre;
    return `<tr><td>${echapper(String(r.sommets[i].nom ?? i + 1))} → ${echapper(String(s.nom ?? i + 2))}</td>
      <td>${pentes[i] == null ? '—' : `${pentes[i] >= 0 ? '+' : '−'}${Math.abs(pentes[i]).toFixed(2)} %`}</td>
      <td class="cellule-diametre">${r.source === 'leve' ? (r.diametreInconnu ? '?' : Math.round(r.diametre * 1000)) : `<input data-clavier="chiffres" type="text" inputmode="decimal" data-champ="diametre-troncon-reseau" data-index="${i + 1}" value="${d > 0 ? Math.round(d * 1000) : ''}" placeholder="${Math.round(r.diametre * 1000)}" aria-label="Diamètre du tronçon ${i + 1} (mm)" />`}</td></tr>`;
  }).join('');
  return `<table class="points-reseau troncons-reseau"><thead><tr><th>Tronçon</th><th>Pente</th><th>Ø mm</th></tr></thead><tbody>${lignes}</tbody></table>`;
}

/** Page « Implanter » : quel réseau, quelle ligne suivre (axe ou bords du fond de tranchée) et quelle altitude viser. */
function htmlImplanter(e) {
  const { reseaux } = e;
  if (reseaux.length === 0) return '<div class="cadre-reseau"><p class="invite-reseau">Aucun réseau : crée-en un dans « Créer »</p></div>';
  const choisi = reseaux.find((r) => r.id === e.selectionId) ?? reseaux[0];
  const avecTranchee = Boolean(choisi.tranchee);
  // 0.434.0 (n° 76) : un bord de la tranchée commune est choisi.
  const enCommune = Boolean(e.communeImplanter) && String(e.cible).startsWith('commune');
  const liste = reseaux.map((r) => `<option value="${echapper(r.id)}" ${r.id === choisi.id ? 'selected' : ''}>${echapper(r.nom)} · ${echapper(r.type)} · Ø${texteDiametre(r).trim()}${r.source === 'leve' ? ' · levé' : ''}</option>`).join('');
  const choix = (action, options, actif, permis) => `<div class="puces-choix-reseau">${options.map(([cle, titre]) => `<button type="button" class="puce-choix ${cle === actif ? 'actif' : ''}" data-action="${action}" data-valeur="${cle}" ${permis(cle) ? '' : 'disabled'} aria-pressed="${cle === actif}">${titre}</button>`).join('')}</div>`;
  return `<div class="cadre-reseau"><h3>Réseau à implanter</h3>
      <label class="ligne-champ-reseau">Réseau<select data-champ="reseau-implanter">${liste}</select></label>
      <h3 style="margin-top:10px">Ligne à suivre</h3>${choix('cible-reseau', CIBLES_RESEAU, e.cible, (c) => c === 'axe' || avecTranchee)}
      ${e.communeImplanter ? `<h3 style="margin-top:10px" class="titre-commune-implanter">Tranchée commune « ${echapper(e.communeImplanter.nom)} » <span class="note-reseau">(G / D dans le sens de ${echapper(e.communeImplanter.axe)})</span></h3>${choix('cible-reseau', CIBLES_COMMUNE, e.cible, () => true)}` : ''}
      ${enCommune ? '<p class="note-reseau">Altitude : celle du bord (fond de sa marche, ou terrain en haut du talus).</p>' : `<h3 style="margin-top:10px">Altitude visée</h3>${choix('altitude-reseau', ALTITUDES_RESEAU, e.altitude, (a) => a !== 'fond' || avecTranchee)}
      ${avecTranchee ? '' : '<p class="note-reseau">Ce réseau n\'a pas de tranchée : pas de bords ni de fond.</p>'}`}
      <button type="button" class="bouton" data-action="implanter-reseau" style="margin-top:10px">Implanter</button>
      <p class="note-reseau">Ouvre Implanter › Ligne sur ce réseau : « Monter / Descendre » suit la pente, et un profil en long apparaît à moins de 1 m de la ligne.</p></div>`;
}

/**
 * HTML de l'écran. e : { vue ('creer' ou 'voir'), brouillon, surfaces: [{ id, nom }], reseaux, selectionId, abscisse,
 * coupe ('perp' ou 'axe'), cible, altitude (page Implanter), afficher: { tranchees, bords }, coupeSvg, exageration }.
 */
export function htmlReseaux(e) {
  const onglet = (cle, titre) => `<button type="button" class="${e.vue === cle ? 'actif' : ''}" data-action="vue-reseaux" data-valeur="${cle}" aria-pressed="${e.vue === cle}">${titre}</button>`;
  return `<div class="ecran-reseaux">
    <div class="choix-segment-reseau" role="group" aria-label="Page">${onglet('creer', 'Créer')}${onglet('voir', 'Voir')}${onglet('implanter', 'Implanter')}</div>
    ${e.vue === 'creer' ? htmlCreer(e.brouillon, e.surfaces, e.types, e.nouveauType, e.terrainEn, e.barre) : e.vue === 'implanter' ? htmlImplanter(e) : htmlVoir(e)}
  </div>`;
}
