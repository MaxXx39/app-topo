// Réglages des formats de la fenêtre « Exporter » (PDF, DXF, CSV / TXT, LandXML), réglages retenus sur l'appareil,
// et la petite fenêtre finale d'un fichier (Enregistrer, mail…). 0.403.0 : l'ancien formulaire « Plan et volumes » est
// remplacé par la fenêtre commune (module.js, demande n° 39).
import { EQUIDISTANCES_PDF } from './mise-en-page.js';
import { BOUTON_MISE_EN_PAGE, champsMiseEnPage, lireMiseEnPage, resumeMiseEnPage } from './mise-en-page.js';
import { champsCartouche } from './cartouche.js';
import { PALIERS } from '../plan/ecarts.js';
import { estDansAppliAndroid, enregistrerDansAndroid } from '../android/pont.js';
import { ouvrirFenetreExport } from './fenetre-export.js';
import { INFOS_BLOC } from './dxf-blocs-points.js';
import { aAcces } from '../reglages/reglages.js';

// Cases du PDF : [clé, texte, cochée au départ]. « Photos » (celles des surfaces) en dernier.
// 0.403.0 : la photo aérienne et le cadastre sont dans « Fond du plan » de la liste « Quoi ? ».
export const CALQUES = [
  ['triangles', 'Triangles', true],
  ['noms', 'Noms des points', true],
  ['altitudes', 'Altitudes des points', false],
  ['courbes', 'Courbes de niveau', false],
  ['photos', 'Photos', true],
];
// Couleurs du plan : l'une ou l'autre (elles ne se lisent pas l'une sur l'autre), ou aucune.
const COULEURS = [
  ['ecarts', 'Déblai / remblai', true],
  ['couleurs', 'Altitude', false],
  ['aucune', 'Aucune', false],
];

/**
 * Réglages de chaque format (0.403.0, 3e temps de la fenêtre Exporter) : un bloc par format (data-pour), montré
 * selon le format choisi. PDF : plan et / ou tableaux, mise en page, cases du plan, couleurs, cartouche ; DXF : photo
 * aérienne (GeoTIFF à côté) ; CSV / TXT : le choix ; LandXML : contour et lignes de rupture.
 */
export function htmlReglagesFormats() {
  return `
    <div data-pour="pdf" class="seulement-intermediaire">
      <div class="liste-calques-pdf">
        <label class="case"><input type="checkbox" data-champ="pdf-plan" checked /> Plan (levés, volumes, dessins, coupes)</label>
        <label class="case"><input type="checkbox" data-champ="pdf-tableaux" checked /> Tableaux des points (toutes les infos)</label>
      </div>
    </div>
    <div class="choix-format-export" data-pour="csv txt" role="radiogroup" aria-label="CSV ou TXT">
      <button type="button" class="puce-choix" data-sous-format="csv">CSV <small>toutes les infos (Excel)</small></button>
      <button type="button" class="puce-choix" data-sous-format="txt">TXT <small>nom, Est, Nord, altitude</small></button>
    </div>
    <details class="options-export seulement-intermediaire" data-pour="pdf dxf landxml">
    <summary><span data-zone="resume-options"></span> <span class="lien-modifier">modifier ▾</span></summary>
    <div data-pour="pdf">${champsMiseEnPage()}</div>
    <div class="calques-pdf" data-pour="pdf">
      <p class="titre-choix">Contenu du plan</p>
      <div class="liste-calques-pdf">
        ${CALQUES.map(([cle, titre, coche]) => `<label class="case"><input type="checkbox" data-calque="${cle}" ${coche ? 'checked' : ''} /> ${titre}</label>`).join('')}
      </div>
      <div class="ligne-couleurs-pdf" role="radiogroup" aria-label="Couleurs du plan">
        <span>Couleurs :</span>
        ${COULEURS.map(([cle, titre, coche]) => `<label class="case"><input type="radio" name="couleurs-pdf" data-couleurs="${cle}" ${coche ? 'checked' : ''} /> ${titre}</label>`).join('')}
      </div>
      <label class="choix-equidistance seulement-intermediaire">Équidistance des courbes
        <select data-champ="equidistance-pdf">
          ${EQUIDISTANCES_PDF.map((e) => `<option value="${e}">${e === 'auto' ? 'auto' : `${e} m`}</option>`).join('')}
        </select>
      </label>
      <label class="choix-equidistance">Palier déblai / remblai
        <select data-champ="palier">
          ${PALIERS.map((e) => `<option value="${e}">${e === 'auto' ? 'auto' : `${e} m`}</option>`).join('')}
        </select>
      </label>
    </div>
    <div data-pour="pdf">${champsCartouche()}</div>
    <div data-pour="landxml">
      <label class="case"><input type="checkbox" data-champ="landxml-contour" checked /> Avec le contour et les lignes de rupture du levé</label>
    </div>
    <div class="options-blocs-dxf seulement-expert" data-pour="dxf">
      <label class="case"><input type="checkbox" data-champ="dxf-blocs" /> Un bloc par point (nom + infos cochées)</label>
      <div class="liste-calques-pdf">
        ${INFOS_BLOC.map(([cle, , titre]) => `<label class="case"><input type="checkbox" data-champ="dxf-bloc-${cle}" checked /> ${titre}</label>`).join('')}
      </div>
    </div>
    <div class="options-geotiff" data-pour="dxf">
      <label class="case"><input type="checkbox" data-champ="geotiff" /> Avec la photo aérienne swisstopo (ZIP : DXF + JPG + JGW)</label>
      <div class="champs-export">
        <label>Marge autour du dessin (m)<input type="text" inputmode="decimal" data-champ="marge-geotiff" value="30" /></label>
        <label>Taille du pixel
          <select data-champ="resolution-geotiff">
            <option value="0.1">10 cm</option>
            <option value="0.25">25 cm</option>
            <option value="0.5">50 cm</option>
            <option value="1">1 m</option>
          </select>
        </label>
      </div>
    </div>
    </details>
    <p class="feuille-prevue seulement-intermediaire" data-pour="pdf" data-zone="feuille-prevue"></p>
    <p class="note-applis-seules" data-pour="pdf">PDF : tel que préparé dans son appli (Présentation)</p>
    <div class="ligne-mise-en-page" data-pour="pdf">${BOUTON_MISE_EN_PAGE}</div>`;
}

/** Résumé des options repliées, en une ligne. */
export function resumerReglages(conteneur, format) {
  const champ = (nom) => conteneur.querySelector(`[data-champ="${nom}"]`);
  if (format === 'pdf') {
    const miseEnPage = resumeMiseEnPage(lireMiseEnPage(conteneur));
    const cases = CALQUES.filter(([cle]) => conteneur.querySelector(`[data-calque="${cle}"]`)?.checked).map(([, titre]) => titre.toLowerCase());
    const couleurs = COULEURS.find(([cle]) => conteneur.querySelector(`[data-couleurs="${cle}"]`)?.checked)?.[1] ?? '';
    return [miseEnPage, cases.join(', ') || 'sans options', `couleurs : ${couleurs.toLowerCase()}`].join(' · ');
  }
  if (format === 'dxf') return [champ('geotiff')?.checked ? 'avec la photo aérienne (ZIP)' : 'sans photo aérienne', ...(infosBlocsDxf(conteneur) ? ['un bloc par point'] : [])].join(' · ');
  if (format === 'landxml') return champ('landxml-contour')?.checked ? 'avec contour et lignes de rupture' : 'triangles seulement';
  return '';
}

/** Cases du plan PDF lues dans le formulaire (couleurs, palier, équidistance compris). */
export function lireCalquesPdf(conteneur) {
  const calques = Object.fromEntries([...conteneur.querySelectorAll('[data-calque]')].map((c) => [c.dataset.calque, c.checked]));
  const couleurs = conteneur.querySelector('[data-couleurs]:checked')?.dataset.couleurs;
  calques.ecarts = couleurs === 'ecarts';
  calques.couleurs = couleurs === 'couleurs';
  calques.photoAttenuee = true;
  calques.palier = conteneur.querySelector('[data-champ="palier"]')?.value ?? 'auto';
  const equidistance = conteneur.querySelector('[data-champ="equidistance-pdf"]')?.value ?? 'auto';
  if (equidistance !== 'auto') calques.equidistance = Number(equidistance);
  return calques;
}

/**
 * 0.528.0 (n° 196, Expert) : « Un bloc par point » coché ? Renvoie la liste des infos cochées (clés de INFOS_BLOC), ou
 * null si la case n'est pas cochée ou si le mode n'est pas Expert.
 */
export function infosBlocsDxf(conteneur) {
  if (!aAcces('expert') || !conteneur.querySelector('[data-champ="dxf-blocs"]')?.checked) return null;
  return INFOS_BLOC.map(([cle]) => cle).filter((cle) => conteneur.querySelector(`[data-champ="dxf-bloc-${cle}"]`)?.checked);
}

/** 0.474.0 : marge et taille du pixel de la photo aérienne lues dans le formulaire : { marge, pixel } ou { erreur }. */
export function reglagesPhoto(conteneur) {
  const marge = Number(String(conteneur.querySelector('[data-champ="marge-geotiff"]')?.value ?? '30').replace(',', '.'));
  const pixel = Number(conteneur.querySelector('[data-champ="resolution-geotiff"]')?.value ?? '0.25');
  if (!Number.isFinite(marge) || marge < 0 || marge > 500) return { erreur: 'Photo aérienne : marge illisible (entre 0 et 500 m).' };
  return { marge, pixel };
}

/** '2026-05-20' -> '20.05.2026' */
const CLE_REGLAGES = 'topo-export-plan';

/** Réglages d'export retenus sur l'appareil (0.146.0) : {} si rien ou mémoire indisponible. */
export function reglagesRetenus() {
  try {
    return JSON.parse(localStorage.getItem(CLE_REGLAGES) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

/** Retient le format et toutes les cases / listes du formulaire (sauf le cartouche, retenu à part). */
export function retenirReglages(conteneur, format) {
  const champs = {};
  for (const element of conteneur.querySelectorAll('[data-calque], [data-couleurs], select[data-champ], input[data-champ]')) {
    const cle = element.dataset.calque ? `calque:${element.dataset.calque}` : element.dataset.couleurs ? `couleurs:${element.dataset.couleurs}` : `champ:${element.dataset.champ}`;
    champs[cle] = element.type === 'checkbox' || element.type === 'radio' ? element.checked : element.value;
  }
  try {
    localStorage.setItem(CLE_REGLAGES, JSON.stringify({ format, champs }));
  } catch {
    // Mémoire indisponible : les réglages reviendront simplement au départ.
  }
}

/** Remet les réglages retenus dans le formulaire. */
export function remettreReglages(conteneur) {
  const { champs } = reglagesRetenus();
  if (!champs) return;
  for (const element of conteneur.querySelectorAll('[data-calque], [data-couleurs], select[data-champ], input[data-champ]')) {
    const cle = element.dataset.calque ? `calque:${element.dataset.calque}` : element.dataset.couleurs ? `couleurs:${element.dataset.couleurs}` : `champ:${element.dataset.champ}`;
    if (!(cle in champs)) continue;
    if (element.type === 'checkbox' || element.type === 'radio') element.checked = Boolean(champs[cle]);
    else if (element.tagName === 'SELECT' ? [...element.options].some((o) => o.value === champs[cle]) : true) element.value = champs[cle];
  }
}

export function dateSuisse(iso) {
  const [annee, mois, jour] = iso.split('-');
  return annee && mois && jour ? `${jour}.${mois}.${annee}` : '';
}

/**
 * Un fichier exporté (0.79.0) : la fenêtre « Exporter » (voir fenetre-export.js) propose de
 * l'enregistrer, de l'envoyer par mail ou autrement.
 */
export function telecharger(blob, nom, { quandFerme = null, resume = null } = {}) {
  ouvrirFenetreExport({ titre: nom, resume, fabriquer: () => ({ blob, nom }), enregistrer, message: messageExport, quandFerme });
}

/** Petit message en bas de l'écran (enregistré, mail…), qui disparaît tout seul. */
function messageExport(texte) {
  let zone = document.querySelector('#message-export');
  if (!zone) {
    zone = document.createElement('div');
    zone.id = 'message-export';
    zone.className = 'message-flottant';
    zone.setAttribute('role', 'status');
    zone.addEventListener('click', () => (zone.hidden = true)); // fermé d'un toucher (0.126.0)
    document.body.append(zone);
  }
  zone.textContent = texte;
  zone.hidden = false;
  clearTimeout(zone.minuterie);
  zone.minuterie = setTimeout(() => (zone.hidden = true), 5000);
}

/** Fait télécharger un fichier par le navigateur (dans l'APK : l'enregistre par l'appli Android). */
export function enregistrer(blob, nom) {
  if (estDansAppliAndroid()) {
    enregistrerDansAndroid(blob, nom);
    return;
  }
  const adresse = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = adresse;
  lien.download = nom;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(adresse), 10000);
}
