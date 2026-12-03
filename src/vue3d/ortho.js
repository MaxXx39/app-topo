// Photo aérienne swisstopo posée sur les surfaces et les toits de la vue 3D (0.372.0, demande du 30.11).
// Les tuiles WMTS (déjà en MN95, voir plan/fond.js) qui couvrent l'élément sont assemblées en une seule image
// (« mosaïque ») ; chaque sommet prend la place (u, v) de son Est / Nord dans cette image.
import { FONDS, RESOLUTIONS, tuilesPourZone } from '../plan/fond.js';

const TAILLE_TUILE = 256;

/**
 * Niveau de zoom des tuiles : le plus détaillé pour lequel la zone tient dans "maxPixels" pixels de côté
 * (zone : { estMin, estMax, nordMin, nordMax }, m). Jamais plus fin que 0,1 m par pixel (dernier niveau).
 */
export function niveauPourMosaique(zone, maxPixels = 2048) {
  const cote = Math.max(zone.estMax - zone.estMin, zone.nordMax - zone.nordMin, 1);
  for (let z = RESOLUTIONS.length - 1; z >= 0; z--) {
    // + 2 tuiles : la zone ne tombe pas pile sur la grille
    if (cote / RESOLUTIONS[z] + 2 * TAILLE_TUILE <= maxPixels) return z;
  }
  return 0;
}

/** Emprise de la mosaïque (m) : le rectangle couvert par les tuiles. tuiles : résultat de tuilesPourZone. */
export function empriseDesTuiles(tuiles) {
  const estMin = Math.min(...tuiles.map((t) => t.est));
  const nordMax = Math.max(...tuiles.map((t) => t.nord));
  const estMax = Math.max(...tuiles.map((t) => t.est + t.cote));
  const nordMin = Math.min(...tuiles.map((t) => t.nord - t.cote));
  return { estMin, estMax, nordMin, nordMax };
}

/** Place (u, v) d'un point dans l'image (0 à 1 ; v = 0 en bas, comme les textures WebGL). */
export function uvDe(p, emprise) {
  return [(p.est - emprise.estMin) / (emprise.estMax - emprise.estMin), (p.nord - emprise.nordMin) / (emprise.nordMax - emprise.nordMin)];
}

/** Zone couverte par des sommets [{ est, nord }] (m), avec une petite marge. */
export function zoneDesSommets(sommets, marge = 2) {
  let [estMin, estMax, nordMin, nordMax] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const p of sommets) {
    estMin = Math.min(estMin, p.est);
    estMax = Math.max(estMax, p.est);
    nordMin = Math.min(nordMin, p.nord);
    nordMax = Math.max(nordMax, p.nord);
  }
  return { estMin: estMin - marge, estMax: estMax + marge, nordMin: nordMin - marge, nordMax: nordMax + marge };
}

const enMemoire = new Map(); // clé (zone + niveau) → promesse de { toile, emprise }

/**
 * Mosaïque de la photo aérienne qui couvre la zone : { toile (canvas), emprise, manquantes (tuiles non reçues) }.
 * progres(recues, total) : avancement. Une tuile refusée laisse un trou gris (et compte dans "manquantes").
 */
export function mosaiqueOrtho(zone, { maxPixels = 2048, progres = () => {} } = {}) {
  const z = niveauPourMosaique(zone, maxPixels);
  const cle = `${z}|${[zone.estMin, zone.estMax, zone.nordMin, zone.nordMax].map((v) => Math.round(v)).join(',')}`;
  if (!enMemoire.has(cle)) {
    const promesse = assembler(tuilesPourZone(zone, z), progres);
    promesse.catch(() => enMemoire.delete(cle));
    enMemoire.set(cle, promesse);
  }
  return enMemoire.get(cle);
}

async function assembler(tuiles, progres) {
  const emprise = empriseDesTuiles(tuiles);
  const cote = tuiles[0].cote;
  const colonnes = Math.round((emprise.estMax - emprise.estMin) / cote);
  const lignes = Math.round((emprise.nordMax - emprise.nordMin) / cote);
  const toile = document.createElement('canvas');
  [toile.width, toile.height] = [colonnes * TAILLE_TUILE, lignes * TAILLE_TUILE];
  const ctx = toile.getContext('2d');
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, toile.width, toile.height);
  let [recues, manquantes] = [0, 0];
  await Promise.all(tuiles.map((t) => new Promise((resoudre) => {
    const image = new Image();
    image.crossOrigin = 'anonymous'; // obligatoire pour une texture WebGL
    image.onload = () => {
      const x = Math.round((t.est - emprise.estMin) / cote) * TAILLE_TUILE;
      const y = Math.round((emprise.nordMax - t.nord) / cote) * TAILLE_TUILE;
      ctx.drawImage(image, x, y, TAILLE_TUILE, TAILLE_TUILE);
      progres(++recues, tuiles.length);
      resoudre();
    };
    image.onerror = () => {
      manquantes++;
      progres(++recues, tuiles.length);
      resoudre();
    };
    image.src = FONDS.satellite.url(t.z, t.colonne, t.ligne);
  })));
  if (manquantes === tuiles.length) throw new Error('photo aérienne swisstopo indisponible (pas de connexion ?)');
  return { toile, emprise, manquantes };
}

/**
 * Image d'un élément de la 3D (0.414.0, demande n° 67) : le choix de l'onglet Images s'il y en a un (même « Aucune » = '') ;
 * sinon la photo aérienne d'office pour le terrain Swisstopo et les bâtiments swisstopo, rien pour le reste.
 */
export function imageDeLElement(e, images = {}) {
  if (Object.hasOwn(images ?? {}, e.id)) return images[e.id] ?? '';
  return e.swisstopo || e.batiments ? 'ortho' : '';
}
