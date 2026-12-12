// Fiche d'un point touché sur le plan (0.220.0, demande du 12.11) : une petite fenêtre avec ce qu'on sait du point
// (coordonnées, date, tablette, précisions, qualité, satellites, HDOP, PDOP, âge des corrections, inclinaison, attributs du chantier).
// Les valeurs viennent de l'export des points (export/points.js) : jamais rien d'inventé, ce qui est vide n'est pas montré.
import { echapper } from '../outils/echapper.js';
import { ICONES_LIGNE } from '../outils/icones.js';
import { TYPES_LEVE, estListePerso, titreDeListe } from '../topo/chantier.js';
import { TITRES_INFOS, TITRES_CHANTIER, infosDuPoint, infosChantier } from '../export/points.js';

/** Colonnes de l'export qu'on ne répète pas dans la fiche (nom : en titre ; rôle : propre au tableau). */
const SANS = new Set(['Nom', 'Rôle']);

/**
 * Lignes [titre, valeur] de la fiche d'un point : seulement celles qui ont une valeur.
 * tablette (nom de l'appareil qui a pris le point, facultatif) est ajoutée si le point en garde un.
 */
export function lignesFichePoint(point) {
  const infos = infosDuPoint(point);
  const lignes = TITRES_INFOS.map((titre, i) => [titre, String(infos[i] ?? '')]).filter(([titre, valeur]) => !SANS.has(titre) && valeur !== '');
  if (point.gnss?.appareil) lignes.push(['Tablette', point.gnss.appareil]);
  // 0.377.0 : qui a pris ou créé le point (utilisateur choisi à l'ouverture de l'appli, sinon l'appareil)
  const qui = point.utilisateur ?? point.gnss?.utilisateur ?? null;
  if (qui) lignes.push(['Utilisateur', qui]);
  if (point.creePar && point.creePar !== point.gnss?.appareil) lignes.push(['Créé par', point.creePar]);
  if (point.etiquette) lignes.push(['Étiquette', point.etiquette]);
  if (point.modifieLe) lignes.push(['Modifié le', new Date(point.modifieLe).toLocaleString('fr-CH')]);
  if (point.chantier) {
    const attributs = infosChantier(point);
    TITRES_CHANTIER.forEach((titre, i) => {
      if (titre === 'Type') return; // 0.492.0 (n° 162) : écrit avec l'abréviation (« CH · Chambre »)
      if (titre === 'Autres listes') return; // 0.501.0 : une ligne par liste, plus bas
      let valeur = String(attributs[i] ?? '');
      if (titre === 'Libellé' && valeur && attributs[i + 1] && attributs[i + 1] !== valeur) valeur = `${valeur} · ${attributs[i + 1]}`;
      if (valeur !== '') lignes.push([titre, valeur]);
    });
    for (const [titre, valeur] of Object.entries(point.chantier.autres ?? {})) lignes.push([titre, String(valeur)]);
    // 0.500.0 (n° 173) : arbre levé par 2 ou 3 points : comment, et le diamètre du tronc (cercle des 3 points).
    const typeLeve = TYPES_LEVE.find(([cle]) => cle === point.chantier.typeLeve);
    if (typeLeve && typeLeve[0] !== 'centre') lignes.push(['Type levé', typeLeve[1]]);
    // 0.504.0 (n° 174) : Ø déduit des 2 ou 3 points, pour tout élément rond (arbre : « Ø tronc »).
    const dCalcule = Number.isFinite(point.chantier.diametreCalcule) ? point.chantier.diametreCalcule : point.chantier.diametreTronc;
    if (Number.isFinite(dCalcule)) lignes.push([point.chantier.libelle === 'ARB' ? 'Ø tronc (m)' : 'Ø calculé (m)', dCalcule.toFixed(2)]);
    // 0.538.0 (n° 201, R25) : ce qui sert au levé en haut de la fiche : libellé, profondeur, FE, altitude, Ø.
    const enHaut = ['Libellé', 'Profondeur (m)', 'FE (m)', 'FE chambre (m)', 'Altitude (m)', 'Altitude levée (m)', 'Ø (mm)'];
    const rang = (titre) => { const i = enHaut.indexOf(titre); return i < 0 ? enHaut.length : i; };
    return lignes.map((l, i) => [l, i]).sort((a, b) => rang(a[0][0]) - rang(b[0][0]) || a[1] - b[1]).map(([l]) => l);
  }
  return lignes;
}

/** HTML de la fiche. { nom, liste (nom de la liste du point, facultatif), lignes, controle (facultatif : 'ajouter' ou 'retirer', bouton Expert) }. */
/**
 * 0.520.0 (n° 187, tous les modes) : photos du point dans sa fiche : celles déjà prises (un bouton par photo) et
 * « Photo » pour en prendre une après coup. photos : { liste: [{ id, nord }], ajouter (vrai si on peut en prendre) } ou null.
 */
export function htmlPhotosFiche(photos) {
  if (!photos) return '';
  return `<div class="photos-fiche-point">
      ${photos.liste.map((ph, i) => ph.image && /^data:image\//.test(ph.image)
    // 0.539.0 (n° 203) : la photo en petit dans la fiche ; la toucher l'agrandit.
    ? `<button type="button" class="miniature-photo-fiche" data-action="voir-photo-fiche" data-id="${echapper(ph.id)}" aria-label="Agrandir la photo ${ph.nord ? 'Nord' : i + 1}"><img src="${echapper(ph.image)}" alt="" />${ph.nord ? '<span>Nord</span>' : ''}</button>`
    : `<button type="button" class="bouton-secondaire petit" data-action="voir-photo-fiche" data-id="${echapper(ph.id)}">${ICONES_LIGNE.photo} ${ph.nord ? 'Nord' : i + 1}</button>`).join('')}
      ${photos.ajouter ? `<label class="bouton-secondaire petit bouton-photo-fiche">${ICONES_LIGNE.photo} ${photos.liste.length ? '＋ Photo' : 'Photo'}<input type="file" data-champ="photo-fiche" accept="image/*" capture="environment" hidden /></label>` : ''}
    </div>`;
}

// 0.534.0 (n° 199) : schema = schéma de la chambre (HTML) quand on touche une chambre qui a des arrivées / sorties.
export function htmlFichePoint({ nom, liste, lignes, controle = null, modifiable = false, chambre = null, photos = null, schema = '' }) {
  return `<div class="encadre-annotation fiche-point" role="dialog" aria-label="Point ${echapper(nom)}">
      <div class="entete-encadre-annotation"><strong>${echapper(nom)}</strong><span>${echapper(liste ?? '')}</span>
        ${modifiable ? '<button type="button" class="bouton-secondaire petit seulement-expert" data-action="modifier-fiche" title="Modifier ce point (Expert)">✎ Modifier</button>' : ''}
        <button type="button" class="fermer-encadre-annotation" data-action="fermer-fiche" aria-label="Fermer">×</button></div>
      ${schema ? `<div class="schema-chambre-mini">${schema}</div>` : ''}
      <table class="table-fiche-point"><tbody>${lignes.map(([titre, valeur]) => `<tr><th>${echapper(titre)}</th><td>${echapper(valeur)}</td></tr>`).join('')}</tbody></table>
      ${htmlPhotosFiche(photos)}
      ${chambre ? `<button type="button" class="bouton-secondaire seulement-expert" data-action="chambre-editer">Éditer la chambre ${echapper(chambre)}</button><button type="button" class="bouton-secondaire seulement-expert" data-action="chambre-fiche">Fiche de la chambre ${echapper(chambre)}</button>` : ''}
      ${controle ? `<button type="button" class="bouton seulement-expert" data-action="controle-fiche" data-valeur="${controle}">${controle === 'ajouter' ? 'Ajouter aux points de contrôle' : 'Retirer des points de contrôle'}</button>` : ''}
    </div>`;
}

/** HTML de la petite fenêtre d'un calque touché (0.222.0). { planNom, calqueNom }. */
export function htmlFicheCalque({ planNom, calqueNom }) {
  return `<div class="encadre-annotation fiche-point" role="dialog" aria-label="Calque ${echapper(calqueNom)}">
      <div class="entete-encadre-annotation"><strong>${echapper(calqueNom || 'Calque sans nom')}</strong><span>${echapper(planNom ?? '')}</span>
        <button type="button" class="fermer-encadre-annotation" data-action="fermer-fiche" aria-label="Fermer">×</button></div>
      <button type="button" class="bouton" data-action="masquer-calque">Masquer ce calque</button>
    </div>`;
}

/**
 * 0.377.0 : formulaire de modification d'un point (Expert). point ; libelle (du levé chantier, ou null) ; libelles, natures :
 * listes du chantier. Altitude = altitude LEVÉE (tampon, dessus ou FE) ; FE / radier sont recalculés.
 */
export function htmlEditionPoint({ nom, liste, point, libelle = null, libelles = [], natures = [] }) {
  const c = point.chantier ?? {};
  const champ = (titre, html) => `<tr><th>${echapper(titre)}</th><td>${html}</td></tr>`;
  const texte = (cle, valeur, mode = 'text') => `<input type="text" inputmode="${mode}" data-edition="${cle}" value="${echapper(valeur ?? '')}">`;
  const choix = (cle, options, valeur) => `<select data-edition="${cle}">${options.map(([v, t]) => `<option value="${echapper(v)}" ${String(v) === String(valeur ?? '') ? 'selected' : ''}>${echapper(t)}</option>`).join('')}</select>`;
  const lignes = [champ(libelle ? 'Altitude levée (m)' : 'Altitude (m)', texte('altitude', (c.altitudeLevee ?? point.altitude)?.toFixed?.(3) ?? '', 'decimal')),
    champ('Texte de l\'étiquette (PDF)', texte('etiquette', point.etiquette ?? ''))];
  if (libelle) {
    lignes.push(champ('Libellé', choix('libelle', libelles.map((l) => [l.abreviation, l.nom]), libelle.abreviation)));
    if (!libelle.libre && !libelle.sansNature) lignes.push(champ('Nature', choix('nature', natures.map((n) => [n, n]), c.nature)));
    if (libelle.modes?.length) lignes.push(champ('Levé sur', choix('mode', libelle.modes.map((m) => [m, { tampon: 'Tampon', fe: 'Fil d\'eau', dessus: 'Dessus tuyau', arriere: 'Arrière' }[m] ?? m]), c.mode ?? libelle.modes[0])));
    if (libelle.champs.includes('diametre')) lignes.push(champ('Ø (mm)', texte('diametre', c.diametre, 'decimal')));
    if (libelle.champs.includes('gaine')) lignes.push(champ('Gaine (int / ext)', texte('gaine', c.diametreInterieur != null ? `${c.diametreInterieur}/${c.diametre}` : c.diametre ?? '')));
    if (libelle.champs.includes('nombre')) lignes.push(champ('Nombre', texte('nombre', c.nombre, 'numeric')));
    if (libelle.champs.includes('profondeur')) lignes.push(champ('Profondeur (m)', texte('profondeur', c.profondeur, 'decimal')));
    if (libelle.champs.includes('materiau')) lignes.push(champ('Matériau', texte('materiau', c.materiau)));
    if (libelle.champs.includes('largeur')) lignes.push(champ('Largeur', texte('largeur', c.largeur)));
    if (libelle.champs.includes('typeLeve')) lignes.push(champ('Type levé', choix('typeLeve', TYPES_LEVE.filter(([cle]) => cle !== 'remarque' || c.typeLeve === 'remarque').map(([cle, t]) => [cle, t]), c.typeLeve ?? 'centre'))); // 0.533.0 : « Voir remarque » gardé seulement s'il était choisi
    else if (libelle.ouvrage && c.forme !== 'rect') lignes.push(champ('Levé par', choix('typeLeve', TYPES_LEVE.filter(([cle]) => cle !== 'remarque').map(([cle, t]) => [cle, t]), c.typeLeve ?? 'centre')));
    // 0.501.0 (n° 174) : listes ajoutées par l'entreprise.
    for (const cle of libelle.champs.filter(estListePerso)) lignes.push(champ(titreDeListe(cle), texte(`autre:${titreDeListe(cle)}`, c[`autre:${titreDeListe(cle)}`] ?? c.autres?.[titreDeListe(cle)])));
    if (libelle.champs.includes('remarque')) lignes.push(champ('Remarque', texte('remarque', c.remarque)));
  }
  return `<div class="encadre-annotation fiche-point edition-point" role="dialog" aria-label="Modifier ${echapper(nom)}">
      <div class="entete-encadre-annotation"><strong>✎ ${echapper(nom)}</strong><span>${echapper(liste ?? '')}</span>
        <button type="button" class="fermer-encadre-annotation" data-action="fermer-fiche" aria-label="Fermer">×</button></div>
      <table class="table-fiche-point"><tbody>${lignes.join('')}</tbody></table>
      <div class="ligne-outils"><button type="button" class="bouton" data-action="enregistrer-edition">Enregistrer</button><button type="button" class="bouton-lien" data-action="annuler-edition">Annuler</button></div>
    </div>`;
}
