// Écran de la Mesure rapide (0.158.0, dès Intermédiaire, demande du 08.11) : sous le plan, la barre
// d'accroche (0.159.0 : la même qu'Implanter, à icônes : Point, Sommet, Milieu, Sur ligne, Croisement,
// Centre, Perp. (Expert), Manuel (loupe) et, dans l'appli Android, GNSS = lever au récepteur), le résumé en gros (1 point : X Y Z et
// nom ; 2 points : longueurs, altitudes, Δh, pente ; 3 points et plus : périmètres et surfaces), puis
// les tableaux des points et des côtés, page par page s'il y a trop de lignes. 0.161.0 : les boutons
// (↶ Retirer + nom du dernier point, Tout effacer, Enreg., Export) sont dans la bande du bas (voir main.js).
// Rien n'est enregistré tant qu'on ne touche pas « Enregistrer ». Le tout est rendu en HTML ;
// les actions passent par data-action (voir main.js « Mesure rapide »).
import { echapper } from '../outils/echapper.js';
import { formaterNombre } from '../topo/format.js';
import { lignesResume } from '../export/mesure-rapide.js';
import { bulle } from '../aide/bulles.js';
import { ICONES_LIGNE } from '../outils/icones.js';

export const LIGNES_PAR_PAGE = 6;

const nombre = (valeur) => (valeur == null ? '—' : formaterNombre(valeur));
const pente = (valeur) => (valeur == null ? '—' : `${valeur.toFixed(2)} %`);
const degres = (valeur) => (valeur == null ? '—' : `${valeur.toFixed(1)}°`); // 0.214.0 : angles en degrés décimaux

/** Nombre de pages d'un tableau de n lignes. */
export function nombreDePages(n, parPage = LIGNES_PAR_PAGE) {
  return Math.max(1, Math.ceil(n / parPage));
}

/** Tableau d'une page, avec ◀ page ▶ s'il y en a plusieurs. */
function tableauPagine(cle, titre, entetes, lignes, page) {
  if (lignes.length === 0) return '';
  const pages = nombreDePages(lignes.length);
  const p = Math.min(Math.max(0, page), pages - 1);
  const morceau = lignes.slice(p * LIGNES_PAR_PAGE, (p + 1) * LIGNES_PAR_PAGE);
  const navigation = pages > 1
    ? `<span class="pages-mesure">
        <button type="button" class="bouton-secondaire" data-action="page-mesure" data-tableau="${cle}" data-sens="-1" ${p === 0 ? 'disabled' : ''} aria-label="Page précédente">◀</button>
        ${p + 1} / ${pages}
        <button type="button" class="bouton-secondaire" data-action="page-mesure" data-tableau="${cle}" data-sens="1" ${p === pages - 1 ? 'disabled' : ''} aria-label="Page suivante">▶</button>
      </span>`
    : '';
  return `<div class="tableau-mesure-rapide">
      <div class="titre-tableau-mesure"><strong>${titre}</strong>${navigation}</div>
      <table data-tableau="${cle}"><thead><tr>${entetes.map((t) => `<th>${t}</th>`).join('')}</tr></thead>
      <tbody>${morceau.map((ligne) => `<tr>${ligne.map((v) => `<td>${echapper(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    </div>`;
}

/**
 * HTML de l'écran. { mesure (voir topo/mesure-rapide.js), accroche, accroches: [[cle, mot, nom, dessin]],
 * pages: { points, cotes } }.
 */
/** Couleur sûre pour le HTML (#rrggbb), sinon le violet de la Mesure rapide. */
const couleurSure = (c) => (/^#[0-9a-f]{6}$/i.test(String(c ?? '')) ? c : '#7c3aed');

/**
 * 0.416.0 (demande n° 77) : « Mesures enregistrées » : une ligne par mesure (pastille de couleur, nom, nombre de points) ;
 * la ligne ouverte montre le nom, la couleur, « ✎ Modifier » (reprend ses points) et « ✕ Supprimer ».
 */
function blocEnregistrees(enregistrees, ouverteId, enCoursId) {
  if (!enregistrees.length) return '';
  return `<div class="mesures-enregistrees"><h3>Mesures enregistrées (${enregistrees.length})</h3>
    ${enregistrees.map((m) => {
      const ouverte = m.id === ouverteId;
      const id = echapper(m.id);
      return `<div class="ligne-mesure-enregistree${ouverte ? ' ouverte' : ''}${m.id === enCoursId ? ' en-cours' : ''}">
        <button type="button" class="bouton-lien bouton-lien-neutre titre-mesure-enregistree" data-action="ouvrir-mesure-enregistree" data-id="${id}" aria-expanded="${ouverte}">
          <span class="pastille-mesure" style="background:${couleurSure(m.couleur)}"></span><strong>${echapper(m.nom)}</strong><small>${m.points.length} pts${m.id === enCoursId ? ' · en modification' : ''}</small></button>
        ${ouverte ? `<div class="reglages-mesure-enregistree">
          <input type="text" data-champ="nom-mesure-enregistree" data-id="${id}" value="${echapper(m.nom)}" maxlength="40" aria-label="Nom de la mesure">
          <input type="color" data-champ="couleur-mesure-enregistree" data-id="${id}" value="${couleurSure(m.couleur)}" aria-label="Couleur de la mesure">
          <button type="button" class="bouton-secondaire" data-action="modifier-mesure-enregistree" data-id="${id}">✎ Modifier</button>
          <button type="button" class="bouton-secondaire bouton-danger" data-action="supprimer-mesure-enregistree" data-id="${id}">✕ Supprimer</button></div>` : ''}
      </div>`;
    }).join('')}</div>`;
}

/**
 * 0.465.0 (n° 138, maquette E2) : chiffres de la colonne étroite quand le bandeau est replié (Topo Tablette Windows) :
 * [[libellé court, valeur]]. 1 point : Est, Nord, H ; 2 points : longueur 2D, Δh, pente ; 3 points et plus : surface et
 * périmètre 2D (figure fermée) ou longueur 2D, puis le dernier côté et son Δh, et le nombre de points.
 */
export function chiffresReplies(mesure) {
  const { points, cotes, ferme } = mesure;
  const n = points.length;
  if (n === 0) return [['Points', '0']];
  if (n === 1) return [['Est', nombre(points[0].est)], ['Nord', nombre(points[0].nord)], ['H', nombre(points[0].altitude)]];
  if (n === 2) return [['L 2D', `${nombre(cotes[0]?.longueur2d)} m`], ['Δh', nombre(cotes[0]?.deltaH)], ['Pente', pente(cotes[0]?.pente)]];
  // Dernier côté posé : celui qui finit au dernier point (pas la fermeture vers le 1er point).
  const dernier = cotes[n - 2] ?? cotes.at(-1);
  return [
    ...(ferme ? [['Surface 2D', `${nombre(ferme.surface2d)} m²`], ['Périm. 2D', `${nombre(ferme.perimetre2d)} m`]] : [['Long. 2D', `${nombre(mesure.longueur2d)} m`]]),
    ['Dernier côté', `${nombre(dernier?.longueur2d)} m`], ['Δh', nombre(dernier?.deltaH)], ['Points', String(n)],
  ];
}

export function htmlMesureRapide({ mesure, accroche, accroches, pages, manuel = { candidat: false, zoom: 4 }, centre = null, accrochesOuvertes = false, fermee = true, afficherAngles = true, enregistrees = [], ouverteId = null, enCoursId = null, repliable = false, replie = false, barre = '' }) {
  const n = mesure.points.length;
  // 0.465.0 (n° 138) : l'accroche GNSS a sa couleur (bleu) et, sur Topo Tablette Windows, « point canne » sous son nom.
  const boutons = accroches.map(([cle, mot, nom, dessin]) => `<button type="button" class="bouton-accroche ${cle === 'gnss' ? 'accroche-gnss' : ''} ${accroche === cle ? 'actif' : ''}" data-action="accroche-mesure" data-valeur="${cle}" title="${nom}" aria-label="${nom}" aria-pressed="${accroche === cle}">
      <svg viewBox="0 0 24 24" aria-hidden="true">${dessin}</svg><span class="mot-accroche">${mot}${cle === 'gnss' ? '<span class="mot-gnss-canne"> point canne</span>' : ''}</span></button>`).join('');
  const resume = n > 0
    ? `<div class="resume-mesure-rapide">${lignesResume(mesure).map(([libelle, valeur]) => `<div><span>${echapper(libelle)}</span><strong>${echapper(valeur)}</strong></div>`).join('')}</div>`
    : `<p class="invite-mesure-rapide"><strong>${accroche === 'gnss' ? 'Touche « ＋ Point » en bas' : 'Touche un point sur le plan'}</strong></p>`;
  // 0.214.0 : dès 3 points, une colonne « Angle » (degrés décimaux) dans le tableau des points.
  const avecAngles = n >= 3;
  const points = tableauPagine('points', `Points (${n})`, avecAngles ? ['N°', 'Nom', 'Est', 'Nord', 'H', 'Angle'] : ['N°', 'Nom', 'Est', 'Nord', 'H'],
    mesure.points.map((p, i) => [String(i + 1), p.nom || '—', nombre(p.est), nombre(p.nord), nombre(p.altitude), ...(avecAngles ? [degres(mesure.angles?.[i])] : [])]), pages.points);
  const cotes = tableauPagine('cotes', `Côtés (${mesure.cotes.length})`, ['Côté', 'L 2D', 'L 3D', 'Δh', 'Pente'],
    mesure.cotes.map((c) => [`${c.de} → ${c.a}${c.arc ? " (arc)" : ""}`, nombre(c.longueur2d), nombre(c.longueur3d), nombre(c.deltaH), pente(c.pente)]), pages.cotes);
  // 0.465.0 (n° 138) : Topo Tablette Windows : languette ‹ / › ; replié, une colonne étroite avec les chiffres principaux
  // (et le bouton qui ajoute le point de l'accroche Manuel ou Centre pts).
  const languette = repliable ? `<button type="button" class="languette-bandeau languette-mesure" data-action="basculer-repli-mesure" aria-expanded="${!replie}" title="${replie ? 'Déplier le bandeau' : 'Replier le bandeau : plan plus grand'}" aria-label="${replie ? 'Déplier le bandeau' : 'Replier le bandeau'}">${replie ? '›' : '‹'}</button>` : '';
  const colonne = repliable && replie ? `<div class="colonne-chiffres-mesure">
      ${chiffresReplies(mesure).map(([libelle, valeur]) => `<div class="chiffre-mesure"><small>${echapper(libelle)}</small><strong>${echapper(valeur)}</strong></div>`).join('')}
      ${accroche === 'manuel' ? `<button type="button" class="bouton ajouter-manuel-mesure" data-action="ajouter-manuel-mesure" ${manuel.candidat ? '' : 'disabled'}>+ Ajouter</button>` : ''}
      ${centre ? `<button type="button" class="bouton ajouter-centre-mesure" data-action="ajouter-centre-mesure" ${centre.pret ? '' : 'disabled'}>✓ Centre</button>` : ''}
    </div>` : '';
  return `<div class="ecran-mesure-rapide ${repliable && replie ? 'replie' : ''}">
      ${languette}${colonne}
      ${barre ? `<div class="barre-dessin-mesure" role="toolbar" aria-label="Accroches et Ortho (souris)">${barre}</div>` : ''}
      <div class="barre-accroche barre-accroche-mesure ${accrochesOuvertes ? 'ouverte' : ''}">
        <div class="accroches" role="group" aria-label="Accroche : ce que l'on prend">${boutons}
          <button type="button" class="bouton-deplier-accroches" data-action="basculer-accroches-mesure" title="${accrochesOuvertes ? 'Cacher' : 'Voir'} les noms" aria-label="${accrochesOuvertes ? 'Cacher' : 'Voir'} les noms des accroches" aria-expanded="${accrochesOuvertes}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${accrochesOuvertes ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}" /></svg></button>
        </div>
        ${bulle('mesureRapide')}
      </div>
      ${accroche === 'manuel' ? `<div class="reglage-loupe reglage-loupe-mesure">
          <div class="fleches-loupe">
            <span></span><button type="button" class="bouton-fleche-loupe" data-action="deplacer-loupe-mesure" data-valeur="haut" aria-label="Monter la croix">▲</button><span></span>
            <button type="button" class="bouton-fleche-loupe" data-action="deplacer-loupe-mesure" data-valeur="gauche" aria-label="Croix à gauche">◀</button>
            <button type="button" class="bouton-fleche-loupe" data-action="deplacer-loupe-mesure" data-valeur="bas" aria-label="Descendre la croix">▼</button>
            <button type="button" class="bouton-fleche-loupe" data-action="deplacer-loupe-mesure" data-valeur="droite" aria-label="Croix à droite">▶</button>
          </div>
          <div class="zooms-loupe"><span>Zoom</span>
            ${[2, 4, 8].map((z) => `<button type="button" class="puce-choix ${manuel.zoom === z ? 'actif' : ''}" data-action="zoom-loupe-mesure" data-valeur="${z}">×${z}</button>`).join('')}
          </div>
          <button type="button" class="bouton ajouter-manuel-mesure" data-action="ajouter-manuel-mesure" ${manuel.candidat ? '' : 'disabled'}>+ Ajouter ce point</button>
        </div>` : ''}
      ${centre ? `<div class="reglage-centre-mesure"><span>Centre pts : ${centre.points} point${centre.points > 1 ? 's' : ''} touché${centre.points > 1 ? 's' : ''} (2 : milieu, 3 : centre du cercle)</span>
          <button type="button" class="bouton ajouter-centre-mesure" data-action="ajouter-centre-mesure" ${centre.pret ? '' : 'disabled'}>✓ Ajouter le centre</button>
          <button type="button" class="bouton-lien" data-action="accroche-mesure" data-valeur="centrepts" ${centre.points > 0 ? '' : 'disabled'}>↶ Recommencer</button></div>` : ''}
      ${n >= 3 ? `<button type="button" class="bouton-secondaire bascule-ferme-mesure" data-action="basculer-ferme-mesure" role="switch" aria-checked="${fermee}">${fermee ? ICONES_LIGNE.caseCochee : ICONES_LIGNE.caseVide} Figure fermée (1-2-3-1)</button>
        <button type="button" class="bouton-secondaire bascule-angles-mesure" data-action="basculer-angles-mesure" role="switch" aria-checked="${afficherAngles}">${afficherAngles ? ICONES_LIGNE.caseCochee : ICONES_LIGNE.caseVide} Afficher les angles sur le plan</button>` : ''}
      ${resume}
      ${cotes}
      ${points}
      ${blocEnregistrees(enregistrees, ouverteId, enCoursId)}
    </div>`;
}
